# Bosses worth remembering: movesets, size and variety

**Status:** provisional proposal. Mathew decides by playtest. Nothing here is built yet.

**The ask (Mathew, 2026-11-04):**
- After one or two fights you know what every boss does. Their attack patterns repeat.
- Each boss should have its own distinct set of attacks, and they should look and feel cool.
- Some boss effects make no sense: "random hovering circles" and "a bunch of S's" around the boss.
- The newer bosses are about the size of the diver and blend into the floor.
- The boss should feel like the peak of the run: an intro, unique patterns, and a real challenge.

**Already handled elsewhere:** the ceremony around the fight is done or in progress in [boss-to-ending](2026-11-04-boss-to-ending-design.md): the warning, the entrance band, layer-break beats, the kill beat and the ending. This doc is about **the fight itself**: what each boss does, how big and readable it is, and why it's still different the fifth time.

## 1. What's there today (read from the code)

| Boss | When it appears | Moves | Source |
|---|---|---|---|
| The Warden (Sentinel) | daily, 1 day in 3 | lane charge (stuns it), and from layer 2 a ground-pound ring with a gap | `src/warden.js` |
| The Amalgam (Hive Mother) | daily, 1 day in 3 | tentacles rise near the diver and slam (1 → 2 → 3 per cycle), plus one brood per layer | `src/tentacles.js` |
| The Lens (Prism Core) | daily, 1 day in 3 | a 90° sweep beam (two beams on layer 3), plus a shard fan | `src/lens.js` |
| Dread Maw, Pyroclast, Vector, Rime Stalker | endless only, from the 2nd boss on | two moves each, alternating | `src/endless_boss_attacks.js` |

**Why it gets stale:**
1. **Two moves per boss, in a fixed order.** The Warden alternates charge and pound, and the endless bosses alternate on `step % 2`. Once you've seen the cycle, you've seen the boss.
2. **Phases add numbers, not ideas.** A new layer shortens gaps and adds a tentacle or a beam, but the boss never does anything new.
3. **No reaction to the player.** No boss picks a move based on where you are. Hugging it and kiting it get the same fight.
4. **Only 3 bosses are seen in a normal run.** `bossForDay` rotates Sentinel, Hive Mother and Prism Core. The other four only appear deep in endless, which most players never reach.

**Why they look wrong:**
5. **Size.** Bodies are drawn at scale 1 (`draw.js`, enemy body). The Amalgam and Lens sheets use 160 px frames. The Warden, Dread Maw, Pyroclast, Vector and Rime Stalker use **64 px** frames, which is **smaller than their own hurtbox** (radius 34, so 68 px across). On screen that's about twice the diver's size, so they read as a big grunt.
6. **The circles and S's are the layer overlays** (`draw.js drawBossLayer`). Swarm draws 10 orbiting squares, and flesh draws 6 wavy tendrils that look like S's. They're meant to show which element the boss is weak to right now, but nothing tells the player that, so they read as noise.
7. **No separation from the floor.** There's no shadow, outline or light on the boss, and the boss floor uses the same floor art as any other floor.

## 2. Borrowed from

| Game | What it does | What we take |
|---|---|---|
| **Hades** (Megaera, Asterius, Theseus) | 3 to 4 moves at the start, a new move and an arena change per phase, and armour shown as a bar on top of the health bar | a phase adds a *move*, not just speed; the layer becomes a **shell bar**, not floating decorations |
| **Enter the Gungeon** (Gatling Gull, High Priest, Lich) | 5 to 6 named attacks per boss, each a different *shape* of danger; bosses are 3 to 5 times the player's size; a freeze-frame portrait intro with a subtitle | every move has its own geometry; a size target; an epithet on the intro band |
| **Hollow Knight** (Hornet, Mantis Lords) | moves are drawn at random with no immediate repeats, and some are picked by distance (close = slash, far = throw) | a **shuffle bag** plus **range rules**, so the fight reacts to the player |
| **Cuphead** | every phase changes the boss's form, and the last phase is a desperate all-out | the third layer is the boss with its armour off: faster, angrier, with combos |
| **Furi** | the boss *is* the game; patterns mix bullets and melee, and the last phase has a "desperation" sequence at low health | one **desperation move** per boss, at 25% of the last layer |
| **Hades, Pact "Extreme Measures"**; **Monster Hunter** tempered and variant monsters | the same boss gets new or changed moves under a modifier | a **daily mutation**: each day's boss has one twist, the same for everyone that day |
| **Destiny raids**, **Hollow Knight Radiance** | "hide behind the pillar": the arena is part of the attack | arena pieces some bosses create and use (plates, prisms) |

