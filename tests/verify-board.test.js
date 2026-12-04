// The nightly verifier: a recorded bot run is uploaded floor by floor through the real routes (d1 shim), then verifyDay replays it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { d1 } from './server/d1-shim.js';
import { handle } from '../server/src/index.js';
import { createGame } from '../src/game.js';
import { createStorage } from '../src/storage.js';
import { autopilot } from '../src/harness.js';
import { encodeLog, recordGame } from '../src/runlog.js';
import { rankOf } from '../src/rank.js';
import { breakdown } from '../src/score.js';
import { verifyDay } from '../tools/verify-board.mjs';

const DAY = '2026-11-07', SIM = 'abc123def456', TOKEN = 'admin-' + 'y'.repeat(24), SECRET = 'cd'.repeat(32);
const T0 = new Date('2026-11-07T15:00:00Z'); // on DAY (2026-11-05 until fight plan stage 1, 2026-12-03: its recorded first-offer run now dies on floor 2; 2026-11-04 until the item cut, 2026-11-22: its recorded first-offer run now dies on floor 2; moved from 2026-11-05 with element statuses)
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const checkoutSim = () => ROOT;

// A truthful run (the live path on DAY, no rngSeed, by default): first-offer picks, the harness autopilot. cuts[i] = the log after the
// i-th floor change. With stopAt, the run is cut off on entering that tier.
function botRun(key = DAY, { rngSeed, stopAt } = {}) {
  const game = createGame(key, createStorage(), rngSeed == null ? {} : { rngSeed });
  const rec = recordGame(game, { simVersion: SIM, rngSeed });
  const cuts = [];
  let tier = null, i = 0;
  game.dive();
  game.release(game.day.draft[0]);
  while (game.state !== 'result' && i++ < 1e6) {
    const w = game.world;
    if (w.tier !== tier) { tier = w.tier; cuts.push({ at: rec.log().entries.length, tier, timeAlive: w.runTime, clearTime: w.clearTime ?? null, score: breakdown(w).total, kills: w.kills, bestChain: w.score.bestChain }); }
    if (tier === stopAt) break;
    if (game.state === 'dying') game.step(1 / 20, null);
    else if (game.state === 'fight' || game.state === 'endless') game.step(1 / 20, autopilot(w));
    else if (game.state === 'pick') game.takePick(w.pendingPick.offers[0] ?? null);
    else if (game.state === 'reel') game.takeReel(game.reelOffers[0] ?? null);
    else if (game.state === 'door') game.takeDoor(0);
    else if (game.state === 'finalChoice') game.chooseEndless(true);
    else if (game.state === 'reward') game.takeReward(game.rewardOffers[0] ?? null);
  }
  return { log: rec.log(), result: game.result, cuts };
}
const bot = botRun();

const b64 = (bytes) => btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(''));
const part = (from, to) => b64(encodeLog({ ...bot.log, entries: bot.log.entries.slice(from, to) }));
const at = (s) => new Date(T0.getTime() + s * 1000 + 2000);
const post = (e, path, auth, body, now) => handle(new Request('https://w.test' + path, {
  method: 'POST', body: JSON.stringify(body), headers: { authorization: auth } }), e, now);

// Uploads the bot run: one checkpoint per floor change (the first `upTo` of them), then the finish unless `finish` is false.
// skipSeq leaves that seq number unused (the later chunks shift up one), as a client that lost a checkpoint would.
async function upload(e, username, { upTo = bot.cuts.length, finish = true, skipSeq = null } = {}) {
  const { id } = await (await handle(new Request('https://w.test/accounts', { method: 'POST', body: JSON.stringify({ username, secret: SECRET }) }), e, T0)).json();
  const auth = `Bearer ${id}.${SECRET}`;
  const { runId } = await (await post(e, '/runs/start', auth, { simVersion: SIM, day: DAY }, T0)).json();
  let from = 0;
  const seqOf = (i) => (skipSeq != null && i >= skipSeq ? i + 1 : i);
  for (const [i, c] of bot.cuts.slice(0, upTo).entries()) {
    const seq = seqOf(i);
    const r = await post(e, `/runs/${runId}/checkpoint`, auth, { seq, tier: c.tier, killed: c.clearTime != null, timeAlive: c.timeAlive, clearTime: c.clearTime, build: {}, score: c.score, kills: c.kills, bestChain: c.bestChain, chunk: part(from, c.at) }, at(c.timeAlive));
    assert.deepEqual(await r.json(), { ok: true });
    from = c.at;
  }
  if (finish) {
    const r = await post(e, `/runs/${runId}/finish`, auth, { seq: seqOf(upTo), result: bot.result, chunk: part(from) }, at(bot.result.stats.time));
    assert.deepEqual(await r.json(), { status: 'passed' });
  }
  return runId;
}

