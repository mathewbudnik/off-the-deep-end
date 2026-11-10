import { bossForDay } from "./bosses.js";
import { hash, mulberry } from "./rng.js";
import { clearanceFor, levelFor } from "./career.js";
import { streak } from "./journey.js";

// Attempt storage: one attempt per day. Backed by a localStorage-like object, falling back to memory
// whenever the backend is missing or throws (private mode, blocked storage, quota).
const PREFIX = "dailylab:";

export function createStorage(backend) {
  const memory = new Map();

  function write(key, value) {
    const text = JSON.stringify(value);
    memory.set(key, text);
    try { backend?.setItem(PREFIX + key, text); } catch { /* memory copy is enough */ }
  }

  function read(key) {
    let text = null;
    try { text = backend ? backend.getItem(PREFIX + key) : null; } catch { text = null; }
    if (text == null) text = memory.get(key) ?? null;
    if (text == null) return null;
    try {
      const v = JSON.parse(text);
      return v && v.started ? v : null;
    } catch { return null; }
  }

  // Journey data (profile, history, discoveries): plain JSON values, no `started` check.
  function readRaw(key, fallback) {
    let text = null;
    try { text = backend ? backend.getItem(PREFIX + key) : null; } catch { text = null; }
    if (text == null) text = memory.get(key) ?? null;
    if (text == null) return fallback;
    try { return JSON.parse(text); } catch { return fallback; }
  }

  function getProfile() {
    let p = readRaw("profile", null);
    if (!p) {
      const rng = mulberry(hash(String(Date.now())));
      p = { subject: String(1000 + Math.floor(rng() * 9000)), signature: null, onboarded: false, coached: false };
      write("profile", p);
    }
    return p;
  }

  const history = () => [...readRaw("history", [])].sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));

  // One record per day key; a second call for the same key only fills in an Anomaly that arrived late (its rarity table loaded after the dive).
  function recordDive(result) {
    const list = readRaw("history", []);
    const had = list.find((r) => r.key === result.key);
    if (had) { if (!had.anomaly && result.anomaly) { had.anomaly = result.anomaly; write("history", list); } return; }
    const st = result.stats ?? {};
    list.push({
      key: result.key, dive: result.dive ?? null, cleared: !!result.cleared, tierReached: result.tierReached ?? 1,
      layersBroken: result.layersBroken ?? (result.cleared ? 3 : 0), time: st.time ?? null, clearTime: result.clearTime ?? null,
      kills: st.kills ?? 0, weapon: st.weapon ?? null, build: [...(result.build ?? [])], reactionIds: [...(result.reactionIds ?? [])], anomaly: result.anomaly ?? null,
      eventsWon: result.eventsWon ?? 0, endlessTier: result.endless?.tier ?? null, dashes: st.dashes ?? null, heartsLost: st.heartsLost ?? null, // career (career.js)
    });
    write("history", list);
  }

  // First sightings only: reactions, mutations (build ids), the day's specimen (boss strain) and gun.
  function logDiscoveries(result) {
    const list = readRaw("discoveries", []);
    const have = new Set(list.map((d) => d.kind + ":" + d.id));
    const add = (kind, id) => {
      if (id == null || have.has(kind + ":" + id)) return;
      have.add(kind + ":" + id);
      list.push({ id, kind, key: result.key, dive: result.dive ?? null });
    };
    for (const id of result.reactionIds ?? []) add("reaction", id);
    for (const id of result.build ?? []) add("mutation", id);
    add("specimen", bossForDay(result.key));
    add("gun", result.stats?.weapon ?? null);
    write("discoveries", list);
  }

  // The lab career (career.js): { v, total, awarded: { dayKey: points }, backfilled }. One award per day key.
  const career = () => readRaw("career", null) ?? { v: 1, total: 0, awarded: {}, backfilled: false };
  const entriesOn = (key) => readRaw("discoveries", []).filter((d) => d.key === key).length;
  // Dives from before the career existed are scored once from the history: no event or streak lines (the old records don't hold them).
  function backfill(c, skipKey) {
    if (c.backfilled) return c;
    for (const r of readRaw("history", [])) {
      if (r.key === skipKey || c.awarded[r.key] != null) continue;
      c.awarded[r.key] = clearanceFor(r, { newEntries: entriesOn(r.key) }).total;
      c.total += c.awarded[r.key];
    }
    c.backfilled = true;
    return c;
  }
  // Files the dive (history and discoveries, both idempotent) and pays its Clearance once.
  // -> { receipt, before, after, awarded }: levelFor() before and after; awarded is false when this day was already paid.
  function awardDive(result) {
    recordDive(result); logDiscoveries(result);
    const c = backfill(career(), result.key);
    const receipt = clearanceFor(result, { streak: streak(history(), result.key), newEntries: entriesOn(result.key) });
    const before = levelFor(c.total), awarded = c.awarded[result.key] == null;
    if (awarded) { c.awarded[result.key] = receipt.total; c.total += receipt.total; }
    write("career", c);
    return { receipt, before, after: levelFor(c.total), awarded };
  }
  // Read-only view for screens; scores the old history on first use.
  function getCareer() {
    const c = career();
    if (!c.backfilled) write("career", backfill(c, null));
    return { total: c.total, ...levelFor(c.total) };
  }

  // Hints: "hint:<kind>" -> true. No `started` check; storage that throws just means the hint shows again (memory still stops a repeat this session).
  function hintSeen(kind) {
    try { if (backend && backend.getItem(PREFIX + "hint:" + kind) != null) return true; } catch { /* fall through to memory */ }
    return memory.has("hint:" + kind);
  }
  function markHint(kind) {
    try { memory.set("hint:" + kind, "true"); backend?.setItem(PREFIX + "hint:" + kind, "true"); } catch { /* memory copy is enough */ }
  }

  return {
    getProfile,
    saveProfile: (p) => write("profile", p),
    history,
    recordDive,
    discoveries: () => readRaw("discoveries", []),
    logDiscoveries,
    awardDive,
    getCareer,
    hintSeen,
    markHint,
    getAttempt: read,
    startAttempt: (key) => write(key, { started: true, v: 2 }),
    saveResult: (key, result) => write(key, { started: true, v: 2, result }),
    // Playtest reset: forgets the day's attempt (and result) so the day can be played again.
    clearAttempt(key) {
      memory.delete(key);
      try { backend?.removeItem(PREFIX + key); } catch { /* memory copy is already gone */ }
      const list = readRaw("history", []);
      if (list.some((r) => r.key === key)) write("history", list.filter((r) => r.key !== key)); // else the lab still reads the day as dived
      const c = readRaw("career", null);
      if (c?.awarded?.[key] != null) { c.total -= c.awarded[key]; delete c.awarded[key]; write("career", c); } // a replayed day pays once
    },
  };
}
