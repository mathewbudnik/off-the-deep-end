import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { boardDayKey } from "../src/clock.js";

// main.js booted as in main-feel.test.js, with board-config.js and board.js replaced by loader hooks. No other src module that main.js
// imports may be loaded at the top of this file, or the hooks could not replace it. The per-floor checkpoints are in ranked.test.js.
// A client that records every call; startRun answers `ticket`.
function stubClient({ account = { id: "acc", username: "diver" }, ticket = null } = {}) {
  const calls = { startRun: 0, checkpoint: [], finish: [] };
  return {
    calls,
    account: () => account,
    startRun: async () => { calls.startRun++; return ticket; },
    checkpoint: async (runId, cp, chunk) => { calls.checkpoint.push({ runId, cp, chunk }); return { ok: true }; },
    finish: async (runId, body, chunk) => { calls.finish.push({ runId, body, chunk }); return { status: "passed" }; },
  };
}

class Element extends EventTarget {
  constructor() { super(); this.style = {}; this.children = []; }
  appendChild(child) { this.children.push(child); }
  append(...kids) { this.children.push(...kids); }
  remove() {}
  setAttribute() {}
  getContext() { return {}; }
}

const settle = async () => { for (let i = 0; i < 5; i++) await new Promise((r) => setImmediate(r)); };

let instance = 0;
async function boot(t, { boardUrl = "https://board.test", client = stubClient(), session = new Map(), blockSession = false, stored = {} } = {}) {
  const state = { client, made: 0, music: { muted: false, setState() {}, setTrack() {}, update() {} } };
  const cv = new Element(), ui = new Element(), win = new EventTarget();
  Object.assign(win, { innerWidth: 360, innerHeight: 640, devicePixelRatio: 1 });
  const saved = new Map([["dailylab:profile", JSON.stringify({ subject: "0427", signature: null, onboarded: true, coached: true })], ...Object.entries(stored)]);
  win.localStorage = { getItem: (k) => saved.get(k) ?? null, setItem: (k, v) => saved.set(k, v), removeItem: (k) => saved.delete(k) };
  const reloads = [];
  const globals = {
    __mainBoard: state,
    document: { head: new Element(), body: new Element(), createElement: () => new Element(), getElementById: (id) => id === "cv" ? cv : id === "ui" ? ui : null },
    window: win,
    sessionStorage: blockSession ? { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); } } : { getItem: (k) => session.get(k) ?? null, setItem: (k, v) => session.set(k, String(v)) },
    location: { hostname: "example.com", search: "", pathname: "/", reload: () => reloads.push(1) },
    performance: { now: () => 10_000 },
    matchMedia: () => ({ matches: false }),
    requestAnimationFrame: () => {},
    fetch: async () => ({ ok: false }),
    setInterval: () => 0, clearInterval: () => {}, // home's calendar watch: a stopped dive leaves home up, and its interval would keep the test alive
  };
  for (const [name, value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
    t.after(() => { if (previous) Object.defineProperty(globalThis, name, previous); else delete globalThis[name]; });
  }
  const url = (path) => new URL(`../src/${path}`, import.meta.url).href;
  const modules = new Map([
    [url("game.js"), `import { createGame as real } from ${JSON.stringify(url("game.js?real"))};
      export * from ${JSON.stringify(url("game.js?real"))};
      export function createGame(...args) { return globalThis.__mainBoard.game = real(...args); }`],
    [url("board.js"), `export * from ${JSON.stringify(url("board.js?real"))};
      export function createBoardClient(opts) { globalThis.__mainBoard.made++; globalThis.__mainBoard.opts = opts; return globalThis.__mainBoard.client; }`],
    [url("input.js"), "export function createInput() { return Object.assign(() => ({ mx: 0, my: 0, dash: false }), {}); }"],
    [url("audio.js"), `export function createMusic() { return globalThis.__mainBoard.music; }
      ${["playHit", "playKill", "playCrit", "playHurt", "playBoom", "playStamp", "duck", "playReelTick", "playReelLock", "playDash", "playRushCut", "playLayerBreak", "playPodWarn",
    "playPodLand", "playGrateThud", "playGrateBurst", "playShoot", "playPropBreak", "playWord", "playCue", "playUi"].map((n) => `export const ${n} = () => {};`).join("\n")}
      export const musicTrack = () => "audio/theme.m4a";
      export const soundCues = () => [];`],
    [url("render/draw.js"), `export * from ${JSON.stringify(url("render/draw.js?real"))};
      export function draw() {}
      export function drawStick() {}`],
    [url("dev.js"), "export function showDevKit(root, opts) { globalThis.__mainBoard.devKit = opts; }"],
    [url("ui/dispensary.js"), `export * from ${JSON.stringify(url("ui/dispensary.js?real"))};
      export function showDispensary(root, opts, onPick) { globalThis.__mainBoard.release = onPick; return { destroy() {}, remove() {} }; }`],
    [url("ui/lab.js"), `export * from ${JSON.stringify(url("ui/lab.js?real"))};
      export function ensureStyle() {}
      export function applyUiArt() {}
      export function showLab(root, day, release) { globalThis.__mainBoard.release = release; return { destroy() {} }; }`],
  ]);
  // board-config.js gets a URL per boot, so each boot reads its own BOARD_URL (the other stubs read globalThis at call time).
  const config = `${url("board-config.js")}?board-test=${instance + 1}`;
  modules.set(config, `export const BOARD_URL = ${JSON.stringify(boardUrl)};`);
  const hooks = registerHooks({ resolve(spec, context, next) {
    return spec === "./board-config.js" && context.parentURL?.startsWith(url("main.js")) ? { url: config, shortCircuit: true } : next(spec, context);
  }, load(u, context, next) {
    const source = modules.get(u);
    return source ? { format: "module", source, shortCircuit: true } : next(u, context);
  } });
  try {
    await import(`../src/main.js?board-test=${++instance}`);
    await settle();
  } finally { hooks.deregister(); }
  const key = boardDayKey(new Date());
  return {
    state, saved, reloads, key, first: state.game, body: globalThis.document.body,
    // Home's DIVE (which asks for the ticket), then the briefing's button and the lab release. `wait` ms pass after DIVE (the ticket wait).
    async dive({ wait = 0 } = {}) {
      ui.children.at(-1).children.find((c) => c.className === "lab-stage").children.find((c) => c.textContent === "DIVE").dispatchEvent(new Event("click"));
      if (wait) await new Promise((r) => setTimeout(r, wait));
      await settle();
      if (reloads.length) return;
      const find = (el) => (el.className === "bf-go" ? el : (el.children ?? []).map(find).find(Boolean));
      find(ui.children.at(-1)).dispatchEvent(new Event("click")); // the briefing dossier's DIVE (polish P8)
      state.release(new Map());
    },
  };
}