// The real api shape (tools/verify-board.mjs wraps fetch the same way), against handle() instead of the network.
function routesApi(e) {
  const call = async (method, path, body) => {
    const r = await handle(new Request('https://w.test' + path, { method, body: body && JSON.stringify(body), headers: { authorization: `Bearer ${TOKEN}` } }), e, at(1e4));
    assert.equal(r.status, 200, path);
    return r.json();
  };
  return {
    close: (day) => call('POST', `/admin/days/${day}/close`, {}),
    top: (day, n) => call('GET', `/admin/days/${day}/top?n=${n}`),
    verdict: (runId, verdict, detail) => call('POST', `/admin/runs/${runId}/verdict`, { verdict, detail }),
  };
}
const env = () => ({ DB: d1(), SIM_VERSION: SIM, ADMIN_TOKEN: TOKEN });
const status = (e, id) => e.DB.prepare('SELECT status, reason FROM runs WHERE id = ?').bind(id).first();

test('the bot run is a real multi-floor run', () => {
  assert.ok(bot.result, 'the run finished');
  assert.ok(bot.cuts.length >= 3, `${bot.cuts.length} floor changes`);
});

test('a truthful recorded bot run gets verified', async () => {
  const e = env(); const id = await upload(e, 'Honest');
  assert.deepEqual(await verifyDay(DAY, { api: routesApi(e), checkoutSim }), { verified: 1, mismatched: 0, skipped: 0, passes: 2 });
  assert.equal((await status(e, id)).status, 'verified');
});

test('the same log with a finish claiming 2 more tiers gets mismatch', async () => {
  const e = env(); const id = await upload(e, 'Liar');
  const api = routesApi(e);
  const claims = { ...api, top: async (day, n) => (await api.top(day, n)).map((r) => ({ ...r, tier: r.tier + 2 })) };
  assert.deepEqual(await verifyDay(DAY, { api: claims, checkoutSim }), { verified: 0, mismatched: 1, skipped: 0, passes: 2 });
  const row = await status(e, id);
  assert.equal(row.status, 'review');
  assert.match(row.reason, /rank/);
});

test('an abandoned run replayed to its last chunk gets verified', async () => {
  const e = env(); const id = await upload(e, 'Quitter', { upTo: 3, finish: false });
  assert.deepEqual(await verifyDay(DAY, { api: routesApi(e), checkoutSim }), { verified: 1, mismatched: 0, skipped: 0, passes: 2 });
  assert.equal((await status(e, id)).status, 'verified');
});

test('an abandoned run whose last checkpoint claims more time alive gets mismatch', async () => {
  const e = env(); await upload(e, 'Padded', { upTo: 3, finish: false });
  const api = routesApi(e);
  const claims = { ...api, top: async (day, n) => (await api.top(day, n)).map((r) => ({ ...r, timeAlive: r.timeAlive + 1 })) };
  assert.deepEqual(await verifyDay(DAY, { api: claims, checkoutSim }), { verified: 0, mismatched: 1, skipped: 0, passes: 2 });
});

test('the score is replayed too: a finished or abandoned run that claims more score than its log earns gets mismatch', async () => {
  assert.ok(bot.result.score.total > 0);
  for (const [name, opts] of [['Boaster', {}], ['Hoarder', { upTo: 3, finish: false }]]) {
    const e = env(); const id = await upload(e, name, opts);
    const api = routesApi(e);
    const stored = (await api.top(DAY, 50))[0];
    assert.equal(stored.score, opts.finish === false ? bot.cuts[2].score : bot.result.score.total, 'the server keeps the score it was sent');
    const claims = { ...api, top: async (day, n) => (await api.top(day, n)).map((r) => ({ ...r, score: r.score + 1000 })) };
    assert.deepEqual(await verifyDay(DAY, { api: claims, checkoutSim }), { verified: 0, mismatched: 1, skipped: 0, passes: 2 }, name);
    assert.match((await status(e, id)).reason, /^score /);
  }
});

