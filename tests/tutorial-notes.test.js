// Placement of the orientation tank's pinned notes (src/ui/tutorial-notes.js). 2026-11-01 playtest: the note on the first
// enemy jumped around as darts knocked it about, and near the top it flipped between above and below every frame.
import { test } from "node:test";
import assert from "node:assert/strict";
import { placeNote, NOTE_EASE, stripSlot } from "../src/ui/tutorial-notes.js";

test("a new note snaps to its anchor", () => {
  const p = placeNote(null, { id: "enemy" }, { x: 180, y: 300 });
  assert.deepEqual(p, { id: "enemy", x: 180, y: 300 });
});

test("a followed anchor is eased toward, not snapped to; a new note snaps", () => {
  let p = placeNote(null, { id: "enemy" }, { x: 180, y: 300 });
  p = placeNote(p, { id: "enemy" }, { x: 200, y: 300 });
  assert.equal(p.x, 180 + 20 * NOTE_EASE, "a knockback moves the note only part of the way");
  assert.ok(NOTE_EASE > 0 && NOTE_EASE < 1);
  p = placeNote(p, { id: "dash" }, { x: 50, y: 400 });
  assert.deepEqual([p.x, p.y], [50, 400]);
});

test("the radio is labelled and the skip button is plain", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("../src/ui/tutorial-notes.js", import.meta.url), "utf8");
  assert.ok(src.includes("VEY · CH 16"));
  assert.ok(src.includes('"skip"'));
  assert.ok(src.includes('"role", "status"') && src.includes('"aria-live", "polite"'), "the line is announced politely");
  assert.ok(src.includes('row.append(el("tn-label", "VEY · CH 16"), skip)'), "skip sits in the strip's label row");
  assert.ok(!src.includes('radio.style.display'), "the strip stays up on lineless beats so skip is reachable");
  for (const gone of ["skip orientation", "START TODAY'S DIVE", "Gochi Hand"]) assert.ok(!src.includes(gone), gone);
});

test("the radio strip: top on the arena and at the end, low on the pick screen, low for the door", () => {
  for (const id of ["swim", "enemy", "dash", "hearts", "pod", "tryit", "horde", "swarm", "ring", "end"]) assert.equal(stripSlot({ id }), "top");
  assert.equal(stripSlot({ id: "pick" }), "slim", "label row only, high and clear of DOSE's marquee and thumb zone");
  assert.equal(stripSlot({ id: "door" }), "low");
});
