import { test } from "node:test";
import assert from "node:assert/strict";
import { PATCH_NOTES, notesToShow, seenOnBoot } from "../src/patch-notes.js";

test("patch notes are newest first with unique, rising ids", () => {
  const ids = PATCH_NOTES.map((n) => n.id);
  assert.deepEqual(ids, [...ids].sort((a, b) => b - a));
  assert.equal(new Set(ids).size, ids.length);
});

test("every entry is brief: a title, a date, two to six short lines, no emoji", () => {
  for (const n of PATCH_NOTES) {
    assert.ok(n.title && n.date, n.id);
    assert.ok(n.lines.length >= 2 && n.lines.length <= 6, `update ${n.id} has ${n.lines.length} lines`);
    for (const l of n.lines) {
      assert.ok(l.length <= 160, `update ${n.id}: ${l}`);
      assert.doesNotMatch(l, /\p{Extended_Pictographic}/u);
    }
  }
});

test("a returning player sees only the updates since the last one they saw", () => {
  const notes = [{ id: 3 }, { id: 2 }, { id: 1 }];
  assert.deepEqual(notesToShow(notes, 1).map((n) => n.id), [3, 2]);
  assert.deepEqual(notesToShow(notes, 3), []);
  assert.deepEqual(notesToShow(notes, null).map((n) => n.id), [3, 2, 1]); // seen nothing yet: everything on file
});

test("a new player is shown nothing", () => {
  assert.deepEqual(notesToShow([{ id: 3 }], null, { returning: false }), []);
});

// 2026-11-20 phone playtest: a first visit opens on the briefing, not home, so the "new player starts with them seen" mark never ran.
// After the first dive and the intake, home treated the new player as returning and showed every update.
test("a new player's first boot marks every update seen, wherever it opens", () => {
  const notes = [{ id: 3 }, { id: 2 }];
  assert.equal(seenOnBoot(notes, null, { newPlayer: true }), 3);
  assert.equal(seenOnBoot(notes, 2, { newPlayer: true }), null); // already marked: leave it
  assert.equal(seenOnBoot(notes, null, { newPlayer: false }), null); // a returning player keeps their unread notes
  assert.deepEqual(notesToShow(notes, seenOnBoot(notes, null, { newPlayer: true })), []);
});
