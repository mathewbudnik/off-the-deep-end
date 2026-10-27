// Daily content: the same lab pool, shop offers and reroll results for everyone on a given day.
//
// Day = { key, seedKey, labPool: id[12], draft: id[3], shops: id[3][FINAL_TIER-1], mythicPreview: id }
//   draft    : the opening 3-card draft, one id per DRAFT_BRANCHES branch, in order [element, kinetic, defense].
//   key      : the local date key the player sees (YYYY-MM-DD).
//   seedKey  : the key actually used for seeding. Equals key unless the no-dud rule rerolled the day
//              (then key + "#" + k for the first k that passes).
//
// Tier weights (relative odds per offer). Shop index i (0-based, offered after tier i+1) interpolates
// linearly from SHOP_FIRST to SHOP_LAST, so later shops favour rarer augments. Task 12 may tune these.
//   shop 1 (first):  common 6, rare 3,   prismatic 1,   mythic 0.3
//   shop last:       common 2, rare 4,   prismatic 3,   mythic 1.5
import { AUGMENTS, TIERS } from "./augments.js";
import { rngFor, pick, shuffle } from "./rng.js";
import { reachableReactions } from "./reactions.js";
import { FINAL_TIER, pickType } from "./waves.js";

const SHOP_FIRST = { common: 6, rare: 3, prismatic: 1, mythic: 0.3 };
const SHOP_LAST = { common: 2, rare: 4, prismatic: 3, mythic: 1.5 };
const SHOP_COUNT = FINAL_TIER - 1;
const LAB_SPLIT = { common: 5, rare: 4, prismatic: 2, mythic: 1 };
const MAX_REROLLS = 50;
// Opening draft branches: Offer A primary element, Offer B kinetic / crowd control, Offer C defense / mobility.
export const DRAFT_BRANCHES = [
  ["smoldering-spit", "daisy-zapper", "frostbite-fang"],
  ["needle-nose", "boing-bullets", "pocket-boom"],
  ["jet-heels", "fizzy-legs", "beefcake-gland", "spare-guts"],
];

const idsOf = (tier) => AUGMENTS.filter((a) => a.tier === tier).map((a) => a.id);

// Weights for shop index i (0-based). Interpolated linearly across the day's shops.
function weightsFor(i) {
  const f = SHOP_COUNT > 1 ? i / (SHOP_COUNT - 1) : 0;
  const w = {};
  for (const t of TIERS) w[t] = SHOP_FIRST[t] + (SHOP_LAST[t] - SHOP_FIRST[t]) * f;
  return w;
}

// Three distinct offers drawn with tier weights `weights`.
function offersFrom(rng, weights) {
  const out = [];
  while (out.length < 3) {
    const tier = pickType(rng, weights);
    const id = pick(rng, idsOf(tier));
    if (!out.includes(id)) out.push(id);
  }
  return out;
}

// Not offersFrom: that one loops until 3 distinct and would hang on empty rarities; keeping it untouched keeps shop streams unchanged.
// Up to 3 distinct ids from `valid`, drawn by rarity weight. Rarities with no ids left are skipped, so it cannot hang;
// it returns fewer than 3 when `valid` runs out.
function safeOffers(rng, weights, valid) {
  const out = [];
  while (out.length < 3) {
    const left = {};
    for (const t of TIERS) if (idsOf(t).some((id) => valid(id) && !out.includes(id))) left[t] = weights[t];
    if (!Object.keys(left).length) break;
    const id = pick(rng, idsOf(pickType(rng, left)).filter((x) => valid(x) && !out.includes(x)));
    out.push(id);
  }
  return out;
}

function buildContent(seedKey) {
  const labRng = rngFor(seedKey, "lab");
  const labPool = [];
  for (const tier of TIERS) {
    labPool.push(...shuffle(labRng, idsOf(tier)).slice(0, LAB_SPLIT[tier]));
  }

  const draftRng = rngFor(seedKey, "draft");
  const draft = DRAFT_BRANCHES.map((branch) => pick(draftRng, branch));

  const shops = [];
  for (let i = 0; i < SHOP_COUNT; i++) {
    shops.push(offersFrom(rngFor(seedKey, "shop" + (i + 1)), weightsFor(i)));
  }

  // Preview a mythic that really appears in a later shop; otherwise any seeded mythic.
  const laterMythics = shops.slice(1).flat().filter((id) => idsOf("mythic").includes(id));
  const previewRng = rngFor(seedKey, "preview");
  const candidates = laterMythics.length ? [...new Set(laterMythics)] : idsOf("mythic");
  const mythicPreview = pick(previewRng, candidates);

  return { labPool, draft, shops, mythicPreview };
}

// Builds the day for `key`, rerolling the seed (key#1, key#2, ...) until at least 2 reactions are reachable.
export function buildDay(key) {
  let content;
  let seedKey = key;
  for (let k = 0; ; k++) {
    seedKey = k === 0 ? key : `${key}#${k}`;
    content = buildContent(seedKey);
    const reach = reachableReactions([...content.labPool, ...content.shops.flat()]);
    if (reach >= 2 || k >= MAX_REROLLS) break;
  }
  return { key, seedKey, ...content };
}

// Shop reroll offers for shop `tier` (1-based: the shop after tier `tier`), reroll number n.
// Uses the same effective seed as buildDay(key) and the same weights as that tier's shop.
export function rerollOffers(key, tier, n) {
  const { seedKey } = buildDay(key);
  return offersFrom(rngFor(seedKey, "reroll" + tier + "#" + n), weightsFor(tier - 1));
}

// Drop-pod offers in regular or endless tier `tier` (1-based): shop-style weights of shop min(tier-1, last), never an id in `exclude`.
export function podOffers(seedKey, tier, exclude = []) {
  return safeOffers(rngFor(seedKey, "pod" + tier), weightsFor(Math.min(tier - 1, SHOP_COUNT - 1)), (id) => !exclude.includes(id));
}

// Endless boss reward number n: last-shop weights, never an augment `owned` (a Map id -> level) already holds at level 3. May return fewer than 3.
export function rewardOffers(seedKey, n, owned) {
  return safeOffers(rngFor(seedKey, "reward" + n), weightsFor(SHOP_COUNT - 1), (id) => (owned.get(id) || 0) < 3);
}
