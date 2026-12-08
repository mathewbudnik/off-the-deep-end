// Synth placeholders for the Dispensary's sounds (design §9): WebAudio only, every one replaceable by a sample later.
// Each cue takes an absolute AudioContext time, so the whole opening is scheduled on the audio clock. Browser only;
// nothing runs at import.
const A = 220, NOTE = (semis) => A * 2 ** (semis / 12); // A3 root; stings in A minor
const STING_NOTES = { 1: [12], 2: [12, 19], 3: [12, 15, 19, 24], 4: [12, 16, 19, 24] }; // BSL-4 resolves to A major (C#)

// With `buses` (the helmet chain, src/sound/chain.js, on the same context) the machine joins the game's world: its impacts
// sound through the water and DOSE's speaker sits in the suit. Without them it plays dry, as it always has.
// `buses.level` trims what goes in so the machine keeps its old loudness through the game's effects gain (and its mute).
export function createDispenseAudio(ctx, buses = null) {
  const into = (bus) => { if (!bus) return null; const g = ctx.createGain(); g.gain.value = buses.level ?? 1; g.connect(bus); return g; };
  const water = into(buses?.water), suit = into(buses?.suit);
  const out = ctx.createDynamicsCompressor();
  out.threshold.value = -18; out.ratio.value = 4;
  const sfx = ctx.createGain(); sfx.gain.value = 0.9;
  sfx.connect(out); out.connect(ctx.destination);
  const music = ctx.createGain(); music.gain.value = 0.35; music.connect(ctx.destination);
  // DOSE's small speaker: 300 Hz - 4 kHz, and a bitcrusher for the voice that the station's health turns down.
  const speaker = ctx.createBiquadFilter(); speaker.type = "highpass"; speaker.frequency.value = 300;
  const speakerLp = ctx.createBiquadFilter(); speakerLp.type = "lowpass"; speakerLp.frequency.value = 4000;
  speaker.connect(speakerLp); speakerLp.connect(suit ?? sfx);
  const crushCurve = (bits) => { const n = 2 ** bits, c = new Float32Array(1024); for (let i = 0; i < 1024; i++) c[i] = Math.round((i / 511.5 - 1) * n / 2) / (n / 2); return c; };
  const crusher = ctx.createWaveShaper(); crusher.curve = crushCurve(8);
  const voiceBus = ctx.createGain(); voiceBus.gain.value = 0.7; voiceBus.connect(crusher); crusher.connect(speaker);
  let lowpassed = water;
  if (!lowpassed) { lowpassed = ctx.createBiquadFilter(); lowpassed.type = "lowpass"; lowpassed.frequency.value = 1200; lowpassed.connect(sfx); }
  // Impacts follow `route`: the water bus while an impact cue is scheduling (onWater), the dry effects bus otherwise.
  const impact = water ?? sfx;
  let route = sfx;
  const onWater = (fn) => (...args) => { route = impact; try { return fn(...args); } finally { route = sfx; } };

  const noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  { const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }

  const env = (g, t, a, peak, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
  function noise(t, dur, { type = "bandpass", f = 2000, q = 1, peak = 0.3, a = 0.002, to = null, dest = route } = {}) {
    const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; s.loop = true; fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
    if (to) fl.frequency.exponentialRampToValueAtTime(to, t + dur);
    env(g, t, a, peak, dur); s.connect(fl); fl.connect(g); g.connect(dest);
    s.start(t, Math.random()); s.stop(t + a + dur + 0.05);
  }
  function tone(t, f, dur, { type = "sine", peak = 0.3, a = 0.002, to = null, dest = route } = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    env(g, t, a, peak, dur); o.connect(g); g.connect(dest); o.start(t); o.stop(t + a + dur + 0.05);
  }

  const cues = {
    rattle(t, dur) { for (let x = 0; x < dur; x += 0.03 + Math.random() * 0.02) { noise(t + x, 0.02, { f: 1800 + Math.random() * 1200, q: 4, peak: 0.12 }); if (Math.random() < 0.3) tone(t + x, 1200 + Math.random() * 1200, 0.02, { type: "triangle", peak: 0.05 }); } },
    thunk(t) { // the same for every class (design §4 beat 2), with a little detune so it isn't mechanical
      const k = 2 ** ((Math.random() * 60 - 30) / 1200);
      tone(t, 120 * k, 0.2, { to: 45 * k, peak: 0.7 }); tone(t, 240 * k, 0.12, { to: 90 * k, peak: 0.25 }); noise(t, 0.012, { type: "lowpass", f: 1500, peak: 0.4 }); cues.ping(t);
    },
    crack(t, n = 0) { for (let i = 0; i < 4; i++) noise(t + i * 0.012, 0.01 + Math.random() * 0.01, { type: "highpass", f: 2500 + n * 600, peak: 0.35 }); tone(t, 3000, 0.005, { type: "square", peak: 0.1 }); },
    tell(t, cls) { cues.crack(t, 3); tone(t + 0.01, NOTE(STING_NOTES[cls][0]), 0.25, { type: "triangle", peak: 0.18 }); },
    burst(t, cls) {
      const big = 0.6 + cls * 0.1;
      noise(t, 0.015, { type: "lowpass", f: 12000, peak: big });
      const o = ctx.createOscillator(), sh = ctx.createWaveShaper(), g = ctx.createGain();
      const curve = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; curve[i] = Math.tanh(3 * x); }
      sh.curve = curve; o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(30, t + 0.3);
      env(g, t, 0.002, big, 0.3); o.connect(sh); sh.connect(g); g.connect(route); o.start(t); o.stop(t + 0.4);
      tone(t, 180, 0.25, { to: 60, peak: 0.3 }); // upper harmonic so phone speakers keep the weight
      noise(t + 0.01, 0.6, { type: "lowpass", f: 8000, to: 250, peak: 0.3 });
      for (let i = 0; i < 5 + cls * 2; i++) tone(t + 0.05 + Math.random() * 0.4, 1500 + Math.random() * 2500, 0.015, { type: "triangle", peak: 0.06 });
    },
    land(t, cls) { // rarity has weight here, once the class is public
      if (cls === 1) { noise(t, 0.08, { f: 900, q: 0.8, peak: 0.25 }); return; }
      if (cls === 2) { tone(t, 140, 0.15, { to: 70, peak: 0.45 }); tone(t, 1300, 0.12, { type: "triangle", peak: 0.12 }); tone(t, 1900, 0.09, { type: "triangle", peak: 0.08 }); return; }
      if (cls === 3) { noise(t, 0.3, { type: "highpass", f: 3000, to: 1500, peak: 0.25 }); tone(t, 110, 0.25, { to: 50, peak: 0.55 }); return; }
      tone(t, 70, 0.5, { to: 35, peak: 0.9 }); tone(t, 140, 0.35, { to: 60, peak: 0.4 }); noise(t, 0.04, { type: "lowpass", f: 2000, peak: 0.6 });
    },
    open(t, cls) {
      if (cls === 1) { for (let x = 0; x < 0.3; x += 0.008 + Math.random() * 0.017) noise(t + x, 0.005 + Math.random() * 0.01, { f: 2500 + Math.random() * 2500, q: 2, peak: 0.18 }); return; }
      if (cls === 2) { tone(t, 2200, 0.01, { type: "square", peak: 0.12 }); tone(t + 0.06, 2000, 0.01, { type: "square", peak: 0.12 }); tone(t + 0.14, 350, 0.04, { to: 900, peak: 0.35 }); noise(t + 0.14, 0.08, { f: 1200, peak: 0.2 }); return; }
      noise(t, 1.2, { type: "highpass", f: 3000, to: 1200, peak: 0.3, a: 0.02 }); tone(t, 60, 0.6, { peak: 0.2, a: 0.1 });
    },
    keycard(t) { noise(t, 0.25, { f: 3000, to: 1200, q: 3, peak: 0.15, a: 0.03 }); tone(t + 0.3, 1760, 0.06, { type: "square", peak: 0.08 }); tone(t + 0.42, 1760, 0.06, { type: "square", peak: 0.08 }); },
    bolt(t, last = false) { const f = last ? 220 : 300; for (const r of [1, 2.76, 5.4]) tone(t, f * r, last ? 0.3 : 0.18, { type: "triangle", peak: 0.12 / r }); tone(t, last ? 80 : 110, 0.15, { to: 50, peak: last ? 0.6 : 0.35 }); },
    sigh(t) { noise(t, 0.3, { type: "lowpass", f: 2500, to: 400, peak: 0.3, a: 0.05 }); },
    door(t) { tone(t, 55, 0.8, { to: 45, type: "sawtooth", peak: 0.08, a: 0.2 }); noise(t, 0.8, { f: 300, q: 6, peak: 0.08, a: 0.2 }); },
    sting(t, cls) {
      const notes = STING_NOTES[cls];
      notes.forEach((s, i) => tone(t + i * 0.06, NOTE(s), cls === 1 ? 0.3 : 0.6 + cls * 0.2, { type: cls >= 3 ? "triangle" : "sine", peak: 0.22 }));
      if (cls >= 3) notes.forEach((s) => tone(t + 0.2, NOTE(s - 12), 1.2, { type: "triangle", peak: 0.06, a: 0.15 }));
      if (cls === 4) tone(t, 55, 1.4, { to: 40, peak: 0.6 });
    },
    stutter(t) { for (let i = 0; i < 4; i++) tone(t + i * 0.05, 800 + Math.random() * 1600, 0.02, { type: "square", peak: 0.08 }); },
    tick(t) { tone(t, 2400, 0.015, { type: "triangle", peak: 0.08 }); },
    whoosh(t) { noise(t, 0.3, { f: 600, to: 3000, q: 1.5, peak: 0.25, a: 0.08 }); },
    suck(t) { noise(t, 0.12, { f: 2500, to: 400, q: 2, peak: 0.2, a: 0.02 }); noise(t + 0.16, 0.12, { f: 2500, to: 400, q: 2, peak: 0.2, a: 0.02 }); },
    // The machine's shared DNA (bible §8): one brass ping under every impact, latch and lamp, so it's all one machine.
    ping(t, peak = 0.06) { tone(t, 880, 0.18, { peak }); tone(t, 1320, 0.14, { peak: peak * 0.6 }); },
    logo(t, health = 1) { // the sonic logo: never pitch-randomised; it only rots with the station
      [72, 76, 79, 84].forEach((m, i) => {
        if (health < 0.35 && i === 3) return; // the last note drops out when the station is failing
        const f = 440 * 2 ** ((m - 69 + (1 - health) * (Math.random() - 0.5)) / 12), at = t + i * 0.12;
        tone(at, f, 0.3, { peak: 0.12, dest: speaker }); tone(at, f * 2, 0.2, { peak: 0.04, dest: speaker }); tone(at, f * 3, 0.12, { peak: 0.02, dest: speaker });
      });
    },
    crt(t) { tone(t, 60, 0.08, { peak: 0.3 }); tone(t + 0.05, 4200, 0.6, { peak: 0.01, a: 0.2 }); },
    detent(t, i = 0) { noise(t, 0.004, { type: "highpass", f: 2000 + i * 250, peak: 0.25 }); tone(t, 2600 + i * 200, 0.004, { type: "square", peak: 0.05 }); },
    clack(t) { tone(t, 140, 0.09, { to: 80, peak: 0.5 }); cues.detent(t, 2); cues.detent(t + 0.05, 4); cues.ping(t, 0.05); },
    spring(t) { tone(t, 300, 0.25, { to: 520, type: "triangle", peak: 0.05 }); cues.detent(t + 0.04, 0); },
    cover(t) { cues.spring(t); tone(t + 0.09, 220, 0.06, { to: 120, peak: 0.35 }); },
    cord(t) { for (let i = 0; i < 6; i++) cues.detent(t + i * 0.03, i); noise(t, 0.2, { f: 1200, to: 3000, q: 2, peak: 0.12 }); },
    tink(t) { tone(t, 2600, 0.15, { peak: 0.08 }); tone(t, 3900, 0.08, { peak: 0.03 }); },
    printer(t, dur = 0.25) { for (let x = 0; x < dur; x += dur / 30) noise(t + x, 0.003, { type: "highpass", f: 2800, peak: 0.12 }); },
    servo(t, dur = 0.12, up = true) { tone(t, up ? 110 : 160, dur, { to: up ? 160 : 110, type: "sawtooth", peak: 0.025, a: 0.01, dest: lowpassed }); },
    alarm(t) { tone(t, 880, 0.12, { to: 660, type: "sawtooth", peak: 0.15 }); tone(t + 0.13, 587, 0.12, { to: 440, type: "sawtooth", peak: 0.12 }); noise(t + 0.02, 0.1, { type: "lowpass", f: 1200, peak: 0.08 }); },
    rimshot(t) { tone(t, 880 * 2 ** (5 / 12), 0.12, { peak: 0.07 }); tone(t + 0.11, 880 * 2 ** (-2 / 12), 0.2, { peak: 0.07 }); },
  };

  for (const name of ["thunk", "crack", "burst", "land", "door"]) cues[name] = onWater(cues[name]);

  // DOSE's voice (bible §8, Celeste's method): a sawtooth through moving vowel formants, one syllable per 2 typed
  // characters, through a small speaker and a bitcrusher. health 1..0 rots it: fewer bits, wobble, dropouts, sagging ends.
  const VOWELS = [[700, 1220, 2600], [530, 1840, 2480], [300, 2200, 2960], [570, 840, 2410], [440, 1020, 2240]];
  const PITCH = { happy: 420, wink: 420, sparkle: 470, neutral: 400, sad: 330, worried: 350, suspicious: 380, alarmed: 460 };
  function voice(t, text, { mood = "neutral", health = 1, msPerChar = 40 } = {}) {
    crusher.curve = crushCurve(Math.round(4 + 4 * health));
    const syll = Math.max(1, Math.ceil(text.length / 2)), step = (msPerChar * 2) / 1000, base = PITCH[mood] ?? 400;
    const wide = mood === "sad" || mood === "worried" ? 1 : 2.5, end = text.trim().slice(-1);
    let lastVowel = -1;
    for (let i = 0; i < syll; i++) {
      const ch = text[i * 2] ?? " ";
      if (ch === " " && i < syll - 1) continue;
      if (Math.random() < (1 - health) * 0.15) continue; // dropouts
      const last = i === syll - 1, emph = !last && /[A-Z]/.test(ch) && i > 0;
      let semis = (Math.random() * 2 - 1) * wide + (emph ? 5 : 0) + (1 - health) * (Math.random() - 0.5) * 0.6;
      if (last) semis = end === "?" ? 6 : end === "!" ? 7 : -4 - (1 - health) * 3;
      let v = Math.floor(Math.random() * VOWELS.length); if (v === lastVowel) v = (v + 1) % VOWELS.length; lastVowel = v;
      const w = (VOWELS[(v + 1) % VOWELS.length]), at = t + i * step, len = (emph || last ? 0.09 : 0.06);
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sawtooth"; o.frequency.setValueAtTime(base * 2 ** (semis / 12), at);
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.5, at + 0.005); g.gain.setValueAtTime(0.5, at + len * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
      o.connect(g);
      VOWELS[v].forEach((f, k) => {
        const bp = ctx.createBiquadFilter(), fg = ctx.createGain();
        bp.type = "bandpass"; bp.Q.value = 6; bp.frequency.setValueAtTime(f, at); bp.frequency.linearRampToValueAtTime(w[k], at + len);
        fg.gain.value = [0.5, 0.25, 0.12][k]; g.connect(bp); bp.connect(fg); fg.connect(voiceBus);
      });
      o.start(at); o.stop(at + len + 0.02);
    }
    return syll * step;
  }
  // A faint mains hum while DOSE's screen is on (EVE's hum: presence). Returns stop().
  function hum() {
    const t = ctx.currentTime, g = ctx.createGain(); g.gain.value = 0; g.connect(sfx);
    const os = [60, 120].map((f, i) => { const o = ctx.createOscillator(); o.frequency.value = f; const og = ctx.createGain(); og.gain.value = i ? 0.006 : 0.012; o.connect(og); og.connect(g); o.start(t); return o; });
    g.gain.setTargetAtTime(1, t, 0.3);
    return { stop() { g.gain.setTargetAtTime(0, ctx.currentTime, 0.05); setTimeout(() => { os.forEach((o) => o.stop()); g.disconnect(); }, 300); } };
  }

  // The hold's live sounds: a pressure hiss and a Shepard riser that never peaks, both following pressure 0..1.
  function hold() {
    const t = ctx.currentTime, g = ctx.createGain(); g.gain.value = 0; g.connect(sfx);
    const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), hg = ctx.createGain();
    s.buffer = noiseBuf; s.loop = true; fl.type = "bandpass"; fl.Q.value = 1; fl.frequency.value = 600; hg.gain.value = 0.05;
    const trem = ctx.createOscillator(), tg = ctx.createGain(); trem.frequency.value = 7; tg.gain.value = 0.03; trem.connect(tg); tg.connect(hg.gain);
    s.connect(fl); fl.connect(hg); hg.connect(g); s.start(t); trem.start(t);
    const voices = [0, 1, 2, 3, 4].map((i) => { const o = ctx.createOscillator(), vg = ctx.createGain(); o.type = "sine"; o.connect(vg); vg.connect(g); o.start(t); return { o, vg, i }; });
    g.gain.setTargetAtTime(1, t, 0.03);
    return {
      set(p) { // p = pressure 0..1; the riser climbs an octave across the hold and its voices wrap, so it never tops out
        const now = ctx.currentTime;
        fl.frequency.setTargetAtTime(600 + p * 4400, now, 0.02);
        hg.gain.setTargetAtTime(0.05 + p * 0.3, now, 0.02);
        for (const v of voices) {
          const pos = (v.i + p * 1.5) % 5, f = 110 * 2 ** pos, bell = Math.exp(-((pos - 2.5) ** 2) / 1.5);
          v.o.frequency.setTargetAtTime(f, now, 0.02); v.vg.gain.setTargetAtTime(0.05 * bell * (0.4 + p), now, 0.02);
        }
      },
      stop() { const now = ctx.currentTime; g.gain.cancelScheduledValues(now); g.gain.setTargetAtTime(0, now, 0.015); setTimeout(() => { s.stop(); trem.stop(); voices.forEach((v) => v.o.stop()); g.disconnect(); }, 200); },
    };
  }

  // Ducks the music bus to `db` over `secs` from time t (the silence beat goes to about -30 dB).
  let musicBase = 0.35;
  function duck(t, db, secs = 0.05) { music.gain.setTargetAtTime(musicBase * 10 ** (db / 20), t, secs / 3); }

  // The player's volume settings (settings.js): effects and voice follow the effects slider, the machine's music the music slider.
  const setMix = ({ music: m = 1, sfx: f = 1 } = {}) => { sfx.gain.value = 0.9 * f; musicBase = 0.35 * m; music.gain.value = musicBase; };
  return { ...cues, voice, hum, hold, duck, music, setMix };
}

// Android/Chromium haptics (design §10). A no-op without navigator.vibrate, when muted, or under reduced motion.
export function createBuzz(enabled = () => true) {
  return (pattern) => { if (enabled() && typeof navigator !== "undefined" && navigator.vibrate) try { navigator.vibrate(pattern); } catch { /* unsupported */ } };
}
export const HAPTICS = {
  thunk: [12], tick: [9], crack: [10], detent: [8], clack: [18], flush: [10, 40, 10], burst: [35, 30, 20], fake: [10, 80, 10, 80, 30],
  land: { 1: null, 2: [15], 3: [15, 60, 15], 4: [20, 50, 20, 50, 40] },
};
