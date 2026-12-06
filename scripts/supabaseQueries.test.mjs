import assert from 'node:assert/strict';
import { CommercialError } from '../api/_commercial.js';
import {
  consumeAiRateLimit,
  ensureProfileAndStarterCredits,
  getCreditBalance,
} from '../api/_supabase.js';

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

// Existing profile should perform zero writes so custom display_name is preserved.
const existingWrites = [];
const existingProfileClient = {
  from(table) {
    return {
      select() {
        return {
          eq() {
            return {
              maybeSingle: async () => ({ data: { id: 'user-existing' }, error: null }),
            };
          },
        };
      },
      upsert(row, options) {
        existingWrites.push({ table, op: 'upsert', row, options });
        return { error: null };
      },
      insert(row) {
        existingWrites.push({ table, op: 'insert', row });
        return { error: null };
      },
    };
  },
};
await ensureProfileAndStarterCredits({ id: 'user-existing', email: 'a@example.com' }, { supabase: existingProfileClient });
assert.equal(existingWrites.length, 0, 'existing profile must not trigger redundant upsert or ledger insert');

// New user initializes profile with ignoreDuplicates and grants starter credits once.
const newUserWrites = [];
const newUserClient = {
  from(table) {
    return {
      select() {
        return {
          eq() {
            return {
              maybeSingle: async () => ({ data: null, error: null }),
            };
          },
        };
      },
      async upsert(row, options) {
        newUserWrites.push({ table, op: 'upsert', row, options });
        return { error: null };
      },
      async insert(row) {
        newUserWrites.push({ table, op: 'insert', row });
        return { error: null };
      },
    };
  },
};
await ensureProfileAndStarterCredits({ id: 'user-new', email: 'new@example.com' }, { supabase: newUserClient });
assert.equal(newUserWrites.length, 2);
assert.equal(newUserWrites[0].table, 'profiles');
assert.deepEqual(newUserWrites[0].options, { onConflict: 'id', ignoreDuplicates: true });
assert.equal(newUserWrites[1].table, 'credit_ledger');
assert.equal(newUserWrites[1].row.idempotency_key, 'starter:user-new');

console.log('shared Supabase query tests passed');
