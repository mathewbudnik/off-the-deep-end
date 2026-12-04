import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, spawnEnemy, startTier, update, ARENA, VIEW, CLEAR_SECONDS } from "../src/world.js";
import { takePick } from "../src/world.js";
import { applyDamage } from "../src/combat.js";
import { buildDay } from "../src/daily.js";
import { rngFor } from "../src/rng.js";
import { TIER_SECONDS, FINAL_TIER, OPEN_SECONDS, BUILD_END } from "../src/waves.js";
import { AUGMENTS } from "../src/augments.js";
import { rewardOffers } from "../src/offers.js";
import { CHALLENGE_DEFS, CHALLENGE_TYPES, EVENT_MAX, challengeSchedule, startChallenge, tickChallenge, endTierChallenge } from "../src/challenges.js";
import { skipCue } from "./skip-cue.js";

const DT = 1 / 60;
const idle = { mx: 0, my: 0, dash: false };
const make = (key = "2026-10-24") => {
  const day = buildDay(key);
  return skipCue(createWorld(day, new Map([["rage-juice", 1]]), rngFor(day.seedKey, "run")));
};
const god = (w) => { w.bonusMaxHp = 1e9; update(w, DT, idle); w.player.hp = w.player.maxHp; return w; };
const run = (w, seconds, input = idle) => { for (let i = 0; i < seconds / DT && w.state === "fight"; i++) update(w, DT, input); };
const days = (n) => Array.from({ length: n }, (_, i) => buildDay(new Date(2026, 0, 1 + i).toISOString().slice(0, 10)).seedKey);
// A quiet world: no enemies can spawn, so only hand-set signals matter.
const quiet = (type) => {
  const w = god(make());
  w.challenges = [];
  w.plan.spawnRate = () => 0; w.spawnAcc = 0; w.enemies = [];
  const spec = { tier: 1, type, at: 0, reward: "heal", zone: { x: 100, y: 100, r: 45 } };
  startChallenge(w, spec);
  return w;
};
const first = (type) => { for (const k of days(365)) { const s = challengeSchedule(k).flat().find((x) => x.type === type); if (s) return s; } };

test("schedule is identical for the same seedKey and has one list per regular tier", () => {
  const a = challengeSchedule("2026-10-24"), b = challengeSchedule("2026-10-24");
  assert.deepEqual(a, b);
  assert.equal(a.length, FINAL_TIER - 1);
});

test("tier 1 has no events", () => {
  for (const k of days(365)) assert.deepEqual(challengeSchedule(k)[0], []);
});

test("every scheduled event fits before the surge and rewards are seeded items, over 365 days", () => {
  for (const k of days(365)) challengeSchedule(k).forEach((list, i) => {
    assert.ok(list.length <= [0, 1, 1, 1, 1][i]);
    for (const s of list) {
      assert.equal(s.tier, i + 1);
      assert.ok(s.at >= OPEN_SECONDS && s.at + EVENT_MAX[s.type] <= BUILD_END, `${k} ${s.type} ${s.at}`);
      assert.ok(["pick", "heal", "levelUp"].includes(s.reward));
      if (s.type === "vent") assert.equal(s.reward, "heal");
    }
  });
});

test("event durations are at most 12 s and tiers 4-5 get at most one event", () => {
  for (const t of Object.values(EVENT_MAX)) assert.ok(t <= 12);
  let some = 0;
  for (const k of days(365)) for (const list of challengeSchedule(k).slice(3)) {
    assert.ok(list.length <= 1);
    some += list.length;
  }
  assert.ok(some > 0);
});

test("across 365 days every type appears and tiers 2-3 always have one", () => {
  const seen = new Set();
  for (const k of days(365)) challengeSchedule(k).forEach((list, i) => {
    for (const s of list) seen.add(s.type);
    if (i === 1 || i === 2) assert.equal(list.length, 1);
  });
  assert.deepEqual([...seen].sort(), [...CHALLENGE_TYPES].sort());
});

test("every label is at most 3 words", () => {
  for (const type of CHALLENGE_TYPES) {
    const l = CHALLENGE_DEFS[type].label;
    assert.ok(l.split(/\s+/).length <= 3 && l === l.toUpperCase(), l);
    assert.equal(CHALLENGE_DEFS[type].detail, undefined);
  }
});

