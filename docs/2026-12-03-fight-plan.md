# Fight plan: enemies and rooms

Date: 2026-12-03. Follows the audit of 2026-12-02 (gap 1: the fight has no depth of its own).
Status: a design plan for you to approve or change. Nothing is built. It is written against the classic game on `main`.

## 1. What this plan is for

Today you do one thing in a fight (move) and the enemies ask one thing of you (back away). This plan gives the enemies and the room more to ask, without touching the controls.

Done looks like this: on each floor you can say what that floor asked of you, and it is a different answer from the floor before.

## 2. Your limits

These are yours, from 2026-12-03.

- Left thumb moves, shots fire on their own at the nearest enemy, right thumb dashes. No new button.
- The depth comes from the enemies and the room.
- All three room ideas go in (rooms with shape, the lab acting on the room, places worth standing).
- It must not overwhelm a new player.

## 3. Changed from the table I showed you

I checked the table against the game after you asked for this plan. Three things in it were wrong.

1. **There are five regular floors, not six.** Floor 6 is the boss, alone in an open room. The "everything mixed plus a dose station" row had no floor to live on. The table in section 5 is refitted to floors 1 to 5.
2. **Two of the three room ideas half exist already.** Floors 2 to 5 each run one timed event, drawn from ten kinds. One of them is "stand in the zone for 7 seconds" and another is a vent that pushes you. A drop pod also lands on each floor, and you step into it for an item. So this plan reuses those systems and adds to them. It does not build a second set beside them.
3. **One new thing per floor does not fit.** The game has six enemy types and this plan adds three. Nine types cannot arrive one at a time across five floors. The rule becomes one new lesson per floor, with at most two new types on a floor.

## 4. The rules that keep it readable

1. **One lesson per floor.** At most two enemy types arrive on a floor. When there are two, the second is held back until 12 seconds into its first floor.
2. **The floor teaches it, not text.** A new type first appears in the floor's opening 5 seconds, as a pair with a few chasers. No event or pod can start in that window today, so the opening is already quiet.
3. **One look, one tell, one answer.** Each type has a shape you cannot confuse with another, a clear wind-up, and one move that beats it.
4. **Extras are optional.** A place worth standing is a bonus. A new player who ignores it loses nothing they had.
5. **Something to read is always on screen.** The screen shows about a quarter of the room (225 by 400 of 450 by 800). Room pieces are smaller than the screen, and anything important off screen gets an edge arrow, as the pod has today.

## 5. The run, floor by floor

| Floor | The room | Arrives | What you learn |
| --- | --- | --- | --- |
| 1 | Open, with cover | Swarmer, runner | Move, shoot, dash |
| 2 | A wall with gaps splits it | Spitter, then lunger | Get out of the way: cover and sidestep |
| 3 | Open, heavy with barrels and vats | Bloater (new), eel | Lead enemies where you want them |
| 4 | A ring around a centre block | Shield-bearer (new), puffer | Circle behind |
| 5 | The day's room (the seed picks one) | Brood (new) | Push through the pack to a target |
| 6 | Boss, open room | No change | No change |

What moves from today:

- The spitter, eel and puffer keep the floors they unlock on now (2, 3 and 4).
- The lunger arrives on floor 2 every day. Today the seed puts it on floor 2, 3 or 4.
- Floor 3 gets more barrels and vats than the other floors. Today every floor draws props at the same odds.
- The share of plain chasers drops. Today it is 100%, 80%, 74%, 67% and 64% by floor. The target is about 100%, 70%, 55%, 45% and 40%. These are targets to re-measure with the spawn counter, and the Brood's hatchlings are chasers, so they push the other way.
- The three new types get their own spawn channel and their own cap. The existing cap on shooters stays, because it is what stops a floor turning into a wall of bullets.

## 6. The enemies

Your shots go to the nearest enemy, so each type is described by how it plays under that rule in a full crowd.

