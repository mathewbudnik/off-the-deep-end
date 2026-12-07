import { test } from "node:test";
import assert from "node:assert/strict";
import * as audioModule from "../src/audio.js";
const { musicLevel, rampVolume, duckedLevel, createMusic, duck, playSfx } = audioModule;

test("moment cues: each starts once on its edge, the heartbeat repeats only at one heart", () => {
  const { soundCues, BEAT_SECONDS, CUE_PHRASES } = audioModule;
  const world = (o = {}) => ({ state: "fight", cue: null, enemies: [], player: { hp: 3, level: 1 }, ...o });
  const memo = {};
  assert.deepEqual(soundCues(memo, world(), 0), [], "a calm frame is silent; the first frame never fires level");
  const boss = { type: "boss", hp: 100, busy: true };
  assert.deepEqual(soundCues(memo, world({ enemies: [boss] }), 0.1), ["drum", "tell"], "a boss up starts its drum");
  assert.deepEqual(soundCues(memo, world({ enemies: [boss] }), 0.2), [], "held, not repeated");
  assert.deepEqual(soundCues(memo, world({ player: { hp: 3, level: 2 } }), 0.3), ["level"]);
  const clear = world({ state: "cue", cue: { kind: "clear" }, player: { hp: 3, level: 2 } });
  assert.deepEqual(soundCues(memo, clear, 0.4), ["clear"]);
  assert.deepEqual(soundCues(memo, clear, 0.5), []);
  const low = world({ player: { hp: 1, level: 2 } });
  assert.deepEqual(soundCues(memo, low, 1), ["beat"]);
  assert.deepEqual(soundCues(memo, low, 1 + BEAT_SECONDS / 2), []);
  assert.deepEqual(soundCues(memo, low, 1 + BEAT_SECONDS + 0.01), ["beat"]);
  for (const k of ["clear", "tell", "level", "beat"]) assert.ok(CUE_PHRASES[k]?.length, k);
});

test("the heartbeat thumps in step with the red last-heart pulse", async () => {
  const { BEAT_HZ } = await import("../src/render/draw.js");
  assert.equal(audioModule.BEAT_SECONDS, 1 / BEAT_HZ);
});

test("audio.js imports cleanly in Node without touching DOM or AudioContext", () => {
  assert.equal(typeof musicLevel, "function");
  assert.equal(typeof rampVolume, "function");
  assert.equal(typeof duckedLevel, "function");
  assert.equal(typeof createMusic, "function");
  assert.equal(typeof duck, "function");
  assert.equal(typeof playSfx, "function");
  assert.equal(typeof audioModule.playReelTick, "function");
  assert.doesNotThrow(() => audioModule.playReelTick());
  assert.equal(typeof audioModule.playReelLock, "function");
  assert.doesNotThrow(() => audioModule.playReelLock());
});

