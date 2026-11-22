import { test } from "node:test";
import assert from "node:assert/strict";
import { TIERS, AUGMENTS, baseStats, buildStats, getAugment } from "../src/augments.js";

const ctx0 = { kills: 0, tiersSurvived: 0, hpFrac: 0.8 };
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} !~ ${b}`);

test("library size and spread", () => {
  assert.deepEqual(TIERS, ["common", "rare", "prismatic", "mythic"]);
  const n = (f) => AUGMENTS.filter(f).length;
  assert.equal(AUGMENTS.length, 65); // + 10 defence, stand-still and ally items and Colossus Gland (ported 2026-11-19); + Bubble Bladder (dash split, 2026-11-12); + Healer Drone (2026-11-11); + Battle Scars (item pass I2c, 2026-11-11); 31 items + 8 scaling (design 2026-11-01 §4.4) + 5 status items (V2) + Barnacle Boots (V2b) + Rewind Rift and Bloodrush (2026-11-07) + 4 movement items (2026-11-08)
  assert.ok(n((a) => a.tier === "common") >= 11);
  assert.ok(n((a) => a.tier === "rare") >= 12);
  assert.ok(n((a) => a.tier === "prismatic") >= 8);
  assert.ok(n((a) => a.tier === "mythic") >= 4);
  assert.ok(n((a) => a.kind === "scaling") >= 4);
  assert.equal(new Set(AUGMENTS.map((a) => a.id)).size, AUGMENTS.length);
});

test("lines are short and never mention another augment", () => {
  for (const a of AUGMENTS) {
    assert.ok(a.line.trim().split(/\s+/).length <= 8, a.id);
    for (const b of AUGMENTS) {
      if (a !== b) assert.ok(!a.line.toLowerCase().includes(b.name.toLowerCase()), `${a.id} mentions ${b.id}`);
    }
  }
});

test("buildStats", () => {
  assert.deepEqual(buildStats(new Map(), 1, ctx0), baseStats());
  const skull = getAugment("wrecking-skull"); // retired, still readable: +50% x the level factor
  near(buildStats(new Map([[skull.id, 1]]), 1, ctx0).damage, 15);
  // Rage Juice (uptime pass 2026-11-21): +50/90/150% damage, +40/70/110% fire rate, +20/30/40% speed for 5 s after a heart is lost, nothing otherwise
  const rage = (lvl, hurtAgo) => buildStats(new Map([["rage-juice", lvl]]), 1, { ...ctx0, hurtAgo });
  assert.deepEqual(rage(1, Infinity), baseStats());
  near(rage(1, 1).damage, 15); near(rage(2, 1).fireRate, 5.1); near(rage(3, 4.9).speed, 196);
  near(rage(3, 5).damage, 10);
  // Glass Cannon Heart (uptime pass 2026-11-21): +50% damage, +15% fire rate at full hearts only
  const glass = (hpFrac) => buildStats(new Map([["glass-cannon-heart", 1]]), 1, { ...ctx0, hpFrac });
  near(glass(1).damage, 15); near(glass(1).fireRate, 3.45); near(glass(0.8).damage, 10);
  // Battle Scars (I2c): +3% crit and +0.1 crit damage per heart lost, up to 10 hearts, times the level factor
  const scars = (lvl, heartsLost) => buildStats(new Map([["battle-scars", lvl]]), 1, { ...ctx0, heartsLost });
  near(scars(1, 4).crit, 0.05 + 0.12); near(scars(1, 4).critMult, 2.4); near(scars(1, 40).crit, 0.05 + 0.3); near(scars(3, 10).crit, 0.05 + 0.66);
  const kill = AUGMENTS.find((a) => a.kind === "scaling" && a.per === "kill" && a.mods.damagePct === 0.006); // Bloodlust Meter, 0.6% since 2026-11-20
  near(buildStats(new Map([[kill.id, 1]]), 1, { ...ctx0, kills: 50 }).damage, 13);
  near(buildStats(new Map([[kill.id, 1]]), 1, { ...ctx0, kills: 500 }).damage, 16); // capped at 100 kills
});

test("conditional, dash floor, getAugment", () => {
  const low = AUGMENTS.find((a) => a.kind === "conditional" && a.when === "heartsAtMost");
  const own = new Map([[low.id, 1]]);
  assert.ok(buildStats(own, 1, { ...ctx0, hearts: 1 }).damage > 10);
  near(buildStats(own, 1, { ...ctx0, hearts: 4 }).damage, 10);
  const all = new Map(AUGMENTS.map((a) => [a.id, 3]));
  assert.ok(buildStats(all, 1, { kills: 999, tiersSurvived: 9, hpFrac: 1 }).dashCd >= 0.3);
  assert.equal(getAugment(low.id), low);
});

test("pilot-light stands alone: grants its own ignite, line implies no dependency", () => {
  const p = getAugment("pilot-light");
  assert.equal(p.hooks[0].effect, "burn");
  assert.ok(p.hooks[0].dps > 0 && p.hooks[0].dur > 0);
  assert.ok(!/burning|twice|more|stronger/i.test(p.line), p.line);
});

test("every augment has a unique icon", () => {
  const icons = AUGMENTS.map((a) => a.icon);
  assert.equal(new Set(icons).size, icons.length);
});

test("multi-effect augments state all their effects in the line", () => {
  assert.match(getAugment("midas-apocalypse").line, /gild/i);
  assert.match(getAugment("midas-apocalypse").line, /damage/i);
  assert.match(getAugment("last-gasp-glory").line, /damage/i);
  assert.match(getAugment("last-gasp-glory").line, /crit/i);
});
