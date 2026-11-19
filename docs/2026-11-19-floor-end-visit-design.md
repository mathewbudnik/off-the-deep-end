# One dispenser visit per floor end

**Status:** built 2026-11-19, provisional until Mathew's next phone playtest.

## The problem

Playtest 2026-11-19: too many choice screens between floors. At a floor's end each banked pod opened the dispenser on its own: the camera pushed in from the arena, you pulled, you took, and the camera pulled back out to the arena. Then the reel did the same, with the machine booting up again, and then the doors. Two banked pods meant three push-ins and three pull-backs before the doors.

## The borrowed answer

Brotato queues every level-up earned during a wave and opens them together in the one shop between waves. Here the pods banked during a floor and the reel after it become the rolls of one visit:

- The camera pushes in once, for the first roll, and pulls back once, after the last.
- Between rolls the machine stays up: no pull-back, no new push-in, no boot screen and no second greeting. The next roll starts 0.6 s after a take instead of 0.9 s plus a 0.3-0.8 s push-in.
- A plate over the pipes counts the visit: "ROLL 2 OF 4", one capsule per roll. Pod rolls are pod green; the reel that ends the visit is brass. It shows only when the visit has more than one roll.
- The doors stay their own screen, after the visit. They are a route choice and already have their art.

## What did not change

The game's state machine is the same: each pod is still its own pick (`game.takePick`), then the reel (`game.takeReel`), in the same order. The sim fingerprint is unchanged, so this ships like any UI change. Every roll still needs its pull; a later version could let a roll after the first skip the hold, but the pull is the dispenser's feel, so it waits for the playtest.

## Code

- `src/ui/rolls.js`: `visitRolls(game)` (rolls left in the visit and whether it ends in a reel) and `createVisit()` (the running "at of" count).
- `src/ui/dispensary.js`: `opts.rolls` (the plate), `opts.chained` (no push-in, boot or greeting), `opts.more` (no pull-back; the next roll opens after 600 ms).
- `src/main.js`: `sync` steps the visit and passes those to the pod and reel dispensers.
- `tests/rolls.test.js`: a four-roll visit, the reset at the doors, the boss floor (no reel), and endless mid-fight pods (not a visit).
