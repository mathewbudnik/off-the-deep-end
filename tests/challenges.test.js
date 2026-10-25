import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, startTier, update } from "../src/world.js";
import { buildDay } from "../src/daily.js";
import { rngFor } from "../src/rng.js";
import { TIER_SECONDS, FINAL_TIER } from "../src/waves.js";
import { CHALLENGE_DEFS, CHALLENGE_TYPES, challengeSchedule, startChallenge, tickChallenge, endTierChallenge } from "../src/challenges.js";

const DT = 1 / 60;
const idle = { mx: 0, my: 0, dash: false };
const make = (key = "2026-10-24") => {
  const day = buildDay(key);
  return createWorld(day, new Map([["rage-juice", 1]]), rngFor(day.seedKey, "run"));
};
const god = (w) => { w.bonusMaxHp = 1e9; update(w, DT, idle); w.player.hp = w.player.maxHp; return w; };
const run = (w, seconds, input = idle) => { for (let i = 0; i < seconds / DT && w.state === "fight"; i++) update(w, DT, input); };
const days = (n) => Array.from({ length: n }, (_, i) => buildDay(new Date(2026, 0, 1 + i).toISOString().slice(0, 10)).seedKey);
// A quiet world: no enemies can spawn, so only hand-set signals matter.
const quiet = (type) => {
  const w = god(make());
  w.challenges = [];
  w.plan.spawnRate = () => 0; w.spawnAcc = 0; w.enemies = [];
  const spec = { tier: 1, type, at: 0, reward: 30, zone: { x: 100, y: 100, r: 45 } };
  startChallenge(w, spec);
  return w;
};
const first = (type) => { for (const k of days(365)) { const s = challengeSchedule(k).find((x) => x && x.type === type); if (s) return s; } };

test("schedule is identical for the same seedKey and has 7 entries", () => {
  const a = challengeSchedule("2026-10-24"), b = challengeSchedule("2026-10-24");
  assert.deepEqual(a, b);
  assert.equal(a.length, FINAL_TIER - 1);
});

test("every scheduled challenge fits its window, over 365 days", () => {
  for (const k of days(365)) for (const s of challengeSchedule(k)) {
    if (!s) continue;
    assert.ok(s.at >= 3 && s.at + CHALLENGE_DEFS[s.type].minWindow <= TIER_SECONDS, `${k} ${s.type} ${s.at}`);
    if (s.type === "noDash") assert.ok(s.at <= 12);
  }
});

test("across 365 days every type appears and some tiers have none", () => {
  const seen = new Set(); let none = 0;
  for (const k of days(365)) for (const s of challengeSchedule(k)) { if (s) seen.add(s.type); else none++; }
  assert.deepEqual([...seen].sort(), [...CHALLENGE_TYPES].sort());
  assert.ok(none > 0);
});

test("seeded params exist for the Task 6 types", () => {
  const h = first("hunt"), c = first("collector"), k = first("keepAway");
  assert.ok(h.edge >= 0 && h.edge <= 3);
  assert.equal(c.canisters.length, 4);
  assert.equal(k.waypoints.length, 3);
  for (const p of [...c.canisters, ...k.waypoints]) assert.ok(p.x >= 40 && p.x <= 320 && p.y >= 100 && p.y <= 540);
});

test("reward scales with tier", () => {
  const byTier = {};
  for (const k of days(365)) for (const s of challengeSchedule(k)) if (s && s.type === "holdZone") byTier[s.tier] = s.reward;
  assert.ok(byTier[6] > byTier[1]);
});

test("holdZone pays once after 6 s inside and adds to challengeGold", () => {
  const w = quiet("holdZone"), before = w.wallet.coins;
  for (let i = 0; i < 8 / DT; i++) { w.player.x = 100; w.player.y = 100; update(w, DT, idle); }
  assert.equal(w.challenge.status, "won");
  assert.equal(w.wallet.coins - before, 30);
  assert.equal(w.challengeGold, 30);
  assert.deepEqual(w.events.challenge, { type: "holdZone", status: "won", reward: 30 });
});

