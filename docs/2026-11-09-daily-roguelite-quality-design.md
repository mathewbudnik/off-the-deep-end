# A daily roguelite worth playing every day (design, provisional)

Status: drafted by Claude 2026-11-09 from a talk with Mathew (2026-11-08). Mathew decides fun by playtest.

## The decision

Off the Deep End is a **daily roguelite for roguelike players**, a niche within a niche, like the daily modes of Spelunky 2, Isaac, Slay the Spire and Nuclear Throne. It doesn't try to be a casual daily. Instead it has to meet what those players expect, and still let a newer player in without crushing them on run one.

**Kept on purpose** (Mathew):
- The DOSE dispensary (the robot slot machine) and **many picks per run**. Lots of decisions, room for weird builds.
- Pods as a big part of the run.
- **Stat items stay.** The sniper wants fire rate and the rifle wants raw damage, so stats are real build choices. They get cleaned, not cut.
- One event per floor (already the schedule: floors 2–5).

**Not a priority:** item pieces drawn on the diver. Items must change how the game plays and how you attack.

## What these players expect, and where we stand

| Expectation | Today | Slice |
|---|---|---|
| Fair, readable deaths | Danger yellow tells, solo bosses | ongoing |
| Builds that change play | Reel, movement items, mythics | S2, S5 |
| Readable puzzle against the boss | Specimens, VULNERABLE/RESISTED words, autopsy. **But layer colours don't match the element that breaks them** | S1 |
| Game feel on every hit | Element items only change damage numbers: the element status system (`elements.js` `applyStatusEffect`, 2026-10-27) was built and tested but **never wired into the game** | S3, S6 |
| A daily identity | The day's gun, boss and mutation | S4, S7 |
| Smooth onboarding | Orientation run, one-time reel notes, autopsy | S8 |

## Slices

### S1 · Match the colour (boss puzzle readability) · done in this pass
**The rule, in one sentence:** each boss layer wears the colour of the element that breaks it.
- `LAYER_COLOURS` had two mismatches. Flesh was siren red, but plasma (orange) breaks it. Swarm was cryo cyan, but gravity (blue) breaks it. Now every layer uses its counter element's colour.
- Item cards already show an element pip in that colour, so the puzzle reads as "bring the colour you see": boss bar, specimen rings, briefing tiles, layer-break title.
- This borrows from Mega Man: one weakness per boss, readable at a glance, and finding it is the puzzle. The "classified until met" layers in the briefing stay, so there's still deduction.

### S2 · Stat cards speak your gun · done in this pass
A stat item's card leads with what it does to **today's gun**, in real numbers:
- "Sniper: 46 → 55.2 dmg/shot"
- "Sniper: 1 shot/1.18s → 0.84s"
- "Shotgun: 9.5 → 11.4 dmg/pellet"

Each line fits the dispensary card's 36 characters and is the first stat line.

These are facts, not advice (house rule), so a new player sees at once whether it suits them. Computed from the items already owned, so stacking reads right.

### S3 · Element hits look like their element · done in this pass (visual)
Every non-kinetic item hit shows its element's signature, drawn only, with no sim change:
- **plasma:** embers;
- **nanites:** a short violet spark arc;
- **gravity:** an inward ripple;
- **cryo:** ice shards;
- **radiation:** a green corrosion fleck.

Rate-limited per foe, and toned down when "reduce effects" is on.

### S4 · The floor's event is the floor's identity · done in this pass
The floor card names the floor's event under the count ("DEPTH 3 · GUARD DRONE", with its icon), so the floor is themed from the first second instead of being interrupted by a pop-up.

### S5 · Stat item cleanup (needs Mathew's review before any cut)
Now covered by the item rework plan, `docs/2026-11-09-item-rework-plan.md` (1ca8b84: 51 cards folded to 33, one card per mechanic). Follow that plan; the notes below are this design's input to it.
There are 8 stat items. Several overlap on raw damage:
- Rage Juice: +20% damage;
- Overcharged Spleen: +30% damage and +10% fire rate;
- Wrecking Skull: +50% damage.

Proposal: one item per job (damage, fire rate, crit, dash, speed, health), each with a small edge so it isn't a spreadsheet row. For example, damage that grows on the first hit after a reload pause would favour the sniper and pistol. Nothing moves until Mathew picks.

### S6 · Element statuses for real (balance slice)
Wire a light version of the dormant status system to element items only:
- plasma: a short burn;
- nanites: one chain;
- gravity: a small tug toward the hit;
- cryo: a slow that shatters at 3 stacks;
- radiation: armour decay on bosses.

This changes the sim, so it lands behind the balance gates (synergy 7–30%, deep-run median 6–10), measured with the archetype harness from the element-families design (F1). It pairs with the **commitment curve** (F2: the boss multiplier grows with how many items of the counter element you own), so the puzzle becomes "how far do I commit" rather than "own one token".

### S7 · Featured items of the day
The day features 3–4 items:
- they're weighted up in the reel;
- one is guaranteed in the first spin.

Every item stays possible, so weird builds survive, and the day gets a name people can talk about ("orbit day"). Borrowed from Slay the Spire's daily modifiers and Balatro's challenge decks. Changes offers, so it goes behind the balance gates too.

### S8 · Onboarding in the lab's voice
- **The orientation run teaches the loop.** It covers swim, pick, pod, and one specimen read.
- **First-time lab notes.** The first time you meet a system, you get one line in the clinical voice of the intake forms and Dr. V, once ever. No "Tip:", no arrows, no exclamation marks.
- **The autopsy teaches one thing per death.** For example, "Layer 2 wore blue. Nothing you drafted was gravity."
- **Mercy before the boss.** Floors 1–2 forgive; the boss is the skill check (Isaac, Hades).

### Later: a map that changes
1. **Player choice shapes the next section** (Hades doors, the Slay the Spire map): choose the flooded, dark or vent section. Deterministic, so the daily stays fair.
2. **An LLM writes the day's map** once, server-side, in a strict format, checked by a validator and the bot playtesters. Everyone gets the same map, for one model call per day.
3. Not recommended: a live per-player LLM map. It breaks the shared run, adds lag on phones and costs money per player.

## Open
- Pods: Mathew said the "quick" pod pick feels less satisfying than the other kind. Which two he meant is unconfirmed: an instant pick versus the dispensary spin, or a pod that opens on touch versus one you hold to charge. Pods are unchanged until that's settled.
- S5 cut list and S6 numbers.
