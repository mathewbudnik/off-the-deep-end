import { test } from "node:test";
import assert from "node:assert/strict";
import { musicLevel, rampVolume, duckedLevel, createMusic, duck, playSfx } from "../src/audio.js";

test("audio.js imports cleanly in Node without touching DOM or AudioContext", () => {
  assert.equal(typeof musicLevel, "function");
  assert.equal(typeof rampVolume, "function");
  assert.equal(typeof duckedLevel, "function");
  assert.equal(typeof createMusic, "function");
  assert.equal(typeof duck, "function");
  assert.equal(typeof playSfx, "function");
});

test("musicLevel returns 1.0 for menu states and 0.35 for run states", () => {
  const menus = ["lab", "shop", "final", "finalChoice", "reward", "result", "locked"];
  for (const st of menus) {
    assert.equal(musicLevel(st), 1.0, `State ${st} should be 1.0`);
  }

  assert.equal(musicLevel("fight"), 0.35);
  assert.equal(musicLevel("endless"), 0.35);
});

test("rampVolume steps linearly, clamps, and reaches target smoothly", () => {
  // Ramping up: 0 -> 1 over 0.6s
  const step1 = rampVolume(0, 1.0, 0.3, 0.6);
  assert.ok(Math.abs(step1 - 0.5) < 1e-6);

  const step2 = rampVolume(0.5, 1.0, 0.3, 0.6);
  assert.ok(Math.abs(step2 - 1.0) < 1e-6);

  // Overshoot clamp
  const overshoot = rampVolume(0.8, 1.0, 0.5, 0.6);
  assert.equal(overshoot, 1.0);

  // Ramping down: 1.0 -> 0.35 over 0.6s
  const downStep = rampVolume(1.0, 0.35, 0.3, 0.6);
  assert.ok(Math.abs(downStep - 0.5) < 1e-6);

  const downFinal = rampVolume(downStep, 0.35, 0.3, 0.6);
  assert.equal(downFinal, 0.35);

  // Zero dt or zero seconds
  assert.equal(rampVolume(0.5, 1.0, 0, 0.6), 0.5);
  assert.equal(rampVolume(0.5, 1.0, 0.2, 0), 1.0);
});

test("duckedLevel has full dip at t=0, recovers to base at t>=seconds, monotonic between", () => {
  const base = 0.35;
  const depth = 0.5;
  const seconds = 0.25;

  const dip0 = duckedLevel(base, 0, depth, seconds);
  assert.ok(Math.abs(dip0 - base * (1 - depth)) < 1e-6, "Full dip at t=0");

  const dipHalf = duckedLevel(base, 0.125, depth, seconds);
  assert.ok(dipHalf > dip0 && dipHalf < base, "Monotonic midway recovery");

  const dipDone = duckedLevel(base, 0.25, depth, seconds);
  assert.equal(dipDone, base, "Back to base at t = seconds");

  const dipPast = duckedLevel(base, 0.5, depth, seconds);
  assert.equal(dipPast, base, "Stays at base for t > seconds");
});