test('the stat tabs are replayed too: a padded kill count or best chain gets mismatch, finished or abandoned', async () => {
  for (const [name, opts, field, word] of [['Padder', {}, 'kills', 'kills'], ['Chainer', {}, 'bestChain', 'chain'], ['Quitpad', { upTo: 3, finish: false }, 'kills', 'kills']]) {
    const e = env(); const id = await upload(e, name, opts);
    const api = routesApi(e);
    const stored = (await api.top(DAY, 50))[0];
    assert.ok(Number.isInteger(stored[field]), `${name}: the server keeps ${field}`);
    const claims = { ...api, top: async (day, n) => (await api.top(day, n)).map((r) => ({ ...r, [field]: r[field] + 5 })) };
    assert.deepEqual(await verifyDay(DAY, { api: claims, checkoutSim }), { verified: 0, mismatched: 1, skipped: 0, passes: 2 }, name);
    assert.match((await status(e, id)).reason, new RegExp(`^${word} `));
  }
});

test('a run stored without a score (from before it) or a sim without score.js skips the score check', async () => {
  const e = env(); await upload(e, 'Elder');
  const api = routesApi(e);
  const noScore = { ...api, top: async (day, n) => (await api.top(day, n)).map((r) => ({ ...r, score: null })) };
  assert.deepEqual(await verifyDay(DAY, { api: noScore, checkoutSim }), { verified: 1, mismatched: 0, skipped: 0, passes: 2 });
});

test('a log for another day or sim version, or chunks that do not decode, get mismatch', async () => {
  const good = { runId: 'r', simVersion: SIM, status: 'passed', finished: true, tier: 1, killed: 0, tiebreak: 0, timeAlive: 0 };
  const verdicts = [];
  const api = (rows) => ({ close: async () => ({}), top: async () => rows, verdict: async (...v) => { verdicts.push(v); return {}; } });
  const rows = [
    { ...good, runId: 'day', chunks: [{ seq: 0, data: b64(encodeLog({ ...bot.log, key: '2026-11-04' })) }] },
    { ...good, runId: 'ver', chunks: [{ seq: 0, data: b64(encodeLog({ ...bot.log, simVersion: 'other' })) }] },
    { ...good, runId: 'junk', chunks: [{ seq: 0, data: '!!!' }] },
    { ...good, runId: 'none', chunks: [] },
  ];
  assert.deepEqual(await verifyDay(DAY, { api: api(rows), checkoutSim }), { verified: 0, mismatched: 4, skipped: 0, passes: 2 });
  assert.deepEqual(verdicts.map((v) => [v[0], v[1]]), [['day', 'mismatch'], ['ver', 'mismatch'], ['junk', 'mismatch'], ['none', 'mismatch']]);
  assert.ok(verdicts.every((v) => typeof v[2] === 'string' && v[2].length > 0));
});

test('a run whose chunk seqs skip one gets mismatch "chunk gap"', async () => {
  const e = env(); const id = await upload(e, 'Gappy', { skipSeq: 1 });
  assert.deepEqual(await verifyDay(DAY, { api: routesApi(e), checkoutSim }), { verified: 0, mismatched: 1, skipped: 0, passes: 2 });
  assert.deepEqual(await status(e, id), { status: 'review', reason: 'chunk gap' });
});

