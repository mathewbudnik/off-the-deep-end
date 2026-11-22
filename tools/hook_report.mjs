// tools/hook_report.mjs
// Hook report: how rewarding a run feels, not how hard it is. Plays invincible headless runs (world.bonusMaxHp = 1e9) through the
// real game.js state machine, records a timeline of what a player would notice each frame, and scores it.
// Report only: it never changes game data. It reuses the harness autopilot (src/harness.js) and copies its three pick strategies.
//
//   node tools/hook_report.mjs                  writes docs/playtests/<date>-hook-report.md and .json
//   --days <n>                                  days per strategy (default 30)
//   --date <YYYY-MM-DD>                         the date in the file name and title (default: today, local)
//   --out <path>                                write the .md somewhere else (the .json goes next to it)
//
// Every run: depth 1 through the depth-6 boss, Continue, then ENDLESS_S of endless. All times are fight seconds (world.t: cues and picks
// freeze it). The output is byte-identical across two runs of the same commit and arguments (no wall time, no commit hash).
//
// Timeline entries { t, kind, ... } (the metric functions below take only these, so tests/hook-report.test.js can feed a fixed one):
//   kill {tier}  crit  level  pick {source}  pod  word {key}  proc {key: "reaction:<id>" | "status:<kind>" | "blast:<kind>"}  enemy {key: type}  layerBreak  hint {key}
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createGame } from "../src/game.js";
import { createStorage } from "../src/storage.js";
import { getAugment } from "../src/augments.js";
import { REACTIONS } from "../src/reactions.js";
import { rngFor } from "../src/rng.js";
import { refreshStats } from "../src/world.js";
import { counterIds, linkedIds } from "../src/offers.js";
import { autopilot } from "../src/harness.js";

export const TARGETS = { cadenceMedian: 4, cadenceLongest: 12, escalation: 1.5 };
export const BURST_N = 3, BURST_WINDOW = 0.5, MERGE = 0.5, NOVELTY_WINDOW = 180;

// ---------- metric functions (pure: timeline in, numbers out) ----------
export const median = (a) => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
export const quant = (a, q) => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };
const at = (tl, kind) => tl.filter((e) => e.kind === kind).map((e) => e.t);

// Times where BURST_N of `times` land within BURST_WINDOW s; the window empties after each burst, so a 6-kill sweep is two bursts.
export function bursts(times, n = BURST_N, win = BURST_WINDOW) {
  const out = [];
  let w = [];
  for (const t of [...times].sort((a, b) => a - b)) {
    w = w.filter((x) => t - x < win);
    w.push(t);
    if (w.length >= n) { out.push(t); w = []; }
  }
  return out;
}

// The first time each key of `kind` shows up: [{ t, key }].
export function firsts(tl, kinds) {
  const seen = new Set(), out = [];
  for (const e of [...tl].sort((a, b) => a.t - b.t)) {
    if (!kinds.includes(e.kind)) continue;
    const k = e.kind + ":" + e.key;
    if (!seen.has(k)) { seen.add(k); out.push({ t: e.t, key: k }); }
  }
  return out;
}

// Reward moments: level-ups, picks, pod landings, multi-kills and crit bursts, layer words, and each item effect's first proc.
// Moments within MERGE s of the last kept one are one beat (a player feels one moment, not three).
export function rewardMoments(tl, merge = MERGE) {
  const raw = [...at(tl, "level"), ...at(tl, "pick"), ...at(tl, "pod"), ...at(tl, "word"),
    ...bursts(at(tl, "kill")), ...bursts(at(tl, "crit")), ...firsts(tl, ["proc"]).map((f) => f.t)].sort((a, b) => a - b);
  const out = [];
  for (const t of raw) if (!out.length || t - out[out.length - 1] >= merge) out.push(t);
  return out;
}

// Gaps between sorted times, counting from `start` to the first and from the last to `end`.
export function gaps(times, start, end) {
  const pts = [start, ...times.filter((t) => t >= start && t <= end), end], out = [];
  for (let i = 1; i < pts.length; i++) out.push(pts[i] - pts[i - 1]);
  return out;
}

