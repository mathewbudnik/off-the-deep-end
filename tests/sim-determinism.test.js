import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { simFiles } from "../tools/sim-graph.mjs";
import { hashedFiles } from "../tools/sim-version.mjs";

// Engine-dependent float math, called or passed around: every Math transcendental, and the ** operator (dmath.pow instead).
const BANNED = /Math\.(sin|cos|tan|asin|acos|atan|atan2|sinh|cosh|tanh|asinh|acosh|atanh|hypot|pow|exp|expm1|log|log2|log10|log1p|cbrt)\b|\*\*/;
const uncomment = (src) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, ""); // comments may say ** or name Math.log

test("sim graph holds the sim and no renderer", () => {
  const files = simFiles(".");
  assert.ok(files.includes("src/world.js"));
  assert.ok(!files.includes("src/main.js"));
  assert.deepEqual(files, [...files].sort());
  for (const f of files) assert.ok(!f.startsWith("src/render/") && !f.startsWith("src/ui/"), f);
});

test("sim files use dmath, not Math trig/pow", () => {
  const bad = hashedFiles(".").filter((f) => BANNED.test(uncomment(readFileSync(f, "utf8"))));
  assert.deepEqual(bad, []);
});

test("BANNED catches ** and every Math transcendental, called or referenced, but not comments", () => {
  for (const s of ["x ** 3", "a **= 2", "Math.atan(y)", "const f = Math.log2", "[1].map(Math.cbrt)", "Math.expm1(x)", "Math.log1p(x)", "Math.sinh(x)", "Math.acosh(x)", "Math.log10(x)", "Math.pow(2, 3)"]) {
    assert.ok(BANNED.test(s), s);
  }
  for (const s of ["Math.sqrt(x)", "Math.floor(x * 2)", "Math.min(a, b)", "a * b", "Math.abs(x)"]) assert.ok(!BANNED.test(s), s);
  assert.ok(!BANNED.test(uncomment("/** a doc */\nconst y = x; // Math.log is banned")));
});
