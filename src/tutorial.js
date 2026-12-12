// The intro dive (design 2026-11-01 §9.1, O2): a scripted first run that teaches one thing at a time over Vey's radio, on its own key, never the daily.
// Like World 1-1, each thing arrives only after the move that answers it, and in view: one slow enemy, then a pack to dash through,
// then a quiet field, a pod and its pick. After the pick three slow enemies are left to try the new item on, then the field clears
// and the diver drops to deck 6 (the cold lab), the door is quiet, then it breaches and a horde nobody survives comes in three
// stages: a small pack from the door (fair fight), waves from the door and both side vents (swarm), then a closing ring.
// The script drives a real game: no random spawns, events or scheduled pods, the floor clock held at 0, hearts kept at 2 or more
// until the horde and at 3 or more through its first two stages, so nobody dies while learning and the end is not an ambush.
//   startTutorial(game) -> tut   tutorialTick(tut, game, dt) -> tut (call before game.step)   noteFor(tut) -> { id, text, anchor }
import { ARENA, spawnEnemy } from "./world.js";
import { landPod } from "./pods.js";
import { podOffers } from "./offers.js";

export const TUTORIAL_KEY = "2000-06-01"; // before every daily dive and outside the practice range (2001-2019)
export const BEATS = ["swim", "enemy", "dash", "hearts", "pod", "pick", "tryit", "descent", "door", "horde", "swarm", "ring", "end"];
export const DESCENT_S = 1.2, DOOR_S = 3, TRYIT_N = 3, TRYIT_MIN_S = 5, TRYIT_MAX_S = 12, HORDE_STAGE1_S = 8, HORDE_STAGE2_S = 23, HORDE_MAX_S = 35, SWARM_WAVE_S = 3;
export const HEARTS_FLOOR_HORDE = 3; // through horde and swarm you can't lose more than about half the suit until the ring
export const DOOR_AT = { x: ARENA.w / 2, y: 300 };
export const VENT_DX = 90; // the side vents sit this far either side of the door: inside the phone view
const VENTS = [{ side: "left", x: DOOR_AT.x - VENT_DX, y: DOOR_AT.y + 60 }, { side: "right", x: DOOR_AT.x + VENT_DX, y: DOOR_AT.y + 60 }];
const SWIM_PX = 40, HEARTS_S = 4, MIN_HEARTS = 2, RING_N = 16, RING_R = 120, TRYIT_HP_MULT = 7;

export const VEY_LINES = {
  swim: "drag on the left side of the screen to swim. try it now.", // input.js: the left 60% is the stick
  enemy: "something's coming. your gun shoots the closest enemy on its own, so just keep moving.",
  dash: "tap the right side of the screen to dash. you can't be hurt while dashing, so use it to get out of trouble.", // a tap on the right 40% dashes
  hearts: "your hearts are in the top left. getting hit costs hearts. lose all five and the dive is over.",
  pod: "that's a supply pod. swim into it to open it.",
  pick: "", // silent: DOSE's own marquee teaches the machine, and the strip is just its label row
  tryit: "your item is working now. try it out on these.",
  descent: "",
  door: "that hatch leads down to the lower decks. i'm somewhere below it.",
  horde: "they're coming up through the hatch. keep moving and fight back.",
  swarm: "more are coming from the vents. hold on as long as you can.",
  ring: "",
  end: "",
};

// A first visit: nothing on the profile says the subject has been through the tank or the old intake, and no dive is on record or under way today.
export const needsOrientation = (store, today) => { const p = store.getProfile(); return !p.onboarded && !p.coached && store.history().length === 0 && !store.getAttempt(today); };

// The query the page reloads with when the tank ends. A first visit keeps the link it came by (?r=, ?lab=): the reload boots the daily,
// where the link is counted and the invite joined. A tank opened by ?tutorial, or an agent's ?fresh run, goes back to the plain page.
export function afterTank(search, { sim = false, firstVisit = false } = {}) {
  const q = new URLSearchParams(search);
  return firstVisit && !q.has("tutorial") && !q.has("fresh") ? search : sim ? "?sim" : "";
}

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
  e.x = clampX(p.x + (dx > 0 && p.x + dx > ARENA.w - 20 ? -dx : dx)); e.y = clampY(p.y + dy); e.speedMult = speedMult;
  return e;
}
// Three from the edge of view, slow and sturdy enough to read the note and dash before the gun clears them.
const pack = (world) => [-25, 0, 25].forEach((dy) => place(world, 85, dy, 0.35, 3));
function dropPod(game) {
  const w = game.world, p = w.player, at = { x: clampX(p.x), y: clampY(p.y + 60) };
  landPod(w, { tier: 1, index: 0, at: 0, candidates: Array(6).fill(at) }, podOffers(game.day, w.picks, 1, 0, w.owned));
}