test("seeded params exist for the Task 6 types", () => {
  const h = first("hunt"), c = first("collector"), k = first("keepAway");
  assert.ok(h.edge >= 0 && h.edge <= 3);
  assert.equal(c.canisters.length, 4);
  assert.equal(k.waypoints.length, 3);
  for (const p of [...c.canisters, ...k.waypoints]) assert.ok(p.x >= 40 * ARENA.w / 360 && p.x <= 320 * ARENA.w / 360 && p.y >= 100 * ARENA.h / 640 && p.y <= 540 * ARENA.h / 640);
});

test("holdZone is won once after 6 s inside", () => {
  const w = quiet("holdZone");
  for (let i = 0; i < 8 / DT; i++) { w.player.x = 100; w.player.y = 100; update(w, DT, idle); }
  assert.equal(w.challenge.status, "won");
  assert.deepEqual(w.events.challenge, { type: "holdZone", status: "won", reward: "heal" });
});

test("holdZone outside the circle never progresses", () => {
  const w = quiet("holdZone");
  for (let i = 0; i < 10 / DT; i++) { w.player.x = 300; w.player.y = 400; update(w, DT, idle); }
  assert.equal(w.challenge.status, "active");
  assert.equal(w.challenge.progress, 0);
});

test("noDash: a dash after start fails it; 12 s without one wins", () => {
  const a = quiet("noDash");
  update(a, DT, { mx: 1, my: 0, dash: true });
  assert.equal(a.challenge.status, "failed");
  const b = quiet("noDash");
  run(b, 5);
  assert.equal(b.challenge.status, "active");
  run(b, 7.5);
  assert.equal(b.challenge.status, "won");
});

test("untouched resets when hurt", () => {
  const w = quiet("untouched");
  run(w, 3);
  w.lastHurtT = w.t;
  update(w, DT, idle);
  assert.ok(w.challenge.progress < 0.1);
  run(w, 7);
  assert.equal(w.challenge.status, "active");
  run(w, 1.5);
  assert.equal(w.challenge.status, "won");
});

test("frenzy and closeCall count only kills after start", () => {
  const f = quiet("frenzy");
  f.t = 10; f.challenge.startT = 10;
  for (let i = 0; i < 12; i++) f.killLog.push({ t: 5 + i * 0.1, id: i, near: 5 });
  tickChallenge(f, DT);
  assert.equal(f.challenge.status, "active");
  for (let i = 0; i < 12; i++) f.killLog.push({ t: 10 + i * 0.5, id: 20 + i, near: 5 });
  tickChallenge(f, DT);
  assert.equal(f.challenge.status, "won");

  const slow = quiet("frenzy");
  for (let i = 0; i < 12; i++) slow.killLog.push({ t: i * 1, id: i, near: 5 }); // 11 s span
  tickChallenge(slow, DT);
  assert.equal(slow.challenge.status, "active");

  const c = quiet("closeCall");
  c.t = 10; c.challenge.startT = 10;
  for (let i = 0; i < 5; i++) c.killLog.push({ t: 5, id: i, near: 5 });
  for (let i = 0; i < 6; i++) c.killLog.push({ t: 11, id: 10 + i, near: 5 });
  c.killLog.push({ t: 11, id: 99, near: 80 });
  tickChallenge(c, DT);
  assert.equal(c.challenge.status, "active");
  c.killLog.push({ t: 12, id: 100, near: 50 });
  tickChallenge(c, DT);
  assert.equal(c.challenge.status, "won");
});

test("a challenge active at tier end fails and is gone next tier", () => {
  const w = quiet("holdZone");
  w.player.x = 300; w.player.y = 400;
  w.tierT = TIER_SECONDS;
  update(w, DT, idle);
  assert.equal(w.cue.kind, "clear");
  assert.equal(w.challenge.status, "failed");
  update(w, CLEAR_SECONDS, idle);
  assert.equal(w.state, "tierClear");
  startTier(w, 2); skipCue(w);
  assert.equal(w.challenge, null);
});