## 3. The rules every boss follows (provisional)

1. **Moveset size.** Layer 1 has **3** moves, layer 2 adds **1 new move**, and layer 3 adds **1 combo and 1 desperation move**. That's about 6 per boss, matching Gungeon and Hades.
2. **Choosing a move.**
   - A seeded shuffle bag of the layer's moves, never the same move twice in a row.
   - Range rules override the bag: within 90 units the boss prefers its close move, beyond 220 its far move.
   - Randomness comes only from `rngFor(seedKey, "<boss>")`, so the day is fair. The fight still differs run to run because it reacts to where you stand.
3. **Telegraph grammar.** Every attack has the same three tells:
   - a pose (its own sprite frame);
   - a sound;
   - the true hit shape on the floor in danger yellow.

   Tells last at least 0.6 s (0.45 s inside a layer-3 combo), and there's always an escape lane of at least 32 units. These are the existing §12.2 rules, kept.
4. **A punish window.** Every boss has one move that leaves it open: stunned, stuck, or with its armour lifted. That's where any build, dash builds included, gets its damage in (backlog BOSS-1).
5. **Pressure budget.** At most two dangers live at once, as the tentacles already do. A harder fight comes from more *kinds* of attack, not more damage per second. Fight length stays inside the balance gate: clear time 170–210 s, synergy clear 7–30%, random clear 2–15%.

## 4. The three daily bosses

Existing moves are marked *(kept)*. Each name is the label used in code, sound and art.

### The Warden: the jailer who won't let you leave
Fantasy: a riot-armoured juggernaut. It charges, and it punishes standing still. Prior art: Asterius (Hades), False Knight (Hollow Knight).

| Layer | Move | What happens | Why it's there |
|---|---|---|---|
| 1 Plating | **Lane Charge** *(kept)* | Braces, locks a lane, charges; hitting a wall leaves it stunned for 1.1 s | the punish window |
| 1 | **Shield Bash** (close) | A 0.6 s wind-up, then a 120° cone swipe at 70 units | stops you hugging it |
| 1 | **Plate Toss** (far) | Throws 3 armour plates that skid and stay on the floor for 8 s as cover. A charge that hits a plate shatters it and stuns the Warden | the arena changes, and smart positioning is rewarded |
| 2 Barrier | **Ground Pound** *(kept)* | A ring with a seeded gap | |
| 2 | **Ricochet Charge** (new) | A charge that bounces off the first wall once, with the second lane shown during the stun-free bounce | the charge you learned on layer 1 now lies to you |
| 3 Flesh | **Triple Charge** (combo) | Three short charges in a row, each re-aimed, 0.45 s tells | |
| 3 | **Lockdown** (desperation, at 25%) | Slams three times; each ring's gap rotates 120° | the climax: read, move, read, move |

### The Amalgam: the floor is its body
Fantasy: you're standing on it. Attacks come from below. Prior art: Mom (The Binding of Isaac), Hydra (Hades), Broken Vessel (Hollow Knight).

