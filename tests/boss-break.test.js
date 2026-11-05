// Boss-to-ending design §3, beat 3: a layer break gets its beat on its own clock, and the drum steps up with each layer broken.
import { test } from "node:test";
import assert from "node:assert/strict";
import { breakBeat } from "../src/render/draw.js";
import { soundCues, drumSeconds, DRUM_SECONDS } from "../src/audio.js";
import { BREAK_SECONDS } from "../src/world.js";

test("the break beat runs on the break cue's clock and names the layers", () => {
  const fx = { x: 10, y: 20, layer: "plating", next: "barrier" };
  assert.equal(breakBeat({ state: "fight", cue: null, breakFx: fx }), null);
  assert.equal(breakBeat({ state: "cue", cue: { kind: "kill", total: 1, left: 1 }, breakFx: fx }), null);
  const bb = breakBeat({ state: "cue", cue: { kind: "break", total: BREAK_SECONDS, left: BREAK_SECONDS / 4 }, breakFx: fx });
  assert.ok(Math.abs(bb.k - 0.75) < 1e-9);
  assert.deepEqual([bb.layer, bb.next, bb.x, bb.y], ["plating", "barrier", 10, 20]);
});

test("the drum steps up with each layer broken", () => {
  assert.deepEqual([0, 1, 2].map(drumSeconds), [DRUM_SECONDS, DRUM_SECONDS * 0.75, DRUM_SECONDS * 0.5]);
  const memo = {}, boss = { type: "boss", hp: 100, boss: { phaseIndex: 2 } };
  const fight = { state: "fight", cue: null, bossSpawned: true, enemies: [boss], player: { hp: 3, level: 1 } };
  assert.deepEqual(soundCues(memo, fight, 0), ["drum"]);
  assert.deepEqual(soundCues(memo, fight, DRUM_SECONDS * 0.4), []);
  assert.deepEqual(soundCues(memo, fight, DRUM_SECONDS * 0.5), ["drum"], "twice as fast on the last layer");
});