test("musicLevel sits under the effects: MUSIC_MENU on menus, quieter MUSIC_FIGHT in a run", () => {
  const menus = ["lab", "shop", "final", "finalChoice", "reward", "result", "locked"];
  for (const st of menus) {
    assert.equal(musicLevel(st), audioModule.MUSIC_MENU, `State ${st}`);
  }

  assert.equal(musicLevel("fight"), audioModule.MUSIC_FIGHT);
  assert.equal(musicLevel("endless"), audioModule.MUSIC_FIGHT);
  assert.ok(audioModule.MUSIC_FIGHT < audioModule.MUSIC_MENU && audioModule.MUSIC_MENU <= 0.5, "music never at full volume");
  assert.ok(audioModule.SFX_GAIN > 1, "effects bus boosted");
  assert.doesNotThrow(() => audioModule.playBoom());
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
  class FakeParam {
    constructor(value = 1) { this.value = value; this.values = []; this.events = []; }
    setValueAtTime(value, time) {
      this.values.push(value);
      this.events.push({ type: "set", value, time });
      this.value = value;
    }
    linearRampToValueAtTime(value, time) { this.events.push({ type: "linear", value, time }); }
    exponentialRampToValueAtTime(value, time) { this.events.push({ type: "exp", value, time }); }
  }
  class FakeNode {
    constructor() { this.connections = []; this.disconnects = 0; }
    connect(node) { this.connections.push(node); }
    disconnect() { this.connections = []; this.disconnects++; }
  }
  class FakeSource extends FakeNode {
    constructor() { super(); this.frequency = new FakeParam(440); this.starts = []; this.stops = []; }
    start(time) { this.starts.push(time); }
    stop(time) { this.stops.push(time); }
  }
  class FakeCtx {
    constructor() {
      this.state = opts.ctxState || "suspended"; this.currentTime = 0; this.destination = {}; this.resumes = 0; this.gains = []; this.oscillators = []; this.buffers = []; ctxs.push(this);
    }
    createGain() { const g = new FakeNode(); g.gain = new FakeParam(); this.gains.push(g); return g; }
    createOscillator() { const s = new FakeSource(); this.oscillators.push(s); return s; }
    createBufferSource() { const s = new FakeSource(); this.buffers.push(s); return s; }
    decodeAudioData() { return opts.decode ? Promise.resolve({ duration: 1 }) : Promise.reject(new Error("cannot decode")); }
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
  return Promise.resolve().then(() => fn({ ctxs, audios, store, count, fire, doc, docListeners })).finally(() => {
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


test("reel tick creates no context or element before a gesture, even on a new active instance", async () => {
  await withBrowser({}, ({ ctxs, audios }) => {
    const first = createMusic();
    first.playReelTick();
    audioModule.playReelTick(1, true);
    createMusic();
    audioModule.playReelTick();
    assert.equal(ctxs.length, 0);
    assert.equal(audios.length, 0);
  });
});

test("reel pitch rises with clamped progress and the lock is higher and longer", async () => {
  await withBrowser({ ctxState: "running" }, async ({ ctxs, fire }) => {
    const music = createMusic();
    fire("pointerdown");
    await tick();
    const ctx = ctxs[0];
    ctx.currentTime = 3;
    audioModule.playReelTick();
    for (const progress of [-2, 0.5, 1, 2]) music.playReelTick(progress);
    music.playReelTick(0, true);
    const frequencies = ctx.oscillators.map((s) => s.frequency.events[0].value);
    assert.deepEqual(frequencies.slice(0, 5), [330, 330, 605, 880, 880]);
    assert.ok(frequencies[5] > 880, "even the lowest-progress lock exceeds the highest tick");
    const durations = ctx.oscillators.map((s) => s.stops[0] - s.starts[0]);
    assert.ok(durations[5] > durations[4]);
    for (const duration of durations) assert.ok(duration > 0 && duration <= 0.1);
    assert.equal(ctxs.length, 1);
  });
});

test("reel cues use a bounded attack/release envelope on the SFX bus and clean up on ended", async () => {
  await withBrowser({ ctxState: "running" }, async ({ ctxs, fire }) => {
    createMusic();
    fire("click");
    await tick();
    const ctx = ctxs[0];
    ctx.currentTime = 4;
    for (const locked of [false, true]) {
      audioModule.playReelTick(0.5, locked);
      const source = ctx.oscillators.at(-1);
      const envelope = source.connections[0];
      assert.equal(source.starts.length, 1);
      assert.deepEqual(source.starts, [4]);
      assert.equal(source.stops.length, 1);
      assert.deepEqual(envelope.connections, [ctx.gains[1]]);
      assert.deepEqual(ctx.gains[1].connections, [ctx.destination]);
      const events = envelope.gain.events;
      assert.equal(events[0].type, "set");
      assert.equal(events[0].value, 0);
      assert.equal(events[0].time, 4);
      const attack = events[1], release = events.at(-1);
      assert.equal(attack.type, "linear");
      assert.ok(attack.value > 0 && attack.value <= 0.06);
      assert.ok(attack.time > 4 && attack.time <= 4.01);
      assert.equal(release.type, "linear");
      assert.equal(release.value, 0);
      assert.ok(release.time > attack.time);
      assert.equal(release.time, source.stops[0]);
      for (const event of events) {
        assert.ok(event.value >= 0 && event.value <= 0.06);
        assert.ok(event.time >= 4 && event.time <= 4.1);
      }
      assert.equal(source.disconnects, 0);
      assert.equal(envelope.disconnects, 0);
      source.onended();
      assert.equal(source.disconnects, 1);
      assert.equal(envelope.disconnects, 1);
      assert.deepEqual(source.connections, []);
      assert.deepEqual(envelope.connections, []);
    }
  });
});

test("suspended contexts and unsuccessful gesture unlocks create no reel nodes or resume attempts", async () => {
  for (const opts of [{}, { ctxState: "running", reject: true }]) {
    await withBrowser(opts, async ({ ctxs, fire }) => {
      const music = createMusic();
      fire("click");
      await tick();
      const ctx = ctxs[0], resumes = ctx.resumes, gains = ctx.gains.length; // the buses (music, effects, the helmet's) are built
      music.playReelTick(1, true);
      audioModule.playReelTick();
      assert.equal(ctx.gains.length, gains, "no reel envelope");
      assert.equal(ctx.oscillators.length, 0);
      assert.equal(ctx.resumes, resumes);
    });
  }
  await withBrowser({ ctxState: "running" }, async ({ ctxs, fire }) => {
    createMusic();
    fire("click");
    await tick();
    const ctx = ctxs[0], resumes = ctx.resumes;
    ctx.state = "suspended";
    audioModule.playReelTick();
    assert.equal(ctx.oscillators.length, 0);
    assert.equal(ctx.resumes, resumes);
  });
});

test("mute immediately silences active reel and buffer SFX and blocks new sources", async () => {
  await withBrowser({ ctxState: "running" }, async ({ ctxs, fire }) => {
    const music = createMusic();
    fire("click");
    await tick();
    const ctx = ctxs[0], bus = ctx.gains[1], buffer = {}, gains = ctx.gains.length;
    audioModule.playReelTick();
    playSfx(buffer);
    assert.equal(ctx.buffers[0].buffer, buffer);
    assert.deepEqual(ctx.buffers[0].starts, [0]);
    assert.deepEqual(ctx.buffers[0].connections, [bus]);
    assert.deepEqual(ctx.oscillators[0].connections[0].connections, [bus]);
    assert.equal(bus.gain.values.at(-1), audioModule.SFX_GAIN);
    // Muting must still update SFX when ducking already made the music silent.
    music.duck(1, 0.25);
    music.update(0);
    ctx.currentTime = 0.01;
    assert.equal(music.toggleMute(), true);
    assert.deepEqual(bus.gain.events.at(-1), { type: "set", value: 0, time: 0.01 });
    audioModule.playReelTick(1, true);
    music.playReelTick();
    playSfx(buffer);
    music.playSfx(buffer);
    assert.equal(ctx.oscillators.length, 1);
    assert.equal(ctx.gains.length, gains + 1, "only the first reel envelope");
    assert.equal(ctx.buffers.length, 1);
    music.update(0.3);
    assert.equal(bus.gain.values.at(-1), 0);
    music.toggleMute();
    assert.equal(bus.gain.values.at(-1), audioModule.SFX_GAIN);
    audioModule.playReelTick();
    playSfx(buffer);
    assert.equal(ctx.oscillators.length, 2);
    assert.equal(ctx.buffers.length, 2);
    playSfx();
    assert.equal(ctx.buffers.length, 2, "bufferless playSfx stays a no-op");
  });
});

test("persisted mute initializes the SFX bus silent and prevents reel and buffer sources", async () => {
  await withBrowser({ ctxState: "running", storage: { getItem: () => "true" } }, async ({ ctxs, fire }) => {
    createMusic();
    fire("click");
    await tick();
    audioModule.playReelTick(1, true);
    playSfx({});
    assert.equal(ctxs[0].gains[1].gain.values.at(-1), 0);
    assert.equal(ctxs[0].oscillators.length, 0);
    assert.equal(ctxs[0].buffers.length, 0);
  });
});

test("reel cues leave music gain, state ramp, and duck recovery unchanged", async () => {
  await withBrowser({ ctxState: "running" }, async ({ ctxs, audios, fire }) => {
    const music = createMusic();
    fire("click");
    await tick();
    const gain = ctxs[0].gains[0].gain;
    const F = audioModule.MUSIC_FIGHT;
    music.setState("fight");
    music.update(0.3);
    assert.equal(gain.values.at(-1), F);
    music.duck(0.5, 0.25);
    music.update(0);
    assert.ok(Math.abs(gain.values.at(-1) - F * 0.5) < 1e-9);
    const events = [...gain.events], volume = audios[0].volume;
    audioModule.playReelTick(1);
    audioModule.playReelTick(1, true);
    assert.deepEqual(gain.events, events);
    assert.equal(audios[0].volume, volume);
    music.update(0.125);
    assert.ok(Math.abs(gain.values.at(-1) - F * 0.75) < 1e-9);
    music.update(0.125);
    assert.equal(gain.values.at(-1), F);
  });
});

test("reel lock is silent before a gesture and creates no context", async () => {
  await withBrowser({}, ({ ctxs, audios }) => {
    createMusic().playReelLock(0);
    audioModule.playReelLock(2);
    assert.equal(ctxs.length, 0);
    assert.equal(audios.length, 0);
  });
});

test("reel lock plays a falling thud under a chime that rises with each lock index", async () => {
  await withBrowser({ ctxState: "running" }, async ({ ctxs, fire }) => {
    createMusic();
    fire("pointerdown");
    await tick();
    const ctx = ctxs[0];
    ctx.currentTime = 2;
    for (const i of [0, 1, 2]) audioModule.playReelLock(i);
    assert.equal(ctx.oscillators.length, 6);
    const thuds = ctx.oscillators.filter((_, i) => i % 2 === 0), chimes = ctx.oscillators.filter((_, i) => i % 2 === 1);
    for (const t of thuds) {
      assert.equal(t.frequency.events[1].type, "exp");
      assert.ok(t.frequency.events[1].value < t.frequency.events[0].value, "thud falls in pitch");
    }
    const pitches = chimes.map((c) => c.frequency.events[0].value);
    assert.ok(pitches[0] < pitches[1] && pitches[1] < pitches[2], "each lock chimes higher than the last");
    assert.ok(pitches[0] > 880 - 1e-9 && thuds[0].frequency.events[0].value < 330, "chime above the reel ticks, thud below them");
    for (const s of ctx.oscillators) {
      assert.deepEqual(s.starts, [2]);
      assert.ok(s.stops[0] - 2 > 0 && s.stops[0] - 2 <= 0.25);
      const env = s.connections[0];
      assert.deepEqual(env.connections, [ctx.gains[1]]);
      assert.equal(env.gain.events.at(-1).value, 0, "envelope releases to silence");
      s.onended();
      assert.equal(s.disconnects, 1);
      assert.equal(env.disconnects, 1);
    }
  });
});

test("soundThrottle is false within 50 ms and true after it; hit, kill and crit no-op without a context", () => {
  assert.equal(audioModule.soundThrottle(1, 1.049), false);
  assert.equal(audioModule.soundThrottle(1, 1.05), true);
  assert.equal(audioModule.soundThrottle(-Infinity, 0), true);
  for (const fn of [audioModule.playHit, audioModule.playKill, audioModule.playCrit, audioModule.playHurt]) assert.doesNotThrow(() => fn());
});

test("playPropBreak and playWord synthesize appropriate cues and survive no-context", async () => {
  assert.doesNotThrow(() => audioModule.playPropBreak("plate"));
  assert.doesNotThrow(() => audioModule.playPropBreak("crystal"));
  assert.doesNotThrow(() => audioModule.playWord("strong"));
  assert.doesNotThrow(() => audioModule.playWord("resist"));

  await withBrowser({ ctxState: "running" }, async ({ ctxs, fire }) => {
    createMusic();
    fire("pointerdown");
    await tick();
    const ctx = ctxs[0];
    const initialOscs = ctx.oscillators.length;

    // Prop breaks
    audioModule.playPropBreak("plate");
    assert.equal(ctx.oscillators.length, initialOscs + 1);
    assert.equal(ctx.oscillators.at(-1).type, "sawtooth");

    audioModule.playPropBreak("crystal");
    assert.equal(ctx.oscillators.length, initialOscs + 2);
    assert.equal(ctx.oscillators.at(-1).type, "triangle");

    // Deduction words: strong has 2 notes (chime phrase), resist has 1
    audioModule.playWord("strong");
    assert.equal(ctx.oscillators.length, initialOscs + 4);

    audioModule.playWord("resist");
    assert.equal(ctx.oscillators.length, initialOscs + 5);
    assert.equal(ctx.oscillators.at(-1).type, "square");
  });
});

test("music: every boss draws one of the three boss songs by day, its last layer plays Final Assault, endless has its own, death its own", () => {
  const { musicTrack, bossTrackFor, MUSIC_THEME, MUSIC_DIVE, MUSIC_ENDLESS, MUSIC_DEATH, MUSIC_VICTORY, BOSS_TRACKS, BOSS_FINAL_TRACK, BOSS_ENDLESS_TRACK } = audioModule;
  const boss = (strainId, phaseIndex = 0, hp = 100) => ({ type: "boss", hp, boss: { strainId, phaseIndex } });
  const world = (enemies, endless = false) => ({ endless, enemies: [{ type: "swarmer", hp: 5 }, ...enemies] });
  assert.equal(musicTrack("fight", world([])), MUSIC_DIVE, "no boss: the dive track");
  const songs = Object.values(BOSS_TRACKS), drawn = new Set();
  for (const s of ["sentinel", "hive_mother", "prism_core", "dread_maw", "pyroclast", "vector", "rime_stalker"]) {
    assert.equal(musicTrack("fight", world([boss(s)])), bossTrackFor(undefined, s));
    for (let d = 1; d <= 28; d++) { const t = bossTrackFor(`2026-11-${String(d).padStart(2, "0")}`, s); assert.ok(songs.includes(t), s); assert.equal(t, bossTrackFor(`2026-11-${String(d).padStart(2, "0")}`, s)); drawn.add(t); }
  }
  assert.equal(drawn.size, songs.length, "all three songs get played");
  assert.equal(musicTrack("fight", world([boss("hive_mother", 1)])), bossTrackFor(undefined, "hive_mother"), "layer 2 keeps the fight's song");
  assert.equal(musicTrack("fight", world([boss("hive_mother", 2)])), BOSS_FINAL_TRACK, "the last layer");
  assert.equal(musicTrack("endless", world([boss("dread_maw", 2)], true)), BOSS_ENDLESS_TRACK, "endless bosses share one track");
  assert.equal(musicTrack("pick", world([boss("sentinel")])), bossTrackFor(undefined, "sentinel"), "a pick mid-boss keeps the boss music");
  assert.equal(musicTrack("fight", world([boss("sentinel", 2, 0)])), MUSIC_DIVE, "a dead boss (the kill beat, music ducked out): back to the dive track");
  assert.equal(musicTrack("result", world([boss("sentinel")])), MUSIC_THEME, "the result screen never plays boss music");
  assert.equal(musicTrack("briefing", null), audioModule.MUSIC_LAB, "home plays the lab theme");
  assert.equal(musicTrack("endless", world([], true)), MUSIC_ENDLESS, "endless between bosses");
  assert.equal(musicTrack("reward", world([], true)), MUSIC_ENDLESS, "the endless reward pick stays in the abyss");
  assert.equal(musicTrack("dying", world([boss("sentinel")])), MUSIC_DEATH, "death wins over the boss");
  assert.equal(musicTrack("result", { ...world([], true), state: "dead" }), MUSIC_DEATH, "the autopsy after a death");
  assert.equal(musicTrack("finalChoice", { ...world([]), state: "finalClear" }), MUSIC_VICTORY, "the depth-6 boss falls: the Continue choice");
  assert.equal(musicTrack("result", { ...world([]), state: "finalClear" }), MUSIC_VICTORY, "surfacing after the clear");
  assert.equal(musicTrack("finalChoice", { ...world([], true), state: "bossClear" }), MUSIC_ENDLESS, "an endless boss down stays in the abyss");
  assert.equal(musicTrack("locked", { ...world([]), state: "finalClear" }), audioModule.MUSIC_LAB, "coming back to a spent day plays the lab theme");
});

test("music: one dive track plays from floor 1 through every pause and pick until a boss is up", () => {
  const { musicTrack, bossTrackFor, MUSIC_DIVE, MUSIC_THEME, MUSIC_ENDLESS, MUSIC_DEATH } = audioModule;
  assert.equal(MUSIC_DIVE, "audio/dive.m4a");
  const world = (tier, enemies = [], endless = false) => ({ tier, endless, enemies: [{ type: "swarmer", hp: 5 }, ...enemies] });
  for (const t of [1, 2, 3, 4, 5, 6]) for (const s of ["fight", "pick", "reel"]) {
    assert.equal(musicTrack(s, world(t)), MUSIC_DIVE, `depth ${t} ${s}: the same track, so setTrack never restarts it`);
  }
  assert.equal(musicTrack("fight", world(6, [{ type: "boss", hp: 100, boss: { strainId: "sentinel", phaseIndex: 0 } }])), bossTrackFor(undefined, "sentinel"), "the boss takes over");
  assert.equal(musicTrack("result", world(4)), MUSIC_THEME, "surfacing early: the theme");
  assert.equal(musicTrack("dying", world(4)), MUSIC_DEATH);
  assert.equal(musicTrack("endless", world(8, [], true)), MUSIC_ENDLESS, "endless keeps the abyss");
  assert.equal(audioModule.DEPTH_TRACKS, undefined, "the per-depth tracks are retired");
});

test("setTrack fades the music out, swaps the source at silence and fades back in", async () => {
  await withBrowser({ ctxState: "running" }, async ({ audios, fire }) => {
    const music = createMusic("audio/theme.m4a");
    fire("pointerdown");
    await tick();
    music.setState("fight");
    for (let i = 0; i < 60; i++) music.update(1 / 60);
    const plays = audios[0].plays;
    music.setTrack("audio/boss-sentinel.m4a");
    music.update(0.02);
    assert.equal(audios[0].src, "audio/theme.m4a", "the old track keeps playing while it fades");
    for (let i = 0; i < 30; i++) music.update(1 / 60);
    assert.equal(audios[0].src, "audio/boss-sentinel.m4a");
    assert.equal(music.track, "audio/boss-sentinel.m4a");
    assert.equal(audios[0].plays, plays + 1, "the new track starts playing");
    music.setTrack("audio/boss-sentinel.m4a");
    for (let i = 0; i < 30; i++) music.update(1 / 60);
    assert.equal(audios[0].plays, plays + 1, "asking for the current track changes nothing");
  });
});

test("a track chosen before the first gesture is the one that starts", async () => {
  await withBrowser({ ctxState: "running" }, async ({ audios, fire }) => {
    const music = createMusic("audio/theme.m4a");
    music.setTrack("audio/boss-final.m4a");
    music.update(1);
    fire("pointerdown");
    await tick();
    assert.equal(audios[0].src, "audio/boss-final.m4a");
  });
});

test("reward cues play the dry lab phrases, never the jingle stings (Mathew 2026-11-09: cheesy)", async () => {
  const { STINGS, CUE_PHRASES } = audioModule;
  assert.deepEqual(STINGS, {}, "no jingle is loaded");
  const realFetch = globalThis.fetch, asked = [];
  globalThis.fetch = async (url) => { asked.push(url); return { ok: true, arrayBuffer: async () => new ArrayBuffer(8) }; };
  try {
    await withBrowser({ ctxState: "running", decode: true }, async ({ ctxs, fire }) => {
      const music = createMusic("audio/theme.m4a");
      fire("pointerdown");
      await tick(); await tick();
      assert.ok(!asked.some((u) => /sting/.test(u)), "no sting is fetched");
      for (const cue of ["clear", "pick", "level"]) {
        const before = ctxs[0].oscillators.length;
        music.playCue(cue);
        assert.equal(ctxs[0].oscillators.length - before, CUE_PHRASES[cue].length, `${cue} plays its phrase`);
      }
      assert.equal(ctxs[0].buffers.length, 0, "and no sampled sting");
    });
  } finally { globalThis.fetch = realFetch; }
  for (const cue of ["clear", "pick", "level"]) assert.ok(CUE_PHRASES[cue].every((v) => Math.max(v.from, v.to) < 2000 && v.peak <= 0.12), `${cue} stays low and quiet`);
});

test("the code drum stands in for boss music only until a boss track plays (SND-3)", async () => {
  const { BOSS_TRACKS, BOSS_FINAL_TRACK, BOSS_ENDLESS_TRACK, MUSIC_THEME } = audioModule;
  await withBrowser({ ctxState: "running" }, async ({ ctxs, fire }) => {
    const music = createMusic(MUSIC_THEME);
    fire("pointerdown");
    await tick();
    const oscs = () => ctxs[0].oscillators.length;
    let n = oscs();
    music.playCue("drum");
    assert.equal(oscs(), n + 2, "on the theme the drum's two hits play");
    for (const t of [BOSS_TRACKS.sentinel, BOSS_FINAL_TRACK, BOSS_ENDLESS_TRACK]) {
      music.setTrack(t);
      for (let i = 0; i < 60; i++) music.update(1 / 60);
      assert.equal(music.track, t);
      n = oscs();
      music.playCue("drum");
      assert.equal(oscs(), n, `${t} carries the boss, so the drum is silent`);
      music.playCue("tell");
      assert.ok(oscs() > n, "other cues still play over a boss track");
    }
  });
});

test("music: home, the lab and a spent day play Deep Sonar; a run plays the dive track", () => {
  const { musicTrack, MUSIC_LAB, MUSIC_THEME } = audioModule;
  assert.equal(MUSIC_LAB, "audio/lab.m4a");
  for (const s of ["briefing", "lab", "locked"]) assert.equal(musicTrack(s, null), MUSIC_LAB, s);
  assert.equal(musicTrack("lab", { tier: 1, endless: false, enemies: [] }), MUSIC_LAB, "a world left over from yesterday changes nothing");
  assert.equal(musicTrack("fight", { tier: 1, endless: false, enemies: [] }), audioModule.MUSIC_DIVE, "depth 1 dives");
  assert.equal(musicTrack("result", { tier: 2, endless: false, enemies: [] }), MUSIC_THEME, "surfacing early");
});

test("the Bloodrush cut rises a step per chain link and stops climbing at the longest chain", () => {
  const { rushCutPitch, RUSH_PITCH_STEP, RUSH_PITCH_TOP } = audioModule;
  assert.ok(rushCutPitch(1) > rushCutPitch(0));
  assert.ok(Math.abs(rushCutPitch(1) / rushCutPitch(0) - 2 ** (RUSH_PITCH_STEP / 12)) < 1e-9);
  assert.equal(rushCutPitch(RUSH_PITCH_TOP + 4), rushCutPitch(RUSH_PITCH_TOP));
  assert.equal(rushCutPitch(undefined), rushCutPitch(0));
  assert.doesNotThrow(() => audioModule.playRushCut(3)); // no context in Node: a no-op
});

test("the helmet recipes stay silent when muted, before a gesture and while suspended; the effects slider silences every bus", async () => {
  const play = () => { audioModule.playBoom(); audioModule.playHurt(); audioModule.playHit(); audioModule.playCrit(); audioModule.playKill("eel"); audioModule.playShoot("dart"); };
  const sources = (ctx) => ctx.oscillators.length + ctx.buffers.length;
  await withBrowser({ ctxState: "running" }, async ({ ctxs }) => { createMusic(); play(); assert.equal(ctxs.length, 0, "no context before a gesture"); });
  await withBrowser({}, async ({ ctxs, fire }) => { createMusic(); fire("click"); await tick(); play(); assert.equal(sources(ctxs[0]), 0, "suspended"); });
  await withBrowser({ ctxState: "running", storage: { getItem: () => "true" } }, async ({ ctxs, fire }) => {
    createMusic(); fire("click"); await tick(); play(); assert.equal(sources(ctxs[0]), 0, "persisted mute");
  });
  await withBrowser({ ctxState: "running" }, async ({ ctxs, fire }) => {
    const music = createMusic(); fire("click"); await tick();
    const ctx = ctxs[0];
    play();
    assert.ok(sources(ctx) > 0, "plays when unmuted");
    const before = sources(ctx);
    music.toggleMute(); ctx.currentTime = 1; play();
    assert.equal(sources(ctx), before, "live mute");
    music.toggleMute();
    music.setMix({ sfx: 0 });
    assert.equal(ctx.gains[1].gain.values.at(-1), 0, "every bus feeds the effects gain, now silent");
    const reaches = (node, target, seen = new Set()) => node === target || (!!node?.connections && !seen.has(node) && (seen.add(node), node.connections.some((n) => reaches(n, target, seen))));
    for (const o of ctx.oscillators) assert.ok(reaches(o, ctx.gains[1]), "every voice goes through the effects gain");
  });
});
