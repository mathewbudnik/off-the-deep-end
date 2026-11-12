import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SUITS, MINT, NEAR, SKIN_SHEETS, getSuit, suitRamp, suitUnlocked, recolourPixels, skinReady, skinSheet } from "../src/suits.js";
import { FEATS } from "../src/feats.js";
import { PALETTE } from "../src/render/palette.js";
import { SUIT_SHEETS } from "../src/render/assets.js";
import { createStorage } from "../src/storage.js";

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const px = (...hexes) => new Uint8ClampedArray(hexes.flatMap((h) => [...rgb(h), 255]));
const hexAt = (d, i) => "#" + [...d.slice(i * 4, i * 4 + 3)].map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase();
const KEYS = ["main", "shade", "deep", "hi", "glint"];
const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; };

test("mint is the art's own suit colours, and the default", () => {
  assert.deepEqual({ main: MINT.main, shade: MINT.shade, hi: MINT.hi, glint: MINT.glint }, { main: PALETTE.hero.main, shade: PALETTE.hero.shade, hi: PALETTE.hero.hi, glint: PALETTE.hero.glint });
  assert.equal(SUITS[0].id, "mint");
  assert.equal(suitRamp("nope"), MINT);
  assert.equal(getSuit("chrome").name, "CHROME");
});

