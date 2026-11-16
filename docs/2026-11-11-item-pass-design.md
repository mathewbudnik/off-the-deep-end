# Item pass: kill blasts, dash items, Bloodrush

**Status:** provisional, for Mathew to judge by playtest (2026-11-11).
**Builds on:** `2026-11-09-item-rework-plan.md`. R1 (merge) is done. This pass is that plan's R2 (dash verbs) plus two things it left alone: the kill-blast family and Bloodrush.

## 1. What Mathew said (2026-11-11)

- A lot of items feel underwhelming. The dash items aren't strong enough next to raw damage and attack speed.
- The exploding items are all the same thing: the grenade (Pocket Boom), the piñata, and the purple volcanic burps. They need their own mechanics and balance.
- Bloodrush, the mythic dash, is still weak. It needs a revamp, less in damage than in how the dash looks: its sprites are hard to see.
- Keep the animations.

## 2. Measured

`node <scratch>/item_power.mjs 2 25`: each item is forced at level 2 from the start, the random bot drafts the rest, and the result is the mean tier over 50 runs (25 days × 2 seeds).

| Item | Mean tier | Item | Mean tier |
| --- | --- | --- | --- |
| No forced item | 3.98 | Rage Juice (+35% damage) | 5.04 |
| Fizzy Legs | **4.18** | Bullet Hose Gland | 5.40 |
| Barnacle Boots | **4.30** | Boing Bullets | 6.58 |
| Rewind Rift (prismatic) | **4.46** | Shadow Legion (mythic) | 6.52 |
| Pocket Boom | **4.60** | Immortal Meat Pact (mythic) | 8.14 |
| Midas Apocalypse (mythic) | **4.94** | | |
| Skid Marks | 5.02 | | |
| Bloodrush (mythic) | **5.18** | | |

**One caveat:** the bot only dashes away from a crowd. A player aims dashes through foes, so dash items are worth more in hand than these numbers say. Even so, two mythics land at about the level of a common +35% damage card, and three dash cards barely beat having no item.

**The piñata and the volcano:** in R1, Revenge Piñata and Volcano Burp were merged into Pocket Boom's levels 2 and 3. They are no longer offered, but they still appear in three places:
- the Archive, for anyone who found them earlier;
- Pocket Boom's blast sprite at large radii;
- the hidden Napalm Piñata reaction.

On screen, Pocket Boom, Midas Apocalypse and four hidden reactions (Pinball Blast, Pinball Apocalypse, Napalm Piñata, Golden Age) all draw the same thing: a ring at the dead foe.

## 3. The rules (unchanged from the rework plan §2)

- One mechanic per card. Levels grow the numbers.
- A card changes what you do, and it has its own look on screen.
- Retired cards stay readable as data.

**Damage is checked against the balance bounds, never loosened to fit.**

## 4. Kill blasts: three cards, three verbs

| Card | Verb | Borrowed from |
| --- | --- | --- |
| **Pocket Boom** (common) | **Blast:** the kill bursts, and each burst shoves the survivors outward, so a crowd breaks apart. Its numbers rise to match the other commons: radius 50 → 75 → 110 and damage ×0.9 → ×1.3 → ×2. | Risk of Rain 2's Gasoline is the plain on-kill burst. The shove is Enter the Gungeon's explosive knockback. |
| **Midas Apocalypse** (mythic) | **Gild:** a kill turns up to N nearby foes to gold. A gilded foe is frozen for 1.6 s and takes ×2 damage. When it dies, it bursts into gold shards that fly at the nearest foes. It is no longer a ring. | The Binding of Isaac's Midas' Touch (foes turned to frozen gold statues); Hades' Doom (a mark that pays out on a later hit). |
| **Black Hole Burps** (mythic) | **Pull:** as now. | Clash Royale's Tornado. |

Two reasons for this split:
- **Pocket Boom** is the cheap, common blast.
- **Midas** stops being a bigger Pocket Boom and becomes the card that freezes a crowd for you.

On screen the two read differently. Pocket Boom is an orange puff that pushes foes away. Midas is gold foes standing still, then gold shards.

