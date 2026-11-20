import { test } from "node:test";
import assert from "node:assert/strict";
import { isNewBuild, watchBuild } from "../src/update-check.js";

const timers = { setInterval: () => 1, clearInterval: () => {} };
function fakeDoc() {
  const l = [];
  return { visibilityState: "visible", addEventListener: (_, f) => l.push(f), removeEventListener: () => {}, show() { l.forEach((f) => f()); } };
}

test("a new build is a different commit hash; junk or a missing stamp is never new", () => {
  assert.equal(isNewBuild("01baccb", "bb9f34b"), true);
  assert.equal(isNewBuild("01baccb", "01baccb"), false);
  assert.equal(isNewBuild("01baccb", null), false);
  assert.equal(isNewBuild(null, "bb9f34b"), false);
  assert.equal(isNewBuild("01baccb", "<html>"), false);
});

test("the build at boot is the page's; a later different one is reported once", async () => {
  const answers = ["aaa111", "aaa111", "bbb222", "ccc333"];
  const seen = [], doc = fakeDoc();
  const w = watchBuild({ fetchBuild: async () => ({ hash: answers.shift() }), onNew: (h) => seen.push(h), timers, doc });
  await w.first;
  await w.check();
  assert.deepEqual(seen, []);
  doc.show(); // the tab comes back into view: ask now
  await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual(seen, ["bbb222"]);
  assert.equal(w.stale(), "bbb222");
  await w.check();
  assert.deepEqual(seen, ["bbb222"]); // reported once
});

test("offline at boot: the first answer becomes the page's build, and errors are quiet", async () => {
  let n = 0;
  const seen = [];
  const w = watchBuild({ fetchBuild: async () => { if (n++ === 0) throw new Error("offline"); return { hash: "aaa111" }; }, onNew: (h) => seen.push(h), timers, doc: fakeDoc() });
  await w.first;
  await w.check();
  await w.check();
  assert.deepEqual(seen, []);
});

test("a host with no stamp (empty JSON) never reports a new build", async () => {
  const seen = [];
  const w = watchBuild({ fetchBuild: async () => ({}), onNew: (h) => seen.push(h), timers, doc: fakeDoc() });
  await w.first;
  await w.check();
  assert.deepEqual(seen, []);
});
