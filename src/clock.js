// The board day: one shared calendar day for every player, turning over at midnight US Eastern.
// Not a sim file (game.js never imports it), so Intl is fine here.
export const BOARD_TZ = "America/New_York";

const fmt = new Intl.DateTimeFormat("en-US", { timeZone: BOARD_TZ, year: "numeric", month: "2-digit", day: "2-digit" });

// "YYYY-MM-DD" of the Eastern calendar day containing this instant.
export function boardDayKey(date) {
  const p = Object.fromEntries(fmt.formatToParts(date).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}

// Milliseconds to the next Eastern midnight. Steps forward by the hour until the day changes (a day is at most 25 h),
// then bisects that hour to the millisecond, so 23 h and 25 h days come out right.
export function msUntilRollover(date) {
  const t0 = date.getTime();
  const key = boardDayKey(date);
  let hi = t0;
  do hi += 3600e3; while (boardDayKey(new Date(hi)) === key);
  let lo = hi - 3600e3; // still today; hi is already tomorrow
  while (hi - lo > 1) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (boardDayKey(new Date(mid)) === key) lo = mid; else hi = mid;
  }
  return hi - t0;
}
