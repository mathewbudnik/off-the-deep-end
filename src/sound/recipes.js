// One recipe per sound: (opts, rng) -> voices, built from src/sound/blocks.js (docs/2026-12-06-sound-direction.md §6).
// Peaks here are before audio.js's SFX_GAIN and the chain's compressor; tune them with the measure table on sound-test.html.
import { thump, click, bubbles, fizz, ring, tone, must } from "./blocks.js";

// Voice budgets (plan: docs/superpowers/plans/2026-12-06-sound-system.md): the signature blast may spend the most.
export const BUDGET = { boom: 14, layerBreak: 16, "cue.entrance": 16, "cue.kill": 16, death: 16, "shot.dart": 5, hit: 5, crit: 5, kill: 5, hurt: 5 };
export const voiceBudget = (name) => BUDGET[name] ?? (name.startsWith("shot.") ? 5 : 8);

// Per enemy type: each dies with its own voice, over the same readable click.
const KILLS = {
  swarmer: (rng) => [click({ bright: 0.7, gain: 0.3 }, rng), [tone({ from: 520, to: 300, dur: 0.04, peak: 0.06 })],
    bubbles({ count: 3, size: 0.15, spread: 0.1, gain: 0.5 }, rng)],
  spitter: (rng) => [click({ bright: 0.4, gain: 0.25 }, rng), [tone({ from: 140, to: 420, dur: 0.09, peak: 0.1 })],
    bubbles({ count: 3, size: 0.45, spread: 0.15, gain: 0.6 }, rng)],
  puffer: (rng) => [click({ bright: 0.3, gain: 0.25 }, rng), [tone({ wave: "sawtooth", from: 220, to: 260, dur: 0.08, peak: 0.04 })],
    bubbles({ count: 3, size: 0.6, spread: 0.25, gain: 0.7 }, rng)],
  eel: (rng) => [click({ bright: 0.8, gain: 0.4 }, rng), [tone({ wave: "sawtooth", from: 900, to: 200, dur: 0.14, peak: 0.09 })],
    fizz({ dur: 0.15, gain: 1.2 }, rng)],
};
const genericKill = (rng) => [click({ bright: 0.5, gain: 0.3 }, rng), thump({ size: 0.25, gain: 0.18 }, rng),
  bubbles({ count: 1, size: 0.4, gain: 0.5 }, rng)];

export const RECIPES = {
  // The signature sound: a chest-deep pressure thump, the water boiling, cavitation crackle, then the hull rings.
  boom: ({ size = 1 } = {}, rng) => [
    thump({ size, gain: 0.34 }, rng),
    [{ kind: "noise", filter: "lowpass", freq: 900, to: 220, q: 0.8, at: 0.02, dur: 0.55 + 0.25 * size, peak: 0.1, attack: 0.05, bus: "water", tag: "rush", pri: 1 }],
    bubbles({ count: 4, size: 0.7, spread: 0.45, at: 0.04, gain: 0.6 }, rng),
    fizz({ dur: 0.3, at: 0.02, gain: 0.6 }, rng),
    ring({ pitch: 140, at: 0.05, gain: 0.7 }, rng),
  ].flat(),

  // Fires constantly: a dry trigger click, a soft water "thup", a thin bubble trail. Kept very quiet.
  "shot.dart": (_, rng) => [
    click({ bright: 0.6, gain: 0.25 }, rng),
    [tone({ from: 260, to: 140, dur: 0.05, peak: 0.05 })],
    bubbles({ count: 2, size: 0.2, spread: 0.06, at: 0.01, gain: 0.25 }, rng),
  ].flat(),

  hit: (_, rng) => [click({ bright: 0.4, gain: 0.4 }, rng), thump({ size: 0.1, gain: 0.17 }, rng)].flat(),

  crit: (_, rng) => [click({ bright: 1, gain: 0.4 }, rng), bubbles({ count: 4, size: 0.25, spread: 0.08, gain: 0.7 }, rng)].flat(),

  kill: ({ type } = {}, rng) => (KILLS[type] ?? genericKill)(rng).flat(),

  // Inside the helmet: a dull impact on the glass, a short gasp, a few bubbles escaping. Never dropped.
  hurt: (_, rng) => must([
    thump({ size: 0.35, bus: "suit", gain: 0.35 }, rng),
    [{ kind: "noise", filter: "bandpass", freq: 700, to: 1100, q: 1.2, at: 0.05, dur: 0.22, peak: 0.08, attack: 0.06, bus: "suit", tag: "gasp", pri: 2 }],
    bubbles({ count: 1, size: 0.5, at: 0.08, gain: 0.5 }, rng),
  ].flat()),
};
