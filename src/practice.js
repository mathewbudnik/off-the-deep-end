// Practice tank: unranked dives on random seeds, opened after today's real dive, and before a new player's first ranked dive. A practice key is a calendar date
// from 2001-2019, before any daily dive, so it is never today's or tomorrow's specimen.
const FROM = Date.UTC(2001, 0, 1), TO = Date.UTC(2019, 11, 31);
const DAY = 86400000;

export function practiceKey(rng) {
  const days = Math.floor(rng() * ((TO - FROM) / DAY + 1));
  return new Date(FROM + days * DAY).toISOString().slice(0, 10);
}

export function isPracticeKey(key) {
  if (typeof key !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return false;
  const t = Date.parse(key + "T00:00:00Z");
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === key && t >= FROM && t <= TO;
}
