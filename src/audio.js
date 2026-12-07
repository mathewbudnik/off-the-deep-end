// Background music and sound mixing (SDD music brief approved 2026-10-25).
// Pure helpers for level, ramping and ducking are tested in Node.
// DOM, HTMLAudioElement and AudioContext are touched only lazily in the browser on user gestures.

import { createChain } from "./sound/chain.js";
import { createRenderer } from "./sound/render.js";
import { RECIPES } from "./sound/recipes.js";

const STORAGE_KEY = "dailylab:muted";

// Mix (Mathew, 2026-10-28: the theme ate every sound effect): music sits well under the effects, quieter still in a fight.
export const PISTOL_SOUND_GAP = 0.07; // the burst pistol's rounds sound at most ~14 times a second (it fires 20+, more with fire-rate items)
export const MUSIC_MENU = 0.45, MUSIC_FIGHT = 0.18, SFX_GAIN = 2.5;
export function musicLevel(state) {
  return (state === "fight" || state === "endless") ? MUSIC_FIGHT : MUSIC_MENU;
}

export function rampVolume(current, target, dt, seconds = 0.6) {
  if (dt <= 0) return current;
  if (seconds <= 0) return target;
  const step = dt / seconds;
  if (current < target) return Math.min(target, current + step);
  if (current > target) return Math.max(target, current - step);
  return target;
}

export function duckedLevel(base, duckT, depth = 0.5, seconds = 0.25) {
  if (seconds <= 0 || duckT >= seconds) return base;
  const t = Math.max(0, duckT);
  const frac = t / seconds;
  const mult = (1 - depth) + depth * frac;
  return base * mult;
}

// Suno tracks (Mathew 2026-11-04): each boss strain has its own fight track, its last layer switches to Final Assault,
// and endless bosses share Devour of Gods. Endless between bosses plays the abyss track; dying and the autopsy after a death
// play Underwater Aftermath; beating the depth-6 boss (the Continue choice, and the result if you surface) plays Sunlit Breakbeat.
// A run's floors play one dive track, Deep Sea Wonder (Mathew 2026-11-07: floors are ~25 s, too short for a track each), from floor 1
// through every clear, pick and reel without restarting, until a boss is up. Home, the lab and a spent day play Deep Sonar.
// Everything else plays the theme.
export const MUSIC_LAB = "audio/lab.m4a", MUSIC_DIVE = "audio/dive.m4a";
const MENU_STATES = new Set(["briefing", "lab", "locked"]);
export const MUSIC_THEME = "audio/theme.m4a", MUSIC_ENDLESS = "audio/endless.m4a", MUSIC_DEATH = "audio/death.m4a", MUSIC_VICTORY = "audio/victory.m4a";
export const BOSS_TRACKS = { sentinel: "audio/boss-sentinel.m4a", hive_mother: "audio/boss-hive-mother.m4a", prism_core: "audio/boss-prism-core.m4a" };
export const BOSS_FINAL_TRACK = "audio/boss-final.m4a", BOSS_ENDLESS_TRACK = "audio/boss-endless.m4a";
const BOSS_TRACK_SET = new Set([...Object.values(BOSS_TRACKS), BOSS_FINAL_TRACK, BOSS_ENDLESS_TRACK]);
const BOSS_MUSIC_STATES = new Set(["fight", "endless", "pick"]), DIVE_STATES = new Set(["fight", "pick", "reel", "door"]);
// Three boss songs shared by seven bosses: the day and the strain pick one, so a fight keeps its song and tomorrow's may differ. Not a sim file: no rngFor.
const BOSS_SONGS = Object.values(BOSS_TRACKS);
export function bossTrackFor(key = "", strain = "") {
  let h = 0;
  for (const ch of `${key}:${strain}`) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return BOSS_SONGS[h % BOSS_SONGS.length];
}
export function musicTrack(gameState, world) {
  if (gameState === "dying" || (gameState === "result" && world?.state === "dead")) return MUSIC_DEATH;
  if (world?.state === "finalClear" && (gameState === "finalChoice" || gameState === "result")) return MUSIC_VICTORY;
  if (MENU_STATES.has(gameState)) return MUSIC_LAB;
  const boss = BOSS_MUSIC_STATES.has(gameState) ? world?.enemies.find((e) => e.boss && e.hp > 0) : null;
  if (!boss && world?.endless) return gameState !== "result" ? MUSIC_ENDLESS : MUSIC_THEME;
  if (!boss) return DIVE_STATES.has(gameState) ? MUSIC_DIVE : MUSIC_THEME;
  if (world.endless) return BOSS_ENDLESS_TRACK;
  if (boss.boss.phaseIndex === 2) return BOSS_FINAL_TRACK;
  return bossTrackFor(world.day?.key, boss.boss.strainId);
}

