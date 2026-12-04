// Fight plan stage 1 (2026-12-03): the lunger fixed to floor 2, arrivals by floor (a new type opens the floor as a pair, a second
// type waits until LATE_AT), and the Bloater: a heavy chaser that bursts FUSE seconds after it dies, on mutants and the diver alike.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildDay } from "../src/daily.js";
import { mulberry } from "../src/rng.js";
import { createWorld, spawnEnemy, startTier, update } from "../src/world.js";
import { ARRIVALS, ENEMY_TYPES, FINAL_TIER, HEAVIES, LATE_AT, TIER_SECONDS, bossWave, lungerFrom, tierPlan } from "../src/waves.js";
import { createTally, killerOf, tallyFrame } from "../src/postmortem.js";
import { applyDamage } from "../src/combat.js";
import { skipCue } from "./skip-cue.js";

const KEY = "2026-10-27", STILL = { mx: 0, my: 0, dash: false };
const DAYS = Array.from({ length: 30 }, (_, i) => `2026-11-${String(i + 1).padStart(2, "0")}`);
const B = ENEMY_TYPES.bloater?.bloat;
const floor = (tier) => { const w = createWorld(buildDay(KEY), new Map(), mulberry(1)); if (tier > 1) startTier(w, tier); return skipCue(w); };
// A quiet floor 3: nothing spawning, no events or pods, the diver in the middle with 5 hearts.
const quiet = () => {
  const w = floor(3);
  w.enemies = []; w.props = []; w.plan = { ...w.plan, spawnRate: () => 0, lungerRate: () => 0, specialRate: () => 0 }; w.spawnAcc = 0;
  w.challenges = w.challenges.map(() => []); w.podSpecs = [];
  w.player.x = 225; w.player.y = 400; w.player.hp = w.player.maxHp = 5; w.iframes = 0;
  return w;
};
const place = (w, type, x, y, hp = 1e6) => { const e = spawnEnemy(w, type, 1, 1); e.x = x; e.y = y; e.hp = e.maxHp = hp; return e; };
const run = (w, s) => { for (let t = 0; t < s - 1e-9; t += 0.05) { update(w, 0.05, STILL); w.shots = []; } };

test("the lunger arrives on floor 2 every day", () => {
  for (const k of DAYS) assert.equal(lungerFrom(k), 2, k);
});

test("a floor's second arrival waits until LATE_AT on its first floor: the lunger on 2, the eel on 3", () => {
  assert.equal(LATE_AT, 12);
  assert.deepEqual(ARRIVALS[2], { open: "spitter", late: "lunger" });
  assert.deepEqual(ARRIVALS[3], { open: "bloater", late: "eel" });
  for (const k of DAYS) {
    assert.equal(tierPlan(k, 2).lungerRate(LATE_AT - 0.1), 0, k);
    assert.ok(tierPlan(k, 2).lungerRate(LATE_AT) > 0, k);
    assert.ok(tierPlan(k, 3).lungerRate(0) > 0, k);
    assert.equal(tierPlan(k, 3).heldUntil.eel, LATE_AT);
    assert.equal(tierPlan(k, 4).heldUntil.eel, undefined);
  }
});

test("no eel is on floor 3 before LATE_AT, and eels do come after it", () => {
  const w = floor(3);
  w.bonusMaxHp = 1e9; w.player.hp = 1e9; w.challenges = w.challenges.map(() => []); w.podSpecs = [];
  let early = 0, late = 0;
  for (let t = 0; t < 24; t += 0.05) {
    update(w, 0.05, STILL); w.shots = [];
    if (w.tierT >= LATE_AT) w.enemies = w.enemies.filter((e) => e.type === "eel"); // the diver kills nothing here: make room under the caps
    const eels = w.enemies.filter((e) => e.type === "eel").length;
    if (w.tierT < LATE_AT) early += eels; else late += eels;
  }
  assert.equal(early, 0);
  assert.ok(late > 0);
});

test("a floor opens with a pair of its new type inside the usual opening burst", () => {
  for (const [tier, type] of [[2, "spitter"], [3, "bloater"]]) {
    const w = floor(tier);
    assert.equal(w.enemies.filter((e) => e.type === type).length, 2, `floor ${tier} opens with two ${type}s`);
    update(w, 0.05, STILL);
    assert.equal(w.enemies.length, tierPlan(KEY, tier).burst, `floor ${tier}'s opening is still ${tierPlan(KEY, tier).burst} strong`);
  }
  assert.equal(floor(1).enemies.some((e) => e.type !== "swarmer"), false, "floor 1 keeps its swarmer pack");
});

