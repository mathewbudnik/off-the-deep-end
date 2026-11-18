// Watching a run (viral loop V3, docs/2026-11-15-viral-loop-design.md). Not a sim file: it drives the real game from a run log
// (runlog.js), so the run plays exactly as it was dived.
//   createReplayer(log) -> { game, advance(dt), act(), seek(t), done, at }
//     advance(dt): plays logged steps worth dt seconds of world time. It stops before the next action (a pick, a reel, the endless
//       choice) and returns it, so the viewer can show it first; act() then applies it. Returns { done: true } at the end, else null.
//     seek(t, onEntry): plays everything, actions included, until the world's run time reaches t (no drawing; the world's events are
//       cleared after each entry, once onEntry(game) has read them: the run file's killer tally, ui/runfile.js).
//     skipTo(c): the same, by the playback clock: c seconds of logged steps (run time stands still in cues; the clock never does).
//     clock: seconds of logged steps played so far.
//   joinLogs(logs) -> RunLog: the server's chunks (each an encodeLog of a slice with the same header) joined in seq order.
//   unpack(base64) -> RunLog (a gzipped chunk), pack(log) -> base64 (gzipped encodeLog: a saved dive is ~30 KB a few minutes).
//   watchable(meta, { today, filedToday }) -> "now" | "after-dive" | "old-sim": today's run opens after your own dive (Wordle keeps
//     its answer hidden the same way); a run dived on another sim version can't replay faithfully.
import { createGame } from "./game.js";
import { createStorage } from "./storage.js";
import { decodeLog, encodeLog } from "./runlog.js";
import { SIM_VERSION } from "./sim-version.js";

export function createReplayer(log) {
  const game = createGame(log.key, createStorage(), { rngSeed: log.rngSeed, firstMeet: log.firstMeet });
  const entries = log.entries;
  let i = 0, budget = 0, clock = 0;
  const step = (e) => { clock += e[1]; game.step(e[1], e[2] === null ? null : { mx: e[2], my: e[3], dash: e[4] }); };
  const quiet = (stop, onEntry) => {
    while (i < entries.length && !stop()) {
      const e = entries[i++];
      if (e[0] === "a") game[e[1]](e[2]); else step(e);
      onEntry?.(game);
      if (game.world) for (const v of Object.values(game.world.events)) if (Array.isArray(v)) v.length = 0;
    }
    budget = 0;
  };
  const r = {
    game,
    get done() { return i >= entries.length; },
    get at() { return entries.length ? i / entries.length : 1; },
    get clock() { return clock; },
    advance(dt) {
      budget += dt;
      while (i < entries.length) {
        const e = entries[i];
        if (e[0] === "a") return { action: e[1], arg: e[2] };
        if (e[1] > budget) return null;
        budget -= e[1];
        step(e);
        i++;
      }
      return { done: true };
    },
    act() {
      const e = entries[i];
      if (e?.[0] !== "a") return;
      game[e[1]](e[2]);
      i++;
    },
    seek(t, onEntry) { quiet(() => game.world && game.world.runTime >= t && entries[i][0] === "s", onEntry); },
    skipTo(c) { quiet(() => clock >= c && entries[i][0] === "s"); },
  };
  return r;
}

export const joinLogs = (logs) => ({ ...logs[0], entries: logs.flatMap((l) => l.entries) });

const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
function toB64(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
const through = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
export const unpack = async (b64) => decodeLog(await through(fromB64(b64), new DecompressionStream("gzip")));
export const pack = async (log) => toB64(await through(encodeLog(log), new CompressionStream("gzip")));

export function watchable(meta, { today, filedToday }) {
  if (meta.simVersion !== SIM_VERSION) return "old-sim";
  return meta.day === today && !filedToday ? "after-dive" : "now";
}

// A shared run from the board (server/src/replays.js): { meta, log } or null (offline, gone, or not a counted run).
export async function loadReplay(base, runId, fetchFn = globalThis.fetch) {
  try {
    const res = await fetchFn(`${base}/runs/${encodeURIComponent(runId)}/replay`);
    if (!res.ok) return null;
    const { chunks, ...meta } = await res.json();
    if (!Array.isArray(chunks) || !chunks.length) return null;
    return { meta, log: joinLogs(await Promise.all(chunks.map(unpack))) };
  } catch { return null; }
}

// This device's own last daily dive, kept so "watch your dive" works offline (main.js saves it when the dive is filed).
export const LAST_LOG_KEY = "dailylab:last-log";
export const PENDING_WATCH_KEY = "dailylab:watch-pending"; // a shared run's id, waiting for the viewer's own dive (?r=)
