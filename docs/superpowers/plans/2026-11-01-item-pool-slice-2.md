# Item Pool (Slice 2) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Same-rarity reels with a daily rarity order shown on the briefing, 2 in-tier rerolls per run, and the item pool cut from 49 to 39.

**Architecture:** `daily.js` seeds `day.reelTiers`. `offers.js` filters reel offers to that tier. `briefing.js` draws the tiers as pips. The cut removes 10 ids from data and re-pairs the reactions that used them.

**Spec:** `docs/2026-11-01-item-pipeline-design.md` §3, §4, §10 slice 2.

## Global Constraints
- Same day + same picks → same offers. New randomness comes from `rngFor(key, "reelTiers")` only.
- Card text has no synergy hints. The pips show rarity only.
- Balance bounds may not be loosened.

## Decisions made while planning (Claude, provisional)
- **Code names stay `augment`.** The player-facing UI already says "mutations" or the item name, so a code-wide rename would touch every file for no gameplay change.
- **Re-pair 5 reactions, retire Cash Cow** (both of its items are cut):
  - Afterburner = Cheetah Glands + Skid Marks
  - Blood Bloom = Fountain Fangs + Pocket Boom
  - Sugar Rush = Rage Juice + Overcharged Spleen
  - Dead Eye = Lucky Tooth + Needle Nose
  - Phantom Quake = Shadow Legion + Quake Boots
  - Perfect Storm keeps Crit Cathedral (it stays; Ironclad Liver is cut instead, per the visibility rule in design §4.4)
  - Result: 23 reactions.
- **Opening draft defense branch** becomes Fizzy Legs and Beefcake Gland. Jet Heels and Spare Guts are cut; Cheetah Glands is a rare, so it stays out of the starter draft.
- **Reel tier order:**
  - Reel i draws its tier with the existing `weightsFor(i)`, so later reels are rarer.
  - If the day has no prismatic-or-better reel, the last reel becomes prismatic.
  - Every mythic after the first becomes prismatic.

## Review Focus
- A tier pool with fewer than 3 valid ids, e.g. all mythics already at L3 → the reel shows fewer cards and never another tier.
- A counter that doesn't exist in the reel's tier → the guarantee is skipped, not the tier.
- Saved attempts and history that mention a cut id must still render (archive, result, stats).
- Pods, event rewards and endless rewards keep mixed tiers until slice 3.

---

### Task 1: Daily reel tiers
**Files:** `src/daily.js`, `tests/daily.test.js`
**Produces:** `reelTiers(key: string): string[5]`; `buildDay(key).reelTiers`.
- Tests:
  - deterministic;
  - every value is a TIER;
  - over 365 days: each day has ≥1 prismatic-or-mythic and ≤1 mythic;
  - the first reel is common or rare on most days (>70%).

### Task 2: Same-tier reel offers
**Files:** `src/offers.js`, `tests/offers.test.js`
- `reelOffers(day, picks, n, owned)` offers only ids of `day.reelTiers[n - 1]`, if set; otherwise it behaves as today.
- Tests:
  - over 60 days × reels 1–5, every offer's tier equals the day's tier;
  - the counter guarantee holds when a counter exists in that tier;
  - an exhausted tier gives < 3 cards, all of that tier.

### Task 3: Briefing pips
**Files:** `src/ui/briefing.js`, `tests/briefing.test.js`
- Add a row `.dl-brief-reels` with label `REELS` and five `i.pip.<tier>` elements.
- Test: the pips' classes equal `day.reelTiers`.

### Task 4: Cut to 39
**Files:**
- Data: `src/augments.js`, `src/reactions.js`, `src/elements.js`, `src/render/hero.js`, `src/ui/augment-copy.js`, `src/daily.js`, `src/dev.js`.
- Tests that use cut ids: swap to surviving ids with the same role.

**Steps:**
- Cut ids (design §4.4): eagle-eyeballs, fang-multiplier, ironclad-liver, gut-snack, loot-goblin, mirage-mojo, spare-guts, twitch-finger, jet-heels, hoarders-hunger.
- Count tests 49 → 39; reactions 24 → 23.
- Old saves: anything that looks up an id must tolerate unknown ids (check archive/result/stats/sharecard).

### Task 5: Gates + browser check + commit
- `node tools/verify_build.mjs` → ALL GATES PASSED.
- Briefing at phone width.
