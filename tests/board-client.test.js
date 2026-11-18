import { test } from "node:test";
import assert from "node:assert/strict";
import { createBoardClient, toBase64 } from "../src/board.js";
import { SIM_VERSION } from "../src/sim-version.js";

const BASE = "https://board.test";
const memStore = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m };
};
const reply = (status, body) => ({ status, ok: status >= 200 && status < 300, json: async () => body });

// A fake fetch: `calls` records every request; `handler(url, init)` returns a reply, or throws to simulate an outage.
function fakeFetch(handler) {
  const calls = [];
  const f = async (url, init = {}) => {
    const call = { url: url.replace(BASE, ""), method: init.method ?? "GET", headers: init.headers ?? {}, body: init.body ? JSON.parse(init.body) : null };
    calls.push(call);
    return handler(call);
  };
  f.calls = calls;
  return f;
}
const cp = (seq) => ({ seq, tier: 2, killed: false, timeAlive: 30 + seq, clearTime: null, build: {} });

async function claimed(handler) {
  const fetch = fakeFetch((c) => (c.url === "/accounts" ? reply(201, { id: "acc1", username: "Mat" }) : handler(c)));
  const store = memStore();
  const client = createBoardClient({ base: BASE, fetch, store });
  assert.deepEqual(await client.claim("Mat"), { ok: true });
  fetch.calls.length = 0;
  return { fetch, store, client };
}

test("a guest's startRun returns null with no request sent", async () => {
  const fetch = fakeFetch(() => reply(500, {}));
  const client = createBoardClient({ base: BASE, fetch, store: memStore() });
  assert.equal(client.account(), null);
  assert.equal(await client.startRun(), null);
  assert.equal(fetch.calls.length, 0);
});

test("claim stores the secret and later calls send Bearer id.secret", async () => {
  const { fetch, store, client } = await claimed(() => reply(201, { runId: "r1", day: "2026-11-05" }));
  const saved = JSON.parse(store.getItem("dailylab:account"));
  assert.equal(saved.id, "acc1");
  assert.match(saved.secret, /^[0-9a-f]{64}$/);
  assert.deepEqual(client.account(), { id: "acc1", username: "Mat" });
  assert.deepEqual(await client.startRun("2026-11-05"), { runId: "r1", day: "2026-11-05" });
  assert.equal(fetch.calls[0].headers.authorization, `Bearer acc1.${saved.secret}`);
  assert.deepEqual(fetch.calls[0].body, { simVersion: SIM_VERSION, day: "2026-11-05" }, "the client's board day goes with the ticket ask");
});

test("claim sends the secret it keeps, and reports taken / invalid / offline", async () => {
  const fetch = fakeFetch(() => reply(409, { error: "taken" }));
  const store = memStore();
  const client = createBoardClient({ base: BASE, fetch, store });
  assert.deepEqual(await client.claim("Mat"), { error: "taken" });
  assert.match(fetch.calls[0].body.secret, /^[0-9a-f]{64}$/);
  assert.equal(client.account(), null);
  assert.equal(store.getItem("dailylab:account"), null);
  const down = createBoardClient({ base: BASE, fetch: async () => { throw new Error("offline"); }, store: memStore() });
  assert.deepEqual(await down.claim("Mat"), { error: "offline" });
});

test("startRun maps the practice and reload answers, and null when offline", async () => {
  let answer = reply(409, { practice: true });
  const { client } = await claimed(() => answer);
  assert.deepEqual(await client.startRun(), { practice: true });
  answer = reply(409, { reload: true });
  assert.deepEqual(await client.startRun(), { reload: true });
  answer = reply(503, { error: "unavailable" });
  assert.equal(await client.startRun(), null);
});

