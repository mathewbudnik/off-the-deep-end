# Dash items and late-game scaling (playtest 2026-11-10, provisional)

Two playtesters on the live build. Nothing here is built yet; each change below is a proposal for Mathew to accept, and every
balance change goes through `tests/balance.test.js` without loosening a bound.

## What testers said

| Item | Said | Verdict |
| --- | --- | --- |
| Dash (all) | "The dash should be a greater distance … and a thicker dash, the hitbox." Dash items: "Never use them. Shadow Clone's the only one." | change |
| Bloodrush (mythic) | Hitbox should be bigger, or more damage. | change |
| Rewind Rift (prismatic) | "Look how much damage I did. I didn't do anything." Bigger hitbox, more damage; the first dash could go further. | change |
| Quake Boots and other dash hits | "The animation for its damage is so small compared to the range." | fix (bug) |
| Scald Aura (common) | "Okay, not the worst", but they don't want to be close to foes. "If it scales harder with damage it could be a decent late-game item." | change |
| Barnacle Boots (rare) | Good; wants it to scale with more rupture. | change |
| Pocket Boom (common, "explode when killed") | Best early, "doesn't scale into late game": foes have so much health you can't kill them, so it never fires. Volcano Burp okay. | change |
| Immortal Meat Pact (mythic) | Card text "not intuitive … doesn't tell you what's going on." | copy |
| Lucky Tooth (rare) | "I think it's fine … right now it's perfect." | keep |
| Shadow Legion (mythic) | "Almost broken", "but it's a legendary, so fine." | keep |

## What the code says

- **Dash.** `DASH_TIME 0.18 s × DASH_SPEED 3.2 × 140 speed` = about 80 units. A dash cuts foes within `PLAYER_HURT` (9) of its path,
  plus the foe's radius: an 18-unit-wide blade. The rewind adds `RIFT_REACH` 36.
- **Bloodrush** hits for 3× damage per foe cut (about 30 at base). **Rewind Rift** for 8×, but the rewind only replays the path
  swum in its 3 s window, so after a short dash it is a short cut. Against a boss both take `DASH_THROUGH_SCALE` 0.25.
- **The visual mismatch is real and systemic** (`src/render/fx.js` blasts): area hits are drawn at about 1.3–1.5 × r across,
  where the hit is 2 × r, and the scale is capped. Measured on the sprites' opaque pixels:

  | Hit | Hit radius | Drawn radius (last frame) |
  | --- | --- | --- |
  | Quake Boots L1 | 60 | ~22 |
  | Quake Boots L2 | 82 | ~31 |
  | Quake Boots L3 | 105 | ~37 |
  | Volcano Burp | 82 | ~28, capped |

  (Drawn width is `frameW × SPRITE_K 0.5 × scale`; an earlier draft of this table left out SPRITE_K.)
  Black Hole Burps had the opposite bug: its vortex was drawn at a fixed scale, 23–37% past the hole's real radius.

- **Scald Aura** already scales with damage (`perDamage`): 24 burn dps at base, in a 70 ring. Enemy health grows 1.4× per floor
  (`HP_GROWTH`, ×5.4 by floor 6); a build's damage grows by addition, so a flat-share burn falls behind.
- **Pocket Boom** does 0.6 × damage in a 40 × 0.75 = 30 radius. On floor 6 a swarmer has 25 × 5.4 = 135 hp, so one pop does
  about 5% of a neighbour's health: the chain dies out exactly as testers said.
- **Barnacle Boots** adds 60 rupture per foe dashed through (×1 / 1.6 / 2.2 by level).
- **Bot numbers** (`tools/playtest_report.mjs --quick`, 3 runs per forced first pick, so a hint, not proof): Rewind Rift, Barnacle
  Boots, Scald Aura and Revenge Pinata sit among the "always die early" first picks; Immortal Meat Pact clears 100%. The bot
  never aims its dashes, so it undersells every dash item.

## Proposed changes (each provisional until playtested)

