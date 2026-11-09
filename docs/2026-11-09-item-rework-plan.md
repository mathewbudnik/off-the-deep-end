# Item rework: one card per mechanic, and every mechanic looks different

**Status:** provisional, for Mathew to judge by playtest (2026-11-09).
**Builds on:**
- `2026-11-02-build-variety-design.md` §4: slice V5, "one card per mechanic". It was designed but never built; this plan is that slice, made concrete.
- `2026-11-01-item-pipeline-design.md` §4.3, §7: shared visual systems, levels and evolutions.
- The daily direction (2026-11-08): a simple surface, and items that change *how you move and attack*, not just numbers.

## 1. The problem, measured (51 items in `src/augments.js`)

Mathew: "two of the dash items are basically the exact same, I think the radius is different… we need more animations… really be able to tell what's happening."

That holds across the list. **Eighteen of the 51 cards are a bigger or smaller copy of another card.** Most duplicates also **draw the same visual**, so on screen you can't tell them apart either.

| Family | Cards today | Only difference | Same visual? |
| --- | --- | --- | --- |
| Dash shockwave | Quake Boots, Phase Stomp | radius 80 vs 140 (both ×3 damage) | yes: both are the `shock` ring |
| Kill explosion | Pocket Boom, Revenge Piñata, Volcano Burp, (Midas Apocalypse) | radius 40/70/110, damage ×0.6/1/2 | yes: all the `blast` ring |
| Chain lightning | Daisy Zapper, Chain Gang Grin | 1 vs 3 jumps | yes |
| Pierce | Needle Nose, Skewer Storm | 1 vs 3 enemies | yes |
| Bounce | Boing Bullets, Ricochet Rapture | 1 vs 3 bounces | yes |
| Burn | Smoldering Spit, Pilot Light | 3 vs 8 per second | yes |
| Damage trail | Skid Marks (dash path), Slip Wake (swim path) | when the trail is laid | nearly |
| Flat stats | Rage Juice, Overcharged Spleen, Wrecking Skull, Bullet Hose Gland, Lucky Tooth, Crit Cathedral, Cheetah Glands, Fizzy Legs | the percentage | nothing visible at all |
| Ramps | Bloodlust Meter, Kill Spree Fever, Level-Up Lunacy, Veteran's Itch | what is counted | nothing visible |
| Low health | Desperado Dose, Last Gasp Glory | 2 hearts vs 1 | nothing visible |

Two more findings:
- **Levels already exist.** Every card goes L1 → L3 on duplicates (×1, ×1.6, ×2.2). A level-3 Needle Nose already does about what Skewer Storm does. The duplicate cards are a second, confusing level system on top of the first.
- **Prism Splitter** ("hits release two weak shards") is a split shot. The 2026-11-08 feedback asked to keep one held gun with no split shots.

## 2. The rules for every card (from the existing docs, restated)

1. **One mechanic, one card.** Bigger numbers are that card's levels, never a separate card (V5).
2. **It changes what you do:** where you swim, when you dash, what you pick next. A plain "+X%" is only allowed as part of another card's level.
3. **It has its own look, sound and timing on screen.** If two items look the same in play, they're the same item. Size can grow with the level, but the *shape* belongs to the mechanic (§4).
4. **The card shows current → next for every level,** with real numbers (pipeline §7.1). No hints.
5. **Nothing is deleted.** A retired card keeps its data entry, marked `retired: true`, so saved runs, history and the archive still read it. It's just never offered. Its sprite stays on disk.

## 3. The new list: 51 cards become 33 mechanics

Each "absorbs" entry becomes that card's levels, using the absorbed card's numbers. Names are the best existing ones.

