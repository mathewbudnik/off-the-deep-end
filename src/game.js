// Run state machine (no DOM). States: "locked" | "briefing" | "lab" | "fight" | "reel" | "door" | "pick" | "finalChoice" | "reward" | "endless" | "dying" | "result".
// A death holds "dying" for DEATH_SECONDS (world.deathT counts up; the world itself is frozen) before the result.
//   createGame(key, storage, {rngSeed?, firstMeet?}) -> game (firstMeet overrides the history-derived value; a replay passes the logged one)
//   briefing --dive()--> lab --release(id)--> fight --step--> reel --takeReel(id|null)--> fight ... --> finalChoice
//   Depth 3's reel also takes trades (locker.js, ROADMAP 3.3): out of rerolls, reroll() costs a heart once; patch() turns a reroll into a heart once.
//   Reels 1-4 lead to section doors (doors.js, ROADMAP 3.1): reel --takeReel--> door --takeDoor(0|1)--> fight. game.doors = [kindA, kindB].
//   fight --step (landed pod entered, or an event's pick won)--> banked: world.banked, and the fight goes on (viral loop V6). At the floor's end
//   (tierClear, or the boss down) each banked pick opens: pick --takePick--> the next one, then reel (or finalChoice).
//   endless --step (landed pod entered)--> pick --takePick(id|null)--> back to endless (game.resumeState). The world is frozen meanwhile; world.pendingPick = { source, offers }.
//   finalChoice --chooseEndless(true)--> endless, --chooseEndless(false)--> result; death anywhere -> result.
//   endless --boss dies--> finalChoice --chooseEndless(true)--> reward --takeReward(id|null)--> endless (healed REWARD_HEAL hearts).
// A world cue (floor card, event card, clear breather: world.state "cue") keeps game.state at "fight"/"endless", so step keeps running it; only a finished clear cue (tierClear) moves the game to "reel".
// The attempt is spent in release(), before the first fight. The run keeps the key it was created with.
// result = { key, build: id[], tierReached, cleared, clearTime?, endless?: { tier, bosses }, reactions: name[], reactionIds: id[], layersBroken: 0..3, cracked: (depth|null)[3], firstPick: id|null, path: pickLog[], dive, eventsWon, stats: { kills, time, weapon, levels, dashes, heartsLost } }
import { buildDay, buildDraft, diveNumber } from "./daily.js";
import { ALL_BOSS_LAYERS, bossForDay } from "./bosses.js";
import { weaponForDay } from "./shots.js";
import { FINAL_TIER } from "./waves.js";
import { reelOffers, rewardOffers, reelGain } from "./offers.js";
import { DOORS, DOORS_ON, doorsFor, raisedTier } from "./doors.js";
import { DOSE_LEVEL, doseFor } from "./doses.js";
import { canBleed, canPatch } from "./locker.js";
import { breakdown } from "./score.js";
import { hash, mulberry } from "./rng.js";
import { REACTIONS } from "./reactions.js";
import { ruleOf } from "./rules.js";
import { createWorld, nextBanked, refreshStats, resumeEndless, startEndless, startTier, takePick, update } from "./world.js";

const REWARD_HEAL = 2; // hearts
export const REROLLS = 2; // rerolls per run, one pool for the opening draft, the reels and endless rewards (League Arena style: a reel reroll stays in the reel's rarity)
export const PICK_GRACE = 1.5; // seconds of i-frames after a mid-fight pick, so the diver is not hit before reorienting
export const DEATH_SECONDS = 2; // the death plays out (flash, sink, then the TERMINATED stamp at hero.js DEATH_STAMP_AT) before the autopsy

