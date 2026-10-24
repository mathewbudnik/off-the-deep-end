// Run state machine (no DOM). States: "locked" | "lab" | "fight" | "shop" | "finalChoice" | "overtime" | "result".
//   createGame(key, storage, {rngSeed?}) -> game
//   lab --release(owned)--> fight --step--> shop --shopDone--> fight ... --> finalChoice
//   finalChoice --chooseOvertime(true)--> overtime, --chooseOvertime(false)--> result; death anywhere -> result.
// The attempt is spent in release(), before the first fight. The run keeps the key it was created with.
// result = { key, build: id[], tierReached, cleared, clearTime?, overtime?, reactions: name[] }
import { buildDay } from "./daily.js";
import { hash, mulberry } from "./rng.js";
import { REACTIONS } from "./reactions.js";
import { FINAL_TIER } from "./waves.js";
import { createWorld, startOvertime, startTier, update } from "./world.js";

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
      key, build: [...game.owned.keys()], tierReached: cleared ? FINAL_TIER : w.tier, cleared,
      reactions: REACTIONS.filter((r) => w.events.seen.has(r.id)).map((r) => r.name),
    };
    if (w.clearTime != null) result.clearTime = w.clearTime;
    if (w.overtime) result.overtime = w.overtimeT;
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
    if (game.state !== "fight" && game.state !== "overtime") return;
    const w = game.world;
    update(w, dt, input);
    if (w.state === "dead") finish(w.clearTime != null);
    else if (w.state === "tierClear") game.state = "shop";
    else if (w.state === "finalClear") game.state = "finalChoice";
  };

  game.shopDone = () => {
    if (game.state !== "shop") return;
    startTier(game.world, game.world.tier + 1);
    game.state = "fight";
  };

  game.chooseOvertime = (go) => {
    if (game.state !== "finalChoice") return;
    if (go) { startOvertime(game.world); game.state = "overtime"; } else finish(true);
  };

  return game;
}
