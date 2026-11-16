// Admin routes: bearer ADMIN_TOKEN only; top runs with their chunks, replay verdicts, and closing a day.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { d1 } from './d1-shim.js';
import { handle } from '../../server/src/index.js';
import { decodeLog, encodeLog } from '../../src/runlog.js';
import { AUGMENTS } from '../../src/augments.js';
import { gzip } from '../../server/src/chunks.js';
import { REPLAY_DAYS } from '../../server/src/admin.js';

const SECRET = 'ab'.repeat(32);
const TOKEN = 'admin-token-' + 'x'.repeat(20);
const ADMIN = `Bearer ${TOKEN}`;
const T0 = new Date('2026-11-05T15:00:00Z');
const LATER = new Date(T0.getTime() + 120_000);
const DAY = '2026-11-05';
const env = (over = {}) => ({ DB: d1(), ORIGIN: 'https://x.test', SIM_VERSION: 'abc123def456', ADMIN_TOKEN: TOKEN, ...over });

const req = (e, method, path, auth, body, now = LATER) => handle(new Request('https://w.test' + path, {
  method, body: body === undefined ? undefined : JSON.stringify(body), headers: auth ? { authorization: auth } : {} }), e, now);
const post = (e, path, auth, body, now) => req(e, 'POST', path, auth, body, now);
const get = (e, path, auth) => req(e, 'GET', path, auth);

const b64 = (bytes) => btoa(String.fromCharCode(...bytes));
const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const chunk = (k) => b64(encodeLog({ v: 1, key: DAY, simVersion: 'abc123def456', firstMeet: false,
  entries: Array.from({ length: k }, () => ['s', 1 / 16, 0.5, -0.25, false]) }));
const ids = AUGMENTS.map((a) => a.id);
const result = (tierReached = 3) => ({ tierReached, cleared: false, build: [ids[0]], path: [{ source: 'draft', offers: [ids[0]], pick: ids[0] }],
  stats: { kills: 40, time: 70, levels: { [ids[0]]: 1 } } });

async function started(e, username) {
  const { id } = await (await post(e, '/accounts', null, { username, secret: SECRET })).json();
  const auth = `Bearer ${id}.${SECRET}`;
  const { runId } = await (await post(e, '/runs/start', auth, { simVersion: 'abc123def456', day: DAY }, T0)).json();
  return { auth, runId };
}
const checkpoint = (e, { auth, runId }, seq, tier, timeAlive, k = 3) =>
  post(e, `/runs/${runId}/checkpoint`, auth, { seq, tier, killed: false, timeAlive, clearTime: null, build: { [ids[0]]: 1 }, chunk: chunk(k) });
async function finished(e, username) {
  const r = await started(e, username);
  await checkpoint(e, r, 0, 2, 30);
  assert.deepEqual(await (await post(e, `/runs/${r.runId}/finish`, r.auth, { seq: 1, result: result(), chunk: chunk(2) })).json(), { status: 'passed' });
  return r;
}
const runRow = (e, runId) => e.DB.prepare('SELECT * FROM runs WHERE id = ?').bind(runId).first();
const chunkCount = (e, runId) => e.DB.prepare('SELECT COUNT(*) AS n FROM run_chunks WHERE run_id = ?').bind(runId).first('n');

test('admin routes without the token, with a wrong one, or with no ADMIN_TOKEN set are 401', async () => {
  const e = env(); const { runId } = await finished(e, 'Mat');
  const calls = [
    (a, x = e) => get(x, `/admin/days/${DAY}/top?n=50`, a),
    (a, x = e) => post(x, `/admin/runs/${runId}/verdict`, a, { verdict: 'verified', detail: '' }),
    (a, x = e) => post(x, `/admin/days/${DAY}/close`, a, {}),
  ];
  for (const call of calls) {
    for (const auth of [null, 'Bearer nope', TOKEN, `Bearer ${TOKEN}x`]) {
      const r = await call(auth);
      assert.equal(r.status, 401, String(auth));
      assert.deepEqual(await r.json(), { error: 'unauthorized' });
    }
    const unset = env({ ADMIN_TOKEN: undefined });
    assert.equal((await call(ADMIN, unset)).status, 401, 'no ADMIN_TOKEN');
    assert.equal((await call('Bearer ', env({ ADMIN_TOKEN: '' }))).status, 401, 'empty ADMIN_TOKEN');
  }
  assert.equal((await runRow(e, runId)).status, 'passed');
});

