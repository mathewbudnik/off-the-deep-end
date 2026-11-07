# Mythics as abilities

**Status:** proposal. Mathew picks, then it is built and tuned by playtest. The rules of `2026-11-01-item-pipeline-design.md` still apply: real numbers on cards, the proc-coefficient rule, and no hints about synergies.

**The ask (Mathew, 2026-11-07):**
- A mythic should feel like an almost game-breaking moment that changes how you play, not a bigger number. Slightly overpowered is fine for now.
- Black Hole Burps should be one of the most memorable items. The animation is good, but the effect is weak. Make it a real room-shaping tool.
- Immortal Meat Pact should keep its survival role, but as an ability or a moment, not more hearts.
- Echo of Violence's double damage is strong, but it is a plain stat check. Give it its own mechanic.
- Shadow Legion and the dash-laser mythic are the bar to match.
  - Assumption: "the dash-laser mythic" means Shadow Legion's clones, which fire cyan laser tracers. There is no other dash mythic in the code. If a different item was meant, tell me which.
- New mythics are welcome if they are utility and change the game.

## The rule every mythic follows

The shared pattern in the prior art is that a top-tier item **adds a new verb or a new rule**, and leaves the numbers alone:
- Vampire Survivors evolutions turn a weapon into a different weapon.
- Risk of Rain 2 red items, such as Ceremonial Dagger and Brilliant Behemoth, change what a kill or a hit does.
- Hades Legendary and Duo boons, such as Athena's Divine Dash, change what a button does.
- Binding of Isaac's Brimstone and Mom's Knife replace your tears.

So each mythic below:
1. **gives the player a new decision** (where to stand, when to dash, who to shoot);
2. **has a big, readable moment** you would clip and share;
3. **has a hard limit** that keeps it from wiping the screen or breaking endless.

**Fixed limits for all of them** (these keep endless finite for the daily board):
- Nothing gives permanent invulnerability. Every invulnerable window is short and limited per run or by a cooldown.
- No mythic deals percent-of-health damage to a boss. Boss damage stays a multiple of your dart damage.
- Nothing stops, holds or slows a fully enraged boss (`ENRAGE_OUTRUN`). Bosses are never pulled, held or turned to gold.
- `BLACK_HOLE_CAP`, `AOE_HOOK`, `CHAIN_PROC` and `REACTION_HP_CAP` stay as they are.
- `tests/balance.test.js` bounds stay as they are, and the kiting sim must still show 0/8 survivors.
- Icons for new items are two-letter placeholders (no emoji). Each item names its art hook for the art pass.

---

## 1. Black Hole Burps: the Gut Vortex

**Now:** 30% of kills open a small, short hole (radius 70, 2.5 s) that pulls slowly (60/s). You rarely notice it.

**Proposal:**
- **Charging.** Kills fill a Burp meter. It takes 10 kills at L1, 8 at L2 and 6 at L3. A dart kill always counts; any other kill counts `CHAIN_PROC` of the time.
- **The burp.** When the meter is full, the diver burps a black hole onto **the densest crowd within 220 of you**. A short purple arc shows where it is going, so the player can see it coming and play around it.
- **The vortex.** Radius 110, lasts 3 s.
  - It pulls every non-boss foe within 2x its radius at 180/s, three times today's pull.
  - Foes in the inner third are **held**: they can't move or shoot.
  - Grunt shots that enter the vortex are swallowed.
  - It grinds at today's damage per second, scaled by your damage.
- **The collapse.** When it ends, the hole spits everything out in a blast of radius 110.
  - The blast deals 3x your damage, plus 0.5x for every foe it swallowed (counted up to 10).
  - It throws the survivors outward, so the room opens up.
- **Bosses:** a boss takes the grind and the blast, but is never pulled or held, and boss shots are never swallowed.

**Why it changes play:**
- The vortex turns a crowd into a single target, so it shapes the room.
- The player starts herding foes into it, and steps into the calm eye of it to escape being surrounded.
- The meter is visible, so the player times big fights around a full burp.

