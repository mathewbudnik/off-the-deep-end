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
async function boot(t, { boardUrl = "https://board.test", client = stubClient(), session = new Map(), blockSession = false } = {}) {
  const state = { client, made: 0, music: { muted: false, setState() {}, update() {} } };
  const cv = new Element(), ui = new Element(), win = new EventTarget();
  Object.assign(win, { innerWidth: 360, innerHeight: 640, devicePixelRatio: 1 });
  const saved = new Map([["dailylab:profile", JSON.stringify({ subject: "0427", signature: null, onboarded: true, coached: true })]]);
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
      ${["playHit", "playKill", "playCrit", "playHurt", "playBoom", "playStamp", "duck", "playReelTick", "playReelLock", "playDash", "playLayerBreak", "playPodWarn",
    "playPodLand", "playGrateThud", "playGrateBurst", "playShoot", "playCue"].map((n) => `export const ${n} = () => {};`).join("\n")}
      export const soundCues = () => [];`],
    [url("render/draw.js"), `export * from ${JSON.stringify(url("render/draw.js?real"))};
      export function draw() {}
      export function drawStick() {}`],
    [url("dev.js"), "export function showDevKit(root, opts) { globalThis.__mainBoard.devKit = opts; }"],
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
    // Home's DIVE (which asks for the ticket), then the briefing's button and the lab release.
    async dive() {
      ui.children.at(-1).children.find((c) => c.className === "lab-stage").children.find((c) => c.textContent === "DIVE").dispatchEvent(new Event("click"));
      await settle();
      if (reloads.length) return;
      ui.children.at(-1).children.at(-1).dispatchEvent(new Event("click"));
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
  assert.equal(app.state.devKit.game.world, app.state.game.world, "the dev kit drives the practice game");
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
