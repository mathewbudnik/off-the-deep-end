import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame } from "../src/game.js";
import { createStorage } from "../src/storage.js";
import { autopilot } from "../src/harness.js";
import { recordGame, replayLog } from "../src/runlog.js";
import { createReplayer } from "../src/replay.js";
import { SIM_VERSION } from "../src/sim-version.js";
import { bestMoment, clipLayout, clipLines, momentLabel, CLIP_BEFORE, CLIP_AFTER, CLIP_W, CLIP_H, BAND_H, FOOT_H } from "../src/clip.js";

// Viral loop V4: the clip's moment is found from the replay alone, the same every time, and fits ~10 s.
function botRun(key) {
  const game = createGame(key, createStorage());
  const rec = recordGame(game, { simVersion: SIM_VERSION });
  game.dive();
  game.release(game.day.draft[0]);
  let i = 0;
  while (game.state !== "result" && i < 2e5) {
    const dt = 1 / 60 + (i++ % 5) * 1e-4;
    if (game.state === "dying") game.step(dt, null);
    else if (game.state === "fight" || game.state === "endless") game.step(dt, autopilot(game.world, (p) => p.offers[0]));
    else if (game.state === "pick") game.takePick(game.world.pendingPick.offers[0] ?? null);
    else if (game.state === "reel") game.takeReel(game.reelOffers[0]);
    else if (game.state === "door") game.takeDoor(0);
    else if (game.state === "finalChoice") game.chooseEndless(false);
  }
  return { game, log: rec.log() };
}
const run = botRun("2026-11-09"); // this bot breaks a boss layer and dies on the next (2026-11-09 since fight plan stage 3, 2026-12-04; 2026-11-02 since stage 1, 2026-12-03; 2026-11-14 since reels 2-4 went one rarity up, 2026-11-22; 2026-11-01 since the doors were parked, 2026-11-22; 2026-11-13 2026-11-06 until the defence and ally items port, 2026-11-19)
function breaksIn(log) { // boss layers broken, counted apart from bestMoment
  const r = createReplayer(log);
  let n = 0;
  while (!r.done) { const out = r.advance(1 / 30); if (out?.action) r.act(); else if (r.game.world) { n += r.game.world.events.layerBreak.length; r.game.world.events.layerBreak.length = 0; } }
  return n;
}
const clockOf = (log) => log.entries.reduce((s, e) => s + (e[0] === "s" ? e[1] : 0), 0);

test("bestMoment picks one moment, the same every time, inside the run and about 10 s long", () => {
  const m = bestMoment(run.log), end = clockOf(run.log);
  assert.ok(["kill", "break", "close", "burst", "end"].includes(m.kind));
  assert.deepEqual(bestMoment(run.log), m, "deterministic: the replay is the run");
  assert.ok(m.from >= 0 && m.from <= m.at && m.at <= m.to + 1e-9 && m.to <= end + 1e-9);
  assert.ok(m.to - m.from <= CLIP_BEFORE + CLIP_AFTER + 1e-9);
  assert.ok(breaksIn(run.log) > 0, "the seed still breaks a layer (else pick another)");
  assert.equal(m.kind, "break", "a boss layer down outranks every burst");
  assert.ok(momentLabel(m.kind).length > 0);
});

test("a run cut short before the boss still gets a moment, clamped to its start", () => {
  const short = { ...run.log, entries: run.log.entries.slice(0, 600) }; // ~8 s in
  const m = bestMoment(short);
  assert.ok(["close", "burst", "end"].includes(m.kind), m.kind);
  assert.equal(m.from, Math.max(0, m.to - CLIP_BEFORE - CLIP_AFTER));
  assert.ok(m.to <= clockOf(short) + 1e-9);
});

test("skipTo plays quietly to a clock time, then plays on to the same end", () => {
  const r = createReplayer(run.log);
  r.skipTo(30);
  assert.ok(r.clock >= 30 && r.clock < 30.1, String(r.clock));
  assert.equal(r.game.world.events.kills.length, 0, "events cleared while skipping");
  while (!r.done) { const out = r.advance(1); if (out?.action) r.act(); }
  assert.deepEqual(r.game.result, replayLog(run.log).result);
  assert.ok(Math.abs(r.clock - clockOf(run.log)) < 1e-6);
});

test("the clip frame: a title band, the fight cropped to cover the middle, a foot line", () => {
  const L = clipLayout();
  assert.deepEqual([L.band.h, L.foot.y, L.dst.y, L.dst.h], [BAND_H, CLIP_H - FOOT_H, BAND_H, CLIP_H - BAND_H - FOOT_H]);
  for (const [cw, ch] of [[750, 1624], [1920, 1080], [720, 720]]) {
    const s = L.src(cw, ch);
    assert.ok(s.sx >= -1e-9 && s.sy >= -1e-9 && s.sx + s.sw <= cw + 1e-9 && s.sy + s.sh <= ch + 1e-9, `inside a ${cw}x${ch} canvas`);
    assert.ok(Math.abs(s.sw / s.sh - L.dst.w / L.dst.h) < 1e-9, "no stretching");
    assert.ok(Math.abs(s.sx * 2 + s.sw - cw) < 1e-9 && Math.abs(s.sy * 2 + s.sh - ch) < 1e-9, "centred");
  }
  assert.equal(CLIP_W / CLIP_H, 9 / 16);
});

test("the clip's words: the dive, who, how far, and where to dive it", () => {
  const t = clipLines({ username: "Subject_6025" }, { cleared: false, tier: 3 }, 42, "example.test");
  assert.equal(t.top, "DAILY LAB · DIVE 042");
  assert.equal(t.name, "Subject_6025");
  assert.match(t.line, /^reached /);
  assert.match(t.foot, /example\.test$/);
  assert.ok(!/[\u{1F300}-\u{1FAFF}]/u.test(Object.values(t).join(" ")), "no emoji");
});