// Reward stings: a cue with a loaded sting plays it on the effects bus and ducks the music under it; until it loads (or if it
// fails) the cue falls back to its synth phrase. Empty since 2026-11-09: Mathew found the "Victory Jingle" cuts (audio/sting-*.m4a,
// tools/cut_stings.py) cheesy, so clear, pick and level play the dry lab phrases in CUE_PHRASES instead.
export const STINGS = {};
export const STING_GAIN = 0.12; // x SFX_GAIN: a full-scale clip, so well under the blips' peaks

let activeMusicInstance = null;

export function duck(depth = 0.5, seconds = 0.25) {
  activeMusicInstance?.duck(depth, seconds);
}

export function playSfx(buffer = null) {
  activeMusicInstance?.playSfx(buffer);
}

export function playReelTick(progress = 0, locked = false) {
  activeMusicInstance?.playReelTick(progress, locked);
}

export function playReelLock(index = 0) {
  activeMusicInstance?.playReelLock(index);
}

export function playHit() { activeMusicInstance?.playHit(); }
export function playKill(type) { activeMusicInstance?.playKill(type); }
export function playCrit() { activeMusicInstance?.playCrit(); }
export function playHurt() { activeMusicInstance?.playHurt(); }
// A blast or reaction: a low boom that briefly ducks the music under it.
export function playBoom() { activeMusicInstance?.playBoom(); }
export function playStamp() { activeMusicInstance?.playStamp?.(); }
// UI sounds (polish P4): synthesised like the hits, on the effects bus, so the effects volume and mute cover them.
//   press: a button going down; open / close: a sheet or screen; page: a tab or page; tick: a count rolling; clunk: the shutter.
export const UI_SOUNDS = {
  press: [{ type: "square", from: 1400, to: 900, peak: 0.035, duration: 0.025 }],
  open: [{ type: "triangle", from: 300, to: 620, peak: 0.07, duration: 0.09 }],
  close: [{ type: "triangle", from: 560, to: 260, peak: 0.06, duration: 0.08 }],
  page: [{ type: "sawtooth", from: 2200, to: 1200, peak: 0.02, duration: 0.04 }, { type: "sawtooth", from: 1800, to: 1000, peak: 0.015, duration: 0.03, at: 0.03 }],
  tick: [{ type: "square", from: 1900, to: 1900, peak: 0.025, duration: 0.018 }],
  clunk: [{ type: "square", from: 120, to: 48, peak: 0.12, duration: 0.12 }, { type: "triangle", from: 900, to: 400, peak: 0.03, duration: 0.05, at: 0.2 }],
  stamp: [{ type: "square", from: 95, to: 42, peak: 0.14, duration: 0.11 }],
};
// The Archive's cryo tubes have their own longer sounds (playCryoOpen / playCryoClose below), outside the short UI_SOUNDS set.
export function playUi(name) { activeMusicInstance?.playUi?.(name); }
export function playCryoOpen() { activeMusicInstance?.playCryoOpen?.(); }
export function playCryoClose() { activeMusicInstance?.playCryoClose?.(); }
export function playDash() { activeMusicInstance?.playDash?.(); }
// Bloodrush's cut (item pass I3, Katana Zero's chained kills): RUSH_PITCH_STEP semitones higher per link already cut, capped at
// RUSH_PITCH_TOP links (Bloodrush L3's chain), so a long chain is heard climbing.
export const RUSH_PITCH_STEP = 2, RUSH_PITCH_TOP = 8;
export const rushCutPitch = (link) => 520 * 2 ** (Math.min(Math.max(0, link ?? 0), RUSH_PITCH_TOP) * RUSH_PITCH_STEP / 12);
export function playRushCut(link) { activeMusicInstance?.playRushCut?.(link); }
export function playLayerBreak() { activeMusicInstance?.playLayerBreak?.(); }
// The chain (score S1): a stage up rings a step higher per stage (as Bloodrush's cut climbs); a hit that breaks stages cracks.
export const chainUpPitch = (stage) => 440 * 2 ** (Math.max(0, stage ?? 0) * 3 / 12);
export function playChainUp(stage) { activeMusicInstance?.playChainUp?.(stage); }
export function playChainBreak() { activeMusicInstance?.playChainBreak?.(); }
export function playPodWarn() { activeMusicInstance?.playPodWarn?.(); }
export function playPodLand() { activeMusicInstance?.playPodLand?.(); }
export function playGrateThud() { activeMusicInstance?.playGrateThud?.(); }
export function playGrateBurst() { activeMusicInstance?.playGrateBurst?.(); }
export function playShoot(weaponId = "dart", bolt = null, burst = null) { activeMusicInstance?.playShoot?.(weaponId, bolt, burst); }
export function playPropBreak(type = "crate") { activeMusicInstance?.playPropBreak?.(type); }
export function playWord(tone = "strong") { activeMusicInstance?.playWord?.(tone); }

