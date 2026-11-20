// The daily rule's balance gates (docs/2026-11-16-daily-rule-design.md §4). Plays the same days and seeds with no rule and under each
// rule in the pool, at three skill levels, and checks each rule against the no-rule baseline:
//   - score spread: the median score (ace + gamer + casual) stays within 0.6x-1.6x of the no-rule median;
//   - clear rate: the ace bot's clear rate stays within 15 points of the no-rule rate;
//   - depth beats exploits: a run that got one band further outscores one that stopped earlier in 90%+ of match-ups.
// (The 10-seed benchmark gate is in tests/rules.test.js.) Never loosen a bound to fit a rule (CLAUDE.md): change the rule or drop it.
//   node tools/rule_report.mjs [days=7] [seeds=2] [rule ids, comma-separated; default the whole pool]
import { simulateRun, SKILL, SKILL_DRAFT } from "../src/harness.js";
import { FINAL_TIER } from "../src/waves.js";
import { breakdown } from "../src/score.js";
import { POOL, RULES } from "../src/rules.js";

const DAYS = Number(process.argv[2] ?? 7), SEEDS = Number(process.argv[3] ?? 2);
const days = Array.from({ length: DAYS }, (_, i) => new Date(Date.UTC(2026, 9, 1 + i)).toISOString().slice(0, 10));
const PROFILES = {
  ace: { strat: SKILL_DRAFT.ace, opts: { tells: true, react: SKILL.ace } },
  gamer: { strat: SKILL_DRAFT.gamer, opts: { tells: true, react: SKILL.gamer } },
  casual: { strat: SKILL_DRAFT.casual, opts: { tells: true, react: SKILL.casual } },
};
export const GATES = Object.freeze({ scoreLo: 0.6, scoreHi: 1.6, clearPts: 15, depthWins: 0.9 });
const BANDS = ["d1", "d2", "d3", "d4", "d5", "boss", "clear", "endless"];
const band = (r) => ((r.endless?.tier ?? 0) > FINAL_TIER ? "endless" : r.cleared ? "clear" : r.tierReached >= FINAL_TIER ? "boss" : `d${r.tierReached}`);
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : 0; };

function play(rule) {
  const out = { ace: [], all: [] };
  for (const [name, { strat, opts }] of Object.entries(PROFILES)) for (const key of days) for (let seed = 1; seed <= SEEDS; seed++) {
    let game, run;
    try {
      simulateRun(key, strat, seed, { ...opts, rule, onGame: (g) => { game = g; } });
      const r = game.result;
      run = { total: r.score.total, band: BANDS.indexOf(band(r)), clear: !!r.cleared };
    } catch { // the harness gave up (1e6 steps): an endless boss a sustain build can neither kill nor die to (ROADMAP 4.2, open). Scored where it stood.
      run = { total: breakdown(game.world).total, band: BANDS.indexOf("endless"), clear: true, stall: true };
    }
    out.all.push(run); if (name === "ace") out.ace.push(run);
  }
  return out;
}

// Of every pair of runs in different bands, the share where the deeper run scored more.
function depthWins(runs) {
  let wins = 0, n = 0;
  for (const a of runs) for (const b of runs) if (a.band > b.band) { n++; if (a.total > b.total) wins++; }
  return n ? wins / n : 1;
}

const summary = (runs) => ({ stalls: runs.all.filter((r) => r.stall).length, median: median(runs.all.map((r) => r.total)), aceClear: runs.ace.filter((r) => r.clear).length / runs.ace.length, depth: depthWins(runs.all) });

const base = summary(play(null));
console.log(`rule report: ${DAYS} days x ${SEEDS} seeds x 3 profiles per rule\n`);
console.log("rule         median score  x base   ace clear  (pts)   depth wins  gates");
const line = (name, s, gates) => console.log(`${name.padEnd(12)} ${String(s.median).padStart(12)}  ${(s.median / base.median).toFixed(2).padStart(6)}   ${(s.aceClear * 100).toFixed(0).padStart(8)}%  ${((s.aceClear - base.aceClear) * 100).toFixed(0).padStart(5)}   ${(s.depth * 100).toFixed(0).padStart(9)}%  ${gates}${s.stalls ? ` (${s.stalls} endless stall${s.stalls > 1 ? "s" : ""})` : ""}`);
line("(none)", base, base.depth >= GATES.depthWins ? "baseline" : "baseline, depth below 90%");
let failed = 0;
for (const id of process.argv[4] ? process.argv[4].split(",") : POOL) {
  const s = summary(play(id)), ratio = s.median / base.median, fails = [];
  if (ratio < GATES.scoreLo || ratio > GATES.scoreHi) fails.push("score");
  if (Math.abs(s.aceClear - base.aceClear) * 100 > GATES.clearPts) fails.push("clear");
  if (s.depth < GATES.depthWins) fails.push("depth");
  if (fails.length) failed++;
  line(RULES[id].name, s, fails.length ? "FAIL " + fails.join(", ") : "pass");
}
console.log(failed ? `\n${failed} rule(s) fail a gate: change the rule or leave it out of the pool.` : "\nALL RULES PASS");
process.exitCode = failed ? 1 : 0;
