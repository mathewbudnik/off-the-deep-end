// Voice specs (src/sound/blocks.js) -> WebAudio nodes on the chain's buses. One envelope per voice: 0 at `at`,
// linear to `peak` by `at + attack`, exponential to silence by `at + dur` (a recorded clip holds its peak, then fades). Every node disconnects when its source ends.
// The cap keeps dense fights cheap and clean: sounding voices are never cut; past TEXTURE_CAP the bubbles and fizz
// (pri 0) are skipped; past MAX_VOICES the bodies (pri 1) are too; must-play voices (pri 2: hurt, heartbeat, cues, UI)
// still sound up to HARD_CAP. A sample voice plays its recorded clip from `textures` (src/sound/textures.js) when that clip
// has loaded, and its synth `fallback` voices when it has not.

export const MAX_VOICES = 48, HARD_CAP = 64, TEXTURE_CAP = 32;
const SILENT = 0.0001;

function noiseBuffer(ctx) {
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate), ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0, x = 1; i < d.length; i++) { x = (x * 16807) % 2147483647; d[i] = x / 1073741823.5 - 1; }
  return buf;
}

export function createRenderer(ctx, buses) {
  let noise = null, offset = 0;
  const r = {
    active: 0,
    textures: {},
    play(voices, start = ctx.currentTime) {
      for (const v of voices ?? []) {
        if (!v || !(v.peak > 0) || !(v.dur > 0)) continue;
        const pri = v.pri ?? 1;
        if (r.active >= HARD_CAP || (pri < 2 && r.active >= MAX_VOICES) || (pri < 1 && r.active >= TEXTURE_CAP)) continue;
        if (v.kind === "sample" && !r.textures[v.name]) { r.play(v.fallback, start); continue; }
        const bus = buses[v.bus] ?? buses.water;
        if (!bus) continue;
        try { voice(v, start, bus); } catch {}
      }
    },
  };

  function voice(v, start, bus) {
    const t0 = start + (v.at ?? 0), t1 = t0 + v.dur, attack = Math.min(v.attack ?? 0.003, v.dur * 0.5);
    if (v.kind === "noise") noise ??= noiseBuffer(ctx); // first, so an engine that cannot make one leaves no stray nodes
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, t0);
    env.gain.linearRampToValueAtTime(v.peak, t0 + attack);
    if (v.kind === "sample") { // a recording carries its own shape: hold it, then a short release
      const release = Math.min(0.08, v.dur * 0.3);
      env.gain.setValueAtTime(v.peak, Math.max(t0 + attack, t1 - release));
      env.gain.linearRampToValueAtTime(0, t1);
    } else env.gain.exponentialRampToValueAtTime(SILENT, t1);
    env.connect(bus);
    let src, mid = null;
    if (v.kind === "sample") {
      src = ctx.createBufferSource();
      src.buffer = r.textures[v.name];
      src.playbackRate.value = v.rate ?? 1;
      src.connect(env);
      src.start(t0);
    } else if (v.kind === "noise") {
      src = ctx.createBufferSource();
      src.buffer = noise; src.loop = true;
      mid = ctx.createBiquadFilter();
      mid.type = v.filter ?? "bandpass";
      mid.frequency.setValueAtTime(v.freq, t0);
      if (v.to) mid.frequency.exponentialRampToValueAtTime(v.to, t1);
      mid.Q.value = v.q ?? 1;
      src.connect(mid); mid.connect(env);
      offset = (offset + 0.37) % 0.9; // a different stretch of the buffer each time
      src.start(t0, offset);
    } else {
      src = ctx.createOscillator();
      src.type = v.wave ?? "sine";
      src.frequency.setValueAtTime(v.from, t0);
      if (v.to && v.to !== v.from) src.frequency.exponentialRampToValueAtTime(v.to, t1);
      try { if (v.detune) src.detune.value = v.detune; } catch {} // an older engine without detune just plays it in tune
      src.connect(env);
      src.start(t0);
    }
    src.stop(t1);
    r.active++;
    src.onended = () => {
      r.active = Math.max(0, r.active - 1);
      src.disconnect(); mid?.disconnect(); env.disconnect();
    };
  }
  return r;
}
