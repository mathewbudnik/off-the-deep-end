// Rooms with shape (fight plan stage 4): the wall geometry on its own.
import { test } from "node:test";
import assert from "node:assert/strict";
import { LAYOUTS, NAV_PAD, WALL_T, buildNav, clearLine, firstHit, inWall, layoutFor, moveClamped, pushOut, steer, wallLayout } from "../src/walls.js";

const ARENA = { w: 450, h: 800 };
const days = (n) => Array.from({ length: n }, (_, i) => new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10));
const BLOCK = [{ x: 100, y: 100, w: 100, h: WALL_T }];

test("floor 2 is the wall with gaps, floor 4 the ring, floor 5 the day's layout; no other floor has walls", () => {
  const seen = new Set();
  for (const k of days(90)) {
    assert.equal(layoutFor(k, 2), "gaps"); assert.equal(layoutFor(k, 4), "ring");
    seen.add(layoutFor(k, 5));
    for (const tier of [1, 3, 6, 7, 12]) { assert.equal(layoutFor(k, tier), null); assert.deepEqual(wallLayout(k, tier, ARENA), []); }
    assert.deepEqual(wallLayout(k, 5, ARENA), wallLayout(k, 5, ARENA), "seeded");
  }
  assert.deepEqual([...seen].sort(), [...LAYOUTS].sort(), "every layout turns up on floor 5");
});

test("every layout stays inside the arena, keeps the middle clear and leaves every part of the room reachable", () => {
  for (const k of days(120)) for (const tier of [2, 4, 5]) {
    const walls = wallLayout(k, tier, ARENA);
    assert.ok(walls.length >= 2, `${k} floor ${tier}`);
    for (const q of walls) assert.ok(q.w > 0 && q.h > 0 && q.x >= 0 && q.y >= 0 && q.x + q.w <= ARENA.w && q.y + q.h <= ARENA.h, `${k} floor ${tier} ${JSON.stringify(q)}`);
    assert.equal(inWall(walls, ARENA.w / 2, ARENA.h / 2, 60), false, `${k} floor ${tier}: the start is clear`);
    const nav = buildNav(walls, ARENA), mid = { x: ARENA.w / 2, y: ARENA.h / 2 };
    for (const corner of [{ x: 20, y: 20 }, { x: 430, y: 20 }, { x: 20, y: 780 }, { x: 430, y: 780 }]) { // walk from each corner to the middle
      let at = corner, steps = 0;
      while (Math.hypot(at.x - mid.x, at.y - mid.y) > 6 && steps++ < 400) {
        const to = steer(nav, walls, at, mid, {}), d = Math.hypot(to.x - at.x, to.y - at.y) || 1, s = Math.min(8, d);
        at = moveClamped(walls, at.x, at.y, at.x + ((to.x - at.x) / d) * s, at.y + ((to.y - at.y) / d) * s, 10);
      }
      assert.ok(steps < 400, `${k} floor ${tier}: the middle is reachable from ${JSON.stringify(corner)}`);
    }
  }
});

test("firstHit and clearLine: a wall between two points blocks; a line that starts inside the padded wall is not blocked by it", () => {
  assert.equal(clearLine(BLOCK, { x: 150, y: 50 }, { x: 150, y: 200 }), false);
  assert.ok(Math.abs(firstHit(BLOCK, 150, 50, 150, 150) - 0.5) < 1e-9);
  assert.equal(clearLine(BLOCK, { x: 50, y: 50 }, { x: 250, y: 50 }), true);
  assert.equal(clearLine(BLOCK, { x: 150, y: 96 }, { x: 150, y: 20 }, 10), true, "leaving a wall it rests on");
  assert.equal(clearLine([], { x: 0, y: 0 }, { x: 9, y: 9 }), true);
});

test("pushOut: a circle overlapping a wall, or with its centre inside one, ends up clear of it", () => {
  for (const [x, y] of [[150, 95], [150, 110], [98, 98], [205, 112], [150, 123]]) {
    const p = pushOut(BLOCK, x, y, 10);
    const cx = Math.min(200, Math.max(100, p.x)), cy = Math.min(100 + WALL_T, Math.max(100, p.y));
    assert.ok(Math.hypot(p.x - cx, p.y - cy) >= 10 - 1e-6, `${x},${y} -> ${p.x},${p.y}`);
  }
  assert.deepEqual(pushOut(BLOCK, 300, 300, 10), { x: 300, y: 300 });
});

test("moveClamped: nothing passes a wall, even at a dash's 28 units a step, and a body slides along it", () => {
  for (const step of [2, 9, 22, 28, 60]) {
    let p = { x: 150, y: 60 };
    for (let i = 0; i < 40; i++) p = moveClamped(BLOCK, p.x, p.y, p.x, p.y + step, 8);
    assert.ok(p.y <= 100 - 8 + 1e-6, `step ${step}: stopped above the wall at y ${p.y}`);
  }
  let p = { x: 110, y: 60 };
  for (let i = 0; i < 60; i++) p = moveClamped(BLOCK, p.x, p.y, p.x + 5, p.y + 5, 8); // pressing down and right: slides right, then round the end
  assert.ok(p.x > 200 && p.y > 100 + WALL_T, `slid round the end to ${p.x},${p.y}`);
  assert.deepEqual(moveClamped([], 0, 0, 5, 5, 8), { x: 5, y: 5 });
});

test("steer: straight at a target in sight, else to a waypoint that leads round the wall", () => {
  const walls = [{ x: 100, y: 200, w: 250, h: WALL_T }], nav = buildNav(walls, ARENA);
  assert.equal(nav.nodes.length, 4);
  const to = { x: 225, y: 300 };
  assert.equal(steer(nav, walls, { x: 225, y: 260 }, to, {}), to);
  const via = steer(nav, walls, { x: 225, y: 120 }, to, {});
  assert.ok(via !== to && via.y < 200, "it heads for a corner on its own side");
  assert.equal(inWall(walls, via.x, via.y, NAV_PAD), false);
});

test("a crowd of twenty gets through one gap to the far side", () => {
  const walls = [{ x: 0, y: 300, w: 180, h: WALL_T }, { x: 264, y: 300, w: 186, h: WALL_T }], nav = buildNav(walls, ARENA), to = { x: 225, y: 500 };
  let crowd = Array.from({ length: 20 }, (_, i) => ({ x: 30 + (i % 10) * 42, y: 120 + Math.floor(i / 10) * 40, r: 10 }));
  for (let step = 0; step < 500; step++) {
    const memo = {};
    crowd = crowd.map((e) => { const t = steer(nav, walls, e, to, memo), d = Math.hypot(t.x - e.x, t.y - e.y) || 1, s = Math.min(4.5, d); return { ...e, ...moveClamped(walls, e.x, e.y, e.x + ((t.x - e.x) / d) * s, e.y + ((t.y - e.y) / d) * s, e.r) }; });
    for (let i = 0; i < crowd.length; i++) for (let j = i + 1; j < crowd.length; j++) { // they shove each other apart, as in the game
      const a = crowd[i], b = crowd[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), o = a.r + b.r - d;
      if (o > 0 && d > 0) { a.x -= dx / d * o / 2; a.y -= dy / d * o / 2; b.x += dx / d * o / 2; b.y += dy / d * o / 2; }
    }
    crowd = crowd.map((e) => ({ ...e, ...pushOut(walls, e.x, e.y, e.r) }));
  }
  assert.equal(crowd.filter((e) => e.y > 300 + WALL_T).length, 20);
});
