// The Thursday-to-Sunday bosses (movesets design 2026-11-04 §3, slice M7): each picks its moves by range (its close move near,
// its far move far, else a shuffle bag), has one new move, and one move that leaves it open (still and harmless to touch).
import { test } from "node:test";
import assert from "node:assert/strict";
import { tickEndlessBosses, cancelEndlessBosses, startEndlessMove, endlessTune, ENDLESS_MOVES, LURCH, DREAD_MAW, PYROCLAST, VECTOR, RIME_STALKER } from "../src/endless_boss_attacks.js";
import { createBoss, bossForDay } from "../src/bosses.js";

const DT = 1 / 60;
// The boss 50 units below the diver, both well inside the arena.
const dummyWorld = (strainId, gap = 50) => ({
  t: 0, day: { seedKey: "test-seed" },
  player: { x: 200, y: 300, hp: 6, maxHp: 6 },
  enemies: [{ type: "boss", boss: createBoss(strainId, 1), x: 200, y: 300 + gap, radius: 40 }],
  enemyShots: [],
});
const bossOf = (w) => w.enemies[0];
// Runs the boss for `seconds`, counting hearts lost; the diver stays where `hold` puts it (or where it is).
function run(w, seconds, hold) {
  let hearts = 0;
  const hurt = (_, n) => { hearts += n; };
  for (let i = 0; i < seconds / DT; i++) { if (hold) hold(w.player); w.t += DT; tickEndlessBosses(w, DT, { hurt }); }
  return hearts;
}
// Puts the boss in its idle state with its rng, then starts `move` by hand.
function start(w, move) {
  const e = bossOf(w);
  run(w, DT);
  Object.assign(e[e.boss.strainId], { phase: "idle", t: 99 });
  startEndlessMove(w, e, move);
  return e;
}
const phaseOf = (w) => { const e = bossOf(w); return e[e.boss.strainId].phase; };

test("the new daily days are what they claim", () => {
  assert.deepEqual(["2026-10-29", "2026-10-30", "2026-10-31", "2026-11-01"].map(bossForDay), ["dread_maw", "pyroclast", "vector", "rime_stalker"]);
});

test("each boss has three moves: a close one, a far one and one from the bag; the range rules pick them", () => {
  for (const [strain, m] of Object.entries(ENDLESS_MOVES)) {
    assert.equal(m.moves.length, 3, strain);
    assert.ok(m.moves.includes(m.closeMove) && m.moves.includes(m.farMove), strain);
    const near = dummyWorld(strain, 50), far = dummyWorld(strain, 300);
    run(near, 1.6, (p) => { p.x = 200; p.y = 300; });
    run(far, 1.6, (p) => { p.x = 200; p.y = 300; });
    assert.equal(bossOf(near)[strain].move, m.closeMove, `${strain} near`);
    assert.equal(bossOf(far)[strain].move, m.farMove, `${strain} far`);
  }
});

test("Dread Maw: the lure draws the diver in, then the snap costs 2 hearts", () => {
  const w = dummyWorld("dread_maw", 120);
  start(w, "lure");
  const y0 = w.player.y;
  run(w, DREAD_MAW.lureTell * 0.5);
  assert.ok(w.player.y > y0, "pulled towards the jaws");
  assert.equal(run(w, DREAD_MAW.lureTell + DREAD_MAW.snapTime), DREAD_MAW.snapHearts, "a diver who lets it pull is in reach");
});

test("Dread Maw: the prowl rushes along its line, bites where the diver went, then it lies beached and harmless (the opening)", () => {
  const w = dummyWorld("dread_maw", 100), e = start(w, "prowl");
  assert.equal(run(w, DREAD_MAW.prowlTell + DREAD_MAW.prowlTime + 0.05, (p) => { p.x = 200; p.y = 300; }), DREAD_MAW.prowlHearts);
  assert.equal(phaseOf(w), "gnash", "the combo's tail: one more bite before the opening");
  assert.equal(run(w, DREAD_MAW.biteTell, (p) => { p.x = 200; p.y = 300; }), DREAD_MAW.gnashHearts);
  assert.equal(phaseOf(w), "beached");
  assert.equal(e.contactHearts, 0);
  assert.equal(e.busy, true, "it does not chase while beached");
  run(w, DREAD_MAW.beached);
  assert.equal(phaseOf(w), "idle");
  assert.equal(e.contactHearts, undefined);
});

