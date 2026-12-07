// Offline measurement of a recipe through the real chain (browser only: needs OfflineAudioContext). For tuning levels
// without ears: peak after the compressor, loudness (RMS), and how the energy splits across bands. Small phone speakers
// play little under 150 Hz, so "phone" (150-2000 Hz) is the band that has to carry the punch.
import { createChain } from "./chain.js";
import { createRenderer } from "./render.js";
import { RECIPES } from "./recipes.js";
import { SFX_GAIN } from "../audio.js";

const RATE = 44100, SECONDS = 2;

// RBJ biquad, run over a buffer: the band split, done after rendering.
function biquad(data, type, f, q = 0.707) {
  const w = 2 * Math.PI * f / RATE, a = Math.sin(w) / (2 * q), c = Math.cos(w);
  const [b0, b1, b2] = type === "lowpass" ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : [(1 + c) / 2, -(1 + c), (1 + c) / 2];
  const a0 = 1 + a, a1 = -2 * c, a2 = 1 - a, out = new Float32Array(data.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < data.length; i++) {
    const x = data[i], y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    out[i] = y; x2 = x1; x1 = x; y2 = y1; y1 = y;
  }
  return out;
}
const rms = (d) => { let s = 0; for (const x of d) s += x * x; return Math.sqrt(s / d.length); };

export async function measureRecipe(name, opts = {}, { rapid = 0, muffle = 0, textures = {} } = {}) {
  const ctx = new OfflineAudioContext(1, RATE * SECONDS, RATE);
  const out = ctx.createGain();
  out.gain.value = SFX_GAIN;
  out.connect(ctx.destination);
  const chain = createChain(ctx, out, null);
  if (muffle) chain.setMuffle(muffle, 0.01);
  const r = createRenderer(ctx, chain);
  r.textures = textures; // decoded clips play in any context; without them the synth fallback is measured
  const times = rapid > 0 ? Array.from({ length: Math.floor(SECONDS * rapid * 0.75) }, (_, i) => i / rapid) : [0];
  for (const t of times) r.play(RECIPES[name](opts, Math.random), t + 0.01);
  const data = (await ctx.startRendering()).getChannelData(0);
  let peak = 0;
  for (const x of data) peak = Math.max(peak, Math.abs(x));
  const all = rms(data), low = rms(biquad(data, "lowpass", 150)), high = rms(biquad(data, "highpass", 2000));
  const phone = rms(biquad(biquad(data, "highpass", 150), "lowpass", 2000));
  const energy = low ** 2 + phone ** 2 + high ** 2 || 1;
  return { name, peak, rms: all, lowShare: low ** 2 / energy, phoneShare: phone ** 2 / energy, highShare: high ** 2 / energy };
}
