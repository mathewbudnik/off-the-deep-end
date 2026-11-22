// Contaminated doses (ROADMAP 3.2, docs/2026-11-16-contaminated-doses-design.md; Isaac's devil deals, Hades' Chaos boons): once or twice
// a run one reel card arrives at level 3 for a real cost.
//   DOSE_COSTS              heart: -1 max heart for the rest of the run; dash: no dash on the next depth.
//   doseReels(day)          -> { [reel]: cost }   1 or 2 reels of 2-5, seeded by the day; reel 5 always costs a heart.
//   doseFor(day, n, offers, owned, picks, roll) -> { id, cost } | null   the reel's contaminated card, or null.
import { getAugment } from "./augments.js";
import { rngFor, pick, shuffle } from "./rng.js";

export const DOSE_COSTS = Object.freeze({ heart: "-1 MAX HEART", dash: "NO DASH NEXT DEPTH" });
export const DOSE_LEVEL = 3;
const DOSE_REELS = [2, 3, 4, 5];

export function doseReels(day) {
  const rng = rngFor(day.seedKey ?? day.key, "doses");
  const count = day.rule === "contaminated" ? DOSE_REELS.length : rng() < 0.5 ? 1 : 2; // CONTAMINATED (rules.js): every reel 2-5
  const out = {};
  const all = day.rule === "contaminated"; // every reel's dose stacking -1 max heart ended runs (rule_report 2026-11-21): reels 2-4 cost the dash
  for (const n of shuffle(rng, DOSE_REELS).slice(0, count)) out[n] = n === 5 ? "heart" : all ? "dash" : pick(rng, ["heart", "dash"]);
  return out;
}

export function doseFor(day, n, offers, owned, picks = [], roll = 0, gainOf = () => 1) {
  const cost = doseReels(day)[n];
  if (!cost || day.reelTiers?.[n - 1] === "mythic") return null;
  const ok = offers.filter((id) => getAugment(id)?.tier !== "mythic" && (owned.get(id) || 0) + gainOf(id) < DOSE_LEVEL);
  if (!ok.length) return null;
  return { id: pick(rngFor(day.seedKey ?? day.key, "dose" + n + "|" + picks.join(",") + (roll ? "|r" + roll : "")), ok), cost };
}
