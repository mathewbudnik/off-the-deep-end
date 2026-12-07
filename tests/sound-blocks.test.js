import { test } from "node:test";
import assert from "node:assert/strict";
import { thump, click, bubbles, fizz, ring, groan, ping, whoosh, tone, must, isVoice } from "../src/sound/blocks.js";
import { seeded } from "./sound-fake.js";

const BLOCKS = { thump, click, bubbles, fizz, ring, groan, ping, whoosh };
const lowest = (vs) => Math.min(...vs.filter((v) => v.kind === "osc").map((v) => Math.min(v.from, v.to ?? v.from)));
const length = (vs) => Math.max(...vs.map((v) => v.at + v.dur));

test("every block makes valid voices tagged with its own name; textures drop first", () => {
  for (const [name, block] of Object.entries(BLOCKS)) {
    const vs = block({ count: 4, size: 0.5, dur: 0.3 }, seeded(7));
    assert.ok(vs.length > 0, name);
    for (const v of vs) {
      assert.ok(isVoice(v), `${name}: ${JSON.stringify(v)}`);
      assert.equal(v.tag, name);
      assert.equal(v.pri, name === "bubbles" || name === "fizz" ? 0 : 1, name);
    }
  }
  assert.ok(!isVoice({ kind: "osc", bus: "attic", dur: 1, peak: 0.1, from: 100 }));
  assert.ok(!isVoice({ kind: "osc", bus: "suit", dur: 0, peak: 0.1, from: 100 }));
  assert.ok(!isVoice({ kind: "osc", bus: "suit", dur: 1, peak: 1.5, from: 100 }));
});

test("a bigger thump is lower and longer, and every low block carries a phone-speaker harmonic", () => {
  const big = thump({ size: 1 }, seeded(1)), small = thump({ size: 0 }, seeded(1));
  assert.ok(lowest(big) < lowest(small));
  assert.ok(length(big) > length(small));
  for (const vs of [big, small, groan({}, seeded(1)), groan({ pitch: 38 }, seeded(1))]) {
    assert.ok(vs.some((v) => v.kind === "osc" && v.from >= 150 && v.from <= 500), "a 150-500 Hz voice for small speakers");
  }
  assert.ok(big.every((v) => v.bus === "water"));
  assert.ok(thump({ size: 0.5, bus: "suit" }, seeded(1)).every((v) => v.bus === "suit"));
});

test("a click is one short suit transient; a ping answers itself through the water", () => {
  const c = click({ bright: 1 }, seeded(1));
  assert.equal(c.length, 1);
  assert.equal(c[0].bus, "suit");
  assert.ok(c[0].attack <= 0.003 && c[0].dur <= 0.03);
  const p = ping({ pitch: 1400, echo: true }, seeded(1));
  assert.ok(p.some((v) => v.bus === "suit" && v.at === 0));
  assert.ok(p.some((v) => v.bus === "water" && v.at > 0.1));
  assert.equal(ping({ echo: false }, seeded(1)).length, 1);
});

test("bubbles rise in pitch, land inside their spread and never exceed their count; fizz stays cheap", () => {
  const b = bubbles({ count: 5, size: 0.5, spread: 0.2 }, seeded(2));
  assert.equal(b.length, 5);
  for (const v of b) {
    assert.equal(v.bus, "water");
    assert.ok(v.to > v.from, "a bubble chirps upward");
    assert.ok(v.at >= 0 && v.at <= 0.2);
  }
  assert.ok(fizz({ dur: 0.5 }, seeded(2)).length <= 3);
  assert.ok(ring({}, seeded(2)).every((v) => v.bus === "lab"));
  assert.ok(groan({}, seeded(2)).every((v) => v.bus === "lab"));
});

test("at offsets and gain scales every voice; the same seed gives the same sound", () => {
  for (const [name, block] of Object.entries(BLOCKS)) {
    const base = block({ size: 0.5, count: 3 }, seeded(9)), moved = block({ size: 0.5, count: 3, at: 0.25, gain: 0.5 }, seeded(9));
    assert.deepEqual(block({ size: 0.5, count: 3 }, seeded(9)), base, name);
    base.forEach((v, i) => {
      assert.ok(Math.abs(moved[i].at - (v.at + 0.25)) < 1e-9, name);
      assert.ok(Math.abs(moved[i].peak - v.peak * 0.5) < 1e-9, name);
    });
  }
});

test("tone builds a plain voice and must raises voices to must-play", () => {
  const t = tone({ wave: "square", from: 600, to: 80, dur: 0.1, peak: 0.1, bus: "suit" });
  assert.ok(isVoice(t));
  assert.equal(t.tag, "tone");
  assert.equal(t.at, 0);
  assert.ok(must([t, ...bubbles({ count: 2 }, seeded(1))]).every((v) => v.pri === 2));
});
