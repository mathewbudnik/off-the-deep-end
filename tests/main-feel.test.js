import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { createWorld, spawnEnemy } from "../src/world.js";
import { applyDamage, resolveHit } from "../src/combat.js";
import { mulberry } from "../src/rng.js";

// Keep main, game.step, combat, feel, FX event drain and NumberPool real. Replace
// browser boundaries with loader hooks so the normal `node --test` needs no flags.
class Element extends EventTarget {
  constructor() { super(); this.style = {}; this.children = []; }
  appendChild(child) { this.children.push(child); }
  setAttribute() {}
  getContext() { return {}; }
}

let instance = 0;
async function boot(t, sim = false) {
  let now = 10_000;
  const pending = [], musicUpdates = [], renders = [];
  const input = Object.assign(() => { input.reads++; return input.controls; }, { reads: 0, controls: { mx: 1, my: 0, dash: false } });
  const motion = { matches: false };
  const state = { input, renders, music: { muted: false, setState() {}, update: (dt) => musicUpdates.push(dt) } };
  const cv = new Element(), ui = new Element(), win = new EventTarget();
  Object.assign(win, { innerWidth: 360, innerHeight: 640, devicePixelRatio: 1 });
  const globals = {
    __mainFeel: state,
    document: { head: new Element(), body: new Element(), createElement: () => new Element(), getElementById: (id) => id === "cv" ? cv : id === "ui" ? ui : null },
    window: win,
    location: { hostname: "localhost", search: sim ? "?sim&fresh&key=2026-10-25" : "" },
    performance: { now: () => now },
    matchMedia: () => motion,
    requestAnimationFrame: (fn) => pending.push(fn),
    fetch: async () => ({ ok: false }), // No asset network requests or image work.
  };
  for (const [name, value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
    t.after(() => { if (previous) Object.defineProperty(globalThis, name, previous); else delete globalThis[name]; });
  }
  const url = (path) => new URL(`../src/${path}`, import.meta.url).href;
  const modules = new Map([
    [url("game.js"), `import { createGame as real } from ${JSON.stringify(url("game.js?real"))};
      export function createGame(...args) { return globalThis.__mainFeel.game = real(...args); }`],
    [url("input.js"), "export function createInput() { return globalThis.__mainFeel.input; }"],
    [url("audio.js"), "export function createMusic() { return globalThis.__mainFeel.music; }"],
    [url("render/draw.js"), `export * from ${JSON.stringify(url("render/draw.js?real"))};
      export function draw(...args) { globalThis.__mainFeel.renders.push(args); }
      export function drawStick() {}`],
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
  state.release(new Map()); // Normal lab release starts the actual RAF loop.
  return {
    game: state.game, input, musicUpdates, renders, motion,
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
  w.shots.push({ x: 100, y: 100, vx: 520, vy: 0, life: 1 });
  const x = w.player.x;
  app.tick(10_010);
  assert.ok(boss.hp < boss.maxHp, "the actual game step resolves the projectile hit");
  assert.ok(w.player.x > x, "movement input reaches the real simulation");
  assert.equal(w.events.damage.length, 0, "main drains damage after consumers read it");
  const [, , , pool, fx] = app.renders.at(-1);
  assert.ok(pool.items.some((n) => n.targetId === boss.id && n.amount > 0));
  assert.ok(fx.ripples.length > 0, "damage still reaches FX before being drained");
  const paused = w.t, pausedX = w.player.x, fxTime = fx.t, age = pool.items[0].age;
  const reads = app.input.reads, frames = app.renders.length, music = app.musicUpdates.length;
  app.tick(10_060);
  app.tick(10_109);
  assert.equal(w.t, paused, "100 ms hitstop gates game.step");
  assert.equal(w.player.x, pausedX);
  assert.equal(app.input.reads, reads, "paused frames do not consume movement/dash input");
  assert.equal(app.renders.length, frames + 2);
  assert.equal(app.musicUpdates.length, music + 2);
  assert.ok(fx.t > fxTime);
  assert.ok(pool.items[0].age > age);
  app.tick(10_111);
  assert.ok(w.t > paused, "hitstop expires using real time even while world time is paused");
  assert.ok(w.player.x > pausedX);
});

test("main observes the separate boss-hit cooldown after draining each frame's events", async (t) => {
  const app = await boot(t), w = app.game.world;
  const boss = hit(w);
  app.tick(10_010);
  app.tick(10_111);
  const afterPause = w.t;
  resolveHit({ stats: w.stats, owned: w.owned, rng: w.rng }, boss, 1, w);
  app.tick(10_120);
  app.tick(10_140);
  assert.ok(w.t > afterPause + 0.02, "a hit inside 500 ms must not freeze the following frame");
  resolveHit({ stats: w.stats, owned: w.owned, rng: w.rng }, boss, 1, w);
  app.tick(10_520);
  const secondPause = w.t;
  app.tick(10_540);
  assert.equal(w.t, secondPause, "a fresh hit after the cooldown pauses again");
  app.tick(10_621);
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
  applyDamage(w, grunt, grunt.hp, { source: "hit" });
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
  const hitPause = w.t;
  app.tick(10_080);
  assert.equal(w.t, hitPause, "the kill did not consume the independent hit cooldown");
});

for (const kind of ["boss hit", "elite kill"]) {
  test(`main resets the old ${kind} pause and cooldown before stepping a replacement world`, async (t) => {
    const app = await boot(t);
    const trigger = (w) => {
      if (kind === "boss hit") hit(w);
      else { const e = spawnEnemy(w, "boss", 1, 1); applyDamage(w, e, e.hp, { source: "hit" }); }
    };
    trigger(app.game.world);
    app.tick(10_010);
    const old = app.game.world, oldTime = old.t;
    const fresh = createWorld(app.game.day, new Map(), mulberry(7));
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

test("main rumbles only for actual positive player damage, bounded to two world pixels and 150 ms", async (t) => {
  const app = await boot(t), w = app.game.world, hp = w.player.hp;
  w.enemyShots.push({ ...w.player, vx: 0, vy: 0, life: 1, dmg: 0 });
  app.tick(10_010);
  assert.equal(w.player.hp, hp);
  assert.equal(w.lastHurtT, -Infinity);
  assert.equal(app.renders.at(-1)[5], null, "no initial phantom or zero-damage rumble");
  w.enemyShots.push({ ...w.player, vx: 0, vy: 0, life: 1, dmg: 4 });
  app.tick(10_020);
  assert.equal(w.player.hp, hp - 4);
  assert.equal(w.lastHurtT, w.t, "the actual step supplies the hurt token");
  const offset = app.renders.at(-1)[5];
  assert.ok(offset && Math.hypot(offset.x, offset.y) > 0);
  assert.ok(Math.hypot(offset.x, offset.y) <= 2, "the initial displacement is also bounded");
  const hurtTime = w.t;
  for (const at of [10_040, 10_080, 10_120, 10_170]) {
    app.tick(at);
    const off = app.renders.at(-1)[5];
    assert.ok(!off || Math.hypot(off.x, off.y) <= 2, "total displacement stays within two world pixels");
  }
  assert.equal(app.renders.at(-1)[5], null, "rumble expires by 150 ms");
  assert.ok(w.t > hurtTime, "player hurt does not freeze simulation");
});

test("main does not rumble for dash alone or damage blocked by dash iframes", async (t) => {
  const app = await boot(t), w = app.game.world, hp = w.player.hp;
  app.input.controls.dash = true;
  app.tick(10_010);
  assert.equal(w.dashCount, 1);
  assert.ok(w.iframes > 0);
  assert.equal(app.renders.at(-1)[5], null);
  app.input.controls.dash = false;
  w.enemyShots.push({ ...w.player, vx: 0, vy: 0, life: 1, dmg: 4 });
  app.tick(10_020);
  assert.equal(w.enemyShots.length, 0, "the shot reaches the player during the dash");
  assert.equal(w.player.hp, hp);
  assert.equal(w.lastHurtT, -Infinity);
  assert.equal(app.renders.at(-1)[5], null);
});

test("main consumes hurt during the 500 ms start gap without restarting or delaying it", async (t) => {
  const app = await boot(t), w = app.game.world;
  w.enemyShots.push({ ...w.player, vx: 0, vy: 0, life: 1, dmg: 1 });
  app.tick(10_010);
  assert.ok(app.renders.at(-1)[5]);
  for (const at of [10_100, 10_509]) {
    w.enemyShots.push({ ...w.player, vx: 0, vy: 0, life: 1, dmg: 1 });
    app.tick(at);
    const token = w.lastHurtT;
    app.tick(at + 1);
    assert.equal(w.lastHurtT, token);
    if (at === 10_100) {
      app.tick(10_161);
      assert.equal(app.renders.at(-1)[5], null, "hurt inside an active rumble cannot extend it");
    } else assert.equal(app.renders.at(-1)[5], null, "the event at 499 ms cannot play at 500 ms");
  }
  w.enemyShots.push({ ...w.player, vx: 0, vy: 0, life: 1, dmg: 1 });
  app.tick(10_520);
  assert.ok(app.renders.at(-1)[5], "fresh damage after the start gap can rumble");
  app.tick(11_021);
  assert.equal(app.renders.at(-1)[5], null, "the same token stays consumed after the next cooldown");
});

test("main expires hurt rumble in real time during frozen and zero-dt frames without replaying its token", async (t) => {
  const app = await boot(t), w = app.game.world;
  hit(w);
  w.enemyShots.push({ ...w.player, vx: 0, vy: 0, life: 1, dmg: 1 });
  app.tick(10_010);
  assert.ok(app.renders.at(-1)[5]);
  const token = w.lastHurtT, reads = app.input.reads;
  app.tick(10_060);
  app.tick(10_060);
  app.tick(10_109);
  assert.equal(w.t, token, "boss hitstop holds world time and the hurt token");
  assert.equal(app.input.reads, reads);
  app.tick(10_161);
  assert.equal(app.renders.at(-1)[5], null, "frozen redraws did not restart the rumble");
  app.tick(10_600);
  assert.equal(w.lastHurtT, token);
  assert.equal(app.renders.at(-1)[5], null, "an unchanged token cannot rumble again after the cooldown");
});

test("main consumes reduced-motion hurt and stops an active hurt rumble when the preference changes", async (t) => {
  const app = await boot(t), w = app.game.world;
  app.motion.matches = true;
  w.enemyShots.push({ ...w.player, vx: 0, vy: 0, life: 1, dmg: 1 });
  app.tick(10_010);
  assert.ok(Number.isFinite(w.lastHurtT));
  assert.equal(app.renders.at(-1)[5], null);
  app.motion.matches = false;
  app.tick(10_600);
  assert.equal(app.renders.at(-1)[5], null, "enabling motion cannot replay suppressed damage");
  w.enemyShots.push({ ...w.player, vx: 0, vy: 0, life: 1, dmg: 1 });
  app.tick(10_610);
  assert.ok(app.renders.at(-1)[5]);
  app.motion.matches = true;
  app.tick(10_620);
  assert.equal(app.renders.at(-1)[5], null, "reduced motion also stops active hurt rumble");
  app.motion.matches = false;
  app.tick(11_200);
  assert.equal(app.renders.at(-1)[5], null);
});

for (const kind of ["hurt", "elite kill"]) {
  test(`main clears active ${kind} shake on a new world and resets the hurt cooldown`, async (t) => {
    const app = await boot(t), old = app.game.world;
    if (kind === "elite kill") { const e = hit(old); applyDamage(old, e, e.hp, { source: "hit" }); }
    old.enemyShots.push({ ...old.player, vx: 0, vy: 0, life: 1, dmg: 1 });
    app.tick(10_010);
    assert.ok(app.renders.at(-1)[5]);
    const fresh = createWorld(app.game.day, new Map(), mulberry(7));
    app.game.world = fresh;
    app.tick(10_020);
    assert.equal(app.renders.at(-1)[5], null, "new worlds inherit neither active shake nor a phantom hurt");
    fresh.enemyShots.push({ ...fresh.player, vx: 0, vy: 0, life: 1, dmg: 1 });
    app.tick(10_030);
    assert.ok(app.renders.at(-1)[5], "new-world damage is eligible inside the old world's cooldown");
  });
}

for (const kind of ["elite", "burst"]) {
  test(`main preserves same-frame and active ${kind} kill shake over hurt and consumes suppressed hurt`, async (t) => {
    const traces = [];
    for (const hurt of [false, true]) {
      const app = await boot(t, true), w = app.game.world;
      for (let i = 0; i < (kind === "elite" ? 1 : 5); i++) {
        const e = spawnEnemy(w, kind === "elite" ? "boss" : "swarmer", 1, 1);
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
      assert.ok(trace[2], "kill shake retains its longer duration");
      assert.equal(trace[3], null);
      assert.equal(trace[4], null, "suppressed hurt cannot rumble after the kill shake ends");
      traces.push(trace);
    }
    assert.deepEqual(traces[1], traces[0], "hurt neither adds offsets nor weakens/restarts kill shake");
  });
}

test("main hurt rumble and extra redraws leave gameplay and spawn RNG streams unchanged", async (t) => {
  const streams = [];
  for (const reduced of [true, false]) {
    const app = await boot(t, true), w = app.game.world;
    app.motion.matches = reduced;
    w.rng = mulberry(42); w.spawnRng = mulberry(43);
    w.enemyShots.push({ ...w.player, vx: 0, vy: 0, life: 1, dmg: 1 });
    app.tick(10_010);
    if (!reduced) assert.ok(app.renders.at(-1)[5]);
    for (let i = 0; i < 5; i++) app.tick(10_010);
    app.tick(10_080);
    streams.push([w.rng(), w.spawnRng(), w.player.hp, w.t]);
  }
  assert.deepEqual(streams[1], streams[0]);
});
