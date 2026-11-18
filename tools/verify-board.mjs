#!/usr/bin/env node
// Nightly board verifier: node tools/verify-board.mjs [day]   (day defaults to the ET day before today; env BOARD_URL, ADMIN_TOKEN).
// Closes the day, fetches its top 50 runs and replays each with the sim it was played on (the git tag sim-<version>, checked out as a
// worktree), then posts a verdict per run. A rejected run leaves the top and lets a lower one in, so it loops: fetch the top 50, replay
// the runs it has not judged yet (skipping those already verified or in review), refetch, until a pass judges nothing new (at most
// MAX_PASSES). Run by .github/workflows/verify-board.yml.
//   verifyDay(day, { api, checkoutSim }) -> { verified, mismatched, skipped, passes }   (counts over all passes, each run once)
//     api = { close(day), top(day, n), verdict(runId, verdict, detail) }; top rows carry chunks as [{ seq, data: base64 }] in seq order.
//     checkoutSim(version) -> a root holding that sim's src/runlog.js, src/rank.js. A version whose checkout fails is logged once and its
//     runs are skipped (no verdict posted; counted in skipped), and the CLI then exits non-zero.
// Match rules: the chunk seqs must run 0, 1, 2, ... ("chunk gap" otherwise); their entries concatenate under the first chunk's header,
// whose key must be the day and simVersion the run's. A finished run matches when rankOfResult(the replayed result) equals the stored
// (tier, killed, tiebreak); an abandoned run (no finish) when rankOf of the replayed world (tier, killed = a clearTime is set, runTime,
// clearTime) equals the stored rank and its runTime the stored time alive. Floats match within 1e-9. Anything else, a chunk that does not
// decode or a replay that throws included, is a mismatch with a short detail.
// The score (score design S3): a run with a stored score must replay to it exactly: the finished result's score.total, or
// breakdown(world).total for an abandoned run. A sim from before the score (no src/score.js) or a run stored without one skips the check.
// The stat tabs' kills and best chain (S4) are checked the same way where they are stored: stats.kills / world.kills, score.bestChain.
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const TOP = 50, EPS = 1e-9, MAX_PASSES = 10;
const close = (a, b) => typeof a === "number" && typeof b === "number" && Math.abs(a - b) <= EPS;

async function simModules(root) {
  const load = (f) => import(pathToFileURL(resolve(root, "src", f)).href);
  const [runlog, rank, score] = await Promise.all([load("runlog.js"), load("rank.js"), load("score.js").catch(() => null)]);
  return { decodeLog: runlog.decodeLog, replayLog: runlog.replayLog, rankOf: rank.rankOf, rankOfResult: rank.rankOfResult, breakdown: score?.breakdown ?? null };
}

// null when the run's log replays to its stored rank, else a short reason.
function mismatch(day, run, sim) {
  if (!run.chunks || run.chunks.length === 0) return "no chunks";
  if (!run.chunks.every((c, i) => c && c.seq === i)) return "chunk gap";
  let logs;
  try { logs = run.chunks.map((c) => sim.decodeLog(Uint8Array.from(atob(c.data), (ch) => ch.charCodeAt(0)))); } catch { return "chunk does not decode"; }
  const log = { ...logs[0], entries: logs.flatMap((l) => l.entries) };
  if (log.key !== day) return `log key ${log.key} != ${day}`;
  if (log.simVersion !== run.simVersion) return `log simVersion ${log.simVersion} != ${run.simVersion}`;
  let out;
  try { out = sim.replayLog(log); } catch (e) { return `replay threw: ${String(e && e.message).slice(0, 80)}`; }
  const want = [run.tier, run.killed, run.tiebreak];
  const checkScore = Number.isInteger(run.score) && !!sim.breakdown;
  const off = (name, want, got) => (Number.isInteger(want) && got !== want ? `${name} ${got} != ${want}` : null);
  const scoreOff = (got) => (checkScore && got !== run.score ? `score ${got} != ${run.score}` : null);
  const statsOff = (kills, chain) => off("kills", run.kills, kills) ?? (sim.breakdown ? off("chain", run.bestChain, chain) : null);
  const sameRank = (got) => got[0] === want[0] && got[1] === want[1] && close(got[2], want[2]);
  if (run.finished) {
    if (!out.result) return "replay did not finish";
    const got = sim.rankOfResult(out.result);
    if (!sameRank(got)) return `rank ${got.join(",")} != ${want.join(",")}`;
    return scoreOff(out.result.score?.total ?? null) ?? statsOff(out.result.stats?.kills, out.result.score?.bestChain);
  }
  const w = out.game.world;
  if (!w) return "replay never released";
  const got = sim.rankOf({ tier: w.tier, killed: w.clearTime != null, timeAlive: w.runTime, clearTime: w.clearTime });
  if (!sameRank(got)) return `rank ${got.join(",")} != ${want.join(",")}`;
  if (!close(w.runTime, run.timeAlive)) return `time ${w.runTime} != ${run.timeAlive}`;
  return (checkScore ? scoreOff(sim.breakdown(w).total) : null) ?? statsOff(w.kills, w.score?.bestChain);
}

