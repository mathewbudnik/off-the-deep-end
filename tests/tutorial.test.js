import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame } from "../src/game.js";
import { createStorage } from "../src/storage.js";
import { ARENA, VIEW } from "../src/world.js";
import { BEATS, VEY_LINES, DESCENT_S, DOOR_S, DOOR_AT, HORDE_MAX_S, TUTORIAL_KEY, noteFor, startTutorial, taughtHint, tutorialTick } from "../src/tutorial.js";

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
}
const run = (s, seconds, input) => { for (let i = 0; i < seconds / DT; i++) frame(s, input); };
const until = (s, beat, input, max = 30) => {
  for (let i = 0; i < max / DT && s.tut.beat !== beat; i++) frame(s, input);
  assert.equal(s.tut.beat, beat, `reached ${beat}`);
};
const inView = (w, e) => Math.abs(e.x - w.player.x) <= VIEW.w / 2 && Math.abs(e.y - w.player.y) <= VIEW.h / 2;

test("the intro teaches one thing at a time, in order", () => {
  assert.deepEqual(BEATS, ["swim", "enemy", "dash", "hearts", "pod", "pick", "descent", "door", "horde", "end"]);
});

test("vey's lines are exact", () => {
  const lines = {
    swim: "left side to swim. take it slow. nothing down here is in a hurry.",
    enemy: "your gun aims itself. don't stop moving.",
    dash: "tap the right side to dash. nothing can touch you mid-dash.",
    hearts: "the suit takes five hits. those are the hearts, top left.",
    pod: "supply pod. swim into it.",
    pick: "the dispensary stocked these for you. hold one to read it.",
    descent: "",
    door: "deck 6. the cold lab. i'm behind this door.",
    horde: "",
    end: "hold still.",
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
  assert.equal(s.tut.beat, "descent", "the pick leads to the drop, not a reel");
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
  assert.equal(s.tut.beat, "descent");
  return s;
}
const toHorde = (s) => { until(s, "door", idle); until(s, "horde", idle); return s; };

test("the descent clears the field and lands on deck 6", () => {
  const s = toDescent(), w = s.game.world, tier = w.tier;
  assert.equal(s.tut.reachedDeck, 1);
  run(s, DESCENT_S + 0.2);
  assert.equal(s.tut.beat, "door");
  assert.equal(w.enemies.length, 0);
  assert.equal(w.artTier, 6);
  assert.deepEqual(w.introDoor, DOOR_AT);
  assert.deepEqual([w.player.x, w.player.y], [ARENA.w / 2, 420], "lands framing the door below the HUD");
  assert.equal(w.hold, true);
  assert.equal(s.tut.reachedDeck, 6);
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

test("an idle diver dies in the horde too", () => {
  const s = toHorde(toDescent());
  let n = 0;
  for (let i = 0; i < (HORDE_MAX_S + 1) / DT && s.game.state === "fight"; i++, n++) frame(s);
  assert.notEqual(s.game.state, "fight");
});

test("the hearts floor holds while learning, and lifts at the door", () => {
  const s = begin(), w = s.game.world;
  w.player.hp = 0.5; frame(s);
  assert.ok(w.player.hp >= 2);
  const d = toHorde(toDescent());
  d.game.world.player.hp = 1; frame(d);
  assert.equal(d.game.world.player.hp, 1, "no floor in the horde");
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