**Not changed:** the hidden reactions. A reaction is the surprise of a pair, so it keeps its ring.

## 5. Dash items: a dash card is worth a damage card

| Card | Change | Borrowed from |
| --- | --- | --- |
| **Fizzy Legs** (common) | It stops being a plain cooldown cut and becomes **extra dashes**: L1 holds 2 dashes, L2 2 dashes and 15% faster recharge, L3 3 dashes. Each dash recharges on its own. | Hades' Greatest Reflex; Enter the Gungeon's dodge-roll charges in many runs. |
| **Quake Boots** (rare) | It **slams where the dash ends**, so you aim it by where you stop, not where you start (the rework plan's R2). Damage ×3 → ×4. The dash-through hit no longer pays the 0.25 scale against ordinary foes. | Hades' Dash-Strike landing; Dead Cells' Ground Smash. |
| **Barnacle Boots** (rare) | It gains levels: rupture 60 → 90 → 130 for each foe passed, and the dash also **cuts** each foe for ×1.5 damage. | Elden Ring's blood-loss buildup from a single pass. |
| **Skid Marks** (common) | Stronger streak: 15 → 24 → 34 per second. | — |
| **Rewind Rift** (prismatic) | Window 3 → 4 s. The rewind's cut no longer drops to a quarter against ordinary foes (it already doesn't); against a boss it drops to half, not a quarter. | Overwatch's Tracer (Recall). |
| **Every dash card** | Its level 2 also cuts the dash recharge by 12% (rework plan R2), so stacking dash cards means dashing more. | — |

## 6. Bloodrush revamp (mythic)

The verb stays: **a dash that kills refreshes the dash**. What changes is how long the chain lasts and how loud it is.

**Mechanics** (no damage change: Mathew asked for the feel, not the number):
- **Window and reach.**
  - A refreshed dash may be used within 1.6 s (was 1.0).
  - The snap that bends a dash toward a foe reaches 130 (was 90).
  - The cut reaches 10 units wider.
- **Chain length.** The chain allows 4, then 6, then 8 links by level (was a flat 5).
- **Bosses.** Cutting a boss no longer ends the chain. It refreshes the dash once per chain, so the card is not dead on a boss floor.
- **Readable aim.** While a refreshed dash is ready, the foe the next dash would bend toward wears a red reticle, so you know where it will go (Katana Zero and Hotline Miami both mark the next target).

**Look** (code-drawn, big enough to see on a phone, with the sprites kept underneath):
- **The blade line.** A tapered streak along the whole dash, with a white core and a red glow, fading from the tail over 0.3 s. Ghostrunner's and Hades' dash-strike read as one line, and so should this.
- **Afterimages.** 4 red silhouettes left along the path, fading. These follow Celeste's and Katana Zero's dash ghosts.
- **The cut.** Each cut foe gets a large red X slash, about 40 px, with sparks. A rush kill holds the frame for 50 ms; the existing kill-freeze rules still cap it.
- **The refresh.** A red ring bursts out from the diver, and a big chain count (×2, ×3 …) pops above it.
- **The ready state.** A thick pulsing red ring with a glow, instead of the thin 2 px circle.
- **Sound.** The cut's pitch rises with each link of the chain.

## 7. Slices

Each slice is tested, passes `verify_build`, and bumps SIM_VERSION.

| Slice | What it builds | Tests |
| --- | --- | --- |
| **I1. Kill blasts** | Pocket Boom's shove and numbers; Midas gild, gold shards and their look | The shove pushes survivors outward. A gilded foe is held and takes ×2. A gilded death throws shards. Midas no longer draws a blast ring. |
| **I2. Dash family** | Fizzy Legs charges; Quake Boots slam at the end; Barnacle levels and cut; Skid and Rift numbers; the L2 recharge cut | Charges hold and recharge one at a time. The slam lands at the end point. The L2 cut applies. |
| **I3. Bloodrush** | Window, snap, reach, rush length, chain levels, the boss refresh; blade line, afterimages, X cuts, chain count, ready ring, target reticle, rising pitch | Rush length, chain levels, the boss refresh once per chain; the draw smoke test; a review view |

