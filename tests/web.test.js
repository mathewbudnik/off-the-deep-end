import { test } from "node:test";
import assert from "node:assert/strict";
import { REACTIONS } from "../src/reactions.js";
import { AUGMENT_ELEMENT_MAP } from "../src/elements.js";
import { shareText } from "../src/ui/result.js";

const { webModel } = await import("../src/ui/web.js");

const R = REACTIONS[0];
const [A, B] = R.needs;
const other = Object.keys(AUGMENT_ELEMENT_MAP).find((id) => !R.needs.includes(id) && AUGMENT_ELEMENT_MAP[id] !== "kinetic"
  && !REACTIONS.some((r) => r.needs.includes(id) && (r.needs.includes(A) || r.needs.includes(B)))); // no reaction with A or B
const base = { key: "2026-01-05", build: [], tierReached: 3, cleared: false, reactions: [] };
const entry = (offers, pick, source = "draft") => ({ source, offers, pick });

test("webModel links picks in order", () => {
  const m = webModel({ ...base, path: [entry([A, other], A), entry([B, other], B, "reel"), entry([other], other, "pod")] });
  const picks = m.nodes.filter((n) => n.kind === "pick");
  assert.deepEqual(picks.map((n) => n.order), [0, 1, 2]);
  const paths = m.links.filter((l) => l.kind === "path");
  assert.deepEqual(paths.map((l) => [l.a, l.b]), [[picks[0].id, picks[1].id], [picks[1].id, picks[2].id]]);
});

test("passed offers become passed nodes at their pick's order", () => {
  const m = webModel({ ...base, path: [entry([A, other], A), entry([B, other], null, "pod")] });
  const passed = m.nodes.filter((n) => n.kind === "passed");
  assert.deepEqual(passed.map((n) => [n.aug, n.order]), [[other, 0], [B, 1], [other, 1]]);
  assert.equal(m.nodes.filter((n) => n.kind === "pick").length, 1);
});

test("found reactions are named links; near misses are unnamed", () => {
  const found = webModel({ ...base, reactions: [R.name], path: [entry([A, other], A), entry([B, other], B)] });
  const rl = found.links.filter((l) => l.kind === "reaction");
  assert.equal(rl.length, 1);
  assert.equal(rl[0].name, R.name);
  const near = webModel({ ...base, path: [entry([A, B], A), entry([other], other)] });
  const nl = near.links.filter((l) => l.kind === "nearMiss");
  assert.equal(nl.length, 1);
  assert.equal(nl[0].name, undefined);
  assert.equal(near.links.filter((l) => l.kind === "reaction").length, 0);
});

test("an L3 upgrade shares its base's line: one near miss per pair, and the upgrade's name replaces the base's once found", () => {
  const up = REACTIONS.find((r) => r.supersedes), old = REACTIONS.find((r) => r.id === up.supersedes);
  const [x, y] = up.needs;
  const near = webModel({ ...base, path: [entry([x, y], x)] });
  assert.equal(near.links.filter((l) => l.kind === "nearMiss").length, 1);
  const both = webModel({ ...base, reactions: [old.name, up.name], path: [entry([x], x), entry([y], y)] });
  assert.deepEqual(both.links.filter((l) => l.kind === "reaction").map((l) => l.name), [up.name]);
});

test("undiscovered reactions never appear by name anywhere in the model", () => {
  const m = webModel({ ...base, path: [entry([A, B, other], A), entry([other], other)] });
  const s = JSON.stringify(m);
  for (const r of REACTIONS) {
    assert.ok(!s.includes(r.name), r.name);
    assert.ok(!s.includes(`"${r.id}"`), r.id);
  }
});

test("today's counters are flagged", () => {
  const m = webModel({ ...base, path: [] });
  const els = m.nodes.filter((n) => n.kind === "element");
  assert.equal(els.length, 5);
  // sentinel: Plating -> Barrier -> Flesh; radiation and nanites are the intended counters
  assert.ok(els.find((n) => n.id === "radiation").counter);
  assert.ok(els.find((n) => n.id === "nanites").counter);
  assert.ok(els.some((n) => !n.counter));
});

test("share card uses the dive number", () => {
  const t = shareText({ ...base, key: "2026-10-28", cleared: true, clearTime: 100, dive: 2 });
  assert.ok(t.startsWith("DAILY LAB #2 "));
  assert.ok(!t.includes("2026-10-28"));
});
