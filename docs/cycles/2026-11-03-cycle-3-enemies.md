# Cycle 3: enemies readable and introduced

**Plan:** `docs/2026-11-02-quality-plan.md` §4. **Status:** provisional; Mathew decides by phone playtest.

## 1. Measure

- **Shared sprites.** Three of seven types draw on another type's sheet: spitter on the runner, eel on the lunger, puffer on the swarmer. The eel also had the lunger's exact colour (`#9C93B5`), so an eel and a lunger looked identical until one fired a beam.
- **No introduction.** A new type simply appears among others. Nothing names it or says what it does.
- **The art hook was broken.** `docs/ART-HOOKS.md` promises that adding a sheet needs no code change, but these three types were hard-mapped onto borrowed sheets. A new `spitter_idle` sheet would have been ignored.

## 2. Research

- **Hollow Knight (Hunter's Journal):** each enemy gets one line the first time you meet it.
- **Enter the Gungeon:** every enemy has a unique silhouette and colour, and a new one is never a recolour of an old one.
- **Hades:** new enemy types arrive first in small groups in early rooms of a region.

## 3. Slices (built)

- **C3a: first-sighting lines.** The first time a live lunger, spitter, eel or puffer is on screen, the hint toast names what it does (for example "Eels lock on, then fire a beam down that line"). Each shows once ever, queued one at a time, and is held during boss attacks. Grunts (swarmer, runner) get no line.
- **C3b: placeholder tint.** An enemy on a borrowed sheet is tinted in its own colour at 50%. Colours stay inside `PALETTE.mutant` and the "never mint or warm" rule:
  - eel: slate blue `#5E6B8A`, no longer the lunger's lavender;
  - puffer: deep violet `#4D3F63`, plus its existing 1.3× size, swell and warning ring;
  - spitter: bone `#CDBFAE`.
- **C3c: the art hook works.** `sheetBase()` uses `mutants/<type>_idle` as soon as that sheet is loaded, and the tint switches off at the same moment. Hook rows for the three sheets are in `docs/ART-HOOKS.md`.

I first tried saturated colours (electric blue, orange) for a stronger read. The art guardrail tests (`tests/waves.test.js`: enemy colours come from the mutant palette and are never warm) caught it, so the palette won. A stronger read is Gemini's job: unique silhouettes, per Enter the Gungeon.

**Not changed:** spawns. An introduction beat that spawns a new type alone first (Hades) would change the run for everyone on that day; it's worth a sim slice of its own later.

## 4. Phone playtest targets

- Can you tell an eel from a lunger, and a spitter from a runner, before either attacks?
- Do the first-sighting lines arrive at a useful moment, or in the middle of a fight you're losing?

## 5. For Gemini

Three new sheets: `mutants/spitter_*`, `mutants/eel_*`, `mutants/puffer_*` (specs in `docs/ART-HOOKS.md`). Each needs a silhouette that reads differently from the sheet it currently borrows.
