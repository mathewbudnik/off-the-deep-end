// Titles and feats (docs/2026-11-09-lab-career-design.md §3). No DOM; not a sim file.
//   rankTitle(level) -> the rank title a Clearance level carries (the visible track).
//   featsFor(result, history, discoveries) -> ids of every feat this dive satisfies. result is game.js finish()'s shape or a
//     storage history record (old records lack stats and cracked, so those feats simply don't match). history includes the dive.
//   featBoard(earned) -> rows for the Career screen: an unearned feat is { earned: false, title: "?" } and nothing else (no hints).
import { AUGMENTS } from "./augments.js";
import { BOSS_LAYERS, bossForDay } from "./bosses.js";
import { AUGMENT_ELEMENT_MAP, ELEMENTS } from "./elements.js";
import { streak } from "./journey.js";
import { REACTIONS } from "./reactions.js";
import { WEAPON_IDS } from "./shots.js";
import { levelFor } from "./career.js";
import { SUITS, getSuit, suitUnlocked } from "./suits.js";

export const RANK_TITLES = [[1, "INTERN"], [5, "LAB TECH"], [10, "FIELD DIVER"], [20, "SENIOR DIVER"], [35, "CONTAINMENT LEAD"], [50, "CHIEF OF THE DEEP"]];
export const rankTitle = (level) => RANK_TITLES.findLast(([at]) => level >= at)[1];

// Thresholds are set from the bots (tools/feat_rates.mjs, 2026-11-10, synergy bot over 180 dives): RUSH ORDER 8%, DEEP END 4% (floor 15 was 28%),
// CATALYST 6% (4 reactions was 69%). BY THE BOOK is the easy one (21%, most clears). STEADY HANDS, UNTOUCHED, PURIST and MINIMALIST are 0% for
// the bots, which always dash, get hit and take every pod: they are for humans and need a human check.
export const RUSH_SECONDS = 185, DEEP_END_TIER = 20, MINIMALIST_ITEMS = 5, CATALYST_REACTIONS = 9, STRAIN_KILLS = 5, PURIST_ITEMS = 3;

const STRAIN_TITLES = { sentinel: "SENTINEL BREAKER", hive_mother: "HIVE BREAKER", prism_core: "PRISM BREAKER", dread_maw: "MAW BREAKER",
  pyroclast: "PYRO BREAKER", vector: "VECTOR BREAKER", rime_stalker: "RIME BREAKER" };
const endlessTier = (r) => r.endless?.tier ?? r.endlessTier ?? 0;
// One element across the build: kinetic items are neutral, and at least PURIST_ITEMS items carry the element.
function oneElement(build) {
  const els = (build ?? []).map((id) => AUGMENT_ELEMENT_MAP[id]).filter((e) => e && e !== ELEMENTS.KINETIC);
  return els.length >= PURIST_ITEMS && new Set(els).size === 1;
}
const strainKills = (history, strain) => history.filter((h) => h.cleared && bossForDay(h.key) === strain).length;
const has = (discoveries, kind) => new Set(discoveries.filter((d) => d.kind === kind).map((d) => d.id));

export const FEATS = [
  { id: "first-file", title: "ON FILE", test: (r) => !!r.cleared },
  { id: "steady-hands", title: "STEADY HANDS", test: (r) => !!r.cleared && r.stats?.dashes === 0 },
  { id: "untouched", title: "UNTOUCHED", test: (r) => !!r.cleared && r.stats?.heartsLost === 0 },
  { id: "by-the-book", title: "BY THE BOOK", test: (r) => !!r.cleared && r.cracked?.length === 3 && r.cracked.every((d) => d != null) },
  { id: "purist", title: "PURIST", test: (r) => !!r.cleared && oneElement(r.build) },
  { id: "minimalist", title: "MINIMALIST", test: (r) => !!r.cleared && (r.build?.length ?? 99) <= MINIMALIST_ITEMS },
  { id: "chain-reaction", title: "CATALYST", test: (r) => (r.reactionIds?.length ?? 0) >= CATALYST_REACTIONS },
  { id: "deep-end", title: "DEEP END", test: (r) => endlessTier(r) >= DEEP_END_TIER },
  { id: "speed-file", title: "RUSH ORDER", test: (r) => !!r.cleared && r.clearTime != null && r.clearTime < RUSH_SECONDS },
  { id: "regular", title: "REGULAR", test: (r, h) => streak(h, r.key) >= 7 },
  { id: "fixture", title: "FIXTURE", test: (r, h) => streak(h, r.key) >= 30 },
  ...Object.keys(BOSS_LAYERS).map((s) => ({ id: `strain-${s}`, title: STRAIN_TITLES[s], test: (r, h) => !!r.cleared && bossForDay(r.key) === s && strainKills(h, s) >= STRAIN_KILLS })),
  { id: "archivist", title: "ARCHIVIST", test: (r, h, d) => REACTIONS.every((x) => has(d, "reaction").has(x.id)) && AUGMENTS.every((a) => a.retired || has(d, "mutation").has(a.id))
      && Object.keys(BOSS_LAYERS).every((s) => has(d, "specimen").has(s)) && WEAPON_IDS.every((g) => has(d, "gun").has(g)) },
];
export const featTitle = (id) => FEATS.find((f) => f.id === id)?.title ?? null;

export const featsFor = (result, history = [], discoveries = []) => FEATS.filter((f) => f.test(result, history, discoveries)).map((f) => f.id);

// earned: { featId: dayKey }.
export const featBoard = (earned = {}) => FEATS.map((f) => (earned[f.id] ? { earned: true, id: f.id, title: f.title, day: earned[f.id] } : { earned: false, title: "?" }));

// What a career of `total` Clearance and `feats` ({ featId: dayKey }) may wear, shared by the client (storage.js) and the board server:
// the level, every rank title reached then every feat title earned, the suits issued, and the worn title and suit
// (`title` / `suit` as asked for when earned, else the current rank title and mint).
export function unlocksFor(total, feats = {}, { title = null, suit = null } = {}) {
  const lv = levelFor(total);
  const titles = [...RANK_TITLES.filter(([at]) => lv.level >= at).map(([, t]) => t), ...Object.keys(feats).map(featTitle).filter(Boolean)];
  const suits = SUITS.filter((s) => suitUnlocked(s, lv.level, feats)).map((s) => s.id);
  return { ...lv, rankTitle: rankTitle(lv.level), titles, suits, title: titles.includes(title) ? title : rankTitle(lv.level), suit: suits.includes(suit) ? getSuit(suit).id : "mint" };
}
