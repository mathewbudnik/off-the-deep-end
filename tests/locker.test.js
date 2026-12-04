// Something to spend (ROADMAP 3.3, docs/2026-11-22-supply-locker-design.md): depth 3's reel takes trades on the dispenser itself.
// BLOOD FOR A ROLL: out of rerolls, one more reroll for a heart. ROLL FOR A PATCH: a reroll for a heart. Once each a run.
import { test } from "node:test";
import assert from "node:assert/strict";
import { LOCKER_TIER, canBleed, canPatch } from "../src/locker.js";
import { createGame } from "../src/game.js";
import { createStorage } from "../src/storage.js";
import { refreshStats } from "../src/world.js";
import { recordGame, replayLog } from "../src/runlog.js";
import { simulateRun } from "../src/harness.js";
import { skipCue } from "./skip-cue.js";

const KEY = "2026-10-24", DT = 0.05, idle = { mx: 0, my: 0, dash: false };

// Plays (immortal) to the reel at depth `tier`, then puts hearts back to normal: hp of maxHp, and `rerolls` left.
function toReel({ tier = LOCKER_TIER, rule = null, hp = 3, rerolls } = {}) {
  const g = createGame(KEY, createStorage(), { rule });
  g.dive(); g.release(g.day.draft[0]); skipCue(g.world);
  for (let i = 0; i < 2e5; i++) {
    if (g.state === "reel" && g.world.tier === tier) {
      g.world.bonusMaxHp = 0; refreshStats(g.world); g.world.player.hp = Math.min(hp, g.world.player.maxHp);
      if (rerolls != null) g.rerolls = rerolls;
      return g;
    }
    g.world.bonusMaxHp = 1e9; g.world.player.hp = 1e9;
    if (g.state === "door") { g.takeDoor(0); continue; }
    if (g.state === "reel") { g.takeReel(null); continue; }
    if (g.state === "pick") { g.takePick(null); continue; }
    g.step(DT, idle);
  }
  throw new Error("never reached the reel");
}

test("BLOOD FOR A ROLL: on depth 3's reel, out of rerolls, a reroll costs one heart, once", () => {
  const g = toReel({ rerolls: 0, hp: 3 }), before = [...g.reelOffers];
  assert.ok(canBleed(g));
  assert.equal(g.reroll(), true);
  assert.notDeepEqual(g.reelOffers, before);
  assert.equal(g.world.player.hp, 2);
  assert.equal(g.rerolls, 0);
  assert.deepEqual(g.trades, ["blood"]);
  assert.equal(g.reroll(), false, "once a run");
  assert.equal(g.world.player.hp, 2);
});

test("BLOOD FOR A ROLL is not on other reels, at one heart, under NO REROLLS, or while rerolls are left", () => {
  assert.equal(toReel({ tier: 2, rerolls: 0 }).reroll(), false);
  assert.equal(canBleed(toReel({ rerolls: 0, hp: 1 })), false);
  const nr = toReel({ rule: "noRerolls", rerolls: 0 });
  assert.equal(nr.reroll(), false);
  assert.equal(nr.world.player.hp, 3);
  const g = toReel({ rerolls: 1, hp: 3 });
  assert.equal(canBleed(g), false);
  g.reroll();
  assert.equal(g.world.player.hp, 3, "a normal reroll costs no heart");
});

test("ROLL FOR A PATCH: one unspent reroll for one heart, once, only with a heart missing", () => {
  const g = toReel({ rerolls: 2, hp: 1 });
  assert.equal(g.patch(), true);
  assert.equal(g.world.player.hp, 2);
  assert.equal(g.rerolls, 1);
  assert.equal(g.patch(), false, "once a run");
  assert.equal(toReel({ rerolls: 2, hp: 99 }).patch(), false);
  assert.equal(toReel({ rerolls: 0, hp: 1 }).patch(), false);
  assert.equal(canPatch(toReel({ tier: 2, rerolls: 2, hp: 1 })), false);
});

test("the trades go in the result, are logged, and replay to the same run", () => { // on 2026-10-01 since fight plan stage 4 (2026-12-04): KEY's first-offer bot now dies before depth 3
  let rec, game;
  const bot = { draft: (day) => day.draft[0], reel: (offers) => offers[0] ?? null, pod: () => null, patch: () => true, reroll: () => false };
  simulateRun("2026-10-01", null, 0, { strategy: bot, rule: null, onGame: (g) => { game = g; rec = recordGame(g, { simVersion: "t", rngSeed: 1 }); } });
  assert.ok(game.result.tierReached > LOCKER_TIER, "the bot got past depth 3");
  const log = rec.log();
  if (game.result.trades.includes("patch")) assert.ok(log.entries.some((e) => e[0] === "a" && e[1] === "patch"));
  const { result } = replayLog(log);
  assert.deepEqual(result.trades, game.result.trades);
  assert.equal(result.score.total, game.result.score.total);
});
