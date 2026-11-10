# R1 status: merges + rarity is power (merged to `main` 2026-11-09)

**Built:**
- 14 cards retired as data (`retired`, `mergedInto`) and dropped from every offer pool.
- Merged cards state exact numbers per level (`levels`, `statLevels`; no level factor on top, `factorFor`). Each L3 equals the absorbed card's base.
- Reactions remapped:
  - Three became the L3 upgrade of the same pair (`minLevel`, `supersedes`), and two got new partners.
  - Three were rehomed so no card is in more than 3 reactions:
    - Blood Bloom moved to fountain-fangs + mini-me-maker.
    - Event Horizon moved to black-hole-burps + bloodrush.
    - Last Stand moved to last-gasp-glory + rewind-rift.
- Rarity is power (Hades): a reel offers its rarity and below (mythic reels stay mythic). A card two or more rarities below its reel (a common in a prismatic reel) arrives one level ahead; one rarity down gives no extra level (narrowed for balance after the Scald/Barnacle status changes).
- Card text and the DOSE screen show the reel's rarity and the level you'll reach.
- The result web draws one line per reaction pair. Once an L3 upgrade fires, its name replaces the base reaction's.
- Server level check: a reel pick may carry 2 levels (`too_many_levels` is now picks + reel picks + 1).

**Tuning (all in the `src/waves.js` ledger):**
- Regular-floor spawn slope: 0.42 → 0.60.
- `BOSS_HP_MULT` (the day's boss only): 5.5 on `main` → 6.2. Endless bosses keep 4.9, as on `main`.
- Endless boss tiers escalate after 45 s of grace instead of 90. The finale keeps 90, so daily runs are unchanged.

**Balance:** the full balance test passes (6 seeds, 90 days).

| Version | Random clear | Synergy clear | Median clear time |
| --- | --- | --- | --- |
| `main` (probe, 2 seeds) | 9.4% | 27.8% | 209 s |
| R1 untuned (probe, 2 seeds) | 15.6% | 44% | 213 s |
| R1 merged with `main`'s element statuses (probe, 6 seeds) | 7.4% | 32.8% | 211 s |

Bounds: random 2–15%, synergy 7–35%, median clear 170–220 s, god build dies in endless before 600 s.

The god build now dies at 413–555 s.

**Risk:** synergy sits at about 33%: inside the 35% test bound but over the 30% that `main`'s last tune aimed for. Boss HP 6.4 and 6.6 barely moved synergy and cost clear time. R2 (dash verbs) will need a retune anyway.

**Findings:**
- No single R1 part explains the rise. Switching off one part at a time leaves synergy at 39–47%. The parts add up: richer reels, a smaller pool, and the extra level.
- Enemy damage growth (`dmgMult`) has no effect, because damage is whole hearts. Boss-floor density has no effect either, because bosses are solo.
- Putting Soda Geyser on fizzy-legs + slip-wake made an easy all-movement pair and pushed synergy +7 points, so Blood Bloom moved instead.
- The god build outlived endless because of a 3-minute stalemate against a solo endless boss, not because pressure was too weak. Speed, cap and doubling-rate tweaks didn't move it; a shorter stall grace did.
