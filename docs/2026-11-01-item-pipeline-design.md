# Daily Lab — Item Pipeline Design (WO1, draft for Mathew's approval)

Written by Claude on 2026-11-01. This covers work order 1 in `docs/CODEX-HANDOFF-2026-10-27.md`.

## 1. Why

Mathew's playtest:
- "Everything should be able to be combined with everything."
- "At the end of the game you're still shooting the same basic boring projectile."
- "I don't want to make the path clear."

What the code does today:
- Synergy is a hand-written list of 24 pairs (`src/reactions.js`).
- Pierce, bounce and split are faked as instant extra hits (`src/combat.js` header). The dart never changes.
- Offers lean toward those pairs (`src/offers.js`).

## 2. Decided (Mathew, 2026-11-01)

1. **Offers are fully random** within the daily seed, with no synergy lean. The hidden boss-counter guarantee stays.
2. **Named combos stay hidden on cards.**
   - The existing first-fire banner announces one when it first triggers.
   - It is also logged on the result screen and the synergy web.
3. **Strong items carry drawbacks** (Isaac-style trade-offs).
4. **The pool is cut from 49 to about 30 items** (31 proposed below), most of which change the shot's behaviour.

Already decided earlier:
- No synergy or counter signposting on pick cards. Cards show only the item's own effect, its element tag and the build strip.
- Same seed, same offers.
- No emojis.

## 2b. Decided in the 2026-11-01 interview (Mathew)

**Pool**
- The 31 items above are approved.
- About 8 scaling items are added, for **about 39** in total.

**Scaling items**
- They grow from four triggers: **kills**, **floors survived**, **taking risks** (near-misses, dashing through threats, time at low hearts) and **statuses applied**.
- **Curve, per item:**
  - Some use a **soft cap**: fast early growth with diminishing returns.
  - Others use a **hard cap that pays off**: at the cap the item **evolves**, Vampire Survivors style. It becomes a stronger version with a new behaviour, a banner fires, and the icon changes.
- **Stack loss:** only a few high-ceiling, risky scalers lose stacks when you're hit. Most keep what they earned.
- **Size growth:** the hitbox grows too, which is a real cost. It also gives **bigger shots, more damage and extra max hearts** at size steps.

**Build of the day**
- Each seed has a **hidden daily buff** that changes behaviour, not only numbers, for example "today, bounces also split" or "today, kill blasts chain".
- It is never shown during the run.
- It is revealed on the **result screen** and the share card.

**Reels: all-tempting choices (TFT style)**
- All 3 cards in a reel share **one rarity**.
- The rarity order of a run's reels is **seeded per day**: the same for every player, and different each day.

**More decisions (same interview)**
- **Daily buffs** come from a hand-written list of about 15–20 twists, each tested to be broken but fun. One is picked per seed.
- **How strong the build of the day is:** it makes a clear likely, not certain. A bot that plays the buffed build should clear about **60–70%** of the time, and the boss can still kill you.
- **The buff must be findable:** today's reels guarantee at least **2 items** from the buffed family somewhere in the run. They sit among equally tempting cards.
- **Mythics:** some days' rarity order includes one all-mythic reel.
- **Pods** give one rarity below the next reel.

### The 8 scaling items (approved)

| Item | Grows from | Curve | Evolves into | Loses stacks when hit? |
|---|---|---|---|---|
| Bloodlust Meter (common) | kills: +damage | soft | — | no |
| Glutton Gland (rare, new) | kills: size up (shots, damage, +1 max heart per step; bigger hitbox) | soft | — | no |
| Kill Spree Fever (prismatic) | kills: +fire rate | hard cap at 150 | **Frenzy**: every 10th shot fires a free volley | no |
| Veteran's Itch (rare) | floors cleared: +damage and +crit | hard cap at floor 5 | **Old Salt**: +50% damage to the boss's current layer | no |
| Desperado Dose (rare, reworked) | near-misses: +crit | soft | — | yes, half |
| Daredevil (prismatic, new) | dashing through enemies or bullets: +fire rate | hard cap at 40 | **Ghost Run**: each dash leaves a decoy that fires | yes, all |
| Pilot Light (rare, reworked) | burns applied: burn grows | soft | — | no |
| Chain Gang Grin (prismatic, reworked) | chain hits: +1 arc per 40 | hard cap at +3 | **Storm Cell**: chains leave a static field | no |

The near-miss triggers need enemy bullets, which arrive in work order 2. Until then, Desperado Dose counts near-misses with enemy bodies.

### Starting daily buff list (to grow to about 15–20)