// longestAt: where the longest gap starts (0 when it opens the run).
export function cadence(tl, end) {
  const m = rewardMoments(tl), g = gaps(m, 0, end), i = g.indexOf(Math.max(...g));
  return { moments: m.length, gaps: g, median: median(g), longest: g[i], longestAt: i ? m[i - 1] : 0 };
}

// Dead air: the longest stretch with no kill and nothing on the timeline (crits are damage numbers, not events, so they do not count).
export const deadAir = (tl, end) => Math.max(...gaps(tl.filter((e) => e.kind !== "crit").map((e) => e.t).sort((a, b) => a - b), 0, end));

// Kills per fight second on depth `hi` over depth `lo`. tierTime: { tier: fight seconds }.
export function escalation(tl, tierTime, lo = 1, hi = 5) {
  const rate = (d) => tl.filter((e) => e.kind === "kill" && e.tier === d).length / (tierTime[d] || NaN);
  return rate(hi) / rate(lo);
}

// First sightings in the first `win` s: each enemy type, item effect (reaction, status trigger, blast kind) and layer word.
export function novelty(tl, end, win = NOVELTY_WINDOW) {
  const stop = Math.min(win, end), f = firsts(tl, ["enemy", "proc", "word"]).filter((x) => x.t <= stop);
  return { sightings: f, count: f.length, longestGap: Math.max(...gaps(f.map((x) => x.t), 0, stop)) };
}

// ---------- strategies (copied from src/harness.js, which does not export them) ----------
const TIER_RANK = { common: 0, rare: 1, prismatic: 2, mythic: 3 };
const ids = (list) => list.filter((i) => getAugment(i));
const available = (offers, owned) => ids(offers).filter((i) => (owned.get(i) || 0) < 3);
const synergyPick = (offers, owned) => {
  const pool = available(offers, owned), linked = linkedIds(owned);
  const link = pool.filter((i) => linked.has(i));
  return (link.length ? link : pool).sort((a, b) => TIER_RANK[getAugment(b).tier] - TIER_RANK[getAugment(a).tier] || (a < b ? -1 : 1))[0] ?? null;
};
const SURVIVE_AFTER = 3;
const survives = (id) => { const a = getAugment(id); return !!a && (a.kind === "shield" || a.stats?.maxHp > 0 || !!a.hooks?.some((h) => h.effect === "heal")); };
const firstPick = (offers, owned) => available(offers, owned)[0] ?? null;
function synergyStrategy(key) {
  const counters = [0, 1].map((i) => counterIds(key, i));
  const pick = (offers, owned) => {
    for (const c of counters) {
      if ([...owned.keys()].some((id) => c.has(id))) continue;
      const hit = available(offers, owned).filter((i) => c.has(i));
      if (hit.length) return synergyPick(hit, owned);
    }
    if (owned.size >= SURVIVE_AFTER && ![...owned.keys()].some(survives)) {
      const safe = available(offers, owned).filter(survives);
      if (safe.length) return synergyPick(safe, owned);
    }
    return synergyPick(offers, owned);
  };
  const reroll = (offers, owned) => {
    const pool = available(offers, owned), partners = new Set();
    for (const r of REACTIONS) if (r.needs.some((id) => owned.has(id))) for (const id of r.needs) if (!owned.has(id)) partners.add(id);
    const needed = counters.filter((c) => ![...owned.keys()].some((id) => c.has(id)));
    return !pool.some((i) => partners.has(i) || needed.some((c) => c.has(i)));
  };
  return { draft: (day) => pick(day.draft, new Map()), reel: pick, pod: pick, reroll };
}
function randomStrategy(key, seed) {
  const rng = rngFor(key, "strategy" + seed), coin = new WeakMap();
  const pod = (offers, owned) => {
    if (!coin.has(offers)) coin.set(offers, rng() < 0.5);
    return coin.get(offers) ? available(offers, owned)[0] ?? null : null;
  };
  const pickFrom = (list, owned) => { const pool = available(list, owned); return pool.length ? pool[Math.floor(rng() * pool.length)] : null; };
  return { draft: (day) => pickFrom(day.draft, new Map()), reel: pickFrom, pod };
}
const strategyFor = (name, key, seed) => name === "synergy" ? synergyStrategy(key) : name === "random" ? randomStrategy(key, seed)
  : { draft: (day) => firstPick(day.draft, new Map()), reel: firstPick, pod: firstPick };

