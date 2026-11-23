// Name recovery (launch plan L6): the recovery code from one phone restores the same account on another, checked against the real
// Worker routes (server/src) through an in-memory D1.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createBoardClient } from "../src/board.js";
import { handle } from "../server/src/index.js";
import { d1 } from "./server/d1-shim.js";

const memStore = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
const worker = () => { const env = { DB: d1(), ORIGIN: "https://x.test", SIM_VERSION: "abc123def456" }; return (url, init) => handle(new Request(url, init), env); };
const client = (fetch) => createBoardClient({ base: "https://w.test", fetch, store: memStore() });

test("a phone's recovery code restores its name on a new phone; spaces and line breaks in a pasted code are ignored", async () => {
  const fetch = worker();
  const old = client(fetch);
  assert.equal(old.recoveryCode(), null);
  assert.deepEqual(await old.claim("Mathew"), { ok: true });
  const code = old.recoveryCode();
  const fresh = client(fetch);
  assert.deepEqual(await fresh.restore(` ${code.slice(0, 40)}\n${code.slice(40)} `), { ok: true, username: "Mathew" });
  assert.deepEqual(fresh.account(), old.account());
  assert.equal(fresh.recoveryCode(), code);
});

test("a wrong or malformed code changes nothing; an outage says offline", async () => {
  const fetch = worker();
  const a = client(fetch);
  await a.claim("Mathew");
  const [id] = a.recoveryCode().split(".");
  const b = client(fetch);
  assert.deepEqual(await b.restore(`${id}.${"0".repeat(64)}`), { error: "wrong" });
  assert.deepEqual(await b.restore("hello"), { error: "invalid" });
  assert.equal(b.account(), null);
  assert.deepEqual(await client(async () => { throw new Error("down"); }).restore(a.recoveryCode()), { error: "offline" });
});
