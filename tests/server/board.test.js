// Rank, board and player search: counts every run except rejected ones and started ones with no checkpoint.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { d1 } from './d1-shim.js';
import { handle } from '../../server/src/index.js';
import { encodeLog } from '../../src/runlog.js';
import { AUGMENTS } from '../../src/augments.js';

const SECRET = 'ab'.repeat(32);
const NOW = new Date('2026-11-05T15:00:00Z');
const DAY = '2026-11-05';
const env = () => ({ DB: d1(), ORIGIN: 'https://x.test', SIM_VERSION: 'abc123def456' });

const get = (e, path) => handle(new Request('https://w.test' + path), e, NOW);
const post = (e, path, auth, body, now = NOW) => handle(new Request('https://w.test' + path, {
  method: 'POST', body: JSON.stringify(body), headers: auth ? { authorization: auth } : {} }), e, now);

async function account(e, username) {
  const { id } = await (await post(e, '/accounts', null, { username, secret: SECRET })).json();
  return { id, auth: `Bearer ${id}.${SECRET}` };
}
// Insert a run row directly: rank columns are (tier, killed, tiebreak).
let n = 0;
async function seed(e, username, { tier, killed = 0, tiebreak, status = 'passed', day = DAY, build = '{"a":1}', score = null, kills = null, chain = null }) {
  const acc = (await e.DB.prepare('SELECT id FROM accounts WHERE username = ?').bind(username).first())
    || await account(e, username);
  await e.DB.prepare('INSERT INTO runs (id, account_id, day, status, tier, killed, tiebreak, time_alive, clear_time, build, score, kills, best_chain) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind('r' + n++, acc.id, day, status, tier ?? null, tier == null ? null : killed, tiebreak ?? null, tiebreak ?? null, killed ? 55 : null, build, score, kills, chain).run();
}
async function ten(e) {
  for (let i = 0; i < 10; i++) await seed(e, 'player' + i, { tier: 10 - i, tiebreak: 100 });  // tiers 10..1
}

test('a rank between #3 and #4 is position 4 of 10, Top 40%', async () => {
  const e = env(); await ten(e);
  const r = await get(e, `/days/${DAY}/rank?tier=7&killed=0&tiebreak=200`);  // above tier 7 (#4), below tier 8 (#3)
  assert.equal(r.status, 200);
  const body = await r.json();
  assert.deepEqual([body.position, body.total, body.percentile], [4, 10, 40]);
  assert.deepEqual(body.top, { username: 'player0', score: null, tier: 10, timeAlive: 100, killed: false });
});

test('the best of 10 is Top 10% (position 1); a tie does not rank higher; tiebreak breaks within a tier', async () => {
  const e = env(); await ten(e);
  assert.equal((await (await get(e, `/days/${DAY}/rank?tier=11&killed=0&tiebreak=0`)).json()).percentile, 10);
  assert.equal((await (await get(e, `/days/${DAY}/rank?tier=10&killed=0&tiebreak=100`)).json()).position, 1);
  assert.equal((await (await get(e, `/days/${DAY}/rank?tier=10&killed=0&tiebreak=99`)).json()).position, 2);
  assert.equal((await (await get(e, `/days/${DAY}/rank?tier=10&killed=1&tiebreak=-5`)).json()).position, 1);
});

test('rank on an empty day is null percentile, position 1', async () => {
  const e = env();
  assert.deepEqual(await (await get(e, `/days/${DAY}/rank?tier=3&killed=0&tiebreak=9`)).json(),
    { percentile: null, position: 1, total: 0, top: null, histogram: null, rival: null });
});

test('rank rejects missing or non-numeric params', async () => {
  const e = env();
  for (const q of ['', '?tier=3&killed=0', '?tier=x&killed=0&tiebreak=1', '?tier=1.5&killed=0&tiebreak=1', '?tier=3&killed=0&tiebreak=']) {
    const r = await get(e, `/days/${DAY}/rank${q}`);
    assert.equal(r.status, 400, q);
    assert.deepEqual(await r.json(), { error: 'invalid' });
  }
});

test('a rejected run, and a started run with no checkpoint, are invisible on the board, rank and player', async () => {
  const e = env(); await ten(e);
  await seed(e, 'Cheater', { tier: 99, tiebreak: 999, status: 'rejected' });
  await seed(e, 'Fresh', { status: 'started' });
  await seed(e, 'Midrun', { tier: 20, tiebreak: 5, status: 'started' });  // checkpointed: counts
  const rank = await (await get(e, `/days/${DAY}/rank?tier=7&killed=0&tiebreak=200`)).json();
  assert.deepEqual([rank.position, rank.total], [5, 11]);
  assert.equal(rank.top.username, 'Midrun');
  const rows = await (await get(e, `/days/${DAY}/board`)).json();
  assert.equal(rows.length, 11);
  assert.equal(rows.some((r) => r.username === 'Cheater' || r.username === 'Fresh'), false);
  assert.equal((await get(e, `/players/Cheater/days/${DAY}`)).status, 404);
  assert.equal((await get(e, `/players/Fresh/days/${DAY}`)).status, 404);
});

test('the board orders by tier, killed, tiebreak, numbers positions, parses build, and clamps limit', async () => {
  const e = env();
  await seed(e, 'Slow', { tier: 6, tiebreak: -90, killed: 1, build: '[1,2]' });
  await seed(e, 'Fast', { tier: 6, tiebreak: -60, killed: 1 });
  await seed(e, 'Dead', { tier: 6, tiebreak: 300 });
  await seed(e, 'Low', { tier: 2, tiebreak: 10 });
  const rows = await (await get(e, `/days/${DAY}/board`)).json();
  assert.deepEqual(rows.map((r) => [r.position, r.username]), [[1, 'Fast'], [2, 'Slow'], [3, 'Dead'], [4, 'Low']]);
  assert.match(rows[1].runId, /^r\d+$/, 'a row names its run, so the run file can open it');
  assert.deepEqual({ ...rows[1], runId: undefined }, { position: 2, runId: undefined, username: 'Slow', title: 'INTERN', suit: 'mint', score: null, kills: null, bestChain: null, tier: 6, killed: true, timeAlive: -90, clearTime: 55, build: [1, 2] });
  assert.deepEqual(rows[0].build, { a: 1 });
  assert.equal((await (await get(e, `/days/${DAY}/board?limit=2`)).json()).length, 2);
  assert.equal((await (await get(e, `/days/${DAY}/board?limit=0`)).json()).length, 1);
  assert.equal((await (await get(e, `/days/${DAY}/board?limit=-3`)).json()).length, 1);
  assert.equal((await (await get(e, `/days/${DAY}/board?limit=abc`)).json()).length, 4);
});

test('the score ranks first: a deeper run with less score sits under a shallower one with more; unscored runs sort last', async () => {
  const e = env();
  await seed(e, 'Deep', { tier: 6, tiebreak: 300, score: 20000 });
  await seed(e, 'Busy', { tier: 4, tiebreak: 200, score: 31000 });
  await seed(e, 'Elder', { tier: 9, tiebreak: 900 });  // from before the score
  await seed(e, 'Even', { tier: 3, tiebreak: 100, score: 20000 });  // ties Deep on score, loses on depth
  const rows = await (await get(e, `/days/${DAY}/board`)).json();
  assert.deepEqual(rows.map((r) => [r.position, r.username, r.score]), [[1, 'Busy', 31000], [2, 'Deep', 20000], [3, 'Even', 20000], [4, 'Elder', null]]);
  const at = async (q) => (await (await get(e, `/days/${DAY}/rank?${q}`)).json()).position;
  assert.equal(await at('tier=1&killed=0&tiebreak=1&score=25000'), 2, 'score beats depth');
  assert.equal(await at('tier=7&killed=0&tiebreak=1&score=20000'), 2, 'on a tied score, depth breaks it');
  assert.equal(await at('tier=12&killed=0&tiebreak=1'), 4, 'an unscored client ranks among the unscored');
  assert.equal((await get(e, `/days/${DAY}/rank?tier=1&killed=0&tiebreak=1&score=-5`)).status, 400);
  assert.equal((await get(e, `/days/${DAY}/rank?tier=1&killed=0&tiebreak=1&score=1.5`)).status, 400);
  assert.equal((await (await get(e, `/players/Busy/days/${DAY}`)).json()).position, 1);
});

test('rank answers the histogram of the day\'s scores with your bin, and the rival just above you with the gap', async () => {
  const e = env();
  for (let i = 0; i < 12; i++) await seed(e, 'diver' + i, { tier: 3, tiebreak: i, score: (i + 1) * 1000 });  // 1k..12k
  await seed(e, 'Elder', { tier: 2, tiebreak: 1 });
  const r = await (await get(e, `/days/${DAY}/rank?tier=3&killed=0&tiebreak=0&score=6500`)).json();
  assert.equal(r.histogram.bins.length, 12);
  assert.equal(r.histogram.bins.reduce((a, b) => a + b, 0), 12, 'the unscored run is left out');
  assert.equal(r.histogram.max, 12000);
  assert.equal(r.histogram.mine, 6);
  assert.deepEqual(r.rival, { username: 'diver6', score: 7000, ahead: 500 });
  const best = await (await get(e, `/days/${DAY}/rank?tier=3&killed=0&tiebreak=0&score=50000`)).json();
  assert.equal(best.rival, null, 'first place has no rival');
  assert.equal(best.histogram.max, 50000, 'a score above the day stretches the scale');
  assert.equal(best.histogram.mine, 11);
  const old = await (await get(e, `/days/${DAY}/rank?tier=1&killed=0&tiebreak=0`)).json();
  assert.equal(old.histogram.mine, null);
  assert.deepEqual(old.rival, { username: 'Elder', score: null, ahead: null });
});

test('the stat tabs: ?by= orders by chain, kills, fastest clear or depth, with places shared on ties; runs without the stat are left off', async () => {
  const e = env();
  await seed(e, 'Ace', { tier: 6, killed: 1, tiebreak: -50, score: 50000, kills: 300, chain: 90 });
  await seed(e, 'Brawler', { tier: 4, tiebreak: 200, score: 30000, kills: 410, chain: 140 });
  await seed(e, 'Twin', { tier: 4, tiebreak: 100, score: 20000, kills: 410, chain: 60 });
  await seed(e, 'Elder', { tier: 9, tiebreak: 900 });
  const by = async (stat) => (await (await get(e, `/days/${DAY}/board?by=${stat}`)).json()).map((r) => [r.position, r.username]);
  assert.deepEqual(await by('score'), [[1, 'Ace'], [2, 'Brawler'], [3, 'Twin'], [4, 'Elder']]);
  assert.deepEqual(await by('chain'), [[1, 'Brawler'], [2, 'Ace'], [3, 'Twin']]);
  assert.deepEqual(await by('kills'), [[1, 'Brawler'], [1, 'Twin'], [3, 'Ace']], 'equal kills share the place');
  assert.deepEqual(await by('clear'), [[1, 'Ace']], 'only runs that killed the boss');
  assert.deepEqual(await by('deep'), [[1, 'Elder'], [2, 'Ace'], [3, 'Brawler'], [4, 'Twin']]);
  const chain = (await (await get(e, `/days/${DAY}/board?by=chain`)).json())[0];
  assert.deepEqual([chain.score, chain.kills, chain.bestChain], [30000, 410, 140]);
  for (const bad of ['nope', 'toString', '']) assert.equal((await get(e, `/days/${DAY}/board?by=${bad}`)).status, 400, bad);
});

test('a checkpoint and a finish store kills and the best chain; a bad one is invalid', async () => {
  const e = env();
  const { auth } = await account(e, 'Stats');
  const { runId } = await (await post(e, '/runs/start', auth, { simVersion: 'abc123def456', day: DAY })).json();
  const cp = { seq: 0, tier: 1, killed: false, timeAlive: 1, clearTime: null, build: {}, score: 100, kills: 12, bestChain: 9, chunk: btoa(String.fromCharCode(...encodeLog({ key: DAY, simVersion: 'abc123def456', entries: [] }))) };
  assert.equal((await post(e, `/runs/${runId}/checkpoint`, auth, { ...cp, kills: -1 }, new Date(NOW.getTime() + 2000))).status, 400);
  assert.equal((await post(e, `/runs/${runId}/checkpoint`, auth, { ...cp, bestChain: 1.5 }, new Date(NOW.getTime() + 2000))).status, 400);
  assert.deepEqual(await (await post(e, `/runs/${runId}/checkpoint`, auth, cp, new Date(NOW.getTime() + 2000))).json(), { ok: true });
  const row = await e.DB.prepare('SELECT kills, best_chain FROM runs WHERE id = ?').bind(runId).first();
  assert.deepEqual([row.kills, row.best_chain], [12, 9]);
});

test('player search finds Mat and mara for "ma", case-insensitive, capped at 20, validated', async () => {
  const e = env();
  for (const name of ['Mat', 'mara', 'Zed', 'a_b']) await account(e, name);
  assert.deepEqual((await (await get(e, '/players?q=ma')).json()).sort(), ['Mat', 'mara']);
  assert.deepEqual(await (await get(e, '/players?q=MA')).json().then((a) => a.sort()), ['Mat', 'mara']);
  assert.deepEqual(await (await get(e, '/players?q=a_')).json(), ['a_b']);
  assert.deepEqual(await (await get(e, '/players?q=a__')).json(), []);  // '_' is literal, not a wildcard
  for (const q of ['', 'a-b', 'a%', 'x'.repeat(17)]) {
    const r = await get(e, '/players?q=' + encodeURIComponent(q));
    assert.equal(r.status, 400, q);
  }
  assert.equal((await get(e, '/players')).status, 400);
  for (let i = 0; i < 25; i++) await account(e, 'bulk' + i);
  assert.equal((await (await get(e, '/players?q=bulk')).json()).length, 20);
});

test('a player day returns that row with its position, or 404', async () => {
  const e = env(); await ten(e);
  const r = await get(e, `/players/PLAYER2/days/${DAY}`);
  assert.equal(r.status, 200);
  const p2 = await r.json();
  assert.ok(p2.runId);
  assert.deepEqual({ ...p2, runId: undefined }, { position: 3, runId: undefined, username: 'player2', title: 'INTERN', suit: 'mint', score: null, kills: null, bestChain: null, tier: 8, killed: false, timeAlive: 100, clearTime: null, build: { a: 1 } });
  assert.equal((await get(e, `/players/nobody/days/${DAY}`)).status, 404);
  assert.equal((await get(e, `/players/player2/days/2026-11-04`)).status, 404);
});

// Cross-midnight (Task 9): a ticket from 04:59:30Z belongs to 2026-11-05 and its finish at 05:03Z still ranks there.
const b64 = (bytes) => btoa(String.fromCharCode(...bytes));
const chunk = (entries) => b64(encodeLog({ v: 1, key: DAY, simVersion: 'abc123def456', firstMeet: false, entries }));
const steps = (k) => Array.from({ length: k }, () => ['s', 1 / 16, 0.5, -0.25, false]);

test('a run ticketed before midnight ET and finished after still ranks on its ticket day', async () => {
  const e = env(); const { auth } = await account(e, 'Mat');
  const t0 = new Date('2026-11-06T04:59:30Z');
  const { runId, day } = await (await post(e, '/runs/start', auth, { simVersion: 'abc123def456', day: DAY }, t0)).json();
  assert.equal(day, DAY);
  const id0 = AUGMENTS[0].id;
  const result = { tierReached: 3, cleared: false, build: [id0], path: [{ source: 'draft', offers: [id0], pick: id0 }],
    stats: { kills: 40, time: 70, levels: { [id0]: 1 } } };
  const fin = await post(e, `/runs/${runId}/finish`, auth, { seq: 0, result, chunk: chunk(steps(2)) }, new Date('2026-11-06T05:03:00Z'));
  assert.deepEqual(await fin.json(), { status: 'passed' });
  const rows = await (await get(e, `/days/${DAY}/board`)).json();
  assert.deepEqual(rows.map((r) => [r.username, r.tier]), [['Mat', 3]]);
  assert.deepEqual(await (await get(e, '/days/2026-11-06/board')).json(), []);
});

test('tied runs share one position across the board, rank and player-day views', async () => {
  const e = env();
  await seed(e, 'Above', { tier: 5, tiebreak: 90 });
  await seed(e, 'TieA', { tier: 4, tiebreak: 50.5 });
  await seed(e, 'TieB', { tier: 4, tiebreak: 50.5 });
  await seed(e, 'Below', { tier: 3, tiebreak: 10 });
  const rows = await (await get(e, `/days/${DAY}/board`)).json();
  assert.deepEqual(rows.map((r) => [r.username, r.position]).sort(), [['Above', 1], ['Below', 4], ['TieA', 2], ['TieB', 2]]);
  for (const r of rows) {
    const p = await (await get(e, `/players/${r.username}/days/${DAY}`)).json();
    assert.equal(p.position, r.position, r.username);
    const rk = await (await get(e, `/days/${DAY}/rank?tier=${r.tier}&killed=${+r.killed}&tiebreak=${r.timeAlive}`)).json();
    assert.equal(rk.position, r.position, r.username);
  }
});

// All time (docs/2026-11-10-board-views-design.md): each account's best counted run across days, ranked by the daily board's key.
test('all time keeps one row per player, their best day, with the day named; rejected and unchecked runs never count', async () => {
  const e = env();
  await seed(e, 'Mat', { tier: 3, tiebreak: 40, day: '2026-11-03' });
  await seed(e, 'Mat', { tier: 6, tiebreak: -80, killed: 1, day: '2026-11-04' });
  await seed(e, 'Mat', { tier: 2, tiebreak: 20, day: DAY });
  await seed(e, 'Ann', { tier: 5, tiebreak: 70, day: '2026-11-04' });
  await seed(e, 'Ann', { tier: 6, tiebreak: -50, killed: 1, status: 'rejected', day: DAY });
  await seed(e, 'Cid', { tier: null, day: DAY });  // started, never checkpointed
  const rows = await (await get(e, '/board/all-time')).json();
  assert.deepEqual(rows.map((r) => [r.position, r.username, r.day, r.tier]), [[1, 'Mat', '2026-11-04', 6], [2, 'Ann', '2026-11-04', 5]]);
  assert.equal(rows[0].killed, true);
});

test('all time shares positions on ties and clamps limit like the daily board', async () => {
  const e = env();
  await seed(e, 'Above', { tier: 5, tiebreak: 90 });
  await seed(e, 'TieA', { tier: 4, tiebreak: 50.5, day: '2026-11-01' });
  await seed(e, 'TieB', { tier: 4, tiebreak: 50.5 });
  await seed(e, 'Below', { tier: 3, tiebreak: 10 });
  const rows = await (await get(e, '/board/all-time')).json();
  assert.deepEqual(rows.map((r) => [r.username, r.position]).sort(), [['Above', 1], ['Below', 4], ['TieA', 2], ['TieB', 2]]);
  assert.equal((await (await get(e, '/board/all-time?limit=2')).json()).length, 2);
  assert.equal((await (await get(e, '/board/all-time?limit=0')).json()).length, 1);
  assert.equal((await (await get(e, '/board/all-time?limit=abc')).json()).length, 4);
});

test("a player's best is their all-time row with the same position, or 404", async () => {
  const e = env();
  await seed(e, 'Top', { tier: 6, tiebreak: -70, killed: 1, day: '2026-11-02' });
  await seed(e, 'Mid', { tier: 4, tiebreak: 30, day: '2026-11-01' });
  await seed(e, 'Mid', { tier: 5, tiebreak: 20, day: '2026-11-03' });
  await seed(e, 'Gone', { tier: 6, tiebreak: -10, killed: 1, status: 'rejected' });
  const rows = await (await get(e, '/board/all-time')).json();
  for (const r of rows) assert.deepEqual(await (await get(e, `/players/${r.username.toLowerCase()}/best`)).json(), r, r.username);
  assert.equal((await get(e, '/players/Gone/best')).status, 404);
  assert.equal((await get(e, '/players/nobody/best')).status, 404);
});

// The season (Mathew 2026-11-22): all time counts only runs from SEASON_START on; older runs stay stored but leave the board.
test('all time and a player best count only the season: runs before SEASON_START leave the board', async () => {
  const e = { ...env(), SEASON_START: '2026-11-04' };
  await seed(e, 'Old', { tier: 61, tiebreak: 10, day: '2026-11-03' });  // last season's runaway run
  await seed(e, 'Mat', { tier: 9, tiebreak: 10, day: '2026-11-03' });
  await seed(e, 'Mat', { tier: 4, tiebreak: 10, day: '2026-11-04' });
  await seed(e, 'Ann', { tier: 6, tiebreak: 10, day: DAY });
  const rows = await (await get(e, '/board/all-time')).json();
  assert.deepEqual(rows.map((r) => [r.position, r.username, r.tier]), [[1, 'Ann', 6], [2, 'Mat', 4]]);
  assert.equal((await get(e, '/players/old/best')).status, 404);
  assert.deepEqual(await (await get(e, '/players/mat/best')).json(), rows[1]);
  const open = await (await get({ ...e, SEASON_START: 'nonsense' }, '/board/all-time')).json(); // unset or malformed: every day counts
  assert.equal(open[0].username, 'Old');
});

test('the season board is held for a minute, then read again', async (t) => {
  const e = env();
  await seed(e, 'Mat', { tier: 3, tiebreak: 40 });
  let now = 1_000_000;
  t.mock.method(Date, 'now', () => now);
  const names = async () => (await (await get(e, '/board/all-time')).json()).map((r) => r.username);
  assert.deepEqual(await names(), ['Mat']);
  await seed(e, 'Ann', { tier: 5, tiebreak: 70 });
  now += 59_000;
  assert.deepEqual(await names(), ['Mat'], 'inside the minute: the held rows');
  now += 2_000;
  assert.deepEqual(await names(), ['Ann', 'Mat'], 'after it: read again');
});
