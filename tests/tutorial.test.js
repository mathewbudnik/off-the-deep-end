import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame } from "../src/game.js";
import { createStorage } from "../src/storage.js";
import { ARENA, VIEW } from "../src/world.js";
import { BEATS, VEY_LINES, DESCENT_S, DOOR_S, DOOR_AT, VENT_DX, HORDE_MAX_S, HORDE_STAGE1_S, HORDE_STAGE2_S, SWARM_WAVE_S, TRYIT_N, TRYIT_MIN_S, TRYIT_MAX_S, HEARTS_FLOOR_HORDE, TUTORIAL_KEY, afterTank, needsOrientation, noteFor, startTutorial, taughtHint, tutorialAfterStep, tutorialTick } from "../src/tutorial.js";

const DT = 1 / 30;
const idle = { mx: 0, my: 0, dash: false };

// A real game on the tutorial key, released and driven only by the script and the given input.
function begin() {
  const game = createGame(TUTORIAL_KEY, createStorage());
  const tut = startTutorial(game);
  return { game, tut };
}
// One frame: the script, then the game (as main.js does).
function frame(s, input = idle) {
  s.tut = tutorialTick(s.tut, s.game, DT);
  if (s.game.state === "fight") s.game.step(DT, input);
  tutorialAfterStep(s.tut, s.game);
}
const run = (s, seconds, input) => { for (let i = 0; i < seconds / DT; i++) frame(s, input); };
const until = (s, beat, input, max = 30) => {
  for (let i = 0; i < max / DT && s.tut.beat !== beat; i++) frame(s, input);
  assert.equal(s.tut.beat, beat, `reached ${beat}`);
};
const inView = (w, e) => Math.abs(e.x - w.player.x) <= VIEW.w / 2 && Math.abs(e.y - w.player.y) <= VIEW.h / 2;

test("the intro teaches one thing at a time, in order", () => {
  assert.deepEqual(BEATS, ["swim", "enemy", "dash", "hearts", "pod", "pick", "tryit", "descent", "door", "horde", "swarm", "ring", "end"]);
});

test("vey's lines are exact", () => {
  const lines = {
    swim: "drag on the left side of the screen to swim. try it now.",
    enemy: "something's coming. your gun shoots the closest enemy on its own, so just keep moving.",
    dash: "tap the right side of the screen to dash. you can't be hurt while dashing, so use it to get out of trouble.",
    hearts: "your hearts are in the top left. getting hit costs hearts. lose all five and the dive is over.",
    pod: "that's a supply pod. swim into it to open it.",
    pick: "",
    tryit: "your item is working now. try it out on these.",
    descent: "",
    door: "that hatch leads down to the lower decks. i'm somewhere below it.",
    horde: "they're coming up through the hatch. keep moving and fight back.",
    swarm: "more are coming from the vents. hold on as long as you can.",
    ring: "",
    end: "",
  };
  assert.deepEqual(VEY_LINES, lines);
  for (const b of BEATS) assert.equal(noteFor({ beat: b, enemyId: null }).text, lines[b]);
});

test("start: a released run on its own key, no starter floor card, nothing on the field, the swim note on the diver", () => {
  const s = begin(), w = s.game.world;
  assert.equal(s.game.state, "fight");
  assert.equal(w.day.key, TUTORIAL_KEY);
  assert.equal(w.state, "fight", "no floor card");
  assert.equal(w.enemies.length, 0);
  assert.equal(s.tut.beat, "swim");
  assert.deepEqual(noteFor(s.tut).anchor, { kind: "player" });
  assert.match(noteFor(s.tut).text, /left side/, "the stick is the left 60% of the screen (input.js)");
  run(s, 10); // standing still: nothing spawns, no pod, no event, the floor never ends
  assert.equal(w.enemies.length, 0);
  assert.equal(w.pod, null);
  assert.equal(w.challenge, null);
  assert.equal(w.tier, 1);
  assert.equal(s.tut.beat, "swim");
});

