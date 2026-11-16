// The page swallows every drag (index.html touch-action:none, main.js touchmove) so the game never scrolls or bounces.
// A screen that scrolls must opt back in with dl-scroll (vertical) or dl-scroll-x (sideways). Gemini's screens forgot (Mathew
// 2026-11-15: the pause items, the personnel file and the records could not be scrolled on a phone). This scan holds it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const UI = new URL("../src/ui/", import.meta.url);
const SCROLLS = /overflow(-x|-y)?:\s*auto/;

test("every element that scrolls in src/ui opts in to touch scrolling", () => {
  const missing = [];
  for (const f of readdirSync(UI).filter((n) => n.endsWith(".js"))) {
    const src = readFileSync(new URL(f, UI), "utf8");
    src.split("\n").forEach((line, i) => {
      if (!SCROLLS.test(line)) return;
      const css = /^\s*\.([\w-]+)\s*\{/.exec(line); // a CSS rule: its class must be created alongside dl-scroll somewhere in the file
      if (css) {
        if (css[1].startsWith("dl-") || new RegExp(`["' ]${css[1]} dl-scroll|dl-scroll ${css[1]}|"${css[1]}[^"]* dl-scroll`).test(src)) return;
        if (css[1] === "dl-draft") return; // main.js SCROLLERS names it
      } else if (/dl-scroll/.test(line)) return; // an inline style on an element made with dl-scroll
      if (/^html\.dl-large/.test(line.trim())) return; // large text only re-allows a sheet that already opts in
      missing.push(`${f}:${i + 1}`);
    });
  }
  assert.deepEqual(missing, [], "these scroll but swallow the drag on a phone");
});

test("main.js lets drags through inside both scroll classes, and index.html sets their touch-action", () => {
  const main = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const scrollers = /const SCROLLERS = "([^"]+)"/.exec(main)[1];
  for (const c of [".dl-scroll", ".dl-scroll-x", ".dl-draft", ".rp-sheet"]) assert.ok(scrollers.split(/,\s*/).includes(c), c);
  assert.match(html, /\.dl-scroll-x \{ touch-action: pan-x;/);
});