**Prior art:**
- Enter the Gungeon's Black Hole Gun pulls both enemies and bullets.
- Binding of Isaac's Black Hole pulls enemies and absorbs projectiles.
- Risk of Rain 2's Primordial Cube drags a crowd together to set up area damage.

**Limits:**
- One burp per full meter, and `BLACK_HOLE_CAP` still applies.
- The held state ends with the hole, and never affects a boss.
- The collapse damage is capped by the swallowed count.

**Optional variant for playtest:** instead of the densest crowd, the next dash leaves the hole where the dash started, so you dash out and the vortex eats where you were. It gives more control, but adds a fourth dash mythic.

**Art hook:** `fx/gut_vortex` (the hole, the held ring and the collapse burst), plus the existing jar on the tank, which fills with the meter.

## 2. Immortal Meat Pact: Meat Frenzy

**Now:** +3 hearts and +30% damage.

**Proposal:**
- **Hearts:** +1 heart (down from +3). The +30% damage is removed.
- **The pact.** A hit that would kill you starts **Meat Frenzy** instead.
  - It lasts 4 s at 0 hearts.
  - During it you can't be hurt, move 60% faster, and your darts deal double damage.
  - Every kill during the frenzy restores 1 heart, up to 3.
- **When the frenzy ends:** with at least 1 heart you live on; with none you die.
- **Charges:** 1 per run at L1, 2 at L2, 3 at L3. Each pip shows on the HUD.

**Why it changes play:** the last hit becomes a moment. Instead of a game-over screen you get a 4-second fight for your life, and how well you fight decides whether you live.

**Prior art:**
- Borderlands' Fight For Your Life: when downed, get a kill to get back up.
- Hades' Death Defiance: a limited number of saves per run, shown as pips.
- Risk of Rain 2's Dio's Best Friend: one revive per stack.

**Limits:**
- Charges are fixed per run and never refill, so endless still ends.
- The frenzy never touches a boss's speed or enrage.
- An enraged boss alone gives few kills, so the frenzy is a real gamble late in endless.

**Art hook:** `hero/meat_frenzy`, the diver drawn raw red with a heartbeat ring, and `ui/pact_pip`.

## 3. Echo of Violence: Delayed Echo

**Now:** every hit lands again at once, for 100% of its damage.

**Proposal:**
- **The bank.** Every dart hit banks 80% of its damage on the foe (128% at L2, 176% at L3).
- **The echo.** 1.0 s after the first banked hit, the whole bank goes off as one big hit with one big number.
- **The ripple.** The echo then ripples to the 2 nearest foes within 100, each taking half the bank.
- **Kills:** an echo kill fuels on-kill items like a dart kill. A ripple kill counts `CHAIN_PROC` of the time.

**Why it changes play:**
- Tag and leave: spray a group, turn away, and watch it go off behind you.
- Spreading your fire across a crowd becomes the right move.
- The numbers get large because damage collects into one hit: one big number instead of many small ones.

**Prior art:**
- Hades' Doom (Ares): hits curse a foe, and the curse deals a burst after a delay.
- Path of Exile's delayed-damage effects, which collect damage and release it in one hit.
- Hades' Dionysus Hangover: the damage stacks while you keep hitting.

**Limits:**
- The echo is a multiple of dart damage, so a boss can't be killed by percent damage.
- The ripple happens once per echo and never ripples again.
- The total damage is close to today's 2x, so the change is in feel more than in strength.

**Art hook:** `fx/echo_mark`, a ring that tightens on the foe and pops; it reuses the ghostly arm piece.

## 4. Midas Apocalypse: Gilded Statues (Mathew didn't name it, but it is a stat item too)

**Now:** every kill bursts, plus 15% damage.

**Proposal:**
- **Statues.** Every 4th dart kill, and every elite kill, leaves a **gold statue** of the foe instead of a corpse.
  - Statues are solid: grunts walk around them, and grunt shots stop against them.
  - Each lasts 6 s, and at most 4 stand at once.