test("Dread Maw: gnash bites `bites` times, each stepping in and costing hearts only in its cone", () => {
  const w = dummyWorld("dread_maw", 60), e = start(w, "gnash");
  const y0 = e.y;
  const hearts = run(w, DREAD_MAW.gnashTell + DREAD_MAW.biteTell * (DREAD_MAW.bites - 1) + 0.05, (p) => { p.x = 200; p.y = 300; });
  assert.equal(phaseOf(w), "idle");
  assert.ok(e.y < y0, "stepped towards the diver");
  assert.equal(hearts, DREAD_MAW.bites * DREAD_MAW.gnashHearts, "every bite landed on a diver standing in front");
  const behind = dummyWorld("dread_maw", 60);
  start(behind, "gnash");
  assert.equal(run(behind, 2, (p) => { p.x = 200; p.y = 600; bossOf(behind).y = 300; }), 0, "nothing reaches a diver far away");
});

test("Pyroclast: the vent spares the 90° behind it, then it overheats (the opening)", () => {
  const front = dummyWorld("pyroclast", 50), e = start(front, "vent");
  assert.equal(run(front, PYROCLAST.ventTell + PYROCLAST.ventTime * 0.5, (p) => { p.x = 200; p.y = 300; }), PYROCLAST.ventHearts);
  const back = dummyWorld("pyroclast", 50);
  start(back, "vent"); // it tracks the diver until the tell's last LURCH.hold s; then the diver slips round behind it
  run(back, PYROCLAST.ventTell - LURCH.hold + DT, (p) => { p.x = 200; p.y = 300; });
  assert.equal(run(back, LURCH.hold + PYROCLAST.ventTime * 0.5, (p) => { p.x = bossOf(back).x; p.y = bossOf(back).y + 50; }), 0);
  run(front, PYROCLAST.ventTime * 0.5 + DT);
  assert.equal(phaseOf(front), "geyser_tell", "the combo: geysers on the way out of the steam");
  assert.ok(e.pyroclast.geysers.some((g) => g.x === 200 && g.y === 300), "one on the diver's spot");
  assert.equal(run(front, PYROCLAST.geyserTell + PYROCLAST.geyserTime, (p) => { p.x = 30; p.y = 600; }), 0, "a diver who left is clear");
  assert.equal(phaseOf(front), "overheated", "and only then does it open");
  assert.equal(e.contactHearts, 0);
});

test("Pyroclast: magma leaves lava pools that cost a heart once to step in, then cool", () => {
  const w = dummyWorld("pyroclast", 150), e = start(w, "magma");
  const st = e.pyroclast, at = { ...st.globs[0] };
  assert.equal(st.globs.length, PYROCLAST.globs);
  run(w, PYROCLAST.magmaTell + 0.05, (p) => { p.x = 30; p.y = 30; });
  assert.equal(st.pools.length, PYROCLAST.globs);
  assert.equal(run(w, 0.5, (p) => { p.x = at.x; p.y = at.y; }), PYROCLAST.poolHearts, "once, not every frame");
  run(w, PYROCLAST.poolLife, (p) => { p.x = 30; p.y = 30; });
  assert.equal(st.pools.length, 0, "cooled");
});

test("Pyroclast: geysers erupt on their marks", () => {
  const w = dummyWorld("pyroclast", 150), e = start(w, "geysers");
  const g = { ...e.pyroclast.geysers[0] };
  assert.ok(e.pyroclast.geysers.length >= PYROCLAST.geysers);
  assert.equal(run(w, PYROCLAST.geyserTell + 0.1, (p) => { p.x = g.x; p.y = g.y; }), PYROCLAST.geyserHearts);
});

