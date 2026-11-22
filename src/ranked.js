// Ranked daily runs (not a sim file; game.js must not import it). main.js asks for a ticket at DIVE and, with one, tracks the run:
//   askTicket(client, { day, wait, onLate }) -> client.startRun(day)'s answer, or null after `wait` ms (3 s): play is never held up by
//     the network. An answer that arrives after the wait goes to onLate(answer) instead (main.js attaches it if the run has barely begun).
//   trackRankedRun({ game, rec, client, runId })   wraps the game's step and actions (over recordGame's wrappers, so each call is
//     logged first) and checks after every one: each time world.tier rises (the release onto floor 1, a reel pick, an endless floor),
//     the first time world.clearTime is set (the boss kill, so a run abandoned at the choice ranks as killed), and whenever
//     CHECKPOINT_SECONDS of world time have passed since the last one (bounds a chunk), it sends checkpoint seq 0, 1, 2, ... with that
//     moment's values and the log entries since the previous post; when the game reaches "result" it sends the finish with the
//     remaining entries, once, and stops.
import { toBase64 } from "./board.js";
import { encodeLog } from "./runlog.js";
import { breakdown } from "./score.js";

export const TICKET_WAIT_MS = 3000;
export const CHECKPOINT_SECONDS = 30;
const WRAPPED = ["step", "dive", "release", "takePick", "reroll", "takeReel", "takeDoor", "patch", "chooseEndless", "takeReward"]; // runlog.js's ACTIONS and step

export function askTicket(client, { day, wait = TICKET_WAIT_MS, onLate } = {}) {
  let timer, waited = false;
  const late = new Promise((resolve) => { timer = setTimeout(() => { waited = true; resolve(null); }, wait); });
  const answer = Promise.resolve().then(() => client.startRun(day)).catch(() => null);
  if (onLate) answer.then((t) => { if (waited && t) onLate(t); });
  return Promise.race([answer, late]).finally(() => clearTimeout(timer));
}

export function trackRankedRun({ game, rec, client, runId }) {
  const log = rec.log();
  let seq = 0, from = 0, tier = 0, cleared = false, lastAt = 0, done = false;
  // The entries since the previous post, up to `to` (the length at the moment the values were read).
  const chunk = (to) => { const c = toBase64(encodeLog({ ...log, entries: log.entries.slice(from, to) })); from = to; return c; };
  function check() {
    if (done) return;
    const to = log.entries.length;
    if (game.state === "result" && game.result) {
      done = true;
      client.finish(runId, { seq, result: game.result }, chunk(to));
      return;
    }
    const w = game.world;
    if (!w) return;
    const kill = !cleared && w.clearTime != null;
    if (!(w.tier > tier) && !kill && !(w.runTime - lastAt >= CHECKPOINT_SECONDS)) return;
    tier = w.tier; cleared = w.clearTime != null; lastAt = w.runTime;
    const cp = { seq: seq++, tier: w.tier, killed: w.clearTime != null, timeAlive: w.runTime, clearTime: w.clearTime ?? null, build: Object.fromEntries(game.owned), score: breakdown(w).total, kills: w.kills ?? 0, bestChain: w.score?.bestChain ?? 0 };
    client.checkpoint(runId, cp, chunk(to));
  }
  for (const m of WRAPPED) {
    const call = game[m];
    game[m] = (...args) => { const r = call(...args); check(); return r; };
  }
}

// True the first time per mark in this tab (main.js passes sim|day): a reload that lands on the same build again plays unranked.
// With no usable session storage it is false too, so a browser that blocks it never reloads on every DIVE.
export function reloadOnce(store, mark) {
  try {
    if (store.getItem("dailylab:board-reload") === mark) return false;
    store.setItem("dailylab:board-reload", mark);
    return true;
  } catch { return false; }
}

// The day's ranked runId, kept so a result reopened after a reload still gets its ranked line. Storage may be missing or throw.
export function saveRunId(store, key, runId) { try { store.setItem(`dailylab:board-run:${key}`, runId); } catch { /* the line just won't survive a reload */ } }
export function loadRunId(store, key) { try { return store.getItem(`dailylab:board-run:${key}`) || null; } catch { return null; } }
