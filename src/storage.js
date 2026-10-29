import { bossForDay } from "./bosses.js";
import { hash, mulberry } from "./rng.js";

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
    },
  };
}
