import { test } from "node:test";
import assert from "node:assert/strict";
import { musicLevel, rampVolume, duckedLevel, createMusic, duck, playSfx } from "../src/audio.js";

test("audio.js imports cleanly in Node without touching DOM or AudioContext", () => {
  assert.equal(typeof musicLevel, "function");
  assert.equal(typeof rampVolume, "function");
  assert.equal(typeof duckedLevel, "function");
  assert.equal(typeof createMusic, "function");
  assert.equal(typeof duck, "function");
  assert.equal(typeof playSfx, "function");
});

test("musicLevel returns 1.0 for menu states and 0.35 for run states", () => {
  const menus = ["lab", "shop", "final", "finalChoice", "reward", "result", "locked"];
  for (const st of menus) {
    assert.equal(musicLevel(st), 1.0, `State ${st} should be 1.0`);
  }

  assert.equal(musicLevel("fight"), 0.35);
  assert.equal(musicLevel("endless"), 0.35);
});

test("rampVolume steps linearly, clamps, and reaches target smoothly", () => {
  // Ramping up: 0 -> 1 over 0.6s
  const step1 = rampVolume(0, 1.0, 0.3, 0.6);
  assert.ok(Math.abs(step1 - 0.5) < 1e-6);

  const step2 = rampVolume(0.5, 1.0, 0.3, 0.6);
  assert.ok(Math.abs(step2 - 1.0) < 1e-6);

  // Overshoot clamp
  const overshoot = rampVolume(0.8, 1.0, 0.5, 0.6);
  assert.equal(overshoot, 1.0);

  // Ramping down: 1.0 -> 0.35 over 0.6s
  const downStep = rampVolume(1.0, 0.35, 0.3, 0.6);
  assert.ok(Math.abs(downStep - 0.5) < 1e-6);

  const downFinal = rampVolume(downStep, 0.35, 0.3, 0.6);
  assert.equal(downFinal, 0.35);

  // Zero dt or zero seconds
  assert.equal(rampVolume(0.5, 1.0, 0, 0.6), 1.0);
  assert.equal(rampVolume(0.5, 1.0, 0.2, 0), 1.0);
});

test("duckedLevel has full dip at t=0, recovers to base at t>=seconds, monotonic between", () => {
  const base = 0.35;
  const depth = 0.5;
  const seconds = 0.25;

  const dip0 = duckedLevel(base, 0, depth, seconds);
  assert.ok(Math.abs(dip0 - base * (1 - depth)) < 1e-6, "Full dip at t=0");

  const dipHalf = duckedLevel(base, 0.125, depth, seconds);
  assert.ok(dipHalf > dip0 && dipHalf < base, "Monotonic midway recovery");

  const dipDone = duckedLevel(base, 0.25, depth, seconds);
  assert.equal(dipDone, base, "Back to base at t = seconds");

  const dipPast = duckedLevel(base, 0.5, depth, seconds);
  assert.equal(dipPast, base, "Stays at base for t > seconds");
});

test("createMusic handles mute persistence and safe stubs in Node", () => {
  const store = new Map();
  const storage = {
    get: (k) => store.get(k),
    set: (k, v) => store.set(k, v)
  };

  const music = createMusic("audio/theme.wav", storage);
  assert.equal(music.muted, false);

  const toggled = music.toggleMute();
  assert.equal(toggled, true);
  assert.equal(music.muted, true);
  assert.equal(store.get("dailylab:muted"), "true");

  music.setState("fight");
  music.update(0.016);
  music.duck(0.5, 0.25);
  music.playSfx(null);

  // Standalone exports
  duck(0.5, 0.25);
  playSfx(null);
});

test("createMusic survives storage that throws and defaults to unmuted", () => {
  const bad = { get: () => { throw new Error("denied"); }, set: () => { throw new Error("denied"); } };
  const music = createMusic("audio/missing.m4a", bad);
  assert.equal(music.muted, false);
  assert.equal(music.toggleMute(), true);
});