// A run on 2026-10-02 (harness seed 19 since element statuses, 2026-11-09; seed 24 before that; was seed 7 until the movement items joined the reels, 2026-11-08, and seed 10 on 2026-10-18 before Rewind Rift and Bloodrush) that the first-offer bot plays onto the boss floor, cut off as it enters tier 6.
const SIX = '2026-10-02', deep = botRun(SIX, { rngSeed: 12 * 7919 + 1, stopAt: 6 }); // harness seed 12 since fight plan stage 1 (2026-12-03); 16 since the doors were parked and reels 2-4 went up (2026-11-22); 4 since the item tuning pass (2026-11-19, late); 1 since the defence and ally items port (2026-11-19); 2 since the mythic rework (2026-11-17); 7 since the Rupture and Toxin buff (2026-11-16); 9 since banked pods (viral loop V6, 2026-11-15); 1 since the burst pistol (2026-11-12; 8 since the item pass's Bloodrush, 2026-11-11); 5 since the narrowed rarity gain, 2026-11-09 (6 after the R1 merge, 19 before)
test('an abandoned run cut at the entry to tier 6 verifies honestly, and is a mismatch when stored as killed with a fake clearTime', async () => {
  const c = deep.cuts.at(-1);
  assert.equal(c.tier, 6);
  const chunks = deep.cuts.map((x, i) => ({ seq: i, data: b64(encodeLog({ ...deep.log, entries: deep.log.entries.slice(i ? deep.cuts[i - 1].at : 0, x.at) })) }));
  const row = (runId, rank) => ({ runId, simVersion: SIM, status: 'abandoned', finished: false, tier: rank[0], killed: rank[1], tiebreak: rank[2], timeAlive: c.timeAlive, chunks });
  const rows = [
    row('honest', rankOf({ tier: 6, killed: false, timeAlive: c.timeAlive, clearTime: null })),
    row('forged', rankOf({ tier: 6, killed: true, timeAlive: c.timeAlive, clearTime: c.timeAlive + 1 })),
  ];
  const verdicts = [];
  const api = { close: async () => ({}), top: async () => rows, verdict: async (...v) => { verdicts.push(v); return {}; } };
  assert.deepEqual(await verifyDay(SIX, { api, checkoutSim }), { verified: 1, mismatched: 1, skipped: 0, passes: 2 });
  assert.deepEqual(verdicts.map((v) => [v[0], v[1]]), [['honest', 'verified'], ['forged', 'mismatch']]);
  assert.match(verdicts[1][2], /^rank /);
});

test('a version whose checkout fails is skipped with no verdict, and the other versions still verify', async () => {
  const e = env(); const id = await upload(e, 'Honest');
  const api = routesApi(e), verdicts = [];
  const other = { runId: 'old', simVersion: 'gone', status: 'passed', finished: true, tier: 1, killed: 0, tiebreak: 0, timeAlive: 0, chunks: [] };
  const mixed = { ...api, top: async (day, n) => [other, ...await api.top(day, n)], verdict: (...v) => { verdicts.push(v); return api.verdict(...v); } };
  const flaky = (version) => { if (version === 'gone') throw new Error('no tag sim-gone'); return ROOT; };
  const errors = [], err = console.error;
  console.error = (m) => errors.push(m);
  try {
    assert.deepEqual(await verifyDay(DAY, { api: mixed, checkoutSim: flaky }), { verified: 1, mismatched: 0, skipped: 1, passes: 2 });
  } finally { console.error = err; }
  assert.deepEqual(verdicts.map((v) => [v[0], v[1]]), [[id, 'verified']]);
  assert.match(errors.join('\n'), /gone/);
});

// A board stub: rows in board order, top(n) the first n not rejected; a mismatch rejects (as with REPLAY_PROVEN), so the next row moves up.
function boardStub(rows) {
  const verdicts = [];
  return {
    verdicts,
    api: {
      close: async () => ({}),
      top: async (_day, n) => rows.filter((r) => r.status !== 'rejected').slice(0, n).map((r) => ({ ...r })),
      verdict: async (runId, verdict, detail) => {
        verdicts.push([runId, verdict, detail]);
        rows.find((r) => r.runId === runId).status = verdict === 'verified' ? 'verified' : 'rejected';
        return {};
      },
    },
  };
}
const noChunks = (runId, status = 'passed') => ({ runId, simVersion: SIM, status, finished: true, tier: 1, killed: 0, tiebreak: 0, timeAlive: 0, chunks: [] });

test('the verifier refetches the top after rejections until a pass judges nothing new', async () => {
  const rows = Array.from({ length: 52 }, (_, i) => noChunks('r' + i));
  const { api, verdicts } = boardStub(rows);
  assert.deepEqual(await verifyDay(DAY, { api, checkoutSim }), { verified: 0, mismatched: 52, skipped: 0, passes: 3 }, '50, then 2, then none');
  assert.equal(new Set(verdicts.map((v) => v[0])).size, 52, 'each run judged once');
});

