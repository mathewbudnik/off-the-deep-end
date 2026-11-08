import { test } from "node:test";
import assert from "node:assert/strict";
import { computeSimVersion, hashedFiles } from "../tools/sim-version.mjs";
import { SIM_VERSION } from "../src/sim-version.js";

test("SIM_VERSION matches the sim sources", () => {
  assert.equal(SIM_VERSION, computeSimVersion("."), "the sim sources changed: run `node tools/sim-version.mjs --write`");
});

test("the replay and rank code the verifier loads from the tag are hashed with the sim", () => {
  const files = hashedFiles(".");
  for (const f of ["src/rank.js", "src/runlog.js", "src/game.js", "src/world.js"]) assert.ok(files.includes(f), f);
  assert.ok(!files.includes("src/sim-version.js"));
  assert.deepEqual(files, [...files].sort());
});