test("a checkpoint during an outage is queued and sent first, in seq order, once fetch recovers", async () => {
  let up = false;
  const { fetch, store, client } = await claimed(() => { if (!up) throw new Error("offline"); return reply(200, { ok: true }); });
  assert.equal(await client.checkpoint("r1", cp(0), "BB"), null);
  assert.equal(await client.checkpoint("r1", cp(1), "AA"), null);
  assert.equal(JSON.parse(store.getItem("dailylab:board-queue")).length, 2);
  up = true;
  fetch.calls.length = 0;
  assert.deepEqual(await client.checkpoint("r1", cp(2), "CC"), { ok: true });
  assert.deepEqual(fetch.calls.map((c) => c.body.seq), [0, 1, 2]);
  assert.equal(fetch.calls[0].url, "/runs/r1/checkpoint");
  assert.deepEqual(fetch.calls[0].body.chunk, "BB");
  assert.equal(JSON.parse(store.getItem("dailylab:board-queue")).length, 0);
});

test("the queue survives a reload", async () => {
  const store = memStore();
  const down = createBoardClient({ base: BASE, fetch: fakeFetch((c) => { if (c.url === "/accounts") return reply(201, { id: "a", username: "Mat" }); throw new Error("x"); }), store });
  await down.claim("Mat");
  await down.finish("r1", { seq: 3, result: { tierReached: 2 } }, "ZZ");
  const fetch = fakeFetch(() => reply(200, { status: "passed" }));
  const again = createBoardClient({ base: BASE, fetch, store });
  assert.deepEqual(again.account(), { id: "a", username: "Mat" });
  assert.deepEqual(await again.finish("r1", { seq: 4, result: {} }, "YY"), { status: "passed" });
  assert.deepEqual(fetch.calls.map((c) => [c.url, c.body.seq]), [["/runs/r1/finish", 3], ["/runs/r1/finish", 4]]);
});

test("queue order is enqueue order, not lexical runId; a stuck post blocks the later ones", async () => {
  let up = false;
  const { fetch, client } = await claimed(() => { if (!up) throw new Error("x"); return reply(200, { ok: true }); });
  await client.checkpoint("r2", cp(0), "a");
  await client.checkpoint("r1", cp(1), "b");
  await client.checkpoint("r1", cp(0), "c");
  up = true;
  fetch.calls.length = 0;
  await client.checkpoint("r2", cp(1), "d");
  assert.deepEqual(fetch.calls.map((c) => [c.url, c.body.seq]), [["/runs/r2/checkpoint", 0], ["/runs/r1/checkpoint", 1], ["/runs/r1/checkpoint", 0], ["/runs/r2/checkpoint", 1]]);
});

test("5xx, 408 and 429 stay queued; other answers (409 closed, 400) leave it", async () => {
  for (const [status, stays] of [[500, true], [503, true], [408, true], [429, true], [404, false], [409, false], [400, false], [401, false], [200, false]]) {
    const { store, client } = await claimed(() => reply(status, { error: "closed" }));
    await client.checkpoint("r1", cp(0), "a");
    assert.equal(JSON.parse(store.getItem("dailylab:board-queue")).length, stays ? 1 : 0, String(status));
  }
});

test("a queued post answered 409 closed is dropped and does not block the next", async () => {
  let n = 0;
  const { fetch, client } = await claimed(() => { n++; if (n === 1) throw new Error("x"); return n === 2 ? reply(409, { error: "closed" }) : reply(200, { ok: true }); });
  await client.checkpoint("r1", cp(0), "a");
  fetch.calls.length = 0;
  assert.deepEqual(await client.checkpoint("r1", cp(1), "b"), { ok: true });
  assert.deepEqual(fetch.calls.map((c) => c.body.seq), [0, 1]);
});

test("finish returns the verdict, including a retried one", async () => {
  const { fetch, client } = await claimed(() => reply(200, { status: "rejected", reason: "time" }));
  assert.deepEqual(await client.finish("r1", { seq: 2, result: { a: 1 } }, "QQ"), { status: "rejected", reason: "time" });
  assert.deepEqual(fetch.calls[0].body, { seq: 2, result: { a: 1 }, chunk: "QQ" });
});

test("rank sends the exact tiebreak double, and returns null when fetch rejects", async () => {
  const tb = 0.1 + 0.2;
  const { fetch, client } = await claimed(() => reply(200, { percentile: 10, position: 1, total: 10, top: null }));
  assert.equal((await client.rank("2026-11-05", [6, 1, -tb])).percentile, 10);
  const u = new URL(BASE + fetch.calls[0].url);
  assert.equal(u.pathname, "/days/2026-11-05/rank");
  assert.equal(Number(u.searchParams.get("tiebreak")), -tb);
  assert.equal(u.searchParams.get("tier"), "6");
  const down = createBoardClient({ base: BASE, fetch: async () => { throw new Error("x"); }, store: memStore() });
  assert.equal(await down.rank("2026-11-05", [1, 0, 5]), null);
});

