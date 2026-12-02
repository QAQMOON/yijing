import assert from 'node:assert/strict';
import { CommercialError } from '../api/_commercial.js';
import { consumeAiRateLimit, getCreditBalance } from '../api/_supabase.js';

const calls = [];
const supabase = {
  async rpc(name, params) {
    calls.push({ name, params });
    if (name === 'get_credit_balance') return { data: 12345, error: null };
    if (name === 'consume_ai_rate_limit') return {
      data: { allowed: false, retryAfter: 19, limit: 8, remaining: 0, resetAt: 1_800_000_019 },
      error: null,
    };
    throw new Error(`Unexpected RPC: ${name}`);
  },
};

assert.equal(await getCreditBalance('user-1', { supabase }), 12345);
assert.deepEqual(calls[0], {
  name: 'get_credit_balance',
  params: { target_user_id: 'user-1' },
});

const limited = await consumeAiRateLimit({
  userId: 'user-1',
  route: 'deepseek-reading',
  windowSeconds: 600,
  limit: 8,
  dailyWindowSeconds: 86400,
  dailyLimit: 40,
  supabase,
});
assert.deepEqual(limited, {
  allowed: false,
  retryAfter: 19,
  limit: 8,
  remaining: 0,
  resetAt: 1_800_000_019,
});
assert.deepEqual(calls[1], {
  name: 'consume_ai_rate_limit',
  params: {
    target_user_id: 'user-1',
    target_route: 'deepseek-reading',
    short_window_seconds: 600,
    short_limit: 8,
    daily_window_seconds: 86400,
    daily_limit: 40,
  },
});

const unavailable = { rpc: async () => ({ data: null, error: { message: 'database unavailable' } }) };
await assert.rejects(getCreditBalance('user-1', { supabase: unavailable }), (error) => {
  assert.ok(error instanceof CommercialError);
  assert.equal(error.code, 'credit_load_failed');
  return true;
});
await assert.rejects(consumeAiRateLimit({ userId: 'user-1', route: 'deepseek-reading', windowSeconds: 600, limit: 8, dailyWindowSeconds: 86400, dailyLimit: 40, supabase: unavailable }), (error) => {
  assert.ok(error instanceof CommercialError);
  assert.equal(error.code, 'rate_limit_unavailable');
  return true;
});

console.log('shared Supabase query tests passed');
