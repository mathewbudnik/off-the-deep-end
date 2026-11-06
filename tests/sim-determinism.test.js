import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { simFiles } from "../tools/sim-graph.mjs";

const BANNED = /Math\.(sin|cos|tan|atan2|hypot|pow|exp|log)\(/;

test("sim graph holds the sim and no renderer", () => {
  const files = simFiles(".");
  assert.ok(files.includes("src/world.js"));
  assert.ok(!files.includes("src/main.js"));
  assert.deepEqual(files, [...files].sort());
  for (const f of files) assert.ok(!f.startsWith("src/render/") && !f.startsWith("src/ui/"), f);
});

test("sim files use dmath, not Math trig/pow", () => {
  const bad = simFiles(".").filter((f) => BANNED.test(readFileSync(f, "utf8")));
  assert.deepEqual(bad, []);
});
