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

### S6 · Element statuses and the commitment curve · done 2026-11-09
**Every hit of an element leaves that element's mark.** This covers your darts (each dart takes one of your build's elements in turn) and item hits. Ticks, rupture bursts, reactions and the nanite arc itself never leave a mark. The numbers are `combat.js` `ELEMENT_STATUS`, light enough that the specialist items still matter:

| Element | Mark |
|---|---|
| Plasma | Burn: 12% of the hit per second for 1.5 s (burns don't stack; the hotter wins) |
| Nanites | Arc: 15% of the hit to the nearest other foe within 70 |
| Gravity | Tug: foes within 55 pulled 4 units toward the target (never a boss) |
| Cryo | Slow: 15% for 1 s |
| Radiation | Toxin buildup: 4 per hit |

The first try (20%, 25%, 6, 20%, 5) pushed the synergy clear rate to 36%, over the 35% bound. These numbers pass every balance gate.

**The commitment curve.** A boss layer's (and a specimen's) multiplier grows with *n*, the number of items you own in its counter element:

| n | 0 | 1 | 2 | 3 | 4+ |
|---|---|---|---|---|---|
| Multiplier | 0.5 | 1.0 | 1.4 | 1.8 | 2.0 |

Before this, any single counter item gave 1.5x, so one token pick solved the puzzle. Now the puzzle is how far to commit.

**Cards** show both, as facts: "Nanite hits arc 15% to a 2nd foe" and "Barrier x1→x2 at 1→4 Nanites".

**Replay seeds** moved:
- the runlog endless run uses harness seed 0;
- the verify-board tier-6 run uses seed 19;
- the verify-board day is 2026-11-04, because 2026-11-05's first-offer run now dies on floor 2.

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

### S6b · DoT you can see, and every roll like the first · done 2026-11-09
Mathew: burns and poison were hard to read, and later dispensary rolls felt brief and jarring next to the first.
- **Every hit shows a number again** (Mathew's playtest: numbers barely appeared). The 2026-11-04 declutter had hidden all plain hits, element hits included, keeping only crits, reactions and ticks. Now:
  - element hits float in the element's colour at full size; plain kinetic hits float smaller, so element damage stands out;
  - hits of one element on one foe within 0.25 s roll into one climbing number, so a rifle stream is one number, not a cloud;
  - at most 24 numbers live at once.
- **Ticks show.** Burn and toxin ticks roll into one number per foe in the element's colour, merged for 1 s and lasting 1.3 s, drifting straight up. A slow burn reads as a running total (1, 2, 3 … 11) instead of a lone "1".
- **Statuses show on the body.** A burning foe wears flame tongues, a poisoned foe green bubbles and a drip, a slowed foe frost shards. Several can show at once.
- **Every roll is the first roll, quicker.** Every pace (brisk, standard, fast, pod) is now the starter's full sequence at a smaller scale (0.85, 0.7, 0.55, 0.5): pull and hold, rattle, burst, land, open, rise. No beat is cut to zero, and pods get a short camera push too. Before, standard and later paces dropped the hold for a flick, and the pod pace zeroed the land, open and tell beats, so items popped in. Totals: about 4.8 s, 3.9, 3.2, 2.4 and 2.1 s for a pod (was 0.9 s). Balatro does the same: later hands play the same animation faster rather than skipping it.

## Open
- S5 cut list and S6 numbers.