After each slice, the item-power script runs again. **The target:** every changed card's mean tier lands at or above Rage Juice's (≈5.0), and no common lands above Boing Bullets' (6.6). The bounds in `balance.test.js` still hold.

## 8. Measured after I1 and I2 (mean tier at level 2, 50 runs)

| Card | Before | After (kiting bot) | After (bot that aims its dash at a foe) |
| --- | --- | --- | --- |
| Midas Apocalypse | 4.94 | 6.46 | — |
| Pocket Boom | 4.60 | 5.58 | — |
| Quake Boots | 5.30 | 5.48 | 6.60 |
| Skid Marks | 5.02 | 5.74 | 5.34 |
| Rewind Rift | 4.46 | 5.12 | 5.34 |
| Fizzy Legs | 4.18 | 4.88 | 5.62 |
| Barnacle Boots | 4.30 | 4.64 | 5.66 |
| Bloodrush | 5.18 | 5.12 | 5.82 (I3 is next) |
| Rage Juice (for scale) | 5.04 | 5.58 | 6.10 |

Fizzy Legs and Barnacle Boots were raised a second time: Fizzy's recharge cut is now 10/20/25%, and Barnacle's cut 2.5/3.5/4.5×. The kiting bot never dashes through foes on purpose, so it undervalues them. The aiming bot plays them more like a player would.

## 9. Rage Juice and Battle Scars (I2b, I2c: Mathew's asks of 2026-11-11)

- **Rage Juice** (common). Mathew: "a flat 20% feels like a non-item." Now losing a heart enrages you for 3 s: +20/30/40% damage, fire rate and speed by level, with the fury aura on the diver while it runs. It is a risk card, not a percentage (Risk of Rain 2's Red Whip turned around; Hades' Privileged Status). Measured 5.94 at level 2, against 5.04 as a flat damage card.
- **Battle Scars** (new rare). Mathew: "taking damage lets you scale crit... play risky and get a reward." Each heart lost this run adds +3% crit and +10% crit damage for good, up to 10 hearts, scaled by the level factor. After Slay the Spire's Rupture (lose HP, gain Strength) and The Binding of Isaac's Bloody Lust. Measured 4.94 at level 2 (Lucky Tooth 4.88).
- **Immortal Meat Pact** regrows one heart every 2 s (it was every 1 s). Adding a card reshuffles every offer sequence, which pushed the synergy clear rate to 0.361, over the 0.35 bound; the synergy bot almost never picks Battle Scars, so its numbers were not the cause. Pact was the real outlier: 8.14 mean tier, against 6.6 for the next card, because its frenzy refilled the whole bar. With the slower regrow the synergy clear rate is 0.348, inside the bound. **The bound is unchanged.**

## 10. Bloodrush as built (I3)

