// tools/verify_build.mjs
// Automated verification gate for autonomous sub-agent iterations.
// 1. Runs the Node test suite (all unit tests must pass), including tests/draw-smoke.test.js, which draws real frames as enemies reach the diver.
// 2. Runs headless autopilot simulations across 10 benchmark seeds to verify game stability and kill tempo.

import { simulateRun } from "../src/harness.js";
import { execSync } from "node:child_process";

console.log("==========================================");
console.log("  SUB-AGENT VERIFICATION HARNESS GATE     ");
console.log("==========================================\n");

console.log("Step 1: Running Unit Test Suite...");
try {
  execSync(`"${process.execPath}" --test`, { stdio: "inherit" });
  console.log("-> Unit tests PASSED.\n");
} catch (err) {
  console.error("FAIL: Unit test suite failed!");
  process.exit(1);
}

console.log("Step 2: Running 10-Seed Simulation Benchmark...");
const SEEDS = [1, 2, 3, 5, 7, 11, 13, 17, 19, 23];
let tier3Plus = 0;
let totalKills = 0;

for (const s of SEEDS) {
  try {
    const r = simulateRun("2026-10-27", "synergy", s);
    if (r.tierReached >= 3) tier3Plus++;
    totalKills += r.kills;
  } catch (err) {
    console.error(`FAIL: Simulation crashed on seed ${s}:`, err);
    process.exit(1);
  }
}

console.log(`-> Benchmark complete: ${tier3Plus}/10 runs reached Tier 3+, Total Kills: ${totalKills}`);

if (tier3Plus < 10) {
  console.error("FAIL: Build severely underperformed benchmark survival threshold (<10/10 reached tier 3).");
  process.exit(1);
}

console.log("\n==========================================");
console.log("  ALL GATES PASSED! SAFE TO COMMIT.       ");
console.log("==========================================");
