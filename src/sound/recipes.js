// One recipe per sound: (opts, rng) -> voices, built from src/sound/blocks.js (docs/2026-12-06-sound-direction.md §6).
// Peaks here are before audio.js's SFX_GAIN and the chain's compressor; tune them with the measure table on sound-test.html.
import { thump, click, bubbles, fizz, ring, groan, ping, whoosh, tone, must, sample } from "./blocks.js";

// Pitch carries information in a few sounds; these stay in step with audio.js's exported helpers.
const RUSH_STEP = 2, RUSH_TOP = 8;
export const rushPitch = (link) => 520 * 2 ** (Math.min(Math.max(0, link ?? 0), RUSH_TOP) * RUSH_STEP / 12);
export const chainPitch = (stage) => 440 * 2 ** (Math.max(0, stage ?? 0) * 3 / 12);

// Voice budgets (plan: docs/superpowers/plans/2026-12-06-sound-system.md): the signature blast may spend the most.
export const BUDGET = { boom: 14, layerBreak: 17, "cue.entrance": 17, "cue.kill": 16, "shot.sniper": 11, "shot.shotgun": 9, "shot.pistol": 7, hit: 5, crit: 5, kill: 5, hurt: 5 }; // layerBreak and cue.entrance +1 for the boss screech and scream (2026-12-07)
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
const noise = (v) => ({ kind: "noise", filter: "bandpass", q: 1, at: 0, attack: 0.002, bus: "water", tag: "noise", pri: 1, ...v });
// Metal giving way: a resonant band-passed noise sliding down.
const tear = (v) => noise({ filter: "bandpass", freq: 2400, to: 700, q: 3, dur: 0.2, peak: 0.09, tag: "tear", ...v });
// Water boiling up after a big displacement.
const rush = (v) => noise({ filter: "lowpass", freq: 900, to: 220, q: 0.8, dur: 0.6, peak: 0.1, attack: 0.05, tag: "rush", ...v });
// Gas escaping a seal.
const hiss = (v) => noise({ filter: "highpass", freq: 3000, to: 1200, q: 0.7, dur: 0.4, peak: 0.05, attack: 0.01, tag: "hiss", ...v });

const PROPS = {
  plate: (rng) => [[tone({ wave: "sawtooth", from: 280, to: 48, dur: 0.2, peak: 0.06 })], ring({ pitch: 320, dur: 0.5, gain: 0.5 }, rng), bubbles({ count: 2, size: 0.5, spread: 0.2 }, rng)],
  crystal: (rng) => [click({ bright: 1, gain: 0.3 }, rng), [tone({ wave: "triangle", from: 960, to: 340, dur: 0.2, peak: 0.06 })], fizz({ dur: 0.2, freq: 5000 }, rng)],
  sac: (rng) => [[tone({ from: 180, to: 70, dur: 0.14, peak: 0.1 })], bubbles({ count: 5, size: 0.5, spread: 0.2, gain: 0.8 }, rng)],
};
const crunch = (rng) => [[noise({ freq: 900, to: 300, q: 2, dur: 0.12, peak: 0.07, tag: "crunch" }), tone({ wave: "square", from: 180, to: 55, dur: 0.14, peak: 0.04 })],
  bubbles({ count: 3, size: 0.4, spread: 0.2, gain: 0.6 }, rng)];

// Scales a whole recipe: the ambient and arrival sounds are set by ear against the measure table, under the fight.
const scale = (voices, k) => voices.map((v) => ({ ...v, peak: v.peak * k, ...(v.fallback ? { fallback: scale(v.fallback, k) } : {}) }));
const genericKill = (rng) => [click({ bright: 0.5, gain: 0.3 }, rng), thump({ size: 0.25, gain: 0.18 }, rng),
  bubbles({ count: 1, size: 0.4, gain: 0.5 }, rng)];

