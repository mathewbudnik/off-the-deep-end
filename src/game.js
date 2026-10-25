// Run state machine (no DOM). States: "locked" | "lab" | "fight" | "shop" | "finalChoice" | "reward" | "endless" | "result".
//   createGame(key, storage, {rngSeed?}) -> game
//   lab --release(owned)--> fight --step--> shop --shopDone--> fight ... --> finalChoice
//   finalChoice --chooseEndless(true)--> endless, --chooseEndless(false)--> result; death anywhere -> result.
//   endless --boss dies--> finalChoice --chooseEndless(true)--> reward --takeReward(id|null)--> endless (healed REWARD_HEAL).
// The attempt is spent in release(), before the first fight. The run keeps the key it was created with.
// result = { key, build: id[], tierReached, cleared, clearTime?, endless?: { tier, bosses }, reactions: name[] }
import { buildDay } from "./daily.js";
import { hash, mulberry } from "./rng.js";
import { REACTIONS } from "./reactions.js";
import { rewardOffers } from "./daily.js";
import { createWorld, resumeEndless, startEndless, startTier, update } from "./world.js";

const REWARD_HEAL = 0.4;

export function createGame(key, storage, { rngSeed } = {}) {
  const attempt = storage.getAttempt(key);
  const game = {
    key, day: buildDay(key), owned: null, world: null, result: null,
    state: attempt ? "locked" : "lab",
  };
  if (attempt) {
    game.result = attempt.result ?? null;
    if (!attempt.result) game.abandoned = true;
    return game;
  }

  function finish(cleared) {
    const w = game.world;
    const result = {
      key, build: [...game.owned.keys()], tierReached: w.tier, cleared,
      reactions: REACTIONS.filter((r) => w.events.seen.has(r.id)).map((r) => r.name),
    };
    if (w.clearTime != null) result.clearTime = w.clearTime;
    if (w.endless) result.endless = { tier: w.tier, bosses: w.bossesBeaten };
    game.result = result;
    game.state = "result";
    storage.saveResult(key, result);
  }

  game.release = (owned) => {
    if (game.state !== "lab") return;
    const spent = storage.getAttempt(key); // another tab may have spent today's attempt since this page loaded
    if (spent) { game.state = "locked"; game.result = spent.result ?? null; game.abandoned = !spent.result; return; }
    storage.startAttempt(key);
    game.owned = owned;
    game.world = createWorld(game.day, owned, mulberry(rngSeed ?? hash(key + "|run")));
    game.state = "fight";
  };

  game.step = (dt, input) => {
    if (game.state !== "fight" && game.state !== "endless") return;
    const w = game.world;
    update(w, dt, input);
    if (w.state === "dead") finish(w.clearTime != null);
    else if (w.state === "tierClear") game.state = "shop";
    else if (w.state === "finalClear" || w.state === "bossClear") game.state = "finalChoice";
  };

  game.shopDone = () => {
    if (game.state !== "shop") return;
    startTier(game.world, game.world.tier + 1);
    game.state = "fight";
  };

  game.chooseEndless = (go) => {
    if (game.state !== "finalChoice") return;
    const w = game.world;
    if (!go) finish(true);
    else if (w.endless) { game.rewardOffers = rewardOffers(key, w.bossesBeaten, game.owned); game.state = "reward"; }
    else { startEndless(w); game.state = "endless"; }
  };

  game.takeReward = (id) => {
    if (game.state !== "reward") return;
    if (id != null && game.rewardOffers.includes(id) && (game.owned.get(id) || 0) < 3) game.owned.set(id, (game.owned.get(id) || 0) + 1);
    resumeEndless(game.world, REWARD_HEAL);
    game.state = "endless";
  };

  return game;
}
