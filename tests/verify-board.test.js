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
import { verifyDay } from '../tools/verify-board.mjs';

const DAY = '2026-11-05', SIM = 'abc123def456', TOKEN = 'admin-' + 'y'.repeat(24), SECRET = 'cd'.repeat(32);
const T0 = new Date('2026-11-05T15:00:00Z');
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const checkoutSim = () => ROOT;

// A truthful run on DAY (the live path, no rngSeed): first-offer picks, the harness autopilot. cuts[i] = the log after the i-th floor change.
function botRun() {
  const game = createGame(DAY, createStorage());
  const rec = recordGame(game, { simVersion: SIM });
  const cuts = [];
  let tier = null, i = 0;
  game.dive();
  game.release(game.day.draft[0]);
  while (game.state !== 'result' && i++ < 1e6) {
    const w = game.world;
    if (w.tier !== tier) { tier = w.tier; cuts.push({ at: rec.log().entries.length, tier, timeAlive: w.runTime, clearTime: w.clearTime ?? null }); }
    if (game.state === 'dying') game.step(1 / 20, null);
    else if (game.state === 'fight' || game.state === 'endless') game.step(1 / 20, autopilot(w));
    else if (game.state === 'pick') game.takePick(w.pendingPick.offers[0] ?? null);
    else if (game.state === 'reel') game.takeReel(game.reelOffers[0] ?? null);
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
async function upload(e, username, { upTo = bot.cuts.length, finish = true } = {}) {
  const { id } = await (await handle(new Request('https://w.test/accounts', { method: 'POST', body: JSON.stringify({ username, secret: SECRET }) }), e, T0)).json();
  const auth = `Bearer ${id}.${SECRET}`;
  const { runId } = await (await post(e, '/runs/start', auth, { simVersion: SIM }, T0)).json();
  let from = 0;
  for (const [seq, c] of bot.cuts.slice(0, upTo).entries()) {
    const r = await post(e, `/runs/${runId}/checkpoint`, auth, { seq, tier: c.tier, killed: c.clearTime != null, timeAlive: c.timeAlive, clearTime: c.clearTime, build: {}, chunk: part(from, c.at) }, at(c.timeAlive));
    assert.deepEqual(await r.json(), { ok: true });
    from = c.at;
  }
  if (finish) {
    const r = await post(e, `/runs/${runId}/finish`, auth, { seq: upTo, result: bot.result, chunk: part(from) }, at(bot.result.stats.time));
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
  assert.deepEqual(await verifyDay(DAY, { api: routesApi(e), checkoutSim }), { verified: 1, mismatched: 0 });
  assert.equal((await status(e, id)).status, 'verified');
});

test('the same log with a finish claiming 2 more tiers gets mismatch', async () => {
  const e = env(); const id = await upload(e, 'Liar');
  const api = routesApi(e);
  const claims = { ...api, top: async (day, n) => (await api.top(day, n)).map((r) => ({ ...r, tier: r.tier + 2 })) };
  assert.deepEqual(await verifyDay(DAY, { api: claims, checkoutSim }), { verified: 0, mismatched: 1 });
  const row = await status(e, id);
  assert.equal(row.status, 'review');
  assert.match(row.reason, /rank/);
});

test('an abandoned run replayed to its last chunk gets verified', async () => {
  const e = env(); const id = await upload(e, 'Quitter', { upTo: 3, finish: false });
  assert.deepEqual(await verifyDay(DAY, { api: routesApi(e), checkoutSim }), { verified: 1, mismatched: 0 });
  assert.equal((await status(e, id)).status, 'verified');
});

test('an abandoned run whose last checkpoint claims more time alive gets mismatch', async () => {
  const e = env(); await upload(e, 'Padded', { upTo: 3, finish: false });
  const api = routesApi(e);
  const claims = { ...api, top: async (day, n) => (await api.top(day, n)).map((r) => ({ ...r, timeAlive: r.timeAlive + 1 })) };
  assert.deepEqual(await verifyDay(DAY, { api: claims, checkoutSim }), { verified: 0, mismatched: 1 });
});

test('a log for another day or sim version, or chunks that do not decode, get mismatch', async () => {
  const good = { runId: 'r', simVersion: SIM, status: 'passed', finished: true, tier: 1, killed: 0, tiebreak: 0, timeAlive: 0 };
  const verdicts = [];
  const api = (rows) => ({ close: async () => ({}), top: async () => rows, verdict: async (...v) => { verdicts.push(v); return {}; } });
  const rows = [
    { ...good, runId: 'day', chunks: [b64(encodeLog({ ...bot.log, key: '2026-11-04' }))] },
    { ...good, runId: 'ver', chunks: [b64(encodeLog({ ...bot.log, simVersion: 'other' }))] },
    { ...good, runId: 'junk', chunks: ['!!!'] },
    { ...good, runId: 'none', chunks: [] },
  ];
  assert.deepEqual(await verifyDay(DAY, { api: api(rows), checkoutSim }), { verified: 0, mismatched: 4 });
  assert.deepEqual(verdicts.map((v) => [v[0], v[1]]), [['day', 'mismatch'], ['ver', 'mismatch'], ['junk', 'mismatch'], ['none', 'mismatch']]);
  assert.ok(verdicts.every((v) => typeof v[2] === 'string' && v[2].length > 0));
});