| Enemy | What it does | The answer | The risk and its guard |
| --- | --- | --- | --- |
| Bloater | A slow, large chaser. When it dies it swells for half a second, then bursts and hurts everything nearby, enemies and you. | Back off or dash through it so it dies inside the pack. | It is often the nearest target, so it dies at your feet. The half-second fuse is the guard. |
| Shield-bearer | Its front stops darts. It turns slowly. | Circle it, or dash through to get behind. | It can soak every shot while it is nearest. Guards: at most two alive, and the shield stops darts only, so area and status damage go through. |
| Brood | It sits far from you and hatches two swarmers every few seconds. | Swim through the pack until it is the nearest thing to you. | It may feel unreachable. Guards: one alive at a time, an edge arrow points to it, and it never sits behind a wall. |
| Sniper | This is the eel as it is today. The only change is that walls stop its beam. | Break its line of sight. | None new. |

Two notes on these:

- **Dashing through works today.** A plain dash passes through enemies and is safe for 0.3 seconds, so "dash through it" needs no item.
- **The Bloater's burst costs you one heart,** like any enemy shot. Its size and its damage to enemies can start from the plasma barrel's numbers. The barrel itself hurts enemies only, so the Bloater is the first blast that can hurt you.

The Brood can reuse how the Amalgam boss's egg sacs hatch.

## 7. The room

### Rooms with shape

A room is built from a few solid blocks. Three layouts to start: a wall with gaps, a ring around a centre block, and scattered pillars. Floors 2 and 4 always get their layout, so the lesson lands. Floor 5 gets one picked by the day's seed.

Walls are new, and they need rules the game does not have today. Today your darts pass through crates, enemies chase in a straight line, and aim is the nearest enemy by distance alone.

- **Solid to everything.** Walls stop you, enemies, enemy shots, the eel's beam and your darts. A dash does not pass through a wall. Crates and barrels keep today's rules.
- **Aim.** This one changes a standing rule of yours, so it is in section 11. Your rule is that darts fire at the nearest living enemy. Behind a wall that wastes every shot. The change would be the nearest enemy you can see, and holding fire when none is in sight.
- **Steering.** Chasers must find their way round a wall. How is the builder's call.
- **Items.** Each item that hits at range or over an area needs a ruling on walls. That list is work for the builder to bring back to you.

### The lab acts on the room

These are new kinds in the existing event pool, so a floor still has one event at most.

- **Bulkhead.** A door seals part of the room for a few seconds, with a warning first.
- **Gas.** A corner fills with gas that hurts you and the enemies alike.

The vent stays as it is. Event timing stays as it is too: an event has to finish before the surge at 19 seconds, and most kinds run up to 12 seconds, so they start between 5 and 7 seconds in. There is no room to push them later.

### A place worth standing

Floor 5's event is always the dose station. It is the existing "stand in the zone" event, dressed as one of DOSE's machines and paying a bonus item pick. It pulls the pack onto you just before the boss, and you can skip it.

### One floor on the clock

A floor lasts 25 seconds. Floor 4 is the busiest, so it is the test of whether this fits.

| Time | What happens |
| --- | --- |
| 0 to 5 s | The opening: two shield-bearers and a few chasers. No event and no pod can start here. |
| 5 to 8 s | The first pod lands and the event starts. Both are fixed to this stretch by today's timing. |
| 12 s | The first puffer is allowed in. |
| 14 to 17 s | The second pod lands. |
| 19 to 25 s | The surge: everything at once. |

The crowded stretch is 5 to 8 seconds, where a pod and an event arrive together. That is true of floor 4 today. What this plan adds is that you are still learning the shield-bearer when it happens. Holding the puffer to 12 seconds keeps a third thing out of that stretch.

I think it fits, but this is the part of the plan most likely to feel cramped. If it does, the fixes are a longer floor or one pod on floor 4. Both are your call. Floor length is test-gated: the build fails if the median cleared run falls outside 170 to 220 seconds. Pods are items, and removing one from floor 5 moved the clear rate by about five points when that was done on 2026-11-05.

## 8. What it costs

