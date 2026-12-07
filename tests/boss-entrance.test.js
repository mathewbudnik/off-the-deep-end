// Boss-to-ending design §3, beats 1 and 2: the quiet warning before the boss spawns, then its entrance.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildDay } from "../src/daily.js";
import { rngFor } from "../src/rng.js";
import { createWorld, startTier, update, ENTRANCE_SECONDS, SHOCK_RADIUS } from "../src/world.js";
import { FINAL_TIER, BOSS_AT } from "../src/waves.js";
import { bossWarning, entranceCam } from "../src/render/draw.js";
import { soundCues, DRUM_SECONDS } from "../src/audio.js";
import { RECIPES } from "../src/sound/recipes.js";
import { skipCue } from "./skip-cue.js";

const DT = 1 / 60, idle = { mx: 0, my: 0, dash: false };
const bossFloor = () => {
  const day = buildDay("2026-10-24");
  const w = createWorld(day, new Map(), rngFor(day.seedKey, "run"));
  w.bonusMaxHp = 1e9; startTier(w, FINAL_TIER); skipCue(w);
  return w;
};

test("the warning: no adds and no boss before BOSS_AT, then the boss arrives in an entrance cue that takes no fight time", () => {
  const w = bossFloor(), sounds = [], memo = {};
  for (let i = 0; i < 10 / DT && w.state === "fight"; i++) {
    update(w, DT, idle);
    sounds.push(...soundCues(memo, w, i * DT));
    if (!w.bossSpawned) { assert.equal(w.enemies.length, 0, "the warning window is quiet"); assert.ok(bossWarning(w) || w.tierT >= BOSS_AT); }
  }
  assert.equal(w.state, "cue");
  assert.equal(w.cue.kind, "entrance");
  assert.equal(bossWarning(w), null);
  assert.ok(w.enemies.some((e) => e.type === "boss"));
  assert.deepEqual(sounds.filter((s) => s === "warning" || s === "entrance"), ["warning", "entrance"], "each sounds once");
  const t = w.tierT;
  for (let i = 0; i < Math.floor(ENTRANCE_SECONDS / DT) - 2; i++) update(w, DT, idle);
  assert.equal(w.state, "cue", "still entering");
  assert.equal(w.tierT, t, "the fight is paused");
  for (let i = 0; i < 4; i++) update(w, DT, idle);
  assert.equal(w.state, "fight");
});

test("the entrance shockwave pushes grunts near the boss out to SHOCK_RADIUS", () => {
  const w = bossFloor();
  w.tierT = BOSS_AT - DT / 2;
  // The boss lands where spawnPoint puts it; plant a grunt on every side of the player, one of them is near the boss.
  const ring = [];
  for (let a = 0; a < 16; a++) for (const r of [200, 260, 320]) ring.push({ id: 900 + ring.length, type: "swarmer", x: w.player.x + Math.cos(a) * r, y: w.player.y + Math.sin(a) * r, hp: 1e9, maxHp: 1e9, radius: 10, xp: 0, status: {}, dmg: 0 });
  w.enemies.push(...ring);
  const before = new Map(ring.map((e) => [e, { x: e.x, y: e.y }]));
  update(w, DT, idle);
  const boss = w.enemies.find((e) => e.type === "boss");
  assert.ok(boss && w.cue?.kind === "entrance");
  assert.ok(ring.some((e) => Math.hypot(before.get(e).x - boss.x, before.get(e).y - boss.y) < SHOCK_RADIUS - 20), "some grunt started close to the boss");
  for (const e of ring) {
    const d = Math.hypot(e.x - boss.x, e.y - boss.y) + 8; // the rest of the spawn frame still moves and separates the grunts a little
    const inArena = e.x < 5 || e.y < 5 || e.x > 445 || e.y > 795; // pushed into a wall, which stops it
    assert.ok(d >= SHOCK_RADIUS - 1e-6 || inArena, `grunt ${e.id} at ${d.toFixed(1)}`);
  }
});

test("the entrance pans the camera to the boss and back, leaving the follow camera alone", () => {
  const cam = { x: 100, y: 100 }, boss = { type: "boss", x: 300, y: 500, boss: { strainId: "sentinel" } };
  const at = (k) => entranceCam(cam, { state: "cue", cue: { kind: "entrance", total: 1.5, left: 1.5 * (1 - k) }, enemies: [boss] });
  assert.deepEqual(at(0), cam);
  assert.deepEqual(at(0.5), { x: 300, y: 500 }, "held on the boss");
  assert.ok(Math.abs(at(0.999).x - 100) < 1, "back on the diver as the fight resumes");
  assert.equal(entranceCam(cam, { state: "fight", cue: null, enemies: [boss] }), cam);
  assert.deepEqual(cam, { x: 100, y: 100 });
  const view = { cw: 200, ch: 400, scale: 1 }, corner = { ...boss, x: 0, y: 0 }; // a boss in the arena's corner: the view stops at the walls
  assert.deepEqual(entranceCam(cam, { state: "cue", cue: { kind: "entrance", total: 1.5, left: 0.75 }, enemies: [corner] }, view), { x: 100, y: 200 });
});

test("a boss up has its drum, every DRUM_SECONDS of the fight and never during a cue", () => {
  for (const k of ["warning", "entrance", "drum"]) assert.equal(typeof RECIPES[`cue.${k}`], "function", k);
  const memo = {}, boss = { type: "boss", hp: 100 };
  const fight = { state: "fight", cue: null, bossSpawned: true, enemies: [boss], player: { hp: 3, level: 1 } };
  assert.deepEqual(soundCues(memo, fight, 0), ["drum"]);
  assert.deepEqual(soundCues(memo, fight, DRUM_SECONDS / 2), []);
  assert.deepEqual(soundCues(memo, { ...fight, state: "cue", cue: { kind: "event" } }, DRUM_SECONDS * 2), []);
  assert.deepEqual(soundCues(memo, fight, DRUM_SECONDS * 2), ["drum"]);
});
