# Element families: one system for build and boss (design, provisional)

Status: draft for Mathew. Each number is provisional until a sim run and a phone playtest settle it.

## Why
Playtesters (2026-11-03) said:
- "I basically always go the same path."
- Most builds get shut down by the boss, and a few go endless.

The pasted design conversation named the tension: if any strong build can brute-force the boss, the puzzle doesn't matter; if the counter is mandatory, building doesn't matter.

**Mathew's decisions (2026-11-03):**
1. **Both jobs, one system.** Synergy lives inside element families, so chasing power and solving the boss are the same choice.
2. **Kinetic stat items amplify your family.** They boost whatever element you own most.
3. **Cross-family reactions stay,** as the payoff for pivoting.
4. **The boss bonus scales with commitment.**
5. **The weekly difficulty curve comes after this.**
6. **The median-items bound stays at 6–10.**

## What the code has today
These figures come from `src/elements.js`, `src/combat.js` and `src/reactions.js`, on 2026-11-03, 45 items.

| Family | Items | Counters layer |
|---|---|---|
| Radiation | 8 (Bloodlust Meter, the hottest first pick, is here) | Plating |
| Nanites | 6 | Barrier |
| Gravity | 5 | Swarm |
| Plasma | 4 | Flesh |
| Cryo | 4 | **none** |
| Kinetic | **18** (Kill Spree Fever, the second hottest pick, is here) | none |

- **The boss is an on/off switch.** Own any counter item and you get 1.5x; otherwise 0.5x (`bossLayerMultiplier`). One token pick solves the puzzle.
- **Cryo has no boss role.** Three of the five first picks that never clear are Cryo or slow-adjacent: Frostbite Fang, Glass Cannon Heart, Fizzy Legs.
- **Kinetic is 40% of the pool and helps every build equally.** It's the brute-force path.
- **Hidden reactions are mostly cross-family pairs.** They already reward the pivot.
- **Headroom is thin.** After the readability and item fixes, synergy clear is 29.3% (bound 7–30%) and deep-run items sit at a median of 10 (bound 6–10). This rework has to be roughly neutral overall, or pay for itself.

## Proposal

### 1. Commitment curve on boss layers
The multiplier depends on *n*, the number of items you own in the layer's counter family:

| n | 0 | 1 | 2 | 3 | 4+ |
|---|---|---|---|---|---|
| Layer multiplier | 0.5 | 1.0 | 1.4 | 1.8 | 2.0 |

- A token pick only gets you to neutral. A committed family gets close to the pasted design's "weakness 2x".
- A strong build with the wrong element still sits at 0.5x. It can win with great dodging, so brute force is hard mode, not an exploit (the pasted design's main idea).
- Borrowed from Monster Hunter, where element damage scales with how much element you bring and a weakness is a bonus rather than a lock, and from Slay the Spire, where any deck can win and the matchup only sets how hard.
- The result screen already shows the counter. It should also show *n* for each layer.

### 2. Every family has a boss role
- Give Cryo a layer. Proposal: a fifth layer, **Molten**, weak to Cryo, used by strains whose name already suggests heat (Pyroclast).
- The alternative is making Cryo a second counter for Swarm. That's simpler, but it gives one layer two answers. Save that for the weekly curve's "double weakness" twist.

### 3. Kinetic items amplify your family
- Each Kinetic item counts as **half an item** toward *n* for your most-owned element family.
- Ties go to the family you committed to first.
- They keep their own stats, so they're still good picks, but their boss value always points at a family.
- Borrowed from Balatro, where jokers scale the hand type you're already playing.
- The card shows the real effect, for example "+0.5 to your top family's count", with no pick advice (house rule).

### 4. Even out the families
- Target 6–7 items per element family and about 10 Kinetic items.
- Move Kinetic items whose theme already fits a family. For example, Rusty Hook (rupture) could join Radiation, which already holds the status items.
- Mathew and Gemini own the names and art, so this list gets reviewed before anything moves.

### 5. Reactions are the pivot payoff
- Keep the cross-family pairs.
- A reaction counts toward *n* for **both** of its families at half weight. Pivoting toward a second layer's counter then has a reward, and commitment is still the cleaner path.

## How we judge it
- **New tool:** a per-archetype harness, extending the forced builds in `tools/playtest_report.mjs`. It measures boss clear rate for:
  - mono-family builds, one per family;
  - dash;
  - bounce + arc;
  - rupture + poison;
  - Kinetic-heavy builds.
- **Target:**
  - the correct committed family clears at about 2x the rate of a wrong-family build;
  - no single archetype sits at 0% or above 60%;
  - all existing bounds hold.
- **Phone playtest:** do testers name a family as "my build" and talk about pivoting?

## Slices
1. **F1, measure:** the archetype harness and a baseline report. No game change.
2. **F2, commitment curve:** replace the on/off switch, and show *n* on the result screen.
3. **F3, Cryo's role:** add the Molten layer (or the Swarm alternative).
4. **F4, Kinetic amplifiers and family rebalance.**
5. Then layers that resist through behaviour, conversion items, and the weekly curve, in that order.

## Open (provisional, decided by sim and playtest)
- The exact curve numbers, and whether 4+ caps at 2.0.
- Molten layer or a second Swarm counter.
- Which Kinetic items move into families.
