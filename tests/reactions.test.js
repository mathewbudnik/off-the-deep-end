import { test } from "node:test";
import assert from "node:assert/strict";
import { AUGMENTS, getAugment } from "../src/augments.js";
import { REACTIONS, activeReactions, reachableReactions } from "../src/reactions.js";

const pairKey = (r) => [...r.needs].sort().join("|");

test("at least 15 reactions, each needing two distinct real augments", () => {
  assert.ok(REACTIONS.length >= 15);
  for (const r of REACTIONS) {
    assert.equal(r.needs.length, 2);
    assert.notEqual(r.needs[0], r.needs[1]);
    for (const id of r.needs) assert.ok(getAugment(id), `${r.id} needs unknown ${id}`);
  }
});

test("ids unique, no two reactions share a pair", () => {
  assert.equal(new Set(REACTIONS.map((r) => r.id)).size, REACTIONS.length);
  assert.equal(new Set(REACTIONS.map(pairKey)).size, REACTIONS.length);
});

test("every augment is in at most 3 reactions", () => {
  const count = new Map();
  for (const r of REACTIONS) for (const id of r.needs) count.set(id, (count.get(id) || 0) + 1);
  for (const [id, n] of count) assert.ok(n <= 3, `${id} appears in ${n}`);
});

test("effects are well formed and warm-coloured (purple only with a mythic)", () => {
  const WARM = /^#(ff|f[a-f0-9])[0-9a-f]{4}$/i;
  const PURPLE = /^#(a|b|c|9)[0-9a-f]{2}[0-9a-f]{3}$/i;
  for (const r of REACTIONS) {
    const e = r.effect;
    assert.ok(["onHit", "onKill", "onDash"].includes(e.on), r.id);
    assert.equal(typeof e.effect, "string");
    assert.ok(e.chance === undefined || (e.chance > 0 && e.chance <= 1), r.id);
    assert.match(e.colour, /^#[0-9a-f]{6}$/i);
    const mythic = r.needs.some((id) => getAugment(id).tier === "mythic");
    if (!mythic) assert.match(e.colour, WARM, `${r.id} colour must be warm`);
    assert.ok(r.name.length > 2);
  }
});

test("spread across tiers, including pairs of two commons", () => {
  const tiers = (r) => r.needs.map((id) => getAugment(id).tier);
  assert.ok(REACTIONS.filter((r) => tiers(r).every((t) => t === "common")).length >= 4);
  for (const t of ["rare", "prismatic", "mythic"])
    assert.ok(REACTIONS.some((r) => tiers(r).includes(t)), t);
});

test("activeReactions returns exactly those with both augments owned", () => {
  const [a, b] = REACTIONS[0].needs;
  assert.deepEqual(activeReactions(new Map([[a, 1]])), []);
  const got = activeReactions(new Map([[a, 1], [b, 2]]));
  assert.ok(got.includes(REACTIONS[0]));
  assert.ok(got.every((r) => r.needs.every((id) => id === a || id === b)));
  const all = new Map(AUGMENTS.map((x) => [x.id, 1]));
  assert.equal(activeReactions(all).length, REACTIONS.length);
});

test("reachableReactions counts reactions contained in an id set", () => {
  const [a, b] = REACTIONS[0].needs;
  assert.equal(reachableReactions([]), 0);
  assert.ok(reachableReactions([a, b]) >= 1);
  assert.equal(reachableReactions(AUGMENTS.map((x) => x.id)), REACTIONS.length);
});

test("comboFor names the partner and reaction, and is null when not applicable", async () => {
  const { comboFor } = await import("../src/reactions.js");
  assert.equal(comboFor("jet-heels", new Map()), null, "partner not owned");
  assert.deepEqual(comboFor("jet-heels", new Map([["skid-marks", 1]])), { partner: "Skid Marks", reaction: "AFTERBURNER" });
  assert.equal(comboFor("jet-heels", new Map([["skid-marks", 1], ["jet-heels", 1]])), null, "already active");
  assert.equal(comboFor("rage-juice", new Map([["jet-heels", 1]])), null);
});
