import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, unlinkSync, rmdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const fixture = mkdtempSync(path.join(tmpdir(), 'yijing-local-env-'));
const keys = [
  'DEEPSEEK_API_KEY', 'DEEPSEEK_MODEL', 'SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY',
  'VITE_SUPABASE_URL', 'AI_RATE_LIMIT_WINDOW_MS', 'AI_RATE_LIMIT_MAX', 'AI_DAILY_LIMIT_MAX',
  'YIJIE_TEST_UNRELATED',
];
const childEnv = { ...process.env };
for (const key of keys) delete childEnv[key];
childEnv.DEEPSEEK_MODEL = 'shell-model';

const configUrl = new URL('../vite.config.js', import.meta.url).href;
const apiUrl = new URL('../api/deepseek-reading.js', import.meta.url).href;
const probe = `
  import assert from 'node:assert/strict';
  import { Readable } from 'node:stream';
  const { default: config } = await import(${JSON.stringify(configUrl)});
  const result = await config({ mode: 'development', command: process.argv[1] });
  if (process.argv[1] === 'build') {
    assert.equal(process.env.DEEPSEEK_API_KEY, undefined);
    assert.equal(process.env.SUPABASE_SERVICE_ROLE_KEY, undefined);
  } else {
    assert.equal(process.env.DEEPSEEK_API_KEY, 'local-test-key');
    assert.equal(process.env.DEEPSEEK_MODEL, 'shell-model');
    assert.equal(process.env.SUPABASE_URL, 'https://local-test.invalid');
    assert.equal(process.env.SUPABASE_SERVICE_ROLE_KEY, 'local-test-service-key');
    assert.equal(process.env.YIJIE_TEST_UNRELATED, undefined);
    await result.plugins.find(p => p.name === 'local-api').configureServer({
      middlewares: { use() {} },
    });
    const { createDeepSeekReadingHandler } = await import(${JSON.stringify(apiUrl)});
    let rateOptions;
    const handler = createDeepSeekReadingHandler({
      authenticateRequest: async () => ({ user: { id: 'test-user' } }),
      ensureProfileAndStarterCredits: async () => {},
      getProcessedAiReportByIdempotencyKey: async () => null,
      getCreditBalance: async () => 8,
      consumeAiRateLimit: async (options) => {
        rateOptions = options;
        return { allowed: false, retryAfter: 1, limit: 3, remaining: 0, resetAt: 1 };
      },
    });
    const response = { statusCode: 200, setHeader() {}, end() {} };
    const request = Readable.from([Buffer.from(JSON.stringify({
      domain: 'bazi', chart: { pillars: {
        year: { full: '甲子' }, month: { full: '丙寅' },
        day: { full: '戊戌' }, hour: { full: '戊午' },
      } },
    }))]);
    request.method = 'POST';
    request.headers = {};
    await handler(request, response);
    assert.equal(response.statusCode, 429);
    assert.equal(rateOptions.windowSeconds, 120);
    assert.equal(rateOptions.limit, 3);
    assert.equal(rateOptions.dailyLimit, 7);
  }
`;

try {
  writeFileSync(path.join(fixture, '.env'), [
    'DEEPSEEK_API_KEY=local-test-key',
    'DEEPSEEK_MODEL=file-model',
    'SUPABASE_URL=https://local-test.invalid',
    'SUPABASE_SERVICE_ROLE_KEY=local-test-service-key',
    'AI_RATE_LIMIT_WINDOW_MS=120000',
    'AI_RATE_LIMIT_MAX=3',
    'AI_DAILY_LIMIT_MAX=7',
    'YIJIE_TEST_UNRELATED=must-not-be-exported',
  ].join('\n'));
  for (const command of ['serve', 'build']) {
    const run = spawnSync(process.execPath, ['--input-type=module', '-e', probe, command], {
      cwd: fixture,
      env: childEnv,
      encoding: 'utf8',
      timeout: 30000,
    });
    assert.equal(run.status, 0, `local .env ${command} regression failed: ${run.error || run.stderr}`);
  }
} finally {
  unlinkSync(path.join(fixture, '.env'));
  rmdirSync(fixture);
}

console.log('local API .env initialization tests passed');