// Wave k of the swarm: 3 + k from the door and 1 + k from each side vent, faster and sturdier each time.
function swarmWave(w, tut) {
  const k = tut.waves, sources = [[DOOR_AT.x, DOOR_AT.y, 3 + k], ...VENTS.map((v) => [v.x, v.y, 1 + k])];
  let n = 0;
  for (const [x, y, count] of sources) {
    for (let i = 0; i < count; i++) {
      const e = spawnEnemy(w, "swarmer", 2 + k, 1, 0, 0.5), off = count > 1 ? (i / (count - 1) - 0.5) * 80 : 0;
      e.x = clampX(x + (x === DOOR_AT.x ? off : 0)); e.y = clampY(y + (x === DOOR_AT.x ? 0 : off)); e.speedMult = Math.min(1.3, 0.6 + 0.1 * k);
    }
    n += count;
  }
  return { ...tut, waves: k + 1, hordeSpawned: tut.hordeSpawned + n };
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

// The hearts the suit can't drop below in a beat: 2 until the horde (through tryit), 3 through horde and swarm, none in the ring.
const heartsFloor = (beat) => (beat === "horde" || beat === "swarm" ? HEARTS_FLOOR_HORDE : BEATS.indexOf(beat) <= BEATS.indexOf("tryit") ? MIN_HEARTS : 0);

// Call right after game.step: a hit can't show the suit under its floor for even one rendered frame (HUD hearts, cracked-heart fx).
export function tutorialAfterStep(tut, game) {
  const w = game.world, p = w.player, floor = heartsFloor(tut.beat);
  if (!floor || game.state !== "fight") return;
  if (p.hp > 0 && p.hp < floor) p.hp = floor;
  const keep = w.events.hurt.filter((h) => h.left >= floor);
  w.events.hurt.length = 0; w.events.hurt.push(...keep); // in place: others hold the array
}

const enter = (tut, beat, extra = {}) => ({ ...tut, beat, t: 0, ...extra });

export function tutorialTick(tut, game, dt) {
  const w = game.world, p = w.player;
  if (tut.beat === "end") return tut;
  w.tierT = 0; // the floor never ends into a reel
  const floor = heartsFloor(tut.beat);
  if (p.hp > 0 && p.hp < floor) p.hp = floor;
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
      w.enemies = []; // the pod lands on a quiet field
      return enter(tut, "pod");
    case "pod":
      if (game.state === "pick" || w.pickLog.some((q) => q.source === "pod")) return enter(tut, "pick"); // the log catches a pick taken between ticks
      if (!w.pod && game.state === "fight") dropPod(game); // it expired: another one
      return tut;
    case "pick":
      if (game.state !== "fight") return tut;
      for (const dy of [-25, 0, 25]) place(w, 85, dy, 0.35, TRYIT_HP_MULT); // room to try the new item: sturdy enough to last a few seconds under fire
      return enter(tut, "tryit");
    case "tryit":
      if (tut.t < TRYIT_MIN_S || (w.enemies.length && tut.t < TRYIT_MAX_S)) return tut;
      w.enemies = []; w.hold = true; // the drop: nothing on the field, only the diver moves
      return enter(tut, "descent");
    case "descent":
      if (tut.t < DESCENT_S) return tut;
      w.introDoor = { ...DOOR_AT, sprite: "world/wall_d1_door" }; // the intro stops at deck 1's hatch
      p.x = ARENA.w / 2; p.y = 420;
      if (p.hp > 0 && p.hp < HEARTS_FLOOR_HORDE) p.hp = HEARTS_FLOOR_HORDE; // the door opens on at least three hearts, no silent refill later
      return enter(tut, "door");
    case "door":
      if (tut.t < DOOR_S) return tut;
      w.events.pod.push({ kind: "breach", side: "top", x: DOOR_AT.x, y: DOOR_AT.y });
      w.introDoor = null; w.hold = false;
      for (let i = 0; i < 4; i++) { // stage 1: one small, slow pack from the door
        const e = spawnEnemy(w, "swarmer", 2, 1, 0, 0.5);
        e.x = clampX(DOOR_AT.x + (i / 3 - 0.5) * 80); e.y = DOOR_AT.y; e.speedMult = 0.45;
      }
      return enter(tut, "horde", { hordeT: 0, hordeSpawned: 4 });
    case "horde": case "swarm": case "ring": {
      if (game.state !== "fight") return enter(tut, "end");
      tut.hordeT += dt; // keeps counting across the three stages
      if (tut.beat === "horde" && tut.hordeT >= HORDE_STAGE1_S) { // stage 2: the side vents open
        tut = { ...tut, beat: "swarm", t: 0 };
        for (const v of VENTS) w.events.pod.push({ kind: "breach", ...v });
      }
      if (tut.beat === "swarm") {
        while (tut.hordeT >= HORDE_STAGE1_S + tut.waves * SWARM_WAVE_S && tut.hordeT < HORDE_MAX_S) tut = swarmWave(w, tut);
        if (tut.hordeT >= HORDE_STAGE2_S) { // stage 3: the ring closes
          tut = { ...tut, beat: "ring", t: 0 };
          for (let i = 0; i < RING_N; i++) {
            const a = (i / RING_N) * Math.PI * 2, e = spawnEnemy(w, "swarmer", 2 + tut.waves, 1, 0, 0.5);
            e.x = clampX(p.x + Math.cos(a) * RING_R); e.y = clampY(p.y + Math.sin(a) * RING_R); e.speedMult = 1;
          }
          tut.hordeSpawned += RING_N;
        }
      } else if (tut.beat === "ring") {
        while (tut.hordeT >= HORDE_STAGE1_S + tut.waves * SWARM_WAVE_S && tut.hordeT < HORDE_MAX_S) tut = swarmWave(w, tut);
      }
      if (tut.hordeT >= HORDE_MAX_S && p.hp > 0) p.hp = 0;
      return tut;
    }
  }
  return tut;
}
