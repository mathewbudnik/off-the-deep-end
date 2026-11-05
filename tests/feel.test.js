import { test } from "node:test";
import assert from "node:assert/strict";
import { podFeel, POD_FEEL } from "../src/render/feel.js";

test("a pod breach freezes and shakes hard, a landing only thumps, a warning neither", () => {
  assert.deepEqual(podFeel([{ kind: "warn" }]), { shake: null, freeze: null });
  assert.deepEqual(podFeel([{ kind: "breach" }]), { shake: { amp: POD_FEEL.breach.amp, dur: POD_FEEL.breach.dur }, freeze: POD_FEEL.breach.freeze });
  assert.deepEqual(podFeel([{ kind: "land" }]), { shake: { amp: POD_FEEL.land.amp, dur: POD_FEEL.land.dur }, freeze: null });
  assert.deepEqual(podFeel([{ kind: "land" }, { kind: "breach" }]).shake.amp, POD_FEEL.breach.amp, "the bigger shake wins");
  assert.deepEqual(podFeel([]), { shake: null, freeze: null });
});