test("board and search read, and return null on failure", async () => {
  const f = fakeFetch((c) => (c.url.startsWith("/players") ? reply(200, ["Mat"]) : reply(200, [{ username: "Mat" }])));
  const client = createBoardClient({ base: BASE, fetch: f, store: memStore() });
  assert.deepEqual(await client.board("2026-11-05", 10), [{ username: "Mat" }]);
  assert.equal(f.calls[0].url, "/days/2026-11-05/board?limit=10");
  assert.deepEqual(await client.search("ma t"), ["Mat"]);
  assert.equal(f.calls[1].url, "/players?q=ma%20t");
  await client.board("2026-11-05", 50, "chain");
  assert.equal(f.calls[2].url, "/days/2026-11-05/board?limit=50&by=chain", "a stat tab (S4)");
  await client.board("2026-11-05", 50, "score");
  assert.equal(f.calls[3].url, "/days/2026-11-05/board?limit=50", "score is the default: no by");
  const bad = createBoardClient({ base: BASE, fetch: async () => reply(500, {}), store: memStore() });
  assert.equal(await bad.board("d"), null);
  assert.equal(await bad.search("m"), null);
});

test("a throwing store never throws out of the client", async () => {
  const store = { getItem() { throw new Error("no"); }, setItem() { throw new Error("no"); }, removeItem() { throw new Error("no"); } };
  const fetch = fakeFetch((c) => (c.url === "/accounts" ? reply(201, { id: "a", username: "M" }) : reply(500, {})));
  const client = createBoardClient({ base: BASE, fetch, store });
  assert.deepEqual(await client.claim("M"), { ok: true });
  assert.equal(await client.checkpoint("r", cp(0), "x"), null);
});

test("toBase64 matches Buffer for bytes", () => {
  const bytes = Uint8Array.from({ length: 70000 }, (_, i) => (i * 31) & 255);
  assert.equal(toBase64(bytes), Buffer.from(bytes).toString("base64"));
});

test("finish resolves to the verdict or null; a verdict delivered later is kept for verdict(runId)", async () => {
  let up = false;
  const { client } = await claimed((c) => { if (!up) throw new Error("x"); return c.url.endsWith("/finish") ? reply(200, { status: "rejected", reason: "time" }) : reply(200, { ok: true }); });
  assert.equal(await client.finish("r1", { seq: 1, result: {} }, "a"), null);
  assert.equal(client.verdict("r1"), null);
  up = true;
  assert.deepEqual(await client.checkpoint("r2", cp(0), "b"), { ok: true });
  assert.deepEqual(client.verdict("r1"), { status: "rejected", reason: "time" });
});

test("finish answered with an error body resolves null and stores no verdict; verdicts keep the last 20", async () => {
  let body = { error: "closed" }, status = 409;
  const { store, client } = await claimed(() => reply(status, body));
  assert.equal(await client.finish("r0", { seq: 0, result: {} }, "a"), null);
  assert.equal(client.verdict("r0"), null);
  status = 200; body = { status: "passed", extra: 1 };
  for (let i = 0; i < 25; i++) assert.deepEqual(await client.finish("x" + i, { seq: 0, result: {} }, "a"), { status: "passed" });
  assert.equal(client.verdict("x0"), null);
  assert.deepEqual(client.verdict("x24"), { status: "passed" });
  assert.equal(Object.keys(JSON.parse(store.getItem("dailylab:board-verdicts"))).length, 20);
});

test("overlapping checkpoint calls during a slow fetch are sent once each, in order", async () => {
  const { fetch, client } = await claimed(() => new Promise((res) => setTimeout(() => res(reply(200, { ok: true })), 10)));
  const all = await Promise.all([client.checkpoint("r1", cp(0), "a"), client.checkpoint("r1", cp(1), "b"), client.checkpoint("r1", cp(2), "c")]);
  assert.deepEqual(all, [{ ok: true }, { ok: true }, { ok: true }]);
  assert.deepEqual(fetch.calls.map((c) => c.body.seq), [0, 1, 2]);
});

