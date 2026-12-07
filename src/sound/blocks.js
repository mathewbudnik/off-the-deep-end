// The building blocks every Daily Lab sound is assembled from (docs/2026-12-06-sound-direction.md §4).
// Each block is pure: (opts, rng) -> voice specs that src/sound/render.js plays. Shared opts: `at` offsets every voice,
// `gain` scales every peak. Voices carry `tag` (the block's name) and `pri` (0 texture, 1 body, 2 must-play).
// Small phone speakers play almost nothing under ~150 Hz, so every low body also carries a harmonic in 150-500 Hz.

export const BUSES = ["suit", "water", "lab"];

export function isVoice(v) {
  return !!v && ["osc", "noise", "sample"].includes(v.kind) && BUSES.includes(v.bus) && Number.isFinite(v.at) && v.at >= 0
    && v.dur > 0 && Number.isFinite(v.dur) && v.peak > 0 && v.peak <= 1 && [0, 1, 2].includes(v.pri) && typeof v.tag === "string"
    && (v.kind === "osc" ? v.from > 0 : v.kind === "noise" ? v.freq > 0
      : typeof v.name === "string" && v.rate > 0 && Array.isArray(v.fallback) && v.fallback.length > 0 && v.fallback.every(isVoice));
}

// A recorded texture (src/sound/textures.js) standing in for synth voices: one clip played over the span of `fallback`, at its
// loudest peak, on its bus and with its tag, a little faster or slower each time (rule 7). Without the clip, `fallback` plays.
// `dur` lets a clip run longer than the synth it stands in for; `gain` sets the clip against the synth on the measure table.
export function sample(name, fallback, opts = {}, rng = Math.random) {
  const at = Math.min(...fallback.map((v) => v.at)), end = Math.max(...fallback.map((v) => v.at + v.dur));
  return { kind: "sample", name, rate: (opts.rate ?? 1) * (0.92 + 0.16 * rng()), at, dur: opts.dur ?? end - at, attack: opts.attack ?? 0.005,
    peak: Math.min(1, Math.max(...fallback.map((v) => v.peak)) * (opts.gain ?? 1)), bus: opts.bus ?? fallback[0].bus, tag: fallback[0].tag,
    pri: Math.min(...fallback.map((v) => v.pri)), fallback };
}

// A plain oscillator voice (tag "tone"): for the recipes' one-off parts.
export const tone = (v) => ({ kind: "osc", wave: "sine", at: 0, attack: 0.003, bus: "water", tag: "tone", pri: 1, ...v, to: v.to ?? v.from });
export const must = (voices) => voices.map((v) => ({ ...v, pri: 2 }));

const finish = (voices, { at = 0, gain = 1 } = {}, tag, pri = 1) =>
  voices.map((v) => ({ attack: 0.003, ...v, at: (v.at ?? 0) + at, peak: Math.min(1, v.peak * gain), tag, pri }));
const audible = (f) => { let h = f; while (h < 150) h *= 2; return Math.min(h, 500); };

// A pressure pulse: felt more than heard. Bigger is lower and longer.
export function thump(opts = {}, rng = Math.random) {
  const size = opts.size ?? 0.5, bus = opts.bus ?? "water";
  const f = 90 - 50 * size, dur = 0.12 + 0.35 * size, h = audible(f);
  return finish([
    { kind: "osc", wave: "sine", from: f * 1.6, to: f, dur, peak: 0.5, attack: 0.004, bus },
    { kind: "osc", wave: "triangle", from: h * 1.3, to: h * (0.9 + 0.1 * rng()), dur: dur * 0.6, peak: 0.32, attack: 0.003, bus },
    { kind: "noise", filter: "lowpass", freq: 400 - 250 * size, q: 0.7, dur: 0.06 + 0.1 * size, peak: 0.3, attack: 0.002, bus },
  ], opts, "thump");
}

// The sharp transient inside every hit: keeps fights readable through the muffle.
export function click(opts = {}, rng = Math.random) {
  const bright = opts.bright ?? 0.5;
  return finish([{ kind: "noise", filter: "bandpass", freq: (2200 + 2800 * bright) * (0.95 + 0.1 * rng()), q: 1.5,
    dur: 0.012 + 0.008 * (1 - bright), peak: 0.35, attack: 0.001, bus: opts.bus ?? "suit" }], opts, "click");
}

