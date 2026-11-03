# Build variety and boss-floor adds

**Status:** provisional. Mathew decides by playtest. It extends `2026-11-01-item-pipeline-design.md`, and that doc's rules still apply: composition, proc limits, no hints on cards, real numbers on cards.

**The ask (Mathew, 2026-11-02):**
- Boss fights should still have some enemies, because many items need kills.
- The early boss phases are too easy.
- Builds feel samey. The reel keeps showing the same items.
- He wants new build types: stacking damage over time, a percent-based "tank shredder", armour, and something that hits a boss's deeper health layer.
- More choice, without lowering quality.

## 1. Why the reel feels repetitive (measured in the code)

1. **Many cards are the same mechanic at a bigger size.** The 39 items hold:
   - chain ×2, pierce ×2, bounce ×2, burn ×2, shockwave ×2;
   - explode-on-kill ×4;
   - five flat damage-% cards.

   That is about 15 distinct mechanics under 39 names.
2. **The counter guarantee repeats every three days.**
   - Reels 1–3 always hold an item strong against the day's boss layer.
   - There are only three daily bosses, so the same few counter items come back every third day.
3. **Each reel draws from a single rarity** (10–13 items), and slot 0 leans toward items linked to what you own. Within one run the pool is small.

## 2. Boss floor: adds come back, lighter (slice V1, building now)

The 2026-11-01 design emptied the boss floor so the boss was the whole fight. Mathew's playtest says that starves the on-kill items, and leaves layer 0 too easy.

- **A trickle of grunts.** The boss floor spawns swarmers and runners at 35% of the floor's normal rate. No lungers and no specials, so the boss stays the threat.
  - Vampire Survivors and Brotato keep the normal horde running through boss waves for the same reason: kill-fed builds need fuel.
- **A burst on each layer break.** When a boss layer breaks, 4 grunts rush in from the bulkheads, like Hades' Megaera and the Furies summoning a wave at each phase change. Each new phase then opens with pressure and with kills to feed your items.
- **Balance gate:** the bounds in `tests/balance.test.js` stay as they are. If the adds make clears too easy, the boss's own numbers move, not the bounds.

## 3. New build types (slices V2–V4)

Each build type needs four things:
- one mechanic no current item has;
- an item that starts it, an item that scales it, and a payoff;
- a clear relationship with the boss layers through an existing element, so the counter system keeps working;
- cards that show their real numbers.

### V2. Status buildup: rupture and toxin (revised 2026-11-02 after Mathew asked for Elden Ring-style builds)

This replaces the earlier plain toxin-stacks idea.

**Borrowed from:**
- **Elden Ring's status buildup.** Every hit fills a hidden meter on the enemy. When it fills, the status triggers:
  - Hemorrhage takes a chunk of maximum health at once;
  - Poison and Scarlet Rot become a strong damage over time.

  The meter then empties, and the enemy needs more to trigger it again. Bosses resist more, and each trigger raises their resistance, so rupture is strong on bosses without melting them.
- **Risk of Rain 2's percent damage** against bosses, cut down so a boss never melts.

**The mechanic** (one system for every status):
- **The meter.** Each enemy has a meter per status, starting at 100. Grunts empty it slowly; a boss's meter never decays.
- **Filling it.** An item's hits add buildup, for example 25 per hit.
- **The trigger.** When the meter is full, the status triggers, the meter resets, and that enemy's threshold rises by 50%.
- **Visible.** A thin meter under the enemy shows the buildup, drawn in code in the status colour. You can see a rupture coming, as in Elden Ring.

**The two statuses:**
- **Rupture** (Kinetic), the percent build:
  - a trigger deals 15% of the enemy's maximum health at once;
  - on a boss it deals 5% of the current layer's maximum health.
  - It shreds tanks, lungers, elites and bosses, and is weak against swarms of small grunts.
- **Toxin** (Radiation), the crowd build:
  - a trigger poisons the enemy for 6 s, at 60% of your damage per second;
  - it scales with your damage, so damage cards feed it.
  - Radiation is strong against Plating, so toxin also counters that boss layer.

**The items:**
- **Rusty Hook** (common): hits build rupture.
- **Toxic Drool** (common): hits build toxin.
- **Plague Pustule** (rare), the spreader: when a foe dies, its status meters pass to the nearest foe.
- **Popped Rivets** (rare): a rupture trigger also builds rupture on foes nearby, so it chains through a crowd.
- **Meltdown Core** (prismatic), the payoff: after any status triggers, the enemy takes extra damage from everything for 3 s, like Elden Ring's Frostbite.

**Changes made while building it** (the balance gate drove all three):
- **Prerequisites, as Hades' legendary boons have.** Plague Pustule and Meltdown Core are offered only once you own Rusty Hook or Toxic Drool. Popped Rivets is offered only once you own Rusty Hook.
  - Without this, the reel offered them as boss counters (they are Radiation) to builds with no starter, where they did nothing.
  - Synergy clears fell from 22% to 7% until this went in.
- **Toxin is contagious.** A toxin trigger puffs 50 toxin onto foes within 40 units, and a trigger caused by a puff never puffs again. That gives toxin a crowd role of its own: rupture is the single-target burst, toxin the spreading rot.
- **Status kills count as dart kills** for on-kill items. Otherwise a status build, which kills mostly through ticks, starved its own explosions and kill reactions.

