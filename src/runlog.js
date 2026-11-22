// Run log: every call the client made on a game, so a server can replay the run to the same result (the leaderboard's anti-cheat).
//   recordGame(game, { simVersion, rngSeed? }) -> { log(): RunLog }   wraps the game's methods in place; each call is logged before it runs,
//     a no-op in the current state included. Pass the same rngSeed the game was created with (the harness does; the live game has none).
//     A step's dt is rounded to the nearest 1/4096 s (carrying the remainder into the next step, so world time keeps to wall time) and mx, my
//     to the nearest 1/64 (exact in float64, -0 kept), and the rounded values are
//     what the real step gets, so the live sim and a replay see the same inputs and the log stays small.
//   RunLog = { v: 1, key, simVersion, firstMeet, rngSeed?, entries }   Entry = ["s", dt, mx, my, dash] | ["s", dt, null] (a dying step) | ["a", method, arg]
//   replayLog(log, { untilEntry? }) -> { game, result, hashes }   plays entries [0, untilEntry) on a fresh in-memory storage (never the
//     player's attempt); hashes = one stateHash per floor change (the release onto floor 1 is the first).
//   stateHash(world) -> hex hash of player x/y/hp, enemy id/x/y/hp, t and kills.
//   encodeLog(log) -> Uint8Array, decodeLog(bytes) -> RunLog   JSON; a run of steps with the same tail (mx, my, dash, or the dying null)
//     becomes ["S", [dt...], ...tail]. Numbers keep their exact float64 (JSON's shortest form round-trips; -0 is written "-0").
//     A non-finite dt, mx or my throws a RangeError (JSON would write null). Compression is left to the transport.
import { createGame } from "./game.js";
import { createStorage } from "./storage.js";
import { hash } from "./rng.js";

const DT_STEP = 4096, STICK_STEP = 64;
const snap = (v, n) => Math.round(v * n) / n;
const ACTIONS = ["dive", "release", "takePick", "reroll", "takeReel", "takeDoor", "patch", "chooseEndless", "takeReward"];

export function recordGame(game, { simVersion, rngSeed } = {}) {
  const log = { v: 1, key: game.key, simVersion, firstMeet: game.day.firstMeet, entries: [] };
  if (rngSeed != null) log.rngSeed = rngSeed;
  for (const m of ACTIONS) {
    const call = game[m];
    game[m] = (arg) => { log.entries.push(["a", m, arg ?? null]); return call(arg); };
  }
  const step = game.step;
  let carry = 0; // true dt total minus quantized total: rounding dt + carry keeps the sum within 1/8192 s of the real one
  game.step = (dt, input) => {
    const q = snap(dt + carry, DT_STEP);
    carry += dt - q;
    if (!input) { log.entries.push(["s", q, null]); return step(q, null); }
    const mx = snap(input.mx, STICK_STEP), my = snap(input.my, STICK_STEP), dash = !!input.dash;
    log.entries.push(["s", q, mx, my, dash]);
    return step(q, { mx, my, dash });
  };
  return { log: () => log };
}

export function replayLog(log, { untilEntry = log.entries.length } = {}) {
  const game = createGame(log.key, createStorage(), { rngSeed: log.rngSeed, firstMeet: log.firstMeet });
  const hashes = [];
  let tier = null;
  for (const e of log.entries.slice(0, untilEntry)) {
    if (e[0] === "s") game.step(e[1], e[2] === null ? null : { mx: e[2], my: e[3], dash: e[4] });
    else if (ACTIONS.includes(e[1])) game[e[1]](e[2]);
    else throw new Error("unknown log entry " + JSON.stringify(e));
    if (game.world && game.world.tier !== tier) { tier = game.world.tier; hashes.push(stateHash(game.world)); }
  }
  return { game, result: game.result, hashes };
}

export function stateHash(world) {
  const p = world.player;
  const parts = [p.x, p.y, p.hp, world.t, world.kills];
  for (const e of world.enemies) parts.push(e.id, e.x, e.y, e.hp);
  return hash(parts.join(",")).toString(16).padStart(8, "0");
}

const sameTail = (a, b) => a[0] === "s" && b[0] === "s" && a.length === b.length && a.every((v, i) => i < 2 || Object.is(v, b[i]));

export function encodeLog(log) {
  for (const e of log.entries) if (e[0] === "s" && !e.slice(1, 4).every((v) => v === null || Number.isFinite(v))) throw new RangeError("non-finite number in log entry " + JSON.stringify(e));
  const out = [];
  for (let i = 0; i < log.entries.length;) {
    const e = log.entries[i];
    let j = i + 1;
    while (j < log.entries.length && sameTail(e, log.entries[j])) j++;
    out.push(j - i > 1 ? ["S", log.entries.slice(i, j).map((s) => s[1]), ...e.slice(2)] : e);
    i = j;
  }
  const text = JSON.stringify({ ...log, entries: out }, (k, v) => (Object.is(v, -0) ? "-0" : v));
  return new TextEncoder().encode(text);
}

export function decodeLog(bytes) {
  const log = JSON.parse(new TextDecoder().decode(bytes), (k, v) => (v === "-0" ? -0 : v));
  log.entries = log.entries.flatMap((e) => (e[0] === "S" ? e[1].map((dt) => ["s", dt, ...e.slice(2)]) : [e]));
  return log;
}
