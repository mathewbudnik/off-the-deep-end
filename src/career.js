// The lab career (docs/2026-11-09-lab-career-design.md): Clearance points a dive earns and the level they add up to.
// Pure and dependency-free (not a sim file), so the board server can run the same scoring. "Clearance" is the career
// currency; the in-run XP is progression.js and has nothing to do with it.
//   clearanceFor(result, { streak, newEntries }) -> { lines: [{ id, label, count, points }], total }
//     result is game.js finish()'s shape or a storage history record (which has no stats, endless or eventsWon objects).
//     streak: consecutive dived days ending on the result's day; newEntries: Archive entries this dive added.
//   totalForLevel(n) -> points needed to reach level n (level 1 is 0)
//   levelFor(total)  -> { level, into, need }: points into the level and the level's cost (need is null at MAX_LEVEL)
export const MAX_LEVEL = 50;
export const POINTS = { floor: 10, layer: 15, clear: 50, event: 10, endlessFloor: 5, endlessCap: 50, entry: 25, streakDay: 0.02, streakCap: 0.2 };
const BOSS_FLOOR = 6; // waves.js FINAL_TIER, repeated so this file stays dependency-free (career.test.js checks they match)

export function clearanceFor(result, { streak = 0, newEntries = 0 } = {}) {
  const floors = Math.max(1, Math.min(BOSS_FLOOR, result.tierReached ?? 1));
  const layers = Math.max(0, Math.min(3, result.layersBroken ?? (result.cleared ? 3 : 0)));
  const endlessTier = result.endless?.tier ?? result.endlessTier ?? null;
  const endless = endlessTier == null ? 0 : Math.max(0, endlessTier - BOSS_FLOOR);
  const events = result.eventsWon ?? 0;
  const lines = [
    { id: "depth", label: "DEPTH REACHED", count: floors, points: floors * POINTS.floor },
    { id: "layers", label: "LAYERS BROKEN", count: layers, points: layers * POINTS.layer },
    { id: "clear", label: "SPECIMEN FILED", count: result.cleared ? 1 : 0, points: result.cleared ? POINTS.clear : 0 },
    { id: "events", label: "FLOOR EVENTS WON", count: events, points: events * POINTS.event },
    { id: "endless", label: "ENDLESS", count: endless, points: Math.min(POINTS.endlessCap, endless * POINTS.endlessFloor) },
    { id: "archive", label: "NEW TO THE ARCHIVE", count: newEntries, points: newEntries * POINTS.entry },
  ];
  const base = lines.reduce((s, l) => s + l.points, 0);
  const pct = Math.min(POINTS.streakCap, Math.max(0, streak) * POINTS.streakDay);
  lines.push({ id: "streak", label: "STREAK", count: streak, points: Math.round(base * pct) });
  return { lines, total: base + lines.at(-1).points };
}

// Level n + 1 costs 100 + 25 (n - 1) more than level n.
const costOf = (level) => 100 + 25 * (level - 1);
export const totalForLevel = (n) => 100 * (n - 1) + 12.5 * (n - 1) * (n - 2);

export function levelFor(total) {
  let level = 1;
  while (level < MAX_LEVEL && total >= totalForLevel(level + 1)) level++;
  return { level, into: total - totalForLevel(level), need: level < MAX_LEVEL ? costOf(level) : null };
}
