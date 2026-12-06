import { expect, test } from '@playwright/test';
import {
  createMockReport,
  mockSupabaseOtp,
  setupSignedInCommercialMocks,
} from './helpers/commercialMock.js';

const PUBLIC_ROUTES = [
  { path: '/', title: /易解 · 古籍依据 AI 解读/, h1: /.+/ },
  { path: '/liuyao', title: /六爻起卦排盘/, h1: /六\s*爻/ },
  { path: '/liuyao/hexagrams', title: /六十四卦查询/, h1: /六十\s*四\s*卦/ },
  { path: '/bazi', title: /八字排盘/, h1: /八\s*字/ },
  { path: '/ziwei', title: /紫微斗数排盘/, h1: /紫微斗数/ },
  { path: '/daliuren', title: /大六壬学习版排盘/, h1: /大\s*六\s*壬/ },
  { path: '/qimen', title: /奇门遁甲排盘/, h1: /奇门遁甲/ },
  { path: '/classics', title: /藏经阁与术语库/, h1: /古籍依据/ },
  { path: '/reports', title: /AI 报告历史/, h1: /报告/ },
  { path: '/reports/combined', title: /双术合参报告/, h1: /八字看长期结构/ },
  { path: '/tools', title: /百宝袋/, h1: /排盘前/ },
  { path: '/account', title: /我的账户/, h1: /登录易解/ },
  { path: '/pricing', title: /积分套餐/, h1: /AI 解读按次消耗积分/ },
  { path: '/privacy', title: /隐私政策/, h1: /隐私政策/ },
  { path: '/terms', title: /服务条款/, h1: /服务条款/ },
  { path: '/roadmap', title: /更新计划/, h1: /更新计划/ },
];

test.describe('public route smoke', () => {
  for (const route of PUBLIC_ROUTES) {
    test(`${route.path} renders metadata and layout`, async ({ page }, testInfo) => {
      const consoleIssues = [];
      page.on('console', (message) => {
        if (['error', 'warning'].includes(message.type())) {
          consoleIssues.push(message.text());
        }
      });

      await page.goto(route.path);
      await page.waitForLoadState('networkidle');

      await expect(page).toHaveTitle(route.title);
      await expect(page.locator('h1').first()).toContainText(route.h1);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /易解|六爻|八字|紫微|奇门|大六壬|隐私|服务|更新计划|积分|账户|藏经阁|报告|百宝袋/);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /^https:\/\/yijing-pi\.vercel\.app/);

      const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      expect(hasOverflow).toBe(false);
      expect(consoleIssues, `${testInfo.title} console issues`).toEqual([]);
    });
  }
});

test('Da Liu Ren result shows the selected transmission method and learning scope', async ({ page }) => {
  await page.goto('/daliuren/display?dt=2023-04-16T03%3A00');
  await expect(page).toHaveTitle(/大六壬学习版排盘结果/);
  await expect(page.getByText('取传：涉害 · 已核验取法')).toBeVisible();
  await expect(page.getByText(/昴星、别责、八专、伏吟、返吟/)).toBeVisible();
  await expect(page.getByText('子 → 申 → 辰')).toBeVisible();
});

test('mobile header stays compact', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.waitForLoadState('networkidle');

  const headerHeight = await page.locator('header').evaluate((node) => Math.round(node.getBoundingClientRect().height));
  expect(headerHeight).toBeLessThanOrEqual(130);
});

test('switching main navigation routes returns the page to the top', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 520 });
  await page.goto('/liuyao');
  await page.evaluate(() => window.scrollTo(0, 900));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await page.locator('header nav[aria-label="主要导航"] a[href="/bazi"]').click();
  await expect(page).toHaveURL(/\/bazi$/);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
});

test('four chart entry workspaces keep their primary action within a laptop viewport', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  const routes = [
    { path: '/liuyao', action: '确定起卦' },
    { path: '/bazi', action: '进入起排' },
    { path: '/daliuren', action: '当前时间起课' },
    { path: '/qimen', action: '奇门遁甲起局' },
  ];

  for (const route of routes) {
    await page.goto(route.path);
    const action = page.getByRole('button', { name: route.action });
    await expect(action).toBeVisible();
    const bounds = await action.boundingBox();
    expect(bounds.y + bounds.height, `${route.path} primary action should fit in the first viewport`).toBeLessThanOrEqual(768);
  }
});

