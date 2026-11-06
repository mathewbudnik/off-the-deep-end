import { test } from "node:test";
import assert from "node:assert/strict";
import { computeSimVersion } from "../tools/sim-version.mjs";
import { SIM_VERSION } from "../src/sim-version.js";

test("SIM_VERSION matches the sim sources", () => {
  assert.equal(SIM_VERSION, computeSimVersion("."), "the sim sources changed: run `node tools/sim-version.mjs --write`");
});