### Shot shape (on hit), 5 cards
| Card | L1 → L2 → L3 | Absorbs |
| --- | --- | --- |
| **Daisy Zapper** | chains to 1 → 2 → 3 foes | Chain Gang Grin |
| **Needle Nose** | pierces 1 → 2 → 3 | Skewer Storm |
| **Boing Bullets** | bounces 1 → 2 → 3 | Ricochet Rapture |
| **Smoldering Spit** | burn 3 → 5 → 8/s; at L3 the burn also spreads to one neighbour | Pilot Light |
| **Frostbite Fang** | slow 35% → 45% → 55%; at L3 frozen foes shatter on death | — |

### Status builds, 5 cards (unchanged)
Rusty Hook, Toxic Drool, Plague Pustule, Popped Rivets, Meltdown Core.

### On kill, 3 cards
| Card | L1 → L2 → L3 | Absorbs |
| --- | --- | --- |
| **Pocket Boom** | radius 40 → 70 → 110, damage ×0.6 → ×1 → ×2 | Revenge Piñata, Volcano Burp |
| **Fountain Fangs** | +1 heart every 8 → 6 → 5 kills | — |
| **Mini-Me Maker** | 15% → 20% → 25% chance of a helper | — |

### Dash, 6 cards, each a different verb (the family Mathew flagged)
| Card | The verb | L1 → L3 | Absorbs |
| --- | --- | --- | --- |
| **Quake Boots** | **land and slam:** a shockwave where the dash *ends*, so you aim it by where you stop | radius 80 → 110 → 140, ×3 | Phase Stomp |
| **Slip Wake** | **paint the floor:** L1 dashes leave a stinging streak; L2 your swim path does too; L3 it also burns | — | Skid Marks |
| **Barnacle Boots** | **cut through:** each foe you dash *through* takes rupture | 60 → 80 → 100 rupture | — |
| **Rewind Rift** | **undo:** dash again within the window to snap back along your path, cutting everything on it | (as now) | — |
| **Shadow Legion** (mythic) | **leave fighters:** clones stand where you dashed | (as now) | — |
| **Bloodrush** (mythic) | **chain kills:** a dash that kills refreshes the dash | (as now) | — |

Every dash card's **L2 also cuts the dash cooldown by 15%**. That absorbs Fizzy Legs, so stacking any dash card makes you dash more often.

### Around you, 3 cards (unchanged)
Scald Aura, Barnacle Orbit, Deadeye Stance.

### Stats with a visible signature, 3 cards (pipeline §4.3, system 1: the dart shows the build)
| Card | What you see | L1 → L3 | Absorbs |
| --- | --- | --- | --- |
| **Wrecking Skull** | bigger, heavier darts with a thump | +20% → +35% → +50% damage | Rage Juice, Overcharged Spleen |
| **Bullet Hose Gland** | the shots become a visible stream | +20% → +30% → +40% fire rate | — |
| **Crit Cathedral** | crits flare gold and ring | +12% → +16% → +20% crit, with crit damage rising | Lucky Tooth |

Cheetah Glands' speed becomes part of **Slip Wake**'s L2 (+15% speed, since the wake is about swimming).

### Risk and ramp, 3 cards
| Card | L1 → L3 | Absorbs |
| --- | --- | --- |
| **Bloodlust Meter** | one live counter on the HUD, +1%/kill to a cap; **evolves at the cap** (pipeline §7.2: kills spray a short damage aura) | Kill Spree Fever, Level-Up Lunacy, Veteran's Itch |
| **Desperado Dose** | L1 at 2 hearts, ×2 damage → L3 adds Last Gasp's crit and speed on the last heart; a red pulse when active | Last Gasp Glory |
| **Glass Cannon Heart** | +25% → +35% → +45% damage at full health; a white shimmer while full | — |

### Defence and mythics, 5 cards (unchanged here; the mythics follow `2026-11-07-mythic-abilities-design.md`)
Beefcake Gland, Immortal Meat Pact, Echo of Violence, Black Hole Burps, Midas Apocalypse.

### Retired (kept as data, never offered)
- The 17 absorbed cards above.
- **Prism Splitter**, because split shots go against the one-gun direction.

