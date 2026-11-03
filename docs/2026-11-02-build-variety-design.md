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

### V2. Toxin: stacking damage over time (Radiation)

**Borrowed from:**
- Slay the Spire's Poison, where stacks add up and the build is about piling them on;
- Risk of Rain 2's Bleed, where every stack ticks on its own;
- Path of Exile, where poison stacks but ignite does not. That is the same split we would have between toxin and burn.

**The mechanic:**
- Hits add toxin stacks. Each stack deals a small, fixed damage per second for 4 s.
- The cap is 30 stacks per enemy; the oldest stack drops first.
- The stack count shows on the enemy as a number, drawn in code.
- Burn stays a single, non-stacking heavy tick. Burn and toxin are different builds.

**The items:**
- a starter: hits add 1 stack;
- a scaler: stacks last longer and tick faster;
- a spreader: a kill passes its stacks to the nearest enemy (Slay the Spire's "Corpse Explosion" idea);
- a payoff: every 10th hit on an enemy cashes in all its stacks at once (Slay the Spire's Catalyst).

**Boss tie-in:** Radiation is already strong against Plating. Toxin becomes Radiation's real mechanic; today Radiation is only stat cards.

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
| V2 | Toxin stacks (Radiation) | `combat.js`, `augments.js`, `elements.js`, `render/draw.js` |
| V3 | Armour, shredder, percent hit (Nanites) | `combat.js`, `waves.js`, `augments.js` |
| V4 | Bore (Gravity) | `combat.js`, `augments.js`, HUD bar |
| V5 | One card per mechanic; wider counters; a passed card sits out the next reel | `augments.js`, `offers.js` |

Each slice lands with tests, passes `verify_build.mjs`, and gets a phone playtest target.
