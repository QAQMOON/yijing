import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { CommercialError } from '../api/_commercial.js';
import { getProcessedAiReportByIdempotencyKey } from '../api/_supabase.js';
import { createDeepSeekReadingHandler } from '../api/deepseek-reading.js';

function createQuery(result) {
  const state = { table: '', selected: '', filters: [] };
  const query = {
    select(columns) { state.selected = columns; return this; },
    eq(key, value) { state.filters.push([key, value]); return this; },
    async maybeSingle() { return result(state); },
  };
  return { query, state };
}

const ledger = {
  balance_after: 6,
  metadata: { report_id: '11111111-1111-1111-1111-111111111111' },
};
const reportId = ledger.metadata.report_id;
const calls = [];
const supabase = {
  from(table) {
    const call = { table, state: null };
    calls.push(call);
    const query = createQuery((state) => {
      call.state = state;
      if (table === 'credit_ledger') return { data: ledger, error: null };
      if (table === 'ai_reports') return { data: null, error: null };
      throw new Error(`Unexpected table ${table}`);
    });
    return query.query;
  },
};

await assert.rejects(
  getProcessedAiReportByIdempotencyKey({
    userId: '00000000-0000-0000-0000-000000000001',
    idempotencyKey: 'ai-report:test',
    supabase,
  }),
  (error) => {
    assert.ok(error instanceof CommercialError);
    assert.equal(error.status, 410);
    assert.equal(error.code, 'report_deleted');
    assert.match(error.message, /这份报告已删除/);
    return true;
  },
);

assert.deepEqual(calls.map((call) => call.table), ['credit_ledger', 'ai_reports']);
assert.deepEqual(calls[0].state.filters, [
  ['user_id', '00000000-0000-0000-0000-000000000001'],
  ['kind', 'consume'],
  ['idempotency_key', 'ai-report:test'],
]);
assert.deepEqual(calls[1].state.filters, [
  ['id', reportId],
  ['user_id', '00000000-0000-0000-0000-000000000001'],
]);

assert.equal(await getProcessedAiReportByIdempotencyKey({ userId: '', idempotencyKey: '' }), null);

let balanceLookups = 0;
let modelCalls = 0;
let reportSaves = 0;
const apiHandler = createDeepSeekReadingHandler({
  authenticateRequest: async () => ({ user: { id: '00000000-0000-0000-0000-000000000001' } }),
  ensureProfileAndStarterCredits: async () => {},
  getProcessedAiReportByIdempotencyKey: async () => {
    throw new CommercialError(410, 'report_deleted', '这份报告已删除，相同请求不能重新生成。');
  },
  getCreditBalance: async () => { balanceLookups += 1; return 6; },
  getSupabaseServiceClient: () => { throw new Error('Unexpected Supabase client use'); },
  consumeCreditAndSaveReport: async () => { reportSaves += 1; },
});
const apiReq = Readable.from([Buffer.from(JSON.stringify({
  domain: 'bazi',
  question: '事业',
  chart: { pillars: { year: { full: '甲子' }, month: { full: '丙寅' }, day: { full: '戊戌' }, hour: { full: '戊午' } } },
}))]);
apiReq.method = 'POST';
apiReq.url = '/api/deepseek-reading';
apiReq.headers = {};
const apiRes = {
  statusCode: 200,
  headers: {},
  body: '',
  setHeader(key, value) { this.headers[key.toLowerCase()] = value; },
  end(body = '') { this.body += String(body); },
};
const originalFetch = globalThis.fetch;
try {
  globalThis.fetch = async () => { modelCalls += 1; throw new Error('DeepSeek must not be called'); };
  await apiHandler(apiReq, apiRes);
} finally {
  globalThis.fetch = originalFetch;
}
assert.equal(apiRes.statusCode, 410);
assert.equal(JSON.parse(apiRes.body).error.code, 'report_deleted');
assert.equal(balanceLookups, 0, 'deleted replay should stop before balance lookup');
assert.equal(modelCalls, 0, 'deleted replay should stop before DeepSeek');
assert.equal(reportSaves, 0, 'deleted replay should stop before report save');

console.log('deleted report replay tests passed');
