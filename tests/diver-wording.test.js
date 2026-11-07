import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("diver wording on the player's screens", () => {
  const home = src("src/ui/home.js");
  for (const s of ["DIVER ", "TODAY'S DIVE", "> STRAIN: ACTIVE", "TODAY'S DIVERS", "Begin today's dive"]) assert.ok(home.includes(s), s);
  for (const gone of ["SUBJECT ${", "RELEASE SUBJECT", "SPECIMEN: CONTAINED", "TODAY'S SUBJECTS", "Subject ${"]) assert.ok(!home.includes(gone), gone);

  const briefing = src("src/ui/briefing.js");
  for (const s of ['"DIVER"', '"STRAIN"']) assert.ok(briefing.includes(s), s);
  assert.ok(!briefing.includes("SUBJECT"), "SUBJECT");

  const stats = src("src/ui/stats.js");
  assert.ok(stats.includes("`DIVER ${subject} · "), "stats header");
  assert.ok(!stats.includes("SUBJECT ${subject}"), "SUBJECT header");
});

test("the lab's documents keep the lab's voice", () => {
  const result = src("src/ui/result.js");
  assert.ok(result.includes("Subject ${"), "autopsy header keeps Subject");
  assert.ok(result.includes("STATION 4 · CONTAINMENT LAB"), "autopsy station line");
  assert.ok(src("src/ui/sharecard.js").includes("SUBJECT ${m.subject}"), "share card keeps SUBJECT");
});
