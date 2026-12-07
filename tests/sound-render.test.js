import { test } from "node:test";
import assert from "node:assert/strict";
import { createRenderer, MAX_VOICES, HARD_CAP, TEXTURE_CAP } from "../src/sound/render.js";
import { FakeCtx } from "./sound-fake.js";

const setup = () => {
  const ctx = new FakeCtx();
  const buses = { suit: ctx.createGain(), water: ctx.createGain(), lab: ctx.createGain() };
  return { ctx, buses, r: createRenderer(ctx, buses) };
};
const tone = (over = {}) => ({ kind: "osc", wave: "sine", from: 200, to: 50, at: 0.1, dur: 0.3, peak: 0.2, attack: 0.002, bus: "water", tag: "tone", pri: 1, ...over });

test("an osc voice becomes one oscillator with a bounded envelope on its bus", () => {
  const { ctx, buses, r } = setup();
  ctx.currentTime = 4;
  r.play([tone()]);
  const [o] = ctx.of("osc");
  assert.equal(o.type, "sine");
  assert.deepEqual(o.starts.map((t) => +t.toFixed(4)), [4.1]);
  assert.equal(+o.stops[0].toFixed(4), 4.4);
  assert.deepEqual(o.frequency.events.map((e) => [e.type, e.value, +e.time.toFixed(4)]), [["set", 200, 4.1], ["exp", 50, 4.4]]);
  const env = o.connections[0];
  assert.deepEqual(env.gain.events.map((e) => [e.type, e.value, +e.time.toFixed(4)]), [["set", 0, 4.1], ["linear", 0.2, 4.102], ["exp", 0.0001, 4.4]]);
  assert.deepEqual(env.connections, [buses.water]);
});

test("a noise voice runs the shared noise buffer through its filter onto its bus", () => {
  const { ctx, buses, r } = setup();
  r.play([{ kind: "noise", filter: "bandpass", freq: 2400, to: 1200, q: 3, at: 0, dur: 0.05, peak: 0.1, attack: 0.001, bus: "suit", tag: "click", pri: 1 }]);
  const [src] = ctx.of("buffer");
  assert.ok(src.buffer, "uses a noise buffer");
  const filter = src.connections[0];
  assert.equal(filter.type, "bandpass");
  assert.equal(filter.frequency.events[0].value, 2400);
  assert.equal(filter.frequency.events[1].value, 1200);
  assert.equal(filter.Q.value, 3);
  assert.deepEqual(filter.connections[0].connections, [buses.suit]);
});

test("silent or empty voices make no nodes; ended voices disconnect and free their slot", () => {
  const { ctx, r } = setup();
  r.play([tone({ peak: 0 }), tone({ dur: 0 }), null]);
  assert.equal(ctx.of("osc").length, 0);
  r.play([tone()]);
  assert.equal(r.active, 1);
  const [o] = ctx.of("osc"), env = o.connections[0];
  o.onended();
  assert.equal(r.active, 0);
  assert.equal(o.disconnects, 1);
  assert.equal(env.disconnects, 1);
});

test("dense combat stays bounded: body voices stop at the cap, textures thin out first, must-play voices still sound", () => {
  const { ctx, r } = setup();
  for (let i = 0; i < 500; i++) r.play([tone()]);
  assert.equal(r.active, MAX_VOICES);
  assert.equal(ctx.of("osc").length, MAX_VOICES);
  r.play([tone({ pri: 2 })]);
  assert.equal(r.active, MAX_VOICES + 1, "hurt and cues never drop");
  for (let i = 0; i < 100; i++) r.play([tone({ pri: 2 })]);
  assert.equal(r.active, HARD_CAP);

  const b = setup();
  for (let i = 0; i < TEXTURE_CAP; i++) b.r.play([tone()]);
  b.r.play([tone({ pri: 0, tag: "bubbles" })]);
  assert.equal(b.r.active, TEXTURE_CAP, "a texture voice is skipped once 32 are sounding");
  b.r.play([tone()]);
  assert.equal(b.r.active, TEXTURE_CAP + 1, "a body voice is not");
});
