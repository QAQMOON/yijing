import assert from 'node:assert/strict';
import { fetchJsonWithTimeout } from '../api/deepseek-reading.js';
import { fetchArrayBufferWithTimeout, setCachedResult } from '../api/liuyao-reading.js';

// 1. DeepSeek body stall should trigger AbortError even after response headers resolve.
let deepseekSignalAborted = false;
await assert.rejects(
  fetchJsonWithTimeout(
    'https://api.deepseek.example/chat/completions',
    { method: 'POST' },
    {
      timeoutMs: 30,
      fetchImpl: async (_url, options) => {
        options.signal.addEventListener('abort', () => {
          deepseekSignalAborted = true;
        });
        return {
          ok: true,
          status: 200,
          json: () => new Promise(() => {}),
        };
      },
    },
  ),
  (error) => error?.name === 'AbortError',
);
assert.equal(deepseekSignalAborted, true, 'DeepSeek stalled body read should abort signal');

// 2. DeepSeek valid response completes cleanly and returns parsed JSON.
const okJson = await fetchJsonWithTimeout(
  'https://api.deepseek.example/chat/completions',
  { method: 'POST' },
  {
    timeoutMs: 200,
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      json: async () => ({ choices: [{ message: { content: 'ok' } }] }),
    }),
  },
);
assert.equal(okJson.data.choices[0].message.content, 'ok');

// 3. LiuYao body stall should trigger AbortError even after response headers resolve.
let liuyaoSignalAborted = false;
await assert.rejects(
  fetchArrayBufferWithTimeout(
    'https://p.china95.example/liuyao/liuyao.asp',
    { method: 'POST' },
    {
      timeoutMs: 30,
      fetchImpl: async (_url, options) => {
        options.signal.addEventListener('abort', () => {
          liuyaoSignalAborted = true;
        });
        return {
          ok: true,
          status: 200,
          arrayBuffer: () => new Promise(() => {}),
        };
      },
    },
  ),
  (error) => error?.name === 'AbortError',
);
assert.equal(liuyaoSignalAborted, true, 'LiuYao stalled body read should abort signal');

// 4. LiuYao responseCache enforces maxItems cap by evicting oldest entries.
const cache = new Map();
setCachedResult('k1', { text: '1' }, cache, 2);
setCachedResult('k2', { text: '2' }, cache, 2);
setCachedResult('k3', { text: '3' }, cache, 2);
assert.equal(cache.size, 2);
assert.equal(cache.has('k1'), false);
assert.equal(cache.has('k2'), true);
assert.equal(cache.has('k3'), true);

// Updating an existing key refreshes its recency without growing size.
setCachedResult('k2', { text: '2-updated' }, cache, 2);
setCachedResult('k4', { text: '4' }, cache, 2);
assert.equal(cache.size, 2);
assert.equal(cache.has('k3'), false);
assert.equal(cache.get('k2').result.text, '2-updated');
assert.equal(cache.has('k4'), true);

console.log('upstreamReliability unit tests passed');
