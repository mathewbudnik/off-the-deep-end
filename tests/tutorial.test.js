import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame } from "../src/game.js";
import { createStorage } from "../src/storage.js";
import { VIEW } from "../src/world.js";
import { BEATS, TUTORIAL_KEY, noteFor, startTutorial, tutorialTick } from "../src/tutorial.js";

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

test("the tutorial teaches one thing at a time, in order", () => {
  assert.deepEqual(BEATS, ["swim", "enemy", "dash", "hearts", "pod", "pick", "reel", "done"]);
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
  assert.equal(s.tut.beat, "reel");
  for (let i = 0; i < 10 / DT && s.game.state !== "reel"; i++) frame(s); // the floor ends into its reel
  assert.equal(s.game.state, "reel");
  assert.equal(noteFor(s.tut).anchor.kind, "screen");
  s.game.takeReel(s.game.reelOffers[0]);
  frame(s);
  assert.equal(s.tut.beat, "done");
  assert.equal(w.cue, null, "no floor-2 countdown behind the last note");
  assert.equal(w.hold, true, "floor 2 waits");
  assert.ok(minHp >= 1, `hearts never ran out (min ${minHp})`);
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

test("the script is deterministic", () => {
  const trace = () => {
    const s = begin(), out = [];
    for (let i = 0; i < 400; i++) { frame(s, i < 30 ? { mx: 1, my: 0, dash: false } : { mx: 0, my: 0, dash: i === 200 }); out.push(s.tut.beat + ":" + s.game.world.enemies.length); }
    return out.join(",");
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
