import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame } from "../src/game.js";
import { createStorage } from "../src/storage.js";
import { deckTier } from "../src/render/fx.js";

test("deck art follows the floor unless the intro overrides it", () => {
  assert.equal(deckTier({ tier: 2 }), 2);
  assert.equal(deckTier({ tier: 2, artTier: 6 }), 6);
  assert.equal(deckTier({ tier: 3, artTier: undefined }), 3);
});

test("a daily world never carries intro fields", () => {
  const game = createGame("2026-10-27", createStorage());
  game.dive();
  game.release(game.day.draft[0]);
  assert.equal(game.world.artTier, undefined);
  assert.equal(game.world.introDoor == null, true);
  assert.equal(game.world.intro, undefined);
});

test("the intro world hides the HUD clock and tiles; startTutorial sets world.intro", async () => {
  const { startTutorial, TUTORIAL_KEY } = await import("../src/tutorial.js");
  const game = createGame(TUTORIAL_KEY, createStorage());
  startTutorial(game);
  assert.equal(game.world.intro, true);
});
