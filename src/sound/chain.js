// The helmet's three listening distances (docs/2026-12-06-sound-direction.md §1, §4):
//   suit:  inside the helmet, dry and bright: the only layer that keeps its top end.
//   water: around the diver, through a low-pass whose cutoff is the live "muffle" (0 open fight .. 1 death).
//   lab:   far and metal, through a room made from a generated impulse (no download); water sends a little into it.
// All three feed `out` (audio.js's effects gain, so mute and the effects slider act first), then a compressor so stacked
// blasts stay punchy without clipping. The music gets its own low-pass that only closes past a muffle of 0.2.
// Every node creation is guarded: a browser missing one just loses that colour and plays dry. Browser only at call time.

export const WATER_OPEN_HZ = 3200, WATER_CLOSED_HZ = 160;
export const MUSIC_OPEN_HZ = 20000, MUSIC_CLOSED_HZ = 400;
const ROOM_SEND = 0.18;
const clamp01 = (m) => Math.max(0, Math.min(1, Number.isFinite(m) ? m : 0));

// Exponential, so equal muffle steps sound like equal steps.
export function muffleCutoff(m) {
  return WATER_OPEN_HZ * (WATER_CLOSED_HZ / WATER_OPEN_HZ) ** clamp01(m);
}

export function musicCutoff(m) {
  const k = (clamp01(m) - 0.2) / 0.8;
  return k <= 0 ? MUSIC_OPEN_HZ : MUSIC_OPEN_HZ * (MUSIC_CLOSED_HZ / MUSIC_OPEN_HZ) ** k;
}

// A metal room: decaying noise shaped by a few inharmonic hull modes (ratios of a struck plate), -60 dB at `seconds`.
export function metalImpulse(sampleRate, seconds = 1.6, rng = Math.random) {
  const n = Math.max(1, Math.floor(sampleRate * seconds)), base = 180, ratios = [1, 2.76, 5.4, 8.93];
  const out = [new Float32Array(n), new Float32Array(n)];
  for (const ch of out) {
    const phase = ratios.map(() => rng() * Math.PI * 2);
    for (let i = 0; i < n; i++) {
      const t = i / sampleRate, decay = 10 ** (-3 * (t / seconds)); // 1 -> 0.001 (-60 dB)
      let modes = 0;
      for (let k = 0; k < ratios.length; k++) modes += Math.sin(2 * Math.PI * base * ratios[k] * t + phase[k]) / (k + 1);
      ch[i] = (rng() * 2 - 1) * decay * (0.55 + 0.45 * modes / 2.08);
    }
  }
  return out;
}

const tryMake = (fn) => { try { return fn() ?? null; } catch { return null; } };

function ramp(param, value, now, seconds) {
  if (!param) return;
  try {
    param.cancelScheduledValues?.(now);
    param.setValueAtTime(param.value, now);
    param.exponentialRampToValueAtTime(value, now + Math.max(0.01, seconds));
  } catch {}
}

export function createChain(ctx, out, music, rng = Math.random) {
  const suit = ctx.createGain(), water = ctx.createGain(), lab = ctx.createGain();
  suit.connect(out);

  const waterFilter = tryMake(() => ctx.createBiquadFilter());
  if (waterFilter) {
    waterFilter.type = "lowpass";
    waterFilter.frequency.value = muffleCutoff(0);
    waterFilter.Q.value = 0.7;
    water.connect(waterFilter); waterFilter.connect(out);
  } else water.connect(out);
  const send = ctx.createGain();
  send.gain.value = ROOM_SEND;
  water.connect(send); send.connect(lab);

  const room = tryMake(() => ctx.createConvolver());
  const impulse = room && tryMake(() => {
    const [l, r] = metalImpulse(ctx.sampleRate, 1.6, rng), buf = ctx.createBuffer(2, l.length, ctx.sampleRate);
    buf.getChannelData(0).set(l); buf.getChannelData(1).set(r);
    return buf;
  });
  if (room && impulse) { room.buffer = impulse; lab.connect(room); room.connect(out); } else lab.connect(out);

  const comp = tryMake(() => ctx.createDynamicsCompressor());
  if (comp) {
    try { comp.threshold.value = -14; comp.ratio.value = 6; comp.attack.value = 0.003; comp.release.value = 0.25; } catch {}
    out.disconnect(); out.connect(comp); comp.connect(ctx.destination);
  }

  const musicFilter = music && tryMake(() => ctx.createBiquadFilter());
  let musicIn = music;
  if (musicFilter) { musicFilter.type = "lowpass"; musicFilter.frequency.value = MUSIC_OPEN_HZ; musicFilter.connect(music); musicIn = musicFilter; }

  return {
    suit, water, lab, musicIn,
    muffle: 0,
    setMuffle(m, seconds = 0.4) {
      this.muffle = clamp01(m);
      const now = ctx.currentTime;
      if (waterFilter) ramp(waterFilter.frequency, muffleCutoff(this.muffle), now, seconds);
      if (musicFilter) ramp(musicFilter.frequency, musicCutoff(this.muffle), now, seconds);
    },
  };
}
