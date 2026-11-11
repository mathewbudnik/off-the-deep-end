// How often the bots earn each single-dive feat (career design §3.2: a feat should be rare but reachable).
//   node tools/feat_rates.mjs [days=90]
// Runs the synergy, firstCard and random bots over `days` days x 2 seeds and prints each feat's rate per strategy.
import { simulateRun } from "../src/harness.js";
import { FEATS, featsFor } from "../src/feats.js";
import { dayKey } from "../src/rng.js";

const days = Number(process.argv[2] ?? 90);
const single = FEATS.filter((f) => !/^(regular|fixture|archivist|strain-)/.test(f.id));
const out = {};
for (const strat of ["synergy", "firstCard", "random"]) {
  const count = Object.fromEntries(single.map((f) => [f.id, 0]));
  let n = 0;
  for (const seed of [1, 2]) for (let i = 0; i < days; i++) {
    let result = null;
    simulateRun(dayKey(new Date(2026, 6, 1 + i)), strat, seed, { onGame: (g) => { const step = g.step.bind(g); g.step = (...a) => { const r = step(...a); result = g.result ?? result; return r; }; } });
    n++;
    for (const id of featsFor(result)) if (id in count) count[id]++;
  }
  out[strat] = Object.fromEntries(Object.entries(count).map(([id, c]) => [id, (100 * c / n).toFixed(1) + "%"]));
}
console.table(out);