test('runs already verified or in review are not replayed again', async () => {
  const { api, verdicts } = boardStub([noChunks('done', 'verified'), noChunks('held', 'review'), noChunks('new')]);
  assert.deepEqual(await verifyDay(DAY, { api, checkoutSim }), { verified: 0, mismatched: 1, skipped: 0, passes: 2 });
  assert.deepEqual(verdicts.map((v) => v[0]), ['new']);
});

test('the loop stops after 10 passes, and a version with no sim is checked out once and folds into skipped', async () => {
  let n = 0, checkouts = 0;
  const api = { close: async () => ({}), verdict: async () => ({}),
    top: async () => [noChunks('fresh' + n++), { ...noChunks('old' + n), simVersion: 'gone' }] };  // every pass brings a new run
  const flaky = (version) => { if (version === 'gone') { checkouts++; throw new Error('no tag sim-gone'); } return ROOT; };
  const err = console.error;
  console.error = () => {};
  try {
    assert.deepEqual(await verifyDay(DAY, { api, checkoutSim: flaky }), { verified: 0, mismatched: 10, skipped: 10, passes: 10 });
  } finally { console.error = err; }
  assert.equal(checkouts, 1);
});

const KILL = '2026-09-12'; // re-picked when balance moves, scanning with the recorder on (it snaps dt and the stick, so a plain harness run differs) (2026-09-02 until fight plan stage 1, 2026-12-03; 2026-09-03 until the item cut, 2026-11-22; 2026-09-02 until the balance caps, 2026-11-22; 2026-09-07 until the doors were parked, 2026-11-22; 2026-09-02 until the Rupture and Toxin buff, 2026-11-16; 2026-10-07 until section doors, 2026-11-16; 2026-10-09 until banked pods, 2026-11-15; 2026-10-14 until the boss tuning of 2026-11-09); 2026-10-18's boss beats this bot
// The synergy bot kills the KILL day's boss with harness seed 1 (rngSeed 7920). The run is tracked by src/ranked.js as main.js would, its
// checkpoints posted through the real routes up to the boss-kill one; the player then walks away at the choice (no finish).
test('an abandoned run whose last checkpoint is the boss kill verifies and ranks [6, 1, -clearTime]', async () => {
  const { simulateRun } = await import('../src/harness.js');
  const { trackRankedRun } = await import('../src/ranked.js');
  const posts = [];
  const client = { checkpoint: (runId, cp, chunk) => posts.push({ cp, chunk }), finish: () => {} };
  simulateRun(KILL, 'synergy', 1, { onGame: (game) => trackRankedRun({ game, rec: recordGame(game, { simVersion: SIM, rngSeed: 1 * 7919 + 1 }), client, runId: 'x' }) });
  const kill = posts.findIndex((p) => p.cp.killed);
  assert.ok(kill > 0, 'the bot killed the boss');
  const { cp: last } = posts[kill];
  assert.equal(last.tier, 6);
  assert.equal(last.clearTime, last.timeAlive, 'sent at the kill');

  const e = env(), t0 = new Date(`${KILL}T15:00:00Z`);
  const { id } = await (await handle(new Request('https://w.test/accounts', { method: 'POST', body: JSON.stringify({ username: 'Slayer', secret: SECRET }) }), e, t0)).json();
  const auth = `Bearer ${id}.${SECRET}`;
  const { runId } = await (await post(e, '/runs/start', auth, { simVersion: SIM, day: KILL }, t0)).json();
  for (const { cp, chunk } of posts.slice(0, kill + 1)) {
    const r = await post(e, `/runs/${runId}/checkpoint`, auth, { ...cp, chunk }, new Date(t0.getTime() + cp.timeAlive * 1000 + 2000));
    assert.deepEqual(await r.json(), { ok: true }, `seq ${cp.seq}`);
  }
  assert.deepEqual(await verifyDay(KILL, { api: routesApi(e), checkoutSim }), { verified: 1, mismatched: 0, skipped: 0, passes: 2 });
  const row = await e.DB.prepare('SELECT status, tier, killed, tiebreak FROM runs WHERE id = ?').bind(runId).first();
  assert.deepEqual(row, { status: 'verified', tier: 6, killed: 1, tiebreak: -last.clearTime });
  assert.deepEqual(rankOf({ tier: 6, killed: true, timeAlive: last.timeAlive, clearTime: last.clearTime }), [6, 1, -last.clearTime]);
});
