# Daily Lab

A fast daily browser roguelike. Every day everyone gets the same seeded run. You see the day's augments, build something under a short timer, then fight to prove it, growing the build tier by tier. Power comes from synergies you find yourself; the game never names combos. One attempt per day. Design: `docs/2026-10-24-daily-lab-design.md`.

## Run the tests

```
node --test
```

Use plain `node --test` (not `node --test tests/`, which fails on Node 24).

## Check the year of days

```
node tools/compare-days.mjs
```

Checks the no-dud rule over 365 days from 2026-01-01. The output must show `dud days: 0`.

## Serve locally

```
cd daily-lab
python3 -m http.server 8790
```

Open http://localhost:8790/.

## Sim mode (`?sim`)

Open `http://localhost:8790/?sim&fresh&key=YYYY-MM-DD`.

- `sim` exposes the game for the console and does not auto-start the loop.
- `key=YYYY-MM-DD` overrides the day.
- `fresh` uses in-memory storage, so the attempt is not saved.

Globals on `window`:

- `__game`: the run state machine (`src/game.js`).
- `__start()`: starts the render loop.
- `__frame`: the per-frame function.
- `__simulateRun(key, strategy, seed, opts?)`: plays a whole headless run with the autopilot (`src/harness.js`). Strategies: `greedyCheap`, `saveForBig`, `random`.

## Balance targets and measured values

From the header of `src/waves.js`. Measured over 30 days from 2026-10-01 x 2 seeds, dt 1/20.

- Random median tier 3, 0% clear. Clear rate: greedyCheap 20%, saveForBig 30%.
- Median session (clear time + 40 s lab + 7 x 10 s shops): about 456 to 463 s. Target: 6 to 8 min for a full clear.
- Overtime deaths for clearing builds: about 105 to 150 s. The 180 s cap is a backstop only.
- Prices: common 2, rare 3, prismatic 6, mythic 250 (`src/economy.js`).

## File map

- `src/augments.js`: augment library and stat aggregation.
- `src/combat.js`: hits, kills and dashes become damage events and augment hooks.
- `src/daily.js`: the same lab pool, shop offers and rerolls for a given day.
- `src/economy.js`: lab credits, run coins, prices, buys and rerolls.
- `src/game.js`: run state machine with no DOM.
- `src/harness.js`: headless autopilot and `simulateRun`.
- `src/input.js`: keyboard and touch input (thumbstick, dash).
- `src/main.js`: entry point; wires game, input, canvas and screens.
- `src/progression.js`: XP curve and automatic player levels.
- `src/reactions.js`: hidden two-augment synergies, never shown in the UI.
- `src/rng.js`: hashing, seeded PRNG and day keys.
- `src/storage.js`: one attempt per day, with memory fallback.
- `src/waves.js`: tier plans, final boss wave and overtime escalation.
- `src/world.js`: deterministic run simulation shared by browser and harness.
- `src/render/draw.js`: canvas drawing.
- `src/render/numbers.js`: floating damage numbers.
- `src/ui/lab.js`: mutation lab screen and shared UI helpers.
- `src/ui/shop.js`: shop between tiers.
- `src/ui/result.js`: result screen and share text.
- `tests/`: Node tests for the modules above.
- `tools/compare-days.mjs`: no-dud year check.

## Parked

- Movement and control feel (known problems, fixed later).
- Art pass (placeholder art, names and setting).