test("the full script: every beat shows only what it names, and the diver can't die", () => {
  const s = begin(), w = s.game.world;
  let minHp = Infinity;
  const watch = () => { minHp = Math.min(minHp, w.player.hp); };
  const step = (input) => { frame(s, input); watch(); };

  for (let i = 0; i < 30 && s.tut.beat === "swim"; i++) step({ mx: 1, my: 0, dash: false });
  assert.equal(s.tut.beat, "enemy");
  assert.equal(w.enemies.length, 1);
  const first = w.enemies[0];
  assert.ok(inView(w, first), "the first enemy is on screen");
  assert.deepEqual(noteFor(s.tut).anchor, { kind: "enemy", id: first.id });

  for (let i = 0; i < 20 / DT && s.tut.beat === "enemy"; i++) step(idle); // the gun kills it
  assert.equal(s.tut.beat, "dash");
  assert.equal(w.enemies.length, 3, "a pack of three for the dash");
  assert.ok(w.enemies.every((e) => inView(w, e)));
  run(s, 1); watch();
  assert.equal(s.tut.beat, "dash", "the beat waits for a dash");
  assert.match(noteFor(s.tut).text, /right side/, "a tap on the right 40% dashes (input.js)");
  assert.equal(noteFor(s.tut).dashZone, true);
  step({ mx: 0, my: 0, dash: true });
  step(idle);
  assert.equal(s.tut.beat, "hearts");
  assert.deepEqual(noteFor(s.tut).anchor, { kind: "hearts" });

  for (let i = 0; i < 10 / DT && s.tut.beat === "hearts"; i++) step(idle);
  assert.equal(s.tut.beat, "pod");
  assert.ok(w.pod, "a pod lands");
  assert.ok(Math.hypot(w.pod.x - w.player.x, w.pod.y - w.player.y) <= 80, "close to the diver");
  assert.deepEqual(noteFor(s.tut).anchor, { kind: "pod" });

  for (let i = 0; i < 10 / DT && s.tut.beat === "pod"; i++) { // swim into it
    const p = w.player, d = w.pod ? Math.hypot(w.pod.x - p.x, w.pod.y - p.y) || 1 : 1;
    step(w.pod ? { mx: (w.pod.x - p.x) / d, my: (w.pod.y - p.y) / d, dash: false } : idle);
  }
  assert.equal(s.tut.beat, "pick");
  assert.equal(s.game.state, "pick");
  assert.deepEqual(noteFor(s.tut).anchor, { kind: "screen" });
  s.game.takePick(s.game.world.pendingPick.offers[0]);
  frame(s);
  assert.equal(s.tut.beat, "tryit", "the pick leads to the try-it, not a reel");
  assert.notEqual(s.game.state, "reel");
  assert.ok(minHp >= 2, `hearts held through the pick (min ${minHp})`);
});

// Plays to the descent beat (after the pod pick).
function toDescent() {
  const s = begin(), w = s.game.world;
  until(s, "enemy", { mx: 1, my: 0, dash: false });
  until(s, "dash", idle);
  frame(s, { mx: 0, my: 0, dash: true });
  until(s, "pod", idle);
  for (let i = 0; i < 10 / DT && s.tut.beat === "pod"; i++) {
    const p = w.player, d = w.pod ? Math.hypot(w.pod.x - p.x, w.pod.y - p.y) || 1 : 1;
    frame(s, w.pod ? { mx: (w.pod.x - p.x) / d, my: (w.pod.y - p.y) / d, dash: false } : idle);
  }
  s.game.takePick(w.pendingPick.offers[0]);
  frame(s);
  assert.equal(s.tut.beat, "tryit");
  until(s, "descent", idle, TRYIT_MAX_S + 1);
  return s;
}
// Plays to the try-it beat (after the pod pick).
function toTryit() {
  const s = begin(), w = s.game.world;
  until(s, "enemy", { mx: 1, my: 0, dash: false });
  until(s, "dash", idle);
  frame(s, { mx: 0, my: 0, dash: true });
  until(s, "pod", idle);
  for (let i = 0; i < 10 / DT && s.tut.beat === "pod"; i++) {
    const p = w.player, d = w.pod ? Math.hypot(w.pod.x - p.x, w.pod.y - p.y) || 1 : 1;
    frame(s, w.pod ? { mx: (w.pod.x - p.x) / d, my: (w.pod.y - p.y) / d, dash: false } : idle);
  }
  s.game.takePick(w.pendingPick.offers[0]);
  frame(s);
  return s;
}
const toHorde = (s) => { until(s, "door", idle); until(s, "horde", idle); return s; };

