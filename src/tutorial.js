// The intro dive (design 2026-11-01 §9.1, O2): a scripted first run that teaches one thing at a time over Vey's radio, on its own key, never the daily.
// Like World 1-1, each thing arrives only after the move that answers it, and in view: one slow enemy, then a pack to dash through,
// then a pod and its pick. After the pick the field clears and the diver drops to deck 6 (the cold lab), the door is quiet, then it
// breaches and a horde pours out that nobody survives. The script drives a real game: no random spawns, events or scheduled pods,
// the floor clock held at 0, and hearts kept at 2 or more until the horde so nobody dies while learning.
//   startTutorial(game) -> tut   tutorialTick(tut, game, dt) -> tut (call before game.step)   noteFor(tut) -> { id, text, anchor }
import { ARENA, spawnEnemy } from "./world.js";
import { landPod } from "./pods.js";
import { podOffers } from "./offers.js";

export const TUTORIAL_KEY = "2000-06-01"; // before every daily dive and outside the practice range (2001-2019)
export const BEATS = ["swim", "enemy", "dash", "hearts", "pod", "pick", "descent", "door", "horde", "end"];
export const DESCENT_S = 2.5, DOOR_S = 3, HORDE_WAVE_S = 2.5, HORDE_RING_S = 24, HORDE_MAX_S = 30;
export const DOOR_AT = { x: ARENA.w / 2, y: 300 };
const SWIM_PX = 40, HEARTS_S = 4, MIN_HEARTS = 2, RING_N = 16, RING_R = 120;

export const VEY_LINES = {
  swim: "left side to swim. take it slow. nothing down here is in a hurry.", // input.js: the left 60% is the stick
  enemy: "your gun aims itself. don't stop moving.",
  dash: "tap the right side to dash. nothing can touch you mid-dash.", // a tap on the right 40% dashes
  hearts: "the suit takes five hits. those are the hearts, top left.",
  pod: "supply pod. swim into it.",
  pick: "the dispensary stocked these for you. hold one to read it.",
  descent: "",
  door: "deck 6. the cold lab. i'm behind this door.",
  horde: "",
  end: "hold still.",
};

// The hint taught by a beat (written to the profile so the real game never repeats it), or null.
export const taughtHint = (beat) => (beat === "pod" ? "pod" : null);

export function noteFor(tut) {
  const anchor = tut.beat === "swim" || tut.beat === "dash" ? { kind: "player" }
    : tut.beat === "enemy" ? { kind: "enemy", id: tut.enemyId }
    : tut.beat === "hearts" ? { kind: "hearts" }
    : tut.beat === "pod" ? { kind: "pod" }
    : { kind: "screen" };
  return { id: tut.beat, text: VEY_LINES[tut.beat], anchor, dashZone: tut.beat === "dash", below: tut.beat === "pod" }; // the pod lands below the diver: its note goes under it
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
  w.intro = true; // the HUD hides the floor clock and the layer tiles
  w.enemies = []; // floor 1's opening pack
  w.plan = { ...w.plan, spawnRate: () => 0, lungerRate: () => 0, specialRate: () => 0, spawns: [] };
  w.challenges = []; w.podSpecs = [];
  return { beat: "swim", t: 0, x0: w.player.x, y0: w.player.y, enemyId: null, dash0: 0, reachedDeck: 1, hordeT: 0, hordeSpawned: 0, waves: 0, ringed: false };
}

const enter = (tut, beat, extra = {}) => ({ ...tut, beat, t: 0, ...extra });

export function tutorialTick(tut, game, dt) {
  const w = game.world, p = w.player;
  if (tut.beat === "end") return tut;
  w.tierT = 0; // the floor never ends into a reel
  if (BEATS.indexOf(tut.beat) <= BEATS.indexOf("pick") && p.hp < MIN_HEARTS) p.hp = MIN_HEARTS; // the horde is the only thing that can kill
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
      w.enemies = []; w.hold = true; // the drop: nothing on the field, only the diver moves
      return enter(tut, "descent");
    case "descent":
      if (tut.t < DESCENT_S) return tut;
      w.artTier = 6; w.introDoor = { ...DOOR_AT };
      p.x = ARENA.w / 2; p.y = 420;
      return enter(tut, "door", { reachedDeck: 6 });
    case "door":
      if (tut.t < DOOR_S) return tut;
      w.events.pod.push({ kind: "breach", side: "top", x: DOOR_AT.x, y: DOOR_AT.y });
      w.introDoor = null; w.hold = false;
      return enter(tut, "horde", { hordeT: 0 });
    case "horde": {
      if (game.state !== "fight") return enter(tut, "end");
      tut.hordeT = tut.t;
      while (tut.hordeT >= tut.waves * HORDE_WAVE_S && tut.waves * HORDE_WAVE_S < HORDE_RING_S) { // wave k: 3 + 2k from the door, faster and sturdier each time
        const k = tut.waves++, n = 3 + 2 * k;
        for (let i = 0; i < n; i++) {
          const e = spawnEnemy(w, "swarmer", 2 + k, 1, 0, 0.5);
          e.x = clampX(DOOR_AT.x + (n > 1 ? (i / (n - 1) - 0.5) * 120 : 0)); e.y = DOOR_AT.y; e.speedMult = Math.min(1.6, 0.6 + 0.12 * k);
        }
        tut.hordeSpawned += n;
      }
      if (!tut.ringed && tut.hordeT >= HORDE_RING_S) { // the ring closes
        tut.ringed = true;
        for (let i = 0; i < RING_N; i++) {
          const a = (i / RING_N) * Math.PI * 2, e = spawnEnemy(w, "swarmer", 2 + tut.waves, 1, 0, 0.5);
          e.x = clampX(p.x + Math.cos(a) * RING_R); e.y = clampY(p.y + Math.sin(a) * RING_R); e.speedMult = 1;
        }
        tut.hordeSpawned += RING_N;
      }
      if (tut.hordeT >= HORDE_MAX_S && p.hp > 0) p.hp = 0;
      return tut;
    }
  }
  return tut;
}
