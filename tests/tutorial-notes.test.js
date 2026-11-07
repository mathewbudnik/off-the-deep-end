// Placement of the orientation tank's pinned notes (src/ui/tutorial-notes.js). 2026-11-01 playtest: the note on the first
// enemy jumped around as darts knocked it about, and near the top it flipped between above and below every frame.
import { test } from "node:test";
import assert from "node:assert/strict";
import { placeNote, NOTE_EASE, stripSlot } from "../src/ui/tutorial-notes.js";

const VW = 375, H = 50;

test("a new note snaps to its anchor and picks its side once", () => {
  const p = placeNote(null, { id: "enemy" }, { x: 180, y: 300 }, H, VW);
  assert.deepEqual([p.x, p.y, p.below], [180, 300, false]);
  const top = placeNote(null, { id: "enemy" }, { x: 180, y: 60 }, H, VW);
  assert.equal(top.below, true, "no room above near the top");
});

test("the side never flips while the same note follows its anchor", () => {
  let p = placeNote(null, { id: "enemy" }, { x: 180, y: 300 }, H, VW);
  for (const y of [120, 60, 30, 200, 90]) p = placeNote(p, { id: "enemy" }, { x: 180, y }, H, VW);
  assert.equal(p.below, false);
});

test("a followed anchor is eased toward, not snapped to; a new note snaps", () => {
  let p = placeNote(null, { id: "enemy" }, { x: 180, y: 300 }, H, VW);
  p = placeNote(p, { id: "enemy" }, { x: 200, y: 300 }, H, VW);
  assert.equal(p.x, 180 + 20 * NOTE_EASE, "a knockback moves the note only part of the way");
  assert.ok(NOTE_EASE > 0 && NOTE_EASE < 1);
  p = placeNote(p, { id: "dash" }, { x: 50, y: 400 }, H, VW);
  assert.deepEqual([p.x, p.y], [50, 400]);
});

test("a note forced below (the pod, the hearts) stays below", () => {
  const p = placeNote(null, { id: "pod", below: true }, { x: 180, y: 500 }, H, VW);
  assert.equal(p.below, true);
});

test("the radio is labelled and the skip button is plain", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("../src/ui/tutorial-notes.js", import.meta.url), "utf8");
  assert.ok(src.includes("VEY · CH 16"));
  assert.ok(src.includes('"skip"'));
  for (const gone of ["skip orientation", "START TODAY'S DIVE", "Gochi Hand"]) assert.ok(!src.includes(gone), gone);
});

test("the radio strip: top on the arena, low on the pick screen, above skip for the door and the end", () => {
  for (const id of ["swim", "enemy", "dash", "hearts", "pod"]) assert.equal(stripSlot({ id }), "top");
  assert.equal(stripSlot({ id: "pick" }), "pick");
  assert.equal(stripSlot({ id: "door" }), "low");
  assert.equal(stripSlot({ id: "end" }), "low");
});