// Plays to the pod pick with the diver parked at x (the pack and try-it enemies are placed relative to the diver).
function atWall(x, stopAt) {
  const s = begin(), w = s.game.world;
  until(s, "enemy", { mx: 1, my: 0, dash: false });
  w.player.x = x;
  until(s, "dash", idle);
  if (stopAt === "dash") return s;
  frame(s, { mx: 0, my: 0, dash: true });
  until(s, "pod", idle);
  for (let i = 0; i < 10 / DT && s.tut.beat === "pod"; i++) {
    const p = w.player, d = w.pod ? Math.hypot(w.pod.x - p.x, w.pod.y - p.y) || 1 : 1;
    frame(s, w.pod ? { mx: (w.pod.x - p.x) / d, my: (w.pod.y - p.y) / d, dash: false } : idle);
  }
  w.player.x = x;
  s.game.takePick(w.pendingPick.offers[0]);
  frame(s);
  return s;
}
test("the dash-beat and try-it enemies never spawn on the diver, even at a wall", () => {
  for (const x of [ARENA.w - 5, 5]) for (const beat of ["dash", "tryit"]) {
    const s = atWall(x, beat), w = s.game.world, p = w.player;
    assert.equal(s.tut.beat, beat);
    assert.ok(w.enemies.length > 0);
    for (const e of w.enemies) assert.ok(Math.hypot(e.x - p.x, e.y - p.y) >= 60, `${beat} at x=${x}: enemy ${Math.round(Math.hypot(e.x - p.x, e.y - p.y))} away`);
  }
});

test("a diver arriving on deck 6 with two hearts has three before the door opens", () => {
  const s = toDescent(), w = s.game.world;
  w.hold = true; w.player.hp = 2;
  run(s, DESCENT_S + 0.2);
  assert.equal(s.tut.beat, "door");
  assert.equal(w.player.hp, HEARTS_FLOOR_HORDE);
});

test("the pod lands on a quiet field", () => {
  const s = begin(), w = s.game.world;
  until(s, "enemy", { mx: 1, my: 0, dash: false });
  until(s, "dash", idle);
  assert.ok(w.enemies.length > 0);
  frame(s, { mx: 0, my: 0, dash: true });
  until(s, "pod", idle);
  assert.equal(w.enemies.length, 0);
});

test("after the pick, the diver tries the dose on a few slow enemies", () => {
  const s = toTryit(), w = s.game.world;
  assert.equal(s.tut.beat, "tryit");
  assert.equal(w.enemies.length, TRYIT_N);
  assert.ok(w.enemies.every((e) => inView(w, e) && e.speedMult <= 0.35));
  assert.equal(noteFor(s.tut).text, "your item is working now. try it out on these.");
  w.player.hp = 0.5; frame(s);
  assert.ok(w.player.hp >= 2, "hearts floor holds in try-it");
  w.enemies = []; // they're dead early: the beat still waits so the item can be seen
  run(s, TRYIT_MIN_S - 1);
  assert.equal(s.tut.beat, "tryit");
  run(s, 1.2);
  assert.equal(s.tut.beat, "descent");
  assert.equal(w.hold, true);
});

test("the try-it beat never stalls: with no input and no kills it ends by TRYIT_MAX_S", () => {
  const s = toTryit(), w = s.game.world;
  w.player.dmg = 0; // nothing dies
  let n = 0;
  for (; n < (TRYIT_MAX_S + 0.1) / DT && s.tut.beat === "tryit"; n++) {
    for (const e of w.enemies) e.hp = 1e9; // can't be finished
    frame(s);
  }
  assert.equal(s.tut.beat, "descent");
  assert.ok(n * DT >= TRYIT_MAX_S - 0.2, `lasted ${n * DT}`);
  assert.equal(w.enemies.length, 0);
});

test("with the real gun and no input, the try-it beat lasts between TRYIT_MIN_S and TRYIT_MAX_S", () => {
  const s = toTryit();
  let n = 0;
  while (s.tut.beat === "tryit" && n < 30 / DT) { frame(s); n++; }
  assert.equal(s.tut.beat, "descent");
  assert.ok(n * DT >= TRYIT_MIN_S && n * DT <= TRYIT_MAX_S + 0.1, `lasted ${n * DT}`);
});

test("stage 1 is a fair fight", () => {
  const s = begin2(), w = s.game.world;
  assert.equal(s.tut.beat, "horde");
  assert.equal(w.enemies.length, 4);
  assert.ok(w.enemies.every((e) => e.speedMult <= 0.5 && Math.hypot(e.x - DOOR_AT.x, e.y - DOOR_AT.y) <= 60));
  const spawned = s.tut.hordeSpawned;
  while (s.tut.hordeT < HORDE_STAGE1_S - 0.2) frame(s);
  assert.equal(s.tut.beat, "horde");
  assert.equal(s.tut.hordeSpawned, spawned, "no more spawns in stage 1");
});
function begin2() { return toHorde(toDescent()); }

