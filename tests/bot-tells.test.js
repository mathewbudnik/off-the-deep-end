// The reading bot (harness.js bossTells): it reads the same tells a player sees on the four newer bosses and the Hive Mother.
import { test } from "node:test";
import assert from "node:assert/strict";
import { REACT, autopilot, bossTells } from "../src/harness.js";

const boss = (strainId, extra = {}) => ({ type: "boss", x: 200, y: 400, radius: 40, hp: 100, maxHp: 100, boss: { strainId, phaseIndex: 0, dead: false }, ...extra });
const world = (p, e, more = {}) => ({ player: { x: p[0], y: p[1], hp: 5, maxHp: 5 }, enemies: [e], enemyShots: [], tentacles: [], ...more });

test("the bot leaves a marked spot, and dashes as it erupts", () => {
  const e = boss("rime_stalker", { rime_stalker: { phase: "spikes_tell", t: 0.5, spikes: [{ x: 300, y: 400, hit: false }] } });
  const w = world([305, 400], e);
  const t = bossTells(w);
  assert.ok(t.dx > 0, "pushed away from the spike's centre");
  assert.equal(t.urgent, false, "no dash while the tell has time left");
  e.rime_stalker.t = 0.1;
  assert.equal(bossTells(w).urgent, true, "a dash as it goes off");
});

test("the bot swims out of a self-centred blast (the Vector's nova), and ignores it from far away", () => {
  const e = boss("vector", { vector: { phase: "nova_tell", t: 0.1 } });
  const near = bossTells(world([260, 400], e));
  assert.ok(near.dx > 0 && near.urgent);
  const far = bossTells(world([200 + 200, 400], e));
  assert.equal(far.dx, 0); assert.equal(far.urgent, false);
});

test("the bot steps off the Dread Maw's prowl line", () => {
  const e = boss("dread_maw", { dread_maw: { phase: "prowl_tell", t: 0.5, aimX: 1, aimY: 0 } });
  const t = bossTells(world([280, 405], e));
  assert.equal(t.lines.length, 1);
  assert.ok(t.lines[0].len >= 120 && t.lines[0].ux === 1);
});

test("the bot dashes through the Hive Mother's sweep as the arm reaches it", () => {
  const e = boss("hive_mother", { amalgam: { phase: "sweep", t: 0, facing: 0 } }); // the half-disc faces +x; the arm starts at -π/2
  const w = world([200, 400 - 100], e); // bearing -π/2: the arm's first edge, crossed at sweepTell
  assert.equal(bossTells(w).urgent, false, "not yet");
  e.amalgam.t = 0.88;
  assert.equal(bossTells(w).urgent, true, "the arm arrives at 0.9 s");
  e.amalgam.t = 0.5;
  assert.equal(bossTells(world([100, 400], e)).urgent, false, "the back half is never hit");
});

test("the bot keeps off any boss's body, unless the move makes it harmless to touch", () => {
  const e = boss("sentinel");
  const t = bossTells(world([244, 400], e));
  assert.ok(t.dx > 0 && t.urgent, "touching: get off and dash");
  e.contactHearts = 0;
  assert.equal(bossTells(world([244, 400], e)).urgent, false);
});

test("the gates' bot is unchanged: tells are opt-in", () => {
  const e = boss("vector", { vector: { phase: "nova_tell", t: 0.1 } });
  const w = world([260, 400], e, { challenge: null, t: 0 });
  const blind = autopilot(w);
  autopilot(w, null, { tells: true }); w.t = 0.3; // the reading bot has seen the nova for longer than its reaction time
  const reading = autopilot(w, null, { tells: true });
  assert.equal(blind.dash, false, "the balance bot does not read the nova");
  assert.equal(reading.dash, true);
});

test("the reading bot has a human's reaction time: a new move is answered only REACT s after it shows", () => {
  const e = boss("vector", { vector: { phase: "nova_tell", t: 0.1, move: "nova" } });
  const w = world([260, 400], e, { challenge: null, t: 5 });
  assert.equal(autopilot(w, null, { tells: true }).dash, false, "first sight: no answer yet");
  w.t = 5 + REACT / 2; assert.equal(autopilot(w, null, { tells: true }).dash, false);
  w.t = 5 + REACT; assert.equal(autopilot(w, null, { tells: true }).dash, true, "seen long enough");
  e.vector.phase = "idle"; w.t += 0.05; autopilot(w, null, { tells: true });
  Object.assign(e.vector, { phase: "nova_tell", move: "nova" }); w.t += 0.05;
  assert.equal(autopilot(w, null, { tells: true }).dash, false, "the next nova is a new sight");
});
