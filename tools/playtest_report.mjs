// tools/playtest_report.mjs
// Agent playtesters: plays many headless runs through the real game.js state machine and writes a markdown balance report.
// Report only: it never changes game data. It reuses the harness autopilot (src/harness.js) and copies its three pick
// strategies, but runs its own loop so it can watch every frame (damage by source, heals, hurts, kill times, boss layers, events, NaN).
//
//   node tools/playtest_report.mjs            full run (~10 min), writes docs/playtests/<date>-playtest-report.md
//   node tools/playtest_report.mjs --quick    smoke run (~1 min), same report shape with fewer days and seeds
//   --out <path>                              write somewhere else
//   Next to the .md it writes a .json summary; diff two with tools/playtest_compare.mjs.
//   --harness-bot                             use the plain harness autopilot (ignores hunt, elite, drone and close-call goals), as tests/balance.test.js does
//                                             (and reads only the Warden's, the Lens's and the tentacles' tells; the default bot reads every boss's)
//
// Scenarios: baseline (3 strategies x days x seeds), every augment as a forced first pick, every pair of the top 10 first picks,
// every reaction pair, each event type forced on floors 2-5, and endless to 600 s (mythic L3 build, with and without god mode).
// Regular runs stop at the final choice (no endless) so clear rates match tests/balance.test.js.
import { writeFileSync, mkdirSync } from "node:fs";
import { execSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createGame } from "../src/game.js";
import { createStorage } from "../src/storage.js";
import { AUGMENTS, getAugment } from "../src/augments.js";
import { REACTIONS } from "../src/reactions.js";
import { rngFor } from "../src/rng.js";
import { refreshStats } from "../src/world.js";
import { FINAL_TIER } from "../src/waves.js";
import { linkedIds } from "../src/offers.js";
import { autopilot } from "../src/harness.js";
import { CHALLENGE_TYPES, challengeSchedule } from "../src/challenges.js";
import { bossForDay } from "../src/bosses.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const QUICK = args.includes("--quick");
const HARNESS_BOT = args.includes("--harness-bot");
const outArg = args.indexOf("--out");
const DATE = new Date().toLocaleDateString("en-CA"); // local YYYY-MM-DD
const OUT = outArg >= 0 ? resolve(args[outArg + 1]) : resolve(ROOT, "docs/playtests", `${DATE}-playtest-report${QUICK ? "-quick" : ""}.md`);

const DT = 1 / 20, MAX_FRAMES = 20 * 3600; // one hour of sim time: anything longer is a hang
const ENDLESS_CAP = 600;
const keyOf = (d) => `2026-10-${String(d).padStart(2, "0")}`;
const range = (n) => Array.from({ length: n }, (_, i) => i + 1);
const CFG = QUICK
  ? { baseDays: 6, baseSeeds: [1], days: 3, seeds: [1], pairDays: 2, endlessDays: 2, godDays: 1 }
  : { baseDays: 30, baseSeeds: [1, 2, 3], days: 10, seeds: [1, 2], pairDays: 10, endlessDays: 10, godDays: 3 };

// ---------- strategies (copied from src/harness.js, which does not export them) ----------
const TIER_RANK = { common: 0, rare: 1, prismatic: 2, mythic: 3 };
const ids = (list) => list.filter((i) => getAugment(i));
const available = (offers, owned) => ids(offers).filter((i) => (owned.get(i) || 0) < 3);
const synergyPick = (offers, owned) => {
  const pool = available(offers, owned), linked = linkedIds(owned);
  const link = pool.filter((i) => linked.has(i));
  return (link.length ? link : pool).sort((a, b) => TIER_RANK[getAugment(b).tier] - TIER_RANK[getAugment(a).tier] || (a < b ? -1 : 1))[0] ?? null;
};
const firstPick = (offers, owned) => available(offers, owned)[0] ?? null;
const STRATEGIES = {
  synergy: { draft: (day) => synergyPick(day.draft, new Map()), reel: synergyPick, pod: synergyPick },
  firstCard: { draft: (day) => firstPick(day.draft, new Map()), reel: firstPick, pod: firstPick },
};
function randomStrategy(key, seed) {
  const rng = rngFor(key, "strategy" + seed), coin = new WeakMap();
  const pod = (offers, owned) => {
    if (!coin.has(offers)) coin.set(offers, rng() < 0.5);
    return coin.get(offers) ? available(offers, owned)[0] ?? null : null;
  };
  const pickFrom = (list, owned) => { const pool = available(list, owned); return pool.length ? pool[Math.floor(rng() * pool.length)] : null; };
  return { draft: (day) => pickFrom(day.draft, new Map()), reel: pickFrom, pod };
}