test("Vector: artillery fires a fan of globs; the grid's wires hurt to cross, then it reboots (the opening)", () => {
  const a = dummyWorld("vector", 200);
  start(a, "artillery");
  assert.equal(a.enemyShots.length, VECTOR.globs);
  const w = dummyWorld("vector", 100), e = start(w, "grid");
  const wire = e.vector.wires[0], on = { x: wire.x1 + (wire.x2 - wire.x1) * 0.2, y: wire.y1 + (wire.y2 - wire.y1) * 0.2 };
  assert.equal(run(w, VECTOR.gridTell + 0.2, (p) => { p.x = on.x; p.y = on.y; }), VECTOR.gridHearts);
  run(w, VECTOR.gridTime, (p) => { p.x = 30; p.y = 30; });
  assert.equal(phaseOf(w), "reboot");
  assert.equal(e.contactHearts, 0);
});

test("Vector: the nova hurts inside novaR and nothing outside it", () => {
  const inside = dummyWorld("vector", VECTOR.novaR - 10);
  start(inside, "nova");
  assert.equal(run(inside, VECTOR.novaTell + VECTOR.novaTime), VECTOR.novaHearts);
  const outside = dummyWorld("vector", VECTOR.novaR + 30), e = start(outside, "nova");
  run(outside, VECTOR.novaTell - LURCH.hold + DT, (p) => { p.x = 200; p.y = 300; });
  assert.equal(run(outside, LURCH.hold + VECTOR.novaTime, (p) => { p.x = 200; p.y = e.y - VECTOR.novaR - 30; }), 0, "swimming out in the hold escapes");
});

test("a diver who stands still is hit by every boss's moves: the self-centred ones lurch in, the grid and marks land on the diver", () => {
  for (const [strain, move, tell, hearts] of [["vector", "nova", VECTOR.novaTell + VECTOR.novaTime, VECTOR.novaHearts], ["pyroclast", "vent", PYROCLAST.ventTell + PYROCLAST.ventTime * 0.5, PYROCLAST.ventHearts],
    ["rime_stalker", "scythe", RIME_STALKER.scytheTell + RIME_STALKER.scytheTime * 0.5, RIME_STALKER.scytheHearts], ["vector", "grid", VECTOR.gridTell + 0.2, VECTOR.gridHearts],
    ["pyroclast", "geysers", PYROCLAST.geyserTell + 0.1, PYROCLAST.geyserHearts], ["rime_stalker", "spikes", RIME_STALKER.spikesTell + 0.1, RIME_STALKER.spikeHearts]]) {
    const w = dummyWorld(strain, 125); // the strafe range: outside every close move's reach
    start(w, move);
    assert.ok(run(w, tell, (p) => { p.x = 200; p.y = 300; }) >= hearts, `${strain} ${move}`);
  }
});

test("Rime Stalker: the blink reappears past the diver and cleaves back, then it is frozen (the opening)", () => {
  const w = dummyWorld("rime_stalker", 100), e = start(w, "blink");
  const mark = { x: e.rime_stalker.bx, y: e.rime_stalker.by };
  assert.ok(mark.y < w.player.y, "the mark is beyond the diver, on the far side from the boss");
  assert.equal(e.contactHearts, 0, "faded: harmless while it blinks");
  const hearts = run(w, RIME_STALKER.blinkTell + RIME_STALKER.blinkTime * 0.5, (p) => { p.x = 200; p.y = 300; });
  assert.deepEqual({ x: e.x, y: e.y }, mark);
  assert.equal(hearts, RIME_STALKER.blinkHearts);
  run(w, RIME_STALKER.blinkTime * 0.5 + DT);
  assert.equal(phaseOf(w), "blink_tell", "blink, cleave, blink again (two on the first layer)");
  run(w, RIME_STALKER.blinkTell + RIME_STALKER.blinkTime + DT);
  assert.equal(phaseOf(w), "frozen");
  assert.equal(e.contactHearts, 0);
});