test('four chart results keep their main diagrams within a laptop viewport', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  const cases = [
    { path: '/liuyao/reading/1?lines=111111&values=7,7,7,7,7,7&source=random', selector: '[aria-label="六爻排盘图与纳甲"]' },
    { path: '/bazi/result?dt=1990-05-08T12%3A00&calendar=solar&gender=male&birthplace=北京&mode=custom', selector: '[aria-label="八字四柱"]' },
    { path: '/daliuren/display?dt=2023-04-16T03%3A00', selector: '[aria-label="大六壬天地盘与十二天将"]' },
    { path: '/qimen/display?dt=2023-04-16T03%3A00', selector: '[aria-label="奇门遁甲九宫盘"]' },
  ];

  for (const chart of cases) {
    await page.goto(chart.path);
    const diagram = page.locator(chart.selector);
    await expect(diagram).toBeVisible();
    const bounds = await diagram.boundingBox();
    expect(bounds.y + bounds.height, `${chart.path} chart should fit in the first viewport`).toBeLessThanOrEqual(768);
  }
});

test('four chart results remain within a mobile screen width', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const cases = [
    { path: '/liuyao/reading/1?lines=111111&values=7,7,7,7,7,7&source=random', selector: '[aria-label="六爻排盘图与纳甲"]' },
    { path: '/bazi/result?dt=1990-05-08T12%3A00&calendar=solar&gender=male&birthplace=北京&mode=custom', selector: '[aria-label="八字四柱"]' },
    { path: '/daliuren/display?dt=2023-04-16T03%3A00', selector: '[aria-label="大六壬天地盘与十二天将"]' },
    { path: '/qimen/display?dt=2023-04-16T03%3A00', selector: '[aria-label="奇门遁甲九宫盘"]' },
  ];

  for (const chart of cases) {
    await page.goto(chart.path);
    const diagram = page.locator(chart.selector);
    await expect(diagram).toBeVisible();
    const layout = await page.evaluate((selector) => {
      const chartElement = document.querySelector(selector);
      const rect = chartElement.getBoundingClientRect();
      return {
        documentWidth: document.documentElement.scrollWidth,
        viewportWidth: window.innerWidth,
        chartLeft: rect.left,
        chartRight: rect.right,
      };
    }, chart.selector);
    expect(layout.documentWidth, `${chart.path} should not add document-level horizontal overflow`).toBeLessThanOrEqual(layout.viewportWidth + 1);
    expect(layout.chartLeft, `${chart.path} chart should start within the mobile viewport`).toBeGreaterThanOrEqual(-1);
    expect(layout.chartRight, `${chart.path} chart should fit the mobile viewport`).toBeLessThanOrEqual(layout.viewportWidth + 1);
  }
});

test('footer legal links work', async ({ page }) => {
  await page.goto('/');
  await page.waitForLoadState('networkidle');

  await page.getByRole('link', { name: '隐私政策' }).click();
  await expect(page).toHaveURL(/\/privacy$/);
  await expect(page.locator('h1')).toContainText('隐私政策');

  await page.getByRole('link', { name: '服务条款' }).click();
  await expect(page).toHaveURL(/\/terms$/);
  await expect(page.locator('h1')).toContainText('服务条款');
});

test('account page uses Supabase email sign in', async ({ page }) => {
  await mockSupabaseOtp(page);
  await page.goto('/account');
  await page.waitForLoadState('networkidle');

  await expect(page.getByLabel('邮箱')).toBeVisible();
  await expect(page.getByRole('button', { name: '发送登录验证码' })).toBeVisible();
  await expect(page.getByText(/使用邮箱验证码登录/)).toBeVisible();
  await page.getByLabel('邮箱').fill('login-e2e@example.com');
  await page.getByRole('button', { name: '发送登录验证码' }).click();
  await expect(page.getByText('验证码邮件已发送，请在邮箱中完成登录。')).toBeVisible();
});

test('bazi result applies true solar time and precise luck to the main chart', async ({ page }) => {
  await page.goto('/bazi/result?dt=1990-05-08T12%3A00&calendar=solar&gender=male&birthplace=%E5%8C%97%E4%BA%AC&mode=custom');
  await expect(page.getByText('真太阳时与起运规则')).toBeVisible();
  await expect(page.getByText('北京时间 UTC+8 · 真太阳时 1990年5月8日 11:49')).toBeVisible();
  await expect(page.getByText('北京时间 1990年5月8日 12:00')).toBeVisible();
  await expect(page.getByText(/起运时间 1999年/)).toBeVisible();
  await expect(page.getByText(/子初换日流派可能不同/)).toBeVisible();
  await expect(page.getByText('戊午').first()).toBeVisible();
});

