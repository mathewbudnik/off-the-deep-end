// The sim is every file reachable from src/game.js through static relative imports.
import { readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

const IMPORT_RE = /(?:^|\n)\s*(?:import|export)\s[^;'"]*?from\s*["'](\.[^"']+)["']|(?:^|\n)\s*import\s*["'](\.[^"']+)["']/g;

export function simFiles(root) {
  const base = resolve(root);
  const seen = new Set();
  const stack = [resolve(base, "src/game.js")];
  while (stack.length) {
    const file = stack.pop();
    if (seen.has(file)) continue;
    seen.add(file);
    const src = readFileSync(file, "utf8");
    for (const m of src.matchAll(IMPORT_RE)) {
      stack.push(resolve(dirname(file), m[1] || m[2]));
    }
  }
  return [...seen].map((f) => relative(base, f).split("\\").join("/")).sort();
}
