// Fight plan stage 2 (2026-12-03): the Shield-bearer (its front stops darts; it turns slowly) and the Brood (it sits far off and hatches
// swarmers until you swim to it). Both are heavies, each with its own live cap.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildDay } from "../src/daily.js";
import { mulberry } from "../src/rng.js";
import { BROOD_OVER, createWorld, spawnEnemy, startTier, update } from "../src/world.js";
import { ARRIVALS, ENEMY_TYPES, HEAVIES, LATE_AT, tierPlan } from "../src/waves.js";
import { applyDamage } from "../src/combat.js";
import { computeView, edgeArrows } from "../src/render/draw.js";
import { skipCue } from "./skip-cue.js";

const KEY = "2026-10-27", STILL = { mx: 0, my: 0, dash: false };
const S = ENEMY_TYPES.shieldbearer?.shield, BR = ENEMY_TYPES.brood?.brood;
const floor = (tier) => { const w = createWorld(buildDay(KEY), new Map(), mulberry(1)); if (tier > 1) startTier(w, tier); return skipCue(w); };
const quiet = (tier = 4) => {
  const w = floor(tier);
  w.enemies = []; w.props = []; w.plan = { ...w.plan, spawnRate: () => 0, lungerRate: () => 0, specialRate: () => 0 }; w.spawnAcc = 0;
  w.challenges = w.challenges.map(() => []); w.podSpecs = [];
  w.player.x = 225; w.player.y = 400; w.player.hp = w.player.maxHp = 5; w.iframes = 0;
  return w;
};
const place = (w, type, x, y, hp = 1e6) => { const e = spawnEnemy(w, type, 1, 1); e.x = x; e.y = y; e.hp = e.maxHp = hp; return e; };
const run = (w, s, keepShots = false) => { for (let t = 0; t < s - 1e-9; t += 0.05) { update(w, 0.05, STILL); if (!keepShots) w.shots = []; } };

test("arrivals: the shield-bearer opens floor 4 with the puffer held back; one brood opens floor 5", () => {
  assert.deepEqual(ARRIVALS[4], { open: "shieldbearer", late: "puffer" });
  assert.deepEqual(ARRIVALS[5], { open: "brood", n: 1 });
  assert.equal(tierPlan(KEY, 4).heldUntil.puffer, LATE_AT);
  assert.equal(floor(4).enemies.filter((e) => e.type === "shieldbearer").length, 2);
  assert.deepEqual(floor(5).enemies.map((e) => e.type), ["brood"]);
});

test("each heavy has its own live cap: three bloaters, two shield-bearers, one brood", () => {
  assert.deepEqual(HEAVIES.map((h) => h.type), ["bloater", "shieldbearer", "brood"]);
  assert.deepEqual(tierPlan(KEY, 3).heavyMax, { bloater: 2 });
  assert.deepEqual(tierPlan(KEY, 4).heavyMax, { bloater: 3, shieldbearer: 2 });
  assert.deepEqual(tierPlan(KEY, 5).heavyMax, { bloater: 3, shieldbearer: 2, brood: 1 });
  const w = floor(5);
  w.bonusMaxHp = 1e9; w.player.hp = 1e9;
  const most = {};
  for (let t = 0; t < 24; t += 0.05) {
    update(w, 0.05, STILL); w.shots = [];
    w.enemies = w.enemies.filter((e) => w.plan.heavyMax[e.type]); // the diver kills nothing here: keep the floor's own cap out of the way
    for (const type of Object.keys(w.plan.heavyMax)) most[type] = Math.max(most[type] ?? 0, w.enemies.filter((e) => e.type === type).length);
  }
  for (const [type, max] of Object.entries(w.plan.heavyMax)) assert.ok(most[type] >= 1 && most[type] <= max, `${type}: most ${most[type]}, cap ${max}`);
});

test("a dart into the shield-bearer's front is stopped; a dart into its back lands", () => {
  for (const [fy, blocked] of [[1, true], [-1, false]]) { // the diver is below it: facing down is its front, facing up shows its back
    const w = quiet();
    const e = place(w, "shieldbearer", 225, 320, 1000);
    e.fx = 0; e.fy = fy; e.stunT = 5; // stunned: it neither moves nor turns
    run(w, 1.2, true);
    assert.equal(e.hp < 1000, !blocked, blocked ? "its front stops every dart" : "its back takes the darts");
    if (blocked) assert.ok(w.events.words.some((x) => x.word === "BLOCKED"), "the block is shown");
  }
});

test("the shield stops darts only: area damage goes through from the front", () => {
  const w = quiet();
  const e = place(w, "shieldbearer", 225, 320, 1000);
  e.fx = 0; e.fy = 1;
  applyDamage(w, e, 100, { source: "augment" });
  assert.equal(e.hp, 900);
});

test("the shield-bearer turns to face the diver, slowly", () => {
  const w = quiet();
  const e = place(w, "shieldbearer", 225, 300);
  e.fx = 0; e.fy = -1; // facing away
  run(w, 0.5);
  const turned = Math.acos(Math.max(-1, Math.min(1, e.fy)) * -1); // angle from where it started
  assert.ok(turned > 0.2 && turned < S.turn * 0.5 + 0.1, `turned ${turned.toFixed(2)} rad in 0.5 s at ${S.turn} rad/s`);
  run(w, 4);
  assert.ok(e.fy > 0.95, "it ends up facing the diver");
});