test("stage 2 grows from the door and the side vents", () => {
  const s = begin2(), w = s.game.world;
  const sizes = [];
  let prev = s.tut.waves;
  let lastSpawned = s.tut.hordeSpawned;
  while (s.tut.hordeT < HORDE_STAGE2_S - 0.2) {
    w.player.hp = w.player.maxHp; frame(s);
    if (s.tut.hordeSpawned !== lastSpawned) { sizes.push(s.tut.hordeSpawned - lastSpawned); lastSpawned = s.tut.hordeSpawned; }
  }
  assert.equal(s.tut.beat, "swarm");
  const sides = w.events.pod.filter((e) => e.kind === "breach").map((e) => e.side);
  assert.ok(sides.includes("left") && sides.includes("right") && sides.includes("top"));
  assert.ok(sizes.length >= 4, `waves ${sizes}`);
  assert.ok(sizes.length <= Math.ceil((HORDE_STAGE2_S - HORDE_STAGE1_S) / SWARM_WAVE_S) + 1);
  for (let i = 1; i < sizes.length; i++) assert.ok(sizes[i] > sizes[i - 1], `waves grow ${sizes}`);
});

test("the suit holds at three hearts until the ring", () => {
  const s = begin2(), w = s.game.world;
  let min = Infinity;
  while (s.tut.beat === "horde" || s.tut.beat === "swarm") { // hp after the step is what the HUD draws
    frame(s);
    if (s.tut.beat === "horde" || s.tut.beat === "swarm") min = Math.min(min, w.player.hp);
  }
  assert.ok(min >= HEARTS_FLOOR_HORDE, `min ${min}`);
  assert.equal(s.tut.beat, "ring");
  assert.ok(s.tut.hordeT >= HORDE_STAGE2_S);
  w.player.hp = 1; frame(s);
  assert.equal(w.player.hp, 1, "floor lifted at the ring");
});

test("a hit never shows the suit under its floor: hp and the hurt event are held after the step", () => {
  const s = begin2(), w = s.game.world;
  w.player.hp = 2; w.events.hurt.push({ x: 0, y: 0, hearts: 1, left: 2 }, { x: 0, y: 0, hearts: 1, left: 4 });
  frame(s);
  assert.equal(w.player.hp, HEARTS_FLOOR_HORDE);
  assert.ok(w.events.hurt.every((h) => h.left >= HEARTS_FLOOR_HORDE));
  assert.ok(!w.events.hurt.some((h) => h.left === 2), "the under-floor event is dropped");
  const t = toTryit(); // the earlier floor is 2
  t.game.world.events.hurt.push({ x: 0, y: 0, hearts: 1, left: 1 });
  t.game.world.player.hp = 1; frame(t);
  assert.ok(t.game.world.player.hp >= 2);
  assert.ok(t.game.world.events.hurt.every((h) => h.left >= 2));
});

test("stage-2 waves spawn at the side vents as well as the door", () => {
  const s = begin2(), w = s.game.world;
  let before;
  while (s.tut.beat === "horde") { before = new Set(w.enemies.map((e) => e.id)); s.tut = tutorialTick(s.tut, s.game, DT); if (s.tut.beat === "horde") s.game.step(DT, idle); }
  const vy = DOOR_AT.y + 60; // the first wave landed on the tick that opened stage 2
  const fresh = w.enemies.filter((e) => !before.has(e.id));
  assert.ok(fresh.some((e) => Math.abs(e.x - (DOOR_AT.x - VENT_DX)) <= 5 && Math.abs(e.y - vy) <= 60), "left vent");
  assert.ok(fresh.some((e) => Math.abs(e.x - (DOOR_AT.x + VENT_DX)) <= 5 && Math.abs(e.y - vy) <= 60), "right vent");
  assert.ok(fresh.some((e) => Math.abs(e.y - DOOR_AT.y) <= 1), "door");
});

test("a diver who freezes lives at least 20 seconds", () => {
  const s = begin2();
  let n = 0;
  for (; n * DT < 20 && s.game.state === "fight"; n++) frame(s);
  assert.equal(s.game.state, "fight", "alive at 20 s");
  for (; n * DT < HORDE_MAX_S + 1 && s.game.state === "fight"; n++) frame(s);
  assert.notEqual(s.game.state, "fight");
});

