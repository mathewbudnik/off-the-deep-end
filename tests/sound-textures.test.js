import { test } from "node:test";
import assert from "node:assert/strict";
import { loadTextures, TEXTURES } from "../src/sound/textures.js";
import { createRenderer } from "../src/sound/render.js";
import { sample, bubbles, isVoice } from "../src/sound/blocks.js";
import { FakeCtx, seeded } from "./sound-fake.js";

const ctxWithDecode = () => ({ decodeAudioData: async (bytes) => ({ decoded: bytes.byteLength }) });
const ok = (n) => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(n) });

test("loadTextures maps each clip that arrives and decodes, and swallows every failure", async () => {
  const urls = [];
  const fetchFn = async (url) => {
    urls.push(url);
    if (url.includes("gone")) return { ok: false };
    if (url.includes("broken")) throw new Error("offline");
    return ok(url.length);
  };
  const ctx = ctxWithDecode();
  ctx.decodeAudioData = async (b) => { if (b.byteLength === "audio/tex/bad.m4a".length) throw new Error("not audio"); return { decoded: b.byteLength }; };
  const t = await loadTextures(ctx, ["drip", "gone", "broken", "bad"], fetchFn);
  assert.deepEqual(Object.keys(t), ["drip"]);
  assert.deepEqual(urls.sort(), ["audio/tex/bad.m4a", "audio/tex/broken.m4a", "audio/tex/drip.m4a", "audio/tex/gone.m4a"]);
  assert.deepEqual(await loadTextures(ctx, [], fetchFn), {});
  assert.ok(Array.isArray(TEXTURES));
});

test("a sample voice spans its fallback, takes its loudest peak, bus and tag, and varies its rate", () => {
  const fb = bubbles({ count: 3, size: 0.5, at: 0.2 }, seeded(1));
  const rates = new Set();
  for (let i = 1; i < 6; i++) {
    const v = sample("bubbles-small", fb, {}, seeded(i));
    assert.ok(isVoice(v), JSON.stringify(v));
    assert.equal(v.at, Math.min(...fb.map((f) => f.at)));
    assert.ok(Math.abs(v.at + v.dur - Math.max(...fb.map((f) => f.at + f.dur))) < 1e-9);
    assert.equal(v.peak, Math.max(...fb.map((f) => f.peak)));
    assert.equal(v.bus, "water"); assert.equal(v.tag, "bubbles"); assert.equal(v.pri, 0);
    assert.ok(v.rate >= 0.92 && v.rate <= 1.08);
    rates.add(v.rate);
  }
  assert.ok(rates.size > 1, "never the same twice");
  assert.ok(!isVoice({ ...sample("x", fb), fallback: [] }));
});

test("without its clip a sample voice plays its synth fallback; with it, one buffer source at its rate", () => {
  const ctx = new FakeCtx();
  const buses = { suit: ctx.createGain(), water: ctx.createGain(), lab: ctx.createGain() };
  const r = createRenderer(ctx, buses);
  const fb = bubbles({ count: 3, size: 0.5 }, seeded(2));
  const v = sample("bubbles-small", fb, {}, seeded(3));
  r.play([v]);
  assert.equal(ctx.of("osc").length, 3, "the synth bubbles play");
  assert.equal(ctx.of("buffer").length, 0);
  const clip = { duration: 1 };
  r.textures = { "bubbles-small": clip };
  r.play([v]);
  const [src] = ctx.of("buffer");
  assert.equal(src.buffer, clip);
  assert.equal(src.playbackRate.value, v.rate);
  assert.equal(ctx.of("osc").length, 3, "no synth voices this time");
  const env = src.connections[0];
  assert.deepEqual(env.connections, [buses.water]);
  const ev = env.gain.events.map((e) => [e.type, +e.value.toFixed(4)]);
  assert.deepEqual(ev.slice(-2), [["set", +v.peak.toFixed(4)], ["linear", 0]], "a clip holds its level and fades out, it does not decay like a synth voice");
});
