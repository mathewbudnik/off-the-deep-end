import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame } from "../src/game.js";
import { createStorage } from "../src/storage.js";
import { autopilot } from "../src/harness.js";
import { getAugment } from "../src/augments.js";
import { REACTIONS } from "../src/reactions.js";
import { counterIds, linkedIds } from "../src/offers.js";
import { decodeLog, encodeLog, recordGame, replayLog, stateHash } from "../src/runlog.js";

// The synergy bot from src/harness.js (its strategy is private there), driven through a recorder.
const TIER_RANK = { common: 0, rare: 1, prismatic: 2, mythic: 3 };
const available = (offers, owned) => offers.filter((i) => getAugment(i) && (owned.get(i) || 0) < 3);
const synergyPick = (offers, owned) => {
  const pool = available(offers, owned), linked = linkedIds(owned), link = pool.filter((i) => linked.has(i));
  return (link.length ? link : pool).sort((a, b) => TIER_RANK[getAugment(b).tier] - TIER_RANK[getAugment(a).tier] || (a < b ? -1 : 1))[0] ?? null;
};
const survives = (id) => { const a = getAugment(id); return !!a && (a.kind === "shield" || a.stats?.maxHp > 0 || !!a.hooks?.some((h) => h.effect === "heal")); };
function synergy(key) {
  const counters = [0, 1].map((i) => counterIds(key, i));
  const pick = (offers, owned) => {
    for (const c of counters) {
      if ([...owned.keys()].some((id) => c.has(id))) continue;
      const hit = available(offers, owned).filter((i) => c.has(i));
      if (hit.length) return synergyPick(hit, owned);
    }
    if (owned.size >= 3 && ![...owned.keys()].some(survives)) {
      const safe = available(offers, owned).filter(survives);
      if (safe.length) return synergyPick(safe, owned);
    }
    return synergyPick(offers, owned);
  };
  const reroll = (offers, owned) => {
    const pool = available(offers, owned), partners = new Set();
    for (const r of REACTIONS) if (r.needs.some((id) => owned.has(id))) for (const id of r.needs) if (!owned.has(id)) partners.add(id);
    const needed = counters.filter((c) => ![...owned.keys()].some((id) => c.has(id)));
    return !pool.some((i) => partners.has(i) || needed.some((c) => c.has(i)));
  };
  return { pick, reroll };
}

// Plays a whole run with the recorder on. dtAt(i) is the i-th step's dt. floors[n] = the entry count after the n-th floor change.
function botRun(key, { rngSeed, dtAt = () => 1 / 20 } = {}) {
  const game = createGame(key, createStorage(), rngSeed == null ? {} : { rngSeed });
  const rec = recordGame(game, { simVersion: "test", rngSeed });
  const strat = synergy(key), floors = [];
  const podWant = (pod) => strat.pick(pod.offers, game.owned);
  let i = 0, tier = null;
  game.dive();
  game.release(strat.pick(game.day.draft, new Map()));
  while (game.state !== "result" && i < 1e6) {
    if (game.world.tier !== tier) { tier = game.world.tier; floors.push(rec.log().entries.length); }
    if (game.state === "dying") game.step(dtAt(i++), null);
    else if (game.state === "fight" || game.state === "endless") game.step(dtAt(i++), autopilot(game.world, podWant));
    else if (game.state === "pick") { const { offers } = game.world.pendingPick; game.takePick(strat.pick(offers, game.owned) ?? offers[0] ?? null); }
    else if (game.state === "reel") {
      if (strat.reroll(game.reelOffers, game.owned) && game.rerolls > 0 && game.reroll()) continue; // never the depth-3 blood reroll (locker.js)
      game.takeReel(strat.pick(game.reelOffers, game.owned));
    } else if (game.state === "door") game.takeDoor(1);
    else if (game.state === "finalChoice") game.chooseEndless(true);
    else if (game.state === "reward") game.takeReward(game.rewardOffers[0] ?? null);
  }
  return { game, log: rec.log(), floors };
}

