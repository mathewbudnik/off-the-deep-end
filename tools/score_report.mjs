// Is the score fair? (docs/2026-11-16-score-and-board-design.md). Plays bot runs at three skill levels plus two exploit builds and prints:
//   - per profile: depth reached, score spread, and how much of it is progress / combat / mastery;
//   - score by how far the run got (death on depth 1..5, death at the boss, clear, endless), and how often a run that got one band
//     further outscores one that did not (should be high, but not 100%: a great shallow run may beat a poor deeper one);
//   - the exploit builds: a stall build (no damage items, so it kites the boss) and a dodge build (dash and defence only, few kills).
//   node tools/score_report.mjs [days=14] [seeds=2]
import { simulateRun, SKILL, SKILL_DRAFT } from "../src/harness.js";
import { FINAL_TIER } from "../src/waves.js";

const DAYS = Number(process.argv[2] ?? 14), SEEDS = Number(process.argv[3] ?? 2);
const days = Array.from({ length: DAYS }, (_, i) => new Date(Date.UTC(2026, 9, 1 + i)).toISOString().slice(0, 10));
const PROFILES = {
  ace: { strat: SKILL_DRAFT.ace, opts: { tells: true, react: SKILL.ace } },
  gamer: { strat: SKILL_DRAFT.gamer, opts: { tells: true, react: SKILL.gamer } },
  casual: { strat: SKILL_DRAFT.casual, opts: { tells: true, react: SKILL.casual } },
  // Exploit builds: they only ever take defence and mobility cards, so their damage stays at the base gun. A turtle at gamer skill kites;
  // a dodger at ace skill pushes deep on dashes with few kills.
  stall: { strat: "turtle", opts: { tells: true, react: SKILL.gamer, strategy: turtle(["beefcake-gland", "healer-drone", "immortal-meat-pact", "fizzy-legs"]) } },
  dodge: { strat: "turtle", opts: { tells: true, react: SKILL.ace, strategy: turtle(["fizzy-legs", "bubble-bladder", "cheetah-glands", "slip-wake", "beefcake-gland"]) } },
};
function turtle(wants) {
  const take = (offers, owned) => wants.find((id) => offers.includes(id) && (owned.get(id) || 0) < 3) ?? null;
  return { draft: (day) => take(day.draft, new Map()) ?? day.draft[2], reel: take, pod: take };
}

const band = (r) => (r.endless ? `endless` : r.cleared ? "clear" : r.tierReached >= FINAL_TIER ? "boss" : `d${r.tierReached}`);
const BANDS = ["d1", "d2", "d3", "d4", "d5", "boss", "clear", "endless"];
const q = (xs, p) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : 0; };
const pct = (x) => `${Math.round(x * 100)}%`;

const runs = {};
for (const [name, { strat, opts }] of Object.entries(PROFILES)) {
  runs[name] = [];
  for (const key of days) for (let seed = 1; seed <= SEEDS; seed++) {
    let game;
    simulateRun(key, strat, seed, { ...opts, owned: opts.owned ? new Map(opts.owned) : undefined, onGame: (g) => { game = g; } });
    const r = game.result;
    const endless = (r.endless?.tier ?? 0) > FINAL_TIER;
    runs[name].push({ ...r.score, band: band({ ...r, endless }), kills: r.stats.kills, bossTime: game.world.score.bossTime });
  }
}

console.log(`score report: ${DAYS} days x ${SEEDS} seeds per profile\n`);
console.log("profile   runs  clear  score p10 / p50 / p90        progress combat mastery (median shares)  best x");
for (const [name, rs] of Object.entries(runs)) {
  const tot = rs.map((r) => r.total), share = (k) => pct(q(rs.map((r) => r[k] / Math.max(1, r.total)), 0.5));
  console.log(`${name.padEnd(9)} ${String(rs.length).padStart(4)}  ${pct(rs.filter((r) => r.band === "clear" || r.band === "endless").length / rs.length).padStart(5)}  `
    + `${String(q(tot, 0.1)).padStart(6)} / ${String(q(tot, 0.5)).padStart(6)} / ${String(q(tot, 0.9)).padStart(6)}        ${share("progress").padStart(4)}    ${share("combat").padStart(4)}   ${share("mastery").padStart(4)}            x${q(rs.map((r) => r.bestMultiplier), 0.5)}`);
}

const fair = [...runs.ace, ...runs.gamer, ...runs.casual];
console.log("\nby how far the run got (ace + gamer + casual)");
const by = Object.fromEntries(BANDS.map((b) => [b, fair.filter((r) => r.band === b).map((r) => r.total)]));
for (const b of BANDS) if (by[b].length) console.log(`  ${b.padEnd(8)} n=${String(by[b].length).padStart(3)}  p10 ${String(q(by[b], 0.1)).padStart(6)}  median ${String(q(by[b], 0.5)).padStart(6)}  p90 ${String(q(by[b], 0.9)).padStart(6)}`);
console.log("\nP(a run one band further outscores one that stopped earlier)");
const present = BANDS.filter((b) => by[b].length);
for (let i = 0; i + 1 < present.length; i++) {
  const lo = by[present[i]], hi = by[present[i + 1]];
  let wins = 0; for (const a of hi) for (const b of lo) if (a > b) wins++;
  console.log(`  ${present[i + 1]} over ${present[i]}: ${pct(wins / (hi.length * lo.length))}`);
}

console.log("\nexploit builds against fair runs that ended in the same band");
for (const name of ["stall", "dodge"]) {
  const rs = runs[name];
  const rows = BANDS.filter((b) => rs.some((r) => r.band === b) && by[b].length).map((b) => {
    const mine = rs.filter((r) => r.band === b);
    return `${b} ${q(mine.map((r) => r.total), 0.5)} vs ${q(by[b], 0.5)} (kills ${q(mine.map((r) => r.kills), 0.5)} vs ${q(fair.filter((r) => r.band === b).map((r) => r.kills), 0.5)})`;
  });
  console.log(`  ${name}: ${rows.join(" · ")}`);
}