test("a brood spawns far from the diver, stays put and does not hurt to touch", () => {
  const w = quiet(5);
  const b = spawnEnemy(w, "brood", 1, 1);
  assert.ok(Math.hypot(b.x - w.player.x, b.y - w.player.y) >= 250, "far away");
  const [x, y] = [b.x, b.y];
  b.hp = b.maxHp = 1e6;
  run(w, 1);
  assert.deepEqual([b.x, b.y], [x, y]);
  w.enemies = [b]; w.player.x = b.x; w.player.y = b.y; b.broodT = 99;
  run(w, 0.5);
  assert.equal(w.player.hp, 5);
});

test("on a live floor a brood is not moved by darts, a burst or the diver walking into it, and being shot does not pause its hatch", () => {
  const w = quiet(5);
  const b = spawnEnemy(w, "brood", 1, 1);
  b.hp = b.maxHp = 1e6;
  const [x, y] = [b.x, b.y];
  w.player.x = b.x + (b.x < 225 ? 60 : -60); w.player.y = b.y + (b.y < 400 ? 60 : -60); // close: every dart goes into it
  const toward = { mx: Math.sign(b.x - w.player.x), my: Math.sign(b.y - w.player.y), dash: false };
  let hatched = 0;
  for (let t = 0; t < BR.first + 0.5; t += 0.05) { update(w, 0.05, toward); hatched = Math.max(hatched, w.enemies.filter((e) => e.type === "swarmer").length); w.enemies = w.enemies.filter((e) => e.type === "brood"); }
  assert.ok(b.hp < 1e6, "the darts did land");
  assert.deepEqual([b.x, b.y], [x, y]);
  assert.equal(hatched, BR.n, "it hatched on time while under fire");
  w.fuses.push({ x: b.x + 10, y: b.y, t: 0.01, type: "bloater", burst: true });
  update(w, 0.05, STILL);
  assert.deepEqual([b.x, b.y], [x, y]);
});

test("a brood hatches swarmers on its timer, beside itself, until it dies", () => {
  const w = quiet(5);
  const b = spawnEnemy(w, "brood", 1, 1);
  b.hp = b.maxHp = 1e6;
  run(w, BR.first + 0.1);
  const first = w.enemies.filter((e) => e.type === "swarmer");
  assert.equal(first.length, BR.n);
  for (const s of first) assert.ok(Math.hypot(s.x - b.x, s.y - b.y) < 200, "they hatch at the brood, not at the screen edge");
  w.enemies = [b];
  run(w, BR.every + 0.1);
  assert.equal(w.enemies.filter((e) => e.type === "swarmer").length, BR.n);
  applyDamage(w, b, 1e7, { source: "augment" });
  run(w, BR.every * 2);
  assert.equal(w.enemies.filter((e) => e.type === "swarmer").length <= BR.n, true, "a dead brood hatches nothing more");
});

test("an off-screen brood gets a danger arrow", () => {
  const w = quiet(5);
  const b = spawnEnemy(w, "brood", 1, 1);
  const view = computeView(390, 844), cam = { x: w.player.x, y: w.player.y };
  const arrows = edgeArrows(w, cam, view);
  assert.equal(arrows.length, 1);
  assert.equal(arrows[0].tone, "danger");
  assert.ok(b);
});

test("a hatchling pays no score, chain or experience; a swarmer from the floor still does", () => {
  const w = quiet(5);
  const b = spawnEnemy(w, "brood", 1, 1);
  b.hp = b.maxHp = 1e6;
  run(w, BR.first + 0.1);
  const hatchling = w.enemies.find((e) => e.type === "swarmer");
  const before = { combat: w.score.combat, chain: w.score.chain, xp: w.player.xp, kills: w.kills };
  applyDamage(w, hatchling, 1e7, { source: "hit" });
  assert.deepEqual({ combat: w.score.combat, chain: w.score.chain, xp: w.player.xp }, { combat: before.combat, chain: before.chain, xp: before.xp });
  assert.equal(w.kills, before.kills + 1, "it still counts as a kill");
  const wild = place(w, "swarmer", 100, 700, 1);
  applyDamage(w, wild, 1e7, { source: "hit" });
  assert.ok(w.score.combat > before.combat && w.player.xp > before.xp);
});

test("a brood hatches past the floor's enemy limit, up to BROOD_OVER hatchlings alive", () => {
  const w = quiet(5);
  const b = spawnEnemy(w, "brood", 1, 1);
  b.hp = b.maxHp = 1e6;
  w.plan = { ...w.plan, cap: 1 }; w.cap = 1; // the floor is already full: the brood itself
  w.bonusMaxHp = 1e9; w.player.hp = 1e9; // the hatchlings reach the diver; it must outlive the test
  run(w, BR.first + 0.1);
  assert.equal(w.enemies.filter((e) => e.hatched).length, BR.n, "full floor or not, it hatches");
  let most = 0;
  for (let i = 0; i < 12; i++) { w.tierT = 6; run(w, BR.every); most = Math.max(most, w.enemies.filter((e) => e.hatched).length); } // the floor's clock is held back so it does not end
  assert.equal(most, BROOD_OVER, "but an ignored brood stops at BROOD_OVER"); // the diver shoots the odd one point-blank, so the peak is the bound
});
