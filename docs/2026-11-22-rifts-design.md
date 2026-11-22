# Rifts: opt in during the fight, and the next depth plays differently

**Status:** parked (Mathew 2026-11-22, feature freeze until launch; `docs/2026-11-22-launch-plan.md`). A draft design, not built. Every number is a first guess for Mathew to play and overrule.
**Asked for by Mathew (2026-11-22):**
- The door screen is one screen too many between floors.
- He'd rather have "an interactive thing that you do in the round": stand in a zone or activate something, and if you opt in, "something drastically changes with the gameplay".
- That's instead of more pods ("I don't want to keep stacking more and more pods").

**Replaces:** the section doors (ROADMAP 3.1, `docs/2026-11-16-section-doors-design.md`) and their screen.

## The idea in one paragraph

Late in depths 2, 3 and 4, a **rift** tears open somewhere in the arena. It shows its shift's name and what it does, in real numbers. Stand in it for 2 seconds, while the fight carries on around you, and the shift is yours: **the next depth plays under it**. Ignore it and it closes. A shift isn't an item. It changes how the depth plays, with a big upside and a real downside. Between floors there's then one dispenser visit and nothing else.

## Borrowed from (provisional)

- **Risk of Rain 2's Shrine of the Mountain:** an object in the stage you choose to activate mid-fight. It makes the boss harder and pays more. That gives the opt-in in the round, and the risk of standing still to take it.
- **Vampire Survivors' Arcanas:** modifiers that change how the run plays, not stat items. That gives the "drastic" part.
- **Hades' Chaos gates:** a boon with a curse that lasts a few rooms, then lifts. That's the reason a shift lasts one depth, not the run.
- **Our own daily rules (`src/rules.js`):** the first shifts reuse their levers. Those already scale the sim's numbers and have been through the balance gates as run-wide rules.

## How it plays

**When:**
- One rift on each of depths 2, 3 and 4, so it shapes depths 3, 4 and 5.
- None on depth 1: it's for learning.
- None on depth 5: the boss floor comes next and its layers already are the change.
- None in endless (an open question).

**Timing:**
- It opens after the floor's chaos event and last pod, in the run-up to the floor's end, while foes are still coming.
- It stays open 10 seconds, then closes.
- At most one zone is live at a time, so it never overlaps the chaos event's zone or a pod.

**Taking it:**
- The diver must stay inside it for **2 seconds**. Leaving resets the count.
- Dashing through doesn't count, which makes it a real decision under fire.
- A ring fills as you hold. It's deliberately short: the `holdZone` chaos event is 7 seconds and is a test; a rift is a choice.

**What it shows:**
- The shift's name above the rift, and two lines under it: a gold one (what you gain) and a red one (what it costs). These are real numbers, as on today's door cards.
- No hints, no "good pick" glow.

**When you take it:**
- The rift collapses with a sound and a buzz.
- The next depth's card reads `DEPTH 3 · OVERCLOCK`.
- A small badge in the corner HUD shows the active shift through that depth.

**If you never take one,** the run plays like today without doors. So QUIET (the safe door) becomes simply not stepping in.

**Same for everyone:** each depth's shift is drawn per day with `rngFor(seedKey, "rift" + depth)`, and so are the rift's time and spot. Everyone on the day sees the same rifts, so the board stays fair.

**Never the day's rule:** a shift with the same lever as today's daily rule (e.g. OVERCLOCK on an OVERCLOCK day) is never drawn.

## The shifts

### Slice 1: reuse levers the sim already has

| Shift | Gain (gold line) | Cost (red line) | Lever |
| --- | --- | --- | --- |
| **OVERCLOCK** | fire rate ×1.5 | foes have ×2 health | rules.js `overclock`, for one depth |
| **FRENZY** | foes have ×0.7 health, chain points ×2 | ×1.3 foes | rules.js `swarm`, plus a chain multiplier |
| **THIN AIR** | dash cooldown ×0.5 | −1 heart this depth | rules.js `thinAir`, for one depth |
| **BREACH** | the next reel is one rarity up | a breach every 3.5 s | today's VENTS door |