- **The payoff.** Dashing into a statue shatters it into gold shards, a blast of radius 80 for 3x your damage. A statue that times out shatters for half.
- The +15% damage is removed.

**Why it changes play:** you build your own cover and your own bombs, then choose where to fight and when to set them off.

**Prior art:**
- Binding of Isaac's Midas' Touch turns enemies into gold statues that you can shatter.
- Hades' Demeter boons freeze enemies.

**Limits:**
- Bosses walk through statues and break them.
- The statue cap stops you from walling off the room.
- Shards follow the `AOE_HOOK` and `CHAIN_PROC` rules like any kill blast.

**Art hook:** `fx/gold_statue` (a tinted silhouette of the dead foe) and `fx/gold_shatter`.

## 5. New: Panic Gland (Witch Time)

- **The trigger.** A dash that slips past an enemy shot or a foe's attack while it is live (within 24 units of it) sets off **Panic Time**.
- **Panic Time:** for 2 s (2.6 s at L2, 3.2 s at L3), every non-boss foe and every enemy shot moves at 30% speed.
  - A boss that is not enraged moves at 70% speed.
  - A fully enraged boss ignores it, which is the existing rule.
- **Cooldown:** 6 s.

**Why it changes play:** a close call becomes a reward, so the player starts dashing toward danger on purpose. It is a skill item, and it feels great when it fires.

**Prior art:**
- Bayonetta's Witch Time: a perfect dodge slows the world.
- NieR: Automata's perfect evade.
- Touhou's graze, which rewards close calls.

**Limits:**
- The cooldown.
- The enraged-boss rule.
- It never makes you invulnerable, beyond the dash's own i-frames.

**Icon:** `PG`. **Art hook:** `fx/panic_time`, a desaturated screen tint with a clock ring.

## 6. New: Mirror Mucus (deflecting dash)

- **The deflect.** Enemy shots your body touches during a dash are thrown back toward their shooter as your own darts.
  - They deal dart damage, at proc coefficient 0.5.
  - They can't crit.
- **Range:** shots within 40 of you when the dash starts are also caught.
- **What it can't deflect:** beams, charges, slams and tentacles. Those are not shots.

**Why it changes play:** ranged enemies become ammunition, and the dash becomes an attack against them.

**Prior art:**
- Hades' Athena Divine Dash: the dash deflects projectiles.
- Enter the Gungeon's blanks clear the bullets around you.
- Katana Zero: a slash returns bullets.

**Limits:**
- It works only on dashes, so the dash cooldown limits it.
- A deflected boss shot deals dart damage, never percent damage.
- It doesn't stop any boss attack except its shots.

**Icon:** `MM`. **Art hook:** `fx/mirror_flash`, a shimmer on the diver during the dash.

**Note:** this is the third dash mythic, with Shadow Legion and Panic Gland. If that is too many, pick one of Panic Gland and Mirror Mucus.

---

## What stays the same

- **Shadow Legion** is unchanged. It is the bar the others have to match.
- **Reactions keep working:**
  - Absolute Zero and Event Horizon need Black Hole Burps, and keep their own on-kill singularity;
  - Golden Age needs Midas;
  - Blood Opera needs the Meat Pact.
- **Item ids don't change,** so runs, logs and the art pieces stay valid. Only the cards' rule lines and stat lines are rewritten, with real numbers.

## How it will be checked

- **A unit test for each mechanic:**
  - the meter fills and the burp fires;
  - held foes can't shoot;
  - the frenzy saves you and its charges run out;
  - the echo goes off at 1.0 s and ripples once;
  - statues block and shatter;
  - Panic Time skips an enraged boss;
  - a deflected shot hits the shooter.
- **The boss guarantees:** a test that a boss is never pulled, held, gilded or slowed while enraged.
- **The gates:** `node --test`, `node tools/verify_build.mjs` ("ALL GATES PASSED"), and the kiting sim at 0/8 survivors.

## Your call

- Pick any of 1–6, including "keep as is" for any of them.
- The default if you just say go: 1, 2 and 3 (the ones you asked for), plus 4, plus one of 5 or 6.

---

