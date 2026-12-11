import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { triage } from '../approval-triage.mjs';
const now = Date.parse('2026-12-11T12:00:00Z');
const row = (extra = {}) => ({ id: 'synthetic-one', status: 'pending', createdAt: '2026-12-11T11:00:00Z', expiresAt: '2026-12-13T12:00:00Z', amount: '0.1', currency: 'USDC', ...extra });
const response = items => ({ statusCode: 200, body: { items, hasMore: false } });
test('classifies empty and current queues without authorizing payment', () => {
  assert.equal(triage(response([]), now).needsAttention, false);
  const out = triage(response([row()]), now); assert.equal(out.counts.current, 1); assert.equal(out.paymentAuthority, 'none');
});
test('reports urgent, ageing and expired approvals with exact separate totals', () => {
  const out = triage(response([
    row({ id: 'urgent', expiresAt: '2026-12-11T13:00:00Z' }),
    row({ id: 'ageing', createdAt: '2026-12-09T11:00:00Z', amount: '0.2' }),
    row({ id: 'expired', expiresAt: '2026-12-11T12:00:00Z', amount: '10000' }),
    row({ id: 'other-asset', currency: 'EURC', amount: '9007199254740993.123456789123456789' }),
  ]), now);
  assert.equal(out.counts.urgent, 1); assert.equal(out.counts.ageing, 1); assert.equal(out.counts.expired, 1);
  assert.deepEqual(out.activePendingAmountsByCurrency, { EURC: '9007199254740993.123456789123456789', USDC: '0.3' });
  assert.equal(out.needsAttention, true);
});
test('authorization, rate limit and server errors are blocked, not empty successes', () => {
  for (const [status, reason] of [[401,'authorization_required'],[403,'authorization_required'],[429,'rate_limited'],[503,'upstream_failed'],[302,'upstream_failed']]) {
    assert.equal(triage({ statusCode: status, body: { token: 'DO_NOT_EXPORT' } }, now).reason, reason);
  }
});
test('invalid schema and clock are blocked', () => {
  for (const body of [null, {}, {items: []}, {items: [], hasMore: 'false'}, {items: Array(101).fill(row()), hasMore: false}]) assert.equal(triage({statusCode: 200, body}, now).outcome, 'blocked');
  assert.equal(triage(response([]), NaN).reason, 'invalid_clock');
});
test('invalid rows and duplicate IDs cannot inflate totals or claim success', () => {
  for (const bad of [null, row({amount: '1e20'}), row({amount: -1}), row({amount: '-1'}), row({amount: '01'}), row({createdAt:'no'}), row({createdAt:'2027-01-01'}), row({status:'unknown'}), row({currency:'<script>'})]) {
    const out = triage(response([bad]), now); assert.equal(out.counts.invalid, 1); assert.equal(out.needsAttention, true);
  }
  const out = triage(response([row(), row()]), now); assert.equal(out.counts.duplicate, 1); assert.equal(out.activePendingAmountsByCurrency.USDC, '0.1');
});
test('pending-only totals exclude reviewed approvals and flag incomplete coverage', () => {
  const out = triage(response([row({status:'approved'})]), now); assert.equal(out.counts.notPending, 1); assert.deepEqual(out.activePendingAmountsByCurrency, {});
  for (const patch of [{hasMore:true}, {nextCursor:'opaque'}, {items:Array.from({length:100}, (_, i) => row({id:String(i)}))}]) {
    const r = response([]); Object.assign(r.body, patch); assert.equal(triage(r, now).coverage, 'incomplete_queue');
  }
});
test('sanitized output excludes raw IDs, reason, recipient, organization and headers', () => {
  const r = response([row({id:'PRIVATE_ID', organizationId:'PRIVATE_ORG', reason:'PRIVATE_TEXT', recipient:'PRIVATE_ADDRESS'})]); r.headers = { authorization:'PRIVATE_KEY' };
  assert.doesNotMatch(JSON.stringify(triage(r, now)), /PRIVATE/);
});
test('export has fixed GET, protected auth selection, no redirect, no credentials or pinned data', async () => {
  const wf = JSON.parse(await readFile(new URL('../approval-triage.workflow.json', import.meta.url)));
  const http = wf.nodes.filter(n => n.type === 'n8n-nodes-base.httpRequest'); assert.equal(http.length, 1);
  assert.equal(http[0].parameters.method, 'GET'); assert.equal(http[0].parameters.url, 'https://app.payagentic.ai/v1/approvals');
  assert.equal(http[0].parameters.options.redirect.redirect.followRedirects, false); assert.equal(http[0].parameters.authentication, 'genericCredentialType');
  assert.ok(wf.nodes.every(n => !n.credentials)); assert.deepEqual(wf.pinData, {}); assert.equal(wf.active, false);
  const names = new Set(wf.nodes.map(n => n.name));
  for (const outputs of Object.values(wf.connections)) for (const branch of outputs.main) for (const edge of branch) assert.ok(names.has(edge.node));
  const code = wf.nodes.find(n => n.name === 'Triage returned approvals').parameters.jsCode;
  const fixedDate = class extends Date { static now() {return now;} };
  const result = runInNewContext(`(function(){${code}})()`, { $input: {first: () => ({json:response([row()])})}, Date: fixedDate });
  assert.equal(result[0].json.counts.current, 1);
  assert.equal(wf.nodes.filter(n => n.type === 'n8n-nodes-base.stickyNote').length, 2);
});
