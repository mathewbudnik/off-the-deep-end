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

// The release clock (server/src/cron.js; launch plan L2): GitHub's own cron never fired, so the Worker dispatches the workflows.
test("the release clock: wrangler.toml's crons are exactly cron.js's DISPATCH keys", async () => {
  const { readFileSync } = await import("node:fs");
  const { DISPATCH } = await import("../server/src/cron.js");
  const crons = JSON.parse(readFileSync("server/wrangler.toml", "utf8").match(/\ncrons = (\[.*\])\n/)[1]);
  assert.deepEqual([...crons].sort(), Object.keys(DISPATCH).sort());
  for (const jobs of Object.values(DISPATCH)) for (const { workflow } of jobs) assert.ok(readFileSync(`.github/workflows/${workflow}`, "utf8").includes("workflow_dispatch"), workflow);
});

test("the release clock: two promote dispatches a night land inside the ET rollover window, in EST and in EDT", async () => {
  const { DISPATCH } = await import("../server/src/cron.js");
  const [cron] = Object.entries(DISPATCH).find(([, jobs]) => jobs.some((j) => j.workflow === "promote-live.yml"));
  const [min, hours] = cron.split(" "), [h0, h1] = hours.split("-").map(Number);
  for (const day of ["2026-11-23", "2026-07-01"]) { // EST, EDT
    const inWindow = Array.from({ length: h1 - h0 + 1 }, (_, k) => new Date(`${day}T${String(h0 + k).padStart(2, "0")}:${min.padStart(2, "0")}:00Z`))
      .filter((d) => promoteDecision({ simOnMain: "b", simOnLive: "a", etHour: etHour(d) }) === "rollover");
    assert.ok(inWindow.length >= 2, `${day}: ${inWindow.length} dispatches in the window`);
  }
});

test("the release clock: dispatch posts each workflow on main with its inputs, and does nothing without a token", async () => {
  const { DISPATCH, dispatch } = await import("../server/src/cron.js");
  const calls = [];
  const fetchFn = async (url, init) => { calls.push({ url, init }); return { status: 204 }; };
  const cron = Object.keys(DISPATCH).find((c) => DISPATCH[c][0].workflow === "promote-live.yml");
  assert.deepEqual(await dispatch(cron, { GITHUB_TOKEN: "t", GITHUB_REPO: "o/r" }, fetchFn), [{ workflow: "promote-live.yml", status: 204 }]);
  assert.equal(calls[0].url, "https://api.github.com/repos/o/r/actions/workflows/promote-live.yml/dispatches");
  assert.deepEqual(JSON.parse(calls[0].init.body), { ref: "main", inputs: { rollover: "true" } });
  assert.equal(calls[0].init.headers.Authorization, "Bearer t");
  assert.deepEqual(await dispatch(cron, {}, fetchFn), [{ workflow: "promote-live.yml", status: "no-token" }]);
  assert.equal(calls.length, 1);
});

test("a rollover dispatch may promote like the schedule; the watch and the verifier open issues", async () => {
  const { readFileSync } = await import("node:fs");
  const promote = readFileSync(".github/workflows/promote-live.yml", "utf8");
  assert.match(promote, /rollover:[\s\S]*?type: boolean/);
  assert.match(promote, /- name: Promote the new sim at the ET rollover\n\s+if: \(github\.event_name == 'schedule' \|\| inputs\.rollover\) && steps\.decide\.outputs\.decision == 'rollover'/);
  const watch = readFileSync(".github/workflows/rollover-watch.yml", "utf8"), verify = readFileSync(".github/workflows/verify-board.yml", "utf8");
  assert.match(watch, /if: steps\.decide\.outputs\.decision == 'wait'[\s\S]*gh issue create/);
  assert.match(verify, /if: failure\(\)[\s\S]*gh issue create/);
});
