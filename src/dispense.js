// The DOSE Dispensary's timing (design: docs/2026-11-06-dose-dispensary-design.md §4, §5, §7, §13). Pure: no DOM, no clock.
// An opening is three phases: arrival (scheduled), build (live while the player holds, or scheduled on tap paces), and
// release (scheduled from the final crack to the choice). Every beat is { name, at, dur } in ms from its phase's start.
import { TIERS } from "./augments.js";

export const CLASS_OF = { common: 1, rare: 2, prismatic: 3, mythic: 4 };
export const CLASS_COLOR = { common: "#F4F1E8", rare: "#3EC1FF", prismatic: "#B05CFF", mythic: "#FF9F1A" };
// The machine's shake offset in px on one axis: max px times trauma squared, times the player's screen-shake setting (0 = still).
export const machineShake = (max, trauma, scale = 1, r = Math.random) => Math.round(max * scale * trauma * trauma * (r() * 2 - 1)) || 0;
export const PRESSURE_COLOR = "#9FE8FF"; // DOSE's neutral pressure light: the build never shows the class (§4 beat 3)
export const FAKE_RATE = 1 / 6;

// Starting values from the research timing table; tune by playtest. open[] is BSL-1..3 (BSL-4 runs VAULT instead).
// Every pace is the starter's full sequence, pull-and-hold included, at a shorter scale k (Mathew 2026-11-09: the first roll felt
// great and later ones felt jarring, because the old fast and pod paces dropped the hold for a flick and cut the land, open and
// tell beats to zero, so items popped in). No beat is ever zero; later rolls are quicker, not different. After Balatro, whose
// later hands speed the same animation up rather than skip it. Fast paces merge the three carrier thunks into one.
const CINEMATIC = { hold: true, holdMs: 1350, cracks: [0.33, 0.66], rattle: 400, thunkGap: 180, squash: 120, prompt: 300, build: 0, tell: 250, silence: 200, freeze: 100, burst: 400, shake: 4, land: 250, open: [300, 550, 900], rise: 600, settle: 200, stutter: 250, swap: 600 };
const SCALED = ["rattle", "thunkGap", "prompt", "tell", "silence", "freeze", "burst", "land", "rise", "settle", "stutter", "swap"];
function scaledPace(k, holdMs, { merge = false } = {}) {
  const p = { ...CINEMATIC, holdMs, cracks: [0.5], open: CINEMATIC.open.map((ms) => Math.round(ms * k)), shake: k >= 0.7 ? 3 : 2 };
  for (const key of SCALED) p[key] = Math.round(CINEMATIC[key] * k);
  if (merge) p.thunkGap = 0;
  return p;
}
export const PACES = {
  cinematic: CINEMATIC,
  brisk: scaledPace(0.85, 950),
  standard: scaledPace(0.7, 750),
  fast: scaledPace(0.55, 600, { merge: true }),
  pod: scaledPace(0.5, 500, { merge: true }), // mid-fight: the shortest, but still the whole pull, burst, land and open
};

// The BSL-4 vault: fixed at every pace and never hurried (§5). Every beat stays, at under half its first length (Mathew 2026-11-18: late-game mythics stalled the run at 4.5 s each).
export const VAULT = [["vault_alarm", 200], ["vault_card", 300], ["vault_beep", 100], ["vault_bolts", 250], ["vault_sigh", 100], ["vault_door", 350], ["vault_hush", 100], ["vault_light", 200]];
export const VAULT_RISE = 500;
export const BURST_FREEZE_CAP = 160;

// kind: "starter" | "reel" | "reward" | "pod". depth: the floor just cleared (reels).
export function dispensePace({ kind, depth = 1 }) {
  if (kind === "pod") return "pod";
  if (kind === "reward") return "fast";
  if (kind === "starter" || depth <= 1) return "cinematic";
  if (depth === 2) return "brisk";
  return depth <= 4 ? "standard" : "fast";
}