test('a mismatch is review while replay is unproven, rejected once REPLAY_PROVEN is "true"; verified sets verified', async () => {
  for (const [proven, status] of [[undefined, 'review'], ['false', 'review'], ['true', 'rejected']]) {
    const e = env({ REPLAY_PROVEN: proven }); const { runId } = await finished(e, 'Mat');
    const r = await post(e, `/admin/runs/${runId}/verdict`, ADMIN, { verdict: 'mismatch', detail: 'tier 3 != 5' });
    assert.equal(r.status, 200);
    assert.deepEqual(await r.json(), { status });
    const row = await runRow(e, runId);
    assert.deepEqual([row.status, row.reason], [status, 'tier 3 != 5']);
  }
  const e = env(); const { runId } = await finished(e, 'Mat');
  assert.deepEqual(await (await post(e, `/admin/runs/${runId}/verdict`, ADMIN, { verdict: 'verified', detail: '' })).json(), { status: 'verified' });
  assert.equal((await runRow(e, runId)).status, 'verified');
  assert.equal((await post(e, `/admin/runs/${runId}/verdict`, ADMIN, { verdict: 'maybe' })).status, 400);
  assert.equal((await post(e, '/admin/runs/nope/verdict', ADMIN, { verdict: 'verified' })).status, 404);
});

test('close turns a checkpointed unfinished run into abandoned, which stays ranked at its last checkpoint', async () => {
  const e = env();
  await finished(e, 'Done');
  const mid = await started(e, 'Midrun');
  await checkpoint(e, mid, 0, 2, 30);
  await checkpoint(e, mid, 1, 4, 80);
  const fresh = await started(e, 'Fresh');
  const r = await post(e, `/admin/days/${DAY}/close`, ADMIN, {});
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { abandoned: 2 });
  const row = await runRow(e, mid.runId);
  assert.deepEqual([row.status, row.tier, row.time_alive], ['abandoned', 4, 80]);
  assert.equal((await runRow(e, fresh.runId)).status, 'abandoned');
  assert.equal(await e.DB.prepare('SELECT closed FROM days WHERE day = ?').bind(DAY).first('closed'), 1);
  const rows = await (await get(e, `/days/${DAY}/board`)).json();
  assert.deepEqual(rows.map((x) => [x.position, x.username, x.tier]), [[1, 'Midrun', 4], [2, 'Done', 3]]);
  assert.equal((await checkpoint(e, mid, 2, 5, 110)).status, 409, 'an abandoned run takes no more checkpoints');
});

test('top lists counted runs in board order with their chunks as base64 in seq order, capped and validated', async () => {
  const e = env();
  const a = await finished(e, 'Done');
  const b = await started(e, 'Midrun');
  await checkpoint(e, b, 0, 2, 30, 4);
  await checkpoint(e, b, 1, 4, 80, 5);
  const bad = await started(e, 'Cheat');
  await checkpoint(e, bad, 0, 5, 60);  // too_fast: rejected
  const rows = await (await get(e, `/admin/days/${DAY}/top?n=50`, ADMIN)).json();
  assert.deepEqual(rows.map((r) => r.runId), [b.runId, a.runId]);
  assert.deepEqual(rows[0], { ...rows[0], simVersion: 'abc123def456', status: 'started', finished: false, tier: 4, killed: 0, tiebreak: 80, timeAlive: 80 });
  assert.deepEqual(rows[0].chunks.map((c) => [c.seq, decodeLog(fromB64(c.data)).entries.length]), [[0, 4], [1, 5]]);
  assert.equal(rows[1].finished, true);
  assert.equal(rows[1].chunks.length, 2);
  assert.equal((await (await get(e, `/admin/days/${DAY}/top?n=1`, ADMIN)).json()).length, 1);
  assert.equal((await (await get(e, `/admin/days/${DAY}/top`, ADMIN)).json()).length, 2);
  assert.equal((await get(e, `/admin/days/${DAY}/top?n=abc`, ADMIN)).status, 400);
  assert.equal((await get(e, `/admin/days/${DAY}/top?n=0`, ADMIN)).status, 400);
});

// Viral loop V3: players watch runs, so close keeps the day's chunks (rejected runs lose theirs) and drops those a week old.
test('close drops rejected chunks and those REPLAY_DAYS old, keeping the rest of the week watchable', async () => {
  const e = env();
  const seed = (id, day, status = 'passed') => e.DB.prepare('INSERT INTO runs (id, account_id, day, status, tier, killed, tiebreak, time_alive) VALUES (?, ?, ?, ?, 3, 0, 10, 10)')
    .bind(id, 'acc-' + id, day, status).run();
  const put = async (id) => e.DB.prepare('INSERT INTO run_chunks (run_id, seq, data) VALUES (?, 0, ?)').bind(id, await gzip(new Uint8Array([1, 2]))).run();
  const back = (n) => new Date(Date.parse(DAY + 'T00:00:00Z') - n * 86400000).toISOString().slice(0, 10);
  for (let i = 0; i < 205; i++) { await seed('r' + i, DAY); await put('r' + i); }
  await seed('cheat', DAY, 'rejected'); await put('cheat');
  await seed('week', back(6), 'verified'); await put('week');
  await seed('old', back(7), 'verified'); await put('old');
  assert.equal((await post(e, `/admin/days/${DAY}/close`, ADMIN, {})).status, 200);
  assert.equal(await chunkCount(e, 'r0'), 1);
  assert.equal(await chunkCount(e, 'r204'), 1, 'past the top 200 still watchable');
  assert.equal(await chunkCount(e, 'cheat'), 0, 'a rejected run is not');
  assert.equal(await chunkCount(e, 'week'), 1, '6 days back: still watchable');
  assert.equal(await chunkCount(e, 'old'), 0, `${REPLAY_DAYS} days back: dropped`);
  assert.equal((await (await get(e, `/admin/days/${DAY}/top?n=500`, ADMIN)).json()).length, 200, 'n caps at 200');
});