| Layer | Move | What happens | Why it's there |
|---|---|---|---|
| 1 Swarm | **Tentacle Slam** *(kept)* | Rises near the diver, aims, then slams a line | |
| 1 | **Brood Sacs** (far) | Lobs 3 egg sacs; each hatches 2 swarmers after 1.5 s unless you shoot it | a priority test: shoot the sacs or the boss? |
| 1 | **Maw Gulp** (close) | Its mouth inhales for 0.7 s, then bites at 60 units | |
| 2 Flesh | **Sweep** (new) | One huge tentacle sweeps half the arena; the safe half is shown | the first time the whole screen matters |
| 2 | **Burrow** | Sinks, a ripple trails the diver for 1.2 s, then it erupts under the last spot. While burrowed, its body is a weak point at the ripple | the punish window: it surfaces stuck for 1 s |
| 3 Barrier | **Cage** (combo) | 6 tentacles ring the diver with one gap and slam in turn around the ring | *(the ring exists today)* |
| 3 | **Bloom** (desperation) | Tentacles rise along every wall and close the arena in by 25% for the rest of the fight | the arena shrinks; the fight ends close |

### The Lens: geometry you can learn
Fantasy: a floating prism. Clean lines, angles and reflections. Prior art: Furi, the High Priest (Gungeon), Radiance (Hollow Knight).

| Layer | Move | What happens | Why it's there |
|---|---|---|---|
| 1 Barrier | **Sweep Beam** *(kept)* | A 90° sweep, the arc shown first | |
| 1 | **Shard Fan** *(kept)* (far) | A 3-shard fan | |
| 1 | **Refraction** | Places 2 prism crystals; for the rest of the layer, beams bounce off them | its signature: the beam's path is a puzzle |
| 2 Plating | **Spiral** (new) | Spins in place firing a 4-arm shard spiral, then is dizzy for 1 s | the punish window |
| 2 | **Twin Beam** | Two beams 180° apart | *(moved from layer 3)* |
| 3 Flesh | **Prism Cage** (combo) | Beams link the crystals into a lattice that rotates slowly; the gaps are safe | |
| 3 | **Overload** (desperation) | Charges for 1.5 s, then floods the arena with light. Only the shadow behind a crystal is safe | "hide behind the pillar", with the crystals it placed |

## 5. Variety after the third fight

1. **A daily mutation** (Hades Extreme Measures, Monster Hunter variants).
   - Each day's boss gets one twist from a list of 4 per boss, seeded from the day. Examples:
     - Warden *Twin Charge*: every charge goes twice.
     - Amalgam *Acid Brood*: sacs leave a puddle.
     - Lens *Third Crystal*.
   - The entrance band names it under the boss's name, so you know what's new today.
   - This keeps the daily ritual: same twist for everyone, something to talk about.
2. **Seven bosses, one per weekday.**
   - `ART-HOOKS.md` already calls the endless bosses the Thursday to Sunday strains, but `bossForDay` only rotates three.
   - Proposal: weekdays map to all seven, so a daily player meets each boss once a week, not every third day.
   - Before this ships, the four endless bosses need the §3 treatment (one new move each, a range rule and a punish window). Each has two moves today.
   - Endless keeps cycling all seven as it does now.
3. **An epithet on the band** (Gungeon), for example "THE WARDEN · keeper of the sealed wing". On the first meeting the band holds 0.5 s longer. Words only, no hints on how to beat it.

## 6. Looking the part

| Change | Detail | Who |
|---|---|---|
| **Size** | Target an on-screen body about 3× the diver's: 96 to 128 px, against the diver's ~32. Code scales each boss sheet to its hurtbox (`radius × 2.8 / frameW`) so 64 px and 160 px sheets both draw correctly. Bump the boss hurtbox from 34 to 40. | code (feel), plus 160 px sheets for the five 64 px bosses from Gemini |
| **Off the floor** | A soft dark ground shadow under the boss; a 2 px ink outline on the sprite; the arena dims to 70% outside a pool of light on the boss and the diver (a spotlight) | code (feel) |
| **Layers, readable** | Remove the orbiting squares and S-tendrils. Show the layer two ways: a **shell bar** in the layer's colour over the health bar (Hades armour), with the layer word on it; and the boss's **body tint and material** (an art overlay per layer, like plates for Plating or a honeycomb film for Barrier). A break bursts the shell (already in E4). | code (bar), Gemini (overlays) |
| **Each move a pose** | Every move in §4 gets its own sheet, `mutants/boss_<name>_<move>`. Code draws the danger shapes, so the hit always matches. | Gemini, with the list in ART-HOOKS |
| **Feel** | Boss hits flash and shake scaled to the boss; a heavy landing sound and screen shake on charges, slams and eruptions; one music stem per boss (backlog SND-3) | code (feel), music later |

