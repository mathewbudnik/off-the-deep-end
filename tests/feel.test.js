import { test } from "node:test";
import assert from "node:assert/strict";
import { podFeel, POD_FEEL, shotKickFor, SHOT_KICK } from "../src/render/feel.js";
import { WEAPONS } from "../src/shots.js";

test("a pod breach freezes and shakes hard, a landing only thumps, a warning neither", () => {
  assert.deepEqual(podFeel([{ kind: "warn" }]), { shake: null, freeze: null });
  assert.deepEqual(podFeel([{ kind: "breach" }]), { shake: { amp: POD_FEEL.breach.amp, dur: POD_FEEL.breach.dur }, freeze: POD_FEEL.breach.freeze });
  assert.deepEqual(podFeel([{ kind: "land" }]), { shake: { amp: POD_FEEL.land.amp, dur: POD_FEEL.land.dur }, freeze: null });
  assert.deepEqual(podFeel([{ kind: "land" }, { kind: "breach" }]).shake.amp, POD_FEEL.breach.amp, "the bigger shake wins");
  assert.deepEqual(podFeel([]), { shake: null, freeze: null });
});

test("the sniper, shotgun and pistol kick the screen on each shot, the sniper most, all less than a pod breach", () => {
  assert.deepEqual(shotKickFor(WEAPONS.sniper), SHOT_KICK["bolt-sniper"]);
  assert.deepEqual(shotKickFor(WEAPONS.pistol), SHOT_KICK["plasma-pistol"]); // the burst rattles, a little on every round
  assert.ok(SHOT_KICK["plasma-pistol"].amp < SHOT_KICK["bolt-sniper"].amp);
  assert.deepEqual(shotKickFor(WEAPONS.shotgun), SHOT_KICK["trench-shotgun"]);
  assert.ok(SHOT_KICK["trench-shotgun"].amp < SHOT_KICK["bolt-sniper"].amp);
  for (const id of ["dart", "rifle"]) assert.equal(shotKickFor(WEAPONS[id]), null, id);
  assert.equal(shotKickFor(undefined), null);
  assert.ok(SHOT_KICK["bolt-sniper"].amp < POD_FEEL.breach.amp);
});