// Minimal browser stubs; everything is removed again after each test.
function withBrowser(opts, fn) {
  const listeners = new Map();
  const store = new Map();
  const ctxs = [];
  const audios = [];
  class FakeCtx {
    constructor() {
      this.state = opts.ctxState || "suspended"; this.currentTime = 0; this.destination = {}; this.resumes = 0; ctxs.push(this);
    }
    createGain() { const g = { gain: { values: [], setValueAtTime(v) { this.values.push(v); } }, connect() {} }; (this.gains ||= []).push(g); return g; }
    createMediaElementSource() { return { connect() {} }; }
    resume() { this.resumes++; return Promise.resolve(); }
  }
  class FakeAudio {
    constructor() { this.plays = 0; audios.push(this); }
    play() { this.plays++; return opts.reject ? Promise.reject(new Error("blocked")) : Promise.resolve(); }
  }
  const win = {
    AudioContext: FakeCtx,
    addEventListener: (t, f) => { if (!listeners.has(t)) listeners.set(t, new Set()); listeners.get(t).add(f); },
    removeEventListener: (t, f) => listeners.get(t)?.delete(f),
    localStorage: opts.storage || { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
  };
  const docListeners = new Map();
  const doc = { visibilityState: "visible", addEventListener: (t, f) => docListeners.set(t, f) };
  const saved = { window: globalThis.window, document: globalThis.document, Audio: globalThis.Audio };
  Object.assign(globalThis, { window: win, document: doc, Audio: FakeAudio });
  const count = () => [...listeners.values()].reduce((n, set) => n + set.size, 0);
  const fire = (t) => { for (const f of [...(listeners.get(t) || [])]) f(); };
  return Promise.resolve(fn({ ctxs, audios, store, count, fire, doc, docListeners })).finally(() => {
    for (const k of Object.keys(saved)) { if (saved[k] === undefined) delete globalThis[k]; else globalThis[k] = saved[k]; }
  });
}
const tick = () => new Promise((r) => setTimeout(r, 0));

test("createMusic handles mute persistence via localStorage and safe stubs in Node", () => {
  const music = createMusic("audio/theme.m4a");
  assert.equal(music.muted, false);
  assert.equal(music.toggleMute(), true);
  music.setState("fight");
  music.update(0.016);
  music.duck(0.5, 0.25);
  music.playSfx(null);
  duck(0.5, 0.25);
  playSfx(null);
});

test("mute is persisted to and restored from localStorage", async () => {
  await withBrowser({}, ({ store }) => {
    const a = createMusic("audio/theme.m4a");
    assert.equal(a.toggleMute(), true);
    assert.equal(store.get("dailylab:muted"), "true");
    assert.equal(createMusic("audio/theme.m4a").muted, true);
  });
});

test("createMusic survives localStorage that throws and defaults to unmuted", async () => {
  const bad = { getItem: () => { throw new Error("denied"); }, setItem: () => { throw new Error("denied"); } };
  await withBrowser({ storage: bad }, () => {
    const music = createMusic("audio/missing.m4a");
    assert.equal(music.muted, false);
    assert.equal(music.toggleMute(), true);
  });
});

test("gesture listeners stay while the context is suspended and go once it is running", async () => {
  await withBrowser({}, async ({ ctxs, count, fire }) => {
    createMusic("audio/theme.m4a");
    assert.ok(count() >= 6);
    fire("touchend");
    await tick();
    assert.equal(ctxs.length, 1);
    assert.ok(ctxs[0].resumes >= 1);
    assert.ok(count() > 0, "still suspended: keep listening");
    ctxs[0].state = "running";
    fire("click");
    await tick();
    assert.equal(count(), 0, "running and playing: listeners removed");
    assert.equal(ctxs.length, 1, "context is created once");
  });
});

test("a rejected play() keeps listeners and retries on the next gesture", async () => {
  await withBrowser({ ctxState: "running", reject: true }, async ({ audios, count, fire }) => {
    createMusic("audio/theme.m4a");
    fire("pointerdown");
    await tick();
    fire("pointerup");
    await tick();
    assert.ok(count() > 0);
    assert.equal(audios.length, 1);
    assert.ok(audios[0].plays >= 2);
  });
});

test("becoming visible again resumes playback unless muted", async () => {
  await withBrowser({ ctxState: "running" }, async ({ ctxs, audios, fire, docListeners, doc }) => {
    const music = createMusic("audio/theme.m4a");
    fire("pointerdown");
    await tick();
    const plays = audios[0].plays, resumes = ctxs[0].resumes;
    docListeners.get("visibilitychange")();
    assert.equal(audios[0].plays, plays + 1);
    assert.ok(ctxs[0].resumes > resumes);
    music.toggleMute();
    const p2 = audios[0].plays;
    docListeners.get("visibilitychange")();
    assert.equal(audios[0].plays, p2);
    doc.visibilityState = "hidden";
    music.toggleMute();
  });
});

test("gain is written only when it changes, and duck depth is clamped", async () => {
  await withBrowser({}, async ({ ctxs, fire }) => {
    const music = createMusic("audio/theme.m4a");
    fire("pointerdown");
    await tick();
    const vals = ctxs[0].gains[0].gain.values;
    music.update(0.016);
    const n = vals.length;
    music.update(0.016); music.update(0.016);
    assert.equal(vals.length, n, "steady state writes nothing");
    music.duck(5, 0.25); // clamped to 1: full dip to silence
    music.update(0.001);
    assert.ok(vals.at(-1) < 0.01);
  });
});
