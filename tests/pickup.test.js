// Pickup feedback (playtest 2026-11-19: a collected pod "just disappears"): the bank event leaves a green ring, a rising tag and a HUD pop.
import test from "node:test";
import assert from "node:assert/strict";
import { createFx, fxEvents, fxUpdate, PICKUP } from "../src/render/fx.js";
import { PALETTE } from "../src/render/palette.js";
import { createWorld } from "../src/world.js";
import { buildDay } from "../src/daily.js";
import { rngFor } from "../src/rng.js";

const world = (pod) => { const w = createWorld(buildDay("2026-11-19"), new Map(), rngFor("2026-11-19", "run")); w.events.pod = pod; return w; };

test("a banked pod leaves a pod-green ring, a pickup tag and marks the HUD pop", () => {
  const fx = createFx(1), w = world([{ kind: "bank", x: 100, y: 200 }]);
  fxEvents(fx, w);
  assert.equal(fx.pickups.length, 1);
  assert.equal(fx.bankAt, fx.t);
  assert.ok(fx.blasts.some((b) => b.colour === PALETTE.pod.main && b.x === 100));
  assert.equal(w.events.pod.length, 0, "drained like the other pod events");
});

test("the pickup tag fades out after PICKUP.life", () => {
  const fx = createFx(1);
  fxEvents(fx, world([{ kind: "bank", x: 10, y: 10 }]));
  fxUpdate(fx, PICKUP.life + 0.01, world([]));
  assert.equal(fx.pickups.length, 0);
});
