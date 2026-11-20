// The HUD's live liquid (playtest 2026-11-19): hearts drain and refill, and the diver's moves slosh it, then it settles.
import test from "node:test";
import assert from "node:assert/strict";
import { sloshStep, heartLevels, heartSurface, liquidFor, SLOSH } from "../src/render/liquid.js";

test("speeding up tilts the liquid the other way, then it rings down to level", () => {
  const st = sloshStep({ vx: 0 }, 0, 1 / 60);
  for (let i = 0; i < 6; i++) sloshStep(st, 140, 1 / 60); // the diver starts running right
  assert.ok(st.tilt < 0, `tilts back against the push (${st.tilt})`);
  assert.ok(Math.abs(st.tilt) <= SLOSH.max);
  for (let i = 0; i < 600; i++) sloshStep(st, 140, 1 / 60);
  assert.ok(Math.abs(st.tilt) < 0.01 && Math.abs(st.tv) < 0.05, "settles at a steady run");
});

test("a hit kicks the liquid even when standing still", () => {
  const st = sloshStep({ vx: 0 }, 0, 1 / 60, true);
  assert.notEqual(st.tilt, 0);
});

test("a lost heart drains over a moment and a healed one refills, never jumping", () => {
  let lv = heartLevels([1, 1], ["full", "empty"], 1 / 60);
  assert.equal(lv[0], 1);
  assert.ok(lv[1] < 1 && lv[1] > 0.5, "drains, not gone at once");
  for (let i = 0; i < 90; i++) lv = heartLevels(lv, ["full", "empty"], 1 / 60);
  assert.ok(lv[1] < 0.01, "empty after a second and a half");
  lv = heartLevels(lv, ["full", "full"], 1 / 60);
  assert.ok(lv[1] > 0 && lv[1] < 0.5, "refills gradually");
});

test("the surface: lower as the level falls, higher on the side the liquid tilts to", () => {
  assert.ok(heartSurface(32, 64, 0.2, 0, 0) > heartSurface(32, 64, 1, 0, 0));
  assert.ok(heartSurface(60, 64, 1, 1, 0) < heartSurface(4, 64, 1, 1, 0), "tilt right: the right side rises");
});

test("the hearts and the XP tube share one state, stepped once per sim time", () => {
  const w = { t: 1, player: { x: 0, hp: 5 } };
  const a = liquidFor(w, ["full", "full"]);
  w.t = 1.1; w.player.x = 20;
  liquidFor(w); // the XP tube reads first
  const b = liquidFor(w, ["full", "empty"]);
  assert.equal(a, b);
  assert.ok(b.levels[1] < 1, "the heart still drains on the frame the tube stepped the slosh");
});

// A minimal decoder for the 8-bit RGBA, non-interlaced PNGs the HUD kit uses (no dependencies in this repo).
async function readRgba(path) {
  const { readFileSync } = await import("node:fs"), { inflateSync } = await import("node:zlib");
  const buf = readFileSync(new URL(path, import.meta.url));
  let p = 8, W = 0, H = 0; const idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), type = buf.toString("ascii", p + 4, p + 8), data = buf.subarray(p + 8, p + 8 + len);
    if (type === "IHDR") { W = data.readUInt32BE(0); H = data.readUInt32BE(4); assert.equal(data[8], 8); assert.equal(data[9], 6); }
    if (type === "IDAT") idat.push(data);
    p += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)), out = new Uint8Array(W * H * 4), stride = W * 4;
  for (let y = 0; y < H; y++) {
    const ft = raw[y * (stride + 1)], row = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= 4 ? out[y * stride + x - 4] : 0, b = y ? out[(y - 1) * stride + x] : 0, c = x >= 4 && y ? out[(y - 1) * stride + x - 4] : 0;
      const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c);
      const pred = [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][ft];
      out[y * stride + x] = (row[x] + pred) & 255;
    }
  }
  return { W, H, d: out };
}

// 2026-11-20 phone playtest: every heart drew as the empty lavender vial, because the refreshed empty art paints its glass opaque
// and the mask only counted pixels the empty art left clear. The real art must give a liquid area that covers the red.
test("the vial mask finds the liquid in the real HUD art, so a full heart draws red", async () => {
  const { vialMask } = await import("../src/render/liquid.js");
  const full = await readRgba("../assets/ui/hud/heart_pneumatic_full.png"), empty = await readRgba("../assets/ui/hud/heart_pneumatic_empty.png");
  const { inside } = vialMask(full.d, empty.d, full.W, full.H);
  let red = 0, redInside = 0, n = 0;
  for (let i = 0; i < full.W * full.H; i++) {
    const o = i * 4, f = full.d;
    if (inside[i]) n++;
    if (f[o + 3] > 200 && f[o] > 150 && f[o + 1] < 90 && f[o + 2] < 110) { red++; if (inside[i]) redInside++; }
  }
  assert.ok(red > 300, `the full vial paints red liquid (${red} px)`);
  assert.ok(redInside / red > 0.85, `the mask covers the red liquid (${redInside}/${red})`);
  assert.ok(n < full.W * full.H * 0.6, "the frame and plunger stay outside the mask");
});

// Mathew 2026-11-20: use Gemini's hand-drawn slosh frames (ui/hud/hearts_pneumatic_sheet: 0 full at rest, 1-5 the slosh, 6 empty).
test("heartFrame: rest, tilt, wave, crash, draining and empty map onto Gemini's seven frames", async () => {
  const { heartFrame, HEART_FRAMES } = await import("../src/render/liquid.js");
  assert.equal(HEART_FRAMES, 7);
  assert.equal(heartFrame(1, 0), 0, "full and still");
  assert.equal(heartFrame(0, 0.6), 6, "empty never sloshes");
  assert.equal(heartFrame(1, 0.3), 1, "a lean right");
  assert.equal(heartFrame(1, -0.3), 5, "a lean left");
  assert.equal(heartFrame(1, 0.7), 4, "a wave cresting right");
  assert.equal(heartFrame(1, -0.7), 2, "a wave cresting left");
  assert.equal(heartFrame(1, 0.95), 3, "a hit crashes it");
  const drain = [0.9, 0.6, 0.3].map((l) => heartFrame(l, 0));
  assert.deepEqual(drain, [2, 3, 4], "a lost heart churns through the wave as it empties");
});