1. **Draw every area hit at its real size** (bug, no balance effect). Every blast sprite in `fx.js` is scaled so its last frame's
   ring is the hit radius, with no cap. A test checks the drawn radius against the hit radius for each sheet.
   Borrowed from Hades: a cast's ring is the hitbox.
2. **A longer, wider dash.** About 110 units instead of 80 (`DASH_TIME` 0.18 → 0.24 s at the same speed), and a dash-through
   blade 30 wide instead of 18, for dash-through items only. Hades' dash is about two body lengths, and Dead Cells' dash attacks
   hit a band, not a line. This touches every build's movement, so it goes through the balance gates.
3. **Bloodrush.** The wider blade from (2), and 3× → 4× damage. The chain refresh is what makes it a mythic, so keep `chain: 5`.
4. **Rewind Rift.** The opening dash of a rift goes 1.5× as far, so the rewind has a path worth cutting; `RIFT_REACH` 36 → 48;
   the cut 8× → 10×. Tracer's Recall in Overwatch: the rewind is the point, so make the path long enough to matter.
5. **Scald Aura grows with the depth.** Burn dps × (1 + 0.25 per floor reached), the same curve as the health it fights, so it
   keeps up late. The ring grows with level (70 / 85 / 100) so it reaches foes before they touch you.
   Risk of Rain's items that scale with stage, borrowed for a common.
6. **Barnacle Boots.** Rupture per foe 60 → 80, and each foe cut in the same dash adds 20 more to the next (a crowd builds it
   faster). Dead Cells' bleed: more hits, more stacks.
7. **Pocket Boom's family scales with what it killed.** The blast does its share of damage plus 25% of the dead foe's max health,
   so a late floor's tougher foes make tougher blasts and the chain survives. Isaac's Bob's Rotten Head and Brotato's exploding
   items scale with the target's health for the same reason. This touches Revenge Pinata, Volcano Burp and Midas Apocalypse too.
8. **Immortal Meat Pact copy.** The card says what happens, in numbers: "Once per run, a killing blow leaves you at 1 heart:
   5 s unhurt, +200% damage, +1 heart a second." The current "starts Fight For Your Life" names a mechanic the player has
   never seen.
9. **Keep:** Lucky Tooth, Shadow Legion.

## Done (2026-11-10)

- (1) `fx.js` `blastSprites`: every blast, reaction and shockwave sprite is drawn at its hit radius, no cap (`tests/blast-size.test.js`).
- Black Hole Burps (`mythic-fx.js` `vortexLook`): the vortex is drawn at the hole's radius and see-through (`HOLE_ALPHA` 0.55);
  the holding-core ring stays opaque. A full hole still spans most of the screen, because its pull really does.
- (8) The Meat Pact card's rule: "Survive a killing blow: 5s unhurt, +200% damage, +50% fire rate, +1 heart a second."
  The fire rate was missing from the card. The headline stays "Fight For Your Life", the name of the banner when it fires.
- Seen in passing: Volcano Burp (blast radius 82.5) never gets its own art (it needs 90), and Revenge Pinata's art never shows
  (it keys on a colour explosions don't use). Both draw Pocket Boom's art, now at the right size.

## Follow-ups from the same session (design, not built)

- **A dash playstyle.** "Design more items to influence the dash route … dash items synergise really well, more damage or
  rupture, maybe a trail of explosions … new play styles." Wants a design doc for a dash family that combos (roadmap Phase 4
  item breadth), after (2)–(4) make the base dash worth building around.
- **Levels give stats.** Today a level is +4% damage, added up (`progression.js` `levelStats`), and nothing else. Testers
  suggested: +1% move speed and some base damage per level, a heart every 25 levels, "just something to push you a little
  further". Also a "zone that gives 5 levels" (unclear which event or item was meant). Touches every run's balance.

## Build order

(1) and (8) touch no balance and can land first. (2)–(7) change the sim: one slice each, each behind the balance test and the
10-seed benchmark, with a retune entry in `src/waves.js`'s ledger. The benchmark is blocked while `endless still ends` is red
on main (roadmap 0.1), and (2)–(7) make endless easier, so 0.1 has to be fixed first or alongside.
