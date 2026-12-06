import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { CommercialError } from '../api/_commercial.js';
import { createReportsHandler } from '../api/reports.js';

const ownUserId = '00000000-0000-0000-0000-000000000001';
const otherUserId = '00000000-0000-0000-0000-000000000002';
const ownReportId = '11111111-1111-1111-1111-111111111111';
const otherReportId = '22222222-2222-2222-2222-222222222222';
const createdAt = '2026-06-21T00:00:00Z';

function createRequest({ method = 'GET', url = '/api/reports', body = '', headers = {} } = {}) {
  const req = Readable.from(body ? [Buffer.from(body)] : []);
  req.method = method;
  req.url = url;
  req.headers = headers;
  return req;
}

function createResponse() {
  return {
    statusCode: 200,
    headers: {},
    body: '',
    setHeader(key, value) {
      this.headers[key.toLowerCase()] = value;
    },
    end(chunk = '') {
      this.body += chunk;
    },
  };
}

function matchesFilters(row, filters) {
  return filters.every(([key, value]) => row[key] === value);
}

function createReportsQuery(state) {
  return {
    mode: 'select',
    selectedColumns: '',
    filters: [],
    cursor: null,
    limitValue: 0,
    delete() {
      this.mode = 'delete';
      return this;
    },
    select(columns = '') {
      this.selectedColumns = columns;
      if (this.mode === 'select') state.lastSelectedColumns = columns;
      return this;
    },
    eq(key, value) {
      this.filters.push([key, value]);
      return this;
    },
    order() {
      return this;
    },
    or(expression) {
      const match = /^created_at\.lt\.(.+),and\(created_at\.eq\.(.+),id\.lt\.([0-9a-f-]+)\)$/i.exec(expression);
      assert.ok(match, `unexpected cursor expression: ${expression}`);
      assert.equal(match[1], match[2]);
      this.cursor = { createdAt: match[1], id: match[3] };
      return this;
    },
    limit(value) {
      this.limitValue = value;
      return this;
    },
    async execute() {
      if (this.mode === 'delete') {
        const deleted = state.reports.filter((row) => matchesFilters(row, this.filters));
        state.reports = state.reports.filter((row) => !matchesFilters(row, this.filters));
        return { data: deleted.map((row) => ({ id: row.id })), error: null };
      }

      let rows = state.reports.filter((row) => matchesFilters(row, this.filters));
      if (this.cursor) {
        rows = rows.filter((row) => row.created_at < this.cursor.createdAt || (row.created_at === this.cursor.createdAt && row.id < this.cursor.id));
      }
      rows = rows.sort((left, right) => right.created_at.localeCompare(left.created_at) || right.id.localeCompare(left.id));
      return { data: rows.slice(0, this.limitValue), error: null };
    },
    then(resolve, reject) {
      return this.execute().then(resolve, reject);
    },
  };
}

function createSupabase(state) {
  return {
    from(table) {
      assert.equal(table, 'ai_reports');
      return createReportsQuery(state);
    },
  };
}

function createReport(overrides = {}) {
  return {
    id: ownReportId,
    user_id: ownUserId,
    domain: 'bazi',
    title: '八字报告',
    question: '事业',
    style: 'plain',
    depth: 'brief',
    provider: 'deepseek',
    model: 'deepseek-chat',
    cost: 2,
    content: '报告正文',
    chart: { test: true },
    usage: null,
    created_at: '2026-06-21T00:00:00Z',
    ...overrides,
  };
}

async function invoke(handler, options) {
  const req = createRequest(options);
  const res = createResponse();
  await handler(req, res);
  return {
    status: res.statusCode,
    headers: res.headers,
    payload: res.body ? JSON.parse(res.body) : null,
  };
}

function createHandler(state, overrides = {}) {
  return createReportsHandler({
    authenticateRequest: async () => ({ user: { id: ownUserId } }),
    ensureProfileAndStarterCredits: async () => {},
    getSupabaseServiceClient: () => createSupabase(state),
    ...overrides,
  });
}