// Moment cues (cycle 4, provisional; Hades scores a room clear, Vampire Survivors a level-up, and most action games
// sound a boss wind-up before you see it): which ones this frame's world starts. memo carries the last frame's state;
// it is the caller's, never the sim's. Names: "clear" (a tier-clear pause begins), "tell" (the boss begins an attack),
// "level" (the diver levels up), "beat" (one heart left: every BEAT_SECONDS, in step with the red pulse), "kill" (the final boss's death beat begins),
// "warning" (the quiet window before a boss spawns begins), "entrance" (the boss's entrance cue begins), "drum" (a boss is up: every drumSeconds(layers broken) of the fight;
// the boss's music layer before the boss tracks; playCue skips it while one plays).
export const BEAT_SECONDS = 1 / 1.2; // one thump per beat of the red last-heart pulse (draw.js BEAT_HZ 1.2)
export const DRUM_SECONDS = 1;
export const drumSeconds = (phase = 0) => DRUM_SECONDS * [1, 0.75, 0.5][Math.min(2, phase)]; // the drum steps up with each layer broken (design §3 beat 3)
export function soundCues(memo, world, t) {
  const out = [], p = world.player, boss = world.enemies.find((e) => e.type === "boss" && e.hp > 0);
  const clearing = world.state === "cue" && world.cue?.kind === "clear", busy = !!boss?.busy;
  const killing = world.state === "cue" && world.cue?.kind === "kill";
  const entering = world.state === "cue" && world.cue?.kind === "entrance";
  const warning = world.state === "fight" && !world.bossSpawned && !!world.plan?.spawns?.some((s) => s.type === "boss");
  if (clearing && !memo.clearing) out.push("clear");
  if (killing && !memo.killing) out.push("kill");
  if (warning && !memo.warning) out.push("warning");
  if (entering && !memo.entering) out.push("entrance");
  if (boss && world.state === "fight" && t - (memo.drumAt ?? -Infinity) >= drumSeconds(boss.boss?.phaseIndex)) { out.push("drum"); memo.drumAt = t; }
  if (busy && !memo.busy) out.push("tell");
  if (memo.level != null && p.level > memo.level) out.push("level");
  const low = world.state === "fight" && p.hp > 0 && p.hp <= 1;
  if (low && t - (memo.beatAt ?? -Infinity) >= BEAT_SECONDS) { out.push("beat"); memo.beatAt = t; }
  Object.assign(memo, { clearing, killing, entering, warning, busy, level: p.level });
  return out;
}
export function playCue(name) { activeMusicInstance?.playCue?.(name); }
// at: seconds after the cue starts. Reward cues are the lab's machinery, never a jingle (Mathew 2026-11-09: the cheerful ones were
// cheesy): clear: a hatch unlocking, a heavy clunk and a pressure release falling away; pick: a canister seating, a click and a
// low thunk; level: two short low relay ticks. tell: a rising alarm swell;
// beat: a soft double thump, the second quieter. kill (2.5 s, in step with draw.js killBeat): the impact, the burst as the body goes
// (about 1.1 s in), then silence and the stamp's thud (about 1.75 s in); the music ducks out under all of it.
// warning (2 s, in step with draw.js drawBossWarning): a low drone under a klaxon that sounds twice, the music dropping away under it.
// entrance: the boss's impact and the shockwave's rush. drum: a low tom twice a second, the second quieter (silent under a boss track).
export const CUE_PHRASES = {
  clear: [{ type: "square", from: 110, to: 55, peak: 0.12, duration: 0.14 }, { type: "sawtooth", from: 1200, to: 180, peak: 0.035, duration: 0.55, at: 0.1 },
    { type: "sine", from: 82, to: 82, peak: 0.06, duration: 0.5, at: 0.12 }],
  pick: [{ type: "square", from: 1800, to: 1400, peak: 0.03, duration: 0.025 }, { type: "triangle", from: 150, to: 70, peak: 0.1, duration: 0.12, at: 0.03 }],
  tell: [{ type: "sawtooth", from: 220, to: 440, peak: 0.06, duration: 0.28 }],
  level: [{ type: "square", from: 330, to: 300, peak: 0.03, duration: 0.04 }, { type: "square", from: 330, to: 300, peak: 0.025, duration: 0.04, at: 0.09 }],
  beat: [{ type: "sine", from: 70, to: 50, peak: 0.12, duration: 0.1 }, { type: "sine", from: 66, to: 48, peak: 0.08, duration: 0.1, at: 0.16 }],
  kill: [{ type: "sawtooth", from: 150, to: 40, peak: 0.2, duration: 0.5 }, { type: "sine", from: 1400, to: 700, peak: 0.05, duration: 0.6 },
    { type: "sawtooth", from: 320, to: 30, peak: 0.24, duration: 0.7, at: 1.12 }, { type: "triangle", from: 880, to: 1760, peak: 0.06, duration: 0.4, at: 1.12 },
    { type: "square", from: 90, to: 55, peak: 0.14, duration: 0.12, at: 1.75 }],
  warning: [{ type: "sine", from: 55, to: 50, peak: 0.1, duration: 2 }, { type: "sawtooth", from: 392, to: 330, peak: 0.06, duration: 0.45 },
    { type: "sawtooth", from: 392, to: 330, peak: 0.06, duration: 0.45, at: 1 }],
  entrance: [{ type: "sawtooth", from: 130, to: 32, peak: 0.24, duration: 0.6 }, { type: "square", from: 80, to: 45, peak: 0.12, duration: 0.15 },
    { type: "sine", from: 600, to: 90, peak: 0.05, duration: 0.45, at: 0.05 }],
  drum: [{ type: "triangle", from: 140, to: 70, peak: 0.05, duration: 0.1 }, { type: "triangle", from: 140, to: 70, peak: 0.03, duration: 0.1, at: 0.5 }],
};

