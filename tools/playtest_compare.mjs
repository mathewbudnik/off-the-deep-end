// tools/playtest_compare.mjs
// Diffs two playtest summaries written by tools/playtest_report.mjs (the .json next to each report) and prints a markdown change report.
//
//   node tools/playtest_compare.mjs <before.json> <after.json> [--out <path>] [--top N]
//
// Ids that exist on one side only (augments or reactions renamed or cut by a rework) are listed, not diffed.
// Numbers are shown as before -> after (delta); rates are in percentage points.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : null; };
const outPath = opt("--out"), TOP = Number(opt("--top") ?? 12);
if (args.length !== 2) { console.error("usage: node tools/playtest_compare.mjs <before.json> <after.json> [--out <path>] [--top N]"); process.exit(1); }
const [A, B] = args.map((f) => JSON.parse(readFileSync(resolve(f), "utf8")));

const L = [];
const P = (...s) => L.push(...s);
const row = (cells) => `| ${cells.join(" | ")} |`;
const table = (head, rows) => [row(head), row(head.map(() => "---")), ...rows.map(row)].join("\n");
const ok = (x) => typeof x === "number" && Number.isFinite(x);
const pct = (x) => (ok(x) ? `${Math.round(x * 100)}%` : "–");
const n1 = (x) => (ok(x) ? (Math.round(x * 10) / 10).toString() : "–");
const sign = (d, f) => (d > 0 ? "+" : "") + f(d);
// before -> after (delta); kind "rate" shows percentages and a delta in points
function cmp(a, b, kind = "num") {
  const show = kind === "rate" ? pct : n1;
  if (!ok(a) || !ok(b)) return `${show(a)} -> ${show(b)}`;
  const d = b - a;
  const ds = kind === "rate" ? sign(Math.round(d * 100), String) + " pts" : sign(d, n1);
  return Math.abs(d) < 1e-9 ? show(b) : `${show(a)} -> ${show(b)} (${ds})`;
}
const both = (a = {}, b = {}) => ({ shared: Object.keys(b).filter((k) => k in a), gone: Object.keys(a).filter((k) => !(k in b)), added: Object.keys(b).filter((k) => !(k in a)) });

P(`# Playtest comparison`, "",
  `- before: ${A.date} ${A.commit ?? "?"} (${A.runs} runs${A.quick ? ", quick" : ""}${A.harnessBot ? ", harness bot" : ""})`,
  `- after: ${B.date} ${B.commit ?? "?"} (${B.runs} runs${B.quick ? ", quick" : ""}${B.harnessBot ? ", harness bot" : ""})`, "");
if (A.quick !== B.quick || A.harnessBot !== B.harnessBot) P("**Warning:** the two runs used different settings (quick or bot), so differences are partly the setup.", "");

P("## Baseline", "");
const bs = both(A.baseline, B.baseline);
P(table(["strategy", "clear", "mean floor", "deaths F1-F6 before", "deaths F1-F6 after", "median clear s", "healed/min", "lost/min"],
  bs.shared.map((s) => { const a = A.baseline[s], b = B.baseline[s]; return [s, cmp(a.clear, b.clear, "rate"), cmp(a.meanFloor, b.meanFloor), a.deaths.join("/"), b.deaths.join("/"), cmp(a.medianClearS, b.medianClearS), cmp(a.healPerMin, b.healPerMin), cmp(a.hurtPerMin, b.hurtPerMin)]; })), "");
P(table(["strategy", "dart", "hook", "ally", "reaction"],
  bs.shared.map((s) => [s, ...["dart", "hook", "ally", "reaction"].map((k) => cmp(A.baseline[s].share[k], B.baseline[s].share[k], "rate"))])), "");

P("## Boss", "");
P(table(["strain", "reached", "killed", "median TTK s", "deaths on F6"],
  both(A.boss, B.boss).shared.map((k) => { const a = A.boss[k], b = B.boss[k]; return [k, cmp(a.reached, b.reached), cmp(a.killed, b.killed, "rate"), cmp(a.medianTTK, b.medianTTK), cmp(a.diedOnF6, b.diedOnF6)]; })), "");

function movers(title, a, b, extra = () => []) {
  const s = both(a, b);
  P(`## ${title}`, "");
  const moved = s.shared.map((k) => ({ k, d: (b[k].clear ?? 0) - (a[k].clear ?? 0) })).sort((x, y) => Math.abs(y.d) - Math.abs(x.d)).slice(0, TOP).filter((x) => Math.abs(x.d) > 1e-9);
  P(moved.length ? table(["id", "clear", "mean floor", ...extra().map((e) => e[0])], moved.map(({ k }) => [k, cmp(a[k].clear, b[k].clear, "rate"), cmp(a[k].meanFloor, b[k].meanFloor), ...extra().map((e) => e[1](a[k], b[k]))])) : "No clear-rate changes.", "");
  if (s.gone.length) P(`Only before: ${s.gone.join(", ")}`, "");
  if (s.added.length) P(`Only after: ${s.added.join(", ")}`, "");
  const spread = (o) => { const v = Object.values(o).map((x) => x.clear).filter(ok); return v.length ? Math.max(...v) - Math.min(...v) : NaN; };
  P(`Spread of clear rates (best minus worst): ${pct(spread(a))} -> ${pct(spread(b))}.`, "");
}
movers(`First picks: biggest movers (top ${TOP})`, A.firstPick, B.firstPick);
movers(`Reactions: biggest movers (top ${TOP})`, A.reactions, B.reactions, () => [["own dmg share", (a, b) => cmp(a.ownShare, b.ownShare, "rate")]]);

P("## Events", "");
P(table(["event", "won", "died during", "hearts lost/min", "run clear"],
  both(A.events, B.events).shared.map((k) => { const a = A.events[k], b = B.events[k]; return [k, cmp(a.won, b.won, "rate"), cmp(a.diedDuring, b.diedDuring), cmp(a.hurtPerMin, b.hurtPerMin), cmp(a.runClear, b.runClear, "rate")]; })), "");

P("## Endless", "");
P(table(["build", "endless s min", "endless s max", "max tier", "max enemies"],
  both(A.endless, B.endless).shared.map((k) => { const a = A.endless[k], b = B.endless[k]; return [k, cmp(a.minEndlessS, b.minEndlessS), cmp(a.maxEndlessS, b.maxEndlessS), cmp(a.maxTier, b.maxTier), cmp(a.maxEnemies, b.maxEnemies)]; })), "");

P("## Outliers", "");
for (const k of Object.keys({ ...A.outliers, ...B.outliers })) {
  const id = (x) => x.replace(/ \(.*$/, ""); // match on the label, not its trailing detail (e.g. boss hp)
  const a = A.outliers[k] ?? [], b = B.outliers[k] ?? [], ai = new Set(a.map(id)), bi = new Set(b.map(id));
  const fixed = a.filter((x) => !bi.has(id(x))), fresh = b.filter((x) => !ai.has(id(x)));
  P(`- **${k}:** ${a.length} -> ${b.length}${fresh.length ? `; new: ${fresh.join("; ")}` : ""}${fixed.length ? `; gone: ${fixed.join("; ")}` : ""}`);
}
P("");

const text = L.join("\n");
if (outPath) { mkdirSync(dirname(resolve(outPath)), { recursive: true }); writeFileSync(resolve(outPath), text); console.error("wrote " + resolve(outPath)); }
else process.stdout.write(text);