test("endTierChallenge leaves a finished challenge alone", () => {
  const w = quiet("holdZone");
  w.challenge.status = "won";
  endTierChallenge(w);
  assert.equal(w.challenge.status, "won");
});

test("the world starts the tier's scheduled challenge at its seeded time, never earlier", () => {
  let key, spec;
  for (const k of days(365)) { const s = challengeSchedule(k)[1][0]; if (s.type === "noDash") { key = k; spec = s; break; } }
  const w = god(make(key));
  startTier(w, 2); skipCue(w);
  assert.equal(w.challenges[1][0].at, spec.at);
  assert.equal(w.events.challenge, null);
  while (w.tierT < spec.at - 0.05) { update(w, DT, idle); assert.equal(w.challenge, null); }
  run(w, 0.2);
  assert.equal(w.challenge.type, "noDash");
  assert.equal(w.challenge.status, "active");
  assert.equal(w.events.challenge.status, "start");
  assert.ok(w.tierT >= spec.at);
});

// Task 6: hunt, collector, keepAway
const live = (type, over = {}) => {
  const w = god(make());
  w.challenges = [];
  w.plan.spawnRate = () => 0; w.spawnAcc = 0; w.enemies = [];
  startChallenge(w, { ...first(type), at: 0, ...over });
  return w;
};

test("a holdZone that is never held fails at its 12 s limit", () => {
  const w = quiet("holdZone");
  w.player.x = 300; w.player.y = 400;
  run(w, 11.8);
  assert.equal(w.challenge.status, "active");
  run(w, 0.5);
  assert.equal(w.challenge.status, "failed");
});

test("hunt spawns one marked enemy counted in the cap; killing it wins", () => {
  const w = live("hunt");
  const m = w.enemies.find((e) => e.type === "marked");
  assert.equal(w.enemies.length, 1);
  assert.equal(w.challenge.markedId, m.id);
  w.plan.cap = 1; // full field: the next spawn must not exceed it
  w.plan.spawnRate = () => 100;
  update(w, DT, idle);
  assert.equal(w.enemies.length, 1);
  // a full field makes room by replacing the oldest grunt
  const x = god(make()); x.challenges = []; x.plan.spawnRate = () => 0; x.enemies = [];
  for (let i = 0; i < x.cap; i++) spawnEnemy(x, "swarmer", 1, 1);
  const n = x.enemies.length;
  startChallenge(x, { ...first("hunt"), at: 0 });
  assert.equal(x.enemies.length, n);
  assert.equal(x.enemies.filter((e) => e.type === "marked").length, 1);
  // kill it
  const y = live("hunt"), mk = y.enemies[0];
  y.player.x = mk.x; y.player.y = mk.y;
  mk.hp = 0.001;
  applyDamage(y, mk, 50, {});
  update(y, DT, idle);
  assert.equal(y.challenge.status, "won");
  assert.equal(y.enemies.length, 0);
});

test("hunt: the marked enemy flees from the player and stays inside the arena margin", () => {
  const w = live("hunt"), m = w.enemies[0];
  m.x = ARENA.w / 2; m.y = ARENA.h / 2; w.player.x = m.x - 10; w.player.y = m.y;
  run(w, 5);
  assert.ok(m.x > ARENA.w / 2);
  assert.ok(m.x <= ARENA.w - 12 && m.y >= 12 && m.y <= ARENA.h - 12);
});

test("hunt fails after 7 s and the marked enemy vanishes", () => {
  const w = live("hunt");
  w.enemies[0].hp = w.enemies[0].maxHp = 1e9; // it must survive the auto-fire
  run(w, 6.5);
  assert.equal(w.challenge.status, "active");
  run(w, 1);
  assert.equal(w.challenge.status, "failed");
  assert.equal(w.enemies.length, 0);
});

