import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { createWorld, spawnEnemy } from "../src/world.js";
import { applyDamage, resolveHit } from "../src/combat.js";
import { mulberry } from "../src/rng.js";
import { skipCue } from "./skip-cue.js";

// Keep main, game.step, combat, feel, FX event drain and NumberPool real. Replace
// browser boundaries with loader hooks so the normal `node --test` needs no flags.
class Element extends EventTarget {
  constructor() { super(); this.style = {}; this.children = []; }
  appendChild(child) { this.children.push(child); }
  append(...kids) { this.children.push(...kids); }
  remove() {}
  setAttribute() {}
  getContext() { return {}; }
}

// The board day these tests play (2026-11-23: on the real clock they broke on days whose weapon has a shot kick or crits often).
const RealDate = Date, FIXED = new RealDate("2026-10-25T15:00:00Z").getTime();
class FixedDate extends RealDate {
  constructor(...a) { super(...(a.length ? a : [FIXED])); }
  static now() { return FIXED; }
}

let instance = 0;
async function boot(t, sim = false) {
  let now = 10_000;
  const pending = [], musicUpdates = [], renders = [], sounds = [];
  const input = Object.assign(() => { input.reads++; return input.controls; }, { reads: 0, controls: { mx: 1, my: 0, dash: false } });
  const motion = { matches: false };
  const state = { input, renders, sounds, music: { muted: false, setState() {}, setTrack() {}, update: (dt) => musicUpdates.push(dt) } };
  const cv = new Element(), ui = new Element(), win = new EventTarget();
  Object.assign(win, { innerWidth: 360, innerHeight: 640, devicePixelRatio: 1 });
  // An onboarded, coached subject: these tests start at the lab home, not the first-run intake and coaching.
  const saved = new Map([["dailylab:profile", JSON.stringify({ subject: "0427", signature: null, onboarded: true, coached: true })]]);
  win.localStorage = { getItem: (k) => saved.get(k) ?? null, setItem: (k, v) => saved.set(k, v), removeItem: (k) => saved.delete(k) };
  const globals = {
    __mainFeel: state,
    document: { head: new Element(), body: new Element(), createElement: () => new Element(), getElementById: (id) => id === "cv" ? cv : id === "ui" ? ui : null },
    window: win,
    location: { hostname: "localhost", search: sim ? "?sim&fresh&key=2026-10-25" : "" },
    performance: { now: () => now },
    matchMedia: () => motion,
    requestAnimationFrame: (fn) => pending.push(fn),
    fetch: async () => ({ ok: false }), // No asset network requests or image work.
    Date: FixedDate, // main.js picks today's run from the clock; a fixed day keeps the weapon of the day (and its kick and crits) the same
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
      export function createGame(...args) { return globalThis.__mainFeel.game = real(...args); }`],
    [url("input.js"), "export function createInput() { return globalThis.__mainFeel.input; }"],
    [url("audio.js"), `export function createMusic() { return globalThis.__mainFeel.music; }
      export const musicTrack = () => "audio/theme.m4a";
      export const playHit = () => globalThis.__mainFeel.sounds.push("hit");
      export const playKill = () => globalThis.__mainFeel.sounds.push("kill");
      export const playCrit = () => globalThis.__mainFeel.sounds.push("crit");
      export const playHurt = () => globalThis.__mainFeel.sounds.push("hurt");
      export const playBoom = () => globalThis.__mainFeel.sounds.push("boom");
      export const playStamp = () => {};
      export const duck = () => {};
      export const playReelTick = () => {};
      export const playReelLock = () => {};
      export const playDash = () => {};
      export const playRushCut = () => {};
      export const playLayerBreak = () => {};
      export const playChainUp = () => {};
      export const playChainBreak = () => {};
      export const playPodWarn = () => {};
      export const playPodLand = () => {};
      export const playGrateThud = () => {};
      export const playGrateBurst = () => {};
      export const playShoot = () => {};
      export const playPropBreak = () => {};
      export const playWord = () => {};
      export const soundCues = () => [];
      export const playCue = () => {};
      export const playUi = () => {};
      export const playCryoOpen = () => {};
      export const playCryoClose = () => {};
      export const setMuffle = () => {};
      export const setAmbience = () => {};
      export const playSpawns = () => {};
      export const muffleTarget = () => 0;
      export const sharedAudio = () => null;`],
    [url("render/draw.js"), `export * from ${JSON.stringify(url("render/draw.js?real"))};
      export function draw(...args) { globalThis.__mainFeel.renders.push(args); }
      export function drawStick() {}`],
    [url("ui/dispensary.js"), `export * from ${JSON.stringify(url("ui/dispensary.js?real"))};
      export function showDispensary(root, opts, onPick) { globalThis.__mainFeel.release = onPick; return { destroy() {}, remove() {} }; }`],
    [url("ui/lab.js"), `export * from ${JSON.stringify(url("ui/lab.js?real"))};
      export function ensureStyle() {}
      export function applyUiArt() {}
      export function showLab(root, day, release) { globalThis.__mainFeel.release = release; return { destroy() {} }; }`],
  ]);
  const hooks = registerHooks({ load(url, context, next) {
    const source = modules.get(url);
    return source ? { format: "module", source, shortCircuit: true } : next(url, context);
  } });
  try {
    await import(`../src/main.js?feel-test=${++instance}`);
    // Asset settlement enables the lab screen through main's normal sync path.
    await new Promise((resolve) => setImmediate(resolve));
  } finally { hooks.deregister(); }
  const home = ui.children.at(-1); // the lab home: its DIVE button opens the briefing
  home.children.find((c) => c.className === "lab-stage").children.find((c) => c.textContent === "DIVE").dispatchEvent(new Event("click"));
  const find = (el) => (el.className === "bf-go" ? el : (el.children ?? []).map(find).find(Boolean));
  find(ui.children.at(-1)).dispatchEvent(new Event("click")); // the briefing dossier's DIVE (polish P8) dives into the lab
  for (let i = 0; i < 5; i++) await new Promise((resolve) => setImmediate(resolve)); // a guest is given a name first (viral loop V1): async
  state.release(new Map()); skipCue(state.game.world); // Normal lab release starts the actual RAF loop.
  return {
    game: state.game, input, musicUpdates, renders, sounds, motion,
    tick(at) {
      now = at;
      const callbacks = pending.splice(0);
      assert.equal(callbacks.length, 2, "one music callback and one game callback per RAF");
      callbacks.forEach((fn) => fn(now));
    },
  };
}

function hit(w, type = "boss") {
  const e = spawnEnemy(w, type, 1, 1);
  resolveHit({ stats: w.stats, owned: w.owned, rng: w.rng }, e, 1, w);
  return e;
}

test("main pauses simulation after a real projectile boss hit while audio, FX and numbers advance", async (t) => {
  const app = await boot(t), w = app.game.world;
  const boss = spawnEnemy(w, "boss", 1, 1);
  boss.x = 100; boss.y = 100;
  const marked = spawnEnemy(w, "swarmer", 1, 1); marked.x = 300; marked.y = 500;
  applyDamage(w, marked, 1, { source: "hit", crit: true });
  w.shots.push({ x: 100, y: 100, vx: 520, vy: 0, life: 1 });
  const x = w.player.x;
  app.tick(10_010);
  assert.ok(boss.hp < boss.maxHp, "the actual game step resolves the projectile hit");
  assert.ok(w.player.x > x, "movement input reaches the real simulation");
  assert.equal(w.events.damage.length, 0, "main drains damage after consumers read it");
  const [, , , pool, fx] = app.renders.at(-1);
  assert.ok(pool.items.some((n) => n.targetId === boss.id && n.kind === "normal"), "a plain hit floats a number too (2026-11-09)");
  assert.ok(pool.items.some((n) => n.targetId === marked.id && n.kind === "crit"), "damage still reaches the numbers before being drained");
  const paused = w.t, pausedX = w.player.x, fxTime = fx.t, age = pool.items[0].age;
  const reads = app.input.reads, frames = app.renders.length, music = app.musicUpdates.length;
  app.tick(10_060);
  app.tick(10_069);
  assert.equal(w.t, paused, "60 ms hitstop gates game.step");
  assert.equal(w.player.x, pausedX);
  assert.equal(app.input.reads, reads, "paused frames do not consume movement/dash input");
  assert.equal(app.renders.length, frames + 2);
  assert.equal(app.musicUpdates.length, music + 2);
  assert.ok(fx.t > fxTime);
  assert.ok(pool.items[0].age > age);
  app.tick(10_071);
  assert.ok(w.t > paused, "hitstop expires using real time even while world time is paused");
  assert.ok(w.player.x > pausedX);
});

test("main observes the separate boss-hit cooldown after draining each frame's events", async (t) => {
  const app = await boot(t), w = app.game.world;
  const boss = hit(w);
  app.tick(10_010);
  app.tick(10_071);
  const afterPause = w.t;
  resolveHit({ stats: w.stats, owned: w.owned, rng: w.rng }, boss, 1, w);
  app.tick(10_120);
  app.tick(10_140);
  assert.ok(w.t > afterPause + 0.02, "a hit inside 1 s must not freeze the following frame");
  resolveHit({ stats: w.stats, owned: w.owned, rng: w.rng }, boss, 1, w);
  app.tick(11_020);
  const secondPause = w.t;
  app.tick(11_040);
  assert.equal(w.t, secondPause, "a fresh hit after the cooldown pauses again");
  app.tick(11_081);
  assert.ok(w.t > secondPause);
});

test("main ignores ordinary hits, player hurt and indirect boss damage", async (t) => {
  const app = await boot(t), w = app.game.world;
  const boss = spawnEnemy(w, "boss", 1, 1);
  const ordinary = spawnEnemy(w, "swarmer", 1, 1);
  let at = 10_010;
  for (const [enemy, source] of [[ordinary, "hit"], [boss, "augment"], [boss, "reaction"], [boss, "playerhurt"]]) {
    applyDamage(w, enemy, 1, { source });
    app.tick(at);
    const before = w.t;
    app.tick(at + 20);
    assert.ok(w.t > before, `${source} on ${enemy.type} must not gate simulation`);
    assert.equal(w.events.damage.length, 0);
    at += 200;
  }
});

test("main retains normal-kill priority and sends kills and damage to downstream consumers", async (t) => {
  const app = await boot(t), w = app.game.world;
  const boss = hit(w), grunt = spawnEnemy(w, "swarmer", 1, 1);
  applyDamage(w, grunt, grunt.hp, { source: "hit", crit: true });
  app.tick(10_010);
  assert.equal(w.events.kills.length, 0);
  assert.equal(w.events.damage.length, 0);
  const [, , , pool, fx] = app.renders.at(-1);
  assert.equal(fx.bursts.length, 1);
  assert.ok(pool.items.some((n) => n.targetId === grunt.id));
  const paused = w.t;
  app.tick(10_030);
  assert.equal(w.t, paused);
  app.tick(10_050);
  assert.ok(w.t > paused, "normal kill wins over same-frame boss damage: only 33 ms");
  resolveHit({ stats: w.stats, owned: w.owned, rng: w.rng }, boss, 1, w);
  app.tick(10_060);
  const noPause = w.t;
  app.tick(10_080);
  assert.ok(w.t > noPause, "a boss hit within 0.5 s of a kill freeze is refused (shared budget)");
  resolveHit({ stats: w.stats, owned: w.owned, rng: w.rng }, boss, 1, w);
  app.tick(10_600);
  const hitPause = w.t;
  app.tick(10_620);
  assert.equal(w.t, hitPause, "after the shared budget a boss hit freezes again");
});

for (const kind of ["boss hit", "elite kill"]) {
  test(`main resets the old ${kind} pause and cooldown before stepping a replacement world`, async (t) => {
    const app = await boot(t);
    const trigger = (w) => {
      if (kind === "boss hit") hit(w);
      else { const e = spawnEnemy(w, "boss", 1, 1); delete e.boss; applyDamage(w, e, e.hp, { source: "hit" }); } // layerless elite
    };
    trigger(app.game.world);
    app.tick(10_010);
    const old = app.game.world, oldTime = old.t;
    const fresh = skipCue(createWorld(app.game.day, new Map(), mulberry(7)));
    app.game.world = fresh;
    trigger(fresh);
    const x = fresh.player.x;
    app.tick(10_030);
    assert.ok(fresh.t > 0, "the old run's active pause cannot block the new run's first step");
    assert.ok(fresh.player.x > x);
    assert.equal(old.t, oldTime);
    const paused = fresh.t;
    app.tick(10_050);
    assert.equal(fresh.t, paused, "the new run gets its own freeze without inheriting a cooldown");
    app.tick(10_131);
    assert.ok(fresh.t > paused);
  });
}

test("main keeps the local simulation bypass during boss-hit freezes", async (t) => {
  const app = await boot(t, true), w = app.game.world;
  hit(w);
  app.tick(10_010);
  const before = w.t, x = w.player.x;
  app.tick(10_030);
  assert.ok(w.t > before);
  assert.ok(w.player.x > x);
});

test("player damage never sets a shake", async (t) => {
  const app = await boot(t), w = app.game.world, hp = w.player.hp;
  w.enemyShots.push({ ...w.player, vx: 0, vy: 0, life: 1, dmg: 4 });
  app.tick(10_010);
  assert.equal(w.player.hp, hp - 1);
  assert.equal(w.lastHurtT, w.t, "the actual step supplies the hurt token");
  for (const at of [10_020, 10_060, 10_100, 10_600]) {
    w.enemyShots.push({ ...w.player, vx: 0, vy: 0, life: 1, dmg: 1 });
    app.tick(at);
    assert.equal(app.renders.at(-1)[5], null, `no rumble at ${at}`);
  }
  app.motion.matches = true;
  w.enemyShots.push({ ...w.player, vx: 0, vy: 0, life: 1, dmg: 1 });
  app.tick(11_000);
  assert.equal(app.renders.at(-1)[5], null);
});

test("main clears active elite kill shake on a new world", async (t) => {
  const app = await boot(t), old = app.game.world;
  const e = hit(old); delete e.boss; applyDamage(old, e, e.hp, { source: "hit" }); // layerless elite
  app.tick(10_010);
  assert.ok(app.renders.at(-1)[5]);
  app.game.world = skipCue(createWorld(app.game.day, new Map(), mulberry(7)));
  app.tick(10_020);
  assert.equal(app.renders.at(-1)[5], null, "new worlds inherit no active shake");
});

for (const kind of ["elite", "burst"]) {
  test(`main keeps ${kind} kill shake timing unchanged by player damage`, async (t) => {
    const traces = [];
    for (const hurt of [false, true]) {
      const app = await boot(t, true), w = app.game.world;
      for (let i = 0; i < (kind === "elite" ? 1 : 5); i++) {
        const e = spawnEnemy(w, kind === "elite" ? "boss" : "swarmer", 1, 1);
        delete e.boss; // layerless: a one-hit elite kill, not a layer break
        applyDamage(w, e, e.hp, { source: "hit" });
      }
      if (hurt) w.enemyShots.push({ ...w.player, vx: 0, vy: 0, life: 1, dmg: 1 });
      app.tick(10_010);
      assert.ok(app.renders.at(-1)[5]);
      const trace = [app.renders.at(-1)[5]];
      if (hurt) w.enemyShots.push({ ...w.player, vx: 0, vy: 0, life: 1, dmg: 1 });
      for (const at of [10_060, 10_170, 10_261, 10_600]) {
        app.tick(at);
        trace.push(app.renders.at(-1)[5]);
      }
      assert.ok(trace[2], "kill shake retains its duration");
      assert.equal(trace[4], null);
      traces.push(trace);
    }
    assert.deepEqual(traces[1], traces[0], "player damage neither adds offsets nor alters kill shake");
  });
}

test("main redraws leave gameplay and spawn RNG streams unchanged", async (t) => {
  const streams = [];
  for (const reduced of [true, false]) {
    const app = await boot(t, true), w = app.game.world;
    app.motion.matches = reduced;
    w.rng = mulberry(42); w.spawnRng = mulberry(43);
    w.enemyShots.push({ ...w.player, vx: 0, vy: 0, life: 1, dmg: 1 });
    app.tick(10_010);
    for (let i = 0; i < 5; i++) app.tick(10_010);
    app.tick(10_080);
    streams.push([w.rng(), w.spawnRng(), w.player.hp, w.t]);
  }
  assert.deepEqual(streams[1], streams[0]);
});

test("a crit adds a 0.07 s hit-stop outside the freeze gap, and none inside it", async () => {
  const { freezeForFrame, critShakeFor } = await import("../src/render/feel.js");
  const crit = [{ targetId: 9, amount: 5, crit: true, source: "hit" }], plain = [{ targetId: 9, amount: 5, crit: false, source: "hit" }];
  const fresh = freezeForFrame({ until: 0, lastAt: -1 }, [], crit, [], 10);
  assert.ok(Math.abs(fresh.until - 10.07) < 1e-9);
  assert.equal(freezeForFrame({ until: 0, lastAt: -1 }, [], plain, [], 10).until, 0);
  assert.equal(freezeForFrame(fresh, [], crit, [], 10.5), fresh, "inside the 1 s hit-freeze gap");
  assert.ok(freezeForFrame(fresh, [], crit, [], 11.1).until > 11.1);
  assert.deepEqual(critShakeFor(crit, 10, -Infinity), { amp: 2.5, dur: 0.15 });
  assert.equal(critShakeFor(crit, 10.3, 10), null, "at most once per 0.5 s");
  assert.ok(critShakeFor(crit, 10.5, 10));
  assert.equal(critShakeFor(plain, 20, -Infinity), null);
});

test("main triggers one combat sound per frame: crit over kill over hit", async (t) => {
  const app = await boot(t), w = app.game.world;
  const ev = (extra) => ({ targetId: 1, amount: 3, crit: false, source: "hit", x: 50, y: 50, ...extra });
  w.events.damage.push(ev({ crit: true }), ev({}));
  w.events.kills.push({ x: 50, y: 50, type: "swarmer", elite: false });
  app.tick(10_010);
  assert.deepEqual(app.sounds, ["crit"]);
  w.events.damage.push(ev({}));
  w.events.kills.push({ x: 50, y: 50, type: "swarmer", elite: false });
  app.tick(10_030);
  assert.deepEqual(app.sounds, ["crit", "kill"]);
  w.events.damage.push(ev({}));
  app.tick(10_050);
  assert.deepEqual(app.sounds, ["crit", "kill", "hit"]);
});

test("a hurt freezes 0.07 s even inside the hit-budget gap, with no shake", async () => {
  const { freezeForFrame, shakeFor } = await import("../src/render/feel.js");
  const hurt = [{ x: 0, y: 0, hearts: 1, left: 2 }];
  const inGap = { until: 0, lastAt: -1, lastHitAt: 9.9 };
  const next = freezeForFrame(inGap, [], [], [], 10, [], hurt);
  assert.ok(Math.abs(next.until - 10.07) < 1e-9);
  assert.equal(freezeForFrame(inGap, [], [], [], 10, [], []).until, 0);
  assert.equal(shakeFor([], []), null);
});

test("main plays the hurt sound, freezes, drains hurt and heal events", async (t) => {
  const app = await boot(t), w = app.game.world;
  w.events.hurt.push({ x: w.player.x, y: w.player.y, hearts: 1, left: 4 });
  w.events.heal.push({ n: 1 });
  app.tick(10_010);
  assert.ok(app.sounds.includes("hurt"));
  assert.equal(w.events.hurt.length, 0);
  assert.equal(w.events.heal.length, 0);
  const frozen = w.t;
  app.tick(10_040);
  assert.equal(w.t, frozen, "the 70 ms hurt freeze gates game.step");
});

