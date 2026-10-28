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

  // Hints: "hint:<kind>" -> true. No `started` check; storage that throws just means the hint shows again (memory still stops a repeat this session).
  function hintSeen(kind) {
    try { if (backend && backend.getItem(PREFIX + "hint:" + kind) != null) return true; } catch { /* fall through to memory */ }
    return memory.has("hint:" + kind);
  }
  function markHint(kind) {
    try { memory.set("hint:" + kind, "true"); backend?.setItem(PREFIX + "hint:" + kind, "true"); } catch { /* memory copy is enough */ }
  }

  return {
    hintSeen,
    markHint,
    getAttempt: read,
    startAttempt: (key) => write(key, { started: true, v: 2 }),
    saveResult: (key, result) => write(key, { started: true, v: 2, result }),
    // Playtest reset: forgets the day's attempt (and result) so the day can be played again.
    clearAttempt(key) {
      memory.delete(key);
      try { backend?.removeItem(PREFIX + key); } catch { /* memory copy is already gone */ }
    },
  };
}
