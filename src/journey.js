// Journey derivations (no DOM): streak, stats and calendars from the dive history in storage.
// A record is { key: "YYYY-MM-DD", cleared?, tierReached?, clearTime?, ... } (storage.recordDive). Day keys are calendar keys: arithmetic is UTC on the key string.
import { bossForDay, BOSS_LAYERS } from "./bosses.js";
import { FINAL_TIER } from "./waves.js";
import { msUntilRollover } from "./clock.js";

const DAY = 86400000;
const toMs = (key) => Date.parse(key + "T00:00:00Z");
const toKey = (ms) => new Date(ms).toISOString().slice(0, 10);
const addDays = (key, n) => toKey(toMs(key) + n * DAY);

export const nextKey = (key) => addDays(key, 1);

// Milliseconds to the next midnight US Eastern (boardDayKey in clock.js is the Eastern day).
export function msUntilNextDay(now) {
  return msUntilRollover(now);
}

// Consecutive dived days ending today, or ending yesterday while today is still open; a missed day makes it 0.
export function streak(history, todayKey) {
  const keys = new Set(history.map((r) => r.key));
  let k = keys.has(todayKey) ? todayKey : addDays(todayKey, -1);
  let n = 0;
  while (keys.has(k)) { n++; k = addDays(k, -1); }
  return n;
}

// The 28 days ending today, oldest first. Today not yet dived is "future" (still to come).
export function last28(history, todayKey) {
  const keys = new Set(history.map((r) => r.key));
  return Array.from({ length: 28 }, (_, i) => {
    const k = addDays(todayKey, i - 27);
    return keys.has(k) ? "dived" : k === todayKey ? "future" : "missed";
  });
}

// Where each dive ended. Floor-1 deaths count with floor 2 (the terminal shows floors 2-5).
export function depthCounts(history) {
  const out = { f1: 0, f2: 0, f3: 0, f4: 0, f5: 0, boss: 0, clear: 0 };
  for (const r of history) {
    if (r.cleared) out.clear++;
    else if ((r.tierReached ?? 1) >= FINAL_TIER) out.boss++;
    else out["f" + Math.max(1, r.tierReached ?? 1)]++; // a floor-1 death is FL1, as the autopsy says (polish P9)
  }
  return out;
}

export function specimenRecord(history) {
  const out = Object.fromEntries(Object.keys(BOSS_LAYERS).map((id) => [id, { met: 0, down: 0 }]));
  for (const r of history) {
    const s = out[bossForDay(r.key)];
    s.met++;
    if (r.cleared) s.down++;
  }
  return out;
}

export function totals(history) {
  const dives = history.length;
  const cleared = history.filter((r) => r.cleared);
  const times = cleared.map((r) => r.clearTime).filter((t) => t != null);
  return { dives, clearedPct: dives ? Math.round((100 * cleared.length) / dives) : 0, best: times.length ? Math.min(...times) : null };
}
