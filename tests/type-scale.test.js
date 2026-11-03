// Cycle 7 (docs/cycles/2026-11-03-cycle-7-ui.md): no screen text under 11 px. The lab stage is 390 px wide, so on a phone
// 1 px is about 1 pt, and 11 pt is the smallest size iOS treats as readable.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";

const MIN_PX = 11;
// Known exceptions, each boxed in by its art: the archive tab label sits in a 36 px slot on the drawer sprite; the Reset
// button is a playtest-only control.
const ALLOWED = [/\.ar-label\{/, /"Reset run"/];

test(`no UI text is smaller than ${MIN_PX}px`, () => {
  const dir = new URL("../src/ui/", import.meta.url);
  const small = [];
  for (const f of readdirSync(dir).filter((n) => n.endsWith(".js"))) {
    readFileSync(new URL(f, dir), "utf8").split("\n").forEach((line, i) => {
      for (const m of line.matchAll(/font-size:(\d+)px/g)) if (+m[1] < MIN_PX && !ALLOWED.some((re) => re.test(line))) small.push(`${f}:${i + 1} ${m[1]}px`);
    });
  }
  assert.deepEqual(small, []);
});
