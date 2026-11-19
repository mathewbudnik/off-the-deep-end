// The depth 2-3 freeze (playtest 2026-11-19): two banked pods open one after another, both in game state "pick". main.js's sync()
// skips a screen whose name has not changed, so the pick handler must clear `shown` or the second dispenser never opens.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createGame } from "../src/game.js";
import { createStorage } from "../src/storage.js";

test("two banked picks run back to back in the same game state", () => {
  const game = createGame("2026-11-19", createStorage());
  game.dive(); game.release(game.day.draft[0]?.id ?? game.day.draft[0]);
  const w = game.world, offers = game.day.draft.map((d) => d?.id ?? d);
  w.banked.push({ source: "pod", offers }, { source: "pod", offers });
  w.tierT = 1e4;
  for (let i = 0; i < 2000 && game.state === "fight"; i++) { w.player.hp = w.player.maxHp; game.step(1 / 20, { mx: 0, my: 0 }); }
  assert.equal(game.state, "pick");
  game.takePick(w.pendingPick.offers[0]);
  assert.equal(game.state, "pick", "the second banked pick: same state name, so the screen must be rebuilt");
});

test("main.js rebuilds the dispenser after each banked pick", () => {
  const src = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
  assert.match(src, /game\.takePick\(id\);[\s\S]{0,120}shown = null;[^\n]*\n\s*sync\(\);/);
});