## 7. How we judge it

- **Bots** (`tools/verify_build.mjs`): every balance bound holds. Boss fight time per strain stays within ±15% of today's. A new archetype measure (backlog BOSS-4) checks that dash builds clear no worse than the median.
- **Phone playtest:**
  - After one fight, can the tester name three of the boss's moves?
  - On the third meeting, did anything surprise them?
  - Did they ever take a hit they called unfair?
  - Can they point to the boss's current weakness without being told?

## 8. Build order (each slice ships alone)

| Slice | What | Autonomy | Touches |
|---|---|---|---|
| M1 | Size, shadow, outline, spotlight; shell bar replaces the orbiters | feel | `render/draw.js`, `waves.js` (radius) |
| M2 | Move framework: shuffle bag, range rules, layer unlocks, desperation trigger, shared telegraph helpers | rules | new `src/boss_moves.js`, `world.js` |
| M3 | The Warden's full set | rules | `warden.js` |
| M4 | The Amalgam's full set | rules | `tentacles.js` (to become `amalgam.js`) |
| M5 | The Lens's full set | rules | `lens.js` |
| M6 | Daily mutation and epithets | rules | `bosses.js`, entrance band in `draw.js` |
| M7 | Endless bosses to the §3 standard, then the 7-day rotation | rules | `endless_boss_attacks.js`, `bosses.js` |
| Art | 160 px bodies for 5 bosses, one sheet per new move, layer overlays | Gemini | `docs/ART-HOOKS.md` |

M1 goes first: it's the cheapest fix for "can't see it" and needs no balance change beyond the hurtbox. M3 is next, because the Warden is the cleanest test of whether a bigger moveset feels better. If it does, M4 and M5 follow the same pattern.

**As built: M1 (2026-11-04, waiting on a phone playtest):**
- **Size.** `bossBodyScale` draws each boss sheet at a whole multiple, aiming for `BOSS_BODY` (96 units, 3x the diver):
  - The 64 px sheets (the Warden, Dread Maw, Pyroclast, Vector and Rime Stalker) now draw at 3x. They used to come out 32 units across, the diver's size.
  - The 160 px sheets (the Amalgam and the Lens) stay at 1x.
  - The boss hurtbox goes from 34 to 40. Hurtbox-based telegraphs grow with it; the Warden's brace lane is "as wide as itself".
- **Shadow.** The boss's ground shadow sits at its scaled feet, read off the sheet's anchor, and is as wide as the body.
- **Layer rim.** A 2-unit rim in the current layer's colour (`LAYER_COLOURS`) traces the boss's silhouette.
  - It replaces `drawBossLayer`: the orbiting squares (swarm), the S-tendrils (flesh), and the hex-plate and honeycomb overlays.
  - `world/fx_boss_plating` and `world/fx_boss_barrier` are no longer drawn.
- **Light.** The boss floor was already 82% dark with one light on the diver (`depth.js`), which is why the bosses vanished into the floor.
  - The boss's body is now a second light (`BOSS_LIGHT`, 160 units), cut from the same darkness on a reused offscreen canvas so the two lights overlap cleanly.
  - This replaces the "dim outside a spotlight" idea in §6, which would have stacked a second darkness on the first.
- **Shell bar: not built.** The boss bar already has one segment per layer in that layer's colour. Putting the layer's *word* on it would give away the weakness that hit-word deduction asks the player to work out, so it stays as it is.
- **Balance:** `node --test` (976 pass) and `verify_build.mjs` give ALL GATES PASSED, with the bounds in `tests/balance.test.js` held after the hurtbox change.

**As built: M2 and M3, the Warden (2026-11-04, waiting on a phone playtest):**
- **Move picker** (`src/boss_moves.js pickMove`):
  - Range rules come first: within `close` (100) the close move, beyond `far` (210) the far move, unless it was the last move.
  - Otherwise a seeded shuffle bag of the layer's other moves, never the same move twice in a row.
  - The Amalgam and Lens will use the same picker.