# Round 2 (Mathew, 2026-11-07)

**Mathew's calls:**
- Gilded Statues: no. Midas Apocalypse stays as it is.
- Echo of Violence stays as it is. He liked the damage bank idea, and it needs more thought, especially how it works on a boss and how it is animated.
- Immortal Meat Pact keeps its name and becomes a Fight For Your Life save card: insane damage and regeneration.
- Black Hole Burps keeps its name and becomes a Clash Royale Tornado.
  - Holes spawn more often, deal less damage, and grow.
  - They suck foes in and hold them, so they are mainly movement control.
  - The core still kills most of what it holds.
  - The damage scales with your damage.
- Panic Gland and Mirror Mucus: no, they're not strong enough. He does want a mythic that changes how dashing works.

## Building now

### Black Hole Burps: the Tornado

- **Spawning:** 50% of kills open a hole (up from 30%). `BLACK_HOLE_CAP` (2 at once) still applies.
- **Growth:** each hole starts small, at radius 35, and grows to 110 over its 3.5 s life.
- **The pull:** everything inside is dragged inward at 170/s. That is faster than any grunt walks (runners walk at 115), so foes can't walk out of it.
- **The core:** foes in the inner third are **held**, so they can't move, bite or shoot.
- **Damage:** the rim grinds lightly. The core grinds at 5x the rim, enough to kill most grunts it holds. Both scale with your damage.
- **Bosses:** a hole is never able to pull or hold a boss. This now applies to every black hole, reaction holes included. A boss only takes the grind.

**Prior art:**
- Clash Royale's Tornado drags troops to its centre and deals light damage; its value is where it moves them.
- Isaac's Black Hole and Gungeon's Black Hole Gun.

### Immortal Meat Pact: Fight For Your Life

- **The trigger.** A hit that would kill you starts **Fight For Your Life** instead, at 1 heart.
- **For 5 s:**
  - you can't be hurt;
  - you deal +200% damage and fire 50% faster;
  - you regenerate 1 heart every second.
- **Hearts:** +1 heart, kept from the old card; the +30% damage is gone.
- **Charges:** 1 save per run per level (L1 1, L2 2, L3 3).
- **Endless:** charges never refill, so endless still ends.

**Prior art:**
- Borderlands' Fight For Your Life.
- Hades' Death Defiance, with charges shown as pips.
- Risk of Rain 2's Dio's Best Friend.

## For Mathew to pick next

### A. The damage bank: a new mythic, working name "Grudge Ledger" (Echo stays)

- **The mark.** Your darts mark one foe at a time with a Grudge: the first foe you hit, or the boss whenever one is on the floor.
- **The bank.** While a foe is marked, a copy of 50% of every bit of damage you deal **anywhere** goes into its ledger: darts, burns, blasts and clones.
- **What you see:** a running number floats over the target and ticks up, and chains wrap tighter around it as the ledger fills.
- **The cash-in.** Every 4 s the ledger cashes in. A huge stamp slams down on the target and deals the whole ledger as one number.
  - On a grunt, damage past its health jumps to the nearest foe, which then takes the Grudge.
  - On a boss, it is the big number you build up to during the fight.
- **Why it changes play:** your whole build becomes one bomb that you aim. On a boss floor, killing the adds feeds the boss's ledger, so the adds become fuel instead of noise.
- **Limits:**
  - The ledger only copies damage you really dealt, so it is never percent-of-health damage.
  - It pays out at most every 4 s.
  - Overkill jumps only once.
- **Prior art:**
  - Hades' Doom, a delayed burst.
  - Borderlands Zer0's Death Mark, a marked target that takes extra damage.
  - Warframe's damage-banking abilities, such as Mesa's and Oberon's, which build up damage and release it.

### B. A dash mythic that changes how dashing works (pick one)

