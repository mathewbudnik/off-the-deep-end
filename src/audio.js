// Background music and sound mixing (SDD music brief approved 2026-10-25).
// Pure helpers for level, ramping and ducking are tested in Node.
// DOM, HTMLAudioElement and AudioContext are touched only lazily in the browser on user gestures.

import { createChain } from "./sound/chain.js";
import { createRenderer } from "./sound/render.js";
import { RECIPES } from "./sound/recipes.js";
import { createAmbience } from "./sound/ambience.js";
import { TEXTURES, loadTextures } from "./sound/textures.js";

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
// tools/cut_stings.py) cheesy, so clear, pick and level play the dry lab recipes (cue.clear, cue.pick, cue.level) instead.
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
// UI sounds (polish P4): the suit computer (src/sound/recipes.js, ui.<name>: press, open, close, page, tick, clunk, stamp),
// on the effects bus, so the effects volume and mute cover them.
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
// The live muffle (docs/2026-12-06-sound-direction.md §2): how closed the water is, 0 open .. 1 gone. The last heart and the
// quiet before a boss close it partway, death closes it, and every screen outside the fight is open, so a new run starts clear.
export function muffleTarget(gameState, world) {
  if (gameState === "dying") return 1;
  if (gameState !== "fight" || world?.state !== "fight") return 0;
  if (!world.bossSpawned && world.plan?.spawns?.some((s) => s.type === "boss")) return 0.6; // the warning window (soundCues "warning")
  const hp = world.player?.hp ?? 0;
  return hp > 0 && hp <= 1 ? 0.45 : 0;
}
export function setMuffle(m) { activeMusicInstance?.setMuffle?.(m); }
// The lab bed, rationed breathing and boss presence (src/sound/ambience.js): main.js says what the screen is each frame.
export function setAmbience(s) { activeMusicInstance?.setAmbience?.(s); }
// The helmet's context and buses for the Dispensary (dispense-audio.js), once the first tap has unlocked them; else null.
export function sharedAudio() { return activeMusicInstance?.shared?.() ?? null; }
export function playSpawns(names = []) { for (const n of names) activeMusicInstance?.voice?.(n); }
// Cue sounds are recipes (src/sound/recipes.js, cue.<name>). Reward cues are the lab's machinery, never a jingle (Mathew 2026-11-09).
// warning (2 s) sounds its klaxon at 0 and 1 s, in step with draw.js drawBossWarning; kill (2.5 s) bursts about 1.1 s in and stamps
// about 1.75 s in, in step with draw.js killBeat; the music ducks out under both.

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
  let audioCtx = null, musicBus = null, sfxBus = null, audio = null, lastBlipAt = -Infinity, lastShotBlipAt = -Infinity;
  let chain = null, renderer = null, lastBoomAt = -Infinity, ambience = createAmbience(), ambienceNow = { mode: null }; // the helmet's buses and voice renderer (src/sound/), built with the context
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
          if (renderer && TEXTURES.length) loadTextures(audioCtx).then((t) => { renderer.textures = t; }, () => {}); // the clips arrive after the first tap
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
      if (audioCtx && renderer && !muted && unlocked()) for (const name of ambience.tick(dt, ambienceNow)) inst.voice(name);
    },

    setAmbience(s) { ambienceNow = s ?? { mode: null }; },

    shared() { return audioCtx && chain && unlocked() ? { ctx: audioCtx, buses: { water: chain.water, suit: chain.suit, level: 0.9 / SFX_GAIN } } : null; },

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

    playReelTick(progress = 0, locked = false) { this.voice("reelTick", { progress, locked }); },

    // A recipe (src/sound/recipes.js) through the helmet's buses. throttle: share the 50 ms combat-blip gate (hit, kill, crit).
    // claim: take the gate without checking it (hurt), so the frame's hit stays quiet as before.
    voice(name, opts = {}, { throttle = false, claim = throttle } = {}) {
      if (!audioCtx || !renderer || muted || !unlocked() || !RECIPES[name]) return;
      const now = audioCtx.currentTime;
      if (throttle && !soundThrottle(lastBlipAt, now)) return;
      if (claim) lastBlipAt = now;
      try { renderer.play(RECIPES[name](opts, Math.random)); } catch {}
    },
    // Ramps the water and music filters; death closes over a second, everything else over 0.4 s. Repeats are free.
    setMuffle(m) {
      if (!chain || chain.muffle === m) return;
      chain.setMuffle(m, m >= 1 ? 1 : 0.4);
    },
    playHit() { this.voice("hit", {}, { throttle: true }); },
    playKill(type) { this.voice("kill", { type }, { throttle: true }); },
    playHurt() { this.voice("hurt", {}, { claim: true }); }, // never gated (and it claims the gate, so this frame's hit stays quiet)
    playCrit() { this.voice("crit", {}, { throttle: true }); this.duck(0.2, 0.12); }, // a small dip in the music makes room for it
    playBoom() { // the signature blast; chained blasts in one burst sound once
      const now = audioCtx?.currentTime ?? 0;
      if (audioCtx && !soundThrottle(lastBoomAt, now, 0.08)) return;
      lastBoomAt = now;
      this.voice("boom");
      this.duck(0.65, 0.4);
    },
    playStamp() { this.voice("stamp"); }, // a rubber stamp landing on paper: the one dry sound outside the water
    playCryoOpen() { this.voice("cryoOpen"); },
    playCryoClose() { this.voice("cryoClose"); },
    playUi(name) { this.voice(`ui.${name}`); },
    playDash() { this.voice("dash"); }, // the water pushed aside
    playRushCut(link) { this.voice("rushCut", { link }); },
    playPodWarn() { this.voice("podWarn"); }, // the wall groaning under the pod
    playPodLand() { this.voice("podLand"); }, // a heavy hull impact on the deck
    playGrateThud() { this.voice("grateThud"); }, // something heavy knocking on a floor grate from below (C-04)
    playGrateBurst() { this.voice("grateBurst"); }, // the cover tearing off
    playChainUp(stage) { this.voice("chainUp", { stage }); },
    playChainBreak() { this.voice("chainBreak"); },
    playLayerBreak() { this.voice("layerBreak"); this.duck(0.85, 0.6); }, // boss layer shatter
    playPropBreak(type = "crate") { this.voice("prop", { type }); },
    playWord(tone = "strong") { this.voice("word", { tone }); },
    // bolt: the sniper's bolt-cycle window ({at, dur} seconds after the shot, shots.js boltWindow) for its two clacks.
    // burst: the burst pistol's { n: rounds fired so far this burst, reload: seconds until the next burst, set on its last round };
    // the shot throttle (PISTOL_SOUND_GAP) caps its rounds near 14 a second however much fire rate is stacked.
    playShoot(weapon = "dart", bolt = null, burst = null) {
      if (!audioCtx || !renderer || muted || !unlocked()) return;
      const now = audioCtx.currentTime;
      const minGap = weapon.includes("pistol") ? PISTOL_SOUND_GAP : weapon.includes("rifle") ? 0.05 : 0.08;
      if (!soundThrottle(lastShotBlipAt, now, minGap)) return;
      lastShotBlipAt = now;
      const kind = ["sniper", "shotgun", "rifle", "pistol"].find((k) => weapon.includes(k)) ?? "dart";
      this.voice(`shot.${kind}`, { bolt, burst });
      if (kind === "sniper") this.duck(0.35, 0.25); else if (kind === "shotgun") this.duck(0.25, 0.18); // the heavy guns push the music aside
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
      this.voice(`cue.${name}`);
      if (name === "kill") this.duck(0.95, 2.5); // silence under the kill beat, the music back by the choice
      if (name === "warning") this.duck(0.9, 3.5); // the music drops out for the warning and creeps back after the entrance
    },
    // Draft card lock: a falling thud under a sonar ping that climbs a fourth per card (index 0, 1, 2 left to right).
    playReelLock(index = 0) { this.voice("reelLock", { index }); }
  };

  activeMusicInstance = inst;
  return inst;
}