const live = botRun("2026-10-05"); // the live path: no rngSeed, the run rng comes from the key
const endless = botRun("2026-10-21", { rngSeed: 13 * 7919 + 1, dtAt: (i) => 1 / 60 + (i % 7) * 1e-4 }); // harness seed 13 since fight plan stage 4 (2026-12-04); 5 since stage 3 (2026-12-04); 0 since the brood fix (2026-12-03); 13 since fight plan stage 2 (2026-12-03); 0 since stage 1 (2026-12-03: seed 2 now dies before endless); 2 since the item cut (2026-11-22: seed 28 now dies before endless; seed 2 lives 649 s); 28 since the endless outlier audit (2026-11-22: seed 17 now dies before endless; seed 28 lives 495 s); 17 since the doors were parked (2026-11-22: seed 12 now dies before endless; seed 17 lives 576 s); 12 since the pullback and endless hunt (2026-11-20: seed 6 now lives longer; seed 12 lives 567 s); 6 since the item tuning pass (2026-11-19: seed 9 now lives 1451 s; seed 6 lives 594 s); 9 since the Needle Nose laser conversion (2026-11-18: seed 0 now lives 1549 s, past the ~10-minute run the size ceiling measures; 0 since the Rupture and Toxin buff, 2026-11-16; 3 since banked pods (viral loop V6, 2026-11-15); 0 since the harder bosses, 2026-11-15; 2 since the low-heart rework, 2026-11-12; 4 since the burst pistol, 2026-11-12; 5 since the Daisy Zapper levels, 2026-11-09; 2 since the R1 item merge, 0 from element statuses, 2026-11-09; seed 4 until the movement items, 2026-11-08): a ~10-minute run deep into endless (a Lens day: 2026-10-18 was one before the 7-day rotation)

test("a recorded bot run replays to the same result", () => {
  assert.equal(live.log.rngSeed, undefined);
  const r = replayLog(live.log);
  assert.deepEqual(r.result, live.game.result);
});

test("picks, reels, rerolls, rewards and dying steps are all replayed", () => {
  const has = (f) => endless.log.entries.some(f);
  for (const m of ["takePick", "takeReel", "reroll", "chooseEndless", "takeReward"]) assert.ok(has((e) => e[0] === "a" && e[1] === m), m);
  assert.ok(has((e) => e[0] === "s" && e.length === 3 && e[2] === null), "dying step");
  assert.ok(endless.game.result.endless, "the run reached endless");
  assert.equal(endless.log.rngSeed, 13 * 7919 + 1);
});

test("encode/decode round-trips exactly", () => {
  for (const { log } of [live, endless]) assert.deepEqual(decodeLog(encodeLog(log)), log);
  const odd = { v: 1, key: "k", simVersion: "x", firstMeet: true, entries: [["s", -0, -0, 0.1 + 0.2, true], ["s", 1 / 3, -0, 0.1 + 0.2, true], ["s", 1e-300, null], ["a", "takeReel", null]] };
  assert.deepEqual(decodeLog(encodeLog(odd)), odd);
});

test("a varying dt replays exactly", () => {
  const r = replayLog(decodeLog(encodeLog(endless.log)));
  assert.deepEqual(r.result, endless.game.result);
  assert.equal(stateHash(r.game.world), stateHash(endless.game.world));
  assert.equal(r.hashes.length, endless.floors.length);
});

test("untilEntry stops at a checkpoint", () => {
  const r = replayLog(endless.log, { untilEntry: endless.floors[2] });
  assert.equal(r.game.world.tier, 3);
  assert.equal(r.result, null);
  assert.equal(r.hashes.length, 3);
});

test("a replay uses its own storage and the logged firstMeet", () => {
  const storage = createStorage(), game = createGame("2026-10-05", storage, { firstMeet: false });
  assert.equal(game.day.firstMeet, false);
  assert.equal(createGame("2026-10-05", createStorage(), { firstMeet: true }).day.firstMeet, true);
  const r = replayLog({ ...live.log, firstMeet: false });
  assert.equal(r.game.day.firstMeet, false);
});

