// The clip (viral loop V4, docs/2026-11-15-viral-loop-design.md): ~10 s of a run's best moment, recorded from its replay as a vertical
// video with a title band. Not a sim file: it reads a replay. Pure parts here (tested); the recording itself is in main.js / ui/clip.js.
//   bestMoment(log) -> { kind, from, to, at }   kind: "kill" | "break" | "close" | "burst" | "end"; from/to/at on the playback clock (s)
//     Ranked like a play-of-the-game pick (Overwatch's POTG scores the biggest swing; Rocket League replays the goal): the boss kill,
//     else the deepest boss layer breaking, else the closest call (down to the last heart and still standing 3 s later), else the biggest burst of
//     kills, else the end of the run. Provisional scores, for Mathew's playtest.
//   clipLayout(w, h) -> { band, foot, src: (cw, ch) -> {sx, sy, sw, sh}, dst }   720x1280: a title band, the fight, a foot line
//   clipLines(meta, result, diveNo, host) -> { top, name, line, foot }    momentLabel(kind) -> the band's kicker ("one heart left")
import { createReplayer } from "./replay.js";
import { labDepth } from "./depth.js";

export const CLIP_BEFORE = 7, CLIP_AFTER = 3; // seconds around the moment: the build-up matters more than the aftermath
const BURST_WINDOW = 2.5, BURST_MIN = 5, CLOSE_HOLD = 3;
export const SCORE = { kill: 100, break: 40, close: 30 }; // a burst scores 2 a kill and 6 an elite (5 plain kills = 10)
const STEP = 1 / 30;

export function bestMoment(log) {
  const r = createReplayer(log);
  let killAt = null, breakAt = null, close = null, pendingClose = null, best = null;
  const kills = []; // [clock, weight]
  while (!r.done) {
    const out = r.advance(STEP);
    if (out?.action) { r.act(); continue; }
    const w = r.game.world, t = r.clock;
    if (!w) continue;
    const ev = w.events;
    if (killAt == null && w.state === "cue" && w.cue?.kind === "kill") killAt = t;
    if (ev.layerBreak.length) breakAt = t; // the deepest layer: the last to break
    for (const h of ev.hurt) if (h.left <= 1 && h.left > 0) pendingClose ??= t;
    if (pendingClose != null && t - pendingClose >= CLOSE_HOLD) { if (w.player.hp > 0 && !close) close = pendingClose; pendingClose = null; }
    for (const k of ev.kills) kills.push([t, k.elite ? 6 : 2]);
    for (const v of Object.values(ev)) if (Array.isArray(v)) v.length = 0;
  }
  const end = r.clock;
  // the burst: the densest BURST_WINDOW of kills (two pointers over the kill list)
  for (let a = 0, b = 0, sum = 0; b < kills.length; b++) {
    sum += kills[b][1];
    while (kills[b][0] - kills[a][0] > BURST_WINDOW) sum -= kills[a++][1];
    if (b - a + 1 >= BURST_MIN && (!best || sum > best.score)) best = { score: sum, at: kills[b][0] };
  }
  const pick = killAt != null ? ["kill", killAt] : breakAt != null ? ["break", breakAt]
    : close != null && (!best || SCORE.close >= best.score) ? ["close", close] : best ? ["burst", best.at] : ["end", end];
  return span(pick[0], pick[1], end);
}

function span(kind, at, end) {
  const to = Math.min(end, at + CLIP_AFTER), from = Math.max(0, to - CLIP_BEFORE - CLIP_AFTER);
  return { kind, at, from, to };
}

export const CLIP_W = 720, CLIP_H = 1280, BAND_H = 176, FOOT_H = 88;
// The fight fills the middle, cropped to cover it from the centre of the screen canvas (the camera keeps the diver near the centre).
export function clipLayout() {
  const dst = { x: 0, y: BAND_H, w: CLIP_W, h: CLIP_H - BAND_H - FOOT_H };
  const src = (cw, ch) => {
    const k = Math.max(dst.w / cw, dst.h / ch), sw = dst.w / k, sh = dst.h / k;
    return { sx: (cw - sw) / 2, sy: (ch - sh) / 2, sw, sh };
  };
  return { band: { x: 0, y: 0, w: CLIP_W, h: BAND_H }, foot: { x: 0, y: CLIP_H - FOOT_H, w: CLIP_W, h: FOOT_H }, dst, src };
}

const LINES = { kill: "the boss goes down", break: "a layer breaks", close: "one heart left", burst: "the burst", end: "the end" };
export function clipLines(meta, result, diveNo, host = "daily-lab.pages.dev") {
  const how = !result ? "" : result.cleared ? `broke it · ${labDepth(result)}` : `reached ${labDepth(result)}`;
  return { top: `DAILY LAB · DIVE ${String(diveNo).padStart(3, "0")}`, name: meta.username, line: how, foot: `same dive, your turn · ${host}` };
}
export const momentLabel = (kind) => LINES[kind] ?? "";
