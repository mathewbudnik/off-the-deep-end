import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { cutTo, clearCut } from "../src/ui/cut.js";
import { PALETTE } from "../src/render/palette.js";

beforeEach(() => clearCut());

function fakeDoc() {
  const kids = [];
  return { kids, body: { appendChild: (e) => kids.push(e) },
    createElement: () => ({ style: {}, removed: false, remove() { this.removed = true; const i = kids.indexOf(this); if (i >= 0) kids.splice(i, 1); } }) };
}
const fakeWin = () => Object.assign(new EventTarget(), { timers: [], setTimeout(fn, ms) { this.timers.push({ fn, ms }); return this.timers.length; } });

test("cutTo covers the screen in ink, then navigates after ms", () => {
  const doc = fakeDoc(), win = fakeWin(); let went = 0;
  cutTo(() => went++, { doc, win, ms: 250, reduced: false });
  assert.equal(doc.kids.length, 1);
  const o = doc.kids[0];
  assert.equal(o.style.background, PALETTE.ink);
  assert.equal(o.style.position, "fixed");
  assert.match(o.style.transition, /250ms/);
  assert.equal(went, 0);
  const nav = win.timers.find((t) => t.ms === 250);
  nav.fn();
  assert.equal(went, 1);
  assert.equal(o.style.opacity, "1");
});

test("reduced motion cuts instantly: opaque at once, no transition, navigates now", () => {
  const doc = fakeDoc(), win = fakeWin(); let went = 0;
  cutTo(() => went++, { doc, win, ms: 250, reduced: true });
  assert.equal(went, 1);
  assert.equal(doc.kids[0].style.opacity, "1");
  assert.ok(!doc.kids[0].style.transition);
});

test("a second cut while one is under way does not stack or navigate twice", () => {
  const doc = fakeDoc(), win = fakeWin(); let went = 0;
  cutTo(() => went++, { doc, win, ms: 250, reduced: false });
  cutTo(() => went++, { doc, win, ms: 250, reduced: false });
  assert.equal(doc.kids.length, 1);
  win.timers.forEach((t) => t.fn());
  assert.equal(went, 1);
});

test("pageshow with persisted removes the overlay; a fresh pageshow does not", () => {
  const doc = fakeDoc(), win = fakeWin();
  cutTo(() => {}, { doc, win, ms: 250, reduced: false });
  win.dispatchEvent(Object.assign(new Event("pageshow"), { persisted: false }));
  assert.equal(doc.kids.length, 1);
  win.dispatchEvent(Object.assign(new Event("pageshow"), { persisted: true }));
  assert.equal(doc.kids.length, 0);
});

test("if navigation never happens the overlay is removed after a grace period", () => {
  const doc = fakeDoc(), win = fakeWin();
  cutTo(() => {}, { doc, win, ms: 250, reduced: false });
  assert.ok(win.timers.some((t) => t.ms === 250 + 7000), "7 s grace after the cut");
  win.timers.find((t) => t.ms > 250).fn();
  assert.equal(doc.kids.length, 0);
});

test("a throwing navigation still clears the overlay", () => {
  const doc = fakeDoc(), win = fakeWin();
  cutTo(() => { throw new Error("blocked"); }, { doc, win, ms: 250, reduced: true });
  assert.equal(doc.kids.length, 0);
});

test("clearCut is safe with nothing showing", () => { clearCut(); });

test("the page loader starts on the same ink the cut fades to", async () => {
  const { readFileSync } = await import("node:fs");
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const loader = html.match(/<div id="dl-loader"[^>]*>/)[0];
  assert.ok(loader.toLowerCase().includes(`background:${PALETTE.ink.toLowerCase()}`));
});
