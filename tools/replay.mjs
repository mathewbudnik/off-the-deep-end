#!/usr/bin/env node
// node tools/replay.mjs <run log file> -> prints { result, hashes } as JSON (tools/replay-proof.html prints the same in a browser).
import { readFileSync } from "node:fs";
import { decodeLog, replayLog } from "../src/runlog.js";

const { result, hashes } = replayLog(decodeLog(new Uint8Array(readFileSync(process.argv[2]))));
console.log(JSON.stringify({ result, hashes }));