// ---------- event-aware bot ----------
// The harness autopilot already walks to holdZone circles, collector canisters and wanted pods. This adds the other goals:
// close in on the hunt's marked enemy or the elite (so auto-aim picks it), stand on the guard drone, and get near the nearest enemy for close kills.
// Each goal is { x, y, keep, weight }: inside keep units the bot stops pulling in and only kites.
const GOALS = {
  hunt: (w, c) => w.enemies.find((e) => e.id === c.markedId) && { ...w.enemies.find((e) => e.id === c.markedId), keep: 60, weight: 1.6 },
  elite: (w, c) => w.enemies.find((e) => e.id === c.eliteId) && { ...w.enemies.find((e) => e.id === c.eliteId), keep: 70, weight: 1.4 },
  keepAway: (w) => w.vip && { x: w.vip.x, y: w.vip.y, keep: 12, weight: 1.6 },
  closeCall: (w) => {
    const p = w.player, e = w.enemies.reduce((b, x) => (!b || Math.hypot(x.x - p.x, x.y - p.y) < Math.hypot(b.x - p.x, b.y - p.y) ? x : b), null);
    return e && { x: e.x, y: e.y, keep: 35, weight: 0.9 };
  },
};
function eventBot(w, podWant) {
  const out = autopilot(w, podWant, { tells: !HARNESS_BOT }), c = w.challenge;
  const g = c?.status === "active" && GOALS[c.type]?.(w, c);
  if (!g) return out;
  const p = w.player, d = Math.hypot(g.x - p.x, g.y - p.y);
  if (d <= g.keep) return out;
  let mx = out.mx + ((g.x - p.x) / d) * g.weight, my = out.my + ((g.y - p.y) / d) * g.weight;
  const l = Math.hypot(mx, my);
  if (l > 1) { mx /= l; my /= l; }
  return { ...out, mx, my };
}
const bot = HARNESS_BOT ? autopilot : eventBot;

// ---------- forced events: a real seeded spec of the wanted type for each floor 2-5, found by scanning other days ----------
let specBank = null;
function specFor(tier, type) {
  if (!specBank) {
    specBank = new Map();
    const d0 = Date.UTC(2026, 0, 1);
    for (let i = 0; i < 1500; i++) {
      const key = new Date(d0 + i * 86400000).toISOString().slice(0, 10);
      for (const s of challengeSchedule(key).flat()) if (!specBank.has(s.tier + s.type)) specBank.set(s.tier + s.type, s);
    }
  }
  return specBank.get(tier + type);
}
const forcedSchedule = (type) => [[], ...[2, 3, 4, 5].map((t) => (specFor(t, type) ? [{ ...specFor(t, type) }] : []))];