- **Bots and gates.** The test bots do not know cover, flanking or priority targets. They will die more for reasons that have nothing to do with balance, and the build checks will read that as the game getting harder. The bots must be taught each lesson in a simple form, or the gates re-set, at every stage.
- **Art.** The game has sprites for all six current enemies. It has none for the Bloater, Shield-bearer or Brood, and none for walls, the bulkhead, the gas or the station. Stand-ins can come from art that exists: a scaled puffer for the Bloater, a lunger behind the Warden's armour plate for the Shield-bearer, a cluster of Amalgam egg sacs for the Brood. Final art is your decision.
- **Old runs.** Every run is stamped with a version of the game's rules, and these changes alter it, as any gameplay change does. The game already handles that: a replay from an older version is refused, and an open page reloads when the version changes. The change should still go out at a day boundary, so one day's board is played under one set of rules.

## 9. Stages

The cheapest test of the idea comes first and the costliest last. Each stage ends with you playing it.

| Stage | What goes in | What you judge |
| --- | --- | --- |
| 1 | The new enemy mix, the lunger fixed to floor 2, and the Bloater. No walls. | Does floor 3 feel different from floor 1? |
| 2 | The Shield-bearer and the Brood, with their caps and the edge arrow. | Do you move differently for each one? |
| 3 | Events: the dose station on floor 5, the bulkhead and the gas. | Does the lab feel like it is running a test on you? Is any floor too busy? |
| 4 | Rooms with shape: walls, the aim rule, steering, three layouts. | Do floors 2 and 4 play like different places? |

Stage 4 touches aim, movement, shots, items, bots and drawing. If stages 1 to 3 already fix the fight, stage 4 can be cut down or dropped.

The audit's point about outside players still holds. Each stage's build is the thing to put in front of them.

### Stage 1 as built (2026-12-03, branch `feat/fight-stage-1`)

- **In:** the lunger on floor 2 every day; a new type opening its floor as a pair (spitter on 2, bloater on 3, puffer on 4); a second type held to 12 seconds (lunger on 2, eel on 3); the Bloater, in its own capped channel from floor 3 and in endless.
- **The Bloater's numbers:** health 60, speed 80, half-second fuse, burst radius 60, four times your damage to enemies, one heart to you. It sets off barrels in range. Its stand-in is the swarmer sheet at 1.7 times the size, in dusty rose.
- **Left out:** the extra barrels on floor 3. Prop odds are unchanged.
- **Chaser share, measured over 21 days of bot runs:** 100%, 77%, 59%, 59% and 59% by floor. Floors 2 and 3 are near the target. Floors 4 and 5 are short of the 45% and 40% targets, and the gap is left for the Shield-bearer and Brood in stage 2.
- **Bots:** the best bot's clear rate fell from 18 of 60 days to 13 of 60, and deaths on floors 2 and 3 rose from 2 to 9. The test suite's own limits still pass as they are, so none was loosened. On that same 60-day sample the median cleared run fell from 181 to 167 seconds, which is under the 170-second floor; the suite measures a different sample, so it did not trip. Six fixture tests that relied on a bot surviving a given day were moved to other days or seeds.

### Stage 2 as built (2026-12-03, branch `feat/fight-stage-2`, on top of stage 1)

