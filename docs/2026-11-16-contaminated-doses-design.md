# Contaminated doses (ROADMAP 3.2)

**Status:** provisional (2026-11-16), to be judged by Mathew's phone playtest.

## The problem

Doors (3.1) are a choice between floors, but a reel pick is still pure upside. Roguelike players also expect a deal: power now for a cost that stays. Two games already solved this:
- **Isaac's devil deals:** an item paid for with heart containers.
- **Hades' Chaos boons:** a curse for a few rooms, then a blessing.

## The rule

Once or twice a run, one card in a reel is **CONTAMINATED**. That card arrives straight at **level 3**, and taking it costs one of two things:

| Cost | What it does |
| --- | --- |
| **-1 max heart** | for the rest of the run (never below 1) |
| **no dash next depth** | dashing is off for the whole next depth |

- **Which reels:** each day seeds `rngFor(key, "doses")` to get 1 or 2 doses (even odds). They land on reels 2–5, so reel 1 stays a clean first pick.
- **Which cost:** each dose's cost is seeded. A dose on reel 5 always costs a heart, because "no dash" there would mean no dash against the boss.
- **Which card:**
  - The card is picked from that reel's offers, seeded by the day, the picks so far and the reroll number.
  - Only a card whose normal pick would leave it below level 3 can be contaminated, so the dose is always a real jump.
  - Mythic reels never carry one.
  - A reroll redraws the card that is contaminated.
- **Only that card is affected:** skipping the reel or taking another card costs nothing, and the other cards are plain.
- **What the card shows:**
  - a red hazard band on its pedestal;
  - in its file, the cost in place of the TAP TWICE line, e.g. "CONTAMINATED: -1 MAX HEART";
  - the level line reads `Lv3 (MAX)`.

  These are real numbers, not hints (CLAUDE.md "no hints on cards").
- **In the fight:**
  - a lost heart shows as a missing heart;
  - a depth with no dash says NO DASH on the depth card, and the dash does nothing on that depth.
- **Saved:** the result records `doses: [{ id, cost, reel }]`.

## Sim and log

- `game.reelDose` is `{ id, cost } | null`. It is worked out whenever a reel's offers are drawn or rerolled.
- `takeReel(id)` with the contaminated id sets the card to level 3 and applies the cost. No new action is needed, so replays work as they are.
- `world.taintHp` lowers max hearts (`refreshStats`).
- `world.dashLockTier` turns the dash off for that depth (`movePlayer`).
- The sim changes, so `SIM_VERSION` is restamped.

## Bots and balance

- The bots don't know a card is contaminated, so they take one whenever their normal pick lands on it. Their dose rate then follows their reel taste.
- The balance bounds are not loosened.

## Tests

`tests/doses.test.js` checks:
- 1–2 doses a day, on reels 2–5 only, with seeded costs and a heart on reel 5;
- the contaminated card is a real jump, and never sits in a mythic reel;
- taking it gives level 3 and the cost;
- skipping it or taking another card costs nothing;
- max hearts never go below 1;
- no dash means no dash for exactly one depth;
- a reroll moves the dose;
- a replay matches;
- the cards and the depth card show the cost.

## Playtest target

Does a contaminated card make you stop and think? Do you remember the cost you paid when the boss comes?
