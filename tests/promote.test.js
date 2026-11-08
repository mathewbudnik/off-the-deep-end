import { test } from "node:test";
import assert from "node:assert/strict";
import { etHour, promoteDecision } from "../tools/promote.mjs";

test("promoteDecision: an unchanged sim goes live now", () => {
  assert.equal(promoteDecision({ simOnMain: "aaa", simOnLive: "aaa", etHour: 14 }), "now");
});

test("promoteDecision: a changed sim waits outside the rollover hour", () => {
  assert.equal(promoteDecision({ simOnMain: "bbb", simOnLive: "aaa", etHour: 14 }), "wait");
});

test("promoteDecision: a changed sim promotes at ET hour 0", () => {
  assert.equal(promoteDecision({ simOnMain: "bbb", simOnLive: "aaa", etHour: 0 }), "rollover");
});

test("promoteDecision: the rollover window is ET hours 0-2 (a late cron still promotes), and closes at 3", () => {
  assert.equal(promoteDecision({ simOnMain: "bbb", simOnLive: "aaa", etHour: 2 }), "rollover");
  assert.equal(promoteDecision({ simOnMain: "bbb", simOnLive: "aaa", etHour: 3 }), "wait");
});

test("etHour reads the US Eastern hour, 0 at midnight in both EST and EDT", () => {
  assert.equal(etHour(new Date("2026-11-06T05:30:00Z")), 0); // EST, UTC-5
  assert.equal(etHour(new Date("2026-07-01T04:10:00Z")), 0); // EDT, UTC-4
  assert.equal(etHour(new Date("2026-11-06T19:00:00Z")), 14);
});

test("the workflows wait for BOARD_LIVE, and promote runs the tests and checks the sim stamp before deciding", async () => {
  const { readFileSync } = await import("node:fs");
  const promote = readFileSync(".github/workflows/promote-live.yml", "utf8"), verify = readFileSync(".github/workflows/verify-board.yml", "utf8");
  for (const yml of [promote, verify]) assert.match(yml, /\n {4}if: vars\.BOARD_LIVE == 'true'\n/);
  const at = (s) => promote.indexOf(s);
  assert.ok(at("run: node --test") > 0 && at("run: node --test") < at("id: decide"), "tests before the decision");
  assert.match(promote.slice(at("id: decide")), /^[\s\S]*?node tools\/sim-version\.mjs --check\n/);
  assert.match(promote, /worker_only:[\s\S]*type: boolean/);
});

test("sim-version --check exits 1 on a stale stamp and 0 on a fresh one", async () => {
  const { cpSync, mkdtempSync, realpathSync, rmSync, writeFileSync } = await import("node:fs");
  const { execFileSync } = await import("node:child_process");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "simcheck-"))); // the CLI compares argv[1] with its real path
  try {
    for (const d of ["src", "tools"]) cpSync(d, join(dir, d), { recursive: true });
    const check = () => { try { execFileSync(process.execPath, [join(dir, "tools/sim-version.mjs"), "--check"], { stdio: "pipe" }); return 0; } catch (e) { return e.status; } };
    assert.equal(check(), 0);
    writeFileSync(join(dir, "src/sim-version.js"), 'export const SIM_VERSION = "000000000000";\n');
    assert.equal(check(), 1);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
