# R1 status: merges + rarity is power (branch `items/r1`, not merged)

**Built:**
- 14 cards retired as data (`retired`, `mergedInto`) and dropped from every offer pool.
- Merged cards state exact numbers per level (`levels`, `statLevels`; no level factor on top, `factorFor`). Each L3 equals the absorbed card's base.
- Reactions remapped. Three became the L3 upgrade of the same pair (`minLevel`, `supersedes`), and two got new partners.
- Rarity is power (Hades): a reel offers its rarity and below (mythic reels stay mythic), and a card from a higher reel arrives one level ahead (capped at one extra level).
- Card text and the DOSE screen show the reel's rarity and the level you'll reach.

**Balance (quick probe, 90 days x 2 seeds; the balance test uses 6 seeds):**

| Version | Random clear | Synergy clear | Median levels (synergy) | Median clear time |
| --- | --- | --- | --- | --- |
| `main` | 9.4% | 27.8% | 13 | 209–227 s |
| R1, boss HP 4.9 | 15.6% | 44% | 15 | 213–233 s |
| R1, boss HP 6.5 (full test) | — | 35.4% | — | 227 s |
| R1, boss 5.4, enemy HP growth 1.52 | 4.4% | 23.9% | 14 | 232–243 s |

Bounds: random 2–15%, synergy 7–35%, median clear 170–220 s, god build dies in endless before 600 s.

**Findings:**
- No single R1 part explains the rise. Switching off one part at a time leaves synergy at 39–47%, and switching off all of them restores `main` exactly. The parts add up: richer reels, a smaller pool that makes picks more focused, and the extra level.
- Boss HP and enemy HP both trade clear rate against clear time, because the boss's HP also scales with enemy HP growth.
- Enemy damage growth (`dmgMult`) has no effect, because damage is whole hearts.

**Next:**
1. Tune with spawn density on floors 3–5 (more danger without a longer boss), keeping boss HP near 5.
2. Then update the 16 tests that pin the old item set.
3. Bump `SIM_VERSION` and re-record the bot runs with `recordGame` on.
4. Then merge.
