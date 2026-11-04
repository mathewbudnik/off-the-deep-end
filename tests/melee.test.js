import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, spawnEnemy, update, SLASH_REACH, MELEE_WINDUP } from "../src/world.js";
import { buildDay } from "../src/daily.js";
import { rngFor } from "../src/rng.js";
import { skipCue } from "./skip-cue.js";

const make = () => {
  const day = buildDay("2026-10-24");
  const w = skipCue(createWorld(day, new Map(), rngFor(day.seedKey, "run")));
  w.enemies.length = 0;
  return w;
};
const still = { mx: 0, my: 0, dash: false };

test("a runner's slash lands SLASH_REACH past touch, where its claws flash", () => {
  const w = make(), e = spawnEnemy(w, "runner", 1, 1), p = w.player;
  Object.assign(e, { x: p.x + e.radius + 9 + SLASH_REACH - 1, y: p.y, mode: "chase" });
  const hp = p.hp;
  update(w, 1 / 60, still);
  assert.equal(e.mode, "attack");
  assert.ok(p.hp < hp, "the slash hurts inside its reach");
});

test("a swarmer in reach winds up its bite for MELEE_WINDUP before it strikes", () => {
  const w = make(), e = spawnEnemy(w, "swarmer", 1, 1), p = w.player;
  Object.assign(e, { x: p.x + e.radius + 9 + 8, y: p.y, mode: "chase", biteCd: 0 });
  update(w, 1 / 60, still);
  assert.equal(e.mode, "windup");
  assert.equal(e.modeT, MELEE_WINDUP);
});
