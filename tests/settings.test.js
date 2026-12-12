import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULTS, hapticsOn, loadSettings, musicGain, numbersOn, saveSettings, setSetting, SETTINGS_KEY, sfxGain, shakeScale } from "../src/settings.js";
import { moreBelow, settingsRows } from "../src/ui/settings.js";

const memory = (init = {}) => { const m = new Map(Object.entries(init)); return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };

test("a fresh device gets the defaults", () => {
  assert.deepEqual(loadSettings(memory()), { ...DEFAULTS });
  assert.deepEqual(loadSettings(null), { ...DEFAULTS }, "no storage at all");
});

test("the old mute and reduce-effects switches carry over once", () => {
  const s = loadSettings(memory({ "dailylab:muted": "true", "dl-reduce-fx": "true" }));
  assert.equal(s.muted, true);
  assert.equal(s.reduceFx, true);
  const st = memory({ "dailylab:muted": "true", [SETTINGS_KEY]: JSON.stringify({ muted: false }) });
  assert.equal(loadSettings(st).muted, false, "saved settings win over the old key");
});

test("settings survive a reload, clamped and typed", () => {
  const st = memory(), s = loadSettings(st);
  setSetting(st, s, "music", 0.3);
  setSetting(st, s, "shake", 7);
  setSetting(st, s, "haptics", false);
  setSetting(st, s, "leftHanded", "yes"); // not a boolean: ignored
  setSetting(st, s, "nonsense", 1);
  const again = loadSettings(st);
  assert.equal(again.music, 0.3);
  assert.equal(again.shake, 1);
  assert.equal(again.haptics, false);
  assert.equal(again.leftHanded, false);
  assert.ok(!("nonsense" in again));
  st.setItem(SETTINGS_KEY, "{not json");
  assert.deepEqual(loadSettings(st), { ...DEFAULTS }, "a broken save falls back to the defaults");
  saveSettings(st, { music: -2 });
  assert.equal(loadSettings(st).music, 0);
});

test("every setting reaches what it controls", () => {
  const s = { ...DEFAULTS };
  assert.equal(shakeScale({ ...s, shake: 0 }), 0);
  assert.equal(shakeScale({ ...s, shake: 0.5 }), 0.5);
  assert.equal(hapticsOn(s), true);
  assert.equal(hapticsOn({ ...s, haptics: false }), false);
  assert.equal(hapticsOn(s, true), false, "the OS reduced-motion switch also stills the buzz");
  assert.equal(numbersOn(s), true);
  assert.equal(numbersOn({ ...s, numbers: false }), false);
  assert.equal(numbersOn({ ...s, reduceFx: true }), false);
  assert.equal(musicGain({ ...s, music: 0.4 }), 0.4);
  assert.equal(musicGain({ ...s, music: 0.4, muted: true }), 0);
  assert.equal(sfxGain({ ...s, sfx: 0.7 }), 0.7);
  assert.equal(sfxGain({ ...s, muted: true }), 0);
});

test("the sheet lists every setting with its value", () => {
  const rows = settingsRows({ ...DEFAULTS, music: 0.35, haptics: false });
  assert.deepEqual(rows.map((r) => r.key).sort(), Object.keys(DEFAULTS).sort());
  assert.equal(rows.find((r) => r.key === "music").text, "35%");
  assert.equal(rows.find((r) => r.key === "haptics").text, "OFF");
  assert.equal(rows.find((r) => r.key === "numbers").kind, "box");
});

test("left-handed moves the swim stick to the right side", async () => {
  const { onStickSide } = await import("../src/input.js");
  assert.equal(onStickSide(50, 400), true);
  assert.equal(onStickSide(350, 400), false);
  assert.equal(onStickSide(50, 400, true), false);
  assert.equal(onStickSide(350, 400, true), true);
});

test("main.js wires every setting and no longer floats the old buttons", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
  assert.ok(!/dl-mute-btn|dl-fx-btn|muteBtn|fxBtn/.test(src), "the floating sound and FX buttons are gone");
  assert.match(src, /shakeScale\(settings\)/);
  assert.match(src, /settings\.numbers && showNumber/);
  assert.match(src, /hapticsOn\(settings/);
  assert.match(src, /readInput\.leftHanded = settings\.leftHanded/);
  assert.match(src, /music\.setMix\?\.\(/);
  assert.match(src, /onSettings: openSettings/);
});

test("the music mix follows the volume settings", async () => {
  const { createMusic } = await import("../src/audio.js");
  const m = createMusic();
  m.setMix({ music: 0.5, sfx: 0.2, muted: true });
  assert.equal(m.muted, true);
  m.setMix({ muted: false });
  assert.equal(m.muted, false);
});

test("the settings sheet shows MORE only while its end is below the fold", () => {
  assert.equal(moreBelow({ scrollTop: 0, clientHeight: 700, scrollHeight: 900 }), true, "a short phone cuts off the foot");
  assert.equal(moreBelow({ scrollTop: 198, clientHeight: 700, scrollHeight: 900 }), false, "scrolled to the end, within a few px");
  assert.equal(moreBelow({ scrollTop: 0, clientHeight: 600, scrollHeight: 600 }), false, "nothing to scroll");
});
