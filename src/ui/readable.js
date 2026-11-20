// Readable numbers (Mathew 2026-11-19: "500% ... I don't really know what that means"). Cards keep their real rules but say them in
// units the diver can see: damage as the numbers that float off foes (Slay the Spire resolves a card's damage against your Strength),
// stat boosts as before → after (Diablo's and Path of Exile's item comparison, Brotato's stat panel), and a strip with the diver's own
// numbers to read them against. Facts only, never which card to take.
//   realDamage(text, stats)          -> text with each "% damage" phrase turned into damage at the diver's current stats
//   statChanges(before, after)       -> ["Dart 10 → 15", "3.0 → 3.8 shots/s", ...] for every stat that moves
//   diverLine(stats)                 -> "DART 10 · 3.0 SHOTS/S · 5 HEARTS · DASH 1.6s"
const NUM = String.raw`(\d+(?:\.\d+)?)(?:→(\d+(?:\.\d+)?))?`;
const fmt = (x) => (x < 10 ? String(Math.round(x * 10) / 10) : String(Math.round(x)));
const scaled = (base) => (_, a, b) => (b ? `${fmt((a / 100) * base)}→${fmt((b / 100) * base)}` : fmt((a / 100) * base));

export function realDamage(text, stats) {
  if (!text || !(stats?.damage > 0)) return text;
  const dart = stats.damage, gun = stats.damage * (stats.fireRate || 0);
  const sub = (re, base, unit) => (s) => s.replace(new RegExp(re, "g"), (m, a, b) => `${scaled(base)(m, a, b)}${unit}`);
  return [
    sub(`${NUM}% of gun DPS`, gun, " damage a second"),
    sub(`${NUM}% of your damage (?:per|a) second`, dart, " damage a second"),
    sub(`${NUM}% of your damage per max heart`, dart, " damage per max heart"),
    sub(`${NUM}% damage/s`, dart, " damage a second"),
    sub(`${NUM}% dart damage`, dart, "-damage darts"),
    (s) => s.replace(new RegExp(`for ${NUM}% damage`, "g"), (m, a, b) => `for ${scaled(dart)(m, a, b)} damage`),
  ].reduce((s, f) => f(s), text);
}

const near = (a, b) => Math.abs(a - b) < 1e-6;
const ROWS = [
  ["damage", (a, b) => `Dart ${fmt(a)} → ${fmt(b)}`],
  ["fireRate", (a, b) => `${a.toFixed(1)} → ${b.toFixed(1)} shots/s`],
  ["crit", (a, b) => `Crit ${Math.round(a * 100)}% → ${Math.round(b * 100)}%`],
  ["critMult", (a, b) => `Crits x${fmt(a)} → x${fmt(b)}`],
  ["maxHp", (a, b) => `Hearts ${a} → ${b}`],
  ["speed", (a, b) => `Speed ${Math.round(a)} → ${Math.round(b)}`],
  ["dashCd", (a, b) => `Dash ${a.toFixed(2)}s → ${b.toFixed(2)}s`],
];
export function statChanges(before, after) {
  if (!before || !after) return [];
  return ROWS.filter(([k]) => Number.isFinite(before[k]) && Number.isFinite(after[k]) && !near(before[k], after[k])).map(([k, f]) => f(before[k], after[k]));
}

export function diverLine(stats) {
  if (!stats) return "";
  return `DART ${fmt(stats.damage)} · ${stats.fireRate.toFixed(1)} SHOTS/S · ${stats.maxHp} HEARTS · DASH ${stats.dashCd.toFixed(1)}s`;
}