test("collector wins when the player touches all 4 canisters; fails after 10 s otherwise", () => {
  const w = live("collector");
  assert.equal(w.challenge.canisters.length, 4);
  for (const q of [...w.challenge.canisters]) { w.player.x = q.x; w.player.y = q.y; update(w, DT, idle); }
  assert.equal(w.challenge.status, "won");
  assert.deepEqual(w.challenge.canisters, []);
  const f = live("collector", { canisters: [{ x: 40, y: 100 }, { x: 40, y: 540 }, { x: 320, y: 100 }, { x: 320, y: 540 }] });
  f.player.x = 180; f.player.y = 320;
  run(f, 9.8);
  assert.equal(f.challenge.status, "active");
  run(f, 0.5);
  assert.equal(f.challenge.status, "failed");
});

test("keepAway: the drone swims to the subject and wins after 8 s (playtest: it was lost off-screen)", () => {
  const w = live("keepAway");
  assert.equal(w.vip.hp, 5);
  w.vip.x = w.player.x + 200; w.vip.y = w.player.y;
  run(w, 4);
  assert.ok(Math.hypot(w.vip.x - w.player.x, w.vip.y - w.player.y) <= 60, "the drone keeps close to the subject");
  assert.equal(w.challenge.status, "active");
  run(w, 4.2);
  assert.equal(w.challenge.status, "won");
  assert.equal(w.vip, null);
});

test("keepAway: a touch costs the drone one of five hits and knocks the enemy back; the fifth fails", () => {
  const w = live("keepAway");
  const touch = () => { const e = spawnEnemy(w, "swarmer", 1, 1); e.x = w.vip.x; e.y = w.vip.y; update(w, DT, idle); return e; };
  const e = touch();
  assert.equal(w.vip.hp, 4);
  assert.ok(Math.hypot(e.x - w.vip.x, e.y - w.vip.y) > e.radius + w.vip.r, "knocked clear");
  assert.equal(w.challenge.status, "active");
  run(w, 1.1); touch();
  assert.equal(w.vip.hp, 3);
  run(w, 1.1); touch(); run(w, 1.1); touch(); run(w, 1.1); touch();
  assert.equal(w.challenge.status, "failed");
  assert.equal(w.vip, null);
});

test("an enemy closer to the drone than the player chases the drone", () => {
  for (const type of ["swarmer", "lunger"]) {
    const w = live("keepAway");
    w.vip.x = 100; w.vip.y = 300; w.player.x = 340; w.player.y = 300;
    const e = spawnEnemy(w, type, 1, 1);
    e.x = 140; e.y = 300; // 40 from the drone, 200 from the player
    const x0 = e.x;
    for (let i = 0; i < 2; i++) update(w, DT, idle); // before they meet: the drone now swims toward the subject
    assert.ok(e.x < x0, type);
  }
});

test("no hunt, collector or keepAway entity survives into the next tier", () => {
  for (const type of ["hunt", "collector", "keepAway"]) {
    const w = live(type);
    startTier(w, 2); skipCue(w);
    assert.equal(w.challenge, null);
    assert.equal(w.vip, null);
    assert.ok(!w.enemies.some((e) => e.type === "marked"));
  }
  const w = live("hunt");
  w.tierT = TIER_SECONDS;
  update(w, DT, idle);
  assert.equal(w.challenge.status, "failed");
  assert.ok(!w.enemies.some((e) => e.type === "marked"));
  const k = live("keepAway");
  k.tierT = TIER_SECONDS;
  update(k, DT, idle);
  assert.equal(k.vip, null);
});

test("hunt: the marked enemy spawns at the same position whatever the kill history", () => {
  const key = "2026-10-24";
  const spec = challengeSchedule(key).flat().find((s) => s.type === "hunt") ?? { tier: 1, type: "hunt", at: 5, reward: "heal", edge: 2, along: 0.37 };
  assert.ok(spec.along >= 0 && spec.along < 1);
  const pos = (kills) => {
    const w = skipCue(createWorld(buildDay(key), new Map(), rngFor(key, "run")));
    for (let i = 0; i < kills; i++) w.spawnRng(); // a different kill-driven spawn history
    startChallenge(w, spec);
    const e = w.enemies.find((x) => x.id === w.challenge.markedId);
    return [e.x, e.y];
  };
  assert.deepEqual(pos(0), pos(7));
});