// True when a sound may play: at least `gap` seconds since the last one (all times in seconds).
export function soundThrottle(last, now, gap = 0.05) {
  return now - last >= gap;
}

function readMuted() {
  try { return window.localStorage.getItem(STORAGE_KEY) === "true"; } catch { return false; }
}

function writeMuted(val) {
  try { window.localStorage.setItem(STORAGE_KEY, val ? "true" : "false"); } catch {}
}

const GESTURES = ["pointerdown", "pointerup", "touchstart", "touchend", "click", "keydown"];

export function createMusic(src = "audio/theme.m4a") {
  let muted = readMuted();
  let state = "lab";
  let currentVol = muted ? 0 : musicLevel(state);
  let duckDepth = 0;
  let duckSeconds = 0.25;
  let duckT = Infinity;
  const stingBufs = {}; // name -> decoded AudioBuffer
  let track = src, pendingTrack = null; // setTrack fades the music out, swaps the source at silence, and fades back in

  // Web Audio and the element are created lazily on the first gesture.
  let audioCtx = null, musicBus = null, sfxBus = null, audio = null, lastBlipAt = -Infinity, lastShotBlipAt = -Infinity, noiseBuf = null;
  let chain = null, renderer = null, lastBoomAt = -Infinity; // the helmet's buses and voice renderer (src/sound/), built with the context
  let playing = false; // play() has resolved
  let listening = false;
  let applied = -1; // last gain/volume written, to skip redundant writes
  let appliedSfx = -1;

  let mixMusic = 1, mixSfx = 1; // the player's volume settings (settings.js), on top of the mix
  const level = () => (muted ? 0 : Math.max(0, Math.min(1, mixMusic * duckedLevel(currentVol, duckT, duckDepth, duckSeconds))));

  function applyGain(force = false) {
    const sfxLevel = muted ? 0 : SFX_GAIN * mixSfx;
    if (sfxBus && audioCtx && (force || sfxLevel !== appliedSfx)) {
      try { sfxBus.gain.setValueAtTime(sfxLevel, audioCtx.currentTime); } catch {}
      appliedSfx = sfxLevel;
    }
    const v = level();
    if (!force && v === applied) return;
    applied = v;
    if (musicBus && audioCtx) {
      try { musicBus.gain.setValueAtTime(v, audioCtx.currentTime); } catch {}
    } else if (audio) {
      try { audio.volume = v; } catch {}
    }
  }

  const resumeCtx = () => {
    try { audioCtx?.resume?.()?.then?.(() => { if (unlocked()) removeListeners(); }, () => {}); } catch {}
  };

  function unlocked() {
    return playing && (!audioCtx || audioCtx.state === "running");
  }

  function removeListeners() {
    if (!listening) return;
    listening = false;
    for (const g of GESTURES) window.removeEventListener(g, onGesture);
  }

  // Builds the context/element once; a rejected play() (autoplay block or missing file) is retried on the next gesture.
  function initAudio() {
    if (!audio) {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          audioCtx = new AudioCtx();
          musicBus = audioCtx.createGain();
          sfxBus = audioCtx.createGain();
          musicBus.connect(audioCtx.destination);
          sfxBus.connect(audioCtx.destination);
          try { chain = createChain(audioCtx, sfxBus, musicBus); renderer = createRenderer(audioCtx, chain); } catch { chain = renderer = null; }
          resumeCtx();
          loadStings();
        }
      } catch {
        audioCtx = musicBus = sfxBus = null;
      }
      try {
        audio = new Audio();
        audio.loop = true;
        audio.preload = "auto";
        audio.src = track;
        if (audioCtx && musicBus) {
          try {
            audioCtx.createMediaElementSource(audio).connect(chain?.musicIn ?? musicBus);
          } catch {
            musicBus = null; // element plays directly; fall back to element volume
          }
        }
        applyGain(true);
      } catch {
        audio = null;
        return;
      }
    }
    try {
      audio.play().then(() => {
        playing = true;
        resumeCtx();
        if (unlocked()) removeListeners();
      }).catch(() => {});
    } catch {}
  }

  function loadStings() {
    if (typeof fetch !== "function") return;
    for (const [name, url] of Object.entries(STINGS)) {
      try {
        fetch(url).then((r) => (r.ok ? r.arrayBuffer() : null)).then((b) => b && audioCtx.decodeAudioData(b))
          .then((buf) => { if (buf) stingBufs[name] = buf; }, () => {});
      } catch {}
    }
  }

  function onGesture() {
    if (unlocked()) { removeListeners(); return; }
    resumeCtx();
    initAudio();
  }

  function onVisible() {
    if (typeof document === "undefined" || document.visibilityState !== "visible" || muted || !audio) return;
    resumeCtx();
    try { audio.play()?.catch?.(() => {}); } catch {}
  }

  if (typeof window !== "undefined") {
    listening = true;
    for (const g of GESTURES) window.addEventListener(g, onGesture, { passive: true });
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisible);
  }

  const inst = {
    setState(newState) {
      state = newState;
    },

    setTrack(next) {
      pendingTrack = next === track ? null : next;
    },

    get track() {
      return track;
    },

    update(dt) {
      currentVol = rampVolume(currentVol, muted || pendingTrack ? 0 : musicLevel(state), dt, 0.6);
      if (pendingTrack && currentVol === 0) {
        track = pendingTrack; pendingTrack = null;
        if (audio) {
          try { audio.src = track; if (playing) audio.play()?.catch?.(() => {}); } catch {}
        }
      }
      duckT += dt;
      applyGain();
    },

    toggleMute() {
      muted = !muted;
      writeMuted(muted);
      if (!muted) onVisible();
      applyGain();
      return muted;
    },

    get muted() {
      return muted;
    },

    // Volume settings: music and effects as 0..1 multipliers, and the all-off switch (saved by settings.js, not here).
    setMix({ music = mixMusic, sfx = mixSfx, muted: m = muted } = {}) {
      mixMusic = Math.max(0, Math.min(1, music));
      mixSfx = Math.max(0, Math.min(1, sfx));
      if (m !== muted) { muted = m; writeMuted(muted); if (!muted) onVisible(); }
      applyGain(true);
    },

    duck(depth = 0.5, seconds = 0.25) {
      duckDepth = Math.max(0, Math.min(1, depth));
      duckSeconds = seconds;
      duckT = 0;
    },

    playSfx(buffer = null) {
      if (!audioCtx || !sfxBus || !buffer || muted || !unlocked()) return;
      try {
        const s = audioCtx.createBufferSource();
        s.buffer = buffer;
        s.connect(sfxBus);
        s.start(0);
      } catch {}
    },

    playReelTick(progress = 0, locked = false) {
      if (!audioCtx || !sfxBus || muted || !unlocked()) return;
      const p = Math.max(0, Math.min(1, progress));
      const now = audioCtx.currentTime;
      const duration = locked ? 0.09 : 0.035;
      const oscillator = audioCtx.createOscillator();
      const envelope = audioCtx.createGain();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(locked ? 1320 : 330 + 550 * p, now);
      envelope.gain.setValueAtTime(0, now);
      envelope.gain.linearRampToValueAtTime(locked ? 0.05 : 0.04, now + 0.003);
      envelope.gain.linearRampToValueAtTime(0, now + duration);
      oscillator.connect(envelope);
      envelope.connect(sfxBus);
      oscillator.onended = () => {
        oscillator.disconnect();
        envelope.disconnect();
      };
      oscillator.start(now);
      oscillator.stop(now + duration);
    },

    // Combat blips (hit, kill pop, crit): one short oscillator each, sharing one 50 ms throttle so they never stack into noise.
    // A recipe (src/sound/recipes.js) through the helmet's buses. throttle: share the 50 ms combat-blip gate (hit, kill, crit).
    // claim: take the gate without checking it (hurt), so the frame's hit stays quiet as before.
    voice(name, opts = {}, { throttle = false, claim = throttle } = {}) {
      if (!audioCtx || !renderer || muted || !unlocked() || !RECIPES[name]) return;
      const now = audioCtx.currentTime;
      if (throttle && !soundThrottle(lastBlipAt, now)) return;
      if (claim) lastBlipAt = now;
      try { renderer.play(RECIPES[name](opts, Math.random)); } catch {}
    },
    playHit() { this.voice("hit", {}, { throttle: true }); },
    playKill(type) { this.voice("kill", { type }, { throttle: true }); },
    playHurt() { this.voice("hurt", {}, { claim: true }); }, // never gated (and it claims the gate, so this frame's hit stays quiet)
    playCrit() { this.voice("crit", {}, { throttle: true }); },
    playBoom() { // the signature blast; chained blasts in one burst sound once
      const now = audioCtx?.currentTime ?? 0;
      if (audioCtx && !soundThrottle(lastBoomAt, now, 0.08)) return;
      lastBoomAt = now;
      this.voice("boom");
      this.duck(0.5, 0.3);
    },
    playStamp() { this.blip({ type: "square", from: 95, to: 42, peak: 0.14, duration: 0.11, force: true }); }, // a rubber stamp landing on paper
    playCryoOpen() {
      // 1. Heavy latch unlock thunk
      this.blip({ type: "square", from: 140, to: 45, peak: 0.14, duration: 0.12, force: true });
      this.noiseHit({ freq: 800, q: 2, peak: 0.08, duration: 0.06 });
      // 2. High-pressure cryogenic steam decompression hiss
      this.noiseHit({ freq: 3600, q: 0.8, peak: 0.09, duration: 0.28, at: 0.03 });
      // 3. Hydraulic servo sleeve lift whining upward
      this.blip({ type: "triangle", from: 480, to: 980, peak: 0.07, duration: 0.24, at: 0.06, force: true });
      // 4. Harmonic stasis telemetry confirmation chime
      this.blip({ type: "sine", from: 1320, to: 1320, peak: 0.05, duration: 0.12, at: 0.24, force: true });
    },
    playCryoClose() {
      // 1. Descending servo sleeve lowering
      this.blip({ type: "triangle", from: 920, to: 400, peak: 0.06, duration: 0.20, force: true });
      // 2. Air displacement rush
      this.noiseHit({ freq: 2400, q: 1.2, peak: 0.06, duration: 0.16, at: 0.08 });
      // 3. Heavy hermetic clamp lock
      this.blip({ type: "square", from: 160, to: 38, peak: 0.16, duration: 0.15, at: 0.16, force: true });
      this.noiseHit({ freq: 600, q: 3, peak: 0.10, duration: 0.08, at: 0.16 });
    },
    playUi(name) { for (const v of UI_SOUNDS[name] ?? []) this.blip({ ...v, force: true }); },
    playDash() { this.blip({ type: "sine", from: 280, to: 120, peak: 0.14, duration: 0.16, force: true }); }, // water surge whoosh
    playRushCut(link) { const f = rushCutPitch(link); this.blip({ type: "sawtooth", from: f, to: f * 0.6, peak: 0.09, duration: 0.08, force: true }); }, // a short bright slice
    playPodWarn() { this.blip({ type: "sawtooth", from: 62, to: 44, peak: 0.1, duration: 0.5, force: true }); }, // the wall groaning under the pod
    playPodLand() { this.blip({ type: "sine", from: 110, to: 36, peak: 0.18, duration: 0.24, force: true }); }, // a heavy hull thump on the deck
    playGrateThud() { this.blip({ type: "square", from: 70, to: 38, peak: 0.1, duration: 0.22, force: true }); }, // something heavy hitting a floor grate from below (C-04)
    playGrateBurst() { this.blip({ type: "sawtooth", from: 230, to: 60, peak: 0.12, duration: 0.18, force: true }); }, // the cover tearing off
    playChainUp(stage) { const f = chainUpPitch(stage); this.blip({ type: "triangle", from: f, to: f * 1.5, peak: 0.12, duration: 0.14, force: true }); }, // a bright rising ping
    playChainBreak() { this.blip({ type: "square", from: 520, to: 90, peak: 0.12, duration: 0.2, force: true }); }, // glass cracking
    playLayerBreak() { this.blip({ type: "sawtooth", from: 180, to: 42, peak: 0.22, duration: 0.35, force: true }); this.duck(0.7, 0.45); }, // boss layer shatter crunch
    playPropBreak(type = "crate") {
      if (type === "plate") {
        this.blip({ type: "sawtooth", from: 280, to: 48, peak: 0.16, duration: 0.22, force: true });
      } else if (type === "crystal") {
        this.blip({ type: "triangle", from: 960, to: 340, peak: 0.12, duration: 0.2, force: true });
      } else if (type === "sac") {
        this.blip({ type: "triangle", from: 220, to: 70, peak: 0.14, duration: 0.16, force: true });
      } else if (type === "box") {
        this.blip({ type: "square", from: 180, to: 55, peak: 0.12, duration: 0.16, force: true });
      } else {
        this.blip({ type: "sawtooth", from: 240, to: 65, peak: 0.11, duration: 0.14, force: true });
      }
    },
    playWord(tone = "strong") {
      if (tone === "strong") {
        this.blip({ type: "triangle", from: 660, to: 660, peak: 0.08, duration: 0.09, force: true });
        this.blip({ type: "sine", from: 990, to: 990, peak: 0.09, duration: 0.16, at: 0.06, force: true });
      } else {
        this.blip({ type: "square", from: 160, to: 95, peak: 0.09, duration: 0.09, force: true });
      }
    },
    // bolt: the sniper's bolt-cycle window ({at, dur} seconds after the shot, shots.js boltWindow) for its two clacks.
    // burst: the burst pistol's { n: rounds fired so far this burst, reload: seconds until the next burst, set on its last round }.
    playShoot(weapon = "dart", bolt = null, burst = null) {
      if (!audioCtx || !sfxBus || muted || !unlocked()) return;
      const now = audioCtx.currentTime;
      const minGap = weapon.includes("pistol") ? PISTOL_SOUND_GAP : weapon.includes("rifle") ? 0.05 : 0.08;
      if (!soundThrottle(lastShotBlipAt, now, minGap)) return;
      lastShotBlipAt = now;
      if (weapon.includes("sniper")) { // a hard crack over a low boom, then the bolt: lift-and-pull, push-and-lock
        this.blip({ type: "sawtooth", from: 1100, to: 90, peak: 0.12, duration: 0.16, force: true });
        this.blip({ type: "square", from: 85, to: 38, peak: 0.10, duration: 0.24, force: true });
        if (bolt) {
          this.blip({ type: "square", from: 1500, to: 900, peak: 0.05, duration: 0.03, at: bolt.at, force: true });
          this.blip({ type: "square", from: 1200, to: 700, peak: 0.06, duration: 0.035, at: bolt.at + bolt.dur * 0.75, force: true });
        }
      } else if (weapon.includes("shotgun")) {
        this.blip({ type: "sawtooth", from: 140, to: 42, peak: 0.10, duration: 0.13, force: true });
      } else if (weapon.includes("rifle")) {
        this.blip({ type: "sawtooth", from: 540, to: 280, peak: 0.05, duration: 0.06, force: true });
      } else if (weapon.includes("pistol")) {
        // Burst (Mathew 2026-11-12): the first round of a burst lands with a crack and a thump; the rest are a lighter, quieter tick at
        // about the rifle's level, and the shot throttle (PISTOL_SOUND_GAP) caps them near 14 a second however much fire rate is stacked.
        // A first pass gave every round the full crack and thump: too loud next to the other guns (a tester muted the sound).
        const first = (burst?.n ?? 1) <= 1, wob = 1 + 0.05 * Math.sin((burst?.n ?? 0) * 2.4);
        if (first) {
          this.noiseHit({ freq: 2400, q: 0.9, peak: 0.06, duration: 0.05 });
          this.blip({ type: "square", from: 170, to: 55, peak: 0.06, duration: 0.07, force: true });
        } else {
          this.noiseHit({ freq: 2800 * wob, q: 1.2, peak: 0.03, duration: 0.03 });
          this.blip({ type: "square", from: 480 * wob, to: 220, peak: 0.03, duration: 0.03, force: true });
        }
        if (burst?.reload > 0.5) { // empty: a soft clack as the cell drops, a click as the next one locks just before the next burst
          this.noiseHit({ freq: 1500, q: 5, peak: 0.035, duration: 0.03, at: 0.12 });
          this.noiseHit({ freq: 2200, q: 4, peak: 0.04, duration: 0.03, at: burst.reload - 0.12 });
          this.blip({ type: "square", from: 1300, to: 800, peak: 0.03, duration: 0.03, at: burst.reload - 0.12, force: true });
        }
      } else {
        this.voice("shot.dart");
      }
    },
    // A reward sting (STINGS); false when it is not loaded yet, muted or locked.
    playSting(name) {
      const buf = stingBufs[name];
      if (!buf || !audioCtx || !sfxBus || muted || !unlocked()) return false;
      try {
        const s = audioCtx.createBufferSource(), g = audioCtx.createGain();
        s.buffer = buf;
        g.gain.setValueAtTime(STING_GAIN, audioCtx.currentTime);
        s.connect(g); g.connect(sfxBus);
        s.onended = () => { s.disconnect(); g.disconnect(); };
        s.start(0);
      } catch { return false; }
      this.duck(0.6, buf.duration);
      return true;
    },
    // Moment cues (soundCues, and "pick" from main.js): the cue's sting when loaded, else its short phrase of blips.
    playCue(name) {
      if (name === "drum" && BOSS_TRACK_SET.has(track)) return; // the boss track is the boss's music now; the drum stood in for it (SND-3)
      if (STINGS[name] && this.playSting(name)) return;
      const phrase = CUE_PHRASES[name];
      if (phrase) for (const v of phrase) this.blip({ ...v, force: true });
      if (name === "kill") this.duck(0.95, 2.5); // silence under the kill beat, the music back by the choice
      if (name === "warning") this.duck(0.9, 3.5); // the music drops out for the warning and creeps back after the entrance
    },
    // A burst of band-passed white noise: the crack and clack that oscillators can't make. v: { freq, q, peak, duration, at? }.
    noiseHit(v) {
      if (!audioCtx || !sfxBus || muted || !unlocked()) return;
      if (!noiseBuf) {
        noiseBuf = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * 0.25), audioCtx.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0, x = 1; i < d.length; i++) { x = (x * 16807) % 2147483647; d[i] = x / 1073741823.5 - 1; }
      }
      const now = audioCtx.currentTime + (v.at ?? 0);
      const src = audioCtx.createBufferSource(), filter = audioCtx.createBiquadFilter(), envelope = audioCtx.createGain();
      src.buffer = noiseBuf;
      filter.type = "bandpass"; filter.frequency.setValueAtTime(v.freq, now); filter.Q.setValueAtTime(v.q ?? 1, now);
      envelope.gain.setValueAtTime(0, now);
      envelope.gain.linearRampToValueAtTime(v.peak, now + 0.002);
      envelope.gain.exponentialRampToValueAtTime(0.0001, now + v.duration);
      src.connect(filter); filter.connect(envelope); envelope.connect(sfxBus);
      src.onended = () => { src.disconnect(); filter.disconnect(); envelope.disconnect(); };
      src.start(now, 0.25 * ((v.freq * 7) % 1)); // a different stretch of the buffer each time
      src.stop(now + v.duration);
    },
    blip(v) {
      if (!audioCtx || !sfxBus || muted || !unlocked()) return;
      const start = audioCtx.currentTime, now = start + (v.at ?? 0); // a phrase note starts later; the throttle runs on real time
      if (!v.force && !soundThrottle(lastBlipAt, start)) return;
      lastBlipAt = start;
      const oscillator = audioCtx.createOscillator();
      const envelope = audioCtx.createGain();
      oscillator.type = v.type;
      oscillator.frequency.setValueAtTime(v.from, now);
      oscillator.frequency.exponentialRampToValueAtTime(v.to, now + v.duration);
      envelope.gain.setValueAtTime(0, now);
      envelope.gain.linearRampToValueAtTime(v.peak, now + 0.003);
      envelope.gain.linearRampToValueAtTime(0, now + v.duration);
      oscillator.connect(envelope);
      envelope.connect(sfxBus);
      oscillator.onended = () => {
        oscillator.disconnect();
        envelope.disconnect();
      };
      oscillator.start(now);
      oscillator.stop(now + v.duration);
    },

    // Draft card lock: a falling low thud under a chime that climbs a fourth per card (index 0, 1, 2 left to right).
    playReelLock(index = 0) {
      if (!audioCtx || !sfxBus || muted || !unlocked()) return;
      const now = audioCtx.currentTime;
      const step = Math.max(0, index | 0);
      const voices = [
        { type: "triangle", from: 150, to: 55, peak: 0.12, duration: 0.16 },
        { type: "sine", from: 880 * Math.pow(2, (5 * step) / 12), peak: 0.05, duration: 0.22 },
      ];
      for (const v of voices) {
        const oscillator = audioCtx.createOscillator();
        const envelope = audioCtx.createGain();
        oscillator.type = v.type;
        oscillator.frequency.setValueAtTime(v.from, now);
        if (v.to) oscillator.frequency.exponentialRampToValueAtTime(v.to, now + v.duration);
        envelope.gain.setValueAtTime(0, now);
        envelope.gain.linearRampToValueAtTime(v.peak, now + 0.004);
        envelope.gain.linearRampToValueAtTime(0, now + v.duration);
        oscillator.connect(envelope);
        envelope.connect(sfxBus);
        oscillator.onended = () => {
          oscillator.disconnect();
          envelope.disconnect();
        };
        oscillator.start(now);
        oscillator.stop(now + v.duration);
      }
    }
  };

  activeMusicInstance = inst;
  return inst;
}