// ---------- one run ----------
// o: { owned?: Map (forced build, skips the draft), event?: type, god?: bool, endless?: bool (Continue at the final choice), endlessCap?: s }
function playRun(key, strategy, seed, o = {}) {
  const strat = strategy === "random" ? randomStrategy(key, seed) : STRATEGIES[strategy];
  const game = createGame(key, createStorage(), { rngSeed: seed * 7919 + 1 });
  game.dive();
  game.release(o.owned ? null : strat.draft(game.day));
  const w = game.world;
  if (o.owned) for (const [id, lvl] of o.owned) game.owned.set(id, lvl);
  if (o.event) w.challenges = forcedSchedule(o.event);
  if (o.god) w.bonusMaxHp = 1e9;
  refreshStats(w); w.player.hp = w.player.maxHp;

  const m = {
    key, strategy, seed, strain: bossForDay(key), dmg: { dart: 0, hook: 0, ally: 0, reaction: 0 }, reactionDmg: {}, healed: 0, hurt: 0,
    ttk: {}, bosses: [], events: [], anomaly: null, error: null, hang: false, maxEnemies: 0, wallMs: 0,
  };
  const born = new Map();
  let lastKills = 0, boss = null, ev0 = null;
  const flag = (what) => { m.anomaly ??= `${what} at t=${w.t.toFixed(2)} tier ${w.tier}`; };
  const podWant = (pod) => strat.pod(pod.offers, game.owned, w.tier);

  function observe() {
    const p = w.player;
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || Number.isNaN(p.hp)) flag("player NaN");
    for (const e of w.enemies) {
      if (!Number.isFinite(e.x) || !Number.isFinite(e.y) || Number.isNaN(e.hp)) flag(`enemy ${e.type} NaN`);
      if (!born.has(e.id)) {
        born.set(e.id, { t: w.t, tier: w.tier, type: e.type });
        if (e.type === "boss") { boss = { id: e.id, tier: w.tier, endless: w.endless, spawnT: w.t, breaks: [], killT: null, strong: 0, resist: 0 }; m.bosses.push(boss); }
      }
    }
    m.maxEnemies = Math.max(m.maxEnemies, w.enemies.length);
    for (const d of w.events.damage) {
      if (!Number.isFinite(d.amount) || d.amount < 0) flag(`bad damage ${d.amount} (${d.source})`);
      const amt = Number.isFinite(d.amount) ? d.amount : 0;
      const src = d.source === "hit" || d.gun ? "dart" : d.source === "reaction" ? "reaction" : d.element ? "hook" : "ally"; // helper/clone shots carry no element
      m.dmg[src] += amt;
      if (d.reactionId) m.reactionDmg[d.reactionId] = (m.reactionDmg[d.reactionId] || 0) + amt;
      if (boss && d.targetId === boss.id && d.tone) boss[d.tone] += amt;
    }
    w.events.damage.length = 0;
    for (const h of w.events.heal) m.healed += h.n;
    w.events.heal.length = 0;
    for (const h of w.events.hurt) m.hurt += h.hearts;
    w.events.hurt.length = 0;
    for (const b of w.events.layerBreak) if (boss && !b.seen) { b.seen = true; boss.breaks.push(w.t); }
    const nk = w.kills - lastKills; lastKills = w.kills;
    for (const k of nk > 0 ? w.killLog.slice(-nk) : []) {
      const b = born.get(k.id);
      if (!b) continue;
      if (b.type === "boss") { if (boss && boss.id === k.id) boss.killT = k.t; continue; }
      (m.ttk[b.tier] ??= []).push(k.t - b.t);
    }
    const c = w.events.challenge;
    if (c) {
      if (c.status === "start") ev0 = { tier: w.tier, type: c.type, reward: c.reward, t: w.t, hurt0: m.hurt };
      else if (ev0) { m.events.push({ ...ev0, status: c.status, reward: c.reward, dur: w.t - ev0.t, hurt: m.hurt - ev0.hurt0 }); ev0 = null; }
      w.events.challenge = null;
    }
  }

  const t0 = performance.now();
  let frames = 0;
  try {
    while (game.state !== "result" && frames++ < MAX_FRAMES) {
      if (game.state === "fight" || game.state === "endless") {
        game.step(DT, bot(w, podWant));
        observe();
        if (o.endlessCap && w.endless && w.endlessT >= o.endlessCap) break;
      } else if (game.state === "pick") game.takePick(strat.pod(w.pendingPick.offers, game.owned, w.tier) ?? w.pendingPick.offers[0] ?? null);
      else if (game.state === "reel") game.takeReel(strat.reel(game.reelOffers, game.owned));
      else if (game.state === "door") game.takeDoor(strat.door?.(game.doors, game) ?? 0);
      else if (game.state === "finalChoice") game.chooseEndless(!!o.endless);
      else if (game.state === "reward") game.takeReward(game.rewardOffers[0] ?? null);
      else break;
    }
  } catch (err) {
    m.error = String(err?.stack ?? err).split("\n").slice(0, 3).map((s) => s.trim()).join(" | ");
  }
  m.hang = frames >= MAX_FRAMES;
  const liveBoss = w.enemies.find((e) => e.boss);
  if (liveBoss) m.bossLeft = `tier ${w.tier} boss layer ${liveBoss.boss.phaseIndex + 1} (${liveBoss.boss.layer}) at ${Math.round(liveBoss.hp)}/${Math.round(liveBoss.maxHp)} hp`;
  m.wallMs = performance.now() - t0;
  if (ev0) m.events.push({ ...ev0, status: game.state === "result" ? "died" : "open", dur: w.t - ev0.t, hurt: m.hurt - ev0.hurt0 });
    Object.assign(m, {
    cleared: w.clearTime != null, tierReached: w.tier, died: game.state === "result" && w.state === "dead", diedOn: w.state === "dead" ? w.tier : null,
    runTime: w.runTime, clearTime: w.clearTime, endless: w.endless, endlessT: w.endlessT, bossesBeaten: w.bossesBeaten, kills: w.kills,
    augments: game.owned.size, build: [...game.owned].map(([id, l]) => `${id}:${l}`), reactionsSeen: [...w.events.seen],
  });
  return m;
}