- **The Warden's moves** (`wardenMoves`) are as §4:
  - layer 1: charge, bash, toss;
  - layer 2: ricochet, pound, bash, toss;
  - layer 3: triple, pound, bash, toss, plus lockdown once under 25%.
- **Plates are props** (`PROP_DEFS.plate`, weight 0, so the floor schedule never places one). They're solid, they're cover against enemy shots, and darts and dashes break them, all through the existing prop code. They last 8 s.
- **Not built:** the daily mutation, and a camera nudge for long lanes.
- **Playtest risk:** a ricochet's bounce lane can be off-screen when the Warden charges from far away. Edge arrows or a camera pull may be needed.
- **Balance:** 984 tests pass and verify_build gives ALL GATES PASSED, with every bound in `tests/balance.test.js` held. The 10-seed benchmark is unchanged (6620 kills), so its seeds don't decide much at the boss. Sentinel-day clear rates need a bot report of their own.

**As built: M4, the Amalgam (2026-11-04, waiting on a phone playtest):**
- **Moves** (`amalgamMoves`), in `tentacles.js`, kept under that name because the renderer and tests import it:
  - layer 1: slam, sacs (far), gulp (close);
  - layer 2: adds sweep and burrow;
  - layer 3: the cage replaces the slam, plus bloom once under 25%.
- **Slams** raise 1, 2 and 2 tentacles; the old three-tentacle ring became the **cage**: 5 of 6 places with one gap, all aimed at the ring's centre, rising in turn.
- **Egg sacs replace the old once-per-layer brood.** Each is a prop that hatches 2 swarmers after 1.5 s. A dash through it, or darts crossing it, breaks it first. This gives dash builds a job at the boss (backlog BOSS-1).
- **Burrow:** the boss *is* the ripple. It can be shot while under, touching it costs nothing, and it trails the diver at 260 units/s.
- **Bloom:** a 1.5 s warning band, then a 50-unit wall on every side that stays. A diver caught in the band as it rises is pushed in and loses 1 heart.
- **Playtest risks:** the gulp's pull is new for a daily boss; the bloom shrinks an already cramped late fight.

**As built: M5, the Lens (2026-11-04, waiting on a phone playtest):**
- **Moves** (`lensMoves`):
  - layer 1: sweep, fan (far), refract;
  - layer 2: adds twin and spiral;
  - layer 3: the cage replaces the sweep, plus overload once under 25%.
- The Lens has no close-range move: it is the boss you have to get close to.
- **The twin moved from layer 3 to a layer 2 move**, as in §4.
- **Crystals are props.** They're solid, they're cover, and 6 hits break one. Each has a facet; a beam that enters a crystal leaves along that facet, and its total length stays 220.
  - Refract puts 2 crystals either side of the line to the diver, with their facets turned towards where the diver is.
  - Crystals clear when a layer breaks.
- **Spiral:** volleys of 4 arms every 0.15 s for 2 s, with at most 28 shards live. Then the Lens is dizzy for 1 s, which is the opening.
- **Cage:** 3 crystals 120 units out from the Lens, with beams from the centre to each crystal and from each crystal to the next. The ring turns at 0.6 rad/s for 3 s. Touching a beam costs 2 hearts, once.
- **Overload:** 2 crystals 90 units either side of the diver, square to the line from the Lens, so the diver has 1.5 s to reach a shadow. Outside the shadows the flash costs 3 hearts.

**Balance finding (2026-11-04, after M5): the movesets made each boss's day about half as clearable.**

Synergy bot clears, 4 days × 10 seeds per boss; "before" is `2164e0e`, M1 without the movesets:

| Boss | Before | After |
|---|---|---|
| Warden | 4/40 | 1/40 |
| Amalgam | 15/40 | 7/40 |
| Lens | 26/40 | 18/40 |