- **Mechanics:**
  - Window 1.6 s, snap 130, cut reach +10.
  - A 35% longer refreshed dash was tried and dropped: with it, the all-mythic god build outlasted endless (625 s against the 600 s cap).
  - The chain allows 4/6/8 links by level.
  - Cutting a boss refreshes the dash once per chain.
  - The cut stays ×3/4.8/6.6 by level, and each link already in the chain adds 25% (Katana Zero's momentum).
- **Look:**
  - the blade line, with a white core on a red glow, fading from the tail;
  - 4 red afterimages;
  - a 40 px X on each cut, plus the slash and refresh sprites at 2×;
  - a ring around the diver while a refreshed dash is ready, drawn outside it;
  - the next link's count (×2, ×3 …) above the diver;
  - a red reticle on the nearest foe within snap reach.
- **Removed:** the old `fx/rush_trail` sprite. It read as a red blob over the diver.
- **Captures:** `captures/itempass/rush-*.png`, drawn by the game's own draw code from a staged chain.
- **Measured:** about 5.9 mean tier with aimed dashes (was 5.82); Shadow Legion is 8.8. The bot's dash timing, not the cut damage, limits it: raising the cut from ×3 to ×4 barely moved it, and ×4/6/8 broke the endless bound, so the cut stays ×3/4.8/6.6. **Bloodrush's power is left to the playtest.** If it is still weak in hand, the next lever is gun fire rate during a chain.
- **Sound (built 2026-11-11, second pass):** each cut is a short sawtooth slice, `RUSH_PITCH_STEP` (2) semitones higher per link already cut, capped at `RUSH_PITCH_TOP` (8) links (`rushCutPitch`, `playRushCut` in `src/audio.js`). The cut event carries `link`; `main.js` plays one cut a frame, at the highest link.

## 11. Dash split: Fizzy Legs and Bubble Bladder (Mathew 2026-11-12, provisional)

- **Fizzy Legs** (common) is the plain dash-cooldown card again: -15/24/35% by level. It holds no extra dashes.
- **Bubble Bladder** (new rare) holds the extra dashes: 2 at L1, 3 at L2, and 3 plus -50% dash cooldown at L3. After Hades' Greatest Reflex and Hollow Knight's dash charms. Cryo, like Fizzy Legs. Its icon is code-drawn (`tools/build_bubble_bladder_icon.py`): a tied flesh sac holding three mint bubbles.
- **Recharge:** held dashes come back one at a time, a full cooldown each, and the main dash comes back first. Before this, each bank charge refilled in parallel with the main dash. With 3 charges at -50%, that would mean a dash about every 0.27 s, and with 0.3 s of i-frames the diver would never be hittable. Charges are a burst; they don't add dashes per second.
- **Dash floor 0.3 → 0.6 s** (`DASH_CD_FLOOR`). Fizzy Legs L3 plus Bubble Bladder L3 would otherwise reach the floor: a dash every 0.3 s against 0.5 s dash-through i-frames is permanent invulnerability. No build that existed before reached under 0.62 s, so only the new pairing feels the floor. This tightens a bound; it does not loosen one.
- **HUD:** with Bubble Bladder, the bar under the diver's feet becomes one pip per held dash. The next pip fills over the cooldown. When a pip comes back it flashes white and a ring opens off it for 0.35 s (`dashPips`, `drawDashPips` in `src/render/draw.js`, drawing-only state).
- **Measured** (rough guide: 50 forced-build runs, random-pick bot, mean tier): Bubble Bladder 5.42 at L2 and 6.06 at L3, Fizzy Legs 4.56 at L2, Rage Juice 6.72 at L2. As a plain cooldown card, Fizzy measures weak again, as it did before I2 (4.18). That is Mathew's spec; it is left to the playtest.
- **Phone playtest target:** take Bubble Bladder early, then on one floor:
  1. Is the "3 pips, spend 2, one comes back" pattern readable under the diver without looking away from the fight?
  2. Does the white pop tell you a dash is back?
  3. Does a 3-dash burst out of a crowd feel like a rare?
  4. Is Fizzy Legs L3's -35% worth a pick on its own?

## 12. Healer Drone, Gunbot Brood and the laser cards (Mathew's playtest asks of 2026-11-12, provisional)

- **Healer Drone** (rare). Mathew: "underwhelming", and its shield should look like the bubble shield.
  - The shield is now Beefcake Gland's bubble sprite (`vfx/bubble`). It grows in when granted, and only one bubble is drawn if both are up. The old `fx/drone_shield` ring is no longer played.
  - Each boon is now a visible hand-off, after Risk of Rain 2's Healing Drone beam and Isaac's familiars:
    - for 0.35 s before the boon, the drone dives from its orbit to a point above the diver's head;
    - a tether in the boon's colour joins them (cryo shield, mint fire rate, red heart, orange damage);
    - the boon pops on the diver as a ring plus the existing `fx/drone_*` sheet;
    - the drone swims back over 0.4 s.
    - This is render-only (`droneFlight` in `src/render/draw.js`, worked out from `world.droneT`), so the sim keeps no extra state.
  - Boons come every 6 / 5 / 4 s (was 8 / 7 / 6 s).
  - Boosts are +35 / 50 / 70% for 4 / 5 / 6 s (was +30 / 40 / 50% for 4 s). Each level adds two or three boons a minute (10, then 12, then 15) plus a stronger, longer boost.
- **Gunbot Brood** (was Mini-Me Maker; the id stays `mini-me-maker` for saves and runlogs). Mathew: retire "helper"; it "barely shoots".
  - Before: 15% of kills spawned one bot for 8 s, which fired at half your fire rate.
  - Now: every 8 / 6 / 5 dart kills hatch a gunbot (a fixed count, never a roll), up to 2 / 3 / 4 at once. A hatch at the cap refreshes the oldest.
  - Each gunbot fires at your full fire rate for 60 / 75 / 90% of your damage, at the nearest foe within 240.
  - After Risk of Rain 2's Gunner Drones and Brotato's turrets. A hatch plays `fx/gunbot_hatch`, code-drawn until the sprite lands.
  - "Helper" is gone from every player-facing string.
- **The laser cards.**
  - **Why Deadeye Stance (prismatic) was rare:** it was the least-offered prismatic, on about 5% of days (200-day reel sample, a bot that picks blindly). It is Kinetic, so it never got the synergy lean and never counters a boss layer. It has no reaction partner. And owning Boing Bullets (a common opening-draft card) shuts it out.
  - **Fix:** the laser side of `EXCLUSIVE` now leans together (`offers.js linkedIds`). Owning Needle Nose makes Deadeye Stance a lean card, and the reverse. Deadeye now shows on 10% of days in the same sample, in line with Meltdown Core and Bullet Hose Gland.
  - **Needle Nose** (common; Mathew: "really weak"): the lance now also sears the dart's own target for +40 / 55 / 70%, after Nuclear Throne's laser pistol. Before, it only hit the other foes on the line, and auto-aim rarely lines them up. Reach is 200 / 240 / 280 (was 160 / 200 / 240), width 6 / 8 / 10.
- **Sprites:** the Gemini brief is `~/Desktop/daily-lab-gemini/4 - gunbot and drone tether prompts.md`: `fx/gunbot_hatch` and `fx/drone_tether`, with five reference PNGs in `references/4-gunbot-tether/`. Both hooks already fall back to code-drawn art.
- **Phone playtest target:**
  1. Take the Healer Drone. Can you see each boon come from the drone, a dive, a tether and a pop, without looking away from the fight? Is the drone's bubble the same bubble as Beefcake Gland's?
  2. Take Gunbot Brood and clear a swarm. Do the gunbots visibly fire all the time, and does a stack of 3–4 at L2–L3 feel like a rare?
  3. Take Needle Nose L1 against single foes: is it now worth a pick on its own? With Needle Nose owned, does Deadeye Stance show up in later prismatic reels?

## 13. Dash synergy: every dash card rides the same dash (Mathew 2026-11-12, provisional)

Mathew: the dash cards should synergize, not cancel each other, especially Rewind Rift and Bloodrush. The rule is borrowed from Hades: dash boons from different gods all add to one dash, and none replaces it.

- **What broke** (headless sim, 2026-11-12):
  - **Rift took over your next dash.** For 4 s after a dash opened a rift, the next dash was always the rewind, wherever you aimed it.
    - With Bloodrush, every other link of a chain became a rewind backwards.
    - With Bubble Bladder, a held extra dash was spent as the rewind.
  - **A rushed rewind was hittable.** It got the rush dash's 0.18 s of i-frames for a 0.55 s rewind.
  - **Shadow Legion clones stacked.** A Bloodrush chain stacked 3 clones per dash: 12 in a 4-link chain, up to 27 at L3.
- **Now:**
  - **Rewind on purpose.** Only a dash aimed back toward the rift (within 60°) rewinds. Within 12 units of the rift, any dash does. Every other dash is a normal dash, and the rift stays open until its 4 s run out (`aimsAtRift` in `src/world.js`). Overwatch's Recall is its own button; with one button, the aim is the choice. The card reads "Dash back toward the rift".
  - **Rift + Bloodrush payoff.** Chain forward with Bloodrush, then dash home to rewind along the whole chain. The rewind's cut gains `RUSH_RAMP` (+25%) for each link cut while the rift was open (`rift.links`). The rush cut lands on the same pass too. This combination is not on either card (no synergy hints).
  - **A rewind always gets the whole rewind's i-frames,** even when it is also a rush dash.
  - **Shadow Legion keeps at most 3 clones.** A dash's clones replace the last ones, so a chain leaves its clones where it ends instead of stacking them. This is the same cap-and-refresh rule as Gunbot Brood.
  - Already working together, unchanged:
    - Quake Boots slams after every rush dash and slams bigger when a rewind lands.
    - Barnacle Boots kills refresh Bloodrush.
    - Skid Marks burns along dashes and rewinds.
- **Tests:** `tests/dash-mythics.test.js`.
- **Phone playtest target:** take Rewind Rift and Bloodrush together.
  1. Chain 2–3 kills forward, then dash back toward where the chain started. Does the rewind read as the finisher?
  2. Does dashing away ever rewind when you didn't mean it to?
  3. With Shadow Legion, do three clones following the chain feel better than a pile?

## 14. Drones you can read (Mathew's playtest of 2026-11-15, provisional)

Mathew: both drones are "underwhelming and hard to read". With Gunbot Brood, "it's hard to tell that the damage is significant". With the Healer Drone, "you can't tell when it's placing abilities on you". And the drone's shield and Beefcake Gland's bubble "fight each other".

- **Gunbot Brood: seeing the damage.**
  - **The cause:** gunbot hits were Kinetic like your own darts, so their numbers merged into your dart numbers on the same foe, at the smallest size.
  - **Numbers:** gunbot hits are now tagged `ally`. They float as their own numbers, never merged, in the diver's mint, at crit size (12).
  - **Shots:** each shot is a thick straight mint tracer (it was a thin jagged zap that read as Daisy Zapper), plus a white-and-mint hit flash on the foe (`fx/gunbot_hit`).
  - **The gunbots themselves:**
    - drawn 1.3× larger;
    - each faces its target and kicks back on every shot;
    - a bigger muzzle flash at the barrel;
    - a mint ring underneath that runs down with its life.
- **Healer Drone: seeing the hand-off.** After Hades' boon-pickup callouts and Risk of Rain 2's buff icons:
  1. For 1 s before a boon, the drone glows in that boon's colour (charging).
  2. It dives in over 0.5 s to dock above the diver's head.
  3. A thick tether joins them, with beads flowing down it.
  4. The boon lands as a white flash and two rings.
  5. A label rises above the diver for 1.1 s with the real numbers ("+50% FIRE RATE / +25% DAMAGE", "+2 HEARTS", "SHIELD", "BUBBLE BACK").
  6. While a boost is live, a ring at the diver's feet runs down with it: mint for fire rate, orange for damage.
- **Healer Drone: level-ups that change what it does.**
  - L1: every 6 s; boosts +35% for 4 s.
  - L2: every 5 s; boosts +50% for 5 s, and each boost also raises the other stat by 25%. Fire rate and damage are now separate timers, so both can be up at once.
  - L3: every 4 s; boosts +70% (other stat +35%) for 6 s, and the heart boon restores 2 hearts.
- **One bubble (with Beefcake Gland).** After Risk of Rain 2, where every shield item fills one shared shield bar rather than drawing a second shield: with the gland owned, the drone never gives its own shield.
  - If the gland's bubble is down, the shield boon regrows it at once ("BUBBLE BACK").
  - If the bubble is already up, the drone hands over the next boon instead, so no slot is wasted.
  - The card says so in neutral words, without naming the other card.
- **Tests:** `tests/healer-drone.test.js`.
- **Phone playtest target:**
  1. With the Healer Drone, can you name the last boon without looking at the HUD? Do you notice the charge-up before it dives?
  2. At L2, does seeing both feet rings at once feel like an upgrade?
  3. With Beefcake Gland as well, is there ever more than one bubble, and does "BUBBLE BACK" read?
  4. With Gunbot Brood, can you tell gunbot damage from your own? Does it look like a strong damage source?
