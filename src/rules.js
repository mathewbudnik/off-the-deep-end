// The daily rule (docs/2026-11-16-daily-rule-design.md, slice R1): one run-wide rule a day, the same for everyone, like Slay the Spire's
// daily modifiers and Isaac's daily runs. Provisional: each rule joins the pool only after passing the design's §4 balance gates
// (tools/rule_report.mjs). A sim file: ruleForDay is part of buildDay, so a replay rebuilds the rule from its key.
//   RULES                 id -> { id, name, line, ...levers }
//   ruleForDay(key)       the day's rule id, or null (a quiet day, the orientation tank, or any key before the first daily dive)
//   ruleOf(day)           the day's rule object, or null
//   applyRule(plan, rule) a regular floor's wave plan under the rule (world.js; boss waves are never changed)
// Every lever only scales numbers the sim already has; no new randomness beyond the day's draw, rngFor(key, "rule").
import { rngFor } from "./rng.js";

export const RULES = Object.freeze({
  swarm: Object.freeze({ id: "swarm", name: "SWARM", line: "More foes, weaker foes.", spawn: 1.3, hp: 0.7, cap: 1.15 }), // more kills is more score: x2 / x0.5 / x1.5 scored 1.83x a plain day (rule_report 2026-11-19)
  // HEAVY (fewer, tougher foes) is out: kills feed both score and XP, so fewer foes starved the build. x0.5 / x2 and x0.75 / x1.4 both
  // scored 0.11x a plain day and cut ace clears by 14 and 19 points (rule_report 2026-11-19). It needs another lever before it returns.
  longChain: Object.freeze({ id: "longChain", name: "LONG CHAIN", line: "The chain timer is twice as long.", chainTimer: 2 }),
  // The design's "one more item on reel 1" needs a fourth slot the dispenser does not have. A rarer first reel in its place made the
  // day easier, not harder (ace clears +29 points, score 1.69x; rule_report 2026-11-19), so the rule is the cost alone. Provisional.
  noRerolls: Object.freeze({ id: "noRerolls", name: "NO REROLLS", line: "No rerolls today.", rerolls: 0 }),
});
export const POOL = Object.freeze(Object.keys(RULES));

const DAY_MS = 86400000, FIRST_DIVE = Date.UTC(2026, 9, 27); // dive 1, as daily.js diveNumber
export const QUIET_EVERY = 7; // every 7th dive has no rule, so the others read as rules

const diveOf = (key) => Math.round((Date.parse(`${key}T00:00:00Z`) - FIRST_DIVE) / DAY_MS) + 1;
const keyOf = (n) => new Date(FIRST_DIVE + (n - 1) * DAY_MS).toISOString().slice(0, 10);

// A day's draw from the pool, never yesterday's rule. Walked forward from dive 1 so that "yesterday's rule" is always the rule that
// really ran (a draw that only looked at yesterday's raw draw could repeat a rule that was itself redrawn). Memoised: one draw per day.
const memo = [null];
function ruleOfDive(n) {
  for (let i = memo.length; i <= n; i++) {
    if (i % QUIET_EVERY === 0) { memo.push(null); continue; }
    const prev = memo[i - 1], pool = POOL.filter((id) => id !== prev), rng = rngFor(keyOf(i), "rule");
    memo.push(pool[Math.floor(rng() * pool.length)]);
  }
  return memo[n];
}

export function ruleForDay(key) {
  const n = diveOf(key);
  return Number.isFinite(n) && n >= 1 ? ruleOfDive(n) : null;
}

export const ruleOf = (day) => (day?.rule ? RULES[day.rule] ?? null : null);

export function applyRule(plan, rule) {
  if (!rule?.spawn && !rule?.hp) return plan;
  const s = rule.spawn ?? 1;
  return {
    ...plan,
    spawnRate: (t) => plan.spawnRate(t) * s,
    lungerRate: (t) => plan.lungerRate(t) * s,
    hpMult: plan.hpMult * (rule.hp ?? 1),
    cap: Math.round(plan.cap * (rule.cap ?? 1)),
  };
}
