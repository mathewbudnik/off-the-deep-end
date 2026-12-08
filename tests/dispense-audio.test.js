import { test } from "node:test";
import assert from "node:assert/strict";
import { createDispenseAudio } from "../src/dispense-audio.js";
import { FakeCtx } from "./sound-fake.js";

const reaches = (node, target, seen = new Set()) => node === target || (!seen.has(node) && (seen.add(node), node.connections.some((n) => reaches(n, target, seen))));
const fresh = (ctx, kind, from) => ctx.of(kind).slice(from);

test("with the helmet's buses, the machine's impacts go through the water and DOSE speaks in the suit, at a trimmed level", () => {
  const ctx = new FakeCtx(), water = ctx.createGain(), suit = ctx.createGain();
  const a = createDispenseAudio(ctx, { water, suit, level: 0.36 });
  for (const [name, args] of [["thunk", [1]], ["crack", [1, 0]], ["burst", [1, 2]], ["land", [1, 4]], ["door", [1]]]) {
    const from = ctx.of("osc").length + ctx.of("buffer").length;
    a[name](...args);
    const made = [...ctx.of("osc"), ...ctx.of("buffer")].slice(from);
    assert.ok(made.length > 0, name);
    for (const src of made) assert.ok(reaches(src, water), `${name} sounds through the water`);
  }
  const from = ctx.of("osc").length;
  a.tick(1); // dry machinery stays out of the water
  for (const o of fresh(ctx, "osc", from)) assert.ok(!reaches(o, water), "tick stays dry");
  const vFrom = ctx.of("osc").length;
  a.voice(1, "Hello there", { mood: "happy" });
  for (const o of fresh(ctx, "osc", vFrom)) { assert.ok(reaches(o, suit), "DOSE is in the suit"); assert.ok(!reaches(o, water)); }
  const trims = ctx.of("gain").filter((g) => g.connections.includes(water) || g.connections.includes(suit));
  assert.ok(trims.length >= 2 && trims.every((g) => g.gain.value === 0.36), "both routes are trimmed to the machine's old level");
});

test("without buses the machine plays dry, as before: nothing new in its path", () => {
  const ctx = new FakeCtx();
  const a = createDispenseAudio(ctx);
  a.thunk(1); a.voice(1, "Hi", {});
  for (const o of ctx.of("osc")) assert.ok(reaches(o, ctx.destination), "every voice reaches the speakers");
});
