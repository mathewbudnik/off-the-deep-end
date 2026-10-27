// Checks the no-dud rule over 365 consecutive local days starting 2026-01-01.
// Usage: node tools/compare-days.mjs
import { AUGMENTS } from "../src/augments.js";
import { buildDay } from "../src/daily.js";
import { dayKey } from "../src/rng.js";
import { reachableReactions } from "../src/reactions.js";

const DAYS = 365;
const start = new Date(2026, 0, 1);

let dud = 0;
let rerolled = 0;
let reactionSum = 0;

for (let i = 0; i < DAYS; i++) {
  const key = dayKey(new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
  const day = buildDay(key);
  const reach = reachableReactions(AUGMENTS.map((a) => a.id));
  if (day.seedKey !== key) rerolled++;
  if (reach < 2) dud++;
  reactionSum += reach;
}

console.log(`days checked: ${DAYS}`);
console.log(`dud days: ${dud}`);
console.log(`rerolled days: ${rerolled}`);
console.log(`avg reachable reactions: ${(reactionSum / DAYS).toFixed(1)}`);