// ---------- stats helpers ----------
const sum = (a) => a.reduce((s, x) => s + x, 0);
const mean = (a) => (a.length ? sum(a) / a.length : NaN);
const quant = (a, q) => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };
const med = (a) => quant(a, 0.5);
const f1 = (x) => (Number.isFinite(x) ? x.toFixed(1) : "–");
const f2 = (x) => (Number.isFinite(x) ? x.toFixed(2) : "–");
const pc = (x) => (Number.isFinite(x) ? `${Math.round(x * 100)}%` : "–");
const rate = (rs, fn) => (rs.length ? rs.filter(fn).length / rs.length : NaN);
const clearRate = (rs) => rate(rs, (r) => r.cleared);
const name = (id) => getAugment(id)?.name ?? id;
const row = (cells) => `| ${cells.join(" | ")} |`;
const table = (head, rows) => [row(head), row(head.map(() => "---")), ...rows.map(row)].join("\n");

function share(rs) {
  const t = { dart: 0, hook: 0, ally: 0, reaction: 0 };
  for (const r of rs) for (const k in t) t[k] += r.dmg[k];
  const all = sum(Object.values(t)) || 1;
  return Object.fromEntries(Object.entries(t).map(([k, v]) => [k, v / all]));
}
const shareCells = (rs) => { const s = share(rs); return [pc(s.dart), pc(s.hook), pc(s.ally), pc(s.reaction)]; };
const perMin = (rs, k) => sum(rs.map((r) => r[k])) / (sum(rs.map((r) => r.runTime)) / 60 || 1);
const deathsByFloor = (rs) => range(FINAL_TIER).map((t) => rs.filter((r) => r.diedOn === t).length);
const bossTTK = (b) => (b.killT != null ? b.killT - b.spawnT : NaN);

// ---------- scenarios ----------
const log = (s) => process.stderr.write(s + "\n");
const T0 = performance.now();
const all = [];
const run = (...a) => { const m = playRun(...a); all.push({ ...m, scenario: a[3]?.label ?? "baseline" }); return m; };

log("baseline...");
const base = {};
for (const s of ["synergy", "firstCard", "random"]) base[s] = CFG.baseSeeds.flatMap((seed) => range(CFG.baseDays).map((d) => run(keyOf(d), s, seed)));

log("forced first picks...");
const first = AUGMENTS.map((a) => ({
  id: a.id, tier: a.tier,
  runs: CFG.seeds.flatMap((seed) => range(CFG.days).map((d) => run(keyOf(d), "synergy", seed, { owned: new Map([[a.id, 1]]), label: "first:" + a.id }))),
}));
const firstScore = (x) => clearRate(x.runs) * 100 + mean(x.runs.map((r) => r.tierReached));
first.sort((a, b) => firstScore(b) - firstScore(a));
const top10 = first.slice(0, 10).map((x) => x.id);

log("top-10 pairs...");
const pairs = [];
for (let i = 0; i < top10.length; i++) for (let j = i + 1; j < top10.length; j++) {
  const owned = new Map([[top10[i], 1], [top10[j], 1]]);
  pairs.push({ a: top10[i], b: top10[j], runs: range(CFG.pairDays).map((d) => run(keyOf(d), "synergy", 1, { owned, label: "pair" })) });
}
pairs.sort((x, y) => clearRate(y.runs) - clearRate(x.runs) || mean(y.runs.map((r) => r.tierReached)) - mean(x.runs.map((r) => r.tierReached)));

log("reaction pairs...");
const reacts = REACTIONS.map((r) => ({
  r, runs: range(CFG.days).map((d) => run(keyOf(d), "synergy", 1, { owned: new Map(r.needs.map((id) => [id, r.minLevel ?? 1])), label: "reaction:" + r.id })),
}));

