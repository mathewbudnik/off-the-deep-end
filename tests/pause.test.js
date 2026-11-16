import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildModel, countLeft, createPause, pausable, pause, resume, RESUME_COUNT, tickPause } from "../src/pause.js";
import { createGame } from "../src/game.js";
import { createStorage } from "../src/storage.js";
import { recordGame, replayLog } from "../src/runlog.js";

test("only a running fight or endless can pause", () => {
  for (const s of ["fight", "endless"]) assert.equal(pausable(s), true, s);
  for (const s of ["briefing", "lab", "reel", "pick", "dying", "result", "finalChoice", "reward", "home", null]) assert.equal(pausable(s), false, String(s));
});

test("a paused fight takes no steps until the 3-2-1 has run out", () => {
  const p = createPause();
  assert.equal(tickPause(p, 10), true);
  pause(p);
  assert.equal(tickPause(p, 11), false);
  assert.equal(countLeft(p, 11), null, "no count before resume");
  resume(p, 20);
  assert.equal(countLeft(p, 20), 3);
  assert.equal(countLeft(p, 21.2), 2);
  assert.equal(countLeft(p, 22.5), 1);
  assert.equal(tickPause(p, 20 + RESUME_COUNT - 0.01), false);
  assert.equal(tickPause(p, 20 + RESUME_COUNT), true);
  assert.equal(p.paused, false);
  assert.equal(countLeft(p, 30), null);
});

test("pausing during the count stops it; resume without a count runs at once", () => {
  const p = createPause();
  pause(p); resume(p, 5);
  pause(p);
  assert.equal(p.resumeAt, null);
  assert.equal(tickPause(p, 100), false, "still paused long after the old count would have ended");
  resume(p, 100, { countdown: false });
  assert.equal(tickPause(p, 100), true);
});

test("a run paused mid-fight replays to the same result: the pause adds no step and no log entry", () => {
  const key = "2026-11-11";
  const play = (pauseAt) => {
    const game = createGame(key, createStorage(), { rngSeed: 7 });
    const rec = recordGame(game, { simVersion: "t", rngSeed: 7 });
    game.dive(); game.release(game.day.draft[0]);
    const p = createPause();
    let wall = 0;
    for (let i = 0; i < 600 && game.state === "fight"; wall += 1 / 60) {
      if (i === pauseAt && !p.paused) { pause(p); resume(p, wall + 2); } // two seconds on the sheet, then the count
      if (tickPause(p, wall)) { game.step(1 / 60, { mx: Math.sin(i / 30), my: Math.cos(i / 40), dash: i % 90 === 0 }); i++; }
    }
    return { log: rec.log(), runTime: game.world.runTime, t: game.world.t };
  };
  const a = play(-1), b = play(200);
  assert.deepEqual(b.log.entries, a.log.entries);
  assert.equal(b.runTime, a.runTime);
  assert.equal(replayLog(b.log).game.world.t, a.t);
});

test("buildModel lists the build in pick order with each item's rule at its level", () => {
  const rows = buildModel(new Map([["rage-juice", 2], ["beefcake-gland", 1]]));
  assert.deepEqual(rows.map((r) => [r.id, r.level, r.tier]), [["rage-juice", 2, "common"], ["beefcake-gland", 1, "common"]]);
  assert.equal(rows[0].name, "Rage Juice");
  assert.match(rows[0].line, /30%/, "level 2 Rage Juice reads its level-2 number");
  assert.deepEqual(buildModel(null), []);
  assert.deepEqual(buildModel(new Map([["no-such-item", 1]])), []);
});

test("main.js gates every frame on the pause and shows the button only in a fight", () => {
  const src = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
  assert.match(src, /const dt = pauseTick\(now\) \?[^\n]*: 0;\n[^\n]*watchTick\(dt\);\n\s*frame\(dt\);/, "the fight and a watched run both take the paused dt");
  assert.match(src, /visibilitychange[^\n]*openPause/);
  assert.match(src, /function openPause\(\) \{\n\s*if \(watch \|\| /, "a watched run (and the clip it records) never opens the fight's pause");
  assert.match(src, /syncPause\(\)/);
  assert.ok(!/forfeit/.test(src), "no new game action: the replay log is unchanged");
});
