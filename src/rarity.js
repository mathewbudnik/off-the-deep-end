// Simulated rarity (no DOM). tools/build_rarity.mjs plays a seeded population of bot runs per day and writes
// data/rarity/<key>.json = { key, n, builds: {core sig: count}, firstPicks: {id: count}, reactions: {id: count} }.
// A run's Anomaly is the frequency of its rarest feature among those subjects (design: docs/2026-10-28-rarity-and-recognition-design.md §3.2, §4.1).
import { REACTIONS } from "./reactions.js";

// Lab views that show rarity, so a table arriving late re-renders them (never the intake form, mid-signature).
export const RARITY_VIEWS = new Set(["home", "report"]);

export const CLASS_NAMES = ["Baseline", "Deviant", "Aberrant", "Anomaly", "Unclassified"];

export const buildSignature = (ids) => [...new Set(ids)].sort().join("+");

// A full build is almost always unique, so builds are compared by their core: the 3 most-invested ids (rarity note §3.1).
export function buildCore(levels) {
  return Object.entries(levels).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 3).map(([id]) => id).sort();
}
const levelsOf = (ids, levels) => levels ?? Object.fromEntries(ids.map((id) => [id, 1]));

const bump = (obj, k) => { obj[k] = (obj[k] ?? 0) + 1; };

// runs: simulateRun results ({ buildIds, levels, firstPick, reactionIds }).
export function buildTable(key, runs) {
  const t = { key, n: runs.length, builds: {}, firstPicks: {}, reactions: {} };
  for (const r of runs) {
    bump(t.builds, buildSignature(buildCore(levelsOf(r.buildIds, r.levels))));
    if (r.firstPick) bump(t.firstPicks, r.firstPick);
    for (const id of new Set(r.reactionIds)) bump(t.reactions, id);
  }
  return t;
}

const reactionName = (id) => REACTIONS.find((r) => r.id === id)?.name ?? id;

// Smoothed frequencies f(x) = (count + 1) / (n + 1); the rarest feature sets p and oneIn.
// Classes: V below 0.1% or any reaction no subject found; IV below 1%; III below 5%; II below 25%; else I.
export function anomalyFor(result, table) {
  if (!table) return null;
  const f = (count) => ((count ?? 0) + 1) / (table.n + 1);
  const features = [{ p: f(table.builds[buildSignature(buildCore(levelsOf(result.build ?? [], result.stats?.levels)))]), fact: null }];
  if (result.firstPick) features.push({ p: f(table.firstPicks[result.firstPick]), fact: null });
  let unseen = false;
  for (const id of result.reactionIds ?? []) {
    const c = table.reactions[id] ?? 0;
    if (!c) unseen = true;
    features.push({ p: f(c), fact: `Found ${reactionName(id).toUpperCase()} (${foundByPct(id, table)}%).` });
  }
  const rarest = features.reduce((a, b) => (b.p < a.p ? b : a));
  const p = rarest.p;
  const cls = unseen || p < 0.001 ? 5 : p < 0.01 ? 4 : p < 0.05 ? 3 : p < 0.25 ? 2 : 1;
  const oneIn = Math.round(1 / p);
  return { cls, name: CLASS_NAMES[cls - 1], oneIn, rareFact: rarest.fact ?? "A build few subjects tried." };
}

// Percent of today's subjects that found a reaction, one decimal; null without a table.
export function foundByPct(id, table) {
  if (!table) return null;
  return Math.round((1000 * (table.reactions[id] ?? 0)) / table.n) / 10;
}

export async function loadRarity(key, fetchImpl = globalThis.fetch) {
  try {
    const res = await fetchImpl(`data/rarity/${key}.json`);
    if (!res.ok) return null;
    const t = await res.json();
    return t && typeof t.n === "number" ? t : null;
  } catch { return null; }
}