log("forced events...");
const events = CHALLENGE_TYPES.map((type) => ({
  type, runs: CFG.seeds.flatMap((seed) => range(CFG.days).map((d) => run(keyOf(d), "synergy", seed, { event: type, label: "event:" + type }))),
}));

log("endless...");
const mythics = () => new Map(AUGMENTS.filter((a) => a.tier === "mythic").map((a) => [a.id, 3]));
const endlessMortal = range(CFG.endlessDays).map((d) => run(keyOf(d), "synergy", 1, { owned: mythics(), endless: true, endlessCap: ENDLESS_CAP, label: "endless:mythic" }));
const endlessGod = range(CFG.godDays).map((d) => run(keyOf(d), "synergy", 1, { owned: mythics(), god: true, endless: true, endlessCap: ENDLESS_CAP, label: "endless:god" }));
const endlessGodPlain = range(CFG.godDays).map((d) => run(keyOf(d), "synergy", 1, { god: true, endless: true, endlessCap: ENDLESS_CAP, label: "endless:god-drafted" }));
const wallS = (performance.now() - T0) / 1000;
log(`done: ${all.length} runs in ${wallS.toFixed(0)} s`);

// ---------- report ----------
const L = [];
const P = (...s) => L.push(...s);
const syn = base.synergy, synClear = clearRate(syn), synTier = mean(syn.map((r) => r.tierReached));

P(`# Playtest report ${DATE}${QUICK ? " (quick)" : ""}`, "",
  `Generated by \`node tools/playtest_report.mjs${QUICK ? " --quick" : ""}\`: ${all.length} headless runs in ${wallS.toFixed(0)} s, dt 1/${1 / DT}.`,
  HARNESS_BOT ? "Bots use the plain harness autopilot (kite, auto-aim, dash when crowded), as tests/balance.test.js does." : "Bots use the harness autopilot (kite, auto-aim, dash when crowded) plus every boss's tells (`bossTells`) and event goals: they close in on hunt targets and elites, stand on the guard drone and seek close kills. Chasing goals costs hearts, so clear rates differ from tests/balance.test.js; pass --harness-bot to match it.",
  "Bots play worse than a human, so read rates as relative, not absolute.",
  "Regular runs stop at the final choice; only the endless section continues past the boss.", "");

// outliers first, so the top of the file is the to-do list
const broken = all.filter((r) => r.error || r.anomaly || r.hang);
const neverDie = [...first.map((x) => ({ label: `first pick ${name(x.id)}`, runs: x.runs })), ...pairs.map((p) => ({ label: `pair ${name(p.a)} + ${name(p.b)}`, runs: p.runs }))]
  .filter((x) => x.runs.length >= 2 && clearRate(x.runs) === 1);
const alwaysEarly = first.filter((x) => clearRate(x.runs) === 0 && med(x.runs.map((r) => r.tierReached)) <= Math.max(1, med(syn.map((r) => r.tierReached)) - 1));
const firstHot = first.filter((x) => clearRate(x.runs) - synClear >= 0.25);
const deadReacts = reacts.filter((x) => sum(x.runs.map((r) => r.reactionDmg[x.r.id] || 0)) === 0);
const lopsided = events.filter((e) => { const ev = e.runs.flatMap((r) => r.events); const won = rate(ev, (x) => x.status === "won"); return ev.length && (won <= 0.2 || won >= 0.95); });