- The suite's bounds still hold, because they average over many days, but this breaks §3.5: harder should come from *kinds* of attack, not from damage per second.
- **Why:** the new moves come more often (a gap after every move) and most cost 2 hearts.
- **Ablation on the Lens:**
  - with no overload, 22/40 clear;
  - with the overload at 2 hearts and the spiral capped at 16 shards, 19/40;
  - with sweep and fan only, 10 seeds on one day give about the old rate, within noise.
- **Caveat:** the bots can't read shadows, gaps or plates, so for people the drop may be smaller.

**Balance pass (2026-11-04):**
- **The main cause wasn't the new moves' hearts.** Counting hearts lost by source showed it: the new moves are short, so a fight has more gaps between moves, and in those gaps the Warden (2.2×) and Lens (2×) chased the diver down. Contact hits on Lens days rose from 258 to 366 hearts.
- Lowering only the new moves' hearts barely moved the clear rates.
- **The measure:** the mean number of layers broken per boss attempt (a clear counts 3), over 8 days × 10 synergy seeds per boss. It is steadier than clears alone, which are 4 to 20 per boss and noisy.

| Boss | Before movesets | Movesets, untuned | Shipped | Change |
|---|---|---|---|---|
| Warden | 1.96 (17 clears / 71) | 1.59 (6) | **2.06 (25)** | chase 2.2 → 1.8; bash 2 → 1 heart |
| Amalgam | 2.03 (19 / 67) | 1.67 (9) | **1.93 (15)** | gaps 1.6/1.4/1.2 → 2.0/1.8/1.6 s; gulp, sweep and burrow 2 → 1 heart |
| Lens | 2.55 (46 / 73) | 2.33 (35) | **2.51 (42)** | chase 2.0 → 1.5 |

- The desperation moves keep their full cost (lockdown, bloom, overload), and so do the original attacks: the charge, pound, slam and sweep beam.
- The tuning scripts lived in the session's scratch folder. To repeat a check, compare `simulateRun(day, "synergy", seed)` across those 8 days of the strain.

**As built: M6, daily mutations and epithets (2026-11-05, waiting on a phone playtest):**
- **Mutations** (`bosses.js MUTATIONS`, `mutationForDay(key)`). Each daily boss has four; the day's one is seeded from `rngFor(key, "mutation")`, so it is the same for everyone. Endless bosses have none.
  - The Warden: **Twin Charge** (every charge and ricochet runs twice before the stun), **Iron Rain** (5 plates a toss), **Aftershock** (every pound rings twice, the gap turning), **Long Shield** (bash reach 55 → 85).
  - The Amalgam: **Teeming Brood** (5 sacs), **Deep Burrow** (the ripple trails 1.8 s, not 1.2), **Many Arms** (one more tentacle per slam), **Long Arm** (sweep 240 → 320).
  - The Lens: **Third Crystal**, **Starburst** (6 spiral arms), **Wide Sweep** (120° sweeps), **Quick Beam** (a sweep in 1.5 s, not 2).
  - *Acid Brood* from §5.1 became Teeming Brood: a puddle is a new hazard type; more sacs reuse what is there. Provisional, like the rest.
  - A mutation is a set of constant overrides. Each boss module reads its constants through `wardenTune(e)` / `amalgamTune(e)` / `lensTune(e)`, and the renderer does too, so the drawn shapes match.
- **The band** now reads SPECIMEN / name / epithet / layers / the mutation in danger yellow. Long names shrink to fit (THE PRISM CORE was clipped before).
- **Epithets** (`bosses.js EPITHETS`) for all seven strains. Words only.
- **First meeting:** the entrance cue is 0.5 s longer (`FIRST_MEET_HOLD`) when no earlier dive on that boss's days reached its floor (`game.js`, from the run history).
- **Floor-card portrait:** it showed the Amalgam on every day; it now shows the day's boss (`world.js bossStrain`), every boss drawn 96 units wide with its frame's bottom on the line.
- **Balance:** layers broken per boss attempt with each mutation forced, 8 days × 10 synergy seeds from 2026-10-27 (about 60 attempts each, standard error about 0.14):

