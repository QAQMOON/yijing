import { expect, test } from '@playwright/test';
import { setupSignedInCommercialMocks } from './helpers/commercialMock.js';

const secondAccount = {
  id: '00000000-0000-4000-8000-000000000002',
  identifier: 'second@example.com',
  displayName: '第二个账户',
  credits: 4,
  ledger: [],
};

async function openAccount(page) {
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await setupSignedInCommercialMocks(page);
  await page.goto('/account');
  await expect(page.getByRole('heading', { name: 'E2E 用户' })).toBeVisible();
  await page.waitForLoadState('networkidle');
  return pageErrors;
}

async function holdNextRefresh(page, { fail = false } = {}) {
  let release;
  const blocked = new Promise((resolve) => { release = resolve; });
  let held = false;
  await page.route('**/api/account', async (route) => {
    if (held) {
      await route.fulfill({ json: { account: secondAccount } });
      return;
    }
    held = true;
    await blocked;
    if (fail) {
      await route.fulfill({ status: 503, json: { error: { message: '旧账户请求失败' } } });
    } else {
      await route.fulfill({ json: { account: {
        ...secondAccount,
        id: '00000000-0000-4000-8000-000000000001',
        identifier: 'old@example.com',
        displayName: '过期账户数据',
      } } });
    }
  });
  const request = page.waitForRequest('**/api/account');
  await page.getByRole('button', { name: '刷新账户' }).click();
  await request;
  return async () => {
    const response = page.waitForResponse('**/api/account');
    release();
    await response;
    await page.waitForLoadState('networkidle');
  };
}

test('failed manual refresh shows an error and allows a successful retry', async ({ page }) => {
  const pageErrors = await openAccount(page);
  let failed = false;
  await page.route('**/api/account', async (route) => {
    if (failed) return route.fallback();
    failed = true;
    await route.fulfill({ status: 503, json: { error: { message: '账户服务暂时不可用' } } });
  });
  const refresh = page.getByRole('button', { name: '刷新账户' });
  await refresh.click();
  await expect(page.getByRole('alert')).toHaveText('账户服务暂时不可用');
  await expect(refresh).toBeEnabled();
  await refresh.click();
  await expect(refresh).toBeEnabled();
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'E2E 用户' })).toBeVisible();
  expect(pageErrors).toEqual([]);
});

for (const fail of [false, true]) {
  test(`sign out ignores an old account ${fail ? 'failure' : 'response'}`, async ({ page }) => {
    const pageErrors = await openAccount(page);
    await page.route('https://e2e.supabase.co/auth/v1/logout*', (route) => route.fulfill({ status: 204 }));
    const release = await holdNextRefresh(page, { fail });
    await page.getByRole('button', { name: '退出登录' }).click();
    await expect(page.getByRole('heading', { name: '登录易解' })).toBeVisible();
    await release();
    await expect(page.getByRole('heading', { name: '登录易解' })).toBeVisible();
    await expect(page.getByText('过期账户数据')).toHaveCount(0);
    await expect(page.getByText('旧账户请求失败')).toHaveCount(0);
    expect(pageErrors).toEqual([]);
  });

  test(`switching accounts ignores an old account ${fail ? 'failure' : 'response'}`, async ({ page }) => {
    const pageErrors = await openAccount(page);
    const release = await holdNextRefresh(page, { fail });
    // Supabase uses this channel for authentication changes from another tab.
    await page.evaluate((account) => {
      const key = Object.keys(localStorage).find((name) => name.startsWith('sb-') && name.endsWith('-auth-token'));
      const oldSession = JSON.parse(localStorage.getItem(key));
      const session = {
        ...oldSession,
        access_token: 'second-account-test-token',
        user: { ...oldSession.user, id: account.id, email: account.identifier },
      };
      localStorage.setItem(key, JSON.stringify(session));
      const channel = new BroadcastChannel(key);
      channel.postMessage({ event: 'SIGNED_IN', session });
      channel.close();
    }, secondAccount);
    await expect(page.getByRole('heading', { name: secondAccount.displayName })).toBeVisible();
    await release();
    await expect(page.getByRole('heading', { name: secondAccount.displayName })).toBeVisible();
    await expect(page.getByText('过期账户数据')).toHaveCount(0);
    await expect(page.getByText('旧账户请求失败')).toHaveCount(0);
    expect(pageErrors).toEqual([]);
  });
}