// ---------- one invincible run ----------
const DT = 1 / 20, MAX_FRAMES = 20 * 1800, ENDLESS_S = 60;
export function playRun(key, strategy, seed = 1) {
  const strat = strategyFor(strategy, key, seed);
  const game = createGame(key, createStorage(), { rngSeed: seed * 7919 + 1 });
  game.dive();
  game.release(strat.draft(game.day));
  const w = game.world, ev = w.events;
  w.bonusMaxHp = 1e9;
  refreshStats(w); w.player.hp = w.player.maxHp;
  const tl = [], tierTime = {}, tierStarts = [{ t: 0, tier: 1 }], clutter = { enemies: 0, shots: 0, damage: 0 };
  const types = new Set();
  let level = w.player.level, picks = w.pickLog.length, seen = ev.seen.size, frames = 0;
  const push = (kind, o = {}) => tl.push({ t: w.t, kind, ...o });
  const podWant = (pod) => strat.pod(pod.offers, game.owned, w.tier);
  const watchPicks = () => { for (const p of w.pickLog.slice(picks)) if (p.pick != null) push("pick", { source: p.source }); picks = w.pickLog.length; };

  // Reads everything this frame pushed, then drains it (as main.js does).
  function observe(tier, t0) {
    tierTime[tier] = (tierTime[tier] || 0) + (w.t - t0);
    clutter.enemies = Math.max(clutter.enemies, w.enemies.length);
    clutter.shots = Math.max(clutter.shots, w.shots.length);
    clutter.damage = Math.max(clutter.damage, ev.damage.length);
    for (const d of ev.damage) if (d.crit) push("crit");
    for (const k of ev.kills) push("kill", { tier });
    for (const x of ev.words) push("word", { key: x.word + ":" + x.layer });
    for (const x of ev.status) push("proc", { key: "status:" + x.kind });
    for (const x of ev.blasts) push("proc", { key: "blast:" + x.kind });
    for (const x of ev.layerBreak) push("layerBreak");
    for (const h of ev.hint) push(h === "pod" ? "pod" : "hint", { key: h });
    if (ev.seen.size > seen) { for (const id of [...ev.seen].slice(seen)) push("proc", { key: "reaction:" + id }); seen = ev.seen.size; }
    if (w.player.level > level) { push("level"); level = w.player.level; }
    for (const e of w.enemies) if (!types.has(e.type)) { types.add(e.type); push("enemy", { key: e.type }); }
    for (const l of [ev.damage, ev.kills, ev.words, ev.status, ev.blasts, ev.layerBreak, ev.hint, ev.heal, ev.hurt, ev.dash, ev.props]) l.length = 0;
    ev.challenge = null;
  }

  for (const e of w.enemies) if (!types.has(e.type)) { types.add(e.type); push("enemy", { key: e.type }); }
  while (game.state !== "result" && frames++ < MAX_FRAMES) {
    if (game.state === "fight" || game.state === "endless") {
      const tier = w.tier, t0 = w.t;
      game.step(DT, autopilot(w, podWant));
      observe(tier, t0);
      if (w.tier !== tierStarts[tierStarts.length - 1].tier) tierStarts.push({ t: w.t, tier: w.tier });
      if (w.endless && w.endlessT >= ENDLESS_S) break;
    } else if (game.state === "pick") game.takePick(strat.pod(w.pendingPick.offers, game.owned, w.tier) ?? w.pendingPick.offers[0] ?? null);
    else if (game.state === "reel") {
      if (strat.reroll?.(game.reelOffers, game.owned) && game.rerolls > 0 && game.reroll()) continue; // never the depth-3 blood reroll (locker.js)
      game.takeReel(strat.reel(game.reelOffers, game.owned));
    } else if (game.state === "door") game.takeDoor(strat.door?.(game.doors, game) ?? 0);
    else if (game.state === "finalChoice") game.chooseEndless(true);
    else if (game.state === "reward") game.takeReward(game.rewardOffers[0] ?? null);
    else if (game.state === "dying") break; // cannot happen at 1e9 hearts; stop rather than count the death
    else break;
    watchPicks();
  }
  return { key, strategy, seed, end: w.t, tl, tierTime, tierStarts, clutter, endless: w.endless, endlessT: w.endlessT, cleared: w.clearTime != null, tier: w.tier, hang: frames >= MAX_FRAMES };
}

