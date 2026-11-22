import { test } from "node:test";
import assert from "node:assert/strict";
import { POOL, QUIET_EVERY, RULES, applyRule, ruleForDay } from "../src/rules.js";
import { buildDay, diveNumber, reelTiers } from "../src/daily.js";
import { REROLLS, createGame } from "../src/game.js";
import { simulateRun } from "../src/harness.js";
import { FINAL_TIER, tierPlan } from "../src/waves.js";
import { startTier } from "../src/world.js";
import { chainTimer, CHAIN } from "../src/score.js";

const keyAt = (i) => new Date(Date.UTC(2026, 9, 27) + i * 86400000).toISOString().slice(0, 10);
const days = Array.from({ length: 400 }, (_, i) => keyAt(i));
const mem = () => { const m = new Map(); return { getAttempt: () => null, startAttempt() {}, saveResult() {}, history: () => [], get: (k) => m.get(k), set: (k, v) => m.set(k, v) }; };

test("the same day always gives the same rule, from the pool or none", () => {
  for (const k of days.slice(0, 60)) {
    assert.equal(ruleForDay(k), ruleForDay(k));
    assert.ok(ruleForDay(k) === null || POOL.includes(ruleForDay(k)));
  }
});

test("every 7th dive is quiet, and only those", () => {
  for (const k of days) assert.equal(ruleForDay(k) === null, diveNumber(k) % QUIET_EVERY === 0, k);
});

test("no rule runs two days in a row", () => {
  for (let i = 1; i < days.length; i++) if (ruleForDay(days[i])) assert.notEqual(ruleForDay(days[i]), ruleForDay(days[i - 1]), days[i]);
});

test("every rule comes up, and none takes more than half the days", () => {
  const n = Object.fromEntries(POOL.map((id) => [id, 0]));
  for (const k of days) if (ruleForDay(k)) n[ruleForDay(k)]++;
  for (const id of POOL) { assert.ok(n[id] > 0, id); assert.ok(n[id] < days.length / 2, id); }
});

test("the orientation tank and the practice years before the first daily dive have no rule", () => {
  assert.equal(ruleForDay("2000-06-01"), null);
  assert.equal(ruleForDay("2015-03-14"), null);
  assert.equal(ruleForDay("2026-10-26"), null);
});

test("buildDay carries the rule, and a tool can force one or none", () => {
  const k = days.find((d) => ruleForDay(d) === "swarm");
  assert.equal(buildDay(k).rule, "swarm");
  assert.equal(buildDay(k, { rule: null }).rule, null);
  assert.equal(buildDay(k, { rule: "longChain" }).rule, "longChain");
});

test("SWARM scales a regular floor's spawns, health and cap; a plan without a spawn rule is untouched", () => {
  const plan = tierPlan("2026-11-03", 3), sw = applyRule(plan, RULES.swarm);
  assert.equal(sw.spawnRate(10), plan.spawnRate(10) * RULES.swarm.spawn);
  assert.equal(sw.lungerRate(10), plan.lungerRate(10) * RULES.swarm.spawn);
  assert.equal(sw.hpMult, plan.hpMult * RULES.swarm.hp);
  assert.equal(sw.cap, Math.round(plan.cap * RULES.swarm.cap));
  assert.equal(applyRule(plan, RULES.longChain), plan);
  assert.equal(applyRule(plan, null), plan);
});

test("in a run, SWARM lowers a regular floor's health and never touches the boss wave", () => {
  const k = "2026-11-03", run = (rule) => { const g = createGame(k, mem(), { rule }); g.dive(); g.release(g.day.draft[0]); return g.world; };
  const sw = run("swarm"), plain = run(null);
  assert.equal(sw.plan.hpMult, plain.plan.hpMult * RULES.swarm.hp);
  startTier(sw, FINAL_TIER); startTier(plain, FINAL_TIER);
  assert.equal(sw.plan.hpMult, plain.plan.hpMult);
  assert.equal(sw.plan.cap, plain.plan.cap);
});

test("LONG CHAIN doubles the chain timer", () => {
  assert.equal(chainTimer({ day: { rule: "longChain" } }), CHAIN.timer * 2);
  assert.equal(chainTimer({ day: { rule: null } }), CHAIN.timer);
});