P("## Outliers", "");
P(`- **Crashes / NaN / hangs:** ${broken.length ? broken.length + " runs" : "none"}`);
for (const r of broken.slice(0, 10)) P(`  - ${r.scenario} ${r.key} s${r.seed}: ${r.error ?? r.anomaly ?? `no end after ${MAX_FRAMES / 20} sim s${r.bossLeft ? ", " + r.bossLeft : ""}`}`);
P(`- **Never die (100% clear):** ${neverDie.length ? neverDie.map((x) => `${x.label} (${x.runs.length} runs)`).join("; ") : "none"}`);
P(`- **Hot first picks (clear >= synergy baseline ${pc(synClear)} + 25 pts):** ${firstHot.length ? firstHot.map((x) => `${name(x.id)} ${pc(clearRate(x.runs))}`).join(", ") : "none"}`);
P(`- **Always die early (0% clear, median floor below baseline):** ${alwaysEarly.length ? alwaysEarly.map((x) => `${name(x.id)} (median floor ${med(x.runs.map((r) => r.tierReached))})`).join(", ") : "none"}`);
P(`- **Reactions that never dealt damage when forced:** ${deadReacts.length ? deadReacts.map((x) => x.r.name).join(", ") : "none"}`);
P(`- **Lopsided events (win rate <= 20% or >= 95%):** ${lopsided.length ? lopsided.map((e) => e.type).join(", ") : "none"}`);
const stalls = [...endlessGod.map((r) => ({ ...r, label: "god mythics" })), ...endlessGodPlain.map((r) => ({ ...r, label: "god drafted" }))].flatMap((r) => r.bosses.filter((b) => b.endless && (b.killT ?? r.runTime) - b.spawnT > 90).map((b) => `${r.label} ${r.key} tier ${b.tier}${b.killT == null && r.bossLeft ? " (" + r.bossLeft.replace(/^tier \d+ /, "") + ")" : ""}`));
P(`- **Endless boss stalls (god mode, boss alive > 90 s or never killed):** ${stalls.length ? stalls.join("; ") : "none"}`, "");

P("## Baseline", "", `${CFG.baseDays} days x seeds ${CFG.baseSeeds.join(",")} per strategy.`, "");
P(table(["strategy", "runs", "clear", "deaths F1-F6", "median clear s", "hearts healed/min", "hearts lost/min", "dart", "hook", "ally", "reaction"],
  Object.entries(base).map(([s, rs]) => [s, rs.length, pc(clearRate(rs)), deathsByFloor(rs).join(" / "), f1(med(rs.filter((r) => r.cleared).map((r) => r.clearTime))),
    f2(perMin(rs, "healed")), f2(perMin(rs, "hurt")), ...shareCells(rs)])), "");
P("Damage share columns: dart = direct shots (incl. crits), hook = augment effects (chain, pierce, bounce, burn, blasts, dash waves, trails, black holes), ally = helper and clone shots, reaction = hidden pair reactions.", "");

P("### Time to kill (synergy baseline, non-boss enemies, seconds from spawn to death)", "");
P(table(["floor", "kills", "median", "p90"], range(FINAL_TIER).map((t) => { const a = syn.flatMap((r) => r.ttk[t] || []); return [t, a.length, f2(med(a)), f2(quant(a, 0.9))]; })), "");

P("### Boss (floor 6, all baseline strategies)", "");
const baseAll = Object.values(base).flat();
const bossRows = ["sentinel", "hive_mother", "prism_core"].map((strain) => {
  const rs = baseAll.filter((r) => r.strain === strain), bs = rs.flatMap((r) => r.bosses.filter((b) => !b.endless));
  const killed = bs.filter((b) => b.killT != null);
  const layer = (i) => killed.map((b) => (b.breaks[i] ?? b.killT) - (i ? b.breaks[i - 1] : b.spawnT)).filter(Number.isFinite);
  const strong = sum(bs.map((b) => b.strong)), tot = strong + sum(bs.map((b) => b.resist));
  return [strain, rs.length, bs.length, pc(bs.length ? killed.length / bs.length : NaN), f1(med(killed.map(bossTTK))), f1(med(layer(0))), f1(med(layer(1))), f1(med(layer(2))), pc(tot ? strong / tot : NaN), rs.filter((r) => r.diedOn === FINAL_TIER).length];
});
P(table(["strain", "runs", "reached boss", "killed", "median TTK s", "layer 1 s", "layer 2 s", "layer 3 s", "boss dmg with counter", "deaths on F6"], bossRows), "");
P("\"Boss dmg with counter\" is the share of boss damage dealt at the 1.5x strong multiplier (an owned element beats the layer); the rest is at 0.5x.", "");

P("## Every augment as a forced first pick", "", `Synergy bot, ${CFG.days} days x seeds ${CFG.seeds.join(",")}. Baseline synergy: clear ${pc(synClear)}, mean floor ${f2(synTier)}.`, "");
P(table(["#", "augment", "tier", "clear", "vs base", "mean floor", "deaths F1-F6", "healed/min", "dart", "hook", "ally", "reaction"],
  first.map((x, i) => [i + 1, name(x.id), x.tier, pc(clearRate(x.runs)), `${Math.round((clearRate(x.runs) - synClear) * 100)}`, f2(mean(x.runs.map((r) => r.tierReached))),
    deathsByFloor(x.runs).join("/"), f2(perMin(x.runs, "healed")), ...shareCells(x.runs)])), "");

