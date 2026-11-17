// Offers on the middle path: every reel, pod and reward offer is seeded by the day plus the ordered picks so far,
// so the same day and the same picks always show the same cards, and a different pick changes what comes next.
//   Synergy lean   : slot 0 draws from ids that link to what the player already owns (reaction partner or shared element).
//   Counter guarantee: reels 1-3 always hold an id strong against that floor's boss layer when one is left to offer in the reel's tier.
//   Reel tier      : reel n has the day's rarity day.reelTiers[n-1]. Rarity is power (Hades; Mathew 2026-11-09): a reel offers cards of its
//                    rarity and below (mythic reels only mythics), and a card taken from a higher reel gains the extra levels (offerGain).
import { AUGMENTS, TIERS, getAugment } from "./augments.js";
import { weightsFor, featuredOf } from "./daily.js";
import { AUGMENT_ELEMENT_MAP, ELEMENTS, calculateDamage } from "./elements.js";
import { BOSS_LAYERS, bossForDay } from "./bosses.js";
import { REACTIONS } from "./reactions.js";
import { rngFor, pick, shuffle } from "./rng.js";
import { pickType } from "./waves.js";

const idsOf = (tier) => AUGMENTS.filter((a) => a.tier === tier && !a.retired).map((a) => a.id);
const rank = (tier) => TIERS.indexOf(tier);

// Whether card `id` can appear in a reel of rarity `reelTier`: its own rarity or below; mythics only in mythic reels.
export function fitsReel(id, reelTier) {
  const t = getAugment(id)?.tier;
  if (!t) return false;
  return reelTier === "mythic" ? t === "mythic" : t !== "mythic" && rank(t) <= rank(reelTier);
}

// Levels a card gains when taken from a reel of rarity `reelTier`: 1, plus one per rarity step above the card's own.
export const offerGain = (cardTier, reelTier) =>
  !reelTier || reelTier === "mythic" || cardTier === "mythic" ? 1 : rank(reelTier) - rank(cardTier) >= 2 ? 2 : 1; // one extra level, only two or more rarities down: a one-step gain put synergy over 35% once Scald/Barnacle got status buildup (2026-11-09)
export const reelGain = (day, n, id) => offerGain(getAugment(id)?.tier, typeof n === "number" ? day.reelTiers?.[n - 1] : null);
// A reel card for the screen: shown at the reel's rarity, with the levels taking it gives.
export const reelCard = (day, n, id) => ({ id, tier: (typeof n === "number" && day.reelTiers?.[n - 1]) || getAugment(id).tier, gain: reelGain(day, n, id) });
const level = (owned, id) => owned.get(id) || 0;

// An item with `requires` is offered only once the build owns one of those ids (Hades-style prerequisites), so a status
// payoff never shows up as a dead card before its starter.
// Pairs of sides that never share a build: owning a card on one side shuts the other side's cards out of every offer.
//   Bounce or lasers (Mathew 2026-11-10: both on one gun is chaos).
//   Rewind Rift or Bloodrush (Mathew 2026-11-16: together they stack too many dashes and feel clunky).
export const EXCLUSIVE = [
  [["boing-bullets"], ["needle-nose", "deadeye-stance"]],
  [["rewind-rift"], ["bloodrush"]],
];
const shut = (id, owned) => EXCLUSIVE.some((pair) => pair.some((side, i) => side.includes(id) && pair[1 - i].some((o) => level(owned, o) > 0)));
export function offerable(id, owned) {
  const a = getAugment(id);
  return !!a && !a.retired && !shut(id, owned) && (!a.requires || a.requires.some((r) => level(owned, r) > 0)); // a retired card (R1) is never offered
}

// Ids that complete a reaction with an owned id, or share a non-kinetic element with one. Never an owned level-3 id.
export function linkedIds(owned) {
  const out = new Set();
  for (const [id, lvl] of owned) {
    if (lvl < 1) continue;
    for (const r of REACTIONS) if (r.needs.includes(id)) for (const other of r.needs) if (other !== id) out.add(other);
    for (const pair of EXCLUSIVE) for (const side of pair) if (side.includes(id)) for (const o of side) if (o !== id) out.add(o); // the laser family leans together (playtest 2026-11-12: Deadeye was on 5% of days)
    const el = AUGMENT_ELEMENT_MAP[id];
    if (el && el !== ELEMENTS.KINETIC) for (const a of AUGMENTS) if (AUGMENT_ELEMENT_MAP[a.id] === el) out.add(a.id);
  }
  for (const id of [...out]) if (!getAugment(id) || getAugment(id).retired || level(owned, id) >= 3) out.delete(id);
  return out;
}

// Ids whose element is strong against boss layer `layerIndex` of the day's boss strain.
export function counterIds(dayKey, layerIndex) {
  const layer = BOSS_LAYERS[bossForDay(dayKey)][layerIndex];
  const out = new Set();
  for (const a of AUGMENTS) {
    const el = AUGMENT_ELEMENT_MAP[a.id];
    if (el && !a.retired && calculateDamage(el, layer, 1).isStrong) out.add(a.id);
  }
  return out;
}

