import test from "node:test";
import assert from "node:assert/strict";
import { generateFloorPlan } from "../src/render/procedural_floor.js";

test("the floor under the fight stays quiet: no hazard stripes or lit grates (yellow means danger)", () => {
  for (const day of ["2026-10-22", "2026-10-23", "2026-10-24", "2026-11-02"]) {
    for (let tier = 1; tier <= 6; tier++) {
      const { grid } = generateFloorPlan(day + "|s0", tier);
      assert.ok(!grid.includes("world/floor_hazard_stripe"), `${day} tier ${tier}`);
      assert.ok(!grid.includes("world/floor_grate_lit"), `${day} tier ${tier}`);
      assert.ok(grid.includes("world/floor_grate"), "the canal keeps its unlit grate");
    }
  }
});
