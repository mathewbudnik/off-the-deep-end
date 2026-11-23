import { SIM_VERSION } from "./sim-version.js";

// Daily board client (not a sim file; game.js must not import it). Talks to the Worker in server/src. Never throws: a network
// or parse failure resolves to null, and checkpoint/finish posts that could not be delivered wait in a queue kept in `store`.
//
// For the caller (Task 14): snapshot the run log's entry index and the checkpoint values in the same tick, and slice the chunk
// from that snapshot (base64 of encodeLog(...) for the entries since the previous seq, see toBase64). Seqs start at 0 and
// increase by 1. checkpoint(runId, { seq, tier, killed, timeAlive, clearTime, build }, chunk) and
// finish(runId, { seq, result }, chunk) both carry their seq in the second argument.
//
// Queue: every post is added to "dailylab:board-queue" and the queue is sent in enqueue order (a counter stored with each entry;
// the caller's seqs already increase within a run), oldest first, before the new post goes out. Re-posting the same
// (kind, runId, seq) replaces the entry and keeps its place. A definitive answer (2xx, or 4xx other than 408/429, so a 409 closed/conflict too) removes the post; a network
// error, 5xx, 408 or 429 keeps it and stops the flush so later posts never overtake it.
// finish resolves to { status: "passed" } | { status: "rejected", reason } | null. Every verdict that arrives, now or in a later
// flush, is kept under "dailylab:board-verdicts" (last 20 runs); read it with verdict(runId).