export const RECIPES = {
  // The signature sound: a chest-deep pressure thump, the water boiling, cavitation crackle, then the hull rings.
  boom: ({ size = 1 } = {}, rng) => [
    thump({ size, gain: 0.42 }, rng),
    [{ kind: "noise", filter: "lowpass", freq: 900, to: 220, q: 0.8, at: 0.02, dur: 0.55 + 0.25 * size, peak: 0.1, attack: 0.05, bus: "water", tag: "rush", pri: 1 }],
    [sample("bubbles-rush", bubbles({ count: 4, size: 0.7, spread: 0.45, at: 0.04, gain: 0.6 }, rng), {}, rng)],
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

  // A crit has its own voice (Hades, Dead Cells give it a distinct layer): a sharp metal strike in the water over a low punch,
  // louder than a hit, and still bubbles, never a chime (rule 4).
  crit: (_, rng) => [...click({ bright: 1, gain: 0.45 }, rng), sample("metal-strike", [noise({ freq: 1800, q: 6, dur: 0.06, peak: 0.08, tag: "knock" })], { gain: 2, dur: 0.22, rate: 1.7 }, rng),
    tone({ from: 160, to: 55, dur: 0.14, peak: 0.2 }), sample("bubbles-small", bubbles({ count: 4, size: 0.3, spread: 0.08, gain: 0.8 }, rng), { gain: 0.6, dur: 0.35 }, rng)],

  kill: ({ type } = {}, rng) => (KILLS[type] ?? genericKill)(rng).flat(),

  // Inside the helmet: a dull impact on the glass, a short gasp, a few bubbles escaping. Never dropped.
  hurt: (_, rng) => must([
    thump({ size: 0.35, bus: "suit", gain: 0.35 }, rng),
    [{ kind: "noise", filter: "bandpass", freq: 700, to: 1100, q: 1.2, at: 0.05, dur: 0.22, peak: 0.08, attack: 0.06, bus: "suit", tag: "gasp", pri: 2 }],
    bubbles({ count: 1, size: 0.5, at: 0.08, gain: 0.5 }, rng),
  ].flat()),

  // --- Shots: each keeps the readable click in the suit. ---
  "shot.rifle": (_, rng) => [click({ bright: 0.7, gain: 0.3 }, rng), [tone({ from: 340, to: 180, dur: 0.045, peak: 0.06 })],
    bubbles({ count: 1, size: 0.2, gain: 0.3 }, rng)].flat(),
  // Heavy guns carry low end and a pressure blast (Doom 2016, Enter the Gungeon; Mathew 2026-12-07: shotgun and sniper should feel powerful).
  "shot.shotgun": (_, rng) => [click({ bright: 0.4, gain: 0.45 }, rng), thump({ size: 0.45, gain: 0.24 }, rng),
    [rush({ freq: 1400, to: 300, dur: 0.18, peak: 0.08, attack: 0.003 }), tone({ wave: "triangle", from: 300, to: 200, dur: 0.08, peak: 0.06 })],
    bubbles({ count: 3, size: 0.45, spread: 0.12, gain: 0.7 }, rng)].flat(),
  // A deep pressure crack with a cavitation trail; the bolt (lift-and-pull, push-and-lock) stays dry in the suit.
  "shot.sniper": ({ bolt } = {}, rng) => [click({ bright: 1, gain: 0.55 }, rng), thump({ size: 0.6, gain: 0.42 }, rng),
    [tone({ wave: "sawtooth", from: 900, to: 90, dur: 0.16, peak: 0.07 })], fizz({ dur: 0.25, gain: 0.8 }, rng),
    [sample("bubbles-rush", bubbles({ count: 2, size: 0.5, spread: 0.3, at: 0.05, gain: 0.4 }, rng), { gain: 0.5, dur: 0.6 }, rng)],
    bolt ? [click({ bright: 0.8, gain: 0.25, at: bolt.at }, rng), click({ bright: 0.6, gain: 0.3, at: bolt.at + bolt.dur * 0.75 }, rng)] : []].flat(2),
  // Burst (Mathew 2026-11-12): the first round lands heavier, the rest are light quick pops; an empty cell clacks out and the next clicks in.
  "shot.pistol": ({ burst } = {}, rng) => {
    const first = (burst?.n ?? 1) <= 1, wob = 1 + 0.05 * Math.sin((burst?.n ?? 0) * 2.4);
    const round = first
      ? [click({ bright: 0.8, gain: 0.35 }, rng), [tone({ wave: "square", from: 170, to: 55, dur: 0.07, peak: 0.04 })], bubbles({ count: 1, size: 0.3, gain: 0.4 }, rng)]
      : [click({ bright: 0.9, gain: 0.18 }, rng), [tone({ from: 480 * wob, to: 220, dur: 0.03, peak: 0.03 })], bubbles({ count: 1, size: 0.2, gain: 0.2 }, rng)];
    const reload = burst?.reload > 0.5 ? [click({ bright: 0.3, gain: 0.15, at: 0.12 }, rng), click({ bright: 0.6, gain: 0.18, at: burst.reload - 0.12 }, rng)] : [];
    return [...round, ...reload].flat();
  },

  // --- Movement and combat moments. ---
  dash: (_, rng) => [whoosh({ dur: 0.25, from: 250, to: 1200, gain: 0.8 }, rng), bubbles({ count: 4, size: 0.4, spread: 0.25, gain: 0.5 }, rng)].flat(),
  // Bloodrush: a slicing cavitation that climbs a step per link, so a long chain is heard climbing.
  rushCut: ({ link } = {}, rng) => {
    const f = rushPitch(link);
    return [[tone({ wave: "sawtooth", from: f, to: f * 0.6, dur: 0.08, peak: 0.05, bus: "suit" })], fizz({ dur: 0.1, freq: f * 4, gain: 0.8 }, rng)].flat();
  },
  chainUp: ({ stage } = {}, rng) => [ping({ pitch: chainPitch(stage) * 2, gain: 0.7 }, rng), bubbles({ count: 2, size: 0.3, gain: 0.4 }, rng)].flat(),
  chainBreak: (_, rng) => [[tone({ wave: "square", from: 520, to: 90, dur: 0.2, peak: 0.06, bus: "suit" }), hiss({ freq: 4000, dur: 0.4, peak: 0.05 })],
    bubbles({ count: 3, size: 0.4, spread: 0.3, gain: 0.6 }, rng)].flat(),
  // A boss layer shatters: the body, the plating tearing, the water boiling, a long hull ring.
  layerBreak: (_, rng) => must([thump({ size: 1, gain: 0.4 }, rng), [tear({ freq: 1800, to: 600, q: 4, dur: 0.35, peak: 0.08 })],
    bubbles({ count: 6, size: 0.8, spread: 0.6 }, rng), ring({ pitch: 95, dur: 1.8, gain: 0.9 }, rng), fizz({ dur: 0.3 }, rng),
    [sample("boss-screech", [tone({ wave: "sawtooth", from: 600, to: 220, at: 0.05, dur: 0.8, peak: 0.04, attack: 0.05 })], { gain: 3, dur: 1.5 }, rng)]].flat()),

  // --- The lab answering. ---
  podWarn: (_, rng) => [groan({ pitch: 62, dur: 0.6, gain: 1.2 }, rng), bubbles({ count: 2, size: 0.6, spread: 0.4, gain: 0.4 }, rng)].flat(),
  podLand: (_, rng) => [thump({ size: 0.8, gain: 0.35 }, rng), ring({ pitch: 110, gain: 0.8 }, rng), bubbles({ count: 2, size: 0.8, spread: 0.3 }, rng)].flat(),
  grateThud: (_, rng) => [thump({ size: 0.45, gain: 0.25 }, rng), [noise({ freq: 600, q: 4, dur: 0.07, peak: 0.1, bus: "lab", tag: "knock" })],
    bubbles({ count: 1, size: 0.6, gain: 0.4 }, rng)].flat(),
  grateBurst: (_, rng) => [[tear({ peak: 0.06 })], bubbles({ count: 4, size: 0.5, spread: 0.3 }, rng), ring({ pitch: 260, dur: 0.6, gain: 0.5 }, rng)].flat(),
  prop: ({ type } = {}, rng) => (PROPS[type] ?? crunch)(rng).flat(),

  // --- Moment cues: always sound. Rewards are the lab's machinery, never a jingle (Mathew 2026-11-09). ---
  "cue.clear": (_, rng) => must([thump({ size: 0.4, gain: 0.22 }, rng), [sample("hiss", [hiss({ at: 0.1, dur: 0.55 })], { attack: 0.05 }, rng)], groan({ pitch: 82, dur: 0.8, gain: 0.5, at: 0.12 }, rng)].flat()),
  "cue.pick": (_, rng) => must([click({ bright: 0.9, gain: 0.25 }, rng), [tone({ wave: "triangle", from: 150, to: 70, at: 0.03, dur: 0.12, peak: 0.1 })],
    bubbles({ count: 1, size: 0.8, at: 0.05, gain: 0.5 }, rng)].flat()),
  "cue.level": (_, rng) => must([click({ bright: 0.5, gain: 0.2 }, rng), click({ bright: 0.5, gain: 0.17, at: 0.09 }, rng),
    ping({ pitch: 660, echo: false, at: 0.16, gain: 0.5 }, rng), bubbles({ count: 1, size: 0.8, at: 0.2, gain: 0.3 }, rng)].flat()),
  // The boss winding up: a groan rising through the water.
  "cue.tell": (_, rng) => must([[tone({ wave: "sawtooth", from: 110, to: 220, dur: 0.3, peak: 0.06 }), tone({ wave: "triangle", from: 220, to: 440, dur: 0.28, peak: 0.04 })],
    fizz({ dur: 0.3, freq: 1800, gain: 0.6 }, rng)].flat()),
  // The last heart: your own heartbeat inside the suit.
  "cue.beat": (_, rng) => must([thump({ size: 0.2, bus: "suit", gain: 0.3 }, rng), thump({ size: 0.2, bus: "suit", gain: 0.2, at: 0.16 }, rng)].flat()),
  // 2 s, in step with draw.js drawBossWarning: the hull groans, the suit klaxon sounds twice.
  "cue.warning": (_, rng) => must([groan({ pitch: 55, dur: 2, gain: 1.2 }, rng),
    [tone({ wave: "sawtooth", from: 392, to: 330, dur: 0.45, peak: 0.04, bus: "suit" }), tone({ wave: "sawtooth", from: 392, to: 330, at: 1, dur: 0.45, peak: 0.04, bus: "suit" })],
    bubbles({ count: 2, size: 0.7, spread: 1.5, gain: 0.4 }, rng)].flat()),
  // Something enormous arrives: displacement, a long boil, the room ringing.
  "cue.entrance": (_, rng) => must([thump({ size: 1, gain: 0.45 }, rng), [rush({ freq: 700, to: 150, dur: 1.2, peak: 0.12 })],
    bubbles({ count: 6, size: 0.8, spread: 0.8 }, rng), ring({ pitch: 80, dur: 2.2, gain: 1 }, rng), fizz({ dur: 0.4 }, rng),
    [sample("boss-scream", [tone({ wave: "sawtooth", from: 140, to: 70, at: 0.2, dur: 1.2, peak: 0.05, attack: 0.1 })], { gain: 3 }, rng)]].flat()),
  // The boss fight's pulse: a slow pressure heartbeat in the water (speeds up per layer broken, audio.js drumSeconds).
  "cue.drum": (_, rng) => must([thump({ size: 0.5, gain: 0.18 }, rng), thump({ size: 0.5, gain: 0.11, at: 0.5 }, rng)].flat()),
  // 2.5 s, in step with draw.js killBeat: the impact, the body bursting (about 1.1 s in), silence, the stamp (about 1.75 s in).
  "cue.kill": (_, rng) => must([thump({ size: 1, gain: 0.45 }, rng), ring({ pitch: 90, dur: 1.2 }, rng),
    bubbles({ count: 6, size: 0.8, spread: 0.6, at: 1.12 }, rng), [sample("power-down", [tone({ wave: "sawtooth", from: 400, to: 40, at: 0.2, dur: 1.2, peak: 0.04 })], { gain: 2.5, dur: 1.5 }, rng),
    rush({ at: 1.12, dur: 0.9, peak: 0.12 }),
    tone({ wave: "square", from: 90, to: 55, at: 1.75, dur: 0.12, peak: 0.1, bus: "suit" })]].flat()),

  // --- The suit computer: dry, close, always heard. ---
  "ui.press": (_, rng) => must([click({ bright: 0.9, gain: 0.2 }, rng), [tone({ wave: "square", from: 1400, to: 900, dur: 0.025, peak: 0.02, bus: "suit" })]].flat()),
  "ui.open": () => must([tone({ from: 300, to: 620, dur: 0.09, peak: 0.05, bus: "suit" }), tone({ from: 620, to: 610, at: 0.07, dur: 0.08, peak: 0.02, bus: "suit" })]),
  "ui.close": () => must([tone({ from: 560, to: 260, dur: 0.08, peak: 0.05, bus: "suit" }), tone({ from: 260, to: 255, at: 0.06, dur: 0.08, peak: 0.02, bus: "suit" })]),
  "ui.page": (_, rng) => must([click({ bright: 0.7, gain: 0.12 }, rng), click({ bright: 0.6, gain: 0.1, at: 0.03 }, rng)].flat()),
  "ui.tick": (_, rng) => must([click({ bright: 0.9, gain: 0.12 }, rng), [tone({ wave: "square", from: 1900, dur: 0.018, peak: 0.015, bus: "suit" })]].flat()),
  "ui.clunk": (_, rng) => must([[tone({ wave: "square", from: 120, to: 48, dur: 0.12, peak: 0.08, bus: "suit" })], click({ bright: 0.3, gain: 0.3 }, rng),
    [tone({ wave: "triangle", from: 900, to: 400, at: 0.2, dur: 0.05, peak: 0.02, bus: "suit" })]].flat()),
  // The one sound outside the water: a stamp on your clipboard.
  stamp: (_, rng) => must([[tone({ wave: "square", from: 95, to: 42, dur: 0.11, peak: 0.1, bus: "suit" })], click({ bright: 0.2, gain: 0.42 }, rng)].flat()),
  "ui.stamp": (o, rng) => RECIPES.stamp(o, rng),
  // Draft reel, result and tally: dry ticks rising with progress; a lock clicks and pings a fourth higher per card.
  reelTick: ({ progress = 0, locked = false } = {}, rng) => {
    const p = Math.max(0, Math.min(1, progress)), f = locked ? 1320 : 330 + 550 * p;
    return must([click({ bright: 0.6, gain: 0.15 }, rng), [tone({ from: f, dur: locked ? 0.09 : 0.035, peak: 0.04, attack: 0.003, bus: "suit" })]].flat());
  },
  reelLock: ({ index = 0 } = {}, rng) => must([[tone({ wave: "triangle", from: 150, to: 55, dur: 0.16, peak: 0.1, bus: "suit" })],
    ping({ pitch: 880 * 2 ** (5 * Math.max(0, index | 0) / 12), echo: false, gain: 0.4 }, rng)].flat()),
  // The suit computer speaking: a two-tone sonar confirm, or a dull buzz.
  word: ({ tone: t = "strong" } = {}, rng) => must(t === "strong"
    ? [ping({ pitch: 660, echo: false, gain: 0.6 }, rng), ping({ pitch: 990, echo: false, at: 0.06, gain: 0.7 }, rng)].flat()
    : [[tone({ wave: "square", from: 160, to: 95, dur: 0.09, peak: 0.07, bus: "suit" })], click({ bright: 0.3, gain: 0.2 }, rng)].flat()),
  // The Archive's cryo tubes: latch, cryogenic hiss, servo, telemetry ping; and closing: servo down, air, clamp.
  cryoOpen: (_, rng) => must([thump({ size: 0.3, gain: 0.12 }, rng), [hiss({ freq: 3600, to: 3000, at: 0.03, dur: 0.28, peak: 0.04 }),
    tone({ wave: "triangle", from: 480, to: 980, at: 0.06, dur: 0.24, peak: 0.04 })], ping({ pitch: 1320, echo: false, at: 0.24, gain: 0.4 }, rng),
    bubbles({ count: 2, size: 0.5, at: 0.1, gain: 0.5 }, rng)].flat()),
  cryoClose: (_, rng) => must([[tone({ wave: "triangle", from: 920, to: 400, dur: 0.2, peak: 0.05 }), noise({ freq: 2400, q: 1.2, at: 0.08, dur: 0.16, peak: 0.05 })],
    thump({ size: 0.4, at: 0.16, gain: 0.14 }, rng), bubbles({ count: 2, size: 0.5, at: 0.2, gain: 0.5 }, rng)].flat()),
  // The lab around you (src/sound/ambience.js picks when): every part stays under 0.06 so it never covers a fight.
  "amb.hum": (_, rng) => scale([[sample("lab-hum", groan({ pitch: 48 + 10 * rng(), dur: 1.5, gain: 0.7 }, rng), { gain: 1.6, attack: 0.25 }, rng)],
    bubbles({ count: 2, size: 0.8, spread: 0.9, at: 0.6, gain: 0.25 }, rng)].flat(), 0.5),
  "amb.servo": (_, rng) => scale([[sample("servo", [tone({ wave: "triangle", from: 320, to: 540, dur: 0.6, peak: 0.03, attack: 0.05, bus: "lab" }),
    noise({ freq: 1800, q: 4, dur: 0.6, peak: 0.02, attack: 0.05, bus: "lab", tag: "fizz" })], { gain: 2.5, dur: 1.5 }, rng)], bubbles({ count: 1, size: 0.4, at: 0.5, gain: 0.2 }, rng)].flat(), 0.6),
  "amb.door": (_, rng) => scale([[sample("lab-door", [noise({ freq: 500, to: 300, q: 2, dur: 1, peak: 0.035, attack: 0.15, bus: "lab", tag: "hiss" }),
    ...thump({ size: 0.4, at: 0.95, bus: "lab", gain: 0.12 }, rng)], { gain: 2.5, dur: 1.5 }, rng)], bubbles({ count: 2, size: 0.6, spread: 0.4, at: 1, gain: 0.25 }, rng)].flat(), 0.5),
  "amb.vent": (_, rng) => scale([[sample("vent", [hiss({ dur: 0.8, peak: 0.04, bus: "lab" })], { gain: 1.8, dur: 1 }, rng)],
    bubbles({ count: 3, size: 0.4, spread: 0.3, at: 0.1, gain: 0.3 }, rng)].flat(), 0.5),
  "amb.arc": (_, rng) => scale([[sample("arc", fizz({ dur: 0.25, freq: 4000, gain: 0.5 }, rng), { gain: 1, dur: 0.5 }, rng)],
    [tone({ wave: "square", from: 120, dur: 0.3, peak: 0.02, bus: "lab" })]].flat(), 0.6),
  "amb.drip": (_, rng) => [[sample("drip", [...bubbles({ count: 1, size: 0.3, at: 0.02, gain: 0.25 }, rng),
    tone({ from: 1100 + 500 * rng(), to: 1900, dur: 0.04, peak: 0.045, bus: "lab" })], { bus: "lab", gain: 2, dur: 0.33 }, rng)], ring({ pitch: 820 + 200 * rng(), dur: 0.5, gain: 0.25 }, rng)].flat(),
  "amb.clank": (_, rng) => [thump({ size: 0.3, bus: "lab", gain: 0.1 }, rng), [sample("metal-strike", [noise({ freq: 800, q: 5, dur: 0.05, peak: 0.05, bus: "lab", tag: "knock" }),
    ...ring({ pitch: 130 + 70 * rng(), dur: 1.4, gain: 0.4 }, rng)], { gain: 2.5 }, rng)]].flat(),
  // The diver's breathing, rationed (rule 8): air in and out inside the helmet, the regulator's bubbles outside it.
  "breath.calm": (_, rng) => scale([
    sample("breath-in", [noise({ freq: 600, to: 1100, q: 0.8, dur: 0.9, peak: 0.05, attack: 0.45, bus: "suit", tag: "breath" })], { attack: 0.3, gain: 1.2 }, rng),
    sample("breath-out", [noise({ freq: 900, to: 480, q: 0.8, at: 1.1, dur: 1.0, peak: 0.04, attack: 0.2, bus: "suit", tag: "breath" })], { attack: 0.1, gain: 1.2 }, rng),
    sample("bubbles-mid", bubbles({ count: 4, size: 0.6, spread: 0.5, at: 1.2, gain: 0.5 }, rng), { gain: 1.2 }, rng)], 0.35),
  "breath.strained": (_, rng) => scale([
    sample("breath-strained", [noise({ freq: 800, to: 1500, q: 0.9, dur: 0.45, peak: 0.07, attack: 0.2, bus: "suit", tag: "breath" }),
      noise({ freq: 1200, to: 520, q: 0.9, at: 0.5, dur: 0.5, peak: 0.06, attack: 0.08, bus: "suit", tag: "breath" })], { attack: 0.1, gain: 1.1 }, rng),
    sample("bubbles-small", bubbles({ count: 3, size: 0.5, spread: 0.3, at: 0.55, gain: 0.5 }, rng), { gain: 1.1 }, rng)], 0.4),
  // Each enemy kind announces itself once as it arrives (spawnVoices): chitter, gurgle, inflating creak, a hum.
  "spawn.swarmer": (_, rng) => scale([sample("swarmer", [0, 0.05, 0.11].map((at) => noise({ freq: 2600 + 1400 * rng(), q: 8, at, dur: 0.025, peak: 0.06, attack: 0.001, tag: "chitter" }))
    .concat(tone({ wave: "triangle", from: 700, to: 520, dur: 0.12, peak: 0.025 })), { gain: 1.6, dur: 1.4 }, rng), ...bubbles({ count: 1, size: 0.3, at: 0.08, gain: 0.3 }, rng)], 0.7),
  "spawn.spitter": (_, rng) => scale([tone({ from: 120, to: 210, dur: 0.22, peak: 0.06, attack: 0.03 }),
    ...bubbles({ count: 5, size: 0.7, spread: 0.25, gain: 0.6 }, rng)], 0.45),
  "spawn.puffer": (_, rng) => scale([sample("puffer", [tone({ wave: "sawtooth", from: 90, to: 140, dur: 0.4, peak: 0.035, attack: 0.3 }),
    noise({ freq: 400, to: 900, q: 6, dur: 0.4, peak: 0.04, attack: 0.3, tag: "creak" })], { gain: 2, dur: 0.95 }, rng), ...bubbles({ count: 2, size: 0.6, at: 0.35, gain: 0.5 }, rng)], 0.4),
  "spawn.eel": (_, rng) => scale([sample("eel", [tone({ wave: "sawtooth", from: 60, dur: 0.5, peak: 0.04, attack: 0.1 }), tone({ wave: "sawtooth", from: 61, dur: 0.5, peak: 0.04, attack: 0.1 }),
    tone({ wave: "triangle", from: 240, dur: 0.45, peak: 0.04, attack: 0.1 })], { gain: 2, dur: 1.2 }, rng), ...fizz({ dur: 0.4, gain: 0.6 }, rng)], 0.5),
  // Enemies attacking: a spitter's shot leaves with a wet bark, a lunge winds up with a shout (main.js throttles both).
  "enemy.spit": (_, rng) => scale([tone({ from: 260, to: 140, dur: 0.12, peak: 0.06 }),
    ...bubbles({ count: 2, size: 0.4, spread: 0.1, gain: 0.5 }, rng)], 0.5),
  "enemy.lunge": (_, rng) => scale([sample("creature-attack", [tone({ wave: "sawtooth", from: 180, to: 420, dur: 0.25, peak: 0.06, attack: 0.03 })], { gain: 1.1, dur: 0.47 }, rng),
    ...bubbles({ count: 2, size: 0.5, spread: 0.15, at: 0.1, gain: 0.4 }, rng)], 0.6),
  // A boss is in the room: a slow pressure pulse every 2 s while it lives, felt under the music.
  "boss.presence": (_, rng) => scale([[tone({ from: 38, dur: 1.6, peak: 0.06, attack: 0.4 }), tone({ wave: "triangle", from: 152, to: 148, dur: 1.4, peak: 0.035, attack: 0.4 })],
    groan({ pitch: 38, dur: 1.6, gain: 0.5 }, rng), bubbles({ count: 1, size: 0.9, at: 0.7, gain: 0.25 }, rng)].flat(), 0.33),
};
