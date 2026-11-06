import { SIM_VERSION } from "./sim-version.js";

// Daily board client (not a sim file; game.js must not import it). Talks to the Worker in server/src. Never throws: a network
// or parse failure resolves to null, and checkpoint/finish posts that could not be delivered wait in a queue kept in `store`.
//
// For the caller (Task 14): snapshot the run log's entry index and the checkpoint values in the same tick, and slice the chunk
// from that snapshot (base64 of encodeLog(...) for the entries since the previous seq, see toBase64). Seqs start at 0 and
// increase by 1. checkpoint(runId, { seq, tier, killed, timeAlive, clearTime, build }, chunk) and
// finish(runId, { seq, result }, chunk) both carry their seq in the second argument.
//
// Queue: every post is added to "dailylab:board-queue" and the queue is sent in (runId, seq) order, oldest first, before the new
// post goes out. A definitive answer (2xx, or 4xx other than 408/429, so a 409 closed/conflict too) removes the post; a network
// error, 5xx, 408 or 429 keeps it and stops the flush so later posts never overtake it.

const ACCOUNT_KEY = "dailylab:account";
const QUEUE_KEY = "dailylab:board-queue";

// Base64 of bytes without Buffer (browsers and Node); chunked so large logs do not overflow the call stack.
export function toBase64(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(s);
}

const hex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
const stays = (status) => status >= 500 || status === 408 || status === 429;

export function createBoardClient({ base, fetch, store }) {
  const load = (key) => { try { return JSON.parse(store.getItem(key)); } catch { return null; } };
  const save = (key, value) => { try { store.setItem(key, JSON.stringify(value)); } catch { /* memory copy below is enough */ } };

  let acct = load(ACCOUNT_KEY);
  let queue = Array.isArray(load(QUEUE_KEY)) ? load(QUEUE_KEY) : [];
  let busy = Promise.resolve();

  const bearer = () => (acct ? { authorization: `Bearer ${acct.id}.${acct.secret}` } : {});

  async function call(method, path, body, authed) {
    try {
      const res = await fetch(base + path, {
        method,
        headers: { ...(body ? { "content-type": "application/json" } : {}), ...(authed ? bearer() : {}) },
        body: body ? JSON.stringify(body) : undefined,
      });
      let data = null;
      try { data = await res.json(); } catch { /* an empty or odd body is still an answer */ }
      return { status: res.status, data };
    } catch {
      return null;
    }
  }

  const order = (a, b) => (a.runId < b.runId ? -1 : a.runId > b.runId ? 1 : a.seq - b.seq);

  // Serialised so two overlapping calls never send the same post twice or reorder it.
  function post(item) {
    const run = async () => {
      queue = queue.filter((q) => !(q.kind === item.kind && q.runId === item.runId && q.seq === item.seq));
      queue.push(item);
      queue.sort(order);
      save(QUEUE_KEY, queue);
      let mine = null;
      while (queue.length) {
        const q = queue[0];
        const r = await call("POST", `/runs/${encodeURIComponent(q.runId)}/${q.kind}`, q.body, true);
        if (!r || stays(r.status)) break;
        queue.shift();
        save(QUEUE_KEY, queue);
        if (q === item) mine = r.data ?? null;
      }
      return mine;
    };
    const p = busy.then(run, run);
    busy = p.catch(() => {});
    return p.catch(() => null);
  }

  return {
    account: () => (acct ? { id: acct.id, username: acct.username } : null),

    async claim(username) {
      const bytes = new Uint8Array(32);
      crypto.getRandomValues(bytes);
      const secret = hex(bytes);
      const r = await call("POST", "/accounts", { username, secret }, false);
      if (!r) return { error: "offline" };
      if (r.status === 201 && r.data?.id) {
        acct = { id: r.data.id, username: r.data.username, secret };
        save(ACCOUNT_KEY, acct);
        return { ok: true };
      }
      return { error: r.data?.error ?? "failed" };
    },

    async startRun() {
      if (!acct) return null;
      const r = await call("POST", "/runs/start", { simVersion: SIM_VERSION }, true);
      if (!r) return null;
      if (r.status === 201 && r.data?.runId) return { runId: r.data.runId, day: r.data.day };
      if (r.status === 409 && r.data?.practice) return { practice: true };
      if (r.status === 409 && r.data?.reload) return { reload: true };
      return null;
    },

    checkpoint(runId, cp, chunk) {
      if (!acct) return Promise.resolve(null);
      return post({ kind: "checkpoint", runId, seq: cp.seq, body: { ...cp, chunk } });
    },

    finish(runId, { seq, result }, chunk) {
      if (!acct) return Promise.resolve(null);
      return post({ kind: "finish", runId, seq, body: { seq, result, chunk } });
    },

    async rank(day, [tier, killed, tiebreak]) {
      const q = new URLSearchParams({ tier: String(tier), killed: String(killed), tiebreak: String(tiebreak) });
      const r = await call("GET", `/days/${encodeURIComponent(day)}/rank?${q}`, null, false);
      return r && r.status === 200 ? r.data : null;
    },

    async board(day, limit) {
      const r = await call("GET", `/days/${encodeURIComponent(day)}/board${limit ? `?limit=${limit}` : ""}`, null, false);
      return r && r.status === 200 ? r.data : null;
    },

    async search(q) {
      const r = await call("GET", `/players?q=${encodeURIComponent(q)}`, null, false);
      return r && r.status === 200 ? r.data : null;
    },
  };
}