test("NO REROLLS takes the reroll pool away and leaves the reels as they were", () => {
  const k = "2026-11-03";
  assert.equal(createGame(k, mem(), { rule: "noRerolls" }).rerolls, 0);
  assert.equal(createGame(k, mem(), { rule: null }).rerolls, REROLLS);
  const tiers = reelTiers(k);
  assert.deepEqual(buildDay(k, { rule: "noRerolls" }).reelTiers, tiers);
});

// R3 levers (2026-11-21)
const runIn = (rule) => { const g = createGame("2026-11-03", mem(), { rule }); g.dive(); g.release(g.day.draft[0]); return g.world; };

test("OVERCLOCK raises fire rate and doubles a regular floor's foe health", () => {
  const o = runIn("overclock"), p = runIn(null);
  assert.ok(Math.abs(o.stats.fireRate - p.stats.fireRate * RULES.overclock.fireRate) < 1e-9);
  assert.equal(o.plan.hpMult, p.plan.hpMult * RULES.overclock.hp);
});

test("THIN AIR halves the dash cooldown (never under the floor) and takes a heart", async () => {
  const { DASH_CD_FLOOR } = await import("../src/augments.js");
  const a = runIn("thinAir"), p = runIn(null);
  assert.equal(a.stats.dashCd, Math.max(DASH_CD_FLOOR, p.stats.dashCd * 0.5));
  assert.equal(a.player.maxHp, p.player.maxHp - 1);
});

test("FRAGILE CHAIN drops the chain to x1 on a hit; a plain day halves it", async () => {
  const { scoreHurt } = await import("../src/score.js");
  const w = (rule) => ({ day: { rule }, score: { stage: 6, chain: 0 } });
  const f = w("fragileChain"), p = w(null);
  scoreHurt(f); scoreHurt(p);
  assert.equal(f.score.stage, 0);
  assert.equal(p.score.stage, 3);
});

test("DRY lands no pods, in a floor or in endless, and every reel is one rarity up", async () => {
  const { raisedTier } = await import("../src/doors.js");
  const d = runIn("dry"), p = runIn(null);
  assert.deepEqual(d.podSpecs, []);
  assert.ok(p.pods.some((t) => t.length), "a plain day has pods to lose");
  assert.deepEqual(buildDay("2026-11-03", { rule: "dry" }).reelTiers, reelTiers("2026-11-03").map((t) => raisedTier(t, 1)));
});

test("CONTAMINATED puts a dose on every reel 2-5: reel 5 costs a heart, the others the dash", async () => {
  const { doseReels } = await import("../src/doses.js");
  for (const k of days.slice(0, 20)) {
    const r = doseReels(buildDay(k, { rule: "contaminated" }));
    assert.deepEqual(Object.keys(r).map(Number).sort(), [2, 3, 4, 5], k);
    assert.equal(r[5], "heart"); for (const n of [2, 3, 4]) assert.equal(r[n], "dash");
  }
});

test("VOLATILE: a grunt bursts into the rule's shards; a boss never does", async () => {
  const { onKill } = await import("../src/combat.js");
  const { spawnEnemy } = await import("../src/world.js");
  const w = runIn("volatile"); w.enemyShots = [];
  const e = Object.assign(spawnEnemy(w, "swarmer", 1, 1), { x: 100, y: 100 });
  onKill(w, e);
  assert.equal(w.enemyShots.length, RULES.volatile.volatile.n);
  const plain = runIn(null); plain.enemyShots = [];
  onKill(plain, Object.assign(spawnEnemy(plain, "swarmer", 1, 1), { x: 100, y: 100 }));
  assert.equal(plain.enemyShots.length, 0);
  const b = Object.assign(spawnEnemy(w, "swarmer", 1, 1), { type: "boss", x: 50, y: 50 }); w.enemyShots = [];
  onKill(w, b);
  assert.equal(w.enemyShots.length, 0);
});

// Balance gate 1 (design §4): the 10-seed benchmark still has every run reach depth 3 under each rule. The score and clear-rate gates
// need hundreds of runs: tools/rule_report.mjs.
for (const id of POOL) {
  test(`balance: 10/10 benchmark runs reach depth 3 under ${RULES[id].name}`, () => {
    for (const s of [1, 2, 3, 5, 7, 11, 13, 17, 19, 23]) assert.ok(simulateRun("2026-10-27", "synergy", s, { rule: id }).tierReached >= 3, `seed ${s}`);
  });
}