test("main: a ticket ranks the run and the release onto floor 1 sends checkpoint 0", async (t) => {
  const client = stubClient({ ticket: { runId: "r1", day: boardDayKey(new Date()) } });
  const app = await boot(t, { client });
  await app.dive();
  assert.equal(client.calls.startRun, 1);
  assert.deepEqual(client.calls.checkpoint.map((c) => [c.runId, c.cp.seq, c.cp.tier]), [["r1", 0, 1]]);
  assert.ok(app.saved.has("dailylab:" + app.key), "a ranked run spends the local attempt");
});

test("main: a practice answer plays today's seed on in-memory storage, so the local attempt is untouched", async (t) => {
  const client = stubClient({ ticket: { practice: true } });
  const app = await boot(t, { client });
  await app.dive();
  assert.equal(client.calls.startRun, 1);
  assert.notEqual(app.state.game, app.first, "a fresh game for the practice run");
  assert.equal(app.state.game.key, app.key, "today's seed");
  assert.equal(app.state.game.state, "fight");
  assert.equal(app.saved.has("dailylab:" + app.key), false, "the local attempt is untouched");
  assert.equal(client.calls.checkpoint.length + client.calls.finish.length, 0, "no uploads");
  assert.equal(app.state.devKit, undefined, "no dev kit while the board is on");
  const tags = app.body.children.filter((c) => c.textContent === "PRACTICE · UNRANKED");
  assert.equal(tags.length, 1, "the run shows the practice tag");
});

test("main: a reload answer reloads before the dive starts", async (t) => {
  const app = await boot(t, { client: stubClient({ ticket: { reload: true } }) });
  await app.dive();
  assert.equal(app.reloads.length, 1);
  assert.equal(app.first.state, "briefing");
});

test("main: a second reload answer for the same sim and day plays unranked instead of reloading again", async (t) => {
  const session = new Map(), ticket = { reload: true };
  const first = await boot(t, { client: stubClient({ ticket }), session });
  await first.dive();
  assert.equal(first.reloads.length, 1);
  const client = stubClient({ ticket });
  const again = await boot(t, { client, session }); // the reloaded page, still answered reload
  await again.dive();
  assert.equal(again.reloads.length, 0);
  assert.equal(client.calls.startRun, 1);
  assert.equal(again.state.game.state, "fight");
  assert.equal(client.calls.checkpoint.length, 0, "unranked");
});

test("main: with session storage blocked a reload answer plays unranked, never reloads", async (t) => {
  const client = stubClient({ ticket: { reload: true } });
  const app = await boot(t, { client, blockSession: true });
  await app.dive();
  assert.equal(app.reloads.length, 0);
  assert.equal(app.state.game.state, "fight");
  assert.equal(client.calls.checkpoint.length, 0, "unranked");
});