export function createGame(key, storage, { rngSeed, firstMeet: meet, rule } = {}) { // rule: a tool forcing the daily rule (buildDay)
  const attempt = storage.getAttempt(key);
  // firstMeet: no earlier dive on this boss's days reached its floor, so its entrance band holds longer (world.js FIRST_MEET_HOLD).
  const firstMeet = meet ?? !(storage.history?.() ?? []).some((r) => r.key !== key && bossForDay(r.key) === bossForDay(key) && r.tierReached >= FINAL_TIER);
  const game = {
    key, day: { ...buildDay(key, rule === undefined ? undefined : { rule }), weapon: weaponForDay(key), props: true, firstMeet }, owned: null, world: null, result: null, // day.weapon: the Gun of the Day, the same for everyone
    state: attempt ? "locked" : "briefing", reelOffers: [], reelDose: null, rerolls: null, reelRoll: 0, doors: null, route: [], trades: [],
  };
  game.rerolls = ruleOf(game.day)?.rerolls ?? REROLLS; // NO REROLLS (rules.js) takes the pool away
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
      reactionIds: REACTIONS.filter((r) => w.events.seen.has(r.id)).map((r) => r.id),
      layersBroken: Math.min(3, w.layersBroken), firstPick: w.picks[0] ?? null,
      cracked: ALL_BOSS_LAYERS[bossForDay(key)].map((l) => w.crackedAt?.[l] ?? null), // per layer in boss order: the depth it first read VULNERABLE, or null
      path: w.pickLog.map((e) => ({ source: e.source, offers: [...e.offers], pick: e.pick })), dive: diveNumber(key),
    };
    result.stats = { kills: w.kills, time: w.runTime, weapon: game.day.weapon ?? "dart", levels: Object.fromEntries(game.owned), dashes: w.dashCount, heartsLost: w.heartsLost }; // for the autopsy tiles and build strip; dashes and heartsLost feed career feats
    result.score = breakdown(w); // the board ranks by result.score.total (score.js)
    result.doses = w.doses.map((d) => ({ ...d })); // contaminated doses taken (ROADMAP 3.2)
    result.trades = [...game.trades]; // the depth-3 reel trades taken (locker.js, ROADMAP 3.3): "blood", "patch"
    result.doors = [...game.route]; // the section doors taken, in order (ROADMAP 3.1)
    result.rule = game.day.rule ?? null; // the daily rule the run was played under (rules.js): the autopsy's ledger names it
    result.eventsWon = w.eventsWon; // floor events won: a line on the career receipt (career.js)
    if (w.clearTime != null) result.clearTime = w.clearTime;
    if (w.endless) {
      result.endless = { tier: w.tier, bosses: w.bossesBeaten };
      result.stats.endlessTime = w.endlessT;
    }
    game.result = result;
    game.state = "result";
    storage.saveResult(key, result);
  }

  game.dive = () => {
    if (game.state === "briefing") game.state = "lab";
  };

  game.release = (id) => {
    if (game.state !== "lab") return;
    const spent = storage.getAttempt(key); // another tab may have spent today's attempt since this page loaded
    if (spent) { game.state = "locked"; game.result = spent.result ?? null; game.abandoned = !spent.result; return; }
    storage.startAttempt(key);
    game.world = createWorld(game.day, new Map(), mulberry(rngSeed ?? hash(key + "|run")));
    game.owned = game.world.owned;
    takePick(game.world, "draft", game.day.draft, id);
    game.world.player.hp = game.world.player.maxHp; // the draft may raise max hp; start at full
    game.state = "fight";
  };

  game.step = (dt, input) => {
    const w = game.world;
    if (game.state === "dying") { w.deathT += dt; if (w.deathT >= DEATH_SECONDS) finish(w.clearTime != null); return; }
    if (game.state !== "fight" && game.state !== "endless") return;
    update(w, dt, input);
    if (w.state === "dead") { w.deathT = 0; game.state = "dying"; }
    else if (w.state === "pick") { game.resumeState = game.state; game.state = "pick"; }
    else if (w.state === "tierClear" || w.state === "finalClear" || w.state === "bossClear") floorEnd(w);
  };
  // A floor's end: the picks banked during it open one after another (viral loop V6), then the reel (or, after the boss, the final choice).
  // Death loses them, like a run's unspent shop.
  const floorEnd = (w) => {
    const next = nextBanked(w);
    if (next) { game.ending = w.state; w.pendingPick = next; w.state = "pick"; game.resumeState = "floorEnd"; game.state = "pick"; return; }
    if (w.state === "tierClear") { game.reelRoll = 0; game.reelOffers = reelOffers(game.day, w.picks, w.tier, game.owned); setDose(0); game.state = "reel"; }
    else game.state = "finalChoice";
  };

  game.takePick = (id) => {
    if (game.state !== "pick") return;
    const w = game.world, { source, offers } = w.pendingPick;
    takePick(w, source, offers, id ?? null); // a rejected id logs a skip and still resumes
    w.pendingPick = null;
    if (game.resumeState === "floorEnd") { w.state = game.ending; return floorEnd(w); } // the next banked pick, or the reel
    w.state = "fight";
    w.iframes = Math.max(w.iframes, PICK_GRACE);
    game.state = game.resumeState;
  };

  // Spends a reroll on the open opening draft, reel or endless reward: new seeded cards, never the ones just shown (a reel stays in its tier).
  // Returns false (and spends nothing) anywhere else, with none left, or when there is nothing else to offer.
  // reelRoll counts the rerolls on the open offer; it starts at 0 for the draft and is reset when a reel or a reward opens.
  game.reroll = () => {
    const bleed = game.rerolls <= 0 && canBleed(game); // BLOOD FOR A ROLL (locker.js): one more, for a heart
    if (game.rerolls <= 0 && !bleed) return false;
    const w = game.world, roll = game.reelRoll + 1;
    if (game.state === "lab") {
      const next = buildDraft(key, roll, game.day.draft);
      if (next.every((id, i) => id === game.day.draft[i])) return false;
      game.day.draft = next;
    } else if (game.state === "reel") {
      const next = reelOffers(game.day, w.picks, w.tier, game.owned, roll, game.reelOffers);
      if (!next.length) return false;
      game.reelOffers = next;
      setDose(roll);
    } else if (game.state === "reward") {
      const next = rewardOffers(game.day, w.picks, "e" + w.bossesBeaten, game.owned, roll, game.rewardOffers);
      if (!next.length) return false;
      game.rewardOffers = next;
    } else return false;
    if (bleed) { w.player.hp -= 1; game.trades.push("blood"); } else game.rerolls--;
    game.reelRoll = roll;
    return true;
  };

  // ROLL FOR A PATCH (locker.js): on depth 3's reel, one unspent reroll becomes a heart, once a run. Returns whether it happened.
  game.patch = () => {
    if (!canPatch(game)) return false;
    const p = game.world.player;
    game.rerolls--; p.hp = Math.min(p.maxHp, p.hp + 1); game.trades.push("patch");
    return true;
  };

  // The open reel's contaminated card (doses.js, ROADMAP 3.2), or null; redrawn with every reroll.
  const setDose = (roll) => { const w = game.world; game.reelDose = doseFor(game.day, w.tier, game.reelOffers, game.owned, w.picks, roll, (id) => reelGain(game.day, w.tier, id)); };

  game.takeReel = (id) => {
    if (game.state !== "reel") return;
    const w = game.world, dose = game.reelDose && id === game.reelDose.id ? game.reelDose : null;
    const gain = id == null ? 1 : dose ? DOSE_LEVEL - (game.owned.get(id) || 0) : reelGain(game.day, w.tier, id); // rarity is power; a dose arrives at L3
    if (takePick(w, "reel", game.reelOffers, id, gain) && dose) { // its cost: a max heart for good, or the next depth's dash
      if (dose.cost === "heart") w.taintHp++; else w.dashLockTier = w.tier + 1;
      w.doses.push({ id, cost: dose.cost, reel: w.tier });
      refreshStats(w);
    }
    game.reelOffers = []; game.reelDose = null;
    const doors = DOORS_ON && doorsFor(game.day, game.world.tier + 1); // parked: doors.js DOORS_ON
    if (doors) { game.doors = doors; game.state = "door"; return; }
    startTier(game.world, game.world.tier + 1);
    game.state = "fight";
  };

  // Takes door i (0 or 1; anything else is door 0) into the next floor. VENTS raises the next reel's rarity for this game only.
  game.takeDoor = (i) => {
    if (game.state !== "door") return;
    const kind = game.doors[i === 1 ? 1 : 0], next = game.world.tier + 1;
    if (DOORS[kind].reelUp) game.day.reelTiers = game.day.reelTiers.map((t, j) => (j === next - 1 ? raisedTier(t, DOORS[kind].reelUp) : t));
    game.route.push(kind);
    game.doors = null;
    startTier(game.world, next, kind);
    game.state = "fight";
  };

  game.chooseEndless = (go) => {
    if (game.state !== "finalChoice") return;
    const w = game.world;
    if (!go) finish(true);
    else if (w.endless) { game.reelRoll = 0; game.rewardOffers = rewardOffers(game.day, w.picks, "e" + w.bossesBeaten, game.owned); game.state = "reward"; }
    else { startEndless(w); game.state = "endless"; }
  };

  game.takeReward = (id) => {
    if (game.state !== "reward") return;
    takePick(game.world, "reward", game.rewardOffers, id);
    resumeEndless(game.world, REWARD_HEAL);
    game.world.iframes = Math.max(game.world.iframes, PICK_GRACE);
    game.state = "endless";
  };

  return game;
}
