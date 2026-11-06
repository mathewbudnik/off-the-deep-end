#!/usr/bin/env node
// Promote main to live (.github/workflows/promote-live.yml). Pages serves the `live` branch and the Worker runs one SIM_VERSION, so a
// change to the sim may only go live at the ET rollover, when the board day (and the day's sim) turns over.
//   promoteDecision({ simOnMain, simOnLive, etHour }) -> "now" (same sim: fast-forward live at once) | "rollover" (sim changed and the
//     ET hour is 0-2, so a cron run GitHub delays still lands: tag, deploy the Worker, fast-forward live) | "wait" (sim changed: leave live alone until the rollover)
//   etHour(date) -> 0-23, the US Eastern hour.
//   node tools/promote.mjs [liveRef]   (liveRef defaults to origin/live) prints the decision; with GITHUB_OUTPUT set it also writes
//     decision=<...> and sim=<main's sim version> there. Main's sim is the working tree's; live's is computed in a temporary worktree.
import { execFileSync } from "node:child_process";
import { appendFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { BOARD_TZ } from "../src/clock.js";
import { computeSimVersion } from "./sim-version.mjs";

const ROLLOVER_LAST_HOUR = 2;

export function promoteDecision({ simOnMain, simOnLive, etHour }) {
  if (simOnMain === simOnLive) return "now";
  return etHour <= ROLLOVER_LAST_HOUR ? "rollover" : "wait";
}

const hourFmt = new Intl.DateTimeFormat("en-US", { timeZone: BOARD_TZ, hour: "numeric", hourCycle: "h23" });
export const etHour = (date) => Number(hourFmt.formatToParts(date).find((p) => p.type === "hour").value);

function simVersionAt(root, ref) {
  const dir = mkdtempSync(join(tmpdir(), "promote-"));
  const git = (...args) => execFileSync("git", ["-C", root, ...args], { stdio: ["ignore", "ignore", "inherit"] });
  try {
    git("worktree", "add", "--detach", dir, ref);
    return computeSimVersion(dir);
  } finally {
    try { git("worktree", "remove", "--force", dir); } catch { rmSync(dir, { recursive: true, force: true }); }
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = resolve(fileURLToPath(import.meta.url), "../..");
  const liveRef = process.argv[2] || "origin/live";
  const simOnMain = computeSimVersion(root), simOnLive = simVersionAt(root, liveRef);
  const decision = promoteDecision({ simOnMain, simOnLive, etHour: etHour(new Date()) });
  console.log(`main sim ${simOnMain}, live sim ${simOnLive}: ${decision}`);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `decision=${decision}\nsim=${simOnMain}\n`);
}