test("main: a guest makes no ticket request and plays unranked", async (t) => {
  const client = stubClient({ account: null, ticket: { runId: "r1", day: boardDayKey(new Date()) } });
  const app = await boot(t, { client });
  await app.dive();
  assert.equal(client.calls.startRun, 0);
  assert.equal(client.calls.checkpoint.length, 0);
  assert.equal(app.state.game.state, "fight");
  assert.ok(app.saved.has("dailylab:" + app.key));
});

test("main: offline (a null ticket) plays unranked with no uploads", async (t) => {
  const client = stubClient({ ticket: null });
  const app = await boot(t, { client });
  await app.dive();
  assert.equal(client.calls.startRun, 1);
  assert.equal(client.calls.checkpoint.length, 0);
  assert.equal(app.state.game.state, "fight");
});

test("main: an empty BOARD_URL creates no client at all", async (t) => {
  const client = stubClient({ ticket: { runId: "r1", day: boardDayKey(new Date()) } });
  const app = await boot(t, { boardUrl: "", client });
  await app.dive();
  assert.equal(app.state.made, 0);
  assert.equal(client.calls.startRun, 0);
  assert.equal(app.state.game.state, "fight");
});

test("main: with a board client the PLAYTEST dev kit is never created; without one it is", async (t) => {
  const on = await boot(t, { client: stubClient({ ticket: { runId: "r1", day: boardDayKey(new Date()) } }) });
  await settle();
  assert.equal(on.state.made, 1);
  assert.equal(on.state.devKit, undefined, "god mode cannot reach a ranked run");
  const off = await boot(t, { boardUrl: "" });
  await settle();
  assert.equal(off.state.made, 0);
  assert.ok(off.state.devKit, "playtesters keep the dev kit while the board is off");
});

test("main: a ticket already stored for today, with the run not started, is resumed instead of asked again", async (t) => {
  const key = boardDayKey(new Date());
  const client = stubClient({ ticket: { runId: "fresh", day: key } });
  const app = await boot(t, { client, stored: { [`dailylab:board-run:${key}`]: "kept" } });
  await app.dive();
  assert.equal(client.calls.startRun, 0, "no second ticket");
  assert.deepEqual(client.calls.checkpoint.map((c) => [c.runId, c.cp.seq, c.cp.tier]), [["kept", 0, 1]]);
});

// A client whose ticket answers only when the test says so (after askTicket's 3 s wait).
function lateClient(ticket) {
  const client = stubClient({ ticket });
  let answer;
  client.startRun = (day) => { client.calls.startRun++; client.calls.day = day; return new Promise((r) => { answer = () => r(ticket); }); };
  client.answer = () => answer();
  return client;
}
const still = { mx: 0, my: 0, dash: false };

test("main: a ticket that answers after the wait still ranks a run on floor 1 within its first 10 s", async (t) => {
  const key = boardDayKey(new Date());
  const client = lateClient({ runId: "late", day: key });
  const app = await boot(t, { client });
  await app.dive({ wait: 3100 });
  assert.equal(client.calls.day, key, "the ask carries the board day");
  assert.equal(app.state.game.state, "fight", "the run started unranked");
  assert.equal(client.calls.checkpoint.length, 0);
  app.state.game.step(1 / 20, still);
  client.answer();
  await settle();
  app.state.game.step(1 / 20, still);
  assert.deepEqual(client.calls.checkpoint.map((c) => [c.runId, c.cp.seq, c.cp.tier]), [["late", 0, 1]]);
  assert.equal(app.saved.get(`dailylab:board-run:${key}`), "late");
});

test("main: a ticket that answers after 10 s of the run is ignored", async (t) => {
  const key = boardDayKey(new Date());
  const client = lateClient({ runId: "late", day: key });
  const app = await boot(t, { client });
  await app.dive({ wait: 3100 });
  const { autopilot } = await import("../src/harness.js"); // after boot, so main.js's game.js stub is already in place
  for (let g = app.state.game; g.world.runTime < 10.5 && (g.state === "fight" || g.state === "pick");) { // some days open a pod pick before 10 s
    if (g.state === "pick") g.takePick(g.world.pendingPick.offers[0] ?? null);
    else g.step(1 / 20, autopilot(g.world));
  }
  assert.ok(app.state.game.world.runTime >= 10, `ten seconds of world time (${app.state.game.state} at ${app.state.game.world.runTime})`);
  client.answer();
  await settle();
  app.state.game.step(1 / 20, still);
  assert.equal(client.calls.checkpoint.length + client.calls.finish.length, 0);
  assert.equal(app.saved.has(`dailylab:board-run:${key}`), false);
});