// A featured item (S7) is FEATURE_WEIGHT times as likely as each other card of its rarity; rarity odds are unchanged.
export const FEATURE_WEIGHT = 3;

// One id from `pool` (already filtered), rarity chosen by `weights` among the rarities present, then a card of that rarity
// with the day's featured ids weighted up.
function drawOne(rng, weights, pool, featured = []) {
  const left = {};
  for (const t of TIERS) if (pool.some((id) => getAugment(id).tier === t)) left[t] = weights[t];
  if (!Object.keys(left).length) return null;
  const tier = pickType(rng, left);
  const mix = {};
  for (const id of pool) if (getAugment(id).tier === tier) mix[id] = featured.includes(id) ? FEATURE_WEIGHT : 1;
  return pickType(rng, mix);
}

// Up to 3 distinct offers: lean slot first, then weighted draws, then shuffled. `only` limits every slot (and the repair) to one tier.
function build(rng, weights, owned, repair, only = null, skip = [], featured = []) {
  const valid = (id) => offerable(id, owned) && level(owned, id) < 3 && (!only || fitsReel(id, only)) && !skip.includes(id);
  const linked = linkedIds(owned);
  const out = [];
  let lean = null;
  const linkedPool = AUGMENTS.map((a) => a.id).filter((id) => linked.has(id) && valid(id));
  if (linkedPool.length) { lean = drawOne(rng, weights, linkedPool, featured); out.push(lean); }
  while (out.length < 3) {
    const id = drawOne(rng, weights, AUGMENTS.map((a) => a.id).filter((x) => valid(x) && !out.includes(x)), featured);
    if (id == null) break;
    out.push(id);
  }
  const shuffled = shuffle(rng, out);
  return repair ? repair(shuffled, { rng, linked, lean, valid }) : shuffled;
}

// Reel `n` (1-5 between floors, or "e"+k): the 3-card draft after a cleared floor.
// Reroll `roll` (1, 2, ...) redraws it from its own seed, in the same tier, without the `skip` cards just shown.
export function reelOffers(day, picks, n, owned, roll = 0, skip = []) {
  const rng = rngFor(day.seedKey, "reel" + n + "|" + picks.join(",") + (roll ? "|r" + roll : ""));
  const weights = weightsFor(Math.min(typeof n === "number" ? n : 5, 5) - 1);
  const counterLayer = n === 1 || n === 2 || n === 3 ? n - 1 : -1;
  const only = day.reelTiers?.[(typeof n === "number" ? n : 0) - 1] ?? null; // the day's rarity for this reel
  const featured = featuredOf(day);
  return build(rng, weights, owned, counterLayer < 0 ? null : (offers, { rng: r, linked, lean, valid }) => {
    const counters = counterIds(day.key, counterLayer);
    let out = [...offers];
    if (!out.some((id) => counters.has(id))) {
      const pool = [...counters].filter((id) => valid(id) && !out.includes(id));
      if (pool.length) {
        // Replace the last slot that is not linked; failing that, the last slot that is not the lean card.
        let at = -1;
        for (let i = out.length - 1; i >= 0 && at < 0; i--) if (!linked.has(out[i])) at = i;
        for (let i = out.length - 1; i >= 0 && at < 0; i--) if (out[i] !== lean) at = i;
        out[at] = pick(r, pool);
      }
    }
    // Reel 1 always shows one of the day's featured items when one fits (S7), never in place of the only counter or the lean card.
    if (n === 1 && !out.some((id) => featured.includes(id))) {
      const pool = featured.filter((id) => valid(id) && !out.includes(id));
      const keep = (id) => id === lean || (counters.has(id) && out.filter((x) => counters.has(x)).length === 1);
      let at = -1;
      for (let i = out.length - 1; i >= 0 && at < 0; i--) if (!keep(out[i])) at = i;
      if (pool.length && at >= 0) out[at] = pick(r, pool);
    }
    return out;
  }, only, skip, featured);
}

// Drop-pod offers in tier `tier`, pod number `podIndex` (same lean, no counter rule).
export function podOffers(day, picks, tier, podIndex, owned) {
  const rng = rngFor(day.seedKey, "pod" + tier + "#" + podIndex + "|" + picks);
  return build(rng, weightsFor(Math.min(tier - 1, 4)), owned, null, null, [], featuredOf(day));
}

// Endless boss reward `k` (last-floor weights).
// A reroll (roll 1, 2, ...) redraws from its own seed without the `skip` cards just shown.
export function rewardOffers(day, picks, k, owned, roll = 0, skip = []) {
  const rng = rngFor(day.seedKey, "reward" + k + "|" + picks + (roll ? "|r" + roll : ""));
  return build(rng, weightsFor(4), owned, null, null, skip, featuredOf(day));
}