**Build-around note:** in the bot runs, one or two status items clear about 12.5%; three clear 22%, the same as other builds. Half a status build is weak, which is normal for build-around items such as Slay the Spire's poison.

**Boss tie-in:** rupture is the boss-shredder. Its damage is a share of the layer's health, not of your damage, so it rewards a build that hits often instead of hard. That is the opposite of the crit builds.

### V2b. Dash items that matter (Mathew: "dash abilities feel quite weak")

**Measured cause:**
- Skid Marks' streak deals a flat 4 damage per second, and burn a flat 3–8, however strong the build gets.
- A floor-5 swarmer has about 96 health, so a dash streak takes about 8% of its health per dash.
- The shockwaves scale with your damage, but fire only once per 1.6 s dash cooldown.

**Changes:**
- **Burn and streaks scale with your damage.** Their damage per second becomes a share of your damage, as Hades' boons scale with the god's level. Cards show the share.
- **Shockwaves hit about twice as hard,** so a dash is a deliberate attack, not a side effect.
- **A new item, Barnacle Boots** (rare): dashing through enemies builds rupture on each one. Dashing becomes part of the rupture build.

**Done** (see the waves.js ledger):
- Skid Marks' streak went from 0.4× to 1.5× your damage per second.
- Quake Boots went from 1.5× to 3×.
- Phase Stomp was already strong and is unchanged.

**Naming (Mathew, 2026-11-02):** names are our own, never another game's. Elden Ring inspired the mechanic, not the words.
- Its bleed is our **Rupture**: a deep-station pressure burst.
- "Arterial Spray" became **Popped Rivets**.
- "Bloodhound Step" became **Barnacle Boots**.

### V3. Armour and the shredder (Nanites)

**Borrowed from:**
- Hades, where armoured enemies carry a yellow bar that soaks damage before health;
- Risk of Rain 2's Armor-Piercing Rounds and Crowbar, which add percent damage against bosses and against enemies at high health;
- Darkest Dungeon's PROT and Shred.

**The mechanic:**
- Lungers, elites and the boss's Plating layer get **armour**: a flat amount taken off every hit, with a minimum of 1 damage.
- Many small hits (fire-rate builds) lose a lot to it; a few big hits (crit builds) barely notice it.
- That is a real choice between builds, not a bigger number.

**The items:**
- a **shredder**: each hit strips 1 armour from the target;
- a **percent hit**: each hit adds 1.5% of the target's maximum health. Against bosses it is cut to a tenth, as Risk of Rain 2 does, so a boss cannot melt.
- an **opener**: double damage against enemies above 90% health (Crowbar).

### V4. Bore: hit the deepest layer (Gravity)

This is original to us, built on our own layered boss bar, and it answers Mathew's "damage the bottom layer".

**The mechanic:** a share of each hit on a boss skips the current layer and lands on the **last** layer.
- Its card shows the real share: 10%, 15% or 20% by level.
- A Bore build breaks the first layers more slowly but makes the final layer short.
- It pairs well with the boss adds (§2) and badly with burst builds. That is a trade, not a strict upgrade.

**Boss tie-in:** Gravity is strong against Swarm. Bore follows the Swarm-heavy Hive Mother and Vector bosses.

## 4. Less repetition (slice V5)

1. **One card per mechanic.**
   - Fold each duplicate pair into the card's own levels (L1–L3 already exist). For example, Needle Nose grows into Skewer Storm's three pierces instead of being a separate card.
   - The freed slots go to the new items from V2–V4.
   - The pool stays near 40, but holds about 25 mechanics instead of 15.
2. **The counter guarantee draws widely.** It picks from every counter item of every rarity. The new Radiation, Nanite and Gravity items widen that pool.
3. **A card you pass on sits out the next reel.**
   - Hades, for example, tends not to repeat the same boon twice in a row.
   - It stays seeded by the day and the picks, so the rule "same day, same picks, same run" still holds.

## 5. Quality bar for every new item

- **It changes what you do or what you pick next**, not just a number. A plain "+X%" card is only allowed as a level of an existing card.
- **It has its own placeholder look.** Code-drawn shapes only, with a named art hook in `docs/ART-HOOKS.md` for Gemini.
- **It carries tests:** one for the mechanic, one for its proc limits (the 2026-10-27 doc's caps), and one for how it interacts with boss layers.
- **It passes the balance gate.**
  - A bot strategy that commits to the new build must clear within the synergy bounds.
  - If it can't reach that, the build is under-tuned; if it beats it, the build is over-tuned.

## 6. Order

| Slice | What | Main files |
|---|---|---|
| V1 | Boss-floor adds and layer-break bursts | `waves.js`, `world.js` |
| V2 | Status buildup: rupture and toxin, 5 items | `status.js` (new), `combat.js`, `augments.js`, `elements.js`, `render/draw.js` |
| V2b | Dash and burn scale with damage, bigger shockwaves, Barnacle Boots | `combat.js`, `augments.js` |
| V3 | Armour, shredder, percent hit (Nanites) | `combat.js`, `waves.js`, `augments.js` |
| V4 | Bore (Gravity) | `combat.js`, `augments.js`, HUD bar |
| V5 | One card per mechanic; wider counters; a passed card sits out the next reel | `augments.js`, `offers.js` |

Each slice lands with tests, passes `verify_build.mjs`, and gets a phone playtest target.
