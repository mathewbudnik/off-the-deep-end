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
  const owned = new Map([["hoarders-hunger", 1]]);
  const a = buildStats(owned, 1, { kills: 0 });
  const b = buildStats(owned, 1, { kills: 100 }, 300);
  assert.deepEqual(a, buildStats(owned, 1, { kills: 0, coins: 300 }));
  assert.equal(b.damage > a.damage, true, "kills drive Hoarder's Hunger now");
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
  const cow = REACTIONS.find((r) => r.id === "cash-cow").effect, age = REACTIONS.find((r) => r.id === "golden-age").effect;
  assert.deepEqual([cow.effect, cow.radius, cow.dmgMult, cow.colour], ["nova", 90, 4, "#ffd700"]);
  assert.deepEqual([age.effect, age.radius, age.dmgMult, age.colour], ["nova", 130, 6, "#ffc233"]);
});

test("the 3 retuned augments keep id, name, tier and icon and take their new effects", () => {
  const lg = getAugment("loot-goblin"), hh = getAugment("hoarders-hunger"), ma = getAugment("midas-apocalypse");
  assert.deepEqual([lg.name, lg.tier, lg.icon], ["Loot Goblin", "common", "🪙"]);
  assert.deepEqual([hh.name, hh.tier, hh.icon], ["Hoarder's Hunger", "rare", "💰"]);
  assert.deepEqual([ma.name, ma.tier, ma.icon], ["Midas Apocalypse", "mythic", "👑"]);
  assert.equal(lg.line, "Every 12 kills: +1 heart");
  assert.deepEqual(lg.hooks[0], { hook: "onKill", effect: "heal", every: 12 });
  assert.equal(hh.line, "Damage grows with every kill");
  assert.deepEqual([hh.per, hh.mods.damagePct, hh.cap], ["kill", 0.002, 300]);
  assert.equal(ma.line, "Every kill bursts, +15% damage");
  assert.deepEqual(ma.hooks[0], { hook: "onKill", effect: "explode", radius: 70, dmgMult: 1.5 });
  assert.equal(ma.stats.damagePct, 0.15);
});