test('verify and reject are manual rulings on a review run: verified or rejected, detail kept as the reason', async () => {
  for (const [ruling, status] of [['verify', 'verified'], ['reject', 'rejected']]) {
    const e = env(); const { runId } = await finished(e, 'Mat');
    await post(e, `/admin/runs/${runId}/verdict`, ADMIN, { verdict: 'mismatch', detail: 'tier 3 != 5' });
    assert.equal((await runRow(e, runId)).status, 'review');
    const r = await post(e, `/admin/runs/${runId}/verdict`, ADMIN, { verdict: ruling, detail: 'watched the replay: ' + ruling });
    assert.deepEqual(await r.json(), { status });
    const row = await runRow(e, runId);
    assert.deepEqual([row.status, row.reason], [status, 'watched the replay: ' + ruling]);
  }
  const e = env(); const { runId } = await finished(e, 'Mat');
  await post(e, `/admin/runs/${runId}/verdict`, ADMIN, { verdict: 'reject', detail: 'x' });
  assert.deepEqual(await (await post(e, `/admin/runs/${runId}/verdict`, ADMIN, { verdict: 'verify', detail: 'y' })).json(), { status: 'rejected' }, 'rejected stays rejected');
});

test('a verdict that rejects a run deletes its chunks; verified and review runs keep them (players watch them, V3)', async () => {
  const cases = [[{ verdict: 'verified' }, {}, 2], [{ verdict: 'mismatch', detail: 'd' }, {}, 2], [{ verdict: 'mismatch', detail: 'd' }, { REPLAY_PROVEN: 'true' }, 0],
    [{ verdict: 'verify', detail: 'd' }, {}, 2], [{ verdict: 'reject', detail: 'd' }, {}, 0]];
  for (const [body, over, left] of cases) {
    const e = env(over); const { runId } = await finished(e, 'Mat');
    const other = await finished(e, 'Other');
    assert.equal(await chunkCount(e, runId), 2);
    assert.equal((await post(e, `/admin/runs/${runId}/verdict`, ADMIN, body)).status, 200);
    assert.equal(await chunkCount(e, runId), left, JSON.stringify([body, over]));
    assert.equal(await chunkCount(e, other.runId), 2, 'other runs keep theirs');
  }
});

// Viral loop V3: GET /runs/:id/replay is public: a counted run's name, outcome and gzipped chunks in seq order; a rejected or unknown run is 404.
test('replay serves a counted run with its chunks in seq order; rejected, unknown and chunkless runs are 404', async () => {
  const { gunzip } = await import('../../server/src/chunks.js');
  const e = env(); const r = await finished(e, 'Mat');
  const res = await get(e, `/runs/${r.runId}/replay`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.deepEqual([body.runId, body.day, body.username, body.simVersion, body.status, body.finished, body.tier >= 3, body.killed], [r.runId, DAY, 'Mat', 'abc123def456', 'passed', true, true, false]);
  const logs = await Promise.all(body.chunks.map(async (c) => decodeLog(await gunzip(fromB64(c)))));
  assert.deepEqual(logs.map((l) => l.entries.length), [3, 2]);
  assert.equal((await get(e, '/runs/nope/replay')).status, 404);
  await post(e, `/admin/runs/${r.runId}/verdict`, ADMIN, { verdict: 'verified' });
  assert.equal((await get(e, `/runs/${r.runId}/replay`)).status, 200, 'verified: still watchable');
  const bad = await finished(e, 'Cheat');
  await post(e, `/admin/runs/${bad.runId}/verdict`, ADMIN, { verdict: 'reject', detail: 'x' });
  assert.equal((await get(e, `/runs/${bad.runId}/replay`)).status, 404);
  const open = await started(e, 'Open');
  assert.equal((await get(e, `/runs/${open.runId}/replay`)).status, 404, 'a run still being dived is not served');
});