1. Bounces also split.
2. Kill blasts chain. This is the only buff that lets an explosion set off further explosions.
3. Orbiting shots stay up twice as long.
4. Slowed enemies take double burn damage.
5. Size growth doesn't enlarge your hitbox.
6. Chain arcs heal, through the shared 8 s heal cooldown.
7. Every echo copy is a crit.
8. Dashing instantly reloads your shot.

## 3. The pipeline

On every pick, `buildShot(owned, weapon)` produces one **Shot spec**. Every fired shot is an instance of that spec. Modifiers apply in this fixed order:

```
weapon base → count → path → body → size/speed → on-hit (pierce/bounce/split/chain) → element status → visuals
```

| Family | Field(s) | Combine rule |
|---|---|---|
| Count | `count`, `spread°`, `echo` | `count` is additive. `spread` widens with count. `echo` re-fires the volley 0.15 s later. |
| Path | `path` ∈ straight, boomerang, orbit | **Override**, priority orbit > boomerang > straight |
| Homing | `homing` (turn rate) | **Flag**, works with any path |
| Body | `body` ∈ dart, bubble, spear, laser | **Override**, priority laser > spear > bubble > dart |
| Size / speed | `size×`, `speed×` | Multiplicative |
| On-hit | `pierce`, `bounce`, `split`, `chain` | Counts are additive. Split shards and chain arcs never split or chain again. |
| Status | element (rotates per dart over owned elements, as today) | Unchanged |
| Stats | damage, fire rate, crit, hearts, speed, dash | Additive percentages, as today |
| On-kill / dash | explode, heal (gated), helper, black hole, shockwave, trail | As today |

### Bodies, and how they take the other families

The goal is that every pair gives a defined result with no per-pair code.

| Body | Base behaviour | count | boomerang | orbit | homing | pierce/bounce/split |
|---|---|---|---|---|---|---|
| dart | the current shot | fan | flies out and back, hitting on both legs | circles you once, then flies out | curves | as listed |
| bubble | slow and big, pops into a splash at end of life | fan | returns, then pops on you (no damage to you) | a shield ring of bubbles | drifts toward the target | the pop splits |
| spear | pierces everything, longer, slower | fan | returns, piercing again | a spinning spear ring | curves | bounce works; pierce is already infinite |
| laser | an instant beam along the aim line, pierces everything, short tick | a fan of beams | ignored | a **sweeping beam** that rotates around you | snaps to the nearest enemy (it already does) | bounce reflects the beam once off a wall; split forks the beam at the first hit |

### Proc coefficients

These replace the blunt 50% reaction cap. Every damage source carries a `proc` value:
- shot 1.0;
- split shard and chain arc 0.5;
- explosion 0.5;
- breakthrough 0.25;
- dash effects 0.5.

How `proc` is used:
- The chance of an on-hit effect is multiplied by `proc`.
- On-kill effects need `proc ≥ 0.5` on the killing blow. Breakthrough kills never set off other on-kill effects.
- This stops off-screen chain wipes without blunting single big hits. The 50% cap is deleted once the balance tests pass without it.

### Performance guard

- At most 120 live player shots. When full, the oldest echo copies are skipped first.
- A laser counts as one shot.

## 4. The proposed item pool (31)

Notes on the table:
- **Kept** ids keep their committed icon.
- **New** ids need a Gemini icon. Until then they show a code-drawn shape, never an emoji.
- Drawbacks are in *italics*.
- Levels 1–3 still scale damage numbers. Chain count also scales by level.

**Common (12)**

| id | Effect | Element |
|---|---|---|
| rage-juice | +20% damage | kinetic |
| twitch-finger | +15% fire rate | kinetic |
| beefcake-gland | +1 heart | kinetic |
| jet-heels | +12% move speed | kinetic |
| fizzy-legs | dash recharges 15% faster | cryo |
| needle-nose | shots pierce 1 | nanites |
| boing-bullets | shots bounce off walls once (real bounce now) | gravity |
| daisy-zapper | hits arc to 1 foe (2 at L2, 3 at L3) | nanites |
| smoldering-spit | hits burn | plasma |
| pocket-boom | kills pop a small blast | gravity |
| skid-marks | dash leaves a burning streak | plasma |
| lucky-tooth | +12% crit, crits hit harder (moved down from rare) | kinetic |

**Rare (9)**

| id | Effect | Element |
|---|---|---|
| prism-splitter | hits release 2 shards | cryo |
| frostbite-fang | hits slow 35% | cryo |
| eagle-eyeballs | **homing**: shots curve to foes, *−10% damage* | nanites |
| fountain-fangs | every 8 kills, +1 heart (shared 8 s heal gate) | radiation |
| mini-me-maker | kills may spawn a helper | nanites |
| quake-boots | dash sends out a shockwave | gravity |
| glass-cannon-heart | +60% damage, *−2 max hearts* | radiation |
| **bubble-lung** (new) | **bubble body**: big slow shots that pop in a splash, *−30% shot speed* | cryo |
| **return-tide** (new) | **boomerang path**: shots fly back, hitting twice, *−20% range* | gravity |

