// The orientation tank (design 2026-11-01 §9.1): a scripted first run that teaches one thing at a time, on its own key, never the daily.
// Like World 1-1, each thing arrives only after the move that answers it, and in view: one slow enemy, then a pack to dash through,
// then a pod, its pick, and the floor's reel. The script drives a real game: no random spawns, events or scheduled pods, the floor
// clock held until the reel beat, and hearts kept at 2 or more so nobody dies while learning.
//   startTutorial(game) -> tut   tutorialTick(tut, game, dt) -> tut (call before game.step)   noteFor(tut) -> { id, text, anchor }
import { ARENA, spawnEnemy } from "./world.js";
import { landPod } from "./pods.js";
import { podOffers } from "./offers.js";
import { TIER_SECONDS } from "./waves.js";

export const TUTORIAL_KEY = "2000-06-01"; // before every daily dive and outside the practice range (2001-2019)
export const BEATS = ["swim", "enemy", "dash", "hearts", "pod", "pick", "reel", "done"];
const SWIM_PX = 40, HEARTS_S = 4, MIN_HEARTS = 2;

const NOTES = {
  swim: "this is you. drag on the left side to swim.", // input.js: the left 60% is the stick
  enemy: "this wants to touch you. your gun fires at it on its own.",
  dash: "tap the right side to dash through them. you can't be hurt mid-dash.", // a tap on the right 40% dashes
  hearts: "these are your hearts. lose them all and the run ends.",
  pod: "swim into supply pods for a free mutation.",
  pick: "hold a card to read it. tap one to take it.",
  reel: "after every floor you pick one. a reel is one rarity. you get 2 rerolls a run.",
  done: "that's everything. today's specimen is waiting.",
};

export function noteFor(tut) {
  const anchor = tut.beat === "swim" || tut.beat === "dash" ? { kind: "player" }
    : tut.beat === "enemy" ? { kind: "enemy", id: tut.enemyId }
    : tut.beat === "hearts" ? { kind: "hearts" }
    : tut.beat === "pod" ? { kind: "pod" }
    : { kind: "screen" };
  return { id: tut.beat, text: NOTES[tut.beat], anchor, dashZone: tut.beat === "dash", below: tut.beat === "pod" }; // the pod lands below the diver: its note goes under it
}

const clampX = (x) => Math.min(ARENA.w - 20, Math.max(20, x)), clampY = (y) => Math.min(ARENA.h - 20, Math.max(20, y));
// A swarmer placed at an exact spot (spawnEnemy puts it off-screen; the tutorial wants it seen).
function place(world, dx, dy, speedMult = 1, hpMult = 1) {
  const e = spawnEnemy(world, "swarmer", hpMult, 1, 0, 0.5), p = world.player;
  e.x = clampX(p.x + dx); e.y = clampY(p.y + dy); e.speedMult = speedMult;
  return e;
}
// Three from the edge of view, slow and sturdy enough to read the note and dash before the gun clears them.
const pack = (world) => [-25, 0, 25].forEach((dy) => place(world, 85, dy, 0.35, 3));
function dropPod(game) {
  const w = game.world, p = w.player, at = { x: clampX(p.x), y: clampY(p.y + 60) };
  landPod(w, { tier: 1, index: 0, at: 0, candidates: Array(6).fill(at) }, podOffers(game.day, w.picks, 1, 0, w.owned));
}

export function startTutorial(game) {
  game.dive();
  game.release(game.day.draft[1]); // the kinetic starter: picks are taught later, at the pod
  const w = game.world;
  w.cue = null; w.state = "fight"; // no floor card
  w.enemies = []; // floor 1's opening pack
  w.plan = { ...w.plan, spawnRate: () => 0, lungerRate: () => 0, specialRate: () => 0, spawns: [] };
  w.challenges = []; w.podSpecs = [];
  return { beat: "swim", t: 0, x0: w.player.x, y0: w.player.y, enemyId: null, dash0: 0 };
}

const enter = (tut, beat, extra = {}) => ({ ...tut, beat, t: 0, ...extra });

export function tutorialTick(tut, game, dt) {
  const w = game.world, p = w.player;
  if (tut.beat === "done") return tut;
  if (BEATS.indexOf(tut.beat) < BEATS.indexOf("reel")) w.tierT = 0; // the floor waits for the lessons
  if (p.hp < MIN_HEARTS) p.hp = MIN_HEARTS;
  tut = { ...tut, t: tut.t + dt };
  switch (tut.beat) {
    case "swim":
      if (Math.hypot(p.x - tut.x0, p.y - tut.y0) < SWIM_PX) return tut;
      return enter(tut, "enemy", { enemyId: place(w, 0, -110, 0.3, 4).id }); // the slow first enemy: about 3 s under fire, time to read
    case "enemy":
      if (w.enemies.some((e) => e.id === tut.enemyId)) return tut;
      pack(w);
      return enter(tut, "dash", { dash0: w.dashCount });
    case "dash":
      if (w.dashCount > tut.dash0) return enter(tut, "hearts");
      if (!w.enemies.length) pack(w); // the gun cleared them first: the note needs something to dash through
      return tut;
    case "hearts":
      if (tut.t < HEARTS_S) return tut;
      dropPod(game);
      return enter(tut, "pod");
    case "pod":
      if (game.state === "pick" || w.pickLog.some((q) => q.source === "pod")) return enter(tut, "pick"); // the log catches a pick taken between ticks
      if (!w.pod && game.state === "fight") dropPod(game); // it expired: another one
      return tut;
    case "pick":
      if (game.state !== "fight") return tut;
      w.tierT = TIER_SECONDS; // end the floor into its reel
      return enter(tut, "reel");
    case "reel":
      if (game.state !== "fight" || w.tier < 2) return tut;
      w.hold = true; w.cue = null; w.state = "fight"; // floor 2 waits behind the last note, with no countdown
      return enter(tut, "done");
  }
  return tut;
}
