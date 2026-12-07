import { test } from "node:test";
import assert from "node:assert/strict";
import { createChain, muffleCutoff, musicCutoff, metalImpulse, WATER_OPEN_HZ, WATER_CLOSED_HZ } from "../src/sound/chain.js";
import { FakeCtx, seeded } from "./sound-fake.js";

test("the water muffle closes from 3200 Hz to 160 Hz, monotonically", () => {
  assert.equal(WATER_OPEN_HZ, 3200);
  assert.equal(WATER_CLOSED_HZ, 160);
  assert.equal(Math.round(muffleCutoff(0)), 3200);
  assert.equal(Math.round(muffleCutoff(1)), 160);
  const steps = [0, 0.25, 0.5, 0.75, 1].map(muffleCutoff);
  for (let i = 1; i < steps.length; i++) assert.ok(steps[i] < steps[i - 1]);
  assert.equal(Math.round(muffleCutoff(-1)), 3200, "clamped");
  assert.equal(Math.round(muffleCutoff(2)), 160, "clamped");
});

test("the music stays open until the muffle passes 0.2, then closes to 400 Hz", () => {
  assert.equal(musicCutoff(0), 20000);
  assert.equal(musicCutoff(0.2), 20000);
  assert.equal(Math.round(musicCutoff(1)), 400);
  assert.ok(musicCutoff(0.6) < 20000 && musicCutoff(0.6) > 400);
});

test("the metal room impulse rings then dies away, the same for the same seed", () => {
  const [l, r] = metalImpulse(8000, 1, seeded(3));
  assert.equal(l.length, 8000);
  assert.equal(r.length, 8000);
  const peak = (a, from, to) => { let m = 0; for (let i = from; i < to; i++) m = Math.max(m, Math.abs(a[i])); return m; };
  assert.ok(peak(l, 0, 800) > 0.1, "loud at the start");
  assert.ok(peak(l, 7200, 8000) < 0.002, "silent at the end");
  const [l2] = metalImpulse(8000, 1, seeded(3));
  assert.deepEqual(l2, l);
});

test("the chain routes suit dry, water through the muffle, lab through the room, all into the effects gain and a compressor", () => {
  const ctx = new FakeCtx();
  const out = ctx.createGain(), music = ctx.createGain();
  out.connect(ctx.destination); // as audio.js connects sfxBus today
  const chain = createChain(ctx, out, music, seeded(1));
  assert.ok(chain.suit.connections.includes(out), "suit is dry");
  const waterFilter = chain.water.connections.find((n) => n.kind === "filter");
  assert.equal(waterFilter.type, "lowpass");
  assert.equal(Math.round(waterFilter.frequency.value), 3200);
  assert.ok(waterFilter.connections.includes(out));
  const send = chain.water.connections.find((n) => n.kind === "gain");
  assert.ok(send.connections.includes(chain.lab), "water sends a little into the room");
  const room = chain.lab.connections.find((n) => n.kind === "convolver");
  assert.ok(room.buffer, "the room has an impulse");
  assert.ok(room.connections.includes(out));
  const comp = out.connections.find((n) => n.kind === "compressor");
  assert.ok(comp, "the effects gain feeds a compressor");
  assert.ok(!out.connections.includes(ctx.destination), "no longer straight to the speakers");
  assert.ok(comp.connections.includes(ctx.destination));
  assert.equal(chain.musicIn.kind, "filter");
  assert.ok(chain.musicIn.connections.includes(music));
});

test("setMuffle ramps the water and music filters and remembers the level", () => {
  const ctx = new FakeCtx();
  ctx.currentTime = 2;
  const chain = createChain(ctx, ctx.createGain(), ctx.createGain(), seeded(1));
  const waterFilter = chain.water.connections.find((n) => n.kind === "filter");
  chain.setMuffle(1, 0.5);
  assert.equal(chain.muffle, 1);
  const last = waterFilter.frequency.events.at(-1);
  assert.equal(last.type, "exp");
  assert.equal(Math.round(last.value), 160);
  assert.equal(last.time, 2.5);
  assert.equal(Math.round(chain.musicIn.frequency.events.at(-1).value), 400);
  chain.setMuffle(0, 0.4);
  assert.equal(Math.round(waterFilter.frequency.events.at(-1).value), 3200);
});

test("a browser without a convolver or compressor still plays, dry", () => {
  for (const opts of [{ without: ["createConvolver"] }, { throws: ["createConvolver", "createDynamicsCompressor"] }, { without: ["createBiquadFilter"] }]) {
    const ctx = new FakeCtx(opts);
    const out = ctx.createGain(), music = ctx.createGain();
    out.connect(ctx.destination);
    const chain = createChain(ctx, out, music, seeded(1));
    for (const bus of [chain.suit, chain.water, chain.lab]) assert.ok(bus, "every bus exists");
    const reaches = (node, target, seen = new Set()) => node === target || (!seen.has(node) && (seen.add(node), node.connections.some((n) => reaches(n, target, seen))));
    for (const bus of [chain.suit, chain.water, chain.lab]) assert.ok(reaches(bus, ctx.destination), "every bus reaches the speakers");
    assert.ok(reaches(chain.musicIn, music));
    assert.doesNotThrow(() => chain.setMuffle(1, 0.3));
  }
});

import { muffleTarget } from "../src/audio.js";
test("the water closes in on the last heart, before a boss and at death, and opens again for the next run", () => {
  const fight = (o = {}) => ({ state: "fight", bossSpawned: false, plan: { spawns: [] }, player: { hp: 3 }, ...o });
  assert.equal(muffleTarget("fight", fight()), 0, "a healthy fight is open");
  assert.equal(muffleTarget("fight", fight({ player: { hp: 1 } })), 0.45, "last heart");
  assert.equal(muffleTarget("fight", fight({ plan: { spawns: [{ type: "boss" }] } })), 0.6, "the warning before a boss");
  assert.equal(muffleTarget("fight", fight({ plan: { spawns: [{ type: "boss" }] }, bossSpawned: true })), 0, "the boss is here: back to open");
  assert.equal(muffleTarget("dying", fight({ state: "dead", player: { hp: 0 } })), 1, "death closes it");
  for (const s of ["lab", "pick", "reel", "result", "intro"]) assert.equal(muffleTarget(s, fight({ state: "dead", player: { hp: 0 } })), 0, `${s}: open`);
  assert.equal(muffleTarget("fight", null), 0);
  assert.equal(muffleTarget("fight", fight({ player: { hp: 0 } })), 0, "no heart left is the death beat, not the last-heart muffle");
});