test('bazi birthplace selector starts empty and can switch options', async ({ page }) => {
  await page.goto('/bazi/chart');
  await page.waitForLoadState('networkidle');

  const birthplace = page.getByLabel('出生地');
  await expect(birthplace).toHaveValue('');
  await expect(page.locator('#birthplace option')).toHaveCount(35);

  await birthplace.selectOption('北京');
  await expect(birthplace).toHaveValue('北京');

  await birthplace.selectOption('湖南');
  await expect(birthplace).toHaveValue('湖南');
});

test('ziwei validates lunar month length and rejects invalid chart URLs', async ({ page }) => {
  await page.goto('/ziwei/chart?calendar=lunar&year=2026&month=4&day=30&hour=3&minute=5&gender=male');
  await expect(page.getByRole('heading', { name: '无法生成紫微命盘' })).toBeVisible();
  await expect(page.getByRole('alert')).toContainText('该农历月份只有 29 天');

  await page.goto('/ziwei');
  await page.getByLabel('农历生日').check();

  const year = page.getByRole('combobox', { name: '年' });
  const month = page.getByRole('combobox', { name: '月' });
  const day = page.getByRole('combobox', { name: '日' });
  await year.selectOption('2026');
  await month.selectOption('4');
  await expect(day.locator('option')).toHaveCount(29);
});

test('ziwei chart fits a laptop viewport without dark outer framing or clipped palace text', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/ziwei/chart?calendar=solar&year=1990&month=5&day=8&hour=12&minute=0&gender=male&astroType=heaven');

  const chart = page.locator('#main-content [class*="chartGrid"]');
  await expect(chart).toBeVisible();
  const layout = await chart.evaluate((grid) => {
    const rect = grid.getBoundingClientRect();
    const frame = grid.parentElement;
    const center = grid.querySelector('section[class*="centerPanel"]');
    const cells = [...grid.children].filter((child) => child.tagName === 'SECTION');
    const headerColor = getComputedStyle(frame.querySelector('[class*="frameTitle"]')).backgroundColor;
    const centerColor = getComputedStyle(center).backgroundColor;
    return {
      top: rect.top,
      bottom: rect.bottom,
      outerBackground: getComputedStyle(frame).backgroundColor,
      outerBorderWidth: getComputedStyle(frame).borderWidth,
      palaceCount: cells.length - 1,
      palaceTextFits: cells.filter((cell) => cell !== center).every((cell) => cell.scrollHeight <= cell.clientHeight + 1),
      titleMatchesCenter: headerColor === centerColor,
    };
  });

  expect(layout.top).toBeGreaterThan(0);
  expect(layout.bottom).toBeLessThanOrEqual(720);
  expect(layout.outerBackground).toBe('rgba(0, 0, 0, 0)');
  expect(layout.outerBorderWidth).toBe('0px');
  expect(layout.palaceCount).toBe(12);
  expect(layout.palaceTextFits).toBe(true);
  expect(layout.titleMatchesCenter).toBe(true);
});

test('AI reading flow is saved with mocked DeepSeek response', async ({ page }) => {
  await setupSignedInCommercialMocks(page, {
    aiText: '【结论】这是六爻本地 mock AI 解读。\n\n【古籍依据】依据传入的卦辞与动爻上下文。',
  });

  await page.route('**/api/liuyao-reading', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        sections: {
          总体: '电脑解卦模拟内容',
        },
      }),
    });
  });

  await page.goto('/liuyao/reading/1?lines=111111&values=7,7,7,7,7,7&source=random&question=%E5%B7%A5%E4%BD%9C%E9%80%89%E6%8B%A9');
  await expect(page.getByText('古籍依据会随请求传入')).toBeVisible();
  await page.getByRole('button', { name: '生成 AI 解读' }).click();
  await expect(page.getByText('正在推演卦象，请稍候')).toBeVisible();
  await expect(page.getByText('这是六爻本地 mock AI 解读')).toBeVisible();
  await expect(page.getByRole('link', { name: '6积分' })).toBeVisible();

  await page.goto('/reports');
  await expect(page.getByText('乾为天之乾为天')).toBeVisible();
  await expect(page.getByText('这是六爻本地 mock AI 解读').first()).toBeVisible();
});

