// One word for a stage of the run, everywhere the player reads it: "Tier" (Mathew 2026-11-02; it used to switch from
// FLOOR to Tier after the boss). Code names may say floor; strings the player sees may not. Flavour lines about a
// literal floor ("the floor plan") are fine: they never put a number after it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const files = ["src/main.js", "src/render/draw.js", "src/tutorial.js", ...readdirSync("src/ui").map((f) => `src/ui/${f}`)];

test("no player-facing string calls a stage of the run a floor", () => {
  for (const f of files) {
    const lines = readFileSync(f, "utf8").split("\n");
    lines.forEach((line, i) => {
      if (/\bflavor:/.test(line)) return; // flavour lines may mention a literal floor
      const code = line.replace(/\/\/.*$/, "").replace(/Math\.floor/g, "");
      const strings = code.match(/(["'`])(?:\\.|(?!\1).)*\1/g) ?? [];
      for (const s of strings) {
        assert.doesNotMatch(s, /\bFLOOR\b|\bFloor\b|\b(every|between|per|each) floors?\b|\bfloors? survived\b/, `${f}:${i + 1} ${s}`);
      }
    });
  }
});