// Task 10: scheduling, rewards, elite, vent
const evSpec = (type, over = {}) => ({ tier: 2, type, at: 0, reward: "heal", ...over });
const calm = (key) => {
  const w = god(make(key));
  w.challenges = []; w.plan.spawnRate = () => 0; w.spawnAcc = 0; w.enemies = [];
  return w;
};

test("a late event waits for the active one plus 5 s", () => {
  const w = calm();
  w.challenges = [[], [evSpec("noDash", { at: 0.5 }), evSpec("vent", { at: 1 })]];
  startTier(w, 2); skipCue(w);
  while (w.tierT < 1) update(w, DT, idle);
  assert.equal(w.challenge.type, "noDash"); // the vent was due at 1 s
  update(w, DT, { mx: 0, my: 0, dash: true });
  assert.equal(w.challenge.status, "failed");
  const endT = w.challenge.endT;
  while (w.tierT < endT + 4.9) { update(w, DT, idle); assert.equal(w.challenge.type, "noDash"); }
  run(w, 0.3);
  assert.equal(w.challenge.type, "vent");
  assert.equal(w.challenge.status, "active");
});

test("an event that no longer fits after the wait is dropped", () => {
  const w = calm();
  w.challenges = [[], [evSpec("holdZone", { at: 3, zone: { x: 300, y: 600, r: 45 } }), evSpec("noDash", { at: 5 })]];
  startTier(w, 2); skipCue(w);
  w.player.x = 100; w.player.y = 100; // far from the zone: the holdZone runs its full 12 s and fails at 15, so the noDash due at 20 no longer fits
  while (w.tierT < 24.5 && (w.state === "fight" || w.state === "cue")) update(w, DT, idle);
  assert.equal(w.challenge.type, "holdZone");
  assert.equal(w.challenge.status, "failed");
});

test("winning a heal event heals 1 heart", () => {
  const w = quiet("holdZone");
  w.player.hp = 2;
  w.challenge.reward = "heal";
  for (let i = 0; i < 8 / DT; i++) { w.player.x = 100; w.player.y = 100; update(w, DT, idle); }
  assert.equal(w.challenge.status, "won");
  assert.equal(w.player.hp, 3);
});

test("winning a pick event banks its offers for the floor's end (V6), and the fight goes on", () => {
  const w = quiet("holdZone");
  w.challenge.reward = "pick";
  for (let i = 0; i < 8 / DT && !w.banked.length; i++) { w.player.x = 100; w.player.y = 100; update(w, DT, idle); }
  assert.equal(w.challenge.status, "won");
  assert.equal(w.state, "fight");
  assert.equal(w.pendingPick, null);
  assert.deepEqual(w.banked, [{ source: "event", offers: rewardOffers(w.day, w.picks, "ev" + w.challenge.tier + "holdZone", w.owned) }]);
  const before = w.t;
  update(w, DT, idle);
  assert.ok(w.t > before, "not frozen");
});

test("a pick event won on the tier's last frame does not start a pick", () => {
  const w = quiet("holdZone");
  w.challenge.reward = "pick"; w.challenge.progress = 6.99;
  w.player.x = 100; w.player.y = 100;
  w.tierT = TIER_SECONDS - DT / 2;
  w.player.hp = 2;
  update(w, DT, idle);
  assert.equal(w.cue.kind, "clear");
  assert.equal(w.pendingPick, null);
  assert.equal(w.player.hp, 3, "paid as a 30% heal");
  assert.equal(w.challenge.reward, "heal");
  assert.equal(w.eventPickDue, null);
});

test("levelUp raises one owned augment, deterministic per seed", () => {
  const level = (key) => {
    const w = quiet("holdZone");
    w.day.seedKey = key;
    const [x, y] = w.day.draft.filter((id) => id !== "rage-juice");
    w.owned = new Map([["rage-juice", 1], [x, 2], [y, 3]]);
    const before = new Map(w.owned);
    w.challenge.reward = "levelUp";
    for (let i = 0; i < 8 / DT; i++) { w.player.x = 100; w.player.y = 100; update(w, DT, idle); }
    return { up: [...w.owned].filter(([id, l]) => l !== before.get(id)).map(([id]) => id), maxed: y, log: w.pickLog.at(-1).source };
  };
  const seen = new Set();
  for (const k of days(30)) {
    const a = level(k), b = level(k);
    assert.deepEqual(a, b);
    assert.equal(a.up.length, 1);
    assert.notEqual(a.up[0], a.maxed); // L3 is never raised
    assert.equal(a.log, "event");
    seen.add(a.up[0]);
  }
  assert.equal(seen.size, 2);
});

