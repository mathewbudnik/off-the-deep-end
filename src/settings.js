// Player settings (docs/2026-11-11-polish-audit.md P2): local, read once at boot and saved on every change.
// The floor every published action roguelite ships (Hades, Dead Cells, Balatro, Vampire Survivors): separate music and effects
// volume, haptics, screen shake, reduced effects, damage numbers, and a left-handed layout. Settings never touch the sim.
//   loadSettings(store) -> settings   (migrates the old mute and reduce-effects switches)
//   saveSettings(store, settings)     setSetting(store, settings, key, value) -> settings (clamped, saved)
//   shakeScale(settings), hapticsOn(settings, reducedMotion), numbersOn(settings)
export const SETTINGS_KEY = "dailylab:settings";
const OLD_MUTE = "dailylab:muted", OLD_FX = "dl-reduce-fx";

export const DEFAULTS = Object.freeze({
  music: 1, // 0..1, times the mix's own music level (audio.js MUSIC_MENU / MUSIC_FIGHT)
  sfx: 1, // 0..1, times SFX_GAIN
  muted: false, // the one-tap switch on the pause sheet: silences both without losing the sliders
  haptics: true,
  shake: 1, // 0..1, times every screen shake
  reduceFx: false, // no damage numbers, a bare kill pop, still card finishes (the old FX- button)
  numbers: true, // damage numbers (Vampire Survivors' switch)
  leftHanded: false, // swim on the right, dash on the left
  flashing: true, // full-screen white flashes (a death, a boss's burst) and the white pop on kills (polish P10)
  largeText: false, // paper text x1.15 on the autopsy, briefing, intake, settings and pause sheets (polish P10)
});

const KINDS = Object.fromEntries(Object.entries(DEFAULTS).map(([k, v]) => [k, typeof v]));
const clamp01 = (v) => Math.max(0, Math.min(1, v));

function clean(raw) {
  const out = { ...DEFAULTS };
  for (const [k, kind] of Object.entries(KINDS)) {
    const v = raw?.[k];
    if (kind === "number" && Number.isFinite(v)) out[k] = clamp01(v);
    else if (kind === "boolean" && typeof v === "boolean") out[k] = v;
  }
  return out;
}

export function loadSettings(store) {
  let raw = null;
  try { raw = JSON.parse(store?.getItem(SETTINGS_KEY) ?? "null"); } catch { raw = null; }
  if (raw && typeof raw === "object") return clean(raw);
  const old = {}; // first boot with settings: carry the two old switches over
  try { if (store?.getItem(OLD_MUTE) === "true") old.muted = true; } catch {}
  try { if (store?.getItem(OLD_FX) === "true") old.reduceFx = true; } catch {}
  return clean(old);
}

export function saveSettings(store, s) {
  try { store?.setItem(SETTINGS_KEY, JSON.stringify(clean(s))); } catch {}
}

export function setSetting(store, s, key, value) {
  if (!(key in DEFAULTS)) return s;
  const next = clean({ ...s, [key]: value });
  Object.assign(s, next);
  saveSettings(store, s);
  return s;
}

export const shakeScale = (s) => clamp01(s.shake);
export const hapticsOn = (s, reducedMotion = false) => s.haptics && !reducedMotion;
export const numbersOn = (s) => s.numbers && !s.reduceFx;
export const flashOn = (s) => s.flashing !== false;
export const musicGain = (s) => (s.muted ? 0 : clamp01(s.music));
export const sfxGain = (s) => (s.muted ? 0 : clamp01(s.sfx));
