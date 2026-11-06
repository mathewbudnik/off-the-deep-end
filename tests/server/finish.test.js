// Checkpoints and finish: authed, owner only, idempotent per seq, closed once finished.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { d1 } from './d1-shim.js';
import { handle } from '../../server/src/index.js';
import { encodeLog } from '../../src/runlog.js';
import { AUGMENTS } from '../../src/augments.js';

const SECRET = 'ab'.repeat(32);
const T0 = new Date('2026-11-05T15:00:00Z');
const LATER = new Date(T0.getTime() + 120_000);
const env = () => ({ DB: d1(), ORIGIN: 'https://x.test', SIM_VERSION: 'abc123def456' });

const post = (e, path, auth, body, now = LATER) => handle(new Request('https://w.test' + path, {
  method: 'POST', body: JSON.stringify(body), headers: auth ? { authorization: auth } : {} }), e, now);

async function account(e, username = 'Mat') {
  const { id } = await (await post(e, '/accounts', null, { username, secret: SECRET })).json();
  return `Bearer ${id}.${SECRET}`;
}
async function started(e) {
  const auth = await account(e);
  const { runId } = await (await post(e, '/runs/start', auth, { simVersion: 'abc123def456' }, T0)).json();
  return { auth, runId };
}

const b64 = (bytes) => btoa(String.fromCharCode(...bytes));
const chunk = (entries) => b64(encodeLog({ v: 1, key: '2026-11-05', simVersion: 'abc123def456', firstMeet: false, entries }));
const steps = (n) => Array.from({ length: n }, () => ['s', 1 / 16, 0.5, -0.25, false]);
const cp = (seq, extra = {}) => ({ seq, tier: 2, killed: false, timeAlive: 30, clearTime: null, build: { a: 1 }, chunk: chunk(steps(3)), ...extra });

const ids = AUGMENTS.map((a) => a.id);
const result = (over = {}) => ({
  tierReached: 3, cleared: false, build: [ids[0]],
  path: [{ source: 'draft', offers: [ids[0]], pick: ids[0] }],
  stats: { kills: 40, time: 70, levels: { [ids[0]]: 1 } }, ...over,
});

const chunks = (e, runId) => e.DB.prepare('SELECT seq, data FROM run_chunks WHERE run_id = ? ORDER BY seq').bind(runId).all().then((r) => r.results);
const runRow = (e, runId) => e.DB.prepare('SELECT * FROM runs WHERE id = ?').bind(runId).first();

test('a checkpoint stores its chunk and updates the rank columns, status stays started', async () => {
  const e = env(); const { auth, runId } = await started(e);
  const r = await post(e, `/runs/${runId}/checkpoint`, auth, cp(0));
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { ok: true });
  const run = await runRow(e, runId);
  assert.equal(run.status, 'started');
  assert.deepEqual([run.tier, run.killed, run.tiebreak, run.time_alive], [2, 0, 30, 30]);
  const [c] = await chunks(e, runId);
  assert.equal(c.seq, 0);
  assert.equal(new TextDecoder().decode(new Uint8Array(c.data)).includes('"S"'), true);
});

test('a repeated checkpoint seq does not duplicate a chunk', async () => {
  const e = env(); const { auth, runId } = await started(e);
  assert.equal((await post(e, `/runs/${runId}/checkpoint`, auth, cp(0))).status, 200);
  const again = await post(e, `/runs/${runId}/checkpoint`, auth, cp(0, { tier: 5 }));
  assert.equal(again.status, 200);
  const clash = await post(e, `/runs/${runId}/checkpoint`, auth, cp(0, { chunk: chunk(steps(9)) }));
  assert.equal(clash.status, 409);
  assert.deepEqual(await clash.json(), { error: 'conflict' });
  const cs = await chunks(e, runId);
  assert.equal(cs.length, 1);
  assert.equal((await runRow(e, runId)).tier, 2, 'the repeat changes nothing');
  assert.equal((await post(e, `/runs/${runId}/checkpoint`, auth, cp(1, { tier: 3 }))).status, 200);
  assert.equal((await chunks(e, runId)).length, 2);
  assert.equal((await runRow(e, runId)).tier, 3);
});

test('a run ticketed before the day moved to a new sim still finishes as passed', async () => {
  const e = env(); const { auth, runId } = await started(e);
  await e.DB.prepare("UPDATE days SET sim_version = 'newer0000000'").run(); // the rollover deploy, mid-run
  const r = await post(e, `/runs/${runId}/finish`, auth, { seq: 0, result: result(), chunk: chunk(steps(2)) }, LATER);
  assert.deepEqual(await r.json(), { status: 'passed' });
  assert.equal((await runRow(e, runId)).sim_version, 'abc123def456');
});

test('an honest finish passes; the run closes', async () => {
  const e = env(); const { auth, runId } = await started(e);
  await post(e, `/runs/${runId}/checkpoint`, auth, cp(0));
  const r = await post(e, `/runs/${runId}/finish`, auth, { seq: 1, result: result(), chunk: chunk(steps(2)) }, LATER);
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { status: 'passed' });
  const run = await runRow(e, runId);
  assert.equal(run.status, 'passed');
  assert.deepEqual([run.tier, run.killed, run.tiebreak, run.time_alive, run.kills], [3, 0, 70, 70, 40]);
  assert.equal(run.finished_at, LATER.getTime());
  assert.equal(run.day, '2026-11-05');
  assert.deepEqual(JSON.parse(run.build), { [ids[0]]: 1 });
  assert.equal((await chunks(e, runId)).length, 2);
  const cpAgain = await post(e, `/runs/${runId}/checkpoint`, auth, cp(2));
  assert.equal(cpAgain.status, 409);
  assert.deepEqual(await cpAgain.json(), { error: 'closed' });
  const retry = await post(e, `/runs/${runId}/finish`, auth, { seq: 1, result: result(), chunk: chunk(steps(2)) });
  assert.equal(retry.status, 200);
  assert.deepEqual(await retry.json(), { status: 'passed' });
  assert.equal((await chunks(e, runId)).length, 2);
});

