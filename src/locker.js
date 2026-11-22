// Something to spend (ROADMAP 3.3, docs/2026-11-22-supply-locker-design.md): on depth LOCKER_TIER's reel the dispenser takes the
// run's own hearts and rerolls in trade, once each a run. No screen of its own: it lives on the machine's FLUSH and its refill lights.
//   canBleed(game): out of rerolls, FLUSH pulls once more for 1 heart (game.reroll spends it)   BLOOD FOR A ROLL
//   canPatch(game): a lit refill light turns into 1 heart (game.patch)                          ROLL FOR A PATCH
// Nothing in it is random, so it is the same for everyone on the day.
import { ruleOf } from "./rules.js";

export const LOCKER_TIER = 3; // the depth whose reel takes the trades
const onReel = (game) => game.state === "reel" && game.world?.tier === LOCKER_TIER;

export const canBleed = (game) => onReel(game) && game.rerolls <= 0 && (ruleOf(game.day)?.rerolls ?? 1) > 0 && game.world.player.hp >= 2 && !game.trades.includes("blood");
export const canPatch = (game) => onReel(game) && game.rerolls >= 1 && game.world.player.hp < game.world.player.maxHp && !game.trades.includes("patch");