export function scoreRun(r) {
  const c = cadence(r.tl, r.end), n = novelty(r.tl, r.end);
  const longestDepth = r.tierStarts.filter((s) => s.t <= c.longestAt).pop().tier;
  const t6 = r.tierStarts.find((s) => s.tier === 6)?.t ?? r.end; // floors only: the boss fight's length is its own question
  return { cadenceMedian: c.median, cadenceLongest: c.longest, floorsLongest: cadence(r.tl.filter((e) => e.t <= t6), t6).longest, longestDepth, moments: c.moments, gaps: c.gaps, deadAir: deadAir(r.tl, r.end),
    kills1: r.tl.filter((e) => e.kind === "kill" && e.tier === 1).length, kills5: r.tl.filter((e) => e.kind === "kill" && e.tier === 5).length,
    escalation: escalation(r.tl, r.tierTime), novelty: n.count, noveltyGap: n.longestGap, noveltySightings: n.sightings, clutter: r.clutter };
}

// ---------- report ----------
function main() {
  const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const args = process.argv.slice(2), arg = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
  const DAYS = Number(arg("--days") ?? 30);
  const DATE = arg("--date") ?? new Date().toLocaleDateString("en-CA"); // the file name only: nothing measured reads it
  const OUT = arg("--out") ? resolve(arg("--out")) : resolve(ROOT, "docs/playtests", `${DATE}-hook-report.md`);
  const keyOf = (d) => `2026-10-${String(d).padStart(2, "0")}`;
  const STRATS = ["synergy", "firstCard", "random"];

  const runs = [];
  for (const s of STRATS) for (let d = 1; d <= DAYS; d++) { const r = playRun(keyOf(d), s, 1); runs.push({ ...r, score: scoreRun(r) }); process.stderr.write(`${s} ${r.key}\r`); }
  process.stderr.write("\n");

  const num = (x) => (Number.isFinite(x) ? Math.round(x * 1000) / 1000 : null);
  const f1 = (x) => (Number.isFinite(x) ? x.toFixed(1) : "–"), f2 = (x) => (Number.isFinite(x) ? x.toFixed(2) : "–");
  const tierSum = (rs, d) => rs.reduce((s, r) => s + (r.tierTime[d] || 0), 0);
  const summarize = (rs) => {
    const sc = rs.map((r) => r.score), col = (k) => sc.map((x) => x[k]);
    const k1 = col("kills1").reduce((a, b) => a + b, 0) / tierSum(rs, 1), k5 = col("kills5").reduce((a, b) => a + b, 0) / tierSum(rs, 5);
    return {
      runs: rs.length, cleared: rs.filter((r) => r.cleared).length, reachedEndless60: rs.filter((r) => r.endlessT >= ENDLESS_S).length, hangs: rs.filter((r) => r.hang).length,
      fightS: num(median(rs.map((r) => r.end))), momentsPerMin: num(median(rs.map((r) => (r.score.moments / r.end) * 60))),
      cadenceMedian: num(median(sc.flatMap((x) => x.gaps))), cadenceLongestP50: num(median(col("cadenceLongest"))), cadenceLongestP90: num(quant(col("cadenceLongest"), 0.9)), cadenceLongestMax: num(Math.max(...col("cadenceLongest"))),
      floorsLongestP50: num(median(col("floorsLongest"))), floorsLongestP90: num(quant(col("floorsLongest"), 0.9)),
      deadAirP50: num(median(col("deadAir"))), deadAirP90: num(quant(col("deadAir"), 0.9)), deadAirMax: num(Math.max(...col("deadAir"))),
      escalation: num(k5 / k1), killsPerS1: num(k1), killsPerS5: num(k5),
      novelty180: num(median(col("novelty"))), noveltyGapP50: num(median(col("noveltyGap"))), noveltyGapP90: num(quant(col("noveltyGap"), 0.9)),
      longestDepths: Object.fromEntries([...new Set(col("longestDepth"))].sort((a, b) => a - b).map((d) => [d, col("longestDepth").filter((x) => x === d).length])),
      clutterEnemies: Math.max(...sc.map((x) => x.clutter.enemies)), clutterShots: Math.max(...sc.map((x) => x.clutter.shots)), clutterDamage: Math.max(...sc.map((x) => x.clutter.damage)),
    };
  };
  const by = Object.fromEntries(STRATS.map((s) => [s, summarize(runs.filter((r) => r.strategy === s))]));
  const all = summarize(runs);
  // The median first-sighting time of each novelty key, over the runs that saw it in the first NOVELTY_WINDOW s.
  const sightTimes = {};
  for (const r of runs) for (const x of r.score.noveltySightings) (sightTimes[x.key] ??= []).push(x.t);
  const sightings = Object.entries(sightTimes).map(([key, ts]) => ({ key, runs: ts.length, medianT: num(median(ts)) })).sort((a, b) => a.medianT - b.medianT || (a.key < b.key ? -1 : 1));

  const pass = (ok) => (ok ? "pass" : "**fail**");
  const row = (cells) => `| ${cells.join(" | ")} |`;
  const table = (head, rows) => [row(head), row(head.map(() => "---")), ...rows.map(row)].join("\n");
  const L = [];
  const P = (...s) => L.push(...s);
  P(`# Hook report ${DATE}`, "",
    `Generated by \`node tools/hook_report.mjs\`: ${runs.length} invincible runs (${STRATS.join(", ")} x ${DAYS} days from 2026-10-01, seed 1), dt 1/${1 / DT}.`,
    `Each run plays depth 1 to the depth-6 boss, takes Continue, then ${ENDLESS_S} s of endless. The diver has 1e9 extra hearts, so this measures reward, not difficulty.`,
    "All times are fight seconds (floor cards, picks and reels are frozen time). Bots use the harness autopilot and its pick strategies.", "");

  P("## Scorecard (all runs)", "");
  P(table(["metric", "value", "target", "result"], [
    ["Reward cadence: median gap between reward moments", `${f1(all.cadenceMedian)} s`, `≤ ${TARGETS.cadenceMedian} s`, pass(all.cadenceMedian <= TARGETS.cadenceMedian)],
    ["Reward cadence: longest gap (p90 of runs)", `${f1(all.cadenceLongestP90)} s (median ${f1(all.cadenceLongestP50)}, worst ${f1(all.cadenceLongestMax)})`, `≤ ${TARGETS.cadenceLongest} s`, pass(all.cadenceLongestP90 <= TARGETS.cadenceLongest)],
    ["Reward cadence: longest gap on depths 1-5 only (p90 of runs)", `${f1(all.floorsLongestP90)} s (median ${f1(all.floorsLongestP50)})`, `≤ ${TARGETS.cadenceLongest} s`, pass(all.floorsLongestP90 <= TARGETS.cadenceLongest)],
    ["Dead air: longest stretch with no kill or event (p90 of runs)", `${f1(all.deadAirP90)} s (median ${f1(all.deadAirP50)}, worst ${f1(all.deadAirMax)})`, "–", "–"],
    ["Escalation: kills/s on depth 5 ÷ depth 1", `${f2(all.escalation)} (${f2(all.killsPerS5)} / ${f2(all.killsPerS1)})`, `≥ ${TARGETS.escalation}`, pass(all.escalation >= TARGETS.escalation)],
    [`Novelty: first sightings in the first ${NOVELTY_WINDOW} s (median run)`, `${f1(all.novelty180)}`, "–", "–"],
    ["Novelty: longest gap between first sightings (median / p90 of runs)", `${f1(all.noveltyGapP50)} / ${f1(all.noveltyGapP90)} s`, "–", "–"],
    ["Clutter peak in one tick: enemies / live player shots / damage events", `${all.clutterEnemies} / ${all.clutterShots} / ${all.clutterDamage}`, "–", "–"],
  ]), "");
  P("Targets are provisional (2026-11-04 plan). Rows without a target are tracked for trend only.", "",
    `Where each run's longest reward gap starts (depth: runs; 6 is the boss, 7+ endless): ${Object.entries(all.longestDepths).map(([d, n]) => `${d}: ${n}`).join(", ")}.`, "");

  P("## By strategy", "");
  P(table(["strategy", "runs", "cleared boss", "60 s endless", "median fight s", "moments/min", "cadence median s", "longest p50/p90 s", "dead air p50/p90 s", "escalation", "novelty 180 s", "novelty gap p50 s", "clutter e/s/d"],
    STRATS.map((s) => { const x = by[s]; return [s, x.runs, x.cleared, x.reachedEndless60, f1(x.fightS), f1(x.momentsPerMin), f1(x.cadenceMedian), `${f1(x.cadenceLongestP50)} / ${f1(x.cadenceLongestP90)}`,
      `${f1(x.deadAirP50)} / ${f1(x.deadAirP90)}`, f2(x.escalation), f1(x.novelty180), f1(x.noveltyGapP50), `${x.clutterEnemies}/${x.clutterShots}/${x.clutterDamage}`]; })), "");
  if (all.hangs) P(`**${all.hangs} runs hit the ${MAX_FRAMES * DT} s frame cap** (boss never died); their numbers run to the cap.`, "");

  P(`## First sightings (median time over the runs that saw it in the first ${NOVELTY_WINDOW} s)`, "");
  P(table(["sighting", "runs", "median s"], sightings.map((x) => [x.key, x.runs, f1(x.medianT)])), "");

  P("## Definitions", "",
    `- **Reward moment:** a level-up, a pick (reel, pod, event, endless reward), a pod landing, ${BURST_N}+ kills within ${BURST_WINDOW} s, ${BURST_N}+ crits within ${BURST_WINDOW} s, a layer word (VULNERABLE / RESISTED read), or the first proc of each item effect (each reaction, status trigger kind and blast kind). Moments within ${MERGE} s of the previous one merge into one beat. Gaps count from t = 0 and up to the run's end.`,
    "- **Dead air:** the longest stretch with nothing on the timeline: no kill, level, pick, pod, word, proc, layer break, new enemy type or hint. Crit numbers alone do not count.",
    "- **Escalation:** pooled kills over pooled fight seconds on depth 5, divided by the same on depth 1.",
    "- **Novelty:** the first time each enemy type, item effect key and layer word (word + layer) shows up.",
    "- **Clutter:** the most enemies alive, player shots in flight and damage events pushed in a single 1/20 s tick.", "");

  P("## Not measurable yet", "",
    "- **Per-item first proc.** Blast, status and damage events carry no augment id, so \"an item's first visible proc\" is measured per effect kind (blast kind, status kind, reaction id), not per item. Two items sharing a blast kind count once.",
    "- **On-screen clutter.** Particles, damage numbers after render filtering (render showNumber) and FX live in render/, which a headless run does not drive; the clutter row counts sim objects and raw damage events.",
    "- **Low-heart items.** At 1e9 hearts Desperado Dose and Last Gasp Glory never switch on and heals do nothing, so their payoffs are absent from these runs.",
    "- **Menu time.** Reels and picks freeze fight time; their seconds on a real phone are not counted in any gap.", "");

  const summary = { date: DATE, days: DAYS, strategies: STRATS, endlessS: ENDLESS_S, targets: TARGETS, all, byStrategy: by, sightings,
    pass: { cadenceMedian: all.cadenceMedian <= TARGETS.cadenceMedian, cadenceLongest: all.cadenceLongestP90 <= TARGETS.cadenceLongest, floorsLongest: all.floorsLongestP90 <= TARGETS.cadenceLongest, escalation: all.escalation >= TARGETS.escalation } };
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, L.join("\n"));
  writeFileSync(OUT.replace(/\.md$/, "") + ".json", JSON.stringify(summary, null, 1) + "\n");
  process.stderr.write("wrote " + OUT + " and its .json\n");
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main();