test('bazi AI reading flow is saved with mocked DeepSeek response', async ({ page }) => {
  await setupSignedInCommercialMocks(page, {
    aiText: '【结论】这是八字本地 mock AI 解读。\n\n【依据】依据传入的四柱、十神和大运上下文。',
  });

  await page.goto('/bazi/result?dt=1990-05-08T12%3A00&calendar=solar&gender=male&birthplace=%E5%8C%97%E4%BA%AC&mode=custom');
  await expect(page.getByText('八字 AI 深度解读')).toBeVisible();
  await expect(page.getByText('报告依据会随请求传入')).toBeVisible();
  await page.getByRole('button', { name: '生成八字 AI 解读' }).click();
  await expect(page.getByText('正在推演命盘，请稍候')).toBeVisible();
  await expect(page.getByText('这是八字本地 mock AI 解读')).toBeVisible();

  await page.goto('/reports');
  await expect(page.getByText('八字 AI 解读')).toBeVisible();
  await expect(page.getByText('这是八字本地 mock AI 解读').first()).toBeVisible();
});

test('ziwei AI reading flow is saved with mocked DeepSeek response', async ({ page }) => {
  await setupSignedInCommercialMocks(page, {
    aiText: '【结论】这是紫微本地 mock AI 解读。\n\n【依据】依据传入的命身宫、星曜四化和大限流年上下文。',
  });

  await page.goto('/ziwei/chart?calendar=solar&year=1990&month=5&day=8&hour=12&minute=0&gender=male&astroType=heaven');
  await expect(page.getByText('紫微 AI 深度解读')).toBeVisible();
  await expect(page.getByText('解读依据会随请求传入')).toBeVisible();
  await page.getByRole('button', { name: '生成紫微 AI 解读' }).click();
  await expect(page.getByText('正在推演紫微命盘，请稍候')).toBeVisible();
  await expect(page.getByText('这是紫微本地 mock AI 解读')).toBeVisible();

  await page.goto('/reports');
  await expect(page.getByText('紫微 AI 解读')).toBeVisible();
  await expect(page.getByText('这是紫微本地 mock AI 解读').first()).toBeVisible();
});

test('combined bazi and liuyao AI report is saved with mocked DeepSeek response', async ({ page }) => {
  await setupSignedInCommercialMocks(page, {
    aiText: '【结论】这是双术合参本地 mock 报告。\n\n【合参依据】八字看长期结构，六爻看当下问事。',
  });

  await page.goto('/reports/combined');
  await page.getByLabel('出生时间').fill('1990-05-08T12:00');
  await page.getByLabel('起卦时间').fill('2026-06-18T09:30');
  await page.getByLabel('所问事项').fill('现在是否适合推进新项目？');
  await page.getByRole('button', { name: '生成双术合参报告' }).click();
  await expect(page.getByText('正在核对八字结构')).toBeVisible();
  await expect(page.getByText('这是双术合参本地 mock 报告')).toBeVisible();
  await expect(page.getByRole('link', { name: '6积分' })).toBeVisible();

  await page.getByRole('button', { name: '生成双术合参报告' }).click();
  await expect(page.getByText('这是双术合参本地 mock 报告')).toBeVisible();
  await expect(page.getByRole('link', { name: '6积分' })).toBeVisible();

  await page.goto('/reports');
  const combinedReport = page.getByRole('article').filter({ hasText: '现在是否适合推进新项目？' });
  await expect(combinedReport.getByText('双术合参', { exact: true })).toBeVisible();
  await expect(combinedReport.getByText('这是双术合参本地 mock 报告').first()).toBeVisible();
});

test('signed-in reports page shows balance and deletes own report', async ({ page }) => {
  await setupSignedInCommercialMocks(page, {
    reports: [
      createMockReport({
        id: '33333333-3333-4333-8333-333333333333',
        domain: 'combined',
        title: '双术合参：删除测试',
        question: '是否删除报告？',
        text: '【结论】这是一份可删除的本地报告。',
      }),
    ],
  });

  await page.goto('/reports');
  await expect(page.getByRole('link', { name: '8积分' })).toBeVisible();
  await expect(page.getByText('删除测试')).toBeVisible();
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: '删除报告' }).click();
  await expect(page.getByText('还没有 AI 报告。')).toBeVisible();
});