test("holdZone outside the circle never progresses", () => {
  const w = quiet("holdZone");
  for (let i = 0; i < 10 / DT; i++) { w.player.x = 300; w.player.y = 400; update(w, DT, idle); }
  assert.equal(w.challenge.status, "active");
  assert.equal(w.challenge.progress, 0);
});

test("noDash: a dash after start fails it; no dash pays at tier end", () => {
  const a = quiet("noDash");
  update(a, DT, { mx: 1, my: 0, dash: true });
  assert.equal(a.challenge.status, "failed");
  const b = quiet("noDash"), before = b.wallet.coins;
  run(b, 5);
  assert.equal(b.challenge.status, "active");
  b.tierT = TIER_SECONDS;
  update(b, DT, idle);
  assert.equal(b.challenge.status, "won");
  assert.equal(b.wallet.coins - before, 30);
});

test("untouched resets when hurt", () => {
  const w = quiet("untouched");
  run(w, 5);
  w.lastHurtT = w.t;
  update(w, DT, idle);
  assert.ok(w.challenge.progress < 0.1);
  run(w, 7);
  assert.equal(w.challenge.status, "active");
  run(w, 2);
  assert.equal(w.challenge.status, "won");
});

test("frenzy and closeCall count only kills after start", () => {
  const f = quiet("frenzy");
  f.t = 10; f.challenge.startT = 10;
  for (let i = 0; i < 10; i++) f.killLog.push({ t: 5 + i * 0.1, id: i, near: 5 });
  tickChallenge(f, DT);
  assert.equal(f.challenge.status, "active");
  for (let i = 0; i < 10; i++) f.killLog.push({ t: 10 + i * 0.5, id: 20 + i, near: 5 });
  tickChallenge(f, DT);
  assert.equal(f.challenge.status, "won");

  const slow = quiet("frenzy");
  for (let i = 0; i < 10; i++) slow.killLog.push({ t: i * 1, id: i, near: 5 }); // 9 s span
  tickChallenge(slow, DT);
  assert.equal(slow.challenge.status, "active");

  const c = quiet("closeCall");
  c.t = 10; c.challenge.startT = 10;
  for (let i = 0; i < 5; i++) c.killLog.push({ t: 5, id: i, near: 5 });
  for (let i = 0; i < 4; i++) c.killLog.push({ t: 11, id: 10 + i, near: 5 });
  c.killLog.push({ t: 11, id: 99, near: 80 });
  tickChallenge(c, DT);
  assert.equal(c.challenge.status, "active");
  c.killLog.push({ t: 12, id: 100, near: 50 });
  tickChallenge(c, DT);
  assert.equal(c.challenge.status, "won");
});

test("a challenge active at tier end fails, pays nothing and is gone next tier", () => {
  const w = quiet("holdZone"), before = w.wallet.coins;
  w.player.x = 300; w.player.y = 400;
  w.tierT = TIER_SECONDS;
  update(w, DT, idle);
  assert.equal(w.state, "tierClear");
  assert.equal(w.challenge.status, "failed");
  assert.equal(w.wallet.coins, before);
  assert.equal(w.challengeGold, 0);
  startTier(w, 2);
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
  for (const k of days(365)) { const s = challengeSchedule(k)[0]; if (s && s.type === "noDash") { key = k; spec = s; break; } }
  const w = god(make(key));
  assert.equal(w.challenges[0].at, spec.at);
  assert.equal(w.events.challenge, null);
  while (w.tierT < spec.at - 0.05) { update(w, DT, idle); assert.equal(w.challenge, null); }
  run(w, 0.2);
  assert.equal(w.challenge.type, "noDash");
  assert.equal(w.challenge.status, "active");
  assert.equal(w.events.challenge.status, "start");
  assert.ok(w.tierT >= spec.at);
});
