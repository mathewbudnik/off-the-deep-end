// Bosses read the diver (Mathew 2026-11-19): standing still, swimming straight and circling are all hit by every boss; turning after
// each lock (the reading bot) is how to live. tools/boss_read.mjs prints the full table.
import { test } from "node:test";
import assert from "node:assert/strict";
import { probe } from "../tools/boss_read.mjs";
import { READ, holdFor, readPoint } from "../src/boss_moves.js";

const STRAINS = ["dread_maw", "hive_mother", "prism_core", "pyroclast", "rime_stalker", "sentinel", "vector"];

test("on the first layer, every boss hits a diver who stands still, swims straight or circles it", () => {
  for (const strain of STRAINS) for (const pol of ["still", "straight", "circle"]) {
    const perMin = probe(strain, 0, pol, 40);
    assert.ok(perMin >= 5, `${strain} vs ${pol}: ${perMin.toFixed(1)} hearts a minute`);
  }
});

test("a diver who turns after each lock loses far less than one who swims straight", () => {
  for (const strain of STRAINS) {
    const juke = probe(strain, 0, "juke", 40), straight = probe(strain, 0, "straight", 40);
    assert.ok(juke < straight / 2, `${strain}: juke ${juke.toFixed(1)} vs straight ${straight.toFixed(1)}`);
  }
});

test("readPoint leads a swimming diver by its swim and leaves a still one where it is", () => {
  const world = { player: { x: 100, y: 100, moving: true }, stats: { speed: 140 }, moveFacing: [1, 0] };
  assert.deepEqual(readPoint(world, 0.5, 0), { x: 100 + 140 * 0.5 * READ.lead[0], y: 100 });
  world.player.moving = false;
  assert.deepEqual(readPoint(world, 0.5, 0), { x: 100, y: 100 });
});

test("the held beat is off on the first layer and at most READ.delay after", () => {
  let draws = 0;
  const rng = () => { draws++; return 0.999; };
  assert.equal(holdFor(0, rng), 0);
  assert.equal(draws, 0, "layer 1 draws nothing, so its fights play as before");
  assert.ok(holdFor(2, rng) <= READ.delay[2] && holdFor(1, rng) > 0);
});
