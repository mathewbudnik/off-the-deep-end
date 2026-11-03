# Cycle 8: come back tomorrow

**Plan:** `docs/2026-11-02-quality-plan.md` §4. **Status:** provisional. Cycles 5 and 6 come before this one in the plan, but they are balance and design calls; see "Order" below.

## 1. Measure

- **Home already closes the loop:** after the dive it shows a streak ("n days") and a nixie countdown to the next day.
- **The result screen didn't:** it ended with Dr. V's sign-off ("Same time tomorrow"), with no streak and no time. It's the screen a player leaves from, and the one they're most likely to screenshot.

## 2. Research

- **Wordle:** the result card itself shows the streak, the distribution, and a live countdown to the next puzzle. The return trip is promised on the screen where the game ends.
- **Spelunky Daily:** the result shows your rank and tomorrow's reset.

## 3. Slice C8a (built)

- The autopsy ends with a line in green ink under Dr. V's sign-off, for example "streak 1 day · next specimen in 00:29". It updates every 30 s.
- It shows only on the real daily result: no practice dives, and no "come back tomorrow" view.

## 4. Found along the way: the pick flash froze over the diver (fixed)

- **What was wrong:** after every pick, a white bloom meant to fade in 0.15 s sat at 70% over the diver for the whole 2 s tier countdown. That's likely the "white circle covers the diver" bug from an earlier playtest.
- **Cause:** the flash was timed on `world.t`, which stands still under a tier card.
- **Fix:** it now runs on the wall clock (drawing only). A test holds `world.t` still and checks that the flash fades.

## 5. Order

**Skipped for now, both need Mathew:**
- **Cycle 5 (tiers 1–5 matter):** this changes spawns and balance. The "median items 6–10" bound sits at exactly 10 (see cycle 2), so any survival-side change trips it until Mathew decides on that bound.
- **Cycle 6 (player levels):** an assist mode in a one-attempt daily is a design choice: Spelunky says no, Celeste says yes.

## 6. Phone playtest target

- Finish a dive: does the closing line make you think about tomorrow?
