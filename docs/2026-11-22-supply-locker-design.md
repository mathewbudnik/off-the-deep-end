# Something to spend: trades on the depth-3 machine (ROADMAP 3.3)

**Status:** built 2026-11-22, provisional, waiting on a phone playtest. Every number here is a first guess for Mathew to play and overrule.
**Roadmap:** Phase 3.3, "Something to spend". It's the last decision slice of Phase 3; doors (3.1) and contaminated doses (3.2) are built.

## What it is

There's no new screen. On **depth 3's reel**, the dispenser takes the run's own hearts and rerolls in trade, on the controls it already has:

| Trade | Where | You give | You get | Offered when |
| --- | --- | --- | --- | --- |
| **BLOOD FOR A ROLL** | FLUSH, captioned `-1 HEART` | 1 heart (current, not max) | one more reroll | you're out of rerolls, you have at least 2 hearts, and today's rule allows rerolls |
| **ROLL FOR A PATCH** | a lit refill light, captioned `1 LIGHT = +1 HEART` | 1 reroll | +1 heart, up to max | you have a reroll left and are missing a heart |

- **Each trade is once a run.** Not taking one costs nothing: you just take a card as usual.
- **No new currency.** You spend the run's own hearts and rerolls (roadmap: no spendable currency until playtests ask for one).
- **The machine talks:** it says a line when you trade ("One heart. Pleasure doing business." / "Patched up. Refund forfeited.").
- **Same for everyone.** Nothing in it is random, so the daily stays fair. The trades taken go in `result.trades`.

**Why not a screen (Mathew 2026-11-22):** the first build was a separate "supply locker" screen after the reel. It didn't match the game's look, and it added another stop between floors ("we need fluidity"). The trades moved onto the machine.

**SCRAP is out of this slice.** "Scrap an item for a level on another" means picking two of your own items, and the machine's three cradles can't show that. It stays an idea for later, if playtests ask for build trimming.

**Borrowed from (provisional):**
- **The Binding of Isaac's blood donation machine:** health spent at the machine itself.
- **Hades' Charon:** one place mid-run where the run's resources buy something.

## Code

- **Rules:** `src/locker.js` has `canBleed(game)` and `canPatch(game)`, plus `LOCKER_TIER = 3`.
- **Game (`game.js`):**
  - `game.reroll()` spends a heart instead of a reroll when `canBleed`.
  - `game.patch()` is the one new logged action (`runlog.js` `ACTIONS`, `ranked.js` `WRAPPED`), so replays and the board's verifier reproduce it.
  - `game.trades` is the list of trades taken, and goes in `result.trades`.
- **UI (`ui/dispensary.js`):**
  - `opts.bleed()` keeps FLUSH lit when out of refills.
  - `opts.canPatch()` and `opts.patch()` make the lit refill lights tappable; they pulse pink.
  - Both captions sit on a small plate above FLUSH.
  - It's wired in `main.js` on the reel only.
- **Bots:**
  - The synergy bot patches when it's 2 or more hearts down.
  - It bleeds for a reroll only at full hearts with at least 4 of them, and only when its reroll rule wants a reroll.
  - Other bots never trade.
- **Sim version:** restamped. The change goes live at the next ET rollover.

## Also in this change

The diver's stat plate at the top of the machine ("DART 10 · 3.0 SHOTS/S · 5 HEARTS · DASH 1.6s") is bigger, with a brass frame and gold numbers (Mathew: "they feel really subtle").

## To playtest

- Do you notice the two captions on depth 3's reel? If not, the trades need a louder cue (a machine line when the reel opens).
- Does anyone bleed? A heart may be too dear on a 5-heart diver, or too cheap with healing items.
- Is "once each a run" right, or should the trades be on every reel from depth 3?
