import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { localApiPlugin } from '../vite.config.js';
import { consumeAiRateLimit } from '../api/_supabase.js';

function createRequest(pathname) {
  const request = Readable.from([]);
  request.method = 'POST';
  request.url = pathname;
  request.headers = { 'content-type': 'application/json' };
  return request;
}

async function invoke(plugin, pathname) {
  let middleware;
  await plugin.configureServer({
    middlewares: {
      use(handler) {
        middleware = handler;
      },
    },
  });

  assert.equal(typeof middleware, 'function');
  const response = {
    statusCode: 200,
    headers: new Map(),
    body: null,
    setHeader(name, value) {
      this.headers.set(name.toLowerCase(), value);
    },
    end(body = '') {
      this.body = Buffer.isBuffer(body) ? body.toString('utf8') : String(body);
    },
  };

  await middleware(createRequest(pathname), response, () => {
    throw new Error(`Unexpected fallthrough for ${pathname}`);
  });
  return response;
}

const originalFetch = globalThis.fetch;
let fetchCalls = 0;

const rpcCalls = [];
const rateLimitClient = {
  async rpc(name, params) {
    rpcCalls.push({ name, params });
    return { data: { allowed: true, retryAfter: 0, limit: 8, remaining: 7, resetAt: 123 }, error: null };
  },
};
const sharedLimit = await consumeAiRateLimit({
  userId: '00000000-0000-0000-0000-000000000001',
  route: 'deepseek-reading',
  windowSeconds: 600,
  limit: 8,
  dailyWindowSeconds: 86400,
  dailyLimit: 40,
  supabase: rateLimitClient,
});
assert.deepEqual(sharedLimit, { allowed: true, retryAfter: 0, limit: 8, remaining: 7, resetAt: 123 });
assert.equal(rpcCalls[0].name, 'consume_ai_rate_limit');
assert.equal(rpcCalls[0].params.target_user_id, '00000000-0000-0000-0000-000000000001');

try {
  globalThis.fetch = async () => {
    fetchCalls += 1;
    throw new Error('Unexpected upstream request');
  };

  const localPlugin = localApiPlugin({ deepseekApiKey: '' });
  const unavailableResponse = await invoke(localPlugin, '/api/deepseek-reading');
  assert.equal(unavailableResponse.statusCode, 503, '/api/deepseek-reading should fail closed without an upstream');
  assert.equal(JSON.parse(unavailableResponse.body).error.code, 'local_api_unavailable');
  assert.equal(fetchCalls, 0, 'the default local API configuration must not call any upstream');

  let fellThrough = false;
  let fallthroughMiddleware;
  await localPlugin.configureServer({ middlewares: { use(handler) { fallthroughMiddleware = handler; } } });
  await fallthroughMiddleware(createRequest('/api/metaphysics'), { setHeader() {}, end() {} }, () => {
    fellThrough = true;
  });
  assert.equal(fellThrough, true, 'removed /api/metaphysics route should fall through');

  let proxiedUrl = '';
  globalThis.fetch = async (url) => {
    proxiedUrl = String(url);
    return {
      status: 200,
      headers: new Map([['content-type', 'application/json']]),
      arrayBuffer: async () => Buffer.from('{"ok":true}'),
    };
  };

  const explicitProxy = localApiPlugin({ proxyTarget: 'https://preview.example/path-is-ignored', deepseekApiKey: '' });
  const response = await invoke(explicitProxy, '/api/deepseek-reading');
  assert.equal(response.statusCode, 200);
  assert.equal(proxiedUrl, 'https://preview.example/api/deepseek-reading');
  assert.equal(response.body, '{"ok":true}');

  proxiedUrl = '';
  const originalRequest = createRequest('/api/deepseek-reading');
  originalRequest.body = JSON.stringify({ domain: 'invalid' });
  const configuredDeepseek = localApiPlugin({
    proxyTarget: 'https://preview.example',
    deepseekApiKey: 'test-server-only-key',
  });
  let localMiddleware;
  await configuredDeepseek.configureServer({ middlewares: { use(handler) { localMiddleware = handler; } } });
  let localResponse = null;
  const deepseekResponse = {
    statusCode: 200,
    setHeader() {},
    end(body = '') { localResponse = Buffer.isBuffer(body) ? body.toString('utf8') : String(body); },
  };
  await localMiddleware(originalRequest, deepseekResponse, () => assert.fail('DeepSeek handler should run locally'));
  assert.equal(deepseekResponse.statusCode, 400, 'a configured local key should dispatch to the local handler');
  assert.match(localResponse, /排盘类型/);
  assert.equal(proxiedUrl, '', 'a local DeepSeek request must not proxy upstream');

  assert.throws(
    () => localApiPlugin({ proxyTarget: 'https://user:password@preview.example' }),
    /without credentials/,
  );
} finally {
  globalThis.fetch = originalFetch;
}

console.log('local API proxy tests passed');

await import('./localEnv.test.mjs');
