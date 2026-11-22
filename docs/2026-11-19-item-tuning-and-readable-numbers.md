# Item tuning pass and readable numbers (2026-11-19, provisional)

Source: Mathew's notes after a playtest with the 11 new items, and the bot data in the Item Ledger (42% baseline clear; Meat Pact, Desperado, Bloodlust and Fountain Fangs on top; Black Hole Burps, Frostbite, Deadeye and Glass Cannon at the bottom). The balance gates decide whether it ships. No bound was loosened.

## Tuning (src/augments.js, src/status.js, src/combat.js, src/world.js)

| Item | Note | Change |
| --- | --- | --- |
| Desperado Dose | should scale with missing hearts | Nothing at full health. It grows with each missing heart (curve ^1.5) up to +200% damage, +80% fire rate and +20% speed on the last heart. |
| Glass Cannon Heart | rarely picked | +40% damage, +15% fire rate |
| Heavy Heart | weak | stronger per-heart share (0.08) |
| Retaliation Gland | should push back and boost | Radius 130, 5x damage, push 90. Then +30% damage and +30% fire rate for 3 s. |
| Plant and Charge, Sentry Spawn, Deadeye Stance | standing still just gets you lasered | Standing still 0.6 s braces you: the next hit is blocked, every 4 s (Brace, after Enter the Gungeon's blank and Hades' cast-on-hold). Each item's numbers are up too. |
| Frostbite Fang | doesn't scale late | Slowed foes also take +15% damage (chill) |
| Scald Aura | screen clutter | A quiet dashed ring, no sprite; radius 80, 30 damage a second |
| Toxic Drool, Rusty Hook | weak on grunts, strong on bosses | Grunt meters need 75% of the old fill (gruntFirst 0.75). Still 50 per hit (60 sped up bosses too), so bosses are unchanged. |
| Popped Rivets, Plague Pustule | can't see the status spread | Arcs drawn to each foe it spreads to (rupture red, toxin green) |
| Barnacle Orbit | weak | 4 barnacles, radius 62, 2.2x |
| Cheetah Glands | wants more attack speed | +25% fire rate |
| Meltdown Core | percentages too low | 0.6x for 4 s |
| Colossus Gland | weak | +2 hearts, 3x touch damage |
| Pocket Boom | weak | Levels 1.4 / 2.6 / 4.5x, radius 60 / 90 / 130 |
| Smoldering Spit | burn unnoticed, poor scaling | Levels 5 / 12 / 22 a second |
| Body Slam | (cleared fastest, 152 s median) | 0.5 per max heart (was 0.6) |
| Bloodlust Meter | (in 159 of 187 bot clears: median 164 s with it, 177 s without) | +0.6% damage per kill, up to 100 kills (was +1%, up to 150) |
| Bloodrush | "should apply rupture as well" (2026-11-20) | Each cut builds 50 / 80 / 120 rupture; damage unchanged |

**Pullback (2026-11-20).** The first numbers failed the clear-time gate: the median clear was 164 s, under the 170 s floor. Desperado, Glass Cannon, Retaliation, Body Slam and grunt meters were pulled back a little; that alone left 164 s. Measuring the bot's clears by item pointed at Bloodlust Meter and the Drool/Hook boss speed-up. With those changed the median clear is 172.7 s and the clear rate 29.8%. Mathew left Bloodrush, Fountain Fangs and Meat Pact as they are. Meat Pact's recharge already runs on the run clock, so it carries over between floors.

## Endless always ends (2026-11-20)

The gates also found a run that never ended. A firstCard bot held all 49 items at level 3 and sat at 9/9 hearts through endless tier 216. Rupture takes a share of max health, so endless's doubling health never slowed the kills. Once a full arena of unkillable melee grunts built up, the diver kited them forever behind its hit-blockers. Three fixes, provisional:

