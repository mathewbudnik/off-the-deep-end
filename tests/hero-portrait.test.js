// heroPortrait: the paper screens (home tank, briefing, personnel file) draw the fight's diver holding the day's gun.
// Without a DOM, or before the approved diver sheet loads, it returns null and the screens keep their old art.
import test from "node:test";
import assert from "node:assert/strict";
import { heroPortrait } from "../src/render/hero.js";

test("heroPortrait gives null until it can draw (no DOM, no approved diver sheet)", () => {
  assert.equal(heroPortrait("pistol"), null);
});