test("the descent clears the field and stays on deck 1 at the hatch", () => {
  const s = toDescent(), w = s.game.world, tier = w.tier;
  assert.equal(s.tut.reachedDeck, 1);
  run(s, DESCENT_S + 0.2);
  assert.equal(s.tut.beat, "door");
  assert.equal(w.enemies.length, 0);
  assert.equal(w.artTier, undefined);
  assert.deepEqual(w.introDoor, { x: DOOR_AT.x, y: DOOR_AT.y, sprite: "world/wall_d1_door" });
  assert.deepEqual([w.player.x, w.player.y], [ARENA.w / 2, 420], "lands framing the door below the HUD");
  assert.equal(w.hold, true);
  assert.equal(s.tut.reachedDeck, 1);
  assert.equal(w.tier, tier);
});

test("the door is quiet, then opens", () => {
  const s = toDescent(), w = s.game.world;
  until(s, "door", idle);
  for (let i = 0; i < (DOOR_S - 0.2) / DT; i++) { frame(s); assert.equal(w.enemies.length, 0); }
  assert.equal(s.tut.beat, "door");
  run(s, 0.4);
  assert.equal(s.tut.beat, "horde");
  assert.equal(w.introDoor, null);
  const breaches = w.events.pod.filter((e) => e.kind === "breach" && e.x === DOOR_AT.x && e.y === DOOR_AT.y);
  assert.equal(breaches.length, 1);
});

test("the horde escalates", () => {
  const spawned = (secs) => {
    const s = toHorde(toDescent()), w = s.game.world;
    for (let i = 0; i < secs / DT; i++) { w.player.hp = w.player.maxHp; frame(s); }
    return s.tut.hordeSpawned;
  };
  assert.ok(spawned(5) < spawned(15));
});

test("nobody survives the horde, even dashing every chance", () => {
  const s = toHorde(toDescent());
  let n = 0;
  for (let i = 0; i < (HORDE_MAX_S + 1) / DT && s.tut.beat !== "end"; i++, n++) { const a = n * DT; frame(s, { mx: Math.cos(a), my: Math.sin(a), dash: true }); }
  frame(s);
  assert.ok(["dying", "result"].includes(s.game.state), s.game.state);
  assert.equal(s.tut.beat, "end");
});

test("the backstop kills a diver who is kept at full health until the cap", () => {
  const s = toHorde(toDescent()), w = s.game.world;
  for (let i = 0; i < (HORDE_MAX_S + 1) / DT && s.tut.beat !== "end"; i++) {
    if (s.tut.hordeT < HORDE_MAX_S - 2 * DT) w.player.hp = w.player.maxHp;
    frame(s);
  }
  assert.ok(["dying", "result"].includes(s.game.state), s.game.state);
  assert.equal(s.tut.beat, "end");
});

test("the hearts floor holds while learning, and rises to three at the door", () => {
  const s = begin(), w = s.game.world;
  w.player.hp = 0.5; frame(s);
  assert.ok(w.player.hp >= 2, "held after the step");
  const d = toHorde(toDescent());
  d.game.world.player.hp = 1; frame(d);
  assert.equal(d.game.world.player.hp, HEARTS_FLOOR_HORDE, "the horde floor is three");
});

test("the pod comes back if it expires before the diver reaches it", () => {
  const s = begin(), w = s.game.world;
  until(s, "enemy", { mx: 1, my: 0, dash: false });
  until(s, "dash", idle);
  frame(s, { mx: 0, my: 0, dash: true });
  until(s, "pod", idle);
  run(s, 12); // ignore it past its life
  assert.ok(w.pod, "a pod is waiting again");
  assert.equal(s.tut.beat, "pod");
});

test("a dash before the dash beat does not count for it", () => {
  const s = begin();
  frame(s, { mx: 1, my: 0, dash: true });
  until(s, "enemy", { mx: 1, my: 0, dash: false });
  until(s, "dash", idle);
  run(s, 1);
  assert.equal(s.tut.beat, "dash");
});

test("the script is deterministic, through the horde", () => {
  const trace = () => {
    const s = toHorde(toDescent()), out = [];
    let n = 0;
    for (; n < 40 / DT && s.game.state === "fight"; n++) { frame(s, { mx: 0, my: 0, dash: n === 60 }); out.push(s.game.world.enemies.length); }
    return out.join(",") + "|" + n + "|" + s.tut.hordeSpawned;
  };
  assert.equal(trace(), trace());
});