**Prismatic (6)**

| id | Effect | Element |
|---|---|---|
| ricochet-rapture | shots bounce 3 times | kinetic |
| skewer-storm | **spear body**: pierces everything, *−25% fire rate* | nanites |
| bullet-hose-gland | **spray**: +2 shots per volley, *−30% damage per shot* | kinetic |
| wrecking-skull | +50% damage, **shots 1.5× bigger**, *−15% shot speed* | radiation |
| volcano-burp | kills erupt in a huge blast | plasma |
| **moon-gland** (new) | **orbit path**: shots circle you once before flying out | gravity |

**Mythic (4)**

| id | Effect | Element |
|---|---|---|
| echo-of-violence | **echo**: every volley fires again 0.15 s later | nanites |
| black-hole-burps | kills open black holes | gravity |
| immortal-meat-pact | +3 hearts, +30% damage, *−15% move speed* | radiation |
| **abyss-lantern** (new) | **laser body**: shots become beams, *−40% fire rate* | plasma |

**Cut (22 of today's 49)**

| Tier | Cut |
|---|---|
| Common | fang-multiplier, spare-guts, loot-goblin, gut-snack, bloodlust-meter, desperado-dose |
| Rare | chain-gang-grin (folded into daisy-zapper levels), pilot-light, overcharged-spleen, cheetah-glands, ironclad-liver, revenge-pinata, mirage-mojo, hoarders-hunger, veterans-itch |
| Prismatic | crit-cathedral, phase-stomp, level-up-lunacy, kill-spree-fever, last-gasp-glory |
| Mythic | midas-apocalypse, shadow-legion |

That leaves 27 kept items. Adding the 4 new ones gives 31.

**Elements per pool:**

| Element | Items |
|---|---|
| plasma | 4 |
| radiation | 4 |
| nanites | 6 |
| gravity | 6 |
| cryo | 4 |

Every element can still be found for the counter guarantee.

## 5. Breakthroughs (named combos, hidden)

- Cut the 24 pairs to about **8**. Each one has to use two kept items and make a visible event, for example:
  - BLOOD OPERA, but healing only through the shared 8 s gate, never `heal: 10`;
  - KALEIDOSCOPE: prism-splitter + ricochet-rapture;
  - EVENT HORIZON: black-hole-burps + volcano-burp.
- Breakthroughs carry `proc 0.25` and never chain into each other.
- They are announced by the existing first-fire banner, plus the result screen and the web.

## 6. Visible power growth

The shot's look comes from the spec:

| Aspect | Comes from |
|---|---|
| Sprite / shape | the body family. dart = `shot_player.png`; bubble, spear and laser are drawn in code until Gemini delivers `shot_bubble`, `shot_spear`, `beam_*`. |
| Colour | the dart's element |
| Scale | `size×` |
| Trail | homing, boomerang or orbit |
| Count | visible |

A late run should read at a glance: a fan of three big homing bubbles is a different game from a single dart.

## 7. Knock-on changes

- `src/offers.js`: remove the lean slot and keep the counter guarantee.
- `src/harness.js`: the "synergy" bot can't use pair links any more. New rule: prefer a body or path item if it owns none, then count, then on-hit, then the highest rarity. The balance targets stay as they are; retune `hpMult` / `BOSS_HP_MULT`, never the bounds.
- `src/combat.js`: delete the "approximated as immediate extra hits" code. Pierce, bounce and split become real shot behaviour in `world.js`.
- Ids that are cut are removed from:
  - `AUGMENT_ELEMENT_MAP`;
  - the reaction list;
  - the icons manifest. Icons stay on disk; only the code drops them.

## 8. Acceptance

- A test fires **every pair** of the 31 items (465 pairs) for 5 s of sim: no throws, no NaN, and the shot cap is respected.
- Deterministic snapshot tests for about 6 named pairs, for example laser + orbit, bubble + split, spear + boomerang.
- Pick UI: no synergy or counter text, which a test asserts.
- The late-run shot differs visibly from floor 1. This is checked on the phone.
- `node --test` and `verify_build` stay green, and the balance tests stay in range.

## 9. Questions for Mathew before the plan

1. **The final cut.** Approve the 31 above, or swap some in or out? The cut items I'd most consider bringing back are phase-stomp, last-gasp-glory and shadow-legion.
2. **The 4 new items.** Do bubble, boomerang, orbit and laser cover the verbs you want? A wave path or a "sticky mine" body are alternatives.
3. **The laser as the mythic body.** Is it OK that the strongest-looking body is the rarest?
