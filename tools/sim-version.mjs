#!/usr/bin/env node
// The sim version: a short hash of every sim source (see sim-graph.mjs), stamped into run logs by src/sim-version.js.
//   node tools/sim-version.mjs          prints the current version
//   node tools/sim-version.mjs --write  rewrites src/sim-version.js
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { simFiles } from "./sim-graph.mjs";
import { hash } from "../src/rng.js";

const SELF = "src/sim-version.js";

export function computeSimVersion(root) {
  const base = resolve(root);
  const src = simFiles(base).filter((f) => f !== SELF).map((f) => readFileSync(resolve(base, f), "utf8")).join("");
  // hash() is 32 bits; a second pass over the same sources (salted) fills the 12 hex characters.
  return (hash(src).toString(16).padStart(8, "0") + hash(src + "|").toString(16).padStart(8, "0")).slice(0, 12);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = resolve(fileURLToPath(import.meta.url), "../..");
  const version = computeSimVersion(root);
  if (process.argv.includes("--write")) writeFileSync(resolve(root, SELF), `export const SIM_VERSION = "${version}";\n`);
  console.log(version);
}