test("a recorded step passes the quantized dt and stick to the real step", () => {
  const got = [], game = { key: "k", day: { firstMeet: false }, step: (dt, input) => got.push([dt, input]) };
  const rec = recordGame(game, { simVersion: "test" });
  game.step(0.016666, { mx: 0.3333, my: -0.001, dash: 1 });
  game.step(0.016666, null);
  // 0.016666 s is 68.26/4096: the first step rounds down, and the carried remainder makes the second 69/4096.
  assert.deepEqual(got, [[68 / 4096, { mx: 21 / 64, my: -0, dash: true }], [69 / 4096, null]]);
  assert.deepEqual(rec.log().entries, [["s", 68 / 4096, 21 / 64, -0, true], ["s", 69 / 4096, null]]);
});

test("quantized dts carry their rounding, so world time keeps to wall time", () => {
  const game = { key: "k", day: { firstMeet: false }, step: () => {} };
  const rec = recordGame(game, { simVersion: "test" });
  for (let i = 0; i < 10000; i++) game.step(1 / 165, null);
  const dts = rec.log().entries.map((e) => e[1]);
  assert.ok(dts.every((dt) => Number.isInteger(dt * 4096)));
  const total = dts.reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(total - 10000 / 165) <= 1 / 4096, `${total} vs ${10000 / 165}`);
});

test("encodeLog throws on a non-finite number", () => {
  const log = (e) => ({ v: 1, key: "k", simVersion: "x", firstMeet: false, entries: [e] });
  assert.throws(() => encodeLog(log(["s", NaN, null])), RangeError);
  assert.throws(() => encodeLog(log(["s", 1 / 60, NaN, 0, false])), RangeError);
  assert.throws(() => encodeLog(log(["s", 1 / 60, 0, -Infinity, false])), RangeError);
});

// Size regression ceiling: the ~10-minute endless run at ~60 fps (592 s, 37255 entries), recorded with quantized inputs, measured
// 1202631 bytes (gzip ~109 KB); +50%. The bot's stick still varies most frames, so run-length only helps where a keyboard player's would.
const MEASURED = 1202631, CEILING = Math.ceil(MEASURED * 1.5);
test("an endless run's encoded log stays under its size ceiling", () => {
  const bytes = encodeLog(endless.log).length;
  console.log(`encoded endless log: ${bytes} bytes, ${endless.log.entries.length} entries, ${(endless.game.world.runTime).toFixed(0)} s`);
  assert.ok(bytes < CEILING, `${bytes} >= ${CEILING}`);
});

// A flush on the opening draft (one reroll pool per run, 2026-11-10) is logged between dive and release and replays to the same run.
test("a run that rerolls its opening draft replays to the same result", () => {
  const key = "2026-10-05";
  const game = createGame(key, createStorage());
  const rec = recordGame(game, { simVersion: "test" });
  game.dive();
  assert.equal(game.reroll(), true);
  game.release(game.day.draft[2]);
  for (let i = 0; i < 4000 && game.state !== "result"; i++) {
    if (game.state === "reel") game.takeReel(game.reelOffers[0]);
    else if (game.state === "door") game.takeDoor(0);
    else if (game.state === "pick") game.takePick(game.world.pendingPick.offers[0] ?? null);
    else if (game.state === "finalChoice") game.chooseEndless(false);
    else game.step(1 / 20, { mx: 1, my: 0, dash: false });
  }
  const log = rec.log();
  assert.deepEqual(log.entries.slice(0, 3).map((e) => e.slice(0, 2)), [["a", "dive"], ["a", "reroll"], ["a", "release"]]);
  const r = replayLog(log);
  assert.deepEqual(r.game.day.draft, game.day.draft);
  assert.deepEqual(r.game.world.picks, game.world.picks);
  assert.deepEqual(r.result, game.result);
});
