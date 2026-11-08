// DOSE's brain (docs/2026-11-07-dose-bible.md §6): when it speaks, what it says, and how its voice rots with depth.
// Pure: no DOM, no clock. Lines fire only on state changes, with chances, cooldowns (counted in picks taken) and a
// memory of the last 10 lines so nothing repeats soon.
import { DOSE_LINES } from "./ui/dose-lines.js";

// chance: how often the trigger speaks. always: speaks even on fast paces. face: the expression it speaks with.
export const DOSE_TRIGGERS = {
  wake: { chance: 1, face: "happy" },
  dispatch: { chance: 0.6, face: "happy" },
  common: { chance: 0.25, cooldown: 3, face: "wink" },
  rare: { chance: 0.3, cooldown: 3, face: "wink" },
  prismatic: { chance: 0.7, face: "sparkle" },
  mythic: { chance: 1, always: true, face: "alarmed" },
  upgrade: { chance: 1, always: true, face: "suspicious" },
  flush: { chance: 0.8, face: "suspicious" },
  flush3: { chance: 1, always: true, face: "suspicious" },
  idle: { chance: 0.5, face: "sad" },
  taken: { chance: 0.4, cooldown: 2, face: "wink" },
  hurt: { chance: 0.7, cooldown: 2, face: "worried" },
  reward: { chance: 1, face: "happy" },
};
const RECENT = 10, QUIET = 0.3; // fast paces keep DOSE mostly silent: it just chimes

export const createDoseMemory = () => ({ recent: [], cool: {}, picks: 0 });
export const noteTaken = (mem) => { mem.picks++; };

// A line for this trigger, or null when DOSE stays quiet. pace "pod" is always silent.
export function doseLine(trigger, { mem, rng, pace = "standard" }) {
  const t = DOSE_TRIGGERS[trigger], pool = DOSE_LINES[trigger];
  if (!t || !pool || pace === "pod") return null;
  if ((mem.cool[trigger] ?? -1) > mem.picks) return null;
  const chance = t.always || pace !== "fast" ? t.chance : t.chance * QUIET;
  if (!(rng() < chance)) return null;
  const fresh = pool.filter((l) => !mem.recent.includes(l));
  const text = fresh.length ? fresh[Math.floor(rng() * fresh.length)] : pool.reduce((a, b) => (mem.recent.indexOf(a) < mem.recent.indexOf(b) ? a : b));
  mem.recent = [...mem.recent.filter((l) => l !== text), text].slice(-RECENT);
  if (t.cooldown) mem.cool[trigger] = mem.picks + t.cooldown;
  return { text, face: t.face };
}

// Depth bands (§6 decay arc): 0 crisp (depths 1-2), 1 hairline (3-4), 2 failing (5+). health runs 1 at depth 1 to 0 at 6.
export const doseBand = (depth) => (depth <= 2 ? 0 : depth <= 4 ? 1 : 2);
export const stationHealth = (depth) => Math.max(0, Math.min(1, 1 - (depth - 1) / 5));

// The voice rotting: a stutter on band 1, a stutter or a cut-off on band 2. Seeded, so a run reads the same twice.
export function decayLine(text, band, rng) {
  if (band === 0) return text;
  let out = text;
  if (rng() < 0.35) out = out.replace(/\b([A-Za-z])([a-z']{2,})/, "$1-$1$2");
  if (band >= 2 && rng() < 0.5) out = out.slice(0, Math.max(6, Math.ceil(out.length * 0.6))).trimEnd() + "—";
  return out;
}