test("levelUp with nothing below L3 heals instead", () => {
  const w = quiet("holdZone");
  w.owned = new Map([["rage-juice", 3]]);
  w.player.hp = 2;
  w.challenge.reward = "levelUp";
  for (let i = 0; i < 8 / DT; i++) { w.player.x = 100; w.player.y = 100; update(w, DT, idle); }
  assert.equal(w.player.hp, 3);
  assert.equal(w.challenge.reward, "heal"); // the HUD icon follows the fallback
  assert.equal(w.events.challenge.reward, "heal");
});

test("a pick event with nothing to offer falls back to heal and says so", () => {
  const w = quiet("holdZone");
  w.owned = new Map(AUGMENTS.map((x) => [x.id, 3]));
  w.player.hp = 2;
  w.challenge.reward = "pick";
  for (let i = 0; i < 8 / DT && w.challenge.status === "active"; i++) { w.player.x = 100; w.player.y = 100; update(w, DT, idle); }
  assert.equal(w.state, "fight");
  assert.equal(w.challenge.reward, "heal");
  assert.equal(w.player.hp, 3);
});

test("elite spawns with elite flag and 9x hp; killing it wins", () => {
  const w = calm();
  startChallenge(w, evSpec("elite", { kind: "swarmer", edge: 0, along: 0.5 }));
  const e = w.enemies.find((x) => x.elite);
  assert.equal(w.enemies.length, 1);
  assert.equal(w.challenge.eliteId, e.id);
  assert.ok(Math.abs(e.maxHp - 25 * w.plan.hpMult * 9) < 1e-9 && e.hp === e.maxHp);
  assert.ok(Math.abs(e.radius - 10 * 1.4) < 1e-9);
  assert.ok(Math.abs(e.dmg - 8 * w.plan.dmgMult * 1.5) < 1e-9);
  e.x = w.player.x + 30; e.y = w.player.y;
  e.hp = 0.001;
  applyDamage(w, e, 50, {});
  assert.equal(w.events.kills.at(-1).elite, true);
  update(w, DT, idle);
  assert.equal(w.challenge.status, "won");
  const f = calm();
  startChallenge(f, evSpec("elite", { kind: "runner", edge: 1, along: 0.5 }));
  f.enemies[0].hp = f.enemies[0].maxHp = 1e9;
  run(f, 11.9);
  assert.equal(f.challenge.status, "active");
  run(f, 0.3);
  assert.equal(f.challenge.status, "failed");
  assert.ok(!f.enemies.some((e) => e.elite)); // a failed elite leaves the field
});

test("vent slows and pushes but never damages", () => {
  const w = calm();
  startChallenge(w, evSpec("vent"));
  const v = w.challenge.vent;
  assert.equal(v.r, 55);
  assert.ok(Math.abs(v.x - w.player.x) <= VIEW.w / 2 + 0.5 && Math.abs(v.y - w.player.y) <= VIEW.h / 2 + 0.5);
  w.player.x = v.x; w.player.y = v.y; w.player.hp = w.player.maxHp;
  const hp = w.player.hp;
  const x0 = w.player.x, y0 = w.player.y;
  update(w, DT, idle);
  assert.ok(Math.abs(Math.hypot(w.player.x - x0, w.player.y - y0) - 40 * DT) < 1e-6);
  assert.ok(Math.abs((w.player.x - x0) - Math.cos(v.dir) * 40 * DT) < 1e-6);
  // swimming across the push at x0.6 speed
  v.dir = 0;
  const swim = (world, cx, cy) => { world.player.x = cx; world.player.y = cy; for (let i = 0; i < 10; i++) update(world, DT, { mx: 0, my: 1, dash: false }); return world.player.y - cy; };
  const out = calm();
  const free = swim(out, 200, 300), slow = swim(w, v.x, v.y);
  assert.ok(Math.abs(slow - free * 0.6) < 1e-6, `${slow} vs ${free}`);
  assert.equal(w.player.hp, hp);
  assert.equal(w.state, "fight");
});

