import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, spawnEnemy, startEndless, startTier, update, CLEAR_SECONDS, EVENT_CARD_SECONDS, FLOOR_CARD_SECONDS } from "../src/world.js";
import { buildDay } from "../src/daily.js";
import { rngFor } from "../src/rng.js";
import { BUILD_END, FINAL_TIER, OPEN_SECONDS, TIER_SECONDS, phaseAt, tierPlan } from "../src/waves.js";
import { EVENT_MAX, challengeSchedule } from "../src/challenges.js";
import { podSchedule } from "../src/pods.js";
import { skipCue } from "./skip-cue.js";

const DT = 1 / 60, Q = 0.25; // Q is exact in binary, so cue timers land on zero exactly
const idle = { mx: 0, my: 0, dash: false };
const keys = (n) => Array.from({ length: n }, (_, i) => new Date(2026, 0, 1 + i).toISOString().slice(0, 10));
const make = (key = "2026-10-24") => {
  const day = buildDay(key);
  return createWorld(day, new Map(), rngFor(day.seedKey, "run"));
};
// A quiet tier-2 world past its floor card: nothing spawns, god-mode hearts.
const quiet = (key) => {
  const w = make(key);
  startTier(w, 2); skipCue(w);
  w.bonusMaxHp = 1e9; update(w, DT, idle); w.player.hp = w.player.maxHp;
  w.plan.spawnRate = () => 0; w.plan.lungerRate = () => 0; w.spawnAcc = 0; w.enemies = [];
  return w;
};
const withEvent = () => {
  for (const k of keys(60)) { const spec = challengeSchedule(buildDay(k).seedKey)[1][0]; if (spec) return { key: k, spec }; }
};

test("floor card: every floor opens in a 2 s cue with no fight time, spawns or movement", () => {
  for (let tier = 1; tier <= FINAL_TIER; tier++) {
    const w = make();
    startTier(w, tier);
    assert.equal(w.state, "cue");
    assert.equal(w.cue.kind, "floor");
    assert.equal(w.cue.left, FLOOR_CARD_SECONDS);
    assert.equal(w.tierStartT, w.t);
    const t = w.t, n = w.enemies.length;
    for (let i = 0; i < 7; i++) update(w, Q, { mx: 1, my: 0, dash: false }); // 1.75 s
    assert.equal(w.state, "cue");
    assert.equal(w.tierT, 0);
    assert.equal(w.t, t);
    assert.equal(w.enemies.length, n);
    update(w, Q, idle);
    assert.equal(w.state, "fight");
    assert.equal(w.cue, null);
  }
});

test("clear cue: floor end pops every enemy without kills, then tierClear", () => {
  const w = quiet();
  for (const [x, y] of [[10, 10], [440, 10], [10, 790]]) Object.assign(spawnEnemy(w, "swarmer", 1, 1), { x, y });
  const kills = w.kills, alive = w.enemies.length;
  w.tierT = TIER_SECONDS - DT / 2;
  update(w, DT, idle);
  assert.equal(w.state, "cue");
  assert.equal(w.cue.kind, "clear");
  assert.equal(w.cue.left, CLEAR_SECONDS);
  assert.equal(w.enemies.length, 0);
  assert.equal(w.shots.length, 0);
  assert.equal(w.events.cleared.length, alive);
  assert.deepEqual(Object.keys(w.events.cleared[0]).sort(), ["type", "x", "y"]);
  assert.equal(w.kills, kills);
  assert.equal(w.tiersSurvived, 1);
  update(w, 1.25, idle);
  assert.equal(w.state, "cue");
  update(w, Q, idle);
  assert.equal(w.state, "tierClear");
  assert.equal(w.kills, kills);
});

test("event cue: an event starts behind a 0.5 s card that does not advance its clock", () => {
  const { key, spec } = withEvent();
  const w = quiet(key);
  w.tierT = spec.at - DT / 2;
  update(w, DT, idle);
  assert.equal(w.state, "cue");
  assert.equal(w.cue.kind, "event");
  assert.equal(w.cue.left, EVENT_CARD_SECONDS);
  assert.equal(w.challenge.type, spec.type);
  const t = w.t, tierT = w.tierT, ct = w.challenge.t;
  update(w, Q, idle);
  assert.equal(w.state, "cue");
  assert.equal(w.t, t); assert.equal(w.tierT, tierT); assert.equal(w.challenge.t, ct);
  update(w, Q, idle);
  assert.equal(w.state, "fight");
  update(w, DT, idle);
  assert.ok(w.challenge.t > ct);
});

