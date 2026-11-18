// Needle Nose's lance with fast guns (Mathew 2026-11-12: "buggy… really funky with certain weapons"): one lance shows at a time, a
// fast gun refreshes it instead of stacking a strobe, and it reaches the same end point as the hit line. Plus the burst pistol's
// toned-down feel: its shot sound is capped below its fire rate and its kick stays well under the sniper's.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildDay } from "../src/daily.js";
import { createWorld } from "../src/world.js";
import { rngFor } from "../src/rng.js";
import { createFx, fxEvents } from "../src/render/fx.js";
import { PISTOL_SOUND_GAP } from "../src/audio.js";
import { SHOT_KICK } from "../src/render/feel.js";
import { PISTOL_BURST } from "../src/shots.js";

const lance = (x, y, angle) => ({ sheet: "fx/needle_lance", x, y, angle, r: 160, w: 4 });
const world = () => { const day = { ...buildDay("2026-10-24"), weapon: "pistol" }; return createWorld(day, new Map(), rngFor(day.seedKey, "run")); };

test("a stream of lance triggers shows one lance, refreshed to the latest aim", () => {
  const fx = createFx(1), w = world();
  for (const a of [0, 0.1, 0.2, 0.3]) { w.events.mythic = [lance(100, 100, a)]; fxEvents(fx, w); }
  const shown = fx.shots.filter((s) => s.sheet === "fx/needle_lance");
  assert.equal(shown.length, 1);
  assert.ok(Math.abs(shown[0].angle - 0.3) < 1e-9);
  assert.equal(shown[0].age, 0);
});

test("a shotgun's rays each stay on screen: only the same ray refreshes", () => {
  const fx = createFx(1), w = world();
  w.events.mythic = [0, 1, 2, 3, 4, 5].map((ray) => ({ ...lance(100, 100, ray / 10), ray, life: 0.26 })); fxEvents(fx, w);
  const shown = fx.shots.filter((s) => s.sheet === "fx/needle_lance");
  assert.equal(shown.length, 6);
  assert.ok(shown.every((s) => s.life === 0.26));
});

test("without a drawn gun the lance starts at the event point and keeps its full reach", () => {
  const fx = createFx(1), w = world();
  w.events.mythic = [lance(50, 60, Math.PI / 2)]; fxEvents(fx, w);
  const s = fx.shots.find((q) => q.sheet === "fx/needle_lance");
  assert.deepEqual([s.x, s.y], [50, 60]);
  assert.ok(Math.abs(s.r - 160) < 1e-9);
});

test("the burst pistol's sound and kick are capped: fewer sounds a second than rounds, a lighter kick than the sniper", () => {
  assert.ok(1 / PISTOL_SOUND_GAP < PISTOL_BURST.rate * 3, "fewer shot sounds than rounds at base fire rate");
  assert.ok(SHOT_KICK["plasma-pistol"].amp <= SHOT_KICK["bolt-sniper"].amp / 3);
});