test("Rime Stalker: the scythe steps in and cleaves; the spikes erupt on their marks", () => {
  const w = dummyWorld("rime_stalker", 60);
  start(w, "scythe");
  assert.equal(run(w, RIME_STALKER.scytheTell + 0.1, (p) => { p.x = 200; p.y = 300; }), RIME_STALKER.scytheHearts);
  const s = dummyWorld("rime_stalker", 150), e = start(s, "spikes");
  const at = { ...e.rime_stalker.spikes[0] };
  assert.equal(run(s, RIME_STALKER.spikesTell + 0.1, (p) => { p.x = at.x; p.y = at.y; }), RIME_STALKER.spikeHearts);
});

test("a mutation changes the boss's own constants for that fight only", () => {
  const w = dummyWorld("dread_maw"), e = bossOf(w);
  e.boss.mutation = { id: "feeding_frenzy", set: { bites: 4 } };
  assert.equal(endlessTune(e).bites, 4);
  assert.equal(endlessTune(bossOf(dummyWorld("dread_maw"))).bites, DREAD_MAW.bites);
});

test("cancelEndlessBosses resets the boss to idle and lifts an opening", () => {
  const w = dummyWorld("vector", 100), e = start(w, "grid");
  run(w, VECTOR.gridTell + VECTOR.gridTime + 0.05, (p) => { p.x = 30; p.y = 30; });
  assert.equal(phaseOf(w), "reboot");
  cancelEndlessBosses(w);
  assert.equal(phaseOf(w), "idle");
  assert.deepEqual(e.vector.wires, []);
  assert.equal(e.contactHearts, undefined);
});

test("from the second layer a big swing can hold at its peak before it lands (the held beat): the dash on the old rhythm misses", () => {
  const w = dummyWorld("vector", 50), e = start(w, "nova");
  e.boss.phaseIndex = 1;
  Object.assign(e.vector, { hold: 0.3 });
  run(w, VECTOR.novaTell - LURCH.hold + 0.05, (p) => { p.x = 200; p.y = 300; });
  assert.equal(phaseOf(w), "nova_tell");
  assert.equal(e.vector.held, true, "frozen at its peak, glinting");
  run(w, 0.3);
  assert.equal(e.vector.held, false);
});

test("a swimming diver is led: the prowl aims where it will be, and the grid lays one wire along its path", () => {
  const w = { ...dummyWorld("dread_maw", 100), stats: { speed: 140 }, moveFacing: [1, 0] };
  w.player.moving = true;
  const e = start(w, "prowl");
  run(w, 0.1);
  assert.ok(e.dread_maw.aimX > 0.3, "the rush line bends towards where the diver is swimming");
  const g = { ...dummyWorld("vector", 150), stats: { speed: 140 }, moveFacing: [1, 0] };
  g.player.moving = true;
  const v = start(g, "grid"), [along] = v.vector.wires;
  assert.ok(Math.abs(along.y1 - along.y2) < 1e-6 && along.x1 < g.player.x + 140 * VECTOR.gridTell && along.x2 > g.player.x + 140 * VECTOR.gridTell, "one wire runs along the swim, through where it will be");
});

test("a fully enraged Maw never locks its prowl: a turn inside the lock window is still followed (the stall backstop)", () => {
  const aimAfterTurn = (enrage) => {
    const w = dummyWorld("dread_maw", 100), e = bossOf(w);
    e.enrage = enrage;
    start(w, "prowl");
    while (e.dread_maw.phase === "prowl_tell" && e.dread_maw.t > LURCH.hold * 0.5) run(w, DT);
    w.player.x = 320; // the turn, after the lock
    run(w, DT * 3);
    return e.dread_maw.aimX;
  };
  assert.ok(Math.abs(aimAfterTurn(1)) < 0.05, "a calm Maw keeps its locked line");
  assert.ok(aimAfterTurn(4) > 0.3, "a raging Maw turns with the diver");
});
