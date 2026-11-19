// The crash log: errors are kept on the device, merged by message and place, and capped.
import test from "node:test";
import assert from "node:assert/strict";
import { noteError, readErrors, CRASH_MAX } from "../src/crashlog.js";

const memStore = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };

test("an error is kept with where it happened, and a repeat counts up", () => {
  const s = memStore();
  noteError(s, new Error("boom"), "draw fight t4", 1);
  noteError(s, new Error("boom"), "draw fight t4", 2);
  const list = readErrors(s);
  assert.equal(list.length, 1);
  assert.equal(list[0].n, 2);
  assert.equal(list[0].last, 2);
  assert.match(list[0].stack, /boom/);
});

test("the log keeps only the newest CRASH_MAX errors and survives no storage", () => {
  const s = memStore();
  for (let i = 0; i < CRASH_MAX + 3; i++) noteError(s, `e${i}`, "x");
  const list = readErrors(s);
  assert.equal(list.length, CRASH_MAX);
  assert.equal(list.at(-1).msg, `e${CRASH_MAX + 2}`);
  assert.doesNotThrow(() => noteError(null, "e", "x"));
  assert.deepEqual(readErrors(null), []);
});
