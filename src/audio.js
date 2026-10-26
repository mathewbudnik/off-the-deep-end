// Background music and sound mixing (SDD music brief approved 2026-10-25).
// Pure helpers for level, ramping and ducking are tested in Node.
// DOM, HTMLAudioElement and AudioContext are touched only lazily in the browser on user gestures.

const STORAGE_KEY = "dailylab:muted";

export function musicLevel(state) {
  return (state === "fight" || state === "endless") ? 0.35 : 1.0;
}

export function rampVolume(current, target, dt, seconds = 0.6) {
  if (seconds <= 0 || dt <= 0) return target;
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

let activeMusicInstance = null;

export function duck(depth = 0.5, seconds = 0.25) {
  activeMusicInstance?.duck(depth, seconds);
}

export function playSfx(buffer = null) {
  activeMusicInstance?.playSfx(buffer);
}

function safeGetMuted(storage) {
  try {
    if (storage?.get) return storage.get(STORAGE_KEY) === "true";
    if (storage?.getItem) return storage.getItem(STORAGE_KEY) === "true";
    if (typeof localStorage !== "undefined") return localStorage.getItem(STORAGE_KEY) === "true";
  } catch {}
  return false;
}

function safeSetMuted(storage, val) {
  const str = val ? "true" : "false";
  try {
    if (storage?.set) storage.set(STORAGE_KEY, str);
    else if (storage?.setItem) storage.setItem(STORAGE_KEY, str);
    else if (typeof localStorage !== "undefined") localStorage.setItem(STORAGE_KEY, str);
  } catch {}
}

export function createMusic(src = "audio/theme.m4a", storage) {
  let muted = safeGetMuted(storage);
  let state = "lab";
  let currentVol = muted ? 0 : musicLevel(state);
  let duckDepth = 0;
  let duckSeconds = 0.25;
  let duckT = Infinity;

  // Web Audio & DOM state (initialized on first gesture)
  let audioCtx = null;
  let musicBus = null;
  let sfxBus = null;
  let audio = null;
  let unlocked = false;

  // Builds the context/element once; a rejected play() (autoplay block or missing file) is retried on the next gesture.
  function initAudio() {
    if (typeof window === "undefined") return;
    if (!audio) {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          audioCtx = new AudioCtx();
          musicBus = audioCtx.createGain();
          sfxBus = audioCtx.createGain();
          musicBus.connect(audioCtx.destination);
          sfxBus.connect(audioCtx.destination);
          musicBus.gain.setValueAtTime(muted ? 0 : duckedLevel(currentVol, duckT, duckDepth, duckSeconds), audioCtx.currentTime);
        }
      } catch {
        audioCtx = null;
        musicBus = null;
        sfxBus = null;
      }
      try {
        audio = new Audio();
        audio.loop = true;
        audio.preload = "auto";
        audio.src = src;
        if (audioCtx && musicBus) {
          try {
            audioCtx.createMediaElementSource(audio).connect(musicBus);
          } catch {
            musicBus = null; // element plays directly; fall back to element volume
          }
        }
        if (!musicBus) audio.volume = Math.max(0, Math.min(1, muted ? 0 : duckedLevel(currentVol, duckT, duckDepth, duckSeconds)));
      } catch {
        audio = null;
        return;
      }
    }
    try {
      audio.play().then(() => {
        unlocked = true;
        removeListeners();
      }).catch(() => {});
    } catch {}
  }

  function onGesture() {
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    if (!unlocked) {
      initAudio();
    }
  }

  function removeListeners() {
    if (typeof window === "undefined") return;
    window.removeEventListener("pointerdown", onGesture);
    window.removeEventListener("keydown", onGesture);
    window.removeEventListener("touchstart", onGesture);
  }

  if (typeof window !== "undefined") {
    window.addEventListener("pointerdown", onGesture, { passive: true });
    window.addEventListener("keydown", onGesture, { passive: true });
    window.addEventListener("touchstart", onGesture, { passive: true });
  }

  const inst = {
    setState(newState) {
      state = newState;
    },

    update(dt) {
      const target = muted ? 0 : musicLevel(state);
      currentVol = rampVolume(currentVol, target, dt, 0.6);
      duckT += dt;
      const eff = duckedLevel(currentVol, duckT, duckDepth, duckSeconds);

      if (musicBus && audioCtx) {
        try {
          musicBus.gain.setValueAtTime(muted ? 0 : eff, audioCtx.currentTime);
        } catch {}
      } else if (audio) {
        try {
          audio.volume = Math.max(0, Math.min(1, muted ? 0 : eff));
        } catch {}
      }
    },

    toggleMute() {
      muted = !muted;
      safeSetMuted(storage, muted);
      if (musicBus && audioCtx) {
        try {
          musicBus.gain.setValueAtTime(muted ? 0 : duckedLevel(currentVol, duckT, duckDepth, duckSeconds), audioCtx.currentTime);
        } catch {}
      } else if (audio) {
        try {
          audio.volume = muted ? 0 : Math.max(0, Math.min(1, currentVol));
        } catch {}
      }
      return muted;
    },

    get muted() {
      return muted;
    },

    duck(depth = 0.5, seconds = 0.25) {
      duckDepth = depth;
      duckSeconds = seconds;
      duckT = 0;
    },

    playSfx(buffer = null) {
      if (!audioCtx || !sfxBus || !buffer) return;
      try {
        const s = audioCtx.createBufferSource();
        s.buffer = buffer;
        s.connect(sfxBus);
        s.start(0);
      } catch {}
    }
  };

  activeMusicInstance = inst;
  return inst;
}