test('a finish whose seq holds different bytes is a conflict', async () => {
  const e = env(); const { auth, runId } = await started(e);
  await post(e, `/runs/${runId}/checkpoint`, auth, cp(0));
  const r = await post(e, `/runs/${runId}/finish`, auth, { seq: 0, result: result(), chunk: chunk(steps(5)) });
  assert.equal(r.status, 409);
  assert.deepEqual(await r.json(), { error: 'conflict' });
  assert.equal((await runRow(e, runId)).status, 'started');
  const ok = await post(e, `/runs/${runId}/finish`, auth, { seq: 0, result: result(), chunk: chunk(steps(3)) });
  assert.deepEqual(await ok.json(), { status: 'passed' }, 'the same bytes are idempotent');
});

test('a checkpoint that fails the time checks rejects the run', async () => {
  for (const [body, reason] of [[cp(0, { timeAlive: 200 }), 'wall_time'], [cp(0, { tier: 5, timeAlive: 60 }), 'too_fast']]) {
    const e = env(); const { auth, runId } = await started(e);
    const r = await post(e, `/runs/${runId}/checkpoint`, auth, body);
    assert.equal(r.status, 200);
    assert.deepEqual(await r.json(), { status: 'rejected', reason });
    const run = await runRow(e, runId);
    assert.deepEqual([run.status, run.reason], ['rejected', reason]);
    assert.equal((await post(e, `/runs/${runId}/checkpoint`, auth, cp(1))).status, 409);
    const fin = await post(e, `/runs/${runId}/finish`, auth, { seq: 2, result: result(), chunk: chunk([]) });
    assert.deepEqual([fin.status, await fin.json()], [200, { status: 'rejected', reason }]);
  }
});

test('killed at tier 6 with no clear time is invalid', async () => {
  const e = env(); const { auth, runId } = await started(e);
  const r = await post(e, `/runs/${runId}/checkpoint`, auth, cp(0, { tier: 6, killed: true, timeAlive: 130, clearTime: null }));
  assert.equal(r.status, 400);
  const f = await post(e, `/runs/${runId}/finish`, auth, { seq: 0, result: result({ tierReached: 6, cleared: true, stats: { kills: 1, time: 110, levels: { [ids[0]]: 1 } } }), chunk: chunk([]) });
  assert.equal(f.status, 400);
  assert.equal((await runRow(e, runId)).status, 'started');
});

test('a forged finish is rejected with its reason', async () => {
  const e = env(); const { auth, runId } = await started(e);
  const r = await post(e, `/runs/${runId}/finish`, auth, { seq: 0, result: result({ stats: { kills: 1, time: 500, levels: { [ids[0]]: 1 } } }), chunk: chunk([]) }, LATER);
  assert.deepEqual(await r.json(), { status: 'rejected', reason: 'wall_time' });
  const retry = await post(e, `/runs/${runId}/finish`, auth, { seq: 0, result: result(), chunk: chunk([]) });
  assert.deepEqual([retry.status, await retry.json()], [200, { status: 'rejected', reason: 'wall_time' }]);
  const run = await runRow(e, runId);
  assert.equal(run.status, 'rejected');
  assert.equal(run.reason, 'wall_time');
});

test('only the owner may post; no auth is 401, an unknown run 404', async () => {
  const e = env(); const { runId } = await started(e);
  const other = await account(e, 'Other');
  for (const path of ['checkpoint', 'finish']) {
    const body = path === 'checkpoint' ? cp(0) : { seq: 0, result: result(), chunk: chunk([]) };
    assert.equal((await post(e, `/runs/${runId}/${path}`, other, body)).status, 403);
    assert.equal((await post(e, `/runs/${runId}/${path}`, null, body)).status, 401);
    assert.equal((await post(e, `/runs/nope/${path}`, other, body)).status, 404);
  }
  assert.equal((await chunks(e, runId)).length, 0);
});

test('a chunk that does not decode, or unquantized inputs, or a bad body is 400', async () => {
  const e = env(); const { auth, runId } = await started(e);
  const bad = [
    cp(0, { chunk: '!!!not base64' }),
    cp(0, { chunk: btoa('{nope') }),
    cp(0, { chunk: chunk([['s', 0.0123, 0, 0, false]]) }),
    cp(0, { chunk: chunk([['s', 1 / 16, 0.3, 0, false]]) }),
    cp(0, { chunk: chunk([['s', 1 / 16, 0, 0.01, true]]) }),
    cp(-1), cp(0.5), cp(0, { tier: 'x' }), cp(0, { timeAlive: null }),
  ];
  for (const body of bad) {
    const r = await post(e, `/runs/${runId}/checkpoint`, auth, body);
    assert.equal(r.status, 400, JSON.stringify(body).slice(0, 80));
    assert.deepEqual(await r.json(), { error: 'invalid' });
  }
  for (const body of [{ seq: 0, result: result(), chunk: '%%' }, { seq: 0, result: { stats: {} }, chunk: chunk([]) }, { seq: 0, chunk: chunk([]) }]) {
    assert.equal((await post(e, `/runs/${runId}/finish`, auth, body, LATER)).status, 400);
  }
  assert.equal((await chunks(e, runId)).length, 0);
  assert.equal((await runRow(e, runId)).status, 'started');
  assert.equal((await post(e, `/runs/${runId}/checkpoint`, auth, cp(0, { chunk: chunk([['s', 1 / 16, null], ['a', 'reroll', null]]) }))).status, 200);
});