const ACCOUNT_KEY = "dailylab:account";
const QUEUE_KEY = "dailylab:board-queue";
const VERDICT_KEY = "dailylab:board-verdicts";
const VERDICTS_KEPT = 20;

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
  let verdicts = load(VERDICT_KEY);
  if (!verdicts || typeof verdicts !== "object" || Array.isArray(verdicts)) verdicts = {};
  let counter = queue.reduce((m, q) => Math.max(m, Number.isFinite(q?.n) ? q.n : 0), 0);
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

  const verdictOf = (d) => (d && d.status === "passed" ? { status: "passed" } : d && d.status === "rejected" ? { status: "rejected", reason: d.reason } : null);
  function keep(runId, v) {
    delete verdicts[runId];
    verdicts[runId] = v;
    const ids = Object.keys(verdicts);
    for (const id of ids.slice(0, Math.max(0, ids.length - VERDICTS_KEPT))) delete verdicts[id];
    save(VERDICT_KEY, verdicts);
  }

  // Serialised so two overlapping calls never send the same post twice or reorder it.
  function post(item) {
    const run = async () => {
      const at = queue.findIndex((q) => q.kind === item.kind && q.runId === item.runId && q.seq === item.seq);
      if (at >= 0) queue[at] = { ...item, n: queue[at].n };
      else queue.push({ ...item, n: ++counter });
      item = queue.find((q) => q.kind === item.kind && q.runId === item.runId && q.seq === item.seq);
      save(QUEUE_KEY, queue);
      let mine = null;
      while (queue.length) {
        const q = queue[0];
        const r = await call("POST", `/runs/${encodeURIComponent(q.runId)}/${q.kind}`, q.body, true);
        if (!r || stays(r.status)) break;
        queue.shift();
        save(QUEUE_KEY, queue);
        if (q.kind === "finish") {
          const v = r.status >= 200 && r.status < 300 ? verdictOf(r.data) : null;
          if (v) keep(q.runId, v);
          if (q === item) mine = v;
        } else if (q === item) mine = r.data ?? null;
      }
      return mine;
    };
    const p = busy.then(run, run);
    busy = p.catch(() => {});
    return p.catch(() => null);
  }

  return {
    account: () => (acct ? { id: acct.id, username: acct.username, ...(acct.given ? { given: true } : {}) } : null),

    // given: a name the game picked for a guest (Subject_1234, viral loop V1), which rename() may change once.
    async claim(username, { given = false } = {}) {
      let secret;
      try {
        const bytes = new Uint8Array(32);
        crypto.getRandomValues(bytes);
        secret = hex(bytes);
      } catch { return { error: "failed" }; }
      const r = await call("POST", "/accounts", given ? { username, secret, given: true } : { username, secret }, false);
      if (!r) return { error: "offline" };
      if (r.status === 201 && r.data?.id) {
        acct = { id: r.data.id, username: r.data.username, secret, ...(given ? { given: true } : {}) };
        save(ACCOUNT_KEY, acct);
        return { ok: true };
      }
      return { error: r.data?.error ?? "failed" };
    },

    // Name recovery (launch plan L6): the account is this device's id and secret, so the recovery code is exactly that pair. Shown once on
    // request in Settings, kept by the player; on a new phone restore(code) checks it against GET /me and makes it this device's account.
    recoveryCode: () => (acct ? `${acct.id}.${acct.secret}` : null),
    // { ok, username } | { error: "invalid" (not a code) | "wrong" (no such account) | "offline" | "failed" }
    async restore(code) {
      const m = /^([0-9a-f-]{36})\.([0-9a-f]{64})$/i.exec(String(code ?? "").replace(/\s+/g, ""));
      if (!m) return { error: "invalid" };
      const id = m[1].toLowerCase(), secret = m[2].toLowerCase();
      let r;
      try {
        const res = await fetch(base + "/me", { method: "GET", headers: { authorization: `Bearer ${id}.${secret}` } });
        let data = null;
        try { data = await res.json(); } catch { /* odd body */ }
        r = { status: res.status, data };
      } catch { return { error: "offline" }; }
      if (r.status === 401) return { error: "wrong" };
      if (r.status !== 200 || !r.data?.username) return { error: "failed" };
      acct = { id, username: r.data.username, secret };
      save(ACCOUNT_KEY, acct);
      return { ok: true, username: acct.username };
    },

    // Swaps a given name for a chosen one (POST /me/name): { ok } | { error: "taken" | "invalid" | "named" | "offline" | "failed" }.
    async rename(username) {
      if (!acct) return { error: "failed" };
      const r = await call("POST", "/me/name", { username }, true);
      if (!r) return { error: "offline" };
      if (r.status === 200 && r.data?.username) { acct = { ...acct, username: r.data.username }; delete acct.given; save(ACCOUNT_KEY, acct); return { ok: true }; }
      if (r.data?.error === "named") { delete acct.given; save(ACCOUNT_KEY, acct); } // already chosen elsewhere: stop offering it
      return { error: r.data?.error ?? "failed" };
    },

    async startRun(day) {
      if (!acct) return null;
      const r = await call("POST", "/runs/start", { simVersion: SIM_VERSION, day }, true);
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

    verdict: (runId) => verdicts[runId] ?? null,

    // key: rank.js's [tier, killed, tiebreak]; score: the run's score (ranked first), or null for a run from before it.
    // The answer: { percentile, position, total, top, histogram: { bins, max, mine } | null, rival: { username, score, ahead } | null }.
    async rank(day, key, score = null) {
      if (!Array.isArray(key)) return null;
      const [tier, killed, tiebreak] = key;
      const q = new URLSearchParams({ tier: String(tier), killed: String(killed), tiebreak: String(tiebreak), ...(Number.isInteger(score) ? { score: String(score) } : {}) });
      const r = await call("GET", `/days/${encodeURIComponent(day)}/rank?${q}`, null, false);
      return r && r.status === 200 ? r.data : null;
    },

    // by: a stat tab (server board.js STATS: score, chain, kills, clear, deep); score when absent.
    async board(day, limit, by = null) {
      const q = new URLSearchParams({ ...(limit ? { limit: String(limit) } : {}), ...(by && by !== "score" ? { by } : {}) }).toString();
      const r = await call("GET", `/days/${encodeURIComponent(day)}/board${q ? `?${q}` : ""}`, null, false);
      return r && r.status === 200 ? r.data : null;
    },

    async player(name, day) {
      const r = await call("GET", `/players/${encodeURIComponent(name)}/days/${encodeURIComponent(day)}`, null, false);
      return r && r.status === 200 ? r.data : null;
    },

    // The account's career on the server (server/src/career.js), or null (no account, offline).
    async me() {
      if (!acct) return null;
      const r = await call("GET", "/me", null, true);
      return r && r.status === 200 ? r.data : null;
    },
    // Wears a title and/or a suit on the board: { title, suit } as now worn, or null (no account, offline, or not unlocked there yet).
    async wear(what) {
      if (!acct) return null;
      const r = await call("POST", "/me/wear", what, true);
      return r && r.status === 200 ? r.data : null;
    },
    // All time (docs/2026-11-10-board-views-design.md): each player's best run over every day, and one player's best with its position.
    async allTime(limit) {
      const r = await call("GET", `/board/all-time${limit ? `?limit=${limit}` : ""}`, null, false);
      return r && r.status === 200 ? r.data : null;
    },
    async best(name) {
      const r = await call("GET", `/players/${encodeURIComponent(name)}/best`, null, false);
      return r && r.status === 200 ? r.data : null;
    },
    async search(q) {
      const r = await call("GET", `/players?q=${encodeURIComponent(q)}`, null, false);
      return r && r.status === 200 ? r.data : null;
    },
    // Friend labs (viral loop V5, server/src/labs.js). makeLab / joinLab -> { lab: { code, owner, members } } | { error }:
    // "not_found" | "full" | "too_many" | "offline" | "failed" ("failed" too with no account). leaveLab -> true | false.
    async makeLab() { return labAnswer(acct ? await call("POST", "/labs", null, true) : undefined, 201); },
    async joinLab(code) { return labAnswer(acct ? await call("POST", `/labs/${encodeURIComponent(code)}/join`, null, true) : undefined, 200); },
    async leaveLab(code) { return !!acct && (await call("POST", `/labs/${encodeURIComponent(code)}/leave`, null, true))?.status === 200; },
    async myLabs() {
      if (!acct) return [];
      const r = await call("GET", "/me/labs", null, true);
      return r && r.status === 200 && Array.isArray(r.data) ? r.data : null;
    },
    async labBoard(code, day) {
      const r = await call("GET", `/labs/${encodeURIComponent(code)}/days/${encodeURIComponent(day)}/board`, null, false);
      return r && r.status === 200 ? r.data : r?.status === 404 ? { gone: true } : null;
    },
  };
  function labAnswer(r, ok) {
    if (r === undefined) return { error: "failed" };
    if (!r) return { error: "offline" };
    if (r.status === ok && r.data?.code) return { lab: r.data };
    return { error: ["not_found", "full", "too_many"].includes(r.data?.error) ? r.data.error : "failed" };
  }
}