That's 18 retired, leaving **33 cards for 33 mechanics**. The freed slots are room for the new "ways of moving to attack" (2026-11-08 feedback) later, one at a time, each passing §2.

## 4. Telling what's happening: one look per mechanic

Today an area hit is one of only three rings (`blast`, `shock`, `reaction`). The fix is a small **shape vocabulary**:
- **the shape says what** happened;
- **the colour says whose** it is: warm for the player's own effects, the element's colour for element effects;
- **the size says how strong** it is (the level);
- **timing and sound say when.**

| Mechanic | Shape (code-drawn first; Gemini's art later) | Timing | Sound |
| --- | --- | --- | --- |
| Dash shockwave (Quake Boots) | a cracked ground ring with dust thrown outward, at the dash's **end** | 2-frame anticipation crouch, then the slam; hit-stop 40 ms at L3 | a low thud |
| Dash streak (Slip Wake) | a ribbon on the floor that fades from the tail; at L3 it has flame flecks | laid continuously | a soft fizz |
| Dash cut (Barnacle Boots) | scrape sparks and a rupture tick **on each foe passed** | per foe, as you pass | a scrape |
| Rewind (Rewind Rift) | a ghost line of your path; a snap-back flash along it | a rewind whoosh | a reverse sweep |
| Kill blast (Pocket Boom) | an orange puff with debris chunks; L3 adds a second, delayed blast ring | on the kill frame | a pop, deeper by level |
| Chain (Daisy Zapper) | a jagged arc hopping foe to foe, one hop every 40 ms (you can count the hops) | stepped | a crackle per hop |
| Pierce / bounce | the dart's trail length; a spark where it bounces | — | a tick per bounce |
| Burn / slow / status | overlays **on the enemy**: flames, frost crystals, rupture cracks, a toxin cloud | while active | — |
| Stat signatures | the dart itself: size (damage), stream (fire rate), gold flare (crit) | every shot | — |
| Bloodlust / Desperado / Glass Cannon | a diver signature: the HUD counter; a red pulse; a white shimmer | while active | a heartbeat (Desperado) |

**The pickup beat** (pipeline §4.3, system 5): when you take or level a card, its shape plays once on the diver, so you learn the shape at the moment you pick it.

## 5. Build order (each slice is playable, tested and passes `verify_build.mjs`)

| Slice | What | Tests |
| --- | --- | --- |
| **R1. Merge** | Per-level numbers per card (explicit L1/L2/L3 parameters instead of the ×1/1.6/2.2 factor where §3 says so); the 18 retired cards marked `retired: true` and dropped from every offer pool; cards show current → next. | Every retired id is still readable by history and the archive; no offer pool contains a retired id; each merged card's L3 equals the absorbed card's numbers; the board's sim version is bumped. |
| **R2. Dash verbs** | Quake Boots slams at the dash's end; Slip Wake's three levels; every dash card's L2 cooldown cut. | The slam lands at the end point; the streak is laid only at the right level; the cooldown stacks to its cap. |
| **R3. Shapes** | The §4 vocabulary, code-drawn: cracked ring, ribbon, scrape sparks, debris puff, stepped chain, enemy overlays, dart signatures, pickup beat. | Each mechanic emits its own event kind; no two mechanics share a visual kind. |
| **R4. Ramps and risk** | Bloodlust's live counter and evolution; Desperado's L3 last-heart mode; Glass Cannon's shimmer. | The counter is visible; the evolution fires once at the cap; the conditions switch on and off at the right hearts. |
| **R5. Art** | `docs/ART-HOOKS.md` gets a hook per §4 shape; Gemini draws effect sprites over the code-drawn ones (the item-art brief §5). | Code-drawn shapes stay underneath, so art never misstates a hit. |

**Balance:** fewer, stronger cards change what the reel offers. R1 and R2 re-run the 10-seed benchmark and the clear-time bounds. A regression is fixed by tuning, never by loosening a bound.