test("claim resolves failed when crypto throws; rank resolves null for a bad key", async () => {
  const client = createBoardClient({ base: BASE, fetch: fakeFetch(() => reply(200, {})), store: memStore() });
  const real = globalThis.crypto.getRandomValues;
  try {
    Object.defineProperty(globalThis.crypto, "getRandomValues", { value() { throw new Error("no"); }, configurable: true });
    assert.deepEqual(await client.claim("Mat"), { error: "failed" });
  } finally {
    Object.defineProperty(globalThis.crypto, "getRandomValues", { value: real, configurable: true });
  }
  assert.equal(await client.rank("d", null), null);
  assert.equal(await client.rank("d", undefined), null);
});

test("player(name, day) is one player's row for the day, or null when none or offline", async () => {
  const row = { position: 7, username: "Mat", tier: 6, killed: true, timeAlive: 300, clearTime: 250, build: {} };
  let status = 200;
  const fetch = fakeFetch((c) => (status === 200 ? reply(200, row) : status === 0 ? Promise.reject(new Error("off")) : reply(status, { error: "not_found" })));
  const client = createBoardClient({ base: BASE, fetch, store: memStore() });
  assert.deepEqual(await client.player("Mat", "2026-11-05"), row);
  assert.equal(fetch.calls[0].url, "/players/Mat/days/2026-11-05");
  status = 404;
  assert.equal(await client.player("Ghost", "2026-11-05"), null);
  status = 0;
  assert.equal(await client.player("Mat", "2026-11-05"), null);
});

test("me and wear: authed calls for the career; null without an account, offline or when the server refuses", async () => {
  const guest = createBoardClient({ base: BASE, fetch: fakeFetch(() => reply(200, {})), store: memStore() });
  assert.equal(await guest.me(), null);
  assert.equal(await guest.wear({ suit: "navy" }), null);
  const { client, fetch } = await claimed((c) => (c.url === "/me" ? reply(200, { clearance: 550, title: "LAB TECH" })
    : c.url === "/me/wear" && c.body.suit === "gold" ? reply(400, { error: "locked" }) : reply(200, { title: "LAB TECH", suit: c.body.suit })));
  assert.deepEqual(await client.me(), { clearance: 550, title: "LAB TECH" });
  assert.deepEqual(await client.wear({ suit: "hazard" }), { title: "LAB TECH", suit: "hazard" });
  assert.equal(await client.wear({ suit: "gold" }), null);
  const sent = fetch.calls.filter((c) => c.url.startsWith("/me"));
  assert.deepEqual(sent.map((c) => [c.method, c.url]), [["GET", "/me"], ["POST", "/me/wear"], ["POST", "/me/wear"]]);
  assert.ok(sent.every((c) => /^Bearer acc1\.[0-9a-f]{64}$/.test(c.headers.authorization)));
});

test("allTime and best read the all-time board and a player's best, or null", async () => {
  const row = { position: 2, username: "Mat", day: "2026-11-04", tier: 6, killed: true, timeAlive: 250, clearTime: 250 };
  let status = 200;
  const f = fakeFetch((c) => (status !== 200 ? reply(status, { error: "not_found" }) : c.url.startsWith("/players") ? reply(200, row) : reply(200, [row])));
  const client = createBoardClient({ base: BASE, fetch: f, store: memStore() });
  assert.deepEqual(await client.allTime(20), [row]);
  assert.equal(f.calls[0].url, "/board/all-time?limit=20");
  assert.deepEqual(await client.best("Mat"), row);
  assert.equal(f.calls[1].url, "/players/Mat/best");
  status = 404;
  assert.equal(await client.best("Ghost"), null);
  assert.equal(await client.allTime(), null);
});

