// Boss kill rate by player skill (Mathew 2026-11-15: bosses must be a skill check; the instant-reaction bot can't judge that).
// For each strain: of the runs that reach the boss floor, how many kill it, at each reaction time in SKILL. The synergy bot reads
// every boss's tells (opts.tells) and answers each one only after its reaction time; it drafts as SKILL_DRAFT says.
//   node tools/boss_skill.mjs [days=28] [seeds=2] [skill=ace,gamer,casual]
import { simulateRun, SKILL, SKILL_DRAFT } from "../src/harness.js";
import { bossForDay } from "../src/bosses.js";
import { FINAL_TIER } from "../src/waves.js";

const [days = 28, seeds = 2, only] = process.argv.slice(2);
const skills = only ? only.split(",") : Object.keys(SKILL);
const keys = Array.from({ length: Number(days) }, (_, i) => new Date(Date.UTC(2026, 10, 2) + i * 864e5).toISOString().slice(0, 10));

for (const skill of skills) {
  const by = {};
  for (const key of keys) for (let seed = 1; seed <= Number(seeds); seed++) {
    const r = simulateRun(key, SKILL_DRAFT[skill], seed, { tells: true, react: SKILL[skill] });
    if (r.tierReached < FINAL_TIER) continue;
    const b = (by[bossForDay(key)] ??= { reached: 0, killed: 0 });
    b.reached++;
    if (r.cleared) b.killed++;
  }
  const all = Object.values(by).reduce((s, b) => ({ reached: s.reached + b.reached, killed: s.killed + b.killed }), { reached: 0, killed: 0 });
  const pct = (b) => `${Math.round((100 * b.killed) / Math.max(1, b.reached))}% (${b.killed}/${b.reached})`;
  console.log(`${skill} (react ${SKILL[skill]} s, ${SKILL_DRAFT[skill]} picks): all ${pct(all)} · ` + Object.entries(by).sort().map(([id, b]) => `${id} ${pct(b)}`).join(" · "));
}
