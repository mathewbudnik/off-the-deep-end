import { test } from "node:test";
import assert from "node:assert/strict";
import { AUGMENTS, buildStats, getAugment } from "../src/augments.js";
import { REACTIONS } from "../src/reactions.js";
import { createWorld, startTier, update } from "../src/world.js";
import { buildDay } from "../src/daily.js";
import { rngFor } from "../src/rng.js";
import { skipCue } from "./skip-cue.js";

test("no augment mentions coins or gold in its line", () => {
  for (const a of AUGMENTS) assert.doesNotMatch(a.line, /coin|gold|cash|money/i, a.id);
});

test("augments carry no price field", () => {
  for (const a of AUGMENTS) assert.equal("price" in a, false, a.id);
});

test("buildStats has no coin unit", () => {
  const owned = new Map([["bloodlust-meter", 1]]);
  const a = buildStats(owned, 1, { kills: 0 });
  const b = buildStats(owned, 1, { kills: 100 }, 300);
  assert.deepEqual(a, buildStats(owned, 1, { kills: 0, coins: 300 }));
  assert.equal(b.damage > a.damage, true, "kills drive Bloodlust Meter");
  assert.equal(buildStats(owned, 1, { kills: 100 }).damage, buildStats(owned, 1, { kills: 100 }, 5000).damage, "no coin argument");
});

test("killing an enemy never creates world.wallet", () => {
  const day = buildDay("2026-10-24");
  const w = skipCue(createWorld(day, new Map([["rage-juice", 1]]), rngFor(day.seedKey, "run")));
  w.bonusMaxHp = 1e9;
  for (let i = 0; i < 20 * 60; i++) update(w, 1 / 60, { mx: 0, my: 0, dash: false });
  assert.ok(w.kills > 0);
  assert.equal("wallet" in w, false);
  assert.equal("challengeGold" in w, false);
  assert.ok(w.enemies.every((e) => !("coins" in e)));
});

test("goldBlast no longer exists in REACTIONS", () => {
  assert.equal(REACTIONS.some((r) => r.effect.effect === "goldBlast"), false);
  assert.equal(REACTIONS.some((r) => "coins" in r.effect), false);
  assert.equal(REACTIONS.some((r) => r.id === "cash-cow"), false, "Cash Cow retired with Loot Goblin and Hoarder's Hunger (2026-11-01 cut)");
  const age = REACTIONS.find((r) => r.id === "golden-age").effect;
  assert.deepEqual([age.effect, age.radius, age.dmgMult, age.colour], ["nova", 130, 6, "#ffc233"]);
});

test("Midas Apocalypse keeps its id, name, tier and icon (Loot Goblin and Hoarder's Hunger were cut 2026-11-01)", () => {
  const ma = getAugment("midas-apocalypse");
  assert.deepEqual([ma.name, ma.tier, ma.icon], ["Midas Apocalypse", "mythic", "👑"]);
  assert.equal(getAugment("loot-goblin"), undefined);
  assert.equal(getAugment("hoarders-hunger"), undefined);
  assert.equal(ma.line, "Kills gild nearby foes, +50% damage"); // item pass I1: the gild, not a burst
  assert.deepEqual(ma.hooks[0], { hook: "onKill", effect: "gild", n: 6, radius: 140, dur: 2.2, mult: 3, shards: 8, shardMult: 2.5 });
  assert.equal(ma.stats.damagePct, 0.5);
});
