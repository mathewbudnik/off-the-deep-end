import { test } from "node:test";
import assert from "node:assert/strict";
import { archiveModel, JARS_PER_PAGE } from "../src/ui/archive.js";
import { REACTIONS } from "../src/reactions.js";

test("unfound jars leak nothing", () => {
  for (const tab of ["reactions", "mutations", "specimens", "guns"]) {
    const m = archiveModel([], tab, null);
    assert.equal(m.found, 0);
    assert.ok(m.total > 0);
    for (const j of m.jars) assert.deepEqual(Object.keys(j).sort(), ["code", "found"]);
  }
});

test("reaction codes run in catalogue order", () => {
  const m = archiveModel([], "reactions", null);
  assert.equal(m.total, REACTIONS.length);
  assert.deepEqual(m.jars.slice(0, 2).map((j) => j.code), ["R-01", "R-02"]);
});

test("a found reaction carries its name, recipe, effect and first sighting", () => {
  const d = [{ id: "pinball-blast", kind: "reaction", key: "2026-10-21", dive: 3 }];
  const m = archiveModel(d, "reactions", null);
  const j = m.jars.find((x) => x.found);
  assert.equal(m.found, 1);
  assert.equal(j.name, "PINBALL BLAST");
  assert.match(j.recipe, / \+ /);
  assert.equal(j.effect, "Kills set off a blast.");
  assert.equal(j.firstSeen, "dive 003 · 21 Oct");
  assert.equal(j.foundBy, null);
  assert.match(j.colour, /^#[0-9a-f]{6}$/i);
});

test("found-by comes from today's table when it has the entry", () => {
  const d = [{ id: "pinball-blast", kind: "reaction", key: "2026-10-21", dive: 3 }];
  const m = archiveModel(d, "reactions", { n: 100, builds: {}, firstPicks: {}, reactions: { "pinball-blast": 9 } });
  assert.equal(m.jars.find((x) => x.found).foundBy, 9);
});

test("other tabs: mutations, specimens and guns", () => {
  const d = [{ id: "rage-juice", kind: "mutation", key: "2026-10-21", dive: 3 }, { id: "sentinel", kind: "specimen", key: "2026-10-21", dive: 3 }, { id: "rifle", kind: "gun", key: "2026-10-21", dive: 3 }];
  assert.equal(archiveModel(d, "mutations", null).jars.find((j) => j.found).name, "RAGE JUICE");
  assert.equal(archiveModel(d, "specimens", null).jars.find((j) => j.found).name, "THE SENTINEL");
  const g = archiveModel(d, "guns", null);
  assert.equal(g.total, 4);
  assert.equal(g.jars.find((j) => j.found).name, "PLASMA RIFLE");
  assert.equal(JARS_PER_PAGE, 12);
});

test("discoveries of retired content (cut 2026-11-01) are skipped, not counted or crashed on", async () => {
  const { archiveModel } = await import("../src/ui/archive.js");
  const old = [{ kind: "reaction", id: "cash-cow", day: "2026-10-30" }, { kind: "mutation", id: "loot-goblin", day: "2026-10-30" }];
  for (const tab of ["reactions", "mutations"]) {
    const m = archiveModel(old, tab, null);
    assert.equal(m.found, 0, tab);
    assert.ok(m.jars.every((j) => !j.found), tab);
  }
});

test("the mutations tab reads as items to the player", async () => {
  const { TAB_LABELS, KIND_LABELS, TABS } = await import("../src/ui/archive.js");
  assert.equal(TAB_LABELS.mutations, "items");
  assert.equal(KIND_LABELS.mutations, "ITEM");
  for (const t of TABS) assert.ok(TAB_LABELS[t], t);
  assert.ok(TABS.includes("mutations"), "the tab key is unchanged");
});

test("archive copy says divers, not subjects", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("../src/ui/archive.js", import.meta.url), "utf8");
  assert.ok(src.includes("of divers"));
  assert.ok(!/of subjects/.test(src));
});