P("## Pairs of the top 10 first picks", "", `Both at L1 from the start, synergy bot, ${CFG.pairDays} days x seed 1. Top 10: ${top10.map(name).join(", ")}.`, "");
P(table(["pair", "clear", "mean floor", "deaths F1-F6", "reaction fired", "reaction dmg"],
  pairs.map((p) => [`${name(p.a)} + ${name(p.b)}`, pc(clearRate(p.runs)), f2(mean(p.runs.map((r) => r.tierReached))), deathsByFloor(p.runs).join("/"),
    [...new Set(p.runs.flatMap((r) => r.reactionsSeen))].join(", ") || "–", shareCells(p.runs)[3]])), "");

P("## Reaction pairs (both parts forced at the lowest level that wakes the reaction)", "", `Synergy bot, ${CFG.days} days x seed 1. "Own dmg" is this reaction's share of all damage in those runs.`, "");
P(table(["reaction", "needs", "trigger", "runs fired", "own dmg", "clear", "mean floor"],
  reacts.map(({ r, runs }) => {
    const own = sum(runs.map((x) => x.reactionDmg[r.id] || 0)), tot = sum(runs.map((x) => sum(Object.values(x.dmg)))) || 1;
    return [r.name, r.needs.map(name).join(" + "), `${r.effect.on} ${r.effect.effect}${r.effect.chance ? " " + pc(r.effect.chance) : ""}`,
      `${runs.filter((x) => x.reactionDmg[r.id]).length}/${runs.length}`, pc(own / tot), pc(clearRate(runs)), f2(mean(runs.map((x) => x.tierReached)))];
  })), "");

P("## Events (one forced event type on floors 2-5)", "", `Synergy bot, ${CFG.days} days x seeds ${CFG.seeds.join(",")}. Baseline synergy hearts lost/min: ${f2(perMin(syn, "hurt"))}.`, "");
P(table(["event", "events", "won", "failed", "died during", "rewards (pick/heal/levelUp)", "hearts lost/min during", "run clear"],
  events.map(({ type, runs }) => {
    const ev = runs.flatMap((r) => r.events), dur = sum(ev.map((x) => x.dur)) / 60 || 1;
    const rw = (k) => ev.filter((x) => x.status === "won" && x.reward === k).length;
    return [type, ev.length, pc(rate(ev, (x) => x.status === "won")), pc(rate(ev, (x) => x.status === "failed")), ev.filter((x) => x.status === "died").length,
      `${rw("pick")}/${rw("heal")}/${rw("levelUp")}`, f2(sum(ev.map((x) => x.hurt)) / dur), pc(clearRate(runs))];
  })), "");

P("## Endless to 600 s", "");
const endRow = (label, rs) => {
  const eb = rs.flatMap((r) => r.bosses.filter((b) => b.endless));
  const simS = sum(rs.map((r) => r.runTime)), wall = sum(rs.map((r) => r.wallMs));
  return [label, rs.length, pc(rate(rs, (r) => r.cleared)), `${f1(Math.min(...rs.map((r) => r.endlessT)))}-${f1(Math.max(...rs.map((r) => r.endlessT)))}`,
    rs.filter((r) => r.endlessT >= ENDLESS_CAP).length, `${Math.min(...rs.map((r) => r.tierReached))}-${Math.max(...rs.map((r) => r.tierReached))}`,
    f1(med(eb.map(bossTTK))), Math.max(...rs.map((r) => r.maxEnemies)), f2(wall / (simS || 1))];
};
P(table(["build", "runs", "cleared", "endless s (min-max)", "hit 600 s", "tier reached", "median endless boss TTK s", "max enemies", "wall ms per sim s"],
  [endRow("mythics L3, mortal", endlessMortal), endRow("mythics L3, god mode", endlessGod), endRow("drafted (synergy), god mode", endlessGodPlain)]), "");
P("tests/balance.test.js requires the mortal mythic build to die before 600 s of endless; god mode checks that nothing stalls, leaks or turns NaN that far.", "");

