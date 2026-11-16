import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

// Polish P9: one player-facing word per thing. Items are "items"; "mutation" is retired from what the player reads (a stage of
// the run is a "Tier", Mathew 2026-11-02, held by tier-words.test.js). Code keys stay ("mutations" tab, kind "mutation"), so only
// sentence-like literals are checked: ones with a space, or an all-caps word.
const literals = (src) => [...src.matchAll(/"([^"\n]*)"|`([^`]*)`|'([^'\n]*)'/g)].map((m) => (m[1] ?? m[2] ?? m[3]).replace(/\$\{[^}]*\}/g, " "));
const sentence = (s) => /\s/.test(s.trim()) || /\b[A-Z]{4,}\b/.test(s);

test("no screen calls an item a mutation", () => {
  const dir = new URL("../src/ui/", import.meta.url);
  const hits = [];
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".js"))) {
    const src = readFileSync(new URL(f, dir), "utf8").split("\n").filter((l) => !/^\s*(\/\/|\*)/.test(l)).join("\n").replace(/\/\/[^\n"`']*$/gm, "");
    for (const s of literals(src).filter(sentence)) {
      if (/\bmutations?\b/i.test(s)) hits.push(`${f}: ${s.trim()}`);
    }
  }
  assert.deepEqual(hits, []);
});

test("the small copy fixes stay fixed", async () => {
  const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
  assert.doesNotMatch(read("../src/ui/dispensary.js"), /DOUBLE-CLICK/, "phones tap");
  const { careerModel } = await import("../src/ui/career.js");
  const m = careerModel({ level: 1, into: 0, need: 100, title: null, titles: [], suits: [], suit: "mint", feats: {} }, [{ key: "2026-01-01", tierReached: 2 }], "0427");
  assert.equal(Object.fromEntries(m.stats)["Longest streak"], "1 day");
  assert.match(read("../src/dev.js"), /\.dl-devbtn\{position:fixed;top:46%;left:0;/, "the DEV tab sits mid-left, off the archive's back button");
});

test("the item file's element chip never abbreviates nanites to NAN", async () => {
  const src = (await import("node:fs")).readFileSync(new URL("../src/ui/dispensary.js", import.meta.url), "utf8");
  assert.match(src, /nanites: "NANO"/);
  assert.doesNotMatch(src, /el\.slice\(0, 3\)\.toUpperCase\(\)/);
});
