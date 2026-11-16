import { test } from "node:test";
import assert from "node:assert/strict";
import { bucketOf, createTally, damageRows, killerOf, tallyFrame } from "../src/postmortem.js";
import { createGame } from "../src/game.js";
import { createStorage } from "../src/storage.js";
import { hashedFiles } from "../tools/sim-version.mjs";

const world = (damage = [], hurt = [], enemies = [], tier = 3) => ({ tier, enemies, events: { damage, hurt } });

test("every damage event lands in one bucket and the table sums to the run's damage", () => {
  assert.equal(bucketOf({ gun: true, source: "augment" }), "weapon");
  assert.equal(bucketOf({ source: "reaction" }), "reactions");
  assert.equal(bucketOf({ source: "status", tick: true }), "status");
  assert.equal(bucketOf({ source: "pod" }), "lab");
  assert.equal(bucketOf({ source: "augment" }), "items");
  // A real fight: tally every frame before the events drain, as main.js does.
  const game = createGame("2026-11-11", createStorage(), { rngSeed: 7 });
  game.dive(); game.release(game.day.draft[0]);
  const t = createTally();
  let sum = 0;
  for (let i = 0; i < 900 && game.state === "fight"; i++) {
    game.step(1 / 60, { mx: Math.sin(i / 30), my: Math.cos(i / 40), dash: false });
    for (const ev of game.world.events.damage) if (ev.amount > 0) sum += ev.amount;
    tallyFrame(t, game.world);
    game.world.events.damage.length = 0; game.world.events.hurt.length = 0;
  }
  assert.ok(sum > 0, "the fight dealt damage");
  const rows = damageRows(t, "pistol");
  assert.ok(Math.abs(Object.values(t.damage).reduce((a, b) => a + b, 0) - sum) < 1e-6);
  assert.ok(Math.abs(rows.reduce((a, r) => a + r.share, 0) - 1) < 1e-9);
  assert.equal(rows.find((r) => r.id === "weapon")?.label, "PLASMA PISTOL");
  for (let i = 1; i < rows.length; i++) assert.ok(rows[i - 1].amount >= rows[i].amount, "biggest first");
  assert.deepEqual(damageRows(createTally()), [], "no damage, no table");
});

test("the killer is whatever stood nearest the diver when the last heart went", () => {
  const t = createTally();
  const swarmer = { type: "swarmer", hp: 5, x: 110, y: 100, radius: 10 };
  const runner = { type: "runner", hp: 5, x: 200, y: 200, radius: 8, elite: true };
  tallyFrame(t, world([], [{ x: 100, y: 100 }], [swarmer, runner], 2));
  assert.equal(killerOf(t).name, "SWARMER");
  tallyFrame(t, world([], [], [swarmer, runner], 3));
  assert.equal(killerOf(t).name, "SWARMER", "a frame without a hurt keeps the last one");
  tallyFrame(t, world([], [{ x: 195, y: 200 }], [swarmer, runner], 4));
  const k = killerOf(t);
  assert.deepEqual(k, { name: "ELITE RUNNER", type: "runner", sprite: "mutants/runner_idle.png", depth: 4 });
  // The boss's edge, not its centre: a big boss whose body touches the diver beats a small foe whose centre is closer.
  const boss = { type: "boss", hp: 500, x: 300, y: 100, radius: 40 };
  tallyFrame(t, world([], [{ x: 255, y: 100 }], [boss, { ...swarmer, x: 255, y: 125 }], 6));
  assert.deepEqual(killerOf(t, "prism_core"), { boss: true, name: null, sprite: "mutants/boss_lens_idle.png", depth: 6 });
  tallyFrame(t, world([], [{ x: 0, y: 0 }], [{ ...swarmer, hp: 0 }], 6));
  assert.equal(killerOf(t, "prism_core").boss, true, "a dead foe is never the killer");
  assert.equal(killerOf(createTally()), null);
});

test("the post-mortem is presentation only: not a sim file, not in the stored result", async () => {
  assert.ok(!hashedFiles(".").includes("src/postmortem.js"), "SIM_VERSION does not move");
  const { readFileSync } = await import("node:fs");
  const main = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
  assert.match(main, /tallyFrame\(tally, w\);[^\n]*\n\s*freeze = freezeForFrame/, "tallied before the freeze, numbers and FX drain the events");
  assert.match(main, /postmortem: postmortem\(\)/);
  // The kill table and the killer's sprite stay out of the stored result. Only the share's endedBy ({ type } or { boss }, viral loop V2) is saved,
  // so a file shared later from home still says how the dive ended.
  assert.ok(!/result\.(killer|postmortem|damage)\s*=/.test(main), "the stored result is not touched");
});