FLOODED (foes +20% speed for +1 pod) isn't carried over, because of "less stacking pods".

### Slice 2: new mechanics (each goes through the balance gates before it joins)

| Shift | Gain | Cost |
| --- | --- | --- |
| **GRAVITY WELL** | shots curve onto the nearest foe | foes drift toward you |
| **GHOST** | a mirror diver copies your shots | you take double damage |
| **BLACKOUT** | every hit in the dark is a crit | you see only near the diver |

### Score

- A depth played under a shift scores **×1.25** (one ledger line, "RIFT ×1.25").
- So even a shift whose gain doesn't fit your build is worth something to a player chasing the board.
- Provisional: the score's balance tests decide the number.

## Code (planned)

- **New `src/rifts.js`:**
  - `SHIFTS` (id → levers and lines);
  - `riftSchedule(seedKey)` (depth → `{ at, x, y, shift }`);
  - `shiftOf(world)`.
- **World (`world.js`):**
  - opens and closes `world.rift`;
  - counts the hold from the player's position each step (`world.rift.held`);
  - on 2 s, sets `world.shift` for the next depth;
  - `startTier` applies it and clears it a depth later;
  - the stats and spawn code read the shift's levers, as they read `ruleOf(day)` now.
- **Replays:**
  - the hold happens in logged steps, so replays and the board's verifier reproduce it with no new action;
  - `takeDoor` and the `"door"` state go, so the run log's `ACTIONS` drops `takeDoor`;
  - an old log is already rejected by its SIM_VERSION.
- **Removed:**
  - `src/doors.js`, `src/ui/doors.js`, the door art in `assets/ui/doors/`, which is kept under `legacy/`;
  - `result.doors`;
  - the doors on the watch view.
- **Results:** `result.shifts` lists `{ depth, shift }`, for the autopsy ledger and the board's run file.
- **Bots:**
  - the autopilot goes to a rift as it goes to a pod;
  - the synergy bot takes a rift when it's at 3 or more hearts and the cost isn't a heart it can't spare;
  - the random bot flips a seeded coin;
  - `tools/rift_report.mjs` runs every shift forced on, and never on, against a plain run, like `rule_report.mjs`.
- **Sim version:** restamped; the change goes live at a rollover.

## Balance gates (no loosened bounds)

- **Never stepping in must play like today:** clears and score within the current bounds. Removing the doors removes FLOODED's pod and VENTS' rarer reel, so this is measured, not assumed.
- **Each shift, forced on:**
  - ace clears are no worse than the shift's line says they should be;
  - score is at least ×0.8 of a plain run, so the ×1.25 isn't a trap;
  - no shift lifts clears past the top bound.
- **A shift that fails stays out of the pool,** defined and tested, the same as VOLATILE and DRY in `rules.js`.

## Art (Gemini brief to follow; code-drawn placeholders only until it lands)

- **The rift:** a torn, glowing ellipse on the arena floor, about 48 units across. It needs an opening animation, an idle shimmer, a hold-fill ring and a collapse.
- **A glyph per shift:** for the rift's label and the HUD badge. The glyph is pixel art, never an emoji.
- **The depth card's shift line and the HUD badge:** the corner-panel style.

As in Phase 3b, a slice is done only when its art is drawn and approved.

## Slices

1. **R1:** rifts with the four lever shifts; the doors and their screen removed; the bots; `rift_report`; the gates; the score ×1.25. Code-drawn rift.
2. **R2:** Gemini's rift and glyph art wired in.
3. **R3:** GRAVITY WELL, GHOST and BLACKOUT, each through the gates.

## Open questions (playtest decides; defaults are what R1 builds)

- One rift per floor, or two different ones far apart, so you choose which, as with the doors? **Default: one.** It's a take-or-leave choice that costs standing in a dangerous spot, and two would bring back the menu.
- One depth, or the rest of the run? **Default: one depth.** A daily run shouldn't snowball from one early rift, and each depth then plays differently.
- Rifts in endless, one per endless tier? **Default: not in R1.**
