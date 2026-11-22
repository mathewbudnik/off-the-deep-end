import { test } from "node:test";
import assert from "node:assert/strict";
import { buildDay, diveNumber } from "../src/daily.js";
import { RULES, ruleForDay } from "../src/rules.js";
import { ruleModel } from "../src/ui/briefing.js";
import { tallyModel } from "../src/ui/tally.js";
import { createGame } from "../src/game.js";

const keyAt = (i) => new Date(Date.UTC(2026, 9, 27) + i * 86400000).toISOString().slice(0, 10);
const mem = () => { const m = new Map(); return { getAttempt: () => null, startAttempt() {}, saveResult() {}, history: () => [], get: (k) => m.get(k), set: (k, v) => m.set(k, v) }; };

test("the briefing names the day's rule with its line", () => {
  const k = Array.from({ length: 30 }, (_, i) => keyAt(i)).find((d) => ruleForDay(d) === "longChain");
  assert.deepEqual(ruleModel(buildDay(k)), { name: RULES.longChain.name, line: RULES.longChain.line, icon: "assets/ui/rules/long_chain.png" });
});

test("a quiet day says so, and the orientation tank and pre-daily practice say nothing", () => {
  const quiet = Array.from({ length: 30 }, (_, i) => keyAt(i)).find((d) => diveNumber(d) % 7 === 0);
  assert.deepEqual(ruleModel(buildDay(quiet)), { name: "QUIET DAY", line: "No rule today." });
  assert.equal(ruleModel(buildDay("2000-06-01")), null);
  assert.equal(ruleModel(buildDay("2015-03-14")), null);
});

test("every rule shows Gemini's icon, and every icon file exists", async () => {
  const { existsSync } = await import("node:fs");
  for (const id of Object.keys(RULES)) {
    const k = Array.from({ length: 400 }, (_, i) => keyAt(i)).find((d) => ruleForDay(d) === id);
    if (!k) continue; // a rule no day draws yet
    const { icon } = ruleModel(buildDay(k));
    assert.ok(existsSync(new URL("../" + icon, import.meta.url)), `${id}: ${icon}`);
  }
});

test("every rule's briefing line is short enough for one phone line, with no hint about items", () => {
  for (const r of Object.values(RULES)) {
    assert.ok(r.line.length <= 40, r.id);
    assert.ok(!/item|pick|take|best/i.test(r.line), r.id);
  }
});

test("a run's result carries its rule, and the ledger header names it", () => {
  const g = createGame("2026-11-03", mem(), { rule: "swarm" });
  g.dive(); g.release(g.day.draft[0]);
  g.world.player.hp = 0;
  for (let i = 0; i < 200 && g.state !== "result"; i++) g.step(0.05, { mx: 0, my: 0 });
  assert.equal(g.result.rule, "swarm");
  assert.equal(tallyModel(g.result)?.rule, "SWARM");
});

test("a run with no rule has no ledger header", () => {
  const g = createGame("2026-11-03", mem(), { rule: null });
  g.dive(); g.release(g.day.draft[0]);
  g.world.player.hp = 0;
  for (let i = 0; i < 200 && g.state !== "result"; i++) g.step(0.05, { mx: 0, my: 0 });
  assert.equal(g.result.rule, null);
  assert.equal(tallyModel(g.result)?.rule, null);
});