export async function verifyDay(day, { api, checkoutSim }) {
  await api.close(day);
  const sims = new Map(), judged = new Set(), skippedIds = new Set();  // sims: version -> modules, or null when its checkout failed
  const simFor = async (version) => {
    if (!sims.has(version)) {
      try { sims.set(version, await simModules(await checkoutSim(version))); } catch (e) {
        console.error(`verify-board: no sim for version ${version} (${String(e && e.message).slice(0, 120)}); skipping its runs`);
        sims.set(version, null);
      }
    }
    return sims.get(version);
  };
  let verified = 0, mismatched = 0, passes = 0;
  while (passes < MAX_PASSES) {
    passes++;
    let fresh = 0;
    for (const run of await api.top(day, TOP)) {
      if (judged.has(run.runId) || skippedIds.has(run.runId) || run.status === "verified" || run.status === "review") continue;
      const sim = await simFor(run.simVersion);
      if (!sim) { skippedIds.add(run.runId); continue; }
      const detail = mismatch(day, run, sim);
      await api.verdict(run.runId, detail ? "mismatch" : "verified", detail ?? "");
      judged.add(run.runId);
      fresh++;
      if (detail) mismatched++; else verified++;
    }
    if (!fresh) break;
  }
  return { verified, mismatched, skipped: skippedIds.size, passes };
}

// The fetch-backed api against BOARD_URL with ADMIN_TOKEN.
function boardApi(base, token) {
  const call = async (method, path, body) => {
    const r = await fetch(new URL(path, base), {
      method, body: body === undefined ? undefined : JSON.stringify(body),
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    });
    if (!r.ok) throw new Error(`${method} ${path}: ${r.status}`);
    return r.json();
  };
  return {
    close: (day) => call("POST", `/admin/days/${day}/close`, {}),
    top: (day, n) => call("GET", `/admin/days/${day}/top?n=${n}`),
    verdict: (runId, verdict, detail) => call("POST", `/admin/runs/${encodeURIComponent(runId)}/verdict`, { verdict, detail }),
  };
}

// The ET calendar day before the one containing `now`.
async function previousDay(now) {
  const { boardDayKey } = await import("../src/clock.js");
  const [y, m, d] = boardDayKey(now).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const { BOARD_URL, ADMIN_TOKEN } = process.env;
  if (!BOARD_URL || !ADMIN_TOKEN) { console.error("BOARD_URL and ADMIN_TOKEN must be set"); process.exit(2); }
  const day = process.argv[2] || await previousDay(new Date());
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) { console.error(`bad day ${day}`); process.exit(2); }
  const trees = new Map();
  const checkoutSim = (version) => {
    if (!/^[A-Za-z0-9._-]+$/.test(version)) throw new Error(`bad sim version ${version}`);
    if (!trees.has(version)) {
      const dir = mkdtempSync(join(tmpdir(), `sim-${version}-`));
      execFileSync("git", ["worktree", "add", "--detach", dir, `sim-${version}`], { stdio: "inherit" });
      trees.set(version, dir);
    }
    return trees.get(version);
  };
  try {
    const { verified, mismatched, skipped, passes } = await verifyDay(day, { api: boardApi(BOARD_URL, ADMIN_TOKEN), checkoutSim });
    console.log(`verify-board ${day}: ${verified} verified, ${mismatched} mismatched, ${skipped} skipped (${passes} pass${passes === 1 ? "" : "es"})`);
    if (skipped) process.exitCode = 1;
  } finally {
    for (const dir of trees.values()) {
      try { execFileSync("git", ["worktree", "remove", "--force", dir]); } catch { rmSync(dir, { recursive: true, force: true }); }
    }
    if (trees.size) execFileSync("git", ["worktree", "prune"]);
  }
}