| Boss | None | Mutations |
|---|---|---|
| Warden | 2.02 | Twin Charge 1.92, Iron Rain 1.97, Aftershock 1.81, Long Shield 1.92 |
| Amalgam | 1.70 | Teeming Brood 1.74, Deep Burrow 1.74, Many Arms 1.64, Long Arm 1.68 |
| Lens | 2.42 | Third Crystal 2.44, Starburst 2.42, Wide Sweep 2.44, Quick Beam 2.41 |

  - All within noise of no mutation. Aftershock is the hardest, but softening its rings to 1 heart gave exactly the same 1.81: the bots never stand in a pound, so they can't say how hard it is for a person.

**As built: M7, the endless bosses and the seven-day rotation (2026-11-05, waiting on a phone playtest):**
- **Rotation** (`bossForDay`): one boss per weekday, in the order `ART-HOOKS.md` already named: Monday the Warden, Tuesday the Amalgam, Wednesday the Lens, Thursday the Dread Maw, Friday the Pyroclast, Saturday the Vector, Sunday the Rime Stalker. `BOSS_LAYERS` now holds all seven (`ALL_BOSS_LAYERS` is the same object), so the stats, archive and journey screens list seven specimens.
  - Past results are re-read under the new rotation: a dive filed on an old Sentinel day that is now a Thursday counts as a Dread Maw dive.
- **The four bosses** (`endless_boss_attacks.js`) now pick moves with `pickMove` (close 90, far 220) instead of alternating two. Each kept its two moves and gained one, plus a punish window:

| Boss | Close | Far | New (bag) | Opening |
|---|---|---|---|---|
| Dread Maw | Gnash: 3 stepping bites, 100° cone (Monster Hunter's Deviljho) | Lure, then snap | (prowl stays in the bag) | Beached 1 s after a prowl (Hornet's skid) |
| Pyroclast | Steam vent, 90° safe behind | Geysers | Magma Lob: 3 globs leave 3 s lava pools (Hades' Lernie) | Overheated 1 s after a vent |
| Vector | Nanite Nova: 0.9 s charge, 80-unit burst (Teostra's supernova) | Artillery fan | (grid stays in the bag) | Reboot 1 s after the grid |
| Rime Stalker | Scythe | Spikes | Blink: a mark past the diver, reappears and cleaves back (Soul Master) | Frozen 1 s after a blink |

- While a body move runs (lure, prowl, gnash, vent, nova, scythe, blink), touching the boss costs nothing extra: the move's own hit stands in for it, as the Warden's charge does. Before this, a prowl or blink through the diver cost its own hit plus a 2-heart touch.
- **Mutations:** four each, as M6: Twin Prowl, Deep Lure, Long Prowl, Feeding Frenzy; Wide Vent, Geyser Field, Slow Cooling, Magma Rain; Dense Fire, Long Wires, Wide Nova, Live Wires; Deep Frost, Long Scythe, Wide Cleave, Quick Blink.
- **Balance.** These bosses were only ever tuned for endless, where the build is strong. On daily days, untuned, layers broken per boss attempt were Dread Maw 0.72, Pyroclast 1.31, Vector 2.18, Rime Stalker 0.48 (the daily three sit near 2.0).
  - Counting hearts by source showed 2-heart spot attacks the bots walk into (geysers, spikes, the blink), double hits from body moves, and fast chasing.
  - Shipped: Dread Maw chase 1.8 → 1.2, prowl and snap 2 → 1 heart; Pyroclast geysers and magma 1 heart, geysers 2 a time (not 2 + layer), no glob on the diver's own spot; Rime Stalker chase 2.1 → 1.2, spikes and blink 1 heart, spikes 2 a time, blink reach 60 → 35 past its body; the body-move rule above.
  - After merging `feat/bosses` (boss hp ×5.0, 6-seed gate), 8 days × 10 synergy seeds each: Warden 1.99, Amalgam 2.21, Lens 2.04, Dread Maw 1.59, Pyroclast 1.93, Vector 2.03, Rime Stalker 1.59.
  - The Dread Maw and the Rime Stalker stay the hardest for bots. Much of the Rime Stalker's damage is the blink: the bot kites away from the boss, which is straight into the mark. A person who reads the mark steps aside. Playtest question.
