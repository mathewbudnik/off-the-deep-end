// Daily content: the same opening draft for everyone on a given day. Reel, pod and reward offers live in offers.js.
//
// Day = { key, seedKey, draft: id[3], reelTiers: tier[5] }
//   draft    : the opening 3-card draft, one id per DRAFT_BRANCHES branch, in order [element, kinetic, defense].
//              It always holds a counter for boss layer 0 (the element card is swapped for one if needed).
//   key      : the local date key the player sees (YYYY-MM-DD).
//   seedKey  : kept for compatibility; equals key.
//   reelTiers: the rarity of every card in reel 1-5 (League Arena style: one rarity per reel, shown on the briefing).
//
// Tier weights (relative odds per offer). Reel index i (0-based, after floor i+1) interpolates
// linearly from SHOP_FIRST to SHOP_LAST, so later reels favour rarer augments. Task 14 may tune these.
//   reel 1 (first):  common 6, rare 3,   prismatic 1,   mythic 0.3
//   reel last:       common 2, rare 4,   prismatic 3,   mythic 1.5
import { AUGMENTS, TIERS, getAugment } from "./augments.js";
import { counterIds, offerable } from "./offers.js";
import { rngFor, pick } from "./rng.js";
import { RULES, ruleForDay } from "./rules.js";
import { FINAL_TIER, pickType } from "./waves.js";
import { raisedTier } from "./doors.js";

const SHOP_FIRST = { common: 6, rare: 3, prismatic: 1, mythic: 0.3 };
const SHOP_LAST = { common: 2, rare: 4, prismatic: 3, mythic: 1.5 };
const SHOP_COUNT = FINAL_TIER - 1;
// Opening draft branches: Offer A primary element, Offer B kinetic / crowd control, Offer C defense / mobility.
export const DRAFT_BRANCHES = [
  ["smoldering-spit", "daisy-zapper", "frostbite-fang"],
  ["needle-nose", "boing-bullets", "pocket-boom"],
  ["bubble-bladder", "beefcake-gland"], // Bubble Bladder absorbed Fizzy Legs (2026-11-22 cut)
];

// Weights for reel index i (0-based). Interpolated linearly across the day's reels.
export function weightsFor(i) {
  const f = SHOP_COUNT > 1 ? i / (SHOP_COUNT - 1) : 0;
  const w = {};
  for (const t of TIERS) w[t] = SHOP_FIRST[t] + (SHOP_LAST[t] - SHOP_FIRST[t]) * f;
  return w;
}

// The opening draft; if it has no counter for boss layer 0, the element card becomes a seeded counter (common ones first).
// A reroll (roll 1, 2, ...) redraws from its own seed without the `skip` cards just shown, where a branch has others to give.
export function buildDraft(key, roll = 0, skip = []) {
  const rng = rngFor(key, roll ? "draft|r" + roll : "draft");
  const fresh = (ids) => { const left = ids.filter((id) => !skip.includes(id)); return left.length ? left : ids; };
  const draft = DRAFT_BRANCHES.map((branch) => pick(rng, fresh(branch)));
  const counters = counterIds(key, 0);
  if (!draft.some((id) => counters.has(id))) {
    const all = fresh([...DRAFT_BRANCHES[0], ...counters].filter((id) => counters.has(id) && offerable(id, new Map()))); // never a payoff before its starter
    const commons = all.filter((id) => getAugment(id).tier === "common");
    draft[0] = pick(rng, commons.length ? commons : all);
  }
  return draft;
}

// Reel i draws its rarity from weightsFor(i), so later reels run rarer. Every day gets at least one
// prismatic-or-better reel (else the last reel becomes prismatic) and at most one mythic (later ones become prismatic).
// Reels 2-4 one rarity up (never past prismatic; a mythic stays): the power the section doors gave (VENTS' rarer reel, FLOODED's pod), given
// back without the door screen when the doors were parked (Mathew 2026-11-22). Measured on the balance test's 540 synergy runs: doors on
// 31.5% clears, median clear 171.75 s; doors off 22.0%, 169.35 s (under the 170 s floor); reels 2-4 up 22.4%, 171.35 s. Provisional.
export const REELS_UP = [1, 2, 3];
export function reelTiers(key) {
  const rng = rngFor(key, "reelTiers");
  const out = Array.from({ length: SHOP_COUNT }, (_, i) => pickType(rng, weightsFor(i)));
  if (!out.some((t) => t === "prismatic" || t === "mythic")) out[SHOP_COUNT - 1] = "prismatic";
  let mythics = 0;
  for (let i = 0; i < out.length; i++) if (out[i] === "mythic" && mythics++) out[i] = "prismatic";
  for (const i of REELS_UP) out[i] = raisedTier(out[i]);
  return out;
}

// Featured items of the day (S7; Slay the Spire's daily modifiers, Balatro's challenge decks): one common, one rare and one
// prismatic, each with no prerequisite, weighted up in every offer and one guaranteed in reel 1. Every other item stays possible.
// The rare one names the day ("Barnacle Orbit day"). Order: [common, rare, prismatic].
export const FEATURED_TIERS = ["common", "rare", "prismatic"];
export function featuredItems(key) {
  const rng = rngFor(key, "featured");
  return FEATURED_TIERS.map((tier) => pick(rng, AUGMENTS.filter((a) => a.tier === tier && !a.retired && !a.requires).map((a) => a.id)));
}
export const featuredOf = (day) => day.featured ?? featuredItems(day.key ?? day.seedKey);
export const dayName = (day) => `${getAugment(featuredOf(day)[1]).name} day`;

// rule: the daily rule (rules.js), drawn from the key; a tool may force one ({ rule: id }) or none ({ rule: null }) to compare rules.
export function buildDay(key, { rule = ruleForDay(key) } = {}) {
  const r = rule ? RULES[rule] : null;
  const tiers = r?.reelUp ? reelTiers(key).map((t) => raisedTier(t, r.reelUp)) : reelTiers(key); // DRY (rules.js): every reel one rarity up
  return { key, seedKey: key, draft: buildDraft(key), reelTiers: tiers, featured: featuredItems(key), rule: r ? rule : null };
}

const FIRST_DIVE = Date.UTC(2026, 9, 27);

// Days since 2026-10-27 plus 1, in UTC like bossForDay.
export function diveNumber(key) {
  return Math.round((new Date(`${key}T00:00:00Z`).getTime() - FIRST_DIVE) / 86400000) + 1;
}