// Fake-out upgrade (§7): decided before the animation starts, only ever up one class, never on the starter, pods or a common.
export function revealPlan({ tier, kind, rng }) {
  const i = TIERS.indexOf(tier);
  if (i < 1 || kind === "starter" || kind === "pod" || !(rng() < FAKE_RATE)) return { startTier: tier, upgrade: false };
  return { startTier: TIERS[i - 1], upgrade: true };
}

// Tap-to-hurry (§13): never in the first six openings ever, never for a mythic; prismatic after ten.
export function hurryAllowed(tier, views) {
  if (tier === "mythic" || views < 6) return false;
  return tier === "prismatic" ? views >= 10 : true;
}

const seq = (pairs) => { let at = 0; return pairs.filter(([, d]) => d > 0).map(([name, dur]) => { const b = { name, at, dur }; at += dur; return b; }); };
export const phaseLength = (beats) => beats.reduce((m, b) => Math.max(m, b.at + b.dur), 0);

// Rattle, then one thunk per carrier (the fast paces merge them into one), then the prompt delay.
export function arrivalBeats(paceName, carriers = 3) {
  const p = PACES[paceName], n = p.thunkGap > 0 ? carriers : 1;
  const out = [{ name: "rattle", at: 0, dur: p.rattle }];
  for (let i = 0; i < n; i++) out.push({ name: "thunk", at: p.rattle + i * p.thunkGap, dur: p.squash, index: i });
  const end = phaseLength(out);
  if (p.prompt > 0) out.push({ name: "prompt", at: end, dur: p.prompt });
  return out;
}

// Auto build on tap paces: crack beats at their fractions of the build. Hold paces build live (the caller uses p.cracks).
export function buildBeats(paceName) {
  const p = PACES[paceName];
  if (p.hold || p.build <= 0) return [];
  return [{ name: "build", at: 0, dur: p.build }, ...p.cracks.map((f, i) => ({ name: "crack", at: Math.round(f * p.build), dur: 0, index: i }))];
}

// From the final crack to the choice. plan = revealPlan(...); tier = the true (best) class of this delivery.
export function releaseBeats(paceName, tier, plan = { startTier: tier, upgrade: false }) {
  const p = PACES[paceName], cls = CLASS_OF[tier];
  const freeze = Math.min(BURST_FREEZE_CAP, Math.round(p.freeze * (cls >= 3 ? 1.6 : 1))); // Sakurai: stronger hit, longer stop, capped
  const pairs = [["tell", p.tell], ["silence", p.silence], ["freeze", freeze], ["burst", p.burst], ["land", p.land]];
  if (plan.upgrade) pairs.push(["stutter", p.stutter], ["swap", p.swap]);
  if (tier === "mythic") pairs.push(...VAULT, ["rise", VAULT_RISE]);
  else pairs.push(["open", p.open[cls - 1]], ["rise", p.rise]);
  pairs.push(["settle", p.settle]);
  return seq(pairs);
}

// A chained roll (the 2nd+ roll of one floor-end visit, daily cut step 1): no tube, no pull, no burst. Fresh containers drop into the
// cradles, land, open and the cards rise (about 0.8 s at pod pace). "burst" is a 1 ms marker so the containers draw from the start; it
// makes no blast. A mythic gets no swap (null): it keeps its whole vault.
export function swapBeats(paceName, tier) {
  if (tier === "mythic") return null;
  const p = PACES[paceName], cls = CLASS_OF[tier];
  return seq([["burst", 1], ["land", p.land], ["open", p.open[cls - 1]], ["rise", p.rise], ["settle", p.settle]]);
}

// DOSE pulls his own handle (daily cut step 1): on every roll but the day's starter, the handle drops by itself once the machine is
// waiting, unless the player already has a finger on it.
export const autoPulls = ({ autoPull = false, phase, locked = false, grabbed = false }) => !!autoPull && phase === "await" && !locked && !grabbed;

// Hurry jumps to the start of the next beat (never straight to the result); the vault and the upgrade stutter never hurry.
const locked = (b) => b.name.startsWith("vault") || b.name === "stutter";
export function hurryTarget(beats, t) {
  if (beats.some((b) => locked(b) && t >= b.at && t < b.at + b.dur)) return t;
  const next = beats.find((b) => b.at > t);
  return next ? next.at : t;
}