// Minnaert bubbles: short sine chirps that rise as each bubble closes. Bigger bubbles are lower and longer.
export function bubbles(opts = {}, rng = Math.random) {
  const count = Math.max(1, Math.round(opts.count ?? 4)), size = opts.size ?? 0.5, spread = opts.spread ?? 0.15;
  const out = [];
  for (let i = 0; i < count; i++) {
    const f = 300 + 1700 * (1 - size) * (0.6 + 0.8 * rng()), dur = 0.02 + 0.05 * size * (0.7 + 0.6 * rng());
    out.push({ kind: "osc", wave: "sine", from: f, to: f * (1.6 + 0.8 * rng()), at: i === 0 ? 0 : rng() * spread, dur,
      peak: 0.18 * (1 - 0.5 * i / count), attack: 0.001, bus: "water" });
  }
  return finish(out, opts, "bubbles", 0);
}

// Cavitation: a few tiny high crackles scattered across `dur`.
export function fizz(opts = {}, rng = Math.random) {
  const dur = opts.dur ?? 0.25, freq = opts.freq ?? 3500, n = 2 + (rng() < 0.5 ? 1 : 0);
  return finish(Array.from({ length: n }, (_, i) => ({ kind: "noise", filter: "bandpass", freq: freq * (0.8 + 0.6 * rng()), q: 6,
    at: (i / n) * dur * (0.6 + 0.4 * rng()), dur: 0.01 + 0.02 * rng() + dur * 0.15, peak: 0.12, attack: 0.001, bus: "water" })), opts, "fizz", 0);
}

// The hull answering: struck-plate partials, slowly dying, in the metal room.
export function ring(opts = {}, rng = Math.random) {
  const pitch = opts.pitch ?? 180, dur = opts.dur ?? 1.2;
  return finish([[1, 0.12], [2.76, 0.06], [5.4, 0.03]].map(([ratio, peak], i) => ({ kind: "osc", wave: "sine",
    from: pitch * ratio, dur: dur * (1 - 0.25 * i), peak, attack: 0.002, detune: (rng() * 2 - 1) * 8, bus: "lab" })).map((v) => ({ ...v, to: v.from })), opts, "ring");
}

// The hull under load: two detuned low saws sliding down, with an audible harmonic.
export function groan(opts = {}, rng = Math.random) {
  const pitch = opts.pitch ?? 55, dur = opts.dur ?? 1.5, h = audible(pitch * 2);
  return finish([
    { kind: "osc", wave: "sawtooth", from: pitch, to: pitch * 0.85, dur, peak: 0.055, attack: dur * 0.3, bus: "lab" },
    { kind: "osc", wave: "sawtooth", from: pitch * 1.01, to: pitch * 0.86, dur, peak: 0.055, attack: dur * 0.3, detune: rng() * 6, bus: "lab" },
    { kind: "osc", wave: "triangle", from: h, to: h * 0.85, dur: dur * 0.8, peak: 0.07, attack: dur * 0.3, bus: "lab" },
  ], opts, "groan");
}

// The suit computer: a sonar sine, answered by a darker echo out in the water.
export function ping(opts = {}, rng = Math.random) {
  const pitch = opts.pitch ?? 1400, echo = opts.echo ?? true;
  const out = [{ kind: "osc", wave: "sine", from: pitch, to: pitch * (0.995 + 0.01 * rng()), dur: 0.18, peak: 0.12, attack: 0.002, bus: "suit" }];
  if (echo) out.push({ kind: "osc", wave: "sine", from: pitch / 2, to: pitch / 2, at: 0.22, dur: 0.3, peak: 0.12 * 0.35, attack: 0.01, bus: "water" });
  return finish(out, opts, "ping");
}

// Water pushed aside: band-passed noise sweeping across `dur`.
export function whoosh(opts = {}, rng = Math.random) {
  const dur = opts.dur ?? 0.25;
  return finish([{ kind: "noise", filter: "bandpass", freq: (opts.from ?? 300) * (0.9 + 0.2 * rng()), to: opts.to ?? 1400, q: 1.2,
    dur, peak: 0.2, attack: dur * 0.3, bus: "water" }], opts, "whoosh");
}