test("vent wins after 8 s spent out of it and heals", () => {
  const w = calm();
  startChallenge(w, evSpec("vent"));
  w.player.hp = 2;
  const clear = () => { w.challenge.vent.x = w.player.x + 300; w.challenge.vent.y = w.player.y; };
  for (let i = 0; i < 7.8 / DT; i++) { clear(); update(w, DT, idle); }
  assert.equal(w.challenge.status, "active");
  for (let i = 0; i < 0.4 / DT; i++) { if (w.challenge.status === "active") clear(); update(w, DT, idle); }
  assert.equal(w.challenge.status, "won");
  assert.equal(w.player.hp, 3);
});

test("vent follows the diver and fails after 2.5 s inside it", () => {
  const w = calm();
  startChallenge(w, evSpec("vent"));
  const v = w.challenge.vent;
  v.x = w.player.x + 100; v.y = w.player.y;
  update(w, DT, idle);
  assert.ok(v.x < w.player.x + 100, "it drifts toward the diver");
  v.x = w.player.x; v.y = w.player.y;
  run(w, 2.3);
  assert.equal(w.challenge.status, "active");
  run(w, 0.4);
  assert.equal(w.challenge.status, "failed");
});

test("vent placement is deterministic for the run and tier", () => {
  const at = () => { const w = calm(); startChallenge(w, evSpec("vent")); return w.challenge.vent; };
  assert.deepEqual(at(), at());
});

test("every event goal is caps, 5 words or fewer, and the exact card text", () => {
  const goals = { holdZone: "STAND IN THE ZONE", noDash: "DON'T DASH", untouched: "DON'T GET HIT", hunt: "KILL THE MARKED ONE", frenzy: "KILL 12 FAST",
    collector: "GRAB ALL CANISTERS", closeCall: "KILL 7 UP CLOSE", keepAway: "GUARD THE DRONE", elite: "KILL THE ELITE", vent: "STAY OUT OF THE VENT", gas: "GET OUT OF THE GAS", bulkhead: "SURVIVE THE SMALL ROOM" };
  for (const type of CHALLENGE_TYPES) {
    const g = CHALLENGE_DEFS[type].goal;
    assert.equal(g, goals[type], type);
    assert.ok(g.split(" ").length <= 5 && g === g.toUpperCase(), type);
  }
});

test("endless tiers get one seeded challenge that can finish before the surge; endless boss tiers get none", async () => {
  const { endlessChallenges } = await import("../src/challenges.js");
  const { isBossTier } = await import("../src/waves.js");
  const key = buildDay("2026-10-24").seedKey;
  for (let tier = FINAL_TIER + 1; tier < FINAL_TIER + 12; tier++) {
    const specs = endlessChallenges(key, tier);
    assert.deepEqual(specs, endlessChallenges(key, tier), "deterministic");
    if (isBossTier(tier)) { assert.equal(specs.length, 0, `boss tier ${tier}`); continue; }
    assert.equal(specs.length, 1, `tier ${tier}`);
    const s = specs[0];
    assert.equal(s.tier, tier);
    assert.ok(CHALLENGE_TYPES.includes(s.type));
    assert.ok(s.at >= OPEN_SECONDS && s.at + EVENT_MAX[s.type] <= BUILD_END, `tier ${tier} window`);
  }
});

test("a challenge starts in endless once its time comes", async () => {
  const { startEndless } = await import("../src/world.js");
  const w = god(make());
  startTier(w, FINAL_TIER); w.state = "finalClear"; startEndless(w);
  const spec = w.challenges[w.tier - 1][0];
  assert.ok(spec, "endless tier has a scheduled challenge");
  w.plan.spawnRate = () => 0;
  let started = false;
  for (let i = 0; i < (spec.at + 2) / DT && w.endless; i++) { update(w, DT, idle); if (w.challenge) started = true; }
  assert.ok(started, "challenge started in endless");
});