test("phases: open, build, surge; boss and endless floors are always build", () => {
  assert.equal(phaseAt(2, 0), "open");
  assert.equal(phaseAt(2, 4.9), "open");
  assert.equal(phaseAt(2, 5), "build");
  assert.equal(phaseAt(2, 18.9), "build");
  assert.equal(phaseAt(2, 19), "surge");
  assert.equal(phaseAt(6, 24), "build");
  assert.equal(phaseAt(6, 0), "build");
  assert.equal(phaseAt(9, 24), "build");
  assert.equal(BUILD_END, 19);
});

test("spawn ramp: x0.6 open, x0.8 to x1.3 across the build window, x2.6 in the surge; boss floor unchanged", () => {
  const plan = tierPlan("2026-10-24", 3), base = 1 + 0.60 * 2, r = (t) => plan.spawnRate(t) / base;
  assert.ok(Math.abs(r(0) - 0.6) < 1e-9 && Math.abs(r(4.9) - 0.6) < 1e-9);
  assert.ok(Math.abs(r(5) - 0.8) < 1e-9);
  assert.ok(Math.abs(r(12) - 1.05) < 1e-9);
  assert.ok(Math.abs(r(19 - 1e-9) - 1.3) < 1e-6);
  assert.ok(Math.abs(r(19) - 2.6) < 1e-9 && Math.abs(r(24.9) - 2.6) < 1e-9);
  const boss = tierPlan("2026-10-24", FINAL_TIER), bb = 1 + 0.35 * (FINAL_TIER - 1);
  for (const t of [0, 10, 22, 25]) assert.ok(Math.abs(boss.spawnRate(t) - bb * (1 + 0.5 * t / TIER_SECONDS)) < 1e-9);
});

test("event schedule: every event starts at 5 s or later and ends by 19 s; floor 1 none, floors 2-5 at most one", () => {
  for (const k of keys(50)) challengeSchedule(buildDay(k).seedKey).forEach((list, i) => {
    assert.ok(list.length <= (i === 0 ? 0 : 1), k);
    for (const s of list) assert.ok(s.at >= OPEN_SECONDS && s.at + EVENT_MAX[s.type] <= BUILD_END, `${k} ${s.type} ${s.at}`);
  });
});

test("pod schedule: every regular pod lands in the build window", () => {
  for (const k of keys(50)) for (const list of podSchedule(buildDay(k).seedKey)) for (const p of list) assert.ok(p.at >= OPEN_SECONDS && p.at <= BUILD_END, `${k} ${p.at}`);
});

test("a pod under the diver is not collected during an event card, only after it (banked, V6)", () => {
  const { key, spec } = withEvent();
  const w = quiet(key);
  const { x, y } = w.player;
  w.pod = { x, y, life: 6, open: true, offers: ["a", "b", "c"], state: "landed", arriveT: 0.5 };
  w.tierT = spec.at - DT / 2;
  update(w, DT, idle);
  assert.equal(w.state, "cue");
  assert.equal(w.pendingPick, null);
  update(w, EVENT_CARD_SECONDS, idle);
  assert.equal(w.state, "fight");
  assert.equal(w.pendingPick, null);
  assert.equal(w.banked.length, 0);
  update(w, DT, idle);
  assert.equal(w.state, "fight");
  assert.deepEqual(w.banked.map((b) => b.source), ["pod"]);
});

test("an open pick is never replaced by a cue", () => {
  const { key, spec } = withEvent();
  const w = quiet(key);
  w.state = "pick"; w.pendingPick = { source: "pod", offers: ["a"] };
  w.tierT = spec.at + 1;
  update(w, DT, idle);
  assert.equal(w.state, "pick");
  assert.equal(w.cue, null);
  assert.equal(w.challenge, null);
});

test("dead wins: a lethal hit on the frame an event card starts still kills", () => {
  const { key, spec } = withEvent();
  const w = quiet(key);
  w.bonusMaxHp = 0; update(w, DT, idle);
  w.player.hp = 1; w.iframes = 0;
  Object.assign(spawnEnemy(w, "swarmer", 1, 1), { x: w.player.x, y: w.player.y });
  w.tierT = spec.at - DT / 2;
  update(w, DT, idle);
  assert.equal(w.player.hp, 0);
  assert.equal(w.state, "dead");
  assert.equal(w.cue, null);
});

test("endless tiers roll without a cue", () => {
  const w = make();
  startTier(w, FINAL_TIER); skipCue(w);
  w.state = "finalClear"; startEndless(w);
  assert.equal(w.state, "fight");
  assert.equal(w.cue, null);
  w.bonusMaxHp = 1e9; update(w, DT, idle); w.player.hp = w.player.maxHp;
  const tier = w.tier;
  w.challenges[tier - 1] = []; // the jump below skips this tier's event window; only the roll itself is under test
  w.tierT = TIER_SECONDS - DT / 2;
  update(w, DT, idle);
  assert.equal(w.tier, tier + 1);
  assert.equal(w.state, "fight");
  assert.equal(w.cue, null);
});