- **Rupture fades in endless.** A grunt's share falls from 35% at 180 s to the boss share (5%) by 900 s (`rupturePct`, src/status.js). Colossus's heart cap lapses the same way.
- ~~The hunt and the leak~~ (removed 2026-11-20, Mathew: "I want to remove it and find a better way to balance the end game"). Measured without them, rupture's fade alone ended the every-item run (788 s) and 9 of 10 god-build days (1231-1355 s); day 6 ran to 2345 s.
- **Deep hits** (replaces them; after the Binding of Isaac's later floors and Risk of Rain 2's difficulty clock). Endless damage already doubled every 45 s but a touch always cost 1 heart. From 720 s (12:00) of endless every hit that lands costs 1 more heart, plus 1 more each 360 s. Blocks, bubbles and dodges still stop the whole hit. Every god-build day now ends by about 1300 s; the every-item run at 748 s. A one-time hint names each step and the suit splits (`fx/suit_leak`). Tests: `tests/endless-deep.test.js`.
- **Meat Pact and the bubble (2026-11-21).** The day's top run (28:46, 9,513 kills, floor 66) was replayed headless on the live sim. In about 26 minutes of endless it took 173 hits and healed 182 hearts. Immortal Meat Pact (L3, a 20 s recharge) cancelled 16 deaths, and its frenzy regen healed 80 hearts. Without it the run likely ends about 12 minutes into endless. Beefcake Gland (L2) blocked 120 hits. Mathew: one charge per level that "saves you once per life", a level-up adds a charge, and the moment should "basically clear the map"; Beefcake Gland stays as is. Provisional, after Hades' Death Defiance (charges), Borderlands' Second Wind (the moment) and Enter the Gungeon's blank:
  - No recharge anywhere: one charge per level for the run (`pactLeft` = level - pactUsed), so levelling it up gives a fresh charge. One HUD pip per level again.
  - The frenzy is short and huge: 5 s unhurt, +900% damage, +200% fire rate, +1 heart a second (was 8 s, +400%, +100%, every 1.5 s).
  - The save goes off as a blast: foes within 170 take 12x damage and are thrown 150; enemy shots in it vanish (`pactBurst`, augments.js `burst`).
  - The rule behind it is ROADMAP principle 11 (balance by uptime).


## Readable numbers (src/ui/readable.js, src/ui/dispensary.js, src/main.js)

Mathew: percentages are hard to read. Three pieces, all facts and never advice:

1. **Real damage.** "60% damage" reads "6 damage" at the diver's current stats (Slay the Spire resolves card damage against Strength). Ranges work too ("14→26 damage").
2. **Before → after.** A card leads with what changes now: "Dart 10 → 13 · 3.0 → 3.6 shots/s" (the item comparison in Diablo and Path of Exile, and Brotato's stat panel). It comes from `statsWith(world, id, to)`. A conditional item shows nothing until its condition holds.
3. **Diver strip.** The dispenser shows "DART 10 · 3.0 SHOTS/S · 5 HEARTS · DASH 1.6s" to read the cards against.

4. **Conditional items show their numbers while on (2026-11-21).** Mathew: "they can directly see their fire rate increasing, their damage directly increasing, their hearts changing." A conditional item's before → after is computed in its active state (`activeCtx`) and says when that is (`activeWhen`): "Dart 10 → 20 · 3.0 → 3.9 shots/s, at full hearts". In the item panel this lead gets up to 3 lines (Last Gasp Glory moves six stats); a third line lifts the panel's top by one line. The preview page takes `?ids=a,b,c` to deal chosen items.

Family lines ("Plasma hits burn 25%/s") stay as percentages for now. Tests: `tests/readable.test.js`.

Phone playtest target: can you say what a card will do before you take it, without doing maths?

## Uptime pass (2026-11-21, ROADMAP principle 11), provisional

Measured how often each conditional item's condition holds while fighting: the gamer and casual bots over 10 days, and Zane's real 28:46 run replayed on the live sim.

| Condition | Bots, floors | Zane, floors | Zane, endless after 10:00 |
| --- | --- | --- | --- |
| Full hearts (Glass Cannon Heart) | 70-76% | 100% | 8% |
| Within 3 s of a hit (Rage Juice) | 11-12% | 0% | 43% |
| Standing still (Plant and Charge, braces) | 0% | 39% | 6% |
| Last heart (Last Gasp Glory) | 1-2% | 0% | 9% |

- **Glass Cannon Heart:** +40% damage / +15% fire rate was barely over Overcharged Spleen's always-on +30% / +10% at the same rarity, and one hit turns it off. Tried +100% / +30% (after Risk of Rain 2's Shaped Glass), but the clear-time gate failed: the synergy bot's median clear was already at the 170 s floor (170.4 s with the old numbers). Measured on 540 runs each: +100/30 gave 169.3 s, +80/25 169.0, +60/20 168.7, +60/15 170.0, +50/15 170.4. Now +50% / +15%, the strongest that passes. Rage Juice changed nothing measurable (only 15-18 bot clears hold it).
- **Rage Juice:** a skilled diver is almost never in a 3 s window on floors. Now 5 s at +50/90/150% damage, +40/70/110% fire rate, +20/30/40% speed (was +20/45/80%, +20/40/70%).
- Left alone: Desperado Dose and Last Gasp Glory (Mathew: they feel good now), Plant and Charge (a human stands still 39% of a floor; bots never do, so bot numbers undersell it).