test("heavies are their own capped channel from floor 3; boss floors have none", () => {
  assert.equal(HEAVIES[0].type, "bloater");
  for (const tier of [1, 2]) assert.equal(tierPlan(KEY, tier).heavyShare, 0, `floor ${tier}`);
  for (const tier of [3, 4, 5, 8]) {
    const plan = tierPlan(KEY, tier);
    assert.ok(plan.heavyShare > 0, `floor ${tier}`);
    assert.equal(Object.keys(plan.heavyMix)[0], "bloater");
    assert.ok(plan.heavyMax.bloater >= 1 && plan.heavyMax.bloater <= 3, `floor ${tier}`);
  }
  assert.equal(bossWave(KEY, FINAL_TIER).heavyShare, 0);
});

test("a full floor never holds more bloaters than its cap, and some do come", () => {
  const w = floor(5);
  w.bonusMaxHp = 1e9; w.player.hp = 1e9;
  let most = 0;
  for (let t = 0; t < 24; t += 0.05) { update(w, 0.05, STILL); w.shots = []; most = Math.max(most, w.enemies.filter((e) => e.type === "bloater").length); }
  assert.ok(most >= 1 && most <= w.plan.heavyMax.bloater, `most ${most}, cap ${w.plan.heavyMax.bloater}`);
});

test("a dead bloater bursts after its fuse, not before", () => {
  const w = quiet();
  const b = place(w, "bloater", 60, 60, 10), near = place(w, "swarmer", 60 + B.radius - 20, 60);
  near.stunT = 5; // it stays put
  applyDamage(w, b, 99, { source: "hit" });
  assert.equal(w.fuses.length, 1);
  run(w, B.fuse - 0.1);
  assert.equal(near.hp, 1e6, "nothing yet");
  run(w, 0.2);
  assert.equal(w.fuses.length, 0);
  assert.ok(near.hp < 1e6, "the burst hurts a mutant in range");
  assert.ok(w.events.blasts.some((x) => x.kind === "blast" && x.x === 60 && x.r === B.radius));
});

test("the burst costs the diver one heart inside its radius and nothing outside it", () => {
  for (const [dx, lost] of [[B.radius - 10, 1], [B.radius + 30, 0]]) {
    const w = quiet();
    const b = place(w, "bloater", w.player.x + dx, w.player.y, 10);
    w.fuses.length = 0;
    applyDamage(w, b, 99, { source: "hit" });
    w.enemies = [];
    run(w, B.fuse + 0.1);
    assert.equal(5 - w.player.hp, lost, `at ${dx} units`);
  }
});

test("a burst sets off a barrel in range and far mutants are untouched", () => {
  const w = quiet();
  const b = place(w, "bloater", 60, 60, 10), far = place(w, "swarmer", 60 + B.radius + 80, 60);
  w.props = [{ type: "barrel", x: 60 + B.radius - 15, y: 60, id: 0, hp: 1, r: 7, hitT: -Infinity }];
  applyDamage(w, b, 99, { source: "hit" });
  run(w, B.fuse + 0.1);
  assert.equal(w.props.length, 0);
  assert.equal(far.hp, 1e6);
});

test("a floor that ends clears any fuse still burning", () => {
  const w = quiet();
  w.tierT = TIER_SECONDS - 0.2;
  const b = place(w, "bloater", 60, 60, 10);
  applyDamage(w, b, 99, { source: "hit" });
  run(w, 0.3); // the floor's clock runs out with the fuse half burnt
  assert.equal(w.tier, 3);
  assert.equal(w.cue?.kind, "clear");
  assert.equal(w.fuses.length, 0, "no danger ring is left through the breather");
});

test("a diver killed by a burst is told a bloater did it, not the nearest mutant left standing", () => {
  const w = quiet();
  w.player.hp = w.player.maxHp = 1;
  const b = place(w, "bloater", w.player.x + 30, w.player.y, 10);
  place(w, "spitter", w.player.x + 200, w.player.y).stunT = 5;
  applyDamage(w, b, 99, { source: "hit" });
  const tally = createTally();
  for (let t = 0; t < B.fuse + 0.1; t += 0.05) { w.player.hp = 1; w.bonusMaxHp = 0; update(w, 0.05, STILL); w.shots = []; tallyFrame(tally, w); if (w.state === "dead") break; }
  assert.equal(w.state, "dead");
  assert.equal(tally.killer.type, "bloater");
  assert.equal(killerOf(tally).name, "BLOATER");
});