- **In:** two Shield-bearers open floor 4, with the puffer held to 12 seconds; one Brood opens floor 5. Each heavy has its own cap: three Bloaters, two Shield-bearers, one Brood.
- **The Shield-bearer's numbers:** health 70, speed 55. Its front stops darts across 140 degrees and it turns at 1.4 radians a second, so you can out-circle it from inside about 100 units. A stopped dart shows BLOCKED. Area and status damage, and a dash through it, are not stopped. Stand-in: the lunger sprite in slate blue with a bone-coloured arc for the shield.
- **The Brood's numbers:** health 110. It settles at whichever corner or short-wall midpoint is farthest from you, and hatches two swarmers every 4 seconds, the first after 2.5. Touching it costs nothing. An arrow at the screen edge points to it. Stand-in: three of the Amalgam's egg sacs.
- **Chaser share, measured over 21 days of bot runs:** 100%, 77%, 59%, 57% and 61% by floor. Floors 4 and 5 did not reach the 45% and 40% targets. The heavies are capped at six alive, and the Brood's hatchlings are chasers. Closing the gap means spawning fewer plain chasers, which thins the floors, so I left the spawn rate alone.
- **Bots:** the best bot now clears 9 of 60 days (18 before stage 1, 13 after it). The bot swims to a Brood; it does not know to circle a Shield-bearer. The test suite's limits still pass unchanged. On the 60-day sample the median cleared run is 168 seconds, still under the 170-second floor.
- **At full crowd, over 40 days of bot runs:** Shield-bearers stop about 22 darts on floor 4 and stay alive for nearly the whole floor, so they do get in the way. The Brood does not bite yet. A bot told to ignore it clears as many days (5 of 40) and dies on floor 5 as often as one that swims to it, and it ends with more kills (966 against 865), because hatchlings pay full score. A Brood hatches only 6 to 9 swarmers a floor, since hatching stops when the floor is at its enemy cap.
- **The Brood fix (2026-12-03, on Mathew's yes):** hatchlings pay no score, chain or experience, and a Brood hatches past the floor's enemy limit, up to 12 hatchlings alive. Farming a Brood is gone. Bots still do not suffer for ignoring it: over 40 days the ignoring bot cleared 6 days against 5 and met 11 hatchlings a floor against 7. Twelve extra swarmers do not threaten a build that has reached floor 5. If it feels harmless in play, the next lever is a Brood that hatches more each time.
- **The Brood is pinned.** Darts, bursts, the crowd and the diver cannot move it, and shooting it does not pause its hatch timer.
- **Not checked:** floors start with the diver near the middle, so the opening Brood may settle in the same corner every day.

### Stage 3 as built (2026-12-04, branch `feat/fight-stage-3`, on top of stage 2)

- **The dose station.** Floor 5's event is always the stand-in-the-zone event, named DOSE STATION, with a code-drawn cabinet whose window fills as you hold it. It pays an item pick.
- **The gas leak.** A new event in the pool. A cloud rises where you stand and grows to 120 units over 2.5 seconds. From 1.2 seconds on, 1.2 seconds inside it costs a heart and the reward; enemies inside take damage the whole time. Getting out pays a heal.
- **The bulkhead moved to stage 4,** because it is a temporary wall.
- **Bots:** on the balance test's own sample (540 runs) the clear rate went from 18.0% to 16.9% and the median cleared run from 181 to 175 seconds. The bots win the dose station about a third of the time; they won the random floor-5 event it replaces about 60% of the time.

### Stage 4 as built (2026-12-04, branch `feat/fight-stage-4`, on top of stage 3)

- **Walls.** Floor 2 always has one wall across the room with two gaps, above or below the middle. Floor 4 always has two solid blocks, one above and one below the middle, with a lane round each. Floor 5 gets one of three layouts by the day's seed: the wall with gaps, the two blocks, or six pillars. Floors 1 and 3, the boss floor and endless have no room layout. A bulkhead event can still shut its door there.
- **What a wall stops:** you, a dash, every enemy, your darts, enemy shots, the eel's beam, and any touch, slash or lunge from the far side.
- **Aim.** Darts go to the nearest enemy in sight and you hold fire when none is in sight. This changes your standing rule 3 (nearest living enemy); you confirmed it on 2026-12-04. It applies only on floors with walls. Gunbots and clones follow the same rule.
- **Steering.** An enemy that cannot see you heads for the corner that leads round the wall. In the app, 13 enemies that started behind floor 2's wall came round to the diver in 14 seconds, and none ended inside a wall.
- **Placement.** Over 60 days, nothing on floors 2, 4 and 5 lands inside a wall: you, crates and barrels, pods, the zone, canisters, the guard drone, the Brood.
- **The bulkhead.** A new event. A door is marked across the room 110 units above or below you, shuts after 1.5 seconds and stays shut for 6. Enemies keep arriving on your side, and a pod never lands on the far side. It pays a heal when it lifts, unless you took a hit while it was shut (changed 2026-12-04 on your word; it could not be failed before, and bots won it 10 times out of 10). The door stays shut for its full 6 seconds either way, so a hit is never a way out. Bots now win it 7 times out of 10, and the balance sample reads 14.8% clear and a 178-second median.
- **Art.** Walls are flat code-drawn slabs. A crate or barrel under a closing bulkhead stays where it is and shows through the door. The gas and the bulkhead have no event icon.
- **Known gap.** A pod that lands during the bulkhead's 1.5-second warning can end up on the far side of the door, out of reach until it lifts.
- **Seen at phone size (375 by 812):** floor 2's wall shows both of its ends from the start spot, so the gaps read. The pillar layout shows only slivers of two pillars at the screen's edges until you move. The gas's full ring nearly fills the screen's width. Every new card fits: GET OUT OF THE GAS, SURVIVE THE SMALL ROOM, and floor 5's THIS DEPTH: DOSE STATION.

**Rulings on items and walls, for you to check:**

| What | Ruling |
| --- | --- |
| Darts, split darts, bounces, pierces, sprays | Stopped by a wall |
| Gunbots and clones | They hit only enemies they can see |
| Needle lance and the Deadeye beam | Stopped at the first wall |
| Blasts: novas, shatters, kill explosions, dash shockwaves, the Bloater's burst, barrels | Pass through walls |
| Zones: burning trails, wakes, acid puddles, the gas | Pass through walls |
| Chain lightning, reaction bursts and beams, gold shards | Jump through walls |
| Black holes | Pull through walls; a pulled enemy still cannot enter one |
| Bloodrush's snap toward an enemy | The dash stops at the wall |

**Numbers on the final build:**

- Balance test's own sample (540 runs): clear rate 15.2% (limits 7% to 45%), median cleared run 178 seconds (limits 170 to 220). Before stage 3 these were 18.0% and 181.
- Deaths on floor 2 rose from 3 to 11 of 540 with the wall there: about four times deadlier for the bots, though still 2% of runs. Teaching the bot to kite in the room's biggest open space fixed one benchmark day (3 of 10 runs dying on floor 2, then 0 of 40) but did not move that wider number.
- Chaser share by floor: 100%, 76%, 60%, 58%, 60%. Unchanged by stages 3 and 4.
- Shield-bearers stop about 27 darts on floor 4. A Brood hatches about 8 swarmers a floor.
- Events won by the bot over 40 days: dose station 14 of 29, gas 11 of 12, bulkhead 10 of 10.

## 10. Not in this plan

- **A new button.** Ruled out by you.
- **The dash as a swappable ability slot.** Pinned by you on 2026-12-03. The dash is unchanged here.
- **The boss floor.** It stays an open room with the boss alone.
- **Item balance, new art pipelines, and the Trial.**

## 11. Decisions that are yours

1. **The clear-rate limits.** Decided 2026-12-03: they loosen while the fight changes. New enemies are not weakened to make the bots pass. The limits are re-set once the bots have been taught the new lessons. The wider question from the audit, fair board or broken build for the finished game, is still open.
2. **Two arrivals on floors 2, 3 and 4.** Decided 2026-12-03: keep all six current types and add three, nine in all.
3. **Stand-in art or new sprites.** Decided 2026-12-03: stand-ins first, made from existing sprites, each with a clear difference in size or colour from the enemy it borrows. New sprites wait until an enemy has proved itself in play.
4. **Floor length**, if floor 4 feels cramped.
5. **Which build this goes into.** Decided 2026-12-03: the classic. The Trial stays parked.
6. **The aim rule behind walls.** Decided 2026-12-04: on floors with walls, darts go to the nearest enemy in sight and hold fire when none is. On open floors the rule is still the nearest living enemy.

## 12. My calls, for you to check

- The lunger moves to floor 2 every day.
- The dose station is the existing zone event, fixed to floor 5, and pays an item pick.
- The lab's actions are events, so there is never more than one at a time.
- A new type enters in the floor's opening 5 seconds, and a second type waits until 12 seconds.
- The Shield-bearer's shield stops darts only.
- Bloater first, because it needs no walls and no new rules.