// Viral loop V1: a guest is given a name (Subject_1234) and may rename it once.
test("a given name is marked, kept across a reload, and rename swaps it once", async () => {
  let renamed = 0;
  const fetch = fakeFetch((c) => (c.url === "/accounts" ? reply(201, { id: "g1", username: c.body.username })
    : c.url === "/me/name" ? (renamed++ ? reply(409, { error: "named" }) : reply(200, { username: c.body.username })) : reply(500, {})));
  const store = memStore();
  const client = createBoardClient({ base: BASE, fetch, store });
  assert.deepEqual(await client.claim("Subject_1234", { given: true }), { ok: true });
  assert.equal(fetch.calls[0].body.given, true);
  assert.deepEqual(client.account(), { id: "g1", username: "Subject_1234", given: true });
  assert.deepEqual(createBoardClient({ base: BASE, fetch, store }).account().given, true, "kept across a reload");
  assert.deepEqual(await client.rename("Diver_Ace"), { ok: true });
  assert.ok(fetch.calls.at(-1).headers.authorization.startsWith("Bearer g1."));
  assert.deepEqual(client.account(), { id: "g1", username: "Diver_Ace" }, "chosen now");
  assert.deepEqual(await client.rename("Again"), { error: "named" });
  assert.equal(createBoardClient({ base: BASE, fetch, store }).account().username, "Diver_Ace");
});

test("givenNames: Subject_<subject>, then two tailed names within the 16-character rule", async () => {
  const { givenNames } = await import("../src/ui/claim.js");
  let i = 0;
  const names = givenNames("0427", () => (i++ % 31) / 31);
  assert.equal(names[0], "Subject_0427");
  for (const n of names) assert.match(n, /^[A-Za-z0-9_]{3,16}$/);
  assert.notEqual(names[1], names[2]);
});

// Viral loop V5: friend labs. Each call says what happened and never throws; a guest sends nothing.
test("labs: make, join, leave, list and a lab's board; errors by name; a guest sends nothing", async () => {
  const guest = fakeFetch(() => reply(200, {}));
  const g = createBoardClient({ base: BASE, fetch: guest, store: memStore() });
  assert.deepEqual(await g.makeLab(), { error: "failed" });
  assert.deepEqual(await g.joinLab("ABCDEF"), { error: "failed" });
  assert.deepEqual(await g.myLabs(), []);
  assert.equal(await g.leaveLab("ABCDEF"), false);
  assert.equal(guest.calls.length, 0);
  const lab = { code: "K7QX2M", owner: "Mat", members: 1 };
  const { client, fetch } = await claimed((c) => {
    if (c.url === "/labs") return reply(201, lab);
    if (c.url === "/labs/K7QX2M/join") return reply(200, { ...lab, members: 2 });
    if (c.url === "/labs/FULLLL/join") return reply(409, { error: "full" });
    if (c.url === "/labs/NOPE22/join") return reply(404, { error: "not_found" });
    if (c.url === "/labs/K7QX2M/leave") return reply(200, { ok: true });
    if (c.url === "/me/labs") return reply(200, [lab]);
    if (c.url === "/labs/K7QX2M/days/2026-11-15/board") return reply(200, { ...lab, rows: [], waiting: ["Mat"] });
    if (c.url === "/labs/GONE22/days/2026-11-15/board") return reply(404, { error: "not_found" });
    throw new Error("offline");
  });
  assert.deepEqual(await client.makeLab(), { lab });
  assert.equal(fetch.calls[0].method, "POST");
  assert.match(fetch.calls[0].headers.authorization, /^Bearer acc1\./);
  assert.deepEqual(await client.joinLab("K7QX2M"), { lab: { ...lab, members: 2 } });
  assert.deepEqual(await client.joinLab("FULLLL"), { error: "full" });
  assert.deepEqual(await client.joinLab("NOPE22"), { error: "not_found" });
  assert.deepEqual(await client.joinLab("DOWN22"), { error: "offline" });
  assert.equal(await client.leaveLab("K7QX2M"), true);
  assert.deepEqual(await client.myLabs(), [lab]);
  assert.deepEqual((await client.labBoard("K7QX2M", "2026-11-15")).waiting, ["Mat"]);
  assert.deepEqual(await client.labBoard("GONE22", "2026-11-15"), { gone: true });
  assert.equal(await client.labBoard("DOWN22", "2026-11-15"), null);
});