test('reports history loads older pages without dropping existing reports', async ({ page }) => {
  const reports = Array.from({ length: 65 }, (_, index) => createMockReport({
    id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
    title: `分页报告 ${index + 1}`,
    question: `分页问题 ${index + 1}`,
    createdAt: '2026-06-21T00:00:00.000Z',
  }));
  await setupSignedInCommercialMocks(page, { reports });

  await page.goto('/reports');
  await expect(page.getByText('分页报告 1', { exact: true })).toBeVisible();
  await expect(page.getByText('分页报告 30', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: '加载更早的报告' })).toBeVisible();
  await page.getByRole('button', { name: '加载更早的报告' }).click();
  await expect(page.getByText('分页报告 31', { exact: true })).toBeVisible();
  await expect(page.getByText('分页报告 1', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: '加载更早的报告' }).click();
  await expect(page.getByText('分页报告 65', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: '加载更早的报告' })).toHaveCount(0);
});

test('stale report requests cannot overwrite a newer filter result', async ({ page }) => {
  const reports = [
    createMockReport({ id: '00000000-0000-4000-8000-000000000001', domain: 'bazi', title: '旧筛选报告' }),
    createMockReport({ id: '00000000-0000-4000-8000-000000000002', domain: 'liuyao', title: '新筛选报告' }),
  ];
  await setupSignedInCommercialMocks(page, {
    reports,
    reportsDelayMs: (domain) => (domain === 'bazi' ? 600 : 0),
  });

  await page.goto('/reports');
  await page.getByRole('button', { name: '八字', exact: true }).click();
  await page.getByRole('button', { name: '六爻', exact: true }).click();
  await expect(page.getByText('新筛选报告', { exact: true })).toBeVisible();
  await expect(page.getByText('旧筛选报告', { exact: true })).toHaveCount(0);
  await page.waitForTimeout(700);
  await expect(page.getByText('新筛选报告', { exact: true })).toBeVisible();
  await expect(page.getByText('旧筛选报告', { exact: true })).toHaveCount(0);
});

test('insufficient credits shows a clear message and does not save report', async ({ page }) => {
  await setupSignedInCommercialMocks(page, { credits: 1 });

  await page.goto('/reports/combined');
  await page.getByLabel('所问事项').fill('积分不足时是否保存报告？');
  await page.getByRole('button', { name: '生成双术合参报告' }).click();
  await expect(page.getByText('积分不足，需要 2 积分')).toBeVisible();
  await expect(page.getByRole('link', { name: '1积分' })).toBeVisible();

  await page.goto('/reports');
  await expect(page.getByText('还没有 AI 报告。')).toBeVisible();
});

test('AI API failure shows an error and does not save report', async ({ page }) => {
  const mocks = await setupSignedInCommercialMocks(page);
  mocks.failNextAi();

  await page.goto('/reports/combined');
  await page.getByLabel('所问事项').fill('AI 失败时是否扣费？');
  await page.getByRole('button', { name: '生成双术合参报告' }).click();
  await expect(page.getByText('AI 解读暂时不可用，请稍后再试')).toBeVisible();
  await expect(page.getByRole('link', { name: '8积分' })).toBeVisible();

  await page.goto('/reports');
  await expect(page.getByText('还没有 AI 报告。')).toBeVisible();
});

test('navigating from home to compact chart route reveals content immediately', async ({ page }) => {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await page.locator('#main-content a[href="/liuyao"]').first().click();
  await expect(page).toHaveURL(/\/liuyao$/);
  await expect(page.locator('#main-content form')).toHaveAttribute('data-reveal', 'visible');
  await page.getByRole('button', { name: '确定起卦' }).click();
  await expect(page).toHaveURL(/\/liuyao\/reading\//);
  await expect(page.locator('#main-content [aria-label="六爻排盘图与纳甲"]')).toBeVisible();
});

test('hexagram detail page renders per-hexagram metadata and content', async ({ page }) => {
  await page.goto('/liuyao/hexagram/1');
  await page.waitForLoadState('networkidle');
  await expect(page).toHaveTitle(/乾为天 · 六十四卦 · 易解/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://yijing-pi.vercel.app/liuyao/hexagram/1');
  await expect(page.getByText('元亨利贞。')).toBeVisible();
});