P("## Notes for readers", "",
  "- Forced builds (first picks, pairs, reactions, endless) skip the opening draft; the bot then drafts with the synergy rule.",
  "- Forced events take a real seeded spec of that type from another day for each floor, so placement is fair but not today's.",
  "- Hook damage cannot be split per augment (DamageEvents carry no augment id); the per-augment tables show the whole build's split.",
  HARNESS_BOT ? "- The plain autopilot only walks toward holdZone circles, collector canisters and wanted pods, so hunt, elite, keepAway and closeCall win rates measure a bot that ignores the goal." : "- Event goals are simple pulls toward the target; the bot does not plan routes or body-block for the drone, so low event win rates still need a human check.",
  "- Kill-heal on-kill effects share one 8 s cooldown (combat.js KILL_HEAL_GAP), which caps hearts healed per minute.", "");

// ---------- JSON summary (read by tools/playtest_compare.mjs) ----------
const num = (x) => (Number.isFinite(x) ? Math.round(x * 1000) / 1000 : null);
const runStats = (rs) => ({
  runs: rs.length, clear: num(clearRate(rs)), meanFloor: num(mean(rs.map((r) => r.tierReached))), deaths: deathsByFloor(rs),
  medianClearS: num(med(rs.filter((r) => r.cleared).map((r) => r.clearTime))), healPerMin: num(perMin(rs, "healed")), hurtPerMin: num(perMin(rs, "hurt")),
  share: Object.fromEntries(Object.entries(share(rs)).map(([k, v]) => [k, num(v)])),
});
let commit = null;
try { commit = execSync("git rev-parse --short HEAD", { cwd: ROOT }).toString().trim(); } catch { /* not a git checkout */ }
const summary = {
  date: DATE, commit, quick: QUICK, harnessBot: HARNESS_BOT, runs: all.length,
  baseline: Object.fromEntries(Object.entries(base).map(([s, rs]) => [s, runStats(rs)])),
  boss: Object.fromEntries(["sentinel", "hive_mother", "prism_core"].map((strain, i) => {
    const [, runs, reached, killed, ttk] = bossRows[i];
    return [strain, { runs, reached, killed: num(parseFloat(killed) / 100), medianTTK: num(parseFloat(ttk)), diedOnF6: bossRows[i][9] }];
  })),
  firstPick: Object.fromEntries(first.map((x) => [x.id, runStats(x.runs)])),
  reactions: Object.fromEntries(reacts.map(({ r, runs }) => [r.id, {
    ...runStats(runs), ownShare: num(sum(runs.map((x) => x.reactionDmg[r.id] || 0)) / (sum(runs.map((x) => sum(Object.values(x.dmg)))) || 1)),
  }])),
  events: Object.fromEntries(events.map(({ type, runs }) => {
    const ev = runs.flatMap((r) => r.events), dur = sum(ev.map((x) => x.dur)) / 60 || 1;
    return [type, { events: ev.length, won: num(rate(ev, (x) => x.status === "won")), diedDuring: ev.filter((x) => x.status === "died").length, hurtPerMin: num(sum(ev.map((x) => x.hurt)) / dur), runClear: num(clearRate(runs)) }];
  })),
  endless: Object.fromEntries([["mortal", endlessMortal], ["god", endlessGod], ["godDrafted", endlessGodPlain]].map(([k, rs]) => [k, {
    runs: rs.length, minEndlessS: num(Math.min(...rs.map((r) => r.endlessT))), maxEndlessS: num(Math.max(...rs.map((r) => r.endlessT))),
    maxTier: Math.max(...rs.map((r) => r.tierReached)), maxEnemies: Math.max(...rs.map((r) => r.maxEnemies)),
  }])),
  outliers: {
    broken: broken.map((r) => `${r.scenario} ${r.key} s${r.seed}`), neverDie: neverDie.map((x) => x.label), hotFirst: firstHot.map((x) => x.id),
    alwaysEarly: alwaysEarly.map((x) => x.id), deadReactions: deadReacts.map((x) => x.r.id), lopsidedEvents: lopsided.map((e) => e.type), endlessStalls: stalls,
  },
};

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, L.join("\n"));
writeFileSync(OUT.replace(/\.md$/, "") + ".json", JSON.stringify(summary, null, 1) + "\n");
log("wrote " + OUT + " and its .json summary");
