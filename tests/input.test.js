import { test } from "node:test";
import assert from "node:assert/strict";
import { stickVector, STICK_DEAD, STICK_FULL, STICK_RADIUS, followAnchor } from "../src/input.js";

test("inside the dead zone the stick is still", () => {
  assert.deepEqual(stickVector(STICK_DEAD - 1, 0), { mx: 0, my: 0 });
});

test("just past the dead zone the diver already swims at a useful speed, and full speed comes early", () => {
  const near = stickVector(STICK_DEAD + 2, 0);
  assert.ok(near.mx >= 0.45, `near ${near.mx}`);
  assert.equal(Math.hypot(stickVector(0, STICK_FULL).mx, stickVector(0, STICK_FULL).my), 1);
  assert.ok(STICK_FULL <= 30);
});

test("a thumb dragged past the stick radius pulls the anchor with it", () => {
  const s = { x0: 100, y0: 100, x: 100 + STICK_RADIUS + 30, y: 100 };
  followAnchor(s);
  assert.equal(s.x - s.x0, STICK_RADIUS);
  const t = { x0: 100, y0: 100, x: 120, y: 100 };
  followAnchor(t);
  assert.equal(t.x0, 100);
});