test("16 suits: standard issue, the wardrobe of 8 on the Clearance track, 7 by strain feat; every ramp is five distinct colours", () => {
  assert.equal(SUITS.length, 16);
  assert.deepEqual(SUITS.filter((s) => s.level).map((s) => s.level), [1, 5, 10, 15, 20, 25, 30, 40, 50]);
  for (const s of SUITS.filter((x) => x.feat)) assert.ok(FEATS.some((f) => f.id === s.feat), s.feat);
  assert.equal(new Set(SUITS.map((s) => s.name)).size, 16);
  for (const s of SUITS) assert.ok(s.chip.length === 2 && s.chip.every((c) => /^#[0-9A-F]{6}$/.test(c)), `${s.id} chip`);
  for (const s of SUITS) { for (const k of KEYS) assert.match(s.ramp[k], /^#[0-9A-F]{6}$/, `${s.id} ${k}`); assert.equal(new Set(KEYS.map((k) => s.ramp[k])).size, 5, s.id); }
});

test("no suit's main colour sits on the danger yellow", () => {
  const danger = rgb(PALETTE.danger ?? "#F4E04D");
  for (const s of SUITS) assert.ok(Math.hypot(...rgb(s.ramp.main).map((v, i) => v - danger[i])) > 40, s.id);
});

test("no two suits look alike: every pair of main colours is at least 45 RGB apart", () => {
  for (let i = 0; i < SUITS.length; i++) for (let j = i + 1; j < SUITS.length; j++) {
    const a = rgb(SUITS[i].ramp.main), b = rgb(SUITS[j].ramp.main);
    assert.ok(Math.hypot(...a.map((v, k) => v - b[k])) >= 45, `${SUITS[i].id} and ${SUITS[j].id}`);
  }
});

test("the final wardrobe: Mathew's ranking is the unlock order, the coolest issued last", () => {
  const wardrobe = SUITS.filter((s) => s.skin);
  assert.deepEqual(wardrobe.map((s) => [s.name, s.level]), [["BURN TEAM", 5], ["TAGGED", 10], ["FIELD MEDIC", 15], ["CIRCUIT", 20], ["PIT CREW", 25], ["BONE WHITE", 30], ["CHROME", 40], ["GLITCH", 50]]);
  for (const s of wardrobe) { assert.ok(s.line && !/!/.test(s.line), `${s.id}: Dr. V's line, no exclamation marks`); assert.equal(s.feat, undefined); }
  for (const id of ["hazard", "navy", "quarantine", "bone", "rust", "gold"]) assert.equal(getSuit(id).id, "mint", `${id} is retired`);
});

test("no two swatches look alike: every pair of chips is at least 45 RGB apart", () => {
  const six = (s) => s.chip.flatMap(rgb);
  for (let i = 0; i < SUITS.length; i++) for (let j = i + 1; j < SUITS.length; j++) {
    const a = six(SUITS[i]), b = six(SUITS[j]);
    assert.ok(Math.hypot(...a.map((v, k) => v - b[k])) >= 45, `${SUITS[i].id} and ${SUITS[j].id}`);
  }
});

test("skinReady: all 20 drawn sheets and their bases approved, with the base's frames, size and anchor", () => {
  assert.equal(SKIN_SHEETS.length, 20);
  assert.equal(skinSheet("chrome", "hero/diver_ne_dash"), "hero/skins/chrome/diver_ne_dash");
  const entry = (frames, approved = true, anchor = [40, 72]) => ({ frames, frameW: 80, frameH: 80, anchor, approved });
  const frames = (name) => ({ idle: 6, run: 8, dash: 4, hit: 3 })[name.split("_").at(-1)];
  const full = new Map(SKIN_SHEETS.flatMap((b) => [[b, entry(frames(b))], [skinSheet("chrome", b), entry(frames(b))]]));
  const chrome = getSuit("chrome");
  assert.equal(skinReady(chrome, (n) => full.get(n) ?? null), true);
  assert.equal(skinReady(getSuit("glitch"), (n) => full.get(n) ?? null), false, "another suit's art is not this one's");
  assert.equal(skinReady(getSuit("mint"), (n) => full.get(n) ?? null), false, "mint has no skin");
  const without = (mutate) => { const m = new Map(full); mutate(m); return (n) => m.get(n) ?? null; };
  assert.equal(skinReady(chrome, without((m) => m.delete(skinSheet("chrome", "hero/diver_n_hit")))), false, "one sheet missing");
  assert.equal(skinReady(chrome, without((m) => m.set(skinSheet("chrome", "hero/diver_s_run"), entry(8, false)))), false, "one sheet unapproved");
  assert.equal(skinReady(chrome, without((m) => m.set("hero/diver_s_run", entry(8, false)))), false, "its base unapproved");
  assert.equal(skinReady(chrome, without((m) => m.set(skinSheet("chrome", "hero/diver_e_idle"), entry(5)))), false, "a different frame count");
  assert.equal(skinReady(chrome, without((m) => m.set(skinSheet("chrome", "hero/diver_e_idle"), entry(6, true, [40, 70])))), false, "a different anchor");
});

test("no skin ships its own slots: a skin uses its base sheet's slot markers", () => {
  const manifest = JSON.parse(readFileSync(new URL("../assets/manifest.json", import.meta.url), "utf8"));
  const files = Object.values(manifest.sprites ?? {}).map((e) => e.file).concat((manifest.sheets ?? []).map((e) => e.file));
  for (const f of files.filter((f) => /^hero\/skins\//.test(f ?? ""))) assert.ok(!/_slots/.test(f), f);
});

test("unlocks: by level or by feat", () => {
  assert.equal(suitUnlocked(getSuit("burn-team"), 4), false);
  assert.equal(suitUnlocked(getSuit("burn-team"), 5), true);
  assert.equal(suitUnlocked(getSuit("glitch"), 49), false);
  assert.equal(suitUnlocked(getSuit("glitch"), 50), true);
  assert.equal(suitUnlocked(getSuit("strain-vector"), 50, {}), false);
  assert.equal(suitUnlocked(getSuit("strain-vector"), 1, { "strain-vector": "2026-10-31" }), true);
});

test("recolour: every mint suit colour lands exactly on the suit's ramp; other colours are untouched", () => {
  for (const s of SUITS.slice(1)) {
    const d = px(MINT.main, MINT.shade, MINT.deep, MINT.hi, MINT.glint, "#120E2A", "#B9A4FF", "#8B76D9", "#C42B00");
    assert.equal(recolourPixels(d, s.ramp), 5, s.id);
    assert.deepEqual(KEYS.map((_, i) => hexAt(d, i)), KEYS.map((k) => s.ramp[k]), s.id);
    assert.deepEqual([5, 6, 7, 8].map((i) => hexAt(d, i)), ["#120E2A", "#B9A4FF", "#8B76D9", "#C42B00"], "visor, tank and gun colours stay");
    assert.ok(!KEYS.some((_, i) => Object.values(MINT).includes(hexAt(d, i))), "no mint colour is left");
  }
});

test("recolour: mint changes nothing, transparent pixels are skipped, and a soft edge keeps its offset", () => {
  const d = px(MINT.main, MINT.shade);
  assert.equal(recolourPixels(d, MINT), 0);
  assert.deepEqual([hexAt(d, 0), hexAt(d, 1)], [MINT.main, MINT.shade]);
  const clear = new Uint8ClampedArray([...rgb(MINT.main), 0]);
  assert.equal(recolourPixels(clear, suitRamp("circuit")), 0);
  assert.deepEqual([...clear.slice(0, 3)], rgb(MINT.main));
  const [r, g, b] = rgb(MINT.main), soft = new Uint8ClampedArray([r - 10, g - 10, b - 10, 255]), far = new Uint8ClampedArray([r - NEAR, g - NEAR, b, 255]);
  recolourPixels(soft, suitRamp("circuit"));
  assert.deepEqual([...soft.slice(0, 3)], rgb(suitRamp("circuit").main).map((v) => v - 10));
  assert.equal(recolourPixels(far, suitRamp("circuit")), 0, "past NEAR: not a suit pixel");
});

test("only the diver's own sheets are recoloured: not guns, shots, clones or item pieces", () => {
  for (const n of ["hero/hero_s0_idle", "hero/hero_s0_stand_pistol", "hero/diver_se_run", "hero/hero_menu_pose_rifle"]) assert.ok(SUIT_SHEETS.test(n), n);
  for (const n of ["hero/gun_pistol", "hero/shot_player", "hero/shadow_clone_idle", "hero/piece_deadeye-stance", "hero/hero_weapon_dartgun", "hero/hero_decoy_hologram", "boss/sentinel"]) assert.ok(!SUIT_SHEETS.test(n), n);
  const names = Object.keys(JSON.parse(readFileSync(new URL("../assets/manifest.json", import.meta.url), "utf8")).sprites ?? {});
  assert.ok(names.length === 0 || names.some((f) => SUIT_SHEETS.test(f.replace(/\.png$/, ""))), "the manifest has diver sheets");
});

test("storage: only an unlocked suit can be worn, and a suit lost with its feat falls back to mint", () => {
  const s = createStorage(memory());
  assert.deepEqual([s.getCareer().suit, s.getCareer().suits], ["mint", ["mint"]]);
  assert.equal(s.setSuit("burn-team"), false);
  assert.equal(s.setSuit("nope"), false);
  for (let i = 1; i <= 4; i++) s.awardDive({ key: `2026-10-0${i}`, tierReached: 6, cleared: true, clearTime: 210, layersBroken: 3, build: [], reactionIds: [], stats: { dashes: 3, heartsLost: 1 } });
  assert.ok(s.getCareer().level >= 5);
  assert.deepEqual(s.getCareer().suits, ["mint", "burn-team"]);
  assert.equal(s.setSuit("burn-team"), true);
  assert.equal(s.getCareer().suit, "burn-team");
  for (let i = 4; i >= 2; i--) { s.startAttempt(`2026-10-0${i}`); s.clearAttempt(`2026-10-0${i}`); }
  assert.equal(s.getCareer().suit, "mint");
});
