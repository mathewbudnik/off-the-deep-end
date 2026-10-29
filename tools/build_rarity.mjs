// Builds the simulated rarity tables: data/rarity/<key>.json, one per day.
//   node tools/build_rarity.mjs [--from YYYY-MM-DD] [--days 60] [--runs 600]
// Seeds 0..runs-1 cycle the synergy, firstCard and random bots; the same arguments always write the same tables.
import { mkdirSync, writeFileSync } from "node:fs";
import { simulateRun } from "../src/harness.js";
import { buildTable } from "../src/rarity.js";
import { dayKey } from "../src/rng.js";
import { nextKey } from "../src/journey.js";

const args = process.argv.slice(2);
const opt = (name, fallback) => { const i = args.indexOf("--" + name); return i >= 0 ? args[i + 1] : fallback; };
const days = Number(opt("days", 60)), runs = Number(opt("runs", 600));
let key = opt("from", dayKey(new Date()));
const STRATS = ["synergy", "firstCard", "random"];

mkdirSync("data/rarity", { recursive: true });
for (let d = 0; d < days; d++, key = nextKey(key)) {
  const t0 = Date.now();
  const list = Array.from({ length: runs }, (_, s) => simulateRun(key, STRATS[s % 3], s));
  const table = buildTable(key, list);
  writeFileSync(`data/rarity/${key}.json`, JSON.stringify(table));
  console.log(`${key}: ${runs} runs, ${Object.keys(table.builds).length} builds, ${Object.keys(table.reactions).length} reactions, ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}
