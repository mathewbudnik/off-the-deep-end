// Fight plan stage 3 (2026-12-04): floor 5's event is always the dose station (the hold-zone event, dressed as one of DOSE's machines,
// paying an item pick), and the lab's gas leak joins the event pool: it rises where the diver stands and hurts the diver and mutants alike.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildDay } from "../src/daily.js";
import { mulberry } from "../src/rng.js";
import { createWorld, spawnEnemy, startTier, update } from "../src/world.js";
import { CHALLENGE_DEFS, CHALLENGE_TYPES, EVENT_MAX, STATION, challengeSchedule, eventText, startChallenge } from "../src/challenges.js";
import { BUILD_END, OPEN_SECONDS } from "../src/waves.js";
import { challengeHudText } from "../src/render/draw.js";
import { skipCue } from "./skip-cue.js";

const STILL = { mx: 0, my: 0, dash: false }, G = CHALLENGE_DEFS.gas;
const days = (n) => Array.from({ length: n }, (_, i) => buildDay(new Date(2026, 0, 1 + i).toISOString().slice(0, 10)).seedKey);
const quiet = () => {
  const w = createWorld(buildDay("2026-10-27"), new Map(), mulberry(1));
  startTier(w, 3); skipCue(w);
  w.enemies = []; w.props = []; w.plan = { ...w.plan, spawnRate: () => 0, lungerRate: () => 0, specialRate: () => 0 }; w.spawnAcc = 0;
  w.challenges = w.challenges.map(() => []); w.podSpecs = [];
  w.player.x = 225; w.player.y = 400; w.player.hp = w.player.maxHp = 5; w.iframes = 0;
  return w;
};
const gas = (w) => startChallenge(w, { tier: 3, type: "gas", at: 0, reward: "heal" });
const run = (w, s, input = STILL) => { for (let t = 0; t < s - 1e-9; t += 0.05) { update(w, 0.05, input); w.shots = []; } };

test("floor 5's event is the dose station every day: the hold zone, paying a pick, inside the event window", () => {
  for (const k of days(120)) {
    const [s, ...rest] = challengeSchedule(k)[4];
    assert.equal(rest.length, 0, k);
    assert.equal(s.type, "holdZone", k);
    assert.equal(s.station, true, k);
    assert.equal(s.reward, "pick", k);
    assert.ok(s.zone && s.at >= OPEN_SECONDS && s.at + EVENT_MAX.holdZone <= BUILD_END, k);
  }
  for (const k of days(60)) for (const tier of [1, 2, 3]) for (const s of challengeSchedule(k)[tier]) assert.equal(s.station, undefined, "only floor 5");
});

test("the station wears its own name on the card and the tracker; a plain hold zone keeps its own", () => {
  assert.deepEqual(STATION, { label: "DOSE STATION", goal: "STAND AT THE STATION" });
  assert.equal(eventText({ type: "holdZone", station: true }).label, "DOSE STATION");
  assert.equal(eventText({ type: "holdZone" }).label, CHALLENGE_DEFS.holdZone.label);
  const w = quiet();
  startChallenge(w, { tier: 5, type: "holdZone", station: true, at: 0, reward: "pick", zone: { x: 100, y: 100, r: 45 } });
  assert.equal(challengeHudText(w).title, "DOSE STATION");
  assert.equal(challengeHudText(w).goal, "STAND AT THE STATION");
});

test("gas is in the event pool, pays a heal and fits the window", () => {
  assert.ok(CHALLENGE_TYPES.includes("gas"));
  assert.equal(CHALLENGE_DEFS.gas.goal, "GET OUT OF THE GAS");
  assert.ok(EVENT_MAX.gas <= 12);
  let seen = 0;
  for (const k of days(365)) for (const s of challengeSchedule(k).flat()) if (s.type === "gas") { seen++; assert.equal(s.reward, "heal"); }
  assert.ok(seen > 0);
});

test("the gas rises where the diver stands, grows to its full size, and gives time to leave", () => {
  const w = quiet();
  gas(w);
  assert.deepEqual([w.challenge.gas.x, w.challenge.gas.y], [225, 400]);
  run(w, G.safe - 0.1);
  assert.equal(w.player.hp, 5, "no harm before the gas turns");
  assert.ok(w.challenge.gas.r > 0 && w.challenge.gas.r < G.r);
  w.player.x = 225 + G.r + 100; // the diver leaves, so the event runs on
  run(w, G.grow);
  assert.equal(w.challenge.gas.r, G.r);
});

test("a diver who stays in the gas loses a heart and the reward; one who leaves is paid", () => {
  const stay = quiet(); gas(stay);
  run(stay, G.safe + G.tick + 0.2);
  assert.equal(stay.player.hp, 4);
  assert.equal(stay.challenge.status, "failed");
  const leave = quiet(); gas(leave); leave.player.hp = 4;
  run(leave, 1.6, { mx: 1, my: 0, dash: false }); // swim out
  run(leave, EVENT_MAX.gas);
  assert.equal(leave.challenge.status, "won");
  assert.equal(leave.player.hp, 5, "the heal");
});

test("mutants in the gas are hurt too; mutants outside it are not", () => {
  const w = quiet(); gas(w);
  const inside = spawnEnemy(w, "swarmer", 1, 1), outside = spawnEnemy(w, "swarmer", 1, 1);
  for (const [e, x] of [[inside, 225 + 40], [outside, 225 + G.r + 80]]) { e.x = x; e.y = 400; e.hp = e.maxHp = 1e6; e.stunT = 99; }
  w.player.x = 225 + G.r + 200; // the diver has left
  run(w, G.safe + 2);
  assert.ok(inside.hp < 1e6);
  assert.equal(outside.hp, 1e6);
});
