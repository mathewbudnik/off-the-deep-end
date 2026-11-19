// Crash log (playtest 2026-11-19: "the game breaks around depth 3 or 4"). A drawing error used to stop the frame loop for good, so the
// game froze with no trace. Now the loop survives it and the error is kept on the device: open the game with ?errors to read the list.
export const CRASH_KEY = "dl.errors", CRASH_MAX = 8;

export function noteError(store, err, where, at = Date.now()) {
  const msg = String(err?.message ?? err).slice(0, 200), stack = String(err?.stack ?? "").split("\n").slice(0, 6).join("\n");
  let list = [];
  try { list = JSON.parse(store?.getItem(CRASH_KEY) || "[]"); } catch { list = []; }
  const same = list.find((e) => e.msg === msg && e.where === where);
  if (same) { same.n += 1; same.last = at; }
  else list.push({ msg, where, stack, n: 1, first: at, last: at });
  list = list.slice(-CRASH_MAX);
  try { store?.setItem(CRASH_KEY, JSON.stringify(list)); } catch { /* storage full or blocked: the console still has it */ }
  return list;
}

export function readErrors(store) {
  try { return JSON.parse(store?.getItem(CRASH_KEY) || "[]"); } catch { return []; }
}
