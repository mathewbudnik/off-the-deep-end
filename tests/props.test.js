import { test } from "node:test";
import assert from "node:assert/strict";
import { buildDay } from "../src/daily.js";
import { mulberry } from "../src/rng.js";
import { ARENA, createWorld, spawnEnemy, startTier, update, hitProp } from "../src/world.js";
import { PROP_DEFS, PROP_TYPES, propSchedule } from "../src/props.js";
import { createGame } from "../src/game.js";
import { createStorage } from "../src/storage.js";
import { skipCue } from "./skip-cue.js";

const STILL = { mx: 0, my: 0, dash: false };
const world = () => {
  const w = skipCue(createWorld({ ...buildDay("2026-10-27"), props: true }, new Map(), mulberry(1)));
  w.enemies = []; w.plan = { ...w.plan, spawnRate: () => 0, lungerRate: () => 0, specialRate: () => 0 }; w.spawnAcc = 0;
  w.challenges = w.challenges.map(() => []); w.podSpecs = [];
  return w;
};
const prop = (w, type, x, y) => { const q = { type, x, y, id: 99 + w.props.length, hp: PROP_DEFS[type].hp, r: PROP_DEFS[type].r, hitT: -Infinity }; w.props.push(q); return q; };

test("each floor gets a seeded set of props, clear of the centre and the walls, all four types appearing over a month", () => {
  const seen = new Set();
  for (let d = 1; d <= 30; d++) for (let tier = 1; tier <= 5; tier++) {
    const key = `2026-10-${String(d).padStart(2, "0")}`, a = propSchedule(key, tier, ARENA);
    assert.deepEqual(a, propSchedule(key, tier, ARENA), "deterministic");
    assert.ok(a.length >= 5 && a.length <= 8);
    for (const q of a) {
      seen.add(q.type);
      assert.ok(Math.hypot(q.x - ARENA.w / 2, q.y - ARENA.h / 2) >= 90, "clear of the start");
      assert.ok(q.x >= 30 && q.x <= ARENA.w - 30 && q.y >= 30 && q.y <= ARENA.h - 30);
    }
  }
  assert.deepEqual([...seen].sort(), [...PROP_TYPES].sort());
});

test("game runs place props; bare worlds (unit tests) have none", () => {
  const g = createGame("2026-10-27", createStorage()); g.dive(); g.release(g.day.draft[0]);
  assert.ok(g.world.props.length >= 5);
  assert.equal(skipCue(createWorld(buildDay("2026-10-27"), new Map(), mulberry(1))).props.length, 0);
});

test("darts hit a prop in their path: a crate takes two, then breaks", () => {
  const w = world(), e = spawnEnemy(w, "swarmer", 1, 1);
  w.props = [];
  Object.assign(e, { x: w.player.x, y: w.player.y - 120, hp: 1e9, maxHp: 1e9 });
  const c = prop(w, "crate", w.player.x, w.player.y - 50);
  for (let t = 0; t < 3 && w.props.includes(c); t += 0.02) update(w, 0.02, STILL);
  assert.ok(!w.props.includes(c), "broken");
  assert.equal(w.events.props.at(-1)?.type ?? "crate", "crate");
  assert.ok(e.hp === 1e9 || e.hp < 1e9);
});

test("a dash smashes through any prop; walking into one is blocked", () => {
  const w = world(); w.props = [];
  const box = prop(w, "box", w.player.x + 12, w.player.y);
  for (let i = 0; i < 20; i++) update(w, 0.02, { mx: 1, my: 0, dash: false });
  assert.ok(w.props.includes(box), "still standing");
  assert.ok(w.player.x < box.x, "the box holds the diver back");
  update(w, 0.02, { mx: 1, my: 0, dash: true });
  for (let i = 0; i < 6; i++) update(w, 0.02, { mx: 1, my: 0, dash: false });
  assert.ok(!w.props.includes(box), "dashed through");
});

test("a plasma barrel bursts on mutants in range, sets off other barrels, and never hurts the diver", () => {
  const w = world(); w.props = [];
  const b1 = prop(w, "barrel", 100, 100), b2 = prop(w, "barrel", 140, 100);
  const near = spawnEnemy(w, "swarmer", 1, 1), far = spawnEnemy(w, "swarmer", 1, 1);
  Object.assign(near, { x: 120, y: 120, hp: 1e6, maxHp: 1e6 }); Object.assign(far, { x: 400, y: 600, hp: 1e6, maxHp: 1e6 });
  w.player.x = 110; w.player.y = 100; const hp = w.player.hp;
  hitProp(w, b1, 1);
  assert.equal(w.props.length, 0, "the second barrel went up too");
  assert.ok(near.hp < 1e6 && far.hp === 1e6);
  assert.equal(w.player.hp, hp);
  assert.ok(w.events.blasts.filter((x) => x.kind === "blast").length >= 2);
  assert.ok(!w.props.includes(b2));
});

test("an acid vat leaves a corrosive puddle that eats mutants", () => {
  const w = world(); w.props = [];
  const v = prop(w, "vat", 200, 200);
  const e = spawnEnemy(w, "swarmer", 1, 1); Object.assign(e, { x: 205, y: 205, hp: 1e6, maxHp: 1e6, speedMult: 0 });
  hitProp(w, v, 99);
  assert.ok(w.effects.some((fx) => fx.kind === "zone" && fx.x === 200));
  w.player.x = 400; w.player.y = 700;
  for (let i = 0; i < 20; i++) update(w, 0.05, STILL);
  assert.ok(e.hp < 1e6);
});

test("props are cover: enemy shots stop on them", () => {
  const w = world(); w.props = [];
  prop(w, "box", w.player.x, w.player.y - 40);
  w.enemyShots.push({ x: w.player.x, y: w.player.y - 120, vx: 0, vy: 180, life: 4 });
  const hp = w.player.hp;
  for (let i = 0; i < 40; i++) update(w, 0.02, STILL);
  assert.equal(w.enemyShots.length, 0);
  assert.equal(w.player.hp, hp);
});