test("if the gun clears the pack before any dash, a new pack comes so the dash note never points at nothing", () => {
  const s = begin(), w = s.game.world;
  until(s, "enemy", { mx: 1, my: 0, dash: false });
  until(s, "dash", idle);
  w.enemies = []; // the gun got them all
  frame(s);
  assert.equal(s.tut.beat, "dash");
  assert.equal(w.enemies.length, 3, "a fresh pack");
});

test("a pod pick taken before the script sees the pick screen still counts", () => {
  const s = begin(), w = s.game.world;
  until(s, "enemy", { mx: 1, my: 0, dash: false });
  until(s, "dash", idle);
  frame(s, { mx: 0, my: 0, dash: true });
  until(s, "pod", idle);
  run(s, 1.5); // landed (0.8 s breach warning + 0.5 s flight)
  w.player.x = w.pod.x; w.player.y = w.pod.y;
  s.game.step(DT, idle); // the pod opens without a script tick ...
  assert.equal(s.game.state, "pick");
  s.game.takePick(w.pendingPick.offers[0]); // ... and is taken before the next one
  frame(s);
  assert.notEqual(s.tut.beat, "pod", "the pick is not missed");
  assert.equal(w.pod, null, "no second pod");
});

test("only the pod beat teaches a hint, and it is the pod hint", () => {
  const s = begin();
  const seen = {};
  for (let i = 0; i < 40 / DT && s.tut.beat !== "pick"; i++) {
    const swim = s.tut.beat === "swim" ? { mx: 1, my: 0, dash: false } : { mx: 0, my: 0, dash: s.tut.beat === "dash" };
    frame(s, swim);
    seen[s.tut.beat] = taughtHint(s.tut.beat);
  }
  assert.equal(seen.pod, "pod");
  for (const b of BEATS.filter((b) => b !== "pod")) assert.equal(taughtHint(b), null, b);
  assert.equal(taughtHint("pod"), "pod");
});

test("a first visit needs the tank; a subject who has been through it, signed the old intake or has a dive on record does not", () => {
  const fresh = createStorage();
  assert.equal(needsOrientation(fresh), true);
  for (const flag of ["onboarded", "coached"]) {
    const s = createStorage();
    s.saveProfile({ ...s.getProfile(), [flag]: true });
    assert.equal(needsOrientation(s), false, flag);
  }
  assert.equal(needsOrientation({ getProfile: () => ({}), history: () => [{ key: "2026-11-01" }], getAttempt: () => null }), false);
  assert.equal(needsOrientation({ getProfile: () => ({}), history: () => [], getAttempt: (k) => (k === "2026-12-12" ? { started: true } : null) }, "2026-12-12"), false, "a dive under way today");
});

test("main opens a first visit in the tank and the tank's end marks the profile, so it never opens twice", async () => {
  const src = await (await import("node:fs/promises")).readFile(new URL("../src/main.js", import.meta.url), "utf8");
  assert.match(src, /const tutorial = !practice && \(params\.has\("tutorial"\) \|\| firstVisit\)/);
  assert.match(src, /function finishTutorial\(\) \{[^}]*onboarded: true, coached: true[^}]*\}\);\n  goCut\(location\.pathname \+ afterTank\(location\.search, \{ sim, firstVisit \}\)\);/);
  assert.match(src, /if \(watch \|\| !pausable\(shown\)/, "the pause sheet never opens over the tank's report");
  assert.match(src, /\(tutorial && shown === null\)\) && !assetsReady\) return;/, "a cold first visit keeps the loader until the art is in");
  assert.match(src, /if \(retryToday && game\.state === "briefing"\) startDive\(\);/, "DIVE AGAIN skips the dossier");
});

test("a first visit from a shared link keeps the link through the tank; ?tutorial and agent runs go back to the plain page", () => {
  assert.equal(afterTank("?lab=K7QX2M", { firstVisit: true }), "?lab=K7QX2M");
  assert.equal(afterTank("?r=abc123", { firstVisit: true }), "?r=abc123");
  assert.equal(afterTank("", { firstVisit: true }), "");
  assert.equal(afterTank("?tutorial", { firstVisit: true }), "", "an explicit tank never reloads into itself");
  assert.equal(afterTank("?tutorial", {}), "");
  assert.equal(afterTank("?sim&tutorial", { sim: true }), "?sim");
  assert.equal(afterTank("?sim&fresh&intake", { sim: true, firstVisit: true }), "?sim", "fresh storage forgets the tank: the same URL would loop");
});
