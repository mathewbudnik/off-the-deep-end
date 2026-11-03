import { test } from "node:test";
import assert from "node:assert/strict";
import { tickEndlessBosses, cancelEndlessBosses } from "../src/endless_boss_attacks.js";
import { createBoss } from "../src/bosses.js";

const dummyWorld = (strainId) => {
  const boss = createBoss(strainId, 1);
  return {
    day: { seedKey: "test-seed" },
    player: { x: 200, y: 300, hp: 6, maxHp: 6 },
    enemies: [{ type: "boss", boss, x: 200, y: 350, radius: 34 }],
    enemyShots: []
  };
};

test("dread_maw transitions through idle -> tell -> snap and hurts player in range", () => {
  const w = dummyWorld("dread_maw");
  const e = w.enemies[0];
  let hurtCount = 0;
  const hurt = () => { hurtCount++; };

  // Idle countdown
  tickEndlessBosses(w, 1.6, { hurt });
  assert.equal(e.dread_maw.phase, "tell");

  // Tell pull
  tickEndlessBosses(w, 0.9, { hurt });
  assert.equal(e.dread_maw.phase, "snap");

  // Snap impact
  tickEndlessBosses(w, 0.1, { hurt });
  assert.equal(hurtCount, 1);
});

test("dread_maw alternates to prowl_rush attack on step 1", () => {
  const w = dummyWorld("dread_maw");
  const e = w.enemies[0];
  e.dread_maw = { phase: "idle", t: 0.1, step: 1, aimX: 0, aimY: 1, hit: false };
  tickEndlessBosses(w, 0.2, { hurt: () => {} });
  assert.equal(e.dread_maw.phase, "prowl_tell");
  tickEndlessBosses(w, 0.8, { hurt: () => {} });
  assert.equal(e.dread_maw.phase, "prowl_rush");
});

test("pyroclast transitions through tell -> vent", () => {
  const w = dummyWorld("pyroclast");
  const e = w.enemies[0];
  let hurtCount = 0;
  const hurt = () => { hurtCount++; };

  tickEndlessBosses(w, 1.6, { hurt });
  assert.equal(e.pyroclast.phase, "tell");

  tickEndlessBosses(w, 0.9, { hurt });
  assert.equal(e.pyroclast.phase, "vent");

  tickEndlessBosses(w, 0.1, { hurt });
  assert.equal(hurtCount, 1);
});

test("pyroclast alternates to geyser eruption attack on step 1", () => {
  const w = dummyWorld("pyroclast");
  const e = w.enemies[0];
  e.pyroclast = { phase: "idle", t: 0.1, step: 1, hit: false, blastAngle: 0, geysers: [] };
  tickEndlessBosses(w, 0.2, { hurt: () => {} });
  assert.equal(e.pyroclast.phase, "geyser_tell");
  assert.ok(e.pyroclast.geysers.length >= 2);
  tickEndlessBosses(w, 0.8, { hurt: () => {} });
  assert.equal(e.pyroclast.phase, "geyser_erupt");
});

test("vector fires nanite cluster when transitioning to cast", () => {
  const w = dummyWorld("vector");
  const e = w.enemies[0];
  tickEndlessBosses(w, 1.5, { hurt: () => {} });
  assert.equal(e.vector.phase, "cast");
  assert.ok(w.enemyShots.length >= 3);
});

test("vector alternates to tripwire grid on step 1", () => {
  const w = dummyWorld("vector");
  const e = w.enemies[0];
  e.vector = { phase: "idle", t: 0.1, step: 1, wires: [] };
  tickEndlessBosses(w, 0.2, { hurt: () => {} });
  assert.equal(e.vector.phase, "grid_tell");
  assert.ok(e.vector.wires.length >= 2);
});

test("rime_stalker transitions through tell -> slash", () => {
  const w = dummyWorld("rime_stalker");
  const e = w.enemies[0];
  let hurtCount = 0;
  const hurt = () => { hurtCount++; };

  tickEndlessBosses(w, 1.6, { hurt });
  assert.equal(e.rime_stalker.phase, "tell");

  tickEndlessBosses(w, 0.8, { hurt });
  assert.equal(e.rime_stalker.phase, "slash");

  tickEndlessBosses(w, 0.1, { hurt });
  assert.equal(hurtCount, 1);
});

test("rime_stalker alternates to glacial spikes on step 1", () => {
  const w = dummyWorld("rime_stalker");
  const e = w.enemies[0];
  e.rime_stalker = { phase: "idle", t: 0.1, step: 1, hit: false, slashAngle: 0, spikes: [] };
  tickEndlessBosses(w, 0.2, { hurt: () => {} });
  assert.equal(e.rime_stalker.phase, "spikes_tell");
  assert.ok(e.rime_stalker.spikes.length >= 2);
  tickEndlessBosses(w, 0.75, { hurt: () => {} });
  assert.equal(e.rime_stalker.phase, "spikes_erupt");
});

test("cancelEndlessBosses resets active boss phase to idle", () => {
  const w = dummyWorld("dread_maw");
  const e = w.enemies[0];
  e.dread_maw = { phase: "snap", t: 0.5 };
  cancelEndlessBosses(w);
  assert.equal(e.dread_maw.phase, "idle");
});
