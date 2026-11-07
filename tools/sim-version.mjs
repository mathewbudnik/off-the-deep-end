#!/usr/bin/env node
// The sim version: a short hash of every sim source (see sim-graph.mjs) plus the replay and rank code the verifier loads from a
// sim-<version> tag (src/runlog.js, src/rank.js), stamped into run logs by src/sim-version.js.
//   node tools/sim-version.mjs          prints the current version
//   node tools/sim-version.mjs --write  rewrites src/sim-version.js
//   node tools/sim-version.mjs --check  exits 1 if src/sim-version.js is stale (the promote workflow runs it)
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { simFiles } from "./sim-graph.mjs";
import { hash } from "../src/rng.js";

const SELF = "src/sim-version.js";
const REPLAY = ["src/rank.js", "src/runlog.js"];

// Every hashed file, sorted: the sim graph and REPLAY.
export const hashedFiles = (root) => [...new Set([...simFiles(root), ...REPLAY])].filter((f) => f !== SELF).sort();

export function computeSimVersion(root) {
  const base = resolve(root);
  const src = hashedFiles(base).map((f) => readFileSync(resolve(base, f), "utf8")).join("");
  // hash() is 32 bits; a second pass over the same sources (salted) fills the 12 hex characters.
  return (hash(src).toString(16).padStart(8, "0") + hash(src + "|").toString(16).padStart(8, "0")).slice(0, 12);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = resolve(fileURLToPath(import.meta.url), "../..");
  const version = computeSimVersion(root);
  if (process.argv.includes("--write")) writeFileSync(resolve(root, SELF), `export const SIM_VERSION = "${version}";\n`);
  console.log(version);
  if (process.argv.includes("--check")) {
    const stamped = readFileSync(resolve(root, SELF), "utf8").match(/"([^"]*)"/)?.[1];
    if (stamped !== version) {
      console.error(`::error::src/sim-version.js says ${stamped}, the sim is ${version}: run node tools/sim-version.mjs --write and commit it`);
      process.exitCode = 1;
    }
  }
}
