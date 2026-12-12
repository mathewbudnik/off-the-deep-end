// Counting the loop (viral loop V9): the device side. Each count goes once a day; a link's first dive and a next-day return are read
// from the device's own history.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { COUNT_KINDS, validCount, prevDay, linkSource, createCounter } from "../src/counts.js";

const memStore = () => { const m = new Map(); return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
const counter = (store, today = "2026-11-16") => { const sent = []; return { sent, c: createCounter({ send: (kind, src) => sent.push(`${kind}:${src}`), store, today }) }; };

test("the kinds: shares, opens, link dives, dives and returns, nothing else", () => {
  assert.deepEqual(Object.keys(COUNT_KINDS), ["share", "open", "link_dive", "dive", "return", "orient", "depth", "end", "again"]);
  assert.ok(validCount("share", "dare") && validCount("dive") && validCount("open", "watch"));
  for (const [k, s] of [["share", ""], ["dive", "r"], ["nope", ""], ["toString", ""], ["open", "mine"]]) assert.equal(validCount(k, s), false, `${k}:${s}`);
});

test("prevDay steps back one calendar day, over months and years", () => {
  assert.equal(prevDay("2026-11-16"), "2026-11-15");
  assert.equal(prevDay("2026-12-01"), "2026-11-30");
  assert.equal(prevDay("2027-01-01"), "2026-12-31");
  assert.equal(prevDay("2028-03-01"), "2028-02-29");
});

test("linkSource names the link that opened the page; your own replay is not a link", () => {
  const p = (q) => new URLSearchParams(q);
  assert.equal(linkSource(p("r=abc")), "r");
  assert.equal(linkSource(p("lab=K7Q2PX")), "lab");
  assert.equal(linkSource(p("watch=abc")), "watch");
  assert.equal(linkSource(p("watch=mine")), null);
  assert.equal(linkSource(p("")), null);
  assert.equal(linkSource(p("practice=2026-10-01")), null);
});

test("a device counts each kind once a day, across reloads; a new day counts again", () => {
  const store = memStore();
  const a = counter(store);
  assert.equal(a.c.count("share", "dare"), true);
  assert.equal(a.c.count("share", "dare"), false);
  assert.equal(a.c.count("share", "clip"), true);
  assert.equal(a.c.count("share", "tweet"), false, "unknown kinds are never sent");
  const b = counter(store); // a reload
  b.c.count("share", "dare");
  assert.deepEqual([...a.sent, ...b.sent], ["share:dare", "share:clip"]);
  const c = counter(store, "2026-11-17");
  c.c.count("share", "dare");
  assert.deepEqual(c.sent, ["share:dare"]);
});

test("a dive counts; a dive the day after a dive is a return", () => {
  const { sent, c } = counter(memStore());
  c.dived([{ key: "2026-11-14" }]);
  assert.deepEqual(sent, ["dive:"], "two days ago is not a next-day return");
  const r = counter(memStore());
  r.c.dived([{ key: "2026-11-14" }, { key: "2026-11-15" }]);
  assert.deepEqual(r.sent, ["dive:", "return:"]);
});

test("a link's first dive: counted once, only for a device's first dive ever, even days after the link", () => {
  const store = memStore();
  const open = counter(store, "2026-11-15");
  open.c.arrived("lab");
  open.c.arrived("lab");
  assert.deepEqual(open.sent, ["open:lab"]);
  const later = counter(store, "2026-11-16"); // came back the next day and dived for the first time
  later.c.arrived("r"); // another link first: the first link is the one that brought them
  later.c.dived([]);
  assert.deepEqual(later.sent, ["open:r", "dive:", "link_dive:lab"]);
  const again = counter(store, "2026-11-17");
  again.c.dived([{ key: "2026-11-16" }]);
  assert.deepEqual(again.sent, ["dive:", "return:"], "not a second link dive");

  const vet = counter(memStore());
  vet.c.arrived("r");
  vet.c.dived([{ key: "2026-11-01" }]);
  assert.deepEqual(vet.sent, ["open:r", "dive:"], "a veteran opening a dare is an open, not a link dive");
});

test("no store, a throwing store or a throwing send never breaks the game", () => {
  const throwing = { getItem() { throw new Error("x"); }, setItem() { throw new Error("x"); }, removeItem() { throw new Error("x"); } };
  for (const store of [null, throwing]) {
    const c = createCounter({ send() { throw new Error("offline"); }, store, today: "2026-11-16" });
    assert.doesNotThrow(() => { c.arrived("r"); c.dived([]); c.count("share", "dare"); });
    assert.equal(c.count("share", "dare"), false, "memory still dedupes");
  }
});

test("main.js counts at the right moments, and never in a practice, the tank or a dev page", () => {
  const src = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
  assert.match(src, /const counter = BOARD_URL && !sim && !dev && !practice && !tutorial \? createCounter\(/);
  assert.match(src, /fetch\(BOARD_URL \+ "\/counts", \{ method: "POST"/);
  assert.match(src, /if \(linkSource\(params\)\) counter\?\.arrived\(linkSource\(params\)\);/);
  assert.match(src, /if \(!boardPractice\) counter\?\.dived\(lab\.history\(\)\); game\.dive\(\)/);
  assert.match(src, /if \(sent\(out\)\) counter\?\.count\("share", "dare"\)/);
  assert.match(src, /if \(sent\(how\)\) counter\?\.count\("share", "invite"\)/);
  assert.match(src, /onSent: \(\) => counter\?\.count\("share", "clip"\)/);
  const clip = readFileSync(new URL("../src/ui/clip.js", import.meta.url), "utf8");
  assert.match(clip, /const save = \(\) => \{ download\(file\); onSent\?\.\(\); \};/);
  assert.match(clip, /navigator\.share\(\{ files: \[file\], text \}\)\.then\(\(\) => onSent\?\.\(\), \(\) => \{\}\)/);
});

test("the sim never counts", () => {
  for (const f of ["world.js", "game.js"]) assert.doesNotMatch(readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8"), /counts\.js|createCounter/);
});