**B1. Bloodrush.**
- A dash that kills a foe on the way through refunds itself at once, up to 5 in a chain.
- The diver passes through foes, hitting each for 3x your damage.
- A dash that starts within 140 of a foe and is aimed near it snaps toward it.
- **The play:** you zig-zag through a crowd, one kill to the next.
- **Prior art:** Katana Zero, Ghostrunner, the chain dash in Hyper Light Drifter, and Risk of Rain 2's Mercenary.
- **Limits:**
  - It only refunds on a kill.
  - A boss ends the chain.
  - The i-frames are the normal dash's.

**B2. Rewind Rift.**
- Each dash leaves a rift where it started.
- Dashing again within 3 s snaps you back to the rift, and everything on the line between you and the rift is cut for 4x your damage.
- **The play:** dash in, shoot, and snap out. Kiting becomes an attack.
- **Prior art:** Zed's shadow and Ekko's Chronobreak in League of Legends, and Tracer's Recall in Overwatch.
- **Limits:**
  - One rift at a time.
  - The second dash uses the normal cooldown.

**B3. Comet Dash.**
- Every 3rd dash launches you off the screen for a moment, and you land at the dash's end point as a meteor.
  - The landing is a radius-120 crater for 5x your damage.
  - It knocks foes back and leaves burning ground for 2 s.
- **The play:** you count your dashes and aim the third one.
- **Prior art:** Hades' Zeus/Poseidon dash boons, Isaac's Mars, and Brotato's dash weapons.
- **Limits:**
  - Only every 3rd dash.
  - The crater uses `AOE_HOOK`.
  - A boss gets the damage but no knockback.

---

# Round 3 (Mathew, 2026-11-07): built

**Mathew's calls:**
- Bloodrush is the mythic, because refreshing the dash is very strong.
- Rewind Rift is also wanted, as long as the trip back is a clean, animated rewind like Tracer's Recall and not a disorienting snap. It damages everything in the way.
- Comet Dash: no.
- The damage bank (Grudge Ledger) has not been decided yet.

### Bloodrush (mythic, `bloodrush`)

- **The cut.** A dash cuts every foe it passes through for 3x your damage.
- **The refresh.**
  - A cut that kills refreshes the dash (`dashT = 0`), up to 5 in a row.
  - The refreshed dash must be used within 1 s.
  - A refreshed dash has i-frames only for its own 0.18 s. A chain therefore never adds to the dash-through i-frames, which are kept under the cooldown so that chained dashes can't run forever.
- **The bend.** A dash aimed within about 34° of a foe within 90 bends toward it.
- **Bosses.** Cutting a boss ends the chain. Boss cuts take `DASH_THROUGH_SCALE`, like every other dash-through hit.
- **On screen:**
  - a red ring pulses round the diver while a refreshed dash is waiting;
  - one pip shows per refresh used in this chain;
  - a red ring pops on each foe whose kill refreshed the dash.

### Rewind Rift (prismatic, `rewind-rift`)

- **The rift.** A plain dash opens a rift where it began, and records the path you swim from there, a point every 6 units.
- **The recall.** A dash within 3 s is the recall instead.
  - The diver retraces that path backwards over 0.35 s.
  - The movement eases in and out (smoothstep), so it starts and ends slowly.
  - The diver can't be hurt during the recall.
- **The damage.** Every foe within 14 of the diver's line takes 4x your damage. A boss takes `DASH_THROUGH_SCALE` of that.
- **On screen:**
  - the rift is a turning ring whose rim counts down the window;
  - a faint dashed line shows the path that the recall will retrace;
  - during the recall, a bright line marks the path still to rewind, and fading ghosts trail behind the diver.
- **The cost:** a second dash within 3 s always rewinds. You trade a double-dash escape for a guaranteed return.

**Art hooks:** `fx/rift_portal`, `fx/recall_ghost`, `fx/rush_ready`, `hero/piece_rewind-rift` (legs) and `hero/piece_bloodrush` (aura).

**Checks:**
- **Tests:** `tests/dash-mythics.test.js`.
- **Kiting sim, 600 s mode:** 0/8 survivors for auto, kite and orbit.
- **Kiting sim, uncapped orbit:** 1/8, the same as baseline `feat/bosses` (day 2026-10-01; see round 2's note).
