import { test } from "node:test";
import assert from "node:assert/strict";
import { bossForDay } from "../src/bosses.js";
import { AUGMENT_ELEMENT_MAP } from "../src/elements.js";

const { autopsy, autopsyText, shareText } = await import("../src/ui/result.js");

// 2026-01-01 is rotation day 0 -> sentinel, then hive_mother, prism_core.
test("autopsy reveals the day's strain, its layers and the intended counter", () => {
  assert.equal(bossForDay("2026-01-01"), "sentinel");
  const a = autopsy({ key: "2026-01-01", build: [], tierReached: 3, cleared: false });
  assert.equal(a.strain, "THE SENTINEL");
  assert.deepEqual(a.layers, ["Plating", "Barrier", "Flesh"]);
  assert.deepEqual(a.counter, ["Radiation", "Nanites"]);
  assert.deepEqual(autopsy({ key: "2026-01-02", build: [], cleared: false }).counter, ["Gravity", "Plasma"]);
  assert.deepEqual(autopsy({ key: "2026-01-03", build: [], cleared: false }).counter, ["Nanites", "Radiation"]);
});

test("autopsy names drafted elements, most-drafted first, ignoring kinetic", () => {
  const plasma = ["smoldering-spit", "pilot-light"];
  const nanites = ["daisy-zapper"];
  for (const id of [...plasma, ...nanites]) assert.ok(AUGMENT_ELEMENT_MAP[id], id);
  const kinetic = Object.keys(AUGMENT_ELEMENT_MAP).find((id) => AUGMENT_ELEMENT_MAP[id] === "kinetic");
  const a = autopsy({ key: "2026-01-01", build: [...nanites, ...plasma, kinetic], cleared: false });
  assert.deepEqual(a.drafted, ["Plasma", "Nanites"]);
});

test("autopsyText follows the classified briefing wording", () => {
  const t = autopsyText({ key: "2026-01-01", build: ["smoldering-spit"], tierReached: 3, cleared: false });
  assert.equal(
    t,
    "EXPERIMENT TERMINATED.\nToday's Boss was THE SENTINEL: Plating → Barrier → Flesh.\nIntended Counter: Radiation + Nanites.\nYou drafted pure Plasma."
  );
  assert.ok(autopsyText({ key: "2026-01-01", build: [], cleared: false }).endsWith("You drafted no elements."));
  assert.ok(autopsyText({ key: "2026-01-01", build: ["smoldering-spit", "daisy-zapper"], cleared: false }).endsWith("You drafted Plasma + Nanites."));
});

test("victory share card is DIVE SOLVED and spoiler-free", () => {
  const r = { key: "2026-01-01", build: ["smoldering-spit", "daisy-zapper"], tierReached: 8, cleared: true, clearTime: 164 };
  const t = shareText(r);
  assert.equal(t, "INTO THE DEEP #2026-01-01 🤿\nResult: DIVE SOLVED 🏆 (2:44)\n[🟩🟩🟩🟩🟩🟩🟩🏆]");
  for (const word of ["Sentinel", "SENTINEL", "Radiation", "Nanites", "Plasma", "🔥", "⚡"]) assert.ok(!t.includes(word), word);
});

test("victory share card adds the endless line when endless was played", () => {
  const t = shareText({ key: "2026-01-01", build: [], tierReached: 14, cleared: true, clearTime: 164, endless: { tier: 14, bosses: 1 } });
  assert.ok(t.includes("\nEndless: Reached Tier 14 (1 boss beaten)\n"));
});
