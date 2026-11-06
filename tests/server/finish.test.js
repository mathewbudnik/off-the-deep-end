// Checkpoints and finish: authed, owner only, idempotent per seq, closed once finished.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { d1 } from './d1-shim.js';
import { handle } from '../../server/src/index.js';
import { encodeLog } from '../../src/runlog.js';
import { AUGMENTS } from '../../src/augments.js';
import { gunzip } from '../../server/src/chunks.js';
import { toBase64 } from '../../src/board.js';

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
  const { runId } = await (await post(e, '/runs/start', auth, { simVersion: 'abc123def456', day: '2026-11-05' }, T0)).json();
  return { auth, runId };
}

const b64 = toBase64; // chunked, so the 300 KB chunk below fits the call stack
const chunk = (entries) => b64(encodeLog({ v: 1, key: '2026-11-05', simVersion: 'abc123def456', firstMeet: false, entries }));
const steps = (n) => Array.from({ length: n }, () => ['s', 1 / 16, 0.5, -0.25, false]);
const cp = (seq, extra = {}) => ({ seq, tier: 2, killed: false, timeAlive: 30, clearTime: null, build: { [ids[0]]: 1 }, chunk: chunk(steps(3)), ...extra });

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
  assert.equal(new TextDecoder().decode(await gunzip(c.data)).includes('"S"'), true, 'stored gzipped');
  assert.notEqual(new Uint8Array(c.data)[0], '{'.charCodeAt(0));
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

// One action entry holding a random string: about 300 KB once gzipped (the stick steps above compress to almost nothing).
const huge = () => {
  const bytes = new Uint8Array(300_000);
  for (let i = 0; i < bytes.length; i += 65536) crypto.getRandomValues(bytes.subarray(i, i + 65536));
  return chunk([['a', 'reroll', b64(bytes)]]);
};

test('a chunk over 256 KB gzipped, or a seq past 400, is 413 too_large and stores nothing', async () => {
  const e = env(); const { auth, runId } = await started(e);
  for (const [path, body] of [['checkpoint', cp(0, { chunk: huge() })], ['finish', { seq: 0, result: result(), chunk: huge() }],
    ['checkpoint', cp(400)], ['finish', { seq: 400, result: result(), chunk: chunk([]) }]]) {
    const r = await post(e, `/runs/${runId}/${path}`, auth, body);
    assert.equal(r.status, 413, path);
    assert.deepEqual(await r.json(), { error: 'too_large' });
  }
  assert.equal((await chunks(e, runId)).length, 0);
  assert.equal((await runRow(e, runId)).status, 'started');
  assert.equal((await post(e, `/runs/${runId}/checkpoint`, auth, cp(399))).status, 200, 'seq 399 is the last one taken');
});

test("a checkpoint's build must be real augment ids at level 1-3, at most 64 of them", async () => {
  const e = env(); const { auth, runId } = await started(e);
  const many = Object.fromEntries(Array.from({ length: 65 }, (_, i) => [ids[i % ids.length] + (i < ids.length ? '' : i), 1]));
  for (const build of [null, [ids[0]], { nope: 1 }, { [ids[0]]: 0 }, { [ids[0]]: 4 }, { [ids[0]]: 1.5 }, { [ids[0]]: '1' }, many]) {
    const r = await post(e, `/runs/${runId}/checkpoint`, auth, cp(0, { build }));
    assert.equal(r.status, 400, JSON.stringify(build).slice(0, 60));
    assert.deepEqual(await r.json(), { error: 'invalid' });
  }
  assert.equal((await chunks(e, runId)).length, 0);
  assert.equal((await post(e, `/runs/${runId}/checkpoint`, auth, cp(0, { build: {} }))).status, 200);
  assert.equal((await post(e, `/runs/${runId}/checkpoint`, auth, cp(1, { build: { [ids[0]]: 3, [ids[1]]: 1 } }))).status, 200);
});

test('the chunk insert and the run update commit together: a failing update leaves no chunk', async () => {
  for (const path of ['checkpoint', 'finish']) {
    const e = env(); const { auth, runId } = await started(e);
    const real = e.DB;
    e.DB = { ...real, prepare: (sql) => real.prepare(/^UPDATE runs SET/.test(sql) ? sql.replace('UPDATE runs', 'UPDATE no_such_table') : sql) };
    const body = path === 'checkpoint' ? cp(0) : { seq: 0, result: result(), chunk: chunk(steps(2)) };
    const errors = [], err = console.error;
    console.error = (m) => errors.push(m);
    let r;
    try { r = await post(e, `/runs/${runId}/${path}`, auth, body); } finally { console.error = err; }
    assert.equal(r.status, 500, path);
    assert.equal((await chunks(e, runId)).length, 0, `${path}: the chunk rolled back`);
    e.DB = real;
    const again = await post(e, `/runs/${runId}/${path}`, auth, body);
    assert.equal(again.status, 200, `${path}: the retry stores it`);
    assert.equal((await chunks(e, runId)).length, 1);
  }
});