{
  const state = {
    reports: [
      createReport(),
      createReport({ id: otherReportId, user_id: otherUserId, domain: 'bazi', title: '他人报告' }),
      createReport({ id: '33333333-3333-3333-3333-333333333333', user_id: ownUserId, domain: 'liuyao' }),
    ],
  };
  const response = await invoke(createHandler(state), {
    method: 'GET',
    url: '/api/reports?domain=bazi',
  });

  assert.equal(response.status, 200);
  assert.equal(response.payload.reports.length, 1);
  assert.equal(response.payload.reports[0].id, ownReportId);
  assert.ok(!state.lastSelectedColumns.includes('chart'), 'list query should not select heavy chart JSONB column');
}

{
  const state = { reports: Array.from({ length: 65 }, (_, index) => createReport({
    id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
    created_at: createdAt,
    question: `问题 ${index + 1}`,
  })) };
  const handler = createHandler(state);
  const first = await invoke(handler, { method: 'GET' });
  assert.equal(first.status, 200);
  assert.equal(first.payload.reports.length, 30);
  assert.equal(first.payload.hasMore, true);
  assert.ok(first.payload.nextCursor);

  const second = await invoke(handler, { method: 'GET', url: `/api/reports?cursor=${encodeURIComponent(first.payload.nextCursor)}` });
  assert.equal(second.status, 200);
  assert.equal(second.payload.reports.length, 30);
  assert.equal(second.payload.hasMore, true);

  const third = await invoke(handler, { method: 'GET', url: `/api/reports?cursor=${encodeURIComponent(second.payload.nextCursor)}` });
  assert.equal(third.status, 200);
  assert.equal(third.payload.reports.length, 5);
  assert.equal(third.payload.hasMore, false);
  assert.equal(new Set([...first.payload.reports, ...second.payload.reports, ...third.payload.reports].map((report) => report.id)).size, 65);
}

{
  const response = await invoke(createHandler({ reports: [] }), {
    method: 'GET',
    url: '/api/reports?cursor=not-a-valid-cursor',
  });
  assert.equal(response.status, 400);
  assert.equal(response.payload.error.code, 'invalid_cursor');
}

{
  const response = await invoke(createHandler({ reports: [] }, {
    authenticateRequest: async () => {
      throw new CommercialError(401, 'unauthorized', '请先登录后再继续');
    },
  }), { method: 'GET' });

  assert.equal(response.status, 401);
  assert.equal(response.payload.error.code, 'unauthorized');
}

{
  const state = { reports: [createReport()] };
  const response = await invoke(createHandler(state), {
    method: 'DELETE',
    body: JSON.stringify({ id: 'not-a-uuid' }),
  });

  assert.equal(response.status, 400);
  assert.equal(response.payload.error.code, 'validation_error');
  assert.equal(state.reports.length, 1);
}

{
  const state = { reports: [createReport(), createReport({ id: otherReportId, user_id: otherUserId })] };
  const response = await invoke(createHandler(state), {
    method: 'DELETE',
    body: JSON.stringify({ id: otherReportId }),
  });

  assert.equal(response.status, 404);
  assert.equal(response.payload.error.code, 'report_not_found');
  assert.equal(state.reports.some((report) => report.id === otherReportId), true);
}

{
  const state = { reports: [] };
  const response = await invoke(createHandler(state), {
    method: 'DELETE',
    body: JSON.stringify({ id: ownReportId }),
  });

  assert.equal(response.status, 404);
  assert.equal(response.payload.error.code, 'report_not_found');
}

{
  const state = { reports: [createReport()] };
  const response = await invoke(createHandler(state), {
    method: 'DELETE',
    body: JSON.stringify({ id: ownReportId }),
  });

  assert.equal(response.status, 200);
  assert.equal(state.reports.length, 0);
}

{
  const response = await invoke(createHandler({ reports: [] }), {
    method: 'DELETE',
    body: JSON.stringify({ id: ownReportId, padding: 'x'.repeat(20 * 1024) }),
  });

  assert.equal(response.status, 413);
  assert.equal(response.payload.error.code, 'request_too_large');
}

{
  const response = await invoke(createHandler({ reports: [] }), {
    method: 'DELETE',
    body: '{"id":',
  });

  assert.equal(response.status, 400);
  assert.equal(response.payload.error.code, 'validation_error');
}

console.log('reportsApi unit tests passed');
