import { test } from "node:test";
import assert from "node:assert/strict";
import { ARENA, spawnPoint } from "../src/world.js";
import { viewScale, updateCamera, createCamera } from "../src/render/camera.js";

// Real phones: every spawn point lands fully outside the converged camera's visible rect (desktop may still see some).
const SCREENS = [[390, 844, 2], [375, 667, 2], [412, 915, 2.625]];
const PLAYERS = [[225, 400], [20, 400], [430, 400], [225, 20], [225, 780], [20, 20], [430, 780]];
const DIRS = [null, [1, 0], [-1, 0], [0, 1], [0, -1]];

test("spawns land off-screen on 390x844, 375x667 and 412x915 phones", () => {
  const r = 8;
  for (const [cssw, cssh, dpr] of SCREENS) {
    const cw = Math.round(cssw * Math.min(dpr, 2)), ch = Math.round(cssh * Math.min(dpr, 2)), scale = viewScale(cw, ch), view = { cw, ch, scale };
    for (const [px, py] of PLAYERS) for (const dir of DIRS) {
      const world = { player: { x: px, y: py, moving: !!dir }, moveFacing: dir ?? [1, 0] };
      const cam = createCamera(world);
      for (let i = 0; i < 200; i++) updateCamera(cam, world, 1 / 60, view);
      const hw = cw / scale / 2, hh = ch / scale / 2;
      for (let edge = 0; edge < 4; edge++) for (const along of [0, 0.25, 0.5, 0.75, 1]) {
        const p = spawnPoint(world, edge, along, r + 6);
        const seen = Math.abs(p.x - cam.x) < hw + r && Math.abs(p.y - cam.y) < hh + r;
        assert.ok(!seen, `${cssw}x${cssh} player(${px},${py}) dir=${dir} edge ${edge} along ${along} -> (${p.x},${p.y}) visible`);
        assert.ok(p.x >= -14 && p.x <= ARENA.w + 14 && p.y >= -14 && p.y <= ARENA.h + 14);
      }
    }
  }
});
