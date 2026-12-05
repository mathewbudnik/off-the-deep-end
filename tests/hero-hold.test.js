// The two-handed hold (hero.js holdPoints, Mathew 2026-12-05): drawn arms that follow the gun and the body's bob.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { HOLD_FISTS, holdPoints } from "../src/render/hero.js";

const RIFLE = { k: 0.5 * 0.698, anchor: [14, 12], fists: HOLD_FISTS["hero/hero_weapon_plasma_rifle"] };
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-9, `${msg}: ${a} vs ${b}`);

test("aiming right, both fists sit on the gun ahead of the grip, front fist furthest out", () => {
  const p = holdPoints({ x: 0, y: 0, aim: 0, flip: false, ...RIFLE });
  const [rear, front] = p.fists;
  near(rear[0], 0, "rear fist on the pistol grip, at the gun's anchor x");
  assert.ok(front[0] > rear[0] + 7, "front fist out on the handguard");
  assert.equal(p.near[2], rear, "the near arm ends at the rear fist");
  assert.equal(p.far[2], front, "the far arm ends at the front fist");
});

test("facing left mirrors every point about the grip", () => {
  const r = holdPoints({ x: 10, y: 5, aim: 0, flip: false, ...RIFLE });
  const l = holdPoints({ x: 10, y: 5, aim: Math.PI, flip: true, ...RIFLE });
  for (const key of ["near", "far"]) for (let i = 0; i < 3; i++) {
    near(l[key][i][0] - 10, -(r[key][i][0] - 10), `${key}[${i}] x`);
    near(l[key][i][1], r[key][i][1], `${key}[${i}] y`);
  }
});

test("the fists turn with the aim; the shoulders stay on the body", () => {
  const level = holdPoints({ x: 0, y: 0, aim: 0, flip: false, ...RIFLE });
  const down = holdPoints({ x: 0, y: 0, aim: Math.PI / 4, flip: false, ...RIFLE });
  assert.ok(down.fists[1][1] > level.fists[1][1] + 3, "aiming down lowers the front fist");
  assert.deepEqual(down.near[0], level.near[0]);
  assert.deepEqual(down.far[0], level.far[0]);
});

test("recoil carries the fists back with the gun", () => {
  const still = holdPoints({ x: 0, y: 0, aim: 0, flip: false, ...RIFLE });
  const kicked = holdPoints({ x: 0, y: 0, aim: 0, flip: false, recoil: 1.5, ...RIFLE });
  near(kicked.fists[0][0], still.fists[0][0] - 1.5, "rear fist");
  near(kicked.fists[1][0], still.fists[1][0] - 1.5, "front fist");
});

test("the near arm bends at an elbow below its shoulder", () => {
  for (const aim of [-0.6, 0, 0.6]) {
    const [shoulder, elbow] = holdPoints({ x: 0, y: 0, aim, flip: false, ...RIFLE }).near;
    assert.ok(elbow[1] > shoulder[1] + 3, `aim ${aim}`);
  }
});

test("every held gun has fists, and the east idle and run sheets hold with a bobbing grip", () => {
  const manifest = JSON.parse(readFileSync(new URL("../assets/manifest.json", import.meta.url))).sprites;
  for (const gun of Object.keys(HOLD_FISTS)) assert.ok(manifest[`${gun}.png`], gun);
  for (const anim of ["idle", "run"]) {
    const e = manifest[`hero/diver_e_${anim}.png`];
    assert.equal(e.hold, true, anim);
    assert.ok(e.slots.every((s) => s.grip[0] === 52), `${anim} grip x`);
    assert.ok(new Set(e.slots.map((s) => s.grip[1])).size > 1, `${anim} grip follows the bob`);
  }
});
