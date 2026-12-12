// The autopsy's post-mortem (docs/2026-11-11-polish-audit.md P5): what killed the diver and where the damage came from.
// Borrowed from Dead Cells (the death screen names and shows the killer) and Vampire Survivors (the per-weapon damage table).
// Presentation only: main.js reads the world's events each frame before they drain; nothing here is in the sim or the stored result.
//   createTally() -> tally    tallyFrame(tally, world)  reads events.damage and events.hurt
//   damageRows(tally, weapon) -> [{ id, label, amount, share }] biggest first, shares sum to 1
//   killerOf(tally, bossId) -> { boss, name, sprite, depth } | null   (the boss is named by the caller: result.js STRAIN_NAMES)
// Provisional: the killer is the enemy whose edge was nearest the diver when the last heart went (hurt events carry no source),
// and items are one row because damage events carry no item id; per-item damage needs a sim field.
import { WEAPON_NAMES } from "./shots.js";

export const BUCKETS = ["weapon", "items", "reactions", "status", "lab"];
const LABELS = { items: "Items", reactions: "Reactions", status: "Burns and toxins", lab: "Lab events" };
const ENEMY_NAMES = { swarmer: "SWARMER", runner: "RUNNER", lunger: "LUNGER", marked: "MARKED TARGET", spitter: "SPITTER", eel: "EEL", puffer: "PUFFER", bloater: "BLOATER", shieldbearer: "SHIELD-BEARER", brood: "BROOD" };
const BOSS_SPRITES = { sentinel: "warden", hive_mother: "amalgam", prism_core: "lens", dread_maw: "dread_maw", pyroclast: "pyroclast", vector: "vector", rime_stalker: "rime_stalker" };

export const createTally = () => ({ damage: Object.fromEntries(BUCKETS.map((b) => [b, 0])), killer: null, kills: {}, events: {} }); // kills: type -> count, for the Bestiary; events: type -> { seen, won, best } for the Archive (2.3)

export const bucketOf = (ev) => (ev.gun ? "weapon" : ev.source === "reaction" ? "reactions" : ev.source === "status" ? "status" : ev.source === "pod" || ev.source === "event" ? "lab" : "items");

export function tallyFrame(t, world) {
  for (const ev of world.events?.damage ?? []) if (ev.amount > 0) t.damage[bucketOf(ev)] += ev.amount;
  for (const k of world.events?.kills ?? []) if (k.type) t.kills[k.type] = (t.kills[k.type] ?? 0) + 1;
  const ch = world.events?.challenge; // a floor event ends: seen, and won with the deepest floor it was won on
  if (ch && (ch.status === "won" || ch.status === "failed")) {
    const e = (t.events[ch.type] ??= { seen: 0, won: 0, best: 0 });
    e.seen++;
    if (ch.status === "won") { e.won++; e.best = Math.max(e.best, world.tier); }
  }
  const hurt = world.events?.hurt;
  if (!hurt?.length) return;
  const at = hurt[hurt.length - 1];
  if (at.by) { t.killer = { type: at.by, elite: false, specimen: null, depth: world.tier }; return; } // a hit that names its source (a bloater's burst)
  let best = null, bestD = Infinity;
  for (const e of world.enemies ?? []) {
    if (!(e.hp > 0)) continue;
    const d = Math.hypot(e.x - at.x, e.y - at.y) - (e.radius ?? 0);
    if (d < bestD) { bestD = d; best = e; }
  }
  if (best) t.killer = { type: best.type, elite: !!best.elite, specimen: best.specimen ?? null, depth: world.tier };
}

export function damageRows(t, weapon = "pistol") {
  const total = BUCKETS.reduce((s, b) => s + t.damage[b], 0);
  if (!total) return [];
  return BUCKETS.filter((b) => t.damage[b] > 0)
    .map((b) => ({ id: b, label: b === "weapon" ? WEAPON_NAMES[weapon] ?? WEAPON_NAMES.pistol : LABELS[b], amount: Math.round(t.damage[b]), share: t.damage[b] / total }))
    .sort((a, b) => b.amount - a.amount);
}

export function killerOf(t, bossId) {
  const k = t?.killer;
  if (!k) return null;
  if (k.type === "boss") return { boss: true, name: null, sprite: `mutants/boss_${BOSS_SPRITES[bossId] ?? "warden"}_idle.png`, depth: k.depth };
  const base = ENEMY_NAMES[k.type] ?? k.type.toUpperCase();
  const name = k.specimen ? `${k.specimen.toUpperCase()} SPECIMEN` : k.elite ? `ELITE ${base}` : base;
  return { name, type: k.type, sprite: `mutants/${k.type === "marked" ? "marked_target" : k.type}_idle.png`, depth: k.depth }; // type: the autopsy's lesson (S8)
}
