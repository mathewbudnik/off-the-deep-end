// The DOSE Dispensary, drawn as the machine you operate (docs/2026-11-07-dose-bible.md §3-§5, §9). Placeholders only, on
// a 225 x 400 art canvas. Timing comes from src/dispense.js, lines from src/dose-brain.js, sounds from src/dispense-audio.js.
// Art hooks: getSheet("dose/<name>") is drawn when it exists, else the placeholder: head + faces (DX-01), front (DX-03),
// carrier (DX-05), bsl1..bsl4 (DX-06), glove (DX-09). Still code-only: neck and arm (DX-02), tubes and gauge (DX-04),
// controls (DX-08), label and notes (DX-10), FX (DX-12), decay (DX-13). No DOM at import.
import { CLASS_OF, CLASS_COLOR, PRESSURE_COLOR, PACES, dispensePace, revealPlan, hurryAllowed, hurryTarget, arrivalBeats, buildBeats, releaseBeats, swapBeats, autoPulls, phaseLength } from "../dispense.js";
import { HAPTICS } from "../dispense-audio.js";
import { createDoseMemory, noteTaken, doseLine, doseBand, stationHealth, decayLine } from "../dose-brain.js";
import { BOOP_LINES, BOOP_NOTE, VEY_STICKIES, SMALL_PRINT } from "./dose-lines.js";
import { TIERS, getAugment, iconCode, activeWhen } from "../augments.js";
import { cardLine, effectLine, statLines, AUGMENT_COPY } from "./augment-copy.js";
import { realDamage, diverLine } from "./readable.js";
import { AUGMENT_ELEMENT_MAP, ELEMENT_GLYPHS } from "../elements.js";
import { ELEMENT_COLOUR } from "../render/palette.js";
import { getSheet } from "../render/assets.js";
import { bleedEl } from "./scene.js";

export const ART_W = 225, ART_H = 400;
const CRADLES = [85, 112.5, 139], SELECTION_XS = [52, 112.5, 173], FLOOR_Y = 274, PORT_Y = 234, RISE_Y = 205, SINK_Y = 230, MANIFOLD_Y = 160, TUBE_X = 210;
const GLASS = { x: 72, y: 232, w: 81, h: 48 }, INSPECT = { x: 112.5, y: 190 }, HEAD = { x: 112.5, y: 140 }, PIVOT = { x: 168, y: 142 };
const HANDLE = { x: 184, top: 260, travel: 36 }, FLUSH = { x: 12, y: 326, w: 54, h: 46 }, ARM = [36, 36];
const PULL_RATIO = 0.9, MS_PER_CHAR = 40, GLITCH_GAP = [0, 5000, 2200];
// The palette follows the machine's weathered teal (Gemini revamp, Mathew 2026-11-18).
const INK = "#0A1214", VOID = "#050B0D", WALL = "#13282B", PANEL = "#1D3A3C", STEEL = "#2C4F50", STEEL_HI = "#3F7069", STEEL_LT = "#8FB3A8";
const CREAM = "#F4F1E8", CREAM_SH = "#9C93B5", CREAM_DK = "#6F5A86", PEACH = "#FFB59A", PEACH_DIM = "#B5715F", PEACH_LO = "#7A4A48";
const BRASS_HI = "#E8C77A", BRASS = "#B8863B", BRASS_LO = "#7A5524", BRASS_DK = "#4A3018", FROST = "#9FE8FF", GLASSC = "#5C8FBF";
const RED = "#C2183A", PINK = "#FF9EC7", MINT = "#7CF5D0", MINT_SH = "#3FC9A4", MINT_HI = "#D9FFF3";
const FONT = (px) => `${px}px VT323, ui-monospace, monospace`;
const TIER_LH = 7; // dossier tier-row line height
const easeOut = (x) => 1 - (1 - x) ** 2, clamp01 = (x) => Math.max(0, Math.min(1, x)), lerp = (a, b, k) => a + (b - a) * k;
const easeBack = (x) => 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2; // ease-out with a small overshoot
const bestTier = (offers) => offers.reduce((b, o) => (CLASS_OF[o.tier] > CLASS_OF[b] ? o.tier : b), "common");
const FACES = ["neutral", "happy", "sparkle", "wink", "suspicious", "worried", "alarmed", "sad", "glitch", "off"];
// Element badges: frames of dose/badges and dose/badges_small, and the machine's four sockets.
const BADGE_FRAME = { plasma: 0, cryo: 1, radiation: 2, nanites: 3, gravity: 4, kinetic: 5 };
const BADGE_SOCKETS = [
  ["plasma", 75, 222],
  ["cryo", 99, 222],
  ["radiation", 124, 222],
  ["nanites", 149, 222],
  ["gravity", 174, 222],
  ["kinetic", 198, 222],
];
// The FLUSH button fills the recess left of the four bezel studs; the studs are its refill lights.
const POD_GREEN = "#33FF66", POD_DEEP = "#0E7A34"; // pods are go-to green (render/palette.js pod)
const FLUSH_SPRING = { k: 260, damp: 16 }; // the chain's return: stiffness and damping per second (a slight overshoot, then rest)
const FLUSH_NO = { pod: "Pods are final sale.", spent: "Out of refunds. Out of patience.", early: "Pull the handle first. Then complain." };
// Depth 3's reel trades (locker.js, ROADMAP 3.3): the machine takes a heart for one more flush, or gives one for a refill.
const TRADE_LINES = { blood: "One heart. Pleasure doing business.", patch: "Patched up. Refund forfeited." };
const FLUSH_BTN = { x: 19, y: 305, w: 31, h: 21 }, FLUSH_STUDS = [306, 315, 325, 334], FLUSH_STUD_X = 58;

// opts: { offers: [{ id, tier }], kind, depth, rng, plan?, views, refills, memory, reroll() -> offers, reducedMotion, reduceFx, rolls?: { at, of, reel },
//         chained? (a later roll of a floor-end visit: the cards swap in place, dispense.js swapBeats), more? (another roll follows: no pull-back),
//         autoPull? (DOSE pulls the handle himself once the machine waits: every roll but the starter), audio, audioCtx, buzz, reserve,
//         bleed?() -> bool (out of refills, FLUSH still pulls once for a heart), canPatch?() -> bool and patch?() -> bool (a lit refill light for a heart) }
// The element chip on an item's file: four letters, so nanites never reads "NAN".
export const ELEMENT_TAG = Object.freeze({ plasma: "PLAS", radiation: "RAD", nanites: "NANO", gravity: "GRAV", cryo: "CRYO" });
// The chip's text: the element's symbol, then its tag (Roadmap 0.5, colour-blind cue).
export const elementChip = (el) => {
  const tag = ELEMENT_TAG[el] ?? el.slice(0, 4).toUpperCase(), glyph = ELEMENT_GLYPHS[el] || "";
  return glyph ? `${glyph} ${tag}` : tag;
};

export function showDispensary(root, opts, onPick) {
  const { kind = "reel", depth = 1, rng = Math.random, audio = null, audioCtx = null, buzz = () => {}, reducedMotion = false, views = 0 } = opts;
  const owned = opts.owned ?? new Map();
  const showLayers = opts.layers ?? true;
  // Readable numbers (ui/readable.js): with the diver's live stats, damage reads as real damage and a card leads with its before → after.
  const diver = opts.diver ?? null;
  const real = (text) => realDamage(text, diver?.stats);
  const deltaOf = (o, haveLvl) => diver?.delta?.(o.id, Math.min(3, haveLvl + (o.gain ?? 1))) ?? [];
  // The label's line (readable numbers, Mathew 2026-11-21: "see exactly what's being changed and how much"): an item that moves your stats
  // says it in your own numbers, now → after ("Dart 10 → 20 · 3.0 → 3.9 shots/s, at full hearts"); anything else keeps its rule.
  // Each change is glued with no-break spaces, so a line never wraps inside "Dart 10 → 20".
  const leadLine = (o, haveLvl) => {
    const pv = deltaOf(o, haveLvl), when = activeWhen(getAugment(o.id));
    return pv.length ? pv.map((s) => s.replaceAll(" ", " ")).join(" · ") + (when ? ", " + when : "") : "";
  };
  const railLine = (o, haveLvl) => leadLine(o, haveLvl) || real(cardLine(o.id, haveLvl, Math.min(3, haveLvl + (o.gain ?? 1))));
  const reduceFx = opts.reduceFx || reducedMotion;
  const mem = opts.memory ?? createDoseMemory();
  const pod = kind === "pod", pace = dispensePace({ kind, depth }), P = PACES[pace];
  const band = doseBand(depth), health = stationHealth(depth);
  const refillsMax = pod || !opts.reroll ? 0 : opts.refills ?? 2; // no reroll to call: no flush lights, the cover stays shut
  let lastClickedItem = -1, lastClickTime = 0;
  let holdingInspect = false, holdingItemIndex = -1;
  let offers, tier, cls, plan, carriers, canHurry;
  function getOfferXs(len) {
    if (len === 1) return [112.5];
    if (len === 2) return [82, 143];
    return SELECTION_XS;
  }
  function getCarriers(len) {
    if (len === 1) return [CRADLES[1]];
    if (len === 2) return [CRADLES[0], CRADLES[2]];
    return CRADLES.slice(0, len);
  }
  function load(list, planOverride) {
    offers = (list || []).map((o) => {
      if (typeof o === "string") return { id: o, tier: getAugment(o)?.tier ?? "common" };
      return { id: o.id, tier: o.tier ?? getAugment(o.id)?.tier ?? "common", gain: o.gain ?? 1, dose: o.dose ?? null }; // gain: levels taking it gives (rarity is power); dose: a contaminated card's cost text (doses.js)
    });
    tier = bestTier(offers); cls = CLASS_OF[tier];
    plan = planOverride ?? revealPlan({ tier, kind, rng });
    carriers = getCarriers(offers.length);
    canHurry = hurryAllowed(tier, views);
  }
  load(opts.offers, opts.plan);

  const cv = document.createElement("canvas");
  cv.className = "dl-dispensary";
  cv.style.cssText = "position:relative;display:block;margin:0 auto;image-rendering:pixelated;touch-action:none;-webkit-user-select:none;user-select:none;pointer-events:auto;";
  // On a phone that is not the machine's shape, the pipes and walls carry on to the screen's edges. It waits for the camera's push-in from the arena.
  const bleed = bleedEl("assets/dose/front.png", ART_W, ART_H);
  bleed.style.transition = "opacity .2s"; bleed.style.opacity = "0";
  root.appendChild(bleed);
  root.appendChild(cv);
  const g = cv.getContext("2d");
  let S = 2;
  function fit() {
    const winW = typeof window !== "undefined" && window.innerWidth ? window.innerWidth : (typeof innerWidth !== "undefined" ? innerWidth : 360);
    const winH = typeof window !== "undefined" && window.innerHeight ? window.innerHeight : (typeof innerHeight !== "undefined" ? innerHeight : 640);
    const w = root.clientWidth || winW, h = winH - (opts.reserve ?? 0);
    S = Math.max(1, Math.min(w / ART_W, h / ART_H)); // placeholders are vectors, so fit exactly
    const dpr = typeof window !== "undefined" && window.devicePixelRatio ? window.devicePixelRatio : (typeof devicePixelRatio !== "undefined" ? devicePixelRatio : 1);
    cv.width = ART_W * S * dpr; cv.height = ART_H * S * dpr;
    cv.style.width = ART_W * S + "px"; cv.style.height = ART_H * S + "px";
    const spare = Math.max(0, h - ART_H * S); // a tall phone: the machine stands at the bottom, under the thumb, and its pipes run up to the top of the screen
    cv.style.marginTop = spare + "px";
    Object.assign(bleed.style, { left: (w - ART_W * S) / 2 + "px", top: spare + "px", transform: `scale(${S})` });
    if (g && typeof g.setTransform === "function") {
      g.setTransform(S * dpr, 0, 0, S * dpr, 0, 0); g.imageSmoothingEnabled = false;
    }
  }
  fit();
  if (typeof window !== "undefined" && window.addEventListener) window.addEventListener("resize", fit);
  else if (typeof addEventListener === "function") addEventListener("resize", fit);

  // ---- state ----
  const start = performance.now();
  const pushMs = reducedMotion || opts.chained ? 0 : pace === "cinematic" ? 800 : pod ? 300 : 400; // the camera leans in from the arena (§3); pods too, shorter, so the machine never pops in
  const swapping = opts.chained ? swapBeats(pace, tier) : null; // a later roll of one visit: the cards swap in place (dispense.js swapBeats)
  let phase = swapping ? "release" : pushMs ? "approach" : "arrival", t0 = swapping ? start : start + pushMs, beats = swapping ?? arrivalBeats(pace, carriers.length), fired = new Set();
  let pressure = 0, holding = false, holdSnd = null, cracked = 0, lastFrame = start;
  let trauma = 0, shards = [], sparks = [], puffs = [], ring = null, frozenUntil = 0;
  let lightTier = null, containerTier = plan.startTier, selected = -1, selectedAt = 0, leaving = null, flushing = null;
  let line = "", lineAt = 0, lineDur = 0, face = pod || opts.chained ? "neutral" : "off", faceUntil = 0, afterWink = false, greeted = pod || !!opts.chained; // chained: a later roll of one visit (ui/rolls.js), the machine is already up
  let handle = 0, handleV = 0, locked = false, autoPull = false, lastDetent = 0, drag = null;
  let cover = 0, coverV = 0, coverOpen = false, cord = 0, cordV = 0, refills = refillsMax, flushes = 0, pressAt = -1e9, spentAt = -1e9;
  let bledLast = false;
  if (swapping) { pressure = 1; cracked = P.cracks.length; lightTier = plan.startTier; } // the machine is already primed from the roll before
  const bleedOk = () => !pod && refills <= 0 && !!opts.bleed?.(); // FLUSH pulls once more, for a heart
  const patchOk = () => !pod && refills > 0 && !!opts.canPatch?.(); // a lit refill light trades for a heart
  const flushReady = () => phase === "choose" && (refills > 0 || bleedOk()) && !flushing;
  let finger = null, down = false, lastInput = start, boops = 0, flapAt = -1e9, pill = { x: 118, v: 0 }, idleSaid = false;
  let blinkUntil = 0, nextBlink = start + 2500, glanceUntil = 0, nextGlance = start + 9000, nextPuff = start + 6000, nextTap = 0;
  let glitchUntil = 0, nextGlitch = start + 1500 + Math.random() * 3000, delightUntil = 0, flareUntil = 0, recoilAt = -1e9, poseName = "rest";
  const headPose = { dx: 0, dy: 0, tilt: 0 }, tong = { x: 186, y: 84 }, glove = { x: 112, y: 388 };
  const sticky = VEY_STICKIES[Math.floor(rng() * VEY_STICKIES.length)];
  const humSnd = pod ? null : audio?.hum?.();

  const audioAt = (msFromNow) => audioCtx ? audioCtx.currentTime + Math.max(0, msFromNow) / 1000 : 0;
  const play = (name, ms, ...a) => { if (audio?.[name]) audio[name](audioAt(ms), ...a); };
  const kick = (amount) => { if (!reducedMotion) trauma = Math.min(1, trauma + amount); };
  const puff = (x, y, n, c = CREAM, spread = 0.04) => { if (reducedMotion) return; for (let i = 0; i < n; i++) puffs.push({ x, y, vx: (Math.random() - 0.5) * spread * 2, vy: -0.01 - Math.random() * spread, life: 350 + Math.random() * 300, age: 0, s: 2 + Math.floor(Math.random() * 3), c }); };

  function setFace(f, ms = 0) {
    if (f !== face) play("servo", 0, 0.08, f !== "sad");
    face = f; faceUntil = ms ? performance.now() + ms : 0;
  }
  function speak(text, f) {
    line = text; lineAt = performance.now(); lineDur = text.length * MS_PER_CHAR;
    afterWink = f === "wink"; setFace(f === "wink" ? "happy" : f);
    audio?.voice?.(audioAt(0), text, { mood: f, health, msPerChar: MS_PER_CHAR });
  }
  const say = (trigger) => { const l = doseLine(trigger, { mem, rng, pace }); if (l) speak(decayLine(l.text, band, rng), l.face); return !!l; };
  if (!pod && !opts.chained) { play("crt", 0); play("logo", 150, health); }

  // A beat starting: sounds, haptics and effects, scheduled `lead` ms ahead on the audio clock.
  function onBeat(b, lead) {
    switch (b.name) {
      case "rattle": play("rattle", lead, b.dur / 1000); break;
      case "thunk": play("thunk", lead); buzz(HAPTICS.thunk); kick(0.25); puff(carriers[Math.min(b.index ?? 0, carriers.length - 1)], PORT_Y + 2, 4); break;
      case "crack": crack(lead); break;
      case "tell": lightTier = plan.startTier; play("tell", lead, CLASS_OF[plan.startTier]); buzz(HAPTICS.crack); kick(0.3); cracked = 3; break;
      case "silence": audio?.duck(audioAt(lead), -30, 0.05); break;
      case "freeze": frozenUntil = performance.now() + lead + b.dur; break;
      case "burst": if (!swapping || flushes) burst(lead); break; // a swap's burst is only a marker
      case "land": land(lead, CLASS_OF[containerTier]); break;
      case "stutter": play("stutter", lead); buzz(HAPTICS.fake); if (!say("upgrade")) setFace("suspicious", 900); break;
      case "swap": containerTier = tier; lightTier = tier; shatterContainers(); land(lead + 120, cls); break;
      case "open": play("open", lead, cls); openFx(); break;
      case "vault_alarm":
        recoilAt = performance.now();
        play("alarm", lead);
        play("stutter", lead);
        kick(0.45);
        if (!say("mythic")) setFace("alarmed");
        break;
      case "vault_card": play("keycard", lead); break;
      case "vault_bolts":
        for (let i = 0; i < 4; i++) {
          play("bolt", lead + i * 120, i === 3);
          setTimeout(() => kick(i === 3 ? 0.35 : 0.15), lead + i * 120);
        }
        buzz(HAPTICS.land[4]);
        play("alarm", lead + 300);
        break;
      case "vault_sigh": play("sigh", lead); puff(CRADLES[1], FLOOR_Y - 30, 10, CREAM, 0.06); break;
      case "vault_door": play("door", lead); break;
      case "vault_hush": audio?.duck(audioAt(lead), -30, 0.05); break;
      case "rise":
        play("sting", lead, cls); audio?.duck(audioAt(lead + 300), -8, 1.5); delightUntil = performance.now() + 900;
        if (cls >= 3) flareUntil = performance.now() + 1200;
        if (tier === "mythic" || !say(tier)) setFace(cls >= 3 ? "sparkle" : "happy", 1200);
        break;
    }
  }
  function land(lead, c) {
    play("land", lead, c); buzz(HAPTICS.land[c]); kick([0, 0.05, 0.25, 0.4, 0.6][c]);
    for (const x of carriers) { if (c >= 2) puff(x, FLOOR_Y - 4, c * 2, c === 3 ? FROST : CREAM); }
    if (c === 4) for (let i = 0; i < 14; i++) puffs.push({ x: 10 + Math.random() * 205, y: GLASS.y, vx: 0, vy: 0.03 + Math.random() * 0.03, life: 900, age: -Math.random() * 300, s: 1, c: CREAM_SH });
  }
  function openFx() {
    if (reducedMotion) return;
    for (const x of carriers) {
      if (cls === 1) for (let i = 0; i < 8; i++) sparks.push({ x: x - 6, y: FLOOR_Y - 34, vx: -0.02 - Math.random() * 0.06, vy: -0.05 - Math.random() * 0.05, life: 600, age: 0, c: i % 2 ? CREAM : STEEL_LT });
      if (cls === 3) for (let i = 0; i < 10; i++) puffs.push({ x, y: FLOOR_Y - 12, vx: (i % 2 ? 1 : -1) * (0.02 + Math.random() * 0.04), vy: 0.002, life: 900, age: -i * 30, s: 3, c: FROST });
    }
  }
  function crack(lead = 0) { cracked++; play("crack", lead, cracked); buzz(HAPTICS.crack); kick(0.2); if (!reducedMotion) frozenUntil = performance.now() + lead + 40; }
  function burst(lead = 0) {
    play("burst", lead, cls); buzz(HAPTICS.burst); kick(0.45 + 0.12 * cls);
    ring = { at: performance.now() + lead, dur: 400 };
    if (reducedMotion) return;
    for (const x of carriers) {
      for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.7 + (rng() - 0.5) * 0.4, v = 0.09 + rng() * 0.08; shards.push({ x, y: FLOOR_Y - 18, vx: Math.cos(a) * v, vy: Math.sin(a) * v, w: 4 + Math.floor(rng() * 4), h: 3 + Math.floor(rng() * 3), life: 400 + rng() * 400, age: -lead, c: i % 2 ? STEEL_HI : BRASS }); }
      for (let i = 0; i < 10 + cls * 6; i++) { const a = rng() * Math.PI * 2, v = 0.04 + rng() * 0.12; sparks.push({ x, y: FLOOR_Y - 18, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.05, life: 300 + rng() * 500, age: -lead, c: i % 3 ? CLASS_COLOR[plan.startTier] : CREAM }); }
    }
  }
  function shatterContainers() {
    if (reducedMotion) return;
    for (const x of carriers) for (let i = 0; i < 6; i++) { const a = rng() * Math.PI * 2, v = 0.06 + rng() * 0.08; shards.push({ x, y: FLOOR_Y - 20, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.06, w: 3 + Math.floor(rng() * 3), h: 3, life: 500, age: 0, c: CLASS_COLOR[plan.startTier] }); }
  }

  function startPhase(name, list) { phase = name; beats = list; t0 = performance.now(); fired = new Set(); }
  function toBuild() {
    if (P.hold) { startPhase("build", []); return; }
    const b = buildBeats(pace);
    if (!b.length) { toRelease(); return; }
    startPhase("autobuild", b);
  }
  function toRelease() { holdSnd?.stop(); holdSnd = null; holding = false; locked = false; pressure = 1; startPhase("release", releaseBeats(pace, tier, plan)); }

  // ---- the controls (§4) ----
  // The release handle locks at the bottom of its travel. On hold paces you keep holding it while the pressure builds.
  function lockHandle() {
    locked = true; autoPull = false; handle = 1; handleV = 0;
    play("clack", 0); buzz(HAPTICS.clack); kick(0.08);
    if (phase === "await") {
      if (P.hold) { holding = true; if (audio) holdSnd = audio.hold(); startPhase("build", []); }
      else { toBuild(); setTimeout(() => { locked = false; }, 150); }
    } else if (phase === "build") { holding = true; if (audio && !holdSnd) holdSnd = audio.hold(); }
  }
  function releaseHandle() { if (locked && phase === "build") { holding = false; locked = false; } }
  function inspect(i) {
    selected = i; selectedAt = performance.now();
    play("printer", 0); play("servo", 0, 0.16, true); buzz(HAPTICS.tick);
  }
  function take(i) {
    leaving = { i, at: performance.now() }; noteTaken(mem); selected = i;
    play("whoosh", 0); play("suck", 300); buzz(HAPTICS.clack);
    if (!say("taken")) setFace("happy");
    phase = "leaving";
    setTimeout(() => { destroy(); onPick(offers[i].id); }, opts.more ? 600 : 900); // more: another roll follows in this visit, so no pull-back
  }
  function toggleCover() {
    if (phase !== "choose" || (refills <= 0 && !bleedOk())) { play("detent", 0, 0); return; } // locked: nothing left to flush
    coverOpen = !coverOpen; play("cover", 0); buzz(HAPTICS.tick);
    if (coverOpen) setFace("suspicious", 900);
  }
  function flush() {
    const bled = refills <= 0;
    if (bled && !bleedOk()) return;
    if (!bled) refills--;
    bledLast = bled; flushes++; coverOpen = false; selected = -1; cord = 1; spentAt = performance.now();
    play("cord", 0); play("tink", 120); play("suck", 150); play("whoosh", 260); buzz(HAPTICS.flush);
    recoilAt = performance.now(); if (bled) speak(TRADE_LINES.blood, "happy"); else if (!say(flushes >= 3 ? "flush3" : "flush")) setFace("suspicious", 900);
    flushing = { at: performance.now() };
  }
  function finishFlush() {
    flushing = null;
    const list = opts.reroll?.();
    if (!list) { if (!bledLast) refills++; return; } // refused (nothing else to offer): the flush is given back, never eaten (a refused blood flush took no heart)
    load(list);
    pressure = 0; cracked = 0; lightTier = null; containerTier = plan.startTier; shards = []; sparks = []; ring = null;
    handle = 0; locked = false; idleSaid = false; lastInput = performance.now();
    selected = -1; selectedAt = 0;
    startPhase("arrival", arrivalBeats(pace, carriers.length));
  }
  function boop() {
    boops++; recoilAt = performance.now(); play("servo", 0, 0.1, false); buzz(HAPTICS.tick);
    if (boops <= BOOP_LINES.length) speak(BOOP_LINES[boops - 1], "worried"); else setFace("worried", 900);
  }

  // ---- input ----
  const toArt = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * ART_W, y: (e.clientY - r.top) / r.height * ART_H }; };
  const inBox = (p, x, y, w, h) => p.x >= x && p.x < x + w && p.y >= y && p.y < y + h;
  const headAt = () => ({ x: HEAD.x + headPose.dx, y: HEAD.y + headPose.dy });
  const itemAt = (p) => {
    if (phase !== "choose") return -1;
    const hasFront = !!getSheet("dose/front");
    if (!hasFront) {
      if (selected >= 0 && Math.abs(p.x - INSPECT.x) < 24 && Math.abs(p.y - INSPECT.y) < 24) return selected;
      if (p.y < RISE_Y - 26 || p.y > FLOOR_Y + 8) return -1;
      const xs = carriers; let best = -1; xs.forEach((x, i) => { if (Math.abs(p.x - x) < 30) best = i; });
      return best < offers.length ? best : -1;
    }
    const xs = getOfferXs(offers.length);
    for (let i = 0; i < offers.length; i++) {
      const x = xs[i] ?? 112.5, y = i === selected ? 222 : 236;
      if (Math.abs(p.x - x) <= 26 && Math.abs(p.y - y) <= 32) return i;
    }
    return -1;
  };
  function onDown(e) {
    e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ }
    if (audioCtx?.state === "suspended") audioCtx.resume();
    const p = toArt(e), now = performance.now(), t = now - t0;
    finger = p; down = true; lastInput = now; idleSaid = false;
    if (phase === "approach" || phase === "leaving" || flushing) return;
    const h = headAt();
    if (Math.hypot(p.x - (h.x + 24), p.y - (h.y - 15)) < 7) { flapAt = now; play("detent", 0, 1); return; } // the band-aid
    if (Math.abs(p.x - h.x) < 38 && Math.abs(p.y - h.y) < 22) { boop(); return; }
    if (inBox(p, 84, 380, 56, 20)) { pill.v = (p.x < pill.x ? 1 : -1) * 0.12; play("tink", 0); return; }
    if ((phase === "await" || phase === "build") && inBox(p, HANDLE.x - 30, HANDLE.top - 10, 60, HANDLE.travel + 70)) { drag = { kind: "handle", y0: p.y - handle * HANDLE.travel / PULL_RATIO, t0: now, moved: false, vy: 0, py: p.y, pt: now }; return; }
    const hasFront = !!getSheet("dose/front");
    if (hasFront && phase === "choose" && patchOk() && inBox(p, FLUSH_STUD_X - 6, FLUSH_STUDS[0] - 6, 13, FLUSH_STUDS[3] - FLUSH_STUDS[0] + 12) && opts.patch?.()) {
      refills--; spentAt = now; play("tink", 0); play("servo", 80, 0.1); buzz(HAPTICS.clack); speak(TRADE_LINES.patch, "happy"); // ROLL FOR A PATCH
      return;
    }
    if (hasFront && phase !== "leaving" && inBox(p, 10, 298, phase === "choose" && selected >= 0 ? 28 : 52, 98)) { // the open dossier covers the right of the button
      pressAt = now;
      if (flushReady()) {
        drag = { kind: "cord", y0: p.y, t0: now, moved: false };
        play("detent", 0, 1);
        buzz(HAPTICS.tick);
      } else { // it says why (playtest 2026-11-19: the button looked live and did nothing)
        play("servo", 0, 0.05); buzz(HAPTICS.tick);
        speak(refillsMax <= 0 ? FLUSH_NO.pod : refills <= 0 ? FLUSH_NO.spent : FLUSH_NO.early, "worried");
      }
      return;
    }
    if (!hasFront && inBox(p, FLUSH.x, FLUSH.y, FLUSH.w, FLUSH.h)) { if (coverOpen && phase === "choose") drag = { kind: "cord", y0: p.y, t0: now, moved: false }; else toggleCover(); return; }
    if (phase === "choose") {
      // 1. Explicit TAKE button on counter dossier or fallback rail:
      if (selected >= 0 && (inBox(p, 170, 376, 44, 18) || (!hasFront && inBox(p, 24, 285, 142, 46)))) {
        take(selected);
        return;
      }
      // 2. Pedestal click with double-click confirmation and hold-to-inspect:
      const i = itemAt(p);
      if (i >= 0) {
        if (lastClickedItem === i && (now - lastClickTime) < 550) {
          lastClickedItem = -1;
          lastClickTime = 0;
          holdingInspect = false;
          holdingItemIndex = -1;
          take(i);
          return;
        }
        lastClickedItem = i;
        lastClickTime = now;
        inspect(i);
        drag = { kind: "item-hold", item: i, t0: now, moved: false, x0: p.x, y0: p.y };
        return;
      }
      return;
    }
    if ((phase === "arrival" || phase === "release" || phase === "autobuild") && canHurry) {
      const to = hurryTarget(beats, t);
      if (to > t) { for (const b of beats) if (b.at < to) fired.add(b); t0 -= to - t; }
      if (phase === "arrival" && t0 + phaseLength(beats) <= now) phase = "await";
    }
  }
  function onMove(e) {
    const p = toArt(e), now = performance.now();
    finger = p; lastInput = now;
    if (!drag) return;
    if (drag.kind === "item-hold") {
      if (Math.hypot(p.x - drag.x0, p.y - drag.y0) > 8) {
        drag.moved = true;
        if (holdingInspect) { holdingInspect = false; holdingItemIndex = -1; }
      }
      return;
    }
    if (drag.kind === "handle" && !locked && (phase === "await" || phase === "build")) {
      const raw = (p.y - drag.y0) * PULL_RATIO / HANDLE.travel; // rubber-band: the handle lags the finger
      if (Math.abs(p.y - drag.py) > 2) drag.moved = true;
      drag.vy = (p.y - drag.py) / Math.max(1, now - drag.pt); drag.py = p.y; drag.pt = now;
      handle = Math.max(0, raw < 0.8 ? raw : 0.8 + (raw - 0.8) * 0.5); // stiffer near the bottom, then it snaps home
      if (raw >= 1) lockHandle();
    }
    if (drag.kind === "cord") { cord = clamp01((p.y - drag.y0) / 22); if (Math.abs(p.y - drag.y0) > 3) drag.moved = true; }
  }
  function onUp(e) {
    const now = performance.now(), d = drag; drag = null; down = false;
    if (!d) return;
    if (d.kind === "item-hold") {
      holdingInspect = false;
      holdingItemIndex = -1;
      return;
    }
    if (d.kind === "handle") {
      if (locked) { releaseHandle(); return; }
      const flick = d.vy > 0.35, tap = !d.moved && now - d.t0 < 300;
      if (!P.hold && phase === "await" && (flick || tap)) autoPull = true; // tap paces: a flick or a tap is a full pull
    }
    if (d.kind === "cord") {
      if (cord >= 0.35 || (!d.moved && now - d.t0 < 350)) {
        cord = 1;
        flush();
      } else if (!getSheet("dose/front") && !d.moved) {
        toggleCover();
      }
    }
    if (d.kind === "item") { return; }
  }
  cv.addEventListener("pointerdown", onDown); cv.addEventListener("pointermove", onMove);
  if (typeof window !== "undefined" && window.addEventListener) {
    window.addEventListener("pointerup", onUp); window.addEventListener("pointercancel", onUp);
  } else if (typeof addEventListener === "function") {
    addEventListener("pointerup", onUp); addEventListener("pointercancel", onUp);
  }

  // ---- loop ----
  let raf = 0;
  function frame() {
    const now = performance.now(); // one clock with t0 (a rAF timestamp can lag performance.now)
    raf = requestAnimationFrame(frame);
    const dt = Math.min(200, now - lastFrame); lastFrame = now;
    const frozen = now < frozenUntil;
    const t = now - t0;
    if (phase === "approach" && now >= t0) phase = "arrival";
    if (!greeted && now > start + Math.max(250, pushMs - 150)) { greeted = true; setFace("neutral"); if (!say(kind === "reward" ? "reward" : mem.woke ? "dispatch" : "wake")) setFace("happy", 600); mem.woke = true; }
    if (phase !== "approach") for (const b of beats) if (!fired.has(b) && b.at <= t + 60) { fired.add(b); onBeat(b, Math.max(0, b.at - t)); }
    if (phase === "arrival" && t >= phaseLength(beats)) phase = "await";
    if (phase === "autobuild") { pressure = clamp01(t / P.build); if (t >= phaseLength(beats)) toRelease(); }
    if (phase === "build") {
      if (holding) pressure = Math.min(1, pressure + dt / P.holdMs);
      else pressure = Math.max(0, pressure - dt / 4000); // let go and it sighs out slowly, never resets
      holdSnd?.set(pressure);
      if (!holding && holdSnd && pressure <= 0) { holdSnd.stop(); holdSnd = null; }
      while (cracked < P.cracks.length && pressure >= P.cracks[cracked]) crack();
      if (holding && Math.floor(pressure * 12) !== Math.floor((pressure - dt / P.holdMs) * 12)) buzz(HAPTICS.tick);
      if (pressure >= 1) toRelease();
    }
    if (phase === "release" && t >= phaseLength(beats)) { phase = "choose"; lastInput = now; }
    if (drag?.kind === "item-hold" && !drag.moved && !holdingInspect) {
      if (now - drag.t0 > 280) {
        holdingInspect = true;
        holdingItemIndex = drag.item;
        play("servo", 0, 0.08, false);
        buzz(HAPTICS.tick);
      }
    }
    // the handle: tap-and-hold auto-pulls after 0.6 s; otherwise it springs back with one overshoot
    if (drag?.kind === "handle" && !drag.moved && !locked && (phase === "await" || phase === "build") && now - drag.t0 > 600) autoPull = true;
    if (autoPulls({ autoPull: opts.autoPull, phase, locked, grabbed: drag?.kind === "handle" })) autoPull = true; // DOSE pulls it himself
    if (autoPull && !locked) { handle = Math.min(1, handle + dt / 160); if (handle >= 1) lockHandle(); }
    else if (!locked && drag?.kind !== "handle") { handleV += (-handle * 0.0006 - handleV * 0.03) * dt; handle += handleV * dt; }
    const det = Math.floor(clamp01(handle) * 5);
    if (det > lastDetent && det < 5) { play("detent", 0, det); buzz(HAPTICS.detent); }
    lastDetent = det;
    if (drag?.kind !== "cord") { // the chain springs back up and settles (a damped spring, not a linear slide)
      cordV += (-FLUSH_SPRING.k * cord - FLUSH_SPRING.damp * cordV) * dt / 1000; cord += cordV * dt / 1000;
      if (Math.abs(cord) < 0.005 && Math.abs(cordV) < 0.05) { cord = 0; cordV = 0; }
    } else cordV = 0;
    coverV += ((coverOpen ? 1 : 0) - cover) * 0.0008 * dt - coverV * 0.02 * dt; cover += coverV * dt;
    if (flushing && now - flushing.at > 520) finishFlush();
    // DOSE's idle life (§5): one idle action at a time
    if (now > nextBlink) { blinkUntil = now + 80; nextBlink = now + 3000 + Math.random() * 3000; }
    if (now > nextGlance) { glanceUntil = now + 900; nextGlance = now + 8000 + Math.random() * 4000; }
    if (now > nextPuff) { puff(28, 6, 5); nextPuff = now + 15000 + Math.random() * 5000; }
    if (band > 0 && !reduceFx && now > nextGlitch) { glitchUntil = now + 90; nextGlitch = now + GLITCH_GAP[band] * (0.6 + Math.random()); if (Math.random() < 0.3) setFace("glitch", 120); }
    if (faceUntil && now > faceUntil) { faceUntil = 0; face = "neutral"; }
    if (afterWink && now > lineAt + lineDur) { afterWink = false; setFace("wink", 700); play("rimshot", 0); }
    const idle = phase === "choose" && selected < 0 && !down ? now - lastInput : 0;
    if (idle > 10000 && !idleSaid) { idleSaid = true; if (!say("idle")) setFace("sad", 1500); }
    if (idle > 6000 && now > nextTap) { play("tick", 0); play("tick", 120); nextTap = now + 1600; }
    pill.x += pill.v * dt; pill.v *= 0.985 ** dt; if (pill.x < 92 || pill.x > 132) { pill.v = -pill.v * 0.6; pill.x = Math.max(92, Math.min(132, pill.x)); }
    animateDose(now, dt, idle);
    if (!frozen) {
      for (const s of [...shards, ...sparks, ...puffs]) { s.age += dt; if (s.age > 0) { s.x += s.vx * dt; s.y += s.vy * dt; if (s.w) s.vy += 0.0004 * dt; else if (!s.s) s.vy += 0.0003 * dt; } }
      shards = shards.filter((s) => s.age < s.life); sparks = sparks.filter((s) => s.age < s.life); puffs = puffs.filter((s) => s.age < s.life);
    }
    trauma = Math.max(0, trauma - dt / 600);
    draw(now, t, frozen, idle);
  }

  // Head and arm targets from what's happening; springs carry them there. Pose changes get a servo chirp.
  function animateDose(now, dt, idle) {
    const inRelease = phase === "release" || phase === "choose";
    const alarm = tier === "mythic" && phase === "release" && passed("vault_alarm", now - t0) && !passed("rise", now - t0);
    let pose = "rest", tdx = 0, tdy = 0, tilt = 0;
    if (alarm) {
      pose = "alarm";
      tdy = -4;
      tdx = !reducedMotion ? Math.sin(now / 40) * 2 : 0;
      tilt = !reducedMotion ? Math.sin(now / 55) * 0.08 : 0;
      if (!reducedMotion && Math.random() < 0.25) kick(0.04);
    }
    else if (leaving && now - leaving.at > 250) { pose = "wave"; tdy = -1; }
    else if (selected >= 0 && phase !== "leaving") {
      pose = "hold";
      tdx = selected === 0 ? -2.2 : selected === 2 ? 2.2 : 0;
      tdy = 2;
      tilt = selected === 0 ? -0.06 : selected === 2 ? 0.06 : 0;
    }
    else if (coverOpen || flushing) { pose = "point"; tdx = -1; tilt = -0.05; }
    else if (idle > 10000) { pose = "rest"; tdy = 2; tilt = -0.07; }
    else if (idle > 6000) { pose = "tap"; tdx = 1; tdy = 1; }
    else if (now < delightUntil) { tdy = -1; }
    else if (phase === "await" || phase === "build") { tdx = 1; tdy = 1; tilt = 0.03; } // watching the counter
    if (!inRelease && !leaving && !flushing && pose !== "alarm") pose = "rest";
    if (pose !== poseName) { play("servo", 0, 0.14, pose !== "rest"); poseName = pose; }
    const recoil = Math.max(0, 1 - (now - recoilAt) / 300) * (reducedMotion ? 0 : -4);
    const k = Math.min(1, dt / 90);
    headPose.dx = lerp(headPose.dx, tdx, k); headPose.dy = lerp(headPose.dy, tdy + recoil, k); headPose.tilt = lerp(headPose.tilt, tilt, k);
    const tapY = Math.floor(now / 120) % 4 < 1 ? 172 : 164;
    const selXs = getOfferXs(offers.length);
    const selX = selected >= 0 ? (selXs[selected] ?? 112.5) : 112.5;
    const target = { rest: [186, 84], alarm: [204, 120], wave: [186 + Math.sin(now / 110) * 12, 62], hold: [selX + 4, 202], point: [150, 150], tap: [150, tapY] }[pose];
    const ka = Math.min(1, dt / (pose === "tap" ? 40 : 120));
    tong.x = lerp(tong.x, target[0], ka); tong.y = lerp(tong.y, target[1], ka);
    const reach = leaving || drag?.kind === "item" || drag?.kind === "handle" || drag?.kind === "cord" || (down && finger && finger.y > 280);
    const defaultGx = getSheet("dose/front") ? 186 : 112, defaultGy = getSheet("dose/front") ? 310 : 388;
    const gx = reach && finger ? Math.max(28, Math.min(197, finger.x)) : defaultGx, gy = reach && finger ? Math.max(280, finger.y + 12) : defaultGy;
    const kg = Math.min(1, dt / 70); glove.x = lerp(glove.x, leaving ? INSPECT.x : gx, kg); glove.y = lerp(glove.y, leaving ? 260 + Math.max(0, now - leaving.at - 300) * 0.15 : gy, kg);
  }
  raf = requestAnimationFrame(frame);

  // ---- drawing ----
  const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const RR = (x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h), r); g.fill(); };
  const T = (s, x, y, px, c, align = "center") => { g.font = FONT(px); g.fillStyle = c; g.textAlign = align; g.fillText(s, x, y); };
  const alpha = (a, fn) => { g.save(); g.globalAlpha = a; fn(); g.restore(); };
  const art = (name, frame, x, y) => {
    const s = getSheet(`dose/${name}`);
    if (!s?.img) return false;
    const [ax, ay] = s.anchor ?? [s.frameW / 2, s.frameH];
    g.drawImage(s.img, frame * s.frameW, 0, s.frameW, s.frameH, Math.round(x - ax), Math.round(y - ay), s.frameW, s.frameH);
    return true;
  };
  const beat = (name) => beats.find((b) => b.name === name);
  const progress = (name, t) => { const b = beat(name); return b ? clamp01((t - b.at) / Math.max(1, b.dur)) : (beats.length && phaseLength(beats) <= t ? 1 : 0); };
  const passed = (name, t) => { const b = beat(name); return !!b && t >= b.at; };

  function draw(now, t, frozen, idle) {
    const shake = reducedMotion ? [0, 0] : [0, 1].map(() => Math.round(P.shake * trauma * trauma * (Math.random() * 2 - 1)));
    g.save(); g.clearRect(0, 0, ART_W, ART_H);
    // the push-in: the machine grows out of its arena niche; the pull-back reverses it after a take
    let k = 1;
    if (phase === "approach") k = easeBack(clamp01((now - start) / pushMs));
    if (leaving && !reducedMotion && !opts.more) k = 1 - easeOut(clamp01((now - leaving.at - 600) / 300));
    bleed.style.opacity = k < 1 ? "0" : "1";
    if (k < 1) { drawArena(now); const s = 0.12 + 0.88 * k; g.translate(112.5, lerp(352, 200, k)); g.scale(s, s); g.translate(-112.5, -200); }
    g.translate(shake[0], shake[1]);
    const inRelease = phase === "release" || phase === "choose" || phase === "leaving";
    const isMythicAlarm = tier === "mythic" && inRelease && passed("vault_alarm", t) && !passed("rise", t);
    const hasFront = art("front", 0, 112.5, 400);
    if (!hasFront) {
      drawFront(now);
      drawTubes(now, t);
    }
    if (isMythicAlarm) {
      drawMythicErrorBackdrop(now, t);
    }
    if (hasFront && !(phase === "choose" || phase === "leaving" || (phase === "release" && passed("rise", t)))) drawBadgeSockets(); // the item cards stand in front of the sockets
    drawDose(now);
    drawWindow(now, t, frozen, inRelease);
    if (!hasFront) drawArm();
    drawFrontText(now, t);
    drawRolls(now);
    drawDiver();

    // 1. Controls on background cabinet wall (HANDLE and GLOVE render BEHIND foreground pedestals):
    drawThumbZone(now);
    drawGlove(now);

    // 2. Popped-out foreground items & pedestals:
    if (hasFront && inRelease) drawSelections(now, t);

    // 3. Counter Diagnostic Terminal (or fallback rail):
    if (hasFront && inRelease && selected >= 0) {
      drawTerminalDossier(now, t);
    } else {
      drawRail(now);
    }

    drawFx(now);
    if (leaving && !hasFront) drawItem(leaving.i, now, t);

    // 4. Click-and-Hold Deep Inspection Blueprint Modal:
    if (holdingInspect && holdingItemIndex >= 0) {
      drawDeepInspectOverlay(now, holdingItemIndex);
    }
    if (isMythicAlarm) {
      drawMythicSirenOverlay(now);
      if (!reduceFx && Math.random() < 0.25) puff(112.5 + (Math.random() - 0.5) * 80, FLOOR_Y - 8, 2, PINK, 0.05);
    }
    if (depth >= 5 && !reduceFx && !isMythicAlarm) alpha(0.07, () => { const x = ((now / 3200) % 1) * 420 - 120; g.fillStyle = "#FF4058"; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 60, 0); g.lineTo(x - 40, 400); g.lineTo(x - 100, 400); g.fill(); }); // the siren sweeps past
    g.restore();
  }

  // BSL-4 Containment Breach / Red Error Screen (User: "for mythic items, I want the X to be a red error screen")
  function drawMythicErrorBackdrop(now, t) {
    // 1. High-intensity pulsing crimson red emergency flood across the cabinet
    const pulse = 0.55 + 0.3 * Math.sin(now / 70);
    alpha(pulse, () => R(-4, -4, ART_W + 8, ART_H + 8, RED));

    // 2. Heavy CRT Scanlines & Dark Raster Bars across the background
    for (let y = 0; y < ART_H; y += 4) {
      alpha(0.25, () => R(0, y, ART_W, 2, VOID));
    }
    // Rolling emergency glitch raster bar
    const rollY = Math.floor((now / 5) % (ART_H + 60)) - 30;
    alpha(0.35, () => R(0, rollY, ART_W, 16, PINK));
    alpha(0.55, () => R(0, rollY + 6, ART_W, 4, CREAM));

    // 3. Blinking emergency strobe beacons at bulkhead corners
    const strobe = Math.floor(now / 140) % 2 === 0;
    if (strobe) {
      R(6, 14, 5, 5, PINK); R(7, 15, 3, 3, CREAM);
      R(214, 14, 5, 5, PINK); R(215, 15, 3, 3, CREAM);
      R(6, 158, 5, 5, PINK); R(7, 159, 3, 3, CREAM);
      R(214, 158, 5, 5, PINK); R(215, 159, 3, 3, CREAM);
    }
  }

  // The capsule chamber in lockdown: hazard tape rolling along its top and bottom, a scanner sweeping the capsules, and corner lamps.
  function drawVaultLockdown(now) {
    const { x, y, w, h } = GLASS, tape = 7, roll = reducedMotion ? 0 : Math.floor(now / 45) % 14;
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    for (const [by, dir] of [[y, 1], [y + h - tape, -1]]) {
      R(x, by, w, tape, VOID);
      g.fillStyle = "#FFB020";
      for (let sx = x - 28; sx < x + w + 28; sx += 14) { const px = sx + roll * dir; g.beginPath(); g.moveTo(px, by + tape); g.lineTo(px + 7, by + tape); g.lineTo(px + 14, by); g.lineTo(px + 7, by); g.fill(); }
    }
    const span = h - tape * 2 - 1, phaseY = reducedMotion ? 0.5 : Math.abs(((now / 700) % 2) - 1), sy = Math.round(y + tape + phaseY * span);
    alpha(0.28, () => R(x, sy - 3, w, 7, RED));
    R(x, sy, w, 1, PINK);
    g.restore();
    const lamp = Math.floor(now / 160) % 2 ? RED : PINK;
    for (const [lx, ly] of [[x - 2, y - 2], [x + w - 2, y - 2], [x - 2, y + h - 2], [x + w - 2, y + h - 2]]) { R(lx - 1, ly - 1, 6, 6, INK); R(lx, ly, 4, 4, lamp); }
  }

  function drawMythicSirenOverlay(now) {
    // Sweeping Emergency Siren Strobe Light across the entire viewport
    const sweep = ((now / 420) % 1) * (ART_W + 140) - 70;
    alpha(0.28, () => {
      g.fillStyle = PINK;
      g.beginPath();
      g.moveTo(sweep, 0); g.lineTo(sweep + 45, 0);
      g.lineTo(sweep - 35, ART_H); g.lineTo(sweep - 80, ART_H);
      g.fill();
    });

    // Hazard Warning Chevrons on Upper Bulkhead and Lower Frame
    const off = Math.floor(now / 80) % 16;
    for (let x = -16; x < ART_W + 16; x += 16) {
      // Top header hazard chevrons
      g.fillStyle = RED;
      g.beginPath();
      g.moveTo(x + off, 0); g.lineTo(x + off + 8, 0);
      g.lineTo(x + off - 4, 10); g.lineTo(x + off - 12, 10);
      g.fill();
      // Bottom frame hazard chevrons
      g.fillStyle = VOID;
      g.beginPath();
      g.moveTo(x - off, 390); g.lineTo(x - off + 8, 390);
      g.lineTo(x - off - 4, 400); g.lineTo(x - off - 12, 400);
      g.fill();
    }
  }

  // Red CRT Marquee Monitor during Mythic Alarm
  function drawMythicMarquee(now) {
    const flash = Math.floor(now / 220) % 2 === 0;
    // Marquee frame recess (x=14..211, y=52..87)
    RR(14, 53, 197, 34, 3, flash ? RED : "#8A1127");
    R(16, 55, 193, 30, VOID);
    R(16, 55, 193, 1, flash ? PINK : RED); // top CRT edge
    R(16, 84, 193, 1, "#4A0C16"); // bottom edge
    // Red CRT raster scanlines
    for (let my = 56; my < 84; my += 2) R(16, my, 193, 1, "#2D0810");
    // Rolling glitch raster line
    const rline = 55 + Math.floor((now / 8) % 28);
    alpha(0.3, () => R(16, rline, 193, 2, PINK));

    // Emergency alert text
    const cycle = Math.floor(now / 550) % 2;
    if (cycle === 0) {
      T("! CRITICAL FAULT: CONTAINMENT BREACH !", 112.5, 66, 10, flash ? PINK : CREAM);
      const sub = (line && now < lineAt + lineDur + 2400)
        ? line.slice(0, Math.min(line.length, Math.floor((now - lineAt) / MS_PER_CHAR)))
        : "BSL-4 SYSTEM ERROR - LOCKDOWN OVERRIDDEN";
      T(sub, 112.5, 78, 8, flash ? CREAM : PEACH_LO);
    } else {
      T("! UNAUTHORIZED DISPENSE DETECTED !", 112.5, 66, 10, flash ? RED : PINK);
      const sub = (line && now < lineAt + lineDur + 2400)
        ? line.slice(0, Math.min(line.length, Math.floor((now - lineAt) / MS_PER_CHAR)))
        : "QUARANTINE PROTOCOL: SECURITY OVERRIDE";
      T(sub, 112.5, 78, 8, flash ? PEACH : CREAM);
    }
    // High-visibility golden alert corner rivets
    R(17, 56, 3, 2, BRASS_HI); R(205, 56, 3, 2, BRASS_HI);
    R(17, 82, 3, 2, BRASS_HI); R(205, 82, 3, 2, BRASS_HI);
  }

  // The arena behind the push-in: the frozen fight and DOSE's lit niche in the bottom wall (DX-11).
  function drawArena(now) {
    R(0, 0, ART_W, ART_H, INK);
    for (let x = 0; x < ART_W; x += 32) R(x, 0, 1, ART_H, WALL);
    for (let y = 0; y < ART_H; y += 32) R(0, y, ART_W, 1, WALL);
    R(0, 372, ART_W, 28, PANEL); R(92, 358, 41, 24, STEEL); RR(102, 362, 21, 10, 5, CREAM_SH);
    alpha(0.3 + 0.2 * Math.sin(now / 200), () => R(92, 382, 41, 4, PEACH));
    RR(140, 300, 6, 9, 2, MINT); [[50, 120], [160, 90], [90, 220]].forEach(([x, y]) => { g.fillStyle = "#5B3FD1"; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); });
  }

  // Dynamic text overlays onto the authentic front sheet (marquee speech, hints, plates).
  function drawFrontText(now, t) {
    const inRelease = phase === "release" || phase === "choose" || phase === "leaving";
    const isMythicAlarm = tier === "mythic" && inRelease && passed("vault_alarm", t) && !passed("rise", t);
    if (isMythicAlarm) {
      drawMythicMarquee(now);
      return;
    }
    RR(40, 57, 145, 24, 2, INK); R(42, 59, 141, 20, VOID); // the marquee's dark screen, so every line reads on the teal plate
    for (let sy = 60; sy < 78; sy += 2) R(42, sy, 141, 1, WALL);
    const shownLine = line && now < lineAt + lineDur + 2400;
    if (shownLine) {
      const n = Math.min(line.length, Math.floor((now - lineAt) / MS_PER_CHAR));
      let px = 10; g.font = FONT(px);
      while (px > 7 && g.measureText(line).width > 136) g.font = FONT(--px);
      T(line.slice(0, n), 112.5, 68, px, PEACH);
    } else {
      if (tier === "mythic" && phase === "choose") {
        if (selected < 0) {
          T("★ LEVEL 4 ANOMALY DISPENSED ★", 112.5, 64, 10, BRASS_HI);
          T("TAP AN ITEM TO INSPECT", 112.5, 73, 7, CREAM_SH);
        } else {
          T("TAP AGAIN OR PULL DOWN TO TAKE", 112.5, 68, 9, PEACH_LO);
        }
        return;
      }
      const hint = phase === "await" || (phase === "build" && !holding) ? (P.hold ? "PULL THE HANDLE AND HOLD" : "FLICK THE HANDLE")
        : phase === "choose" ? (selected < 0 ? "TAP AN ITEM TO INSPECT" : "TAP AGAIN OR PULL DOWN TO TAKE") : "";
      if (hint) {
        T(hint, 112.5, 72, 9, PEACH);
      } else {
        T("ASK DOSE", 112.5, 67, 10, BRASS_HI);
        T("PHARMACIST, PRESSURIZED", 112.5, 76, 7, CREAM_SH);
      }
    }
  }

  // The five element badges in the machine's sockets.
  function drawBadgeSockets() {
    for (const [el, x, y] of BADGE_SOCKETS) art("badges", BADGE_FRAME[el], x, y);
  }

  // The bulkhead and cabinet face (DX-03): sign, decal, Vey's sticky note, pictogram keys and the marquee DOSE talks on.
  function drawFront(now) {
    R(-4, -4, ART_W + 8, ART_H + 8, INK);
    R(0, 0, ART_W, 10, VOID); for (let x = 6; x < ART_W; x += 18) R(x, 0, 6, 10, WALL);
    R(0, 10, ART_W, 156, PANEL); R(0, 10, ART_W, 1, STEEL_HI);
    for (let x = 4; x < ART_W; x += 74) R(x, 14, 1, 150, WALL);
    for (const [x, y] of [[6, 16], [216, 16], [6, 158], [216, 158]]) R(x, y, 2, 2, STEEL_LT);
    R(22, 2, 16, 8, STEEL); for (let i = 0; i < 4; i++) R(24 + i * 4, 4, 2, 4, VOID); // the vent
    RR(112, 12, 88, 22, 3, CREAM); R(114, 30, 84, 2, CREAM_SH);
    T("ASK DOSE", 156, 22, 11, INK); T("PHARMACIST, PRESSURIZED", 156, 31, 7, CREAM_DK);
    // Dr. Vey's staff portrait, faded, kept up by DOSE (DX-03): a tired scientist in a lab coat, with DOSE's gold star
    R(112, 40, 36, 66, BRASS_LO); R(114, 42, 32, 50, CREAM_SH);
    alpha(0.85, () => {
      R(114, 42, 32, 50, CREAM_DK);
      R(123, 50, 14, 6, BRASS_DK); R(122, 54, 3, 12, BRASS_DK); R(135, 54, 3, 12, BRASS_DK); // hair
      R(125, 54, 10, 11, CREAM_SH); R(127, 58, 2, 1, INK); R(131, 58, 2, 1, INK); R(128, 62, 4, 1, PEACH_LO); // face
      R(119, 67, 22, 25, CREAM); R(129, 67, 2, 14, CREAM_SH); R(125, 67, 3, 4, STEEL_HI); // lab coat
    });
    R(112, 94, 36, 12, BRASS); T("DR. VEY", 130, 103, 8, BRASS_DK);
    R(140, 42, 5, 5, PEACH); R(141, 41, 3, 7, PEACH); // DOSE's star sticker
    g.fillStyle = CREAM; g.beginPath(); g.moveTo(114, 92); g.lineTo(114, 86); g.lineTo(120, 92); g.fill(); // a peeling corner
    // Vey's sticky note
    g.save(); g.translate(174, 54); g.rotate(-0.06); RR(-21, -14, 42, 30, 1, CREAM); R(-21, -14, 42, 3, PEACH);
    wrap(sticky, 38, FONT(7)).slice(0, 3).forEach((l, i) => T(l, 0, -3 + i * 7, 7, BRASS_DK)); g.restore();
    // pictogram keys (pill, drop, snowflake, trefoil); one goes missing at the deepest band
    ["pill", "drop", "snow", "tref"].forEach((kind, i) => {
      const x = 10 + i * 13, y = 142;
      if (band >= 2 && i === 2) { R(x, y, 11, 9, VOID); return; }
      RR(x, y, 11, 9, 2, STEEL_HI); R(x, y + 8, 11, 1, STEEL);
      if (kind === "pill") { R(x + 3, y + 3, 5, 3, CREAM); R(x + 6, y + 3, 2, 3, PINK); }
      if (kind === "drop") { R(x + 5, y + 2, 1, 2, FROST); R(x + 4, y + 4, 3, 3, FROST); }
      if (kind === "snow") { R(x + 5, y + 2, 1, 5, CREAM); R(x + 3, y + 4, 5, 1, CREAM); }
      if (kind === "tref") trefoil(x + 5.5, y + 4.5, INK);
    });
    // the marquee: every word DOSE says is on something it physically has
    R(8, 120, 156, 16, VOID); R(8, 120, 156, 1, STEEL); R(8, 135, 156, 1, STEEL_HI);
    const shownLine = line && now < lineAt + lineDur + 2400;
    if (shownLine) {
      const n = Math.min(line.length, Math.floor((now - lineAt) / MS_PER_CHAR));
      let px = 10; g.font = FONT(px);
      while (px > 7 && g.measureText(line).width > 150) g.font = FONT(--px); // sized to the full line so typing never reflows
      T(line.slice(0, n), 86, 131, px, PEACH);
    } else {
      const hint = phase === "await" || (phase === "build" && !holding) ? (P.hold ? "PULL THE HANDLE AND HOLD" : "FLICK THE HANDLE")
        : phase === "choose" ? (selected < 0 ? "TAP AN ITEM TO INSPECT" : "TAP AGAIN OR PULL DOWN TO TAKE") : "";
      if (hint) T(hint, 86, 131, 9, PEACH_LO);
    }
    // the window frame, label rail plate and thumb-zone plate
    R(8, 168, 209, 110, STEEL); R(8, 168, 209, 1, STEEL_HI);
    R(0, 278, ART_W, 56, PANEL); R(0, 278, ART_W, 1, STEEL_HI);
    R(0, 334, ART_W, 66, WALL); R(0, 334, ART_W, 1, STEEL);
    if (band >= 1) for (const [x, y] of [[9, 166], [70, 276], [150, 332], [214, 120]]) R(x, y, 3, 2, VOID); // grime at the seams
    if (band >= 2) alpha(0.5, () => R(0, 318, ART_W, 2, GLASSC)); // the water line
  }

  function trefoil(x, y, c) { R(x - 1, y - 1, 2, 2, c); for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * 2.094; R(x + Math.cos(a) * 3 - 1, y + Math.sin(a) * 3 - 1, 2, 2, c); } }

  // The brass tube network (DX-04): the carriers rattle past two glass sections before they arrive.
  function drawTubes(now, t) {
    const rattling = phase === "arrival" && beat("rattle") && t >= 0 && t < beat("rattle").dur;
    const j = rattling && !reducedMotion ? (Math.floor(now / 30) % 2) : 0;
    R(TUBE_X - 5 + j, 0, 10, MANIFOLD_Y + 4, BRASS_LO); R(TUBE_X - 3 + j, 0, 4, MANIFOLD_Y, BRASS); R(TUBE_X - 2 + j, 0, 1, MANIFOLD_Y, BRASS_HI);
    R(26, MANIFOLD_Y - 4, TUBE_X - 22, 10, BRASS_LO); R(26, MANIFOLD_Y - 2, TUBE_X - 24, 4, BRASS); R(26, MANIFOLD_Y - 2, TUBE_X - 24, 1, BRASS_HI);
    for (const x of CRADLES) { R(x - 7, MANIFOLD_Y + 4, 14, PORT_Y - MANIFOLD_Y - 4, BRASS_LO); R(x - 9, PORT_Y - 4, 18, 4, BRASS); R(x - 6, PORT_Y - 1, 12, 2, VOID); }
    for (const y of [12, 60, 112]) R(TUBE_X - 6, y, 12, 3, BRASS_HI); // flanges
    if (band >= 2) for (const [x, y] of [[TUBE_X - 4, 40], [90, MANIFOLD_Y - 1], [TUBE_X - 2, 130]]) R(x, y, 3, 3, BRASS_DK); // rust bloom
    const sections = [[20, 34], [72, 34]];
    for (const [y, h] of sections) {
      R(TUBE_X - 6, y, 12, h, GLASSC); R(TUBE_X - 6, y, 12, 1, INK); R(TUBE_X - 6, y + h - 1, 12, 1, INK);
      g.save(); g.beginPath(); g.rect(TUBE_X - 5, y + 1, 10, h - 2); g.clip();
      const list = [];
      if (rattling) { const r = beat("rattle"); for (let i = 0; i < carriers.length; i++) list.push((t / r.dur) * (MANIFOLD_Y + 60) - i * 26); }
      if (flushing) { const fk = (now - flushing.at) / 520; for (let i = 0; i < carriers.length; i++) list.push(MANIFOLD_Y - fk * (MANIFOLD_Y + 60) - i * 20); }
      for (const cy of list) { R(TUBE_X - 4, cy - 7, 8, 14, STEEL_HI); R(TUBE_X - 4, cy - 7, 8, 2, BRASS); R(TUBE_X - 4, cy + 5, 8, 2, BRASS); }
      R(TUBE_X - 4, y + 3, 1, h - 6, FROST);
      g.restore();
    }
    if (P.hold) { // the pressure gauge, on hold paces only
      const cx = 100, cy = 148, r = 8;
      g.fillStyle = BRASS; g.beginPath(); g.arc(cx, cy, r + 2, 0, 7); g.fill();
      g.fillStyle = CREAM; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
      g.fillStyle = RED; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r, -Math.PI * 0.35, -Math.PI * 0.05); g.fill();
      const a = Math.PI * (0.75 + pressure * 1.5) + (holding && !reducedMotion ? (Math.random() - 0.5) * 0.08 : 0);
      g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * (r - 2), cy + Math.sin(a) * (r - 2)); g.stroke();
    }
  }

  // DOSE (DX-01, DX-02): a capsule-pill head with a CRT face, a doctor's head mirror and a band-aid, on an accordion neck.
  function drawDose(now) {
    const hasFront = !!getSheet("dose/front");
    const hx = HEAD.x + headPose.dx, hy = (hasFront ? 194 : HEAD.y) + headPose.dy;
    if (!hasFront) {
      R(HEAD.x - 15, 114, 30, 6, STEEL); R(HEAD.x - 15, 114, 30, 1, STEEL_LT);
      const segs = Math.max(4, Math.round((114 - (hy + 18)) / 4));
      for (let i = 0; i < segs; i++) { const k = i / segs, y = 114 - (i + 1) * ((114 - (hy + 18)) / segs); R(lerp(HEAD.x, hx, k) - 6, y, 12, 3, i % 2 ? STEEL_LT : STEEL_HI); }
    }
    g.save(); g.translate(hx, hy); g.rotate(reducedMotion ? 0 : headPose.tilt);
    const hasHead = art("head", 0, 0, hasFront ? 0 : 20);
    if (!hasHead) {
      R(-1, -30, 2, 10, STEEL_LT); // the head-mirror stalk
      const vault = tier === "mythic" && phase === "release" && passed("vault_alarm", now - t0) && !passed("rise", now - t0);
      const breathe = [CREAM_SH, CREAM, PEACH][Math.floor((Math.sin(now / 320) + 1) * 1.49)];
      const mirror = vault ? (Math.floor(now / 100) % 2 ? RED : PINK) : now < flareUntil ? "#FFFFFF" : breathe;
      if ((now < flareUntil || vault) && !reduceFx) alpha(vault ? 0.75 : 0.5, () => { for (let i = 0; i < 8; i++) { const a = i * 0.785 + now / 250; R(Math.cos(a) * 11 - 1, -34 + Math.sin(a) * 11 - 1, 2, 2, vault ? RED : PEACH); } });
      g.fillStyle = BRASS; g.beginPath(); g.arc(0, -34, 7, 0, 7); g.fill();
      g.fillStyle = mirror; g.beginPath(); g.arc(0, -34, 5, 0, 7); g.fill(); R(-1, -35, 2, 2, INK);
      RR(-36, -20, 72, 40, 20, INK); RR(-35, -19, 70, 38, 19, CREAM); // the capsule
      g.save(); g.beginPath(); g.rect(-36, 0, 72, 21); g.clip(); RR(-35, -19, 70, 38, 19, CREAM_SH); g.restore();
      R(-35, -1, 70, 2, CREAM_DK);
      RR(-29, -16, 58, 15, 7, VOID); // the screen
      const talking = line && now < lineAt + lineDur && line[Math.floor((now - lineAt) / MS_PER_CHAR)] !== " ";
      for (let i = 0; i < 3; i++) R(-15, 5 + i * 4, 30, 2, talking && (Math.floor(now / 70) + i) % 2 ? PEACH : CREAM_DK); // the grille
    }
    drawFace(now, hx, hy);
    if (!hasHead) {
      // the band-aid over the crack: flat when crisp, lifting at band 1, hanging by a corner at band 2
      const flap = Math.max(0, 1 - (now - flapAt) / 400) * Math.sin((now - flapAt) / 40) * 0.5;
      g.save(); g.translate(24, -15); g.rotate([0.6, 0.95, 1.6][band] + flap); if (band === 2) g.translate(3, 4);
      R(-7, -2, 14, 5, PEACH_DIM); R(-2, -2, 4, 5, CREAM); R(-7, -2, 14, 1, PEACH); g.restore();
      if (band >= 2 && !reduceFx) for (let i = 0; i < 3; i++) if (Math.random() < 0.5) R(20 + Math.random() * 6, -14 + Math.random() * 5, 1, 1, CREAM);
    }
    g.restore();
  }

  // The face is a screen: expressions are pixel swaps inside one fixed rectangle, so the silhouette never changes.
  function drawFace(now, hx, hy) {
    let f = face;
    const isMythicAlarm = tier === "mythic" && phase === "release" && passed("vault_alarm", now - t0) && !passed("rise", now - t0);
    if (isMythicAlarm) {
      f = (Math.floor(now / 140) % 4 === 1) ? "glitch" : "alarmed";
    } else if (now < blinkUntil && ["neutral", "happy", "worried", "suspicious"].includes(f)) f = "blink";
    const faceIdx = f === "blink" ? 9 : Math.max(0, FACES.indexOf(f));
    const hasFront = !!getSheet("dose/front");
    let lx = 0, ly = 0;
    if (now < glanceUntil) { lx = 1; ly = 0; }
    else if (finger) {
      lx = Math.round(Math.max(-2, Math.min(2, (finger.x - hx) / 50)));
      ly = Math.round(Math.max(-1, Math.min(1, (finger.y - (hy - 57)) / 80)));
    }
    if (art("faces", faceIdx, lx, (hasFront ? -57 : -18) + ly)) return;
    if (now < glanceUntil) { lx = 2; ly = -1; }
    else if (finger) { lx = Math.round(Math.max(-1, Math.min(1, (finger.x - hx) / 50)) * 2); ly = Math.round(Math.max(-1, Math.min(1, (finger.y - hy) / 80))); }
    else { lx = 0; ly = 0; }
    const slip = now < glitchUntil ? 2 : 0;
    g.save(); g.beginPath(); g.roundRect(-29, -16, 58, 15, 7); g.clip();
    for (let y = -15; y < -1; y += 2) R(-29, y, 58, 1, WALL); // scanlines
    if (!reduceFx) { const bar = -16 + ((now / 40) % 30); R(-29, bar, 58, 2, STEEL); } // the slow rolling bar
    if (band >= 1) R(-29, -4, 58, 1, VOID); // one dead row
    const drawEyes = (c, ox) => {
      const E = (x, y, w, h) => R(x + lx + ox, y + ly + slip, w, h, c);
      const eye = (cx, kind) => {
        const cy = -9;
        if (kind === "open") { E(cx - 2, cy - 3, 4, 6); E(cx - 3, cy - 2, 6, 4); }
        if (kind === "blink") E(cx - 3, cy, 6, 1);
        if (kind === "happy") for (const [x, y] of [[-3, 0], [-2, -1], [-1, -2], [0, -2], [1, -1], [2, 0]]) E(cx + x, cy + y, 1, 2);
        if (kind === "sparkle") { E(cx - 1, cy - 4, 2, 8); E(cx - 4, cy - 1, 8, 2); E(cx - 3, cy - 3, 1, 1); E(cx + 2, cy + 2, 1, 1); }
        if (kind === "line") E(cx - 3, cy, 6, 2);
        if (kind === "half") E(cx - 3, cy - 1, 6, 3);
        if (kind === "small") E(cx - 2, cy - 2, 4, 5);
        if (kind === "narrow") E(cx - 3, cy - 1, 6, 2);
        if (kind === "dot") E(cx - 1, cy, 2, 2);
      };
      const brow = (cx, s) => { for (let i = 0; i < 3; i++) E(cx - 3 + i * 2, -15 + (s > 0 ? i : 2 - i) * 1, 2, 1); };
      const L = -11, Rx = 11;
      ({
        neutral: () => { eye(L, "open"); eye(Rx, "open"); },
        blink: () => { eye(L, "blink"); eye(Rx, "blink"); },
        happy: () => { eye(L, "happy"); eye(Rx, "happy"); },
        sparkle: () => { eye(L, "sparkle"); eye(Rx, "sparkle"); },
        wink: () => { eye(L, "happy"); eye(Rx, "line"); },
        suspicious: () => { eye(L, "half"); eye(Rx, "half"); brow(L, 1); brow(Rx, -1); },
        worried: () => { eye(L, "small"); eye(Rx, "small"); brow(L, -1); brow(Rx, 1); },
        alarmed: () => { eye(L, "narrow"); eye(Rx, "narrow"); brow(L, 1); brow(Rx, -1); },
        sad: () => { eye(L, "half"); eye(Rx, "half"); brow(L, -1); brow(Rx, 1); },
        glitch: () => { eye(L, "open"); E(Rx - 6, -10, 8, 2); E(Rx - 2, -7, 6, 1); },
        off: () => { if (Math.floor(now / 500) % 2) eye(0, "dot"); },
      })[f]?.();
    };
    if (f !== "off") { drawEyes(PEACH_LO, -1); drawEyes(PEACH_LO, 1); } // the phosphor glow, in palette
    if (slip && band >= 2 && !reduceFx) drawEyes(FROST, 1);
    drawEyes(PEACH, 0);
    g.restore();
  }

  // DOSE's arm (DX-02): two bones from the cabinet, solved to reach the tong target, elbow up.
  function drawArm() {
    const [l1, l2] = ARM;
    const dx = tong.x - PIVOT.x, dy = tong.y - PIVOT.y, d = Math.max(Math.abs(l1 - l2) + 1, Math.min(l1 + l2 - 1, Math.hypot(dx, dy)));
    const base = Math.atan2(dy, dx), a = Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d));
    const elbows = [base + a, base - a].map((e) => ({ x: PIVOT.x + Math.cos(e) * l1, y: PIVOT.y + Math.sin(e) * l1 }));
    const onScreen = elbows.filter((e) => e.x <= 214), el = onScreen.length ? onScreen.reduce((a, b) => (a.y < b.y ? a : b)) : elbows[0].x < elbows[1].x ? elbows[0] : elbows[1]; // elbow up, never off the edge
    const tip = { x: PIVOT.x + Math.cos(base) * d, y: PIVOT.y + Math.sin(base) * d };
    g.lineCap = "round";
    for (const [w, c] of [[6, INK], [4, STEEL_LT]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(PIVOT.x, PIVOT.y); g.lineTo(el.x, el.y); g.lineTo(tip.x, tip.y); g.stroke(); }
    const dir = Math.atan2(tip.y - el.y, tip.x - el.x), open = poseName === "hold" ? 0.15 : poseName === "wave" ? 0.5 : 0.3;
    g.strokeStyle = BRASS_HI; g.lineWidth = 2;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(tip.x, tip.y); g.lineTo(tip.x + Math.cos(dir + s * open) * 9, tip.y + Math.sin(dir + s * open) * 9); g.stroke(); }
    for (const p of [PIVOT, el, tip]) { g.fillStyle = BRASS; g.beginPath(); g.arc(p.x, p.y, 3, 0, 7); g.fill(); R(p.x - 1, p.y - 1, 1, 1, BRASS_HI); }
    R(PIVOT.x - 8, PIVOT.y - 4, 16, 8, STEEL); R(PIVOT.x - 8, PIVOT.y - 4, 16, 1, STEEL_LT);
  }

  // The counter window: carriers land and open behind thick glass that reflects the frozen fight.
  function drawWindow(now, t, frozen, inRelease) {
    const hasFront = !!getSheet("dose/front");
    g.save(); g.beginPath(); g.rect(GLASS.x, GLASS.y, GLASS.w, GLASS.h); g.clip();
    if (!hasFront) {
      R(GLASS.x, GLASS.y, GLASS.w, GLASS.h, VOID);
      alpha(0.12, () => { // the fight behind you, reflected (C4 draws the real arena buffer here)
        for (let x = GLASS.x; x < 225; x += 16) R(x, GLASS.y, 1, GLASS.h, STEEL_HI);
        [[52, 200], [88, 244], [170, 196]].forEach(([x, y]) => { g.fillStyle = "#5B3FD1"; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); });
        RR(150, 236, 5, 8, 2, MINT);
      });
      if (!reduceFx) alpha(0.06, () => R(GLASS.x, GLASS.y + ((now / 60) % GLASS.h), GLASS.w, 6, FROST)); // caustic shimmer
      for (const x of CRADLES) { R(x - 16, FLOOR_Y, 32, 4, STEEL); R(x - 14, FLOOR_Y, 28, 1, STEEL_HI); }
    }
    if (lightTier) alpha(0.12, () => R(GLASS.x, GLASS.y, GLASS.w, GLASS.h, CLASS_COLOR[lightTier])); // container light fills the window
    const isMythicAlarm = tier === "mythic" && inRelease && passed("vault_alarm", t) && !passed("rise", t);
    if (isMythicAlarm) {
      alpha(0.45, () => R(GLASS.x, GLASS.y, GLASS.w, GLASS.h, VOID)); // the chamber goes dark, so the capsules stand out against the alarm
    }
    const burstDone = inRelease && passed("burst", t);
    const sucked = flushing ? clamp01((now - flushing.at) / 260) : 0;
    if (!burstDone && phase !== "approach") carriers.forEach((x, i) => drawCarrier(x, i, now, t, frozen));
    if (burstDone && !pod && sucked < 1) carriers.forEach((x) => drawContainer(x, now, t, sucked));
    if (isMythicAlarm) drawVaultLockdown(now);
    if (!hasFront && inRelease && (passed("rise", t) || phase !== "release")) offers.forEach((o, i) => { if (!leaving || i !== leaving.i) drawItem(i, now, t); });
    g.restore();
    if (phase === "choose" && !hasFront) offers.forEach((o, i) => { const x = carriers[i] ?? 112.5; T(getAugment(o.id).name.slice(0, 13).toUpperCase(), x, FLOOR_Y + 8, 7, i === selected ? CREAM : CREAM_SH); });
    if (!hasFront) {
      alpha(0.5, () => { g.fillStyle = FROST; g.beginPath(); g.moveTo(GLASS.x + 10, GLASS.y + GLASS.h); g.lineTo(GLASS.x + 16, GLASS.y + GLASS.h); g.lineTo(GLASS.x + 74, GLASS.y); g.lineTo(GLASS.x + 68, GLASS.y); g.fill(); }); // the glass streak
      R(GLASS.x, GLASS.y, GLASS.w, 1, INK);
    }
    if (boops > BOOP_LINES.length) { g.save(); g.translate(40, 190); g.rotate(0.05); RR(-22, -9, 44, 20, 1, CREAM); wrap(BOOP_NOTE, 40, FONT(7)).slice(0, 2).forEach((l, i) => T(l, 0, -1 + i * 7, 7, BRASS_DK)); g.restore(); }
  }

  // The Lamson carrier (DX-05): brass caps, felt rings, a latch band and a viewing slit that leaks the light.
  function drawCarrier(x, i, now, t, frozen) {
    let y = FLOOR_Y, sq = 0, b = null;
    if (phase === "arrival") {
      const th = beats.filter((b) => b.name === "thunk");
      b = th[Math.min(i, th.length - 1)];
      if (!b || t < b.at - 140) return;
      const fall = clamp01((t - (b.at - 140)) / 140);
      y = PORT_Y + (FLOOR_Y - PORT_Y) * fall * fall;
      if (t > b.at) sq = 1 - clamp01((t - b.at) / b.dur);
    }
    const p = phase === "release" ? 1 : pressure;
    const rattle = reducedMotion ? 0 : Math.round((holding || phase === "autobuild" ? p * 2 : 0) * (Math.random() * 2 - 1));
    const w = 24 + Math.round(sq * 4), h = 40 - Math.round(sq * 4), left = x - w / 2 + rattle, top = y - h;
    const lc = lightTier ? CLASS_COLOR[lightTier] : PRESSURE_COLOR; // neutral pressure light while building; the class only from the final crack
    if (p > 0 || lightTier) drawRays(x + rattle, top + h / 2, lightTier ? 30 + (phase === "release" ? progress("tell", t) * 8 : 0) : 14 + p * 16, lc, lightTier ? 0.9 : 0.25 + p * 0.5, now);
    
    // Choose authentic carrier frame:
    let cFrame = 0;
    if (phase === "arrival" && b) {
      if (t < b.at) cFrame = 1; // descent blur
      else if (sq > 0.3) cFrame = 3; // landing squash
      else if (sq > 0) cFrame = 2; // air cushion
    } else if (phase === "release" || cracked > 0 || lightTier) {
      cFrame = 4; // glowing cracked seams
    }
    if (art("carrier", cFrame, x + rattle, y)) return;
    R(left, top + 4, w, h - 8, STEEL_HI); R(left + w - 6, top + 4, 6, h - 8, STEEL);
    R(left - 1, top, w + 2, 5, BRASS); R(left - 1, top, w + 2, 1, BRASS_HI); R(left - 1, top + h - 5, w + 2, 5, BRASS);
    R(left, top + 5, w, 2, PEACH_DIM); R(left, top + h - 7, w, 2, PEACH_DIM); // felt rings
    R(left, top + h / 2 - 2, w, 4, BRASS_LO); // the latch band
    R(x - 1 + rattle, top + 9, 2, h - 18, p > 0 && !lightTier ? lc : VOID); // the viewing slit
    if (p > 0 && !lightTier) alpha(0.3 + p * 0.7, () => R(left, top + h / 2 - 1, w, 2, lc));
    const seams = Math.max(cracked, lightTier ? 3 : 0);
    for (let s = 0; s < seams; s++) { const sy = top + 9 + s * 9; R(left + 3, sy, w - 6, 1, lc); if (s >= 1) R(left + 6 + s * 3, sy - 3, 1, 4, lc); }
    if (frozen && phase === "release") R(left - 1, top, w + 2, h, CREAM); // one silhouette flash on the freeze
  }

  function drawRays(cx, cy, reach, color, a, now) {
    g.save(); g.fillStyle = color;
    for (let band = 0; band < 3; band++) {
      g.globalAlpha = a * [0.25, 0.45, 0.9][band];
      const len = reach * [1, 0.7, 0.4][band];
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2 + (reducedMotion ? 0 : Math.sin(now / 300 + i) * 0.04), wd = 0.12;
        g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(ang - wd) * len, cy + Math.sin(ang - wd) * len); g.lineTo(cx + Math.cos(ang + wd) * len, cy + Math.sin(ang + wd) * len); g.fill();
      }
      R(cx - len / 3, cy - len / 3, (len / 3) * 2, (len / 3) * 2, color);
    }
    g.restore();
  }

  // The containers (DX-06): heavier hardware each class, and each opens its own way (§7).
  function drawContainer(x, now, t, sucked) {
    const c = CLASS_OF[containerTier], col = CLASS_COLOR[containerTier];
    const land = beat("swap") && t >= beat("swap").at ? clamp01((t - beat("swap").at - 80) / 160) : progress("land", t);
    const y = FLOOR_Y - (1 - easeOut(land)) * 60 - sucked * 80;
    const st = beat("stutter"), stutter = st && t >= st.at && t < st.at + st.dur;
    const jx = stutter && !reducedMotion ? (Math.floor(now / 40) % 2 ? 2 : -2) : 0;
    const o = tier === "mythic" ? 0 : progress("open", t);
    if (beat("swap") && t >= beat("swap").at && land <= 0) return; // the lower container just shattered
    g.save(); g.translate(Math.round(x + jx), Math.round(y));
    if (stutter && Math.floor(now / 50) % 2) g.globalAlpha = 0.6;
    
    // Animate container unboxing:
    let cFrame = 0;
    if (c === 4) {
      const door = progress("vault_door", t), bolts = progress("vault_bolts", t);
      cFrame = door > 0.5 ? 3 : door > 0.05 ? 2 : bolts > 0.05 ? 1 : 0;
    } else {
      cFrame = Math.min(3, Math.floor(o * 3.99));
    }
    if (art(`bsl${c}`, cFrame, 0, 0)) { g.restore(); return; }
    if (c === 1) { // the heat-sealed pouch: rips along the notch
      RR(-16, -36 + (o > 0 ? 8 : 0), 32, 36 - (o > 0 ? 8 : 0), 4, CREAM_SH); RR(-12, -26, 24, 16, 3, GLASSC); R(-10, -24, 2, 12, FROST);
      R(-11, -9, 22, 7, CREAM); trefoil(-6, -5.5, INK); T("1", 5, -3, 8, INK);
      g.save(); g.translate(-o * 16, -o * 28); g.rotate(-o * 1.3); R(-16, -36, 32, 8, CREAM_SH); R(-16, -36, 32, 2, CREAM); R(13, -33, 3, 2, INK); g.restore();
    } else if (c === 2) { // the twist-lock canister: a quarter turn, two clicks, then the cap pops and spins off
      R(-14, -40, 28, 40, STEEL_HI); R(8, -40, 6, 40, STEEL); R(-14, -26, 28, 5, col);
      g.fillStyle = INK; g.beginPath(); g.arc(0, -12, 5, 0, 7); g.fill(); trefoil(0, -12, CREAM);
      const twist = Math.min(1, o * 2), pop = Math.max(0, o * 2 - 1);
      const cw = Math.max(4, 32 * Math.abs(Math.cos(pop * 7)));
      g.save(); g.translate(pop * 30, -pop * 90); // the cap spins off out of the window
      R(-cw / 2, -48, cw, 8, BRASS); for (let k = 0; k < cw - 2; k += 3) R(-cw / 2 + 1 + ((k + twist * 6) % (cw - 2)), -47, 1, 6, BRASS_LO);
      if (!pop) { R(-18 + twist * 3, -46, 3, 4, BRASS_HI); R(15 - twist * 3, -46, 3, 4, BRASS_HI); }
      g.restore();
    } else if (c === 3) { // the cryo dewar: the valve spins, the cage unfolds, frost rolls out
      R(-15, -8, 30, 8, BRASS); R(-15, -8, 30, 1, BRASS_HI); R(-15, -56, 30, 5, BRASS);
      RR(-10, -51, 20, 43, 6, GLASSC); alpha(0.55, () => R(-6, -42, 12, 28, col)); R(-8, -48, 2, 32, FROST); R(4, -46, 1, 4, CREAM);
      g.strokeStyle = BRASS_LO; g.lineWidth = 2;
      for (const bx of [-14, -7, 7, 14]) { const lean = Math.sign(bx) * o * (Math.abs(bx) > 10 ? 0.9 : 0.5); g.beginPath(); g.moveTo(bx, -8); g.lineTo(bx + Math.sin(lean) * 44, -8 - Math.cos(lean) * 44); g.stroke(); }
      g.save(); g.translate(0, -61); g.rotate(o * 12); g.strokeStyle = BRASS_HI; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, 4, 0, 7); g.moveTo(-4, 0); g.lineTo(4, 0); g.moveTo(0, -4); g.lineTo(0, 4); g.stroke(); g.restore();
      R(-1, -58, 2, 3, BRASS);
    } else drawVault(now, t);
    g.restore();
  }

  // The BSL-4 quarantine vault: Vey's keycard, four dog-bolts, the handwheel, then the door and the orange light.
  function drawVault(now, t) {
    const col = CLASS_COLOR.mythic;
    R(-26, -62, 52, 62, STEEL); R(-26, -62, 52, 2, STEEL_LT);
    for (let i = 0; i < 6; i++) { R(-26 + i * 9, -62, 4, 4, BRASS); R(-22 + i * 9, -62, 5, 4, INK); } // hazard chevrons, in brass
    const door = progress("vault_door", t), bolts = progress("vault_bolts", t);
    R(-19, -52, 38, 46, VOID);
    if (door > 0) drawRays(0, -29, 10 + door * 30, col, 0.5 + door * 0.4, now);
    const dw = Math.round(38 * (1 - easeOut(door)));
    R(-19, -52, dw, 46, STEEL_HI); R(-19 + dw - 2, -52, 2, 46, STEEL);
    if (dw > 20) { g.save(); g.translate(-19 + dw / 2, -29); g.rotate(bolts * 6); g.strokeStyle = CREAM_SH; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 7, 0, 7); g.moveTo(-7, 0); g.lineTo(7, 0); g.moveTo(0, -7); g.lineTo(0, 7); g.stroke(); g.restore(); }
    for (let i = 0; i < 4; i++) { const out = bolts * 4 > i ? 0 : 4; R(15 + out, -48 + i * 11, 6, 3, STEEL_LT); }
    const lamp = Math.floor(now / 150) % 2 ? RED : PINK; R(-24, -60, 4, 4, lamp); R(20, -60, 4, 4, lamp); // high-urgency alarm flash
    const card = progress("vault_card", t);
    R(21, -32, 5, 9, INK); R(22, -31, 3, 2, passed("vault_beep", t) ? MINT_SH : RED);
    if (passed("vault_card", t) && !passed("vault_door", t)) { const cx = 42 - card * 18; R(cx, -36, 15, 10, CREAM); R(cx + 2, -34, 4, 5, CREAM_DK); R(cx + 8, -34, 5, 1, INK); R(cx + 8, -31, 4, 1, INK); }
  }

  // An item: risen on its light column, lifted to the glass by the tongs when inspected, into the glove when taken.
  function drawItem(i, now, t) {
    const o = offers[i], col = CLASS_COLOR[o.tier];
    const hasFront = !!getSheet("dose/front");
    const riseY = hasFront ? 252 : RISE_Y;
    const inspectY = hasFront ? 246 : INSPECT.y;
    const sinkY = hasFront ? 254 : SINK_Y;
    const rise = phase === "release" ? easeOut(progress("rise", t)) : 1;
    let x = carriers[i] ?? (offers.length === 1 ? CRADLES[1] : CRADLES[i] ?? 112.5);
    const from = hasFront ? FLOOR_Y - 12 : (pod ? FLOOR_Y - 20 : FLOOR_Y - 30);
    let y = from + (riseY - from) * rise + (phase === "choose" && !reducedMotion ? Math.round(Math.sin(now / 400 + i) * 1.5) : 0);
    if (selected >= 0) {
      const k = easeOut(clamp01((now - selectedAt) / 240));
      if (i === selected) y = lerp(y, inspectY, k); else y = lerp(y, sinkY, k);
    }
    if (leaving) {
      const k = clamp01((now - leaving.at) / 450);
      if (i === leaving.i) { x = lerp(x, glove.x, easeOut(k)); y = lerp(inspectY, glove.y - 18, easeOut(k)); }
      else { y = lerp(y, PORT_Y - 10, easeOut(k)); if (k >= 1) return; }
    }
    if (flushing) { const k = clamp01((now - flushing.at) / 360); y = lerp(y, PORT_Y - 12, easeOut(k)); if (k >= 1) return; }
    if (!leaving || i !== leaving.i) {
      alpha((i === selected ? 0.6 : 0.28) * rise, () => {
        R(x - 8, y + 6, 16, Math.max(0, FLOOR_Y - y - 10), col);
        R(x - 3, y + 6, 6, Math.max(0, FLOOR_Y - y - 10), CREAM);
      });
      alpha((i === selected ? 0.35 : 0.18) * rise, () => {
        R(x - 14, y - 14, 28, 28, col);
      });
    }
    const sh = getSheet(`icons/icon_${o.id}`);
    if (sh?.img) g.drawImage(sh.img, 0, 0, sh.frameW, sh.frameH, Math.round(x - 16), Math.round(y - 16), 32, 32);
    else { RR(x - 12, y - 12, 24, 24, 4, INK); RR(x - 11, y - 11, 22, 22, 3, col); T(iconCode(o.id), x, y + 3, 10, INK); } // code-drawn placeholder until icons/icon_<id> lands
  }

  // Popped-out foreground items (DX-07): Grandiose 50x52 pedestals, 32x32 crisp icons, 1/2/3 badges, and tactile selection blimp.
  function drawSelections(now, t) {
    if (phase === "release" && !passed("rise", t)) return;
    const riseProg = phase === "release" ? progress("rise", t) : 1;
    const riseK = easeOut(riseProg);
    const xs = getOfferXs(offers.length);
    const sucked = flushing ? clamp01((now - flushing.at) / 360) : 0;

    // Render unselected pedestals first, then selected pedestal LAST so it is topmost
    const indices = offers.map((_, idx) => idx);
    indices.sort((a, b) => (a === selected ? 1 : b === selected ? -1 : 0));

    indices.forEach((i) => {
      const o = offers[i];
      if (leaving && i !== leaving.i) return;
      const col = CLASS_COLOR[o.tier];
      const isItemMythic = o.tier === "mythic";
      const startX = carriers[i] ?? (offers.length === 1 ? CRADLES[1] : CRADLES[i] ?? 112.5);
      let x = lerp(startX, xs[i] ?? 112.5, riseK);
      const isSelected = i === selected;
      const haveLvl = owned.get(o.id) || 0, toLvl = Math.min(3, haveLvl + (o.gain ?? 1));
      const el = AUGMENT_ELEMENT_MAP[o.id];

      let baseY = 236;
      if (isSelected) {
        const sk = easeOut(clamp01((now - selectedAt) / 160));
        baseY = lerp(236, 222, sk);
      } else if (selected >= 0) {
        const sk = easeOut(clamp01((now - selectedAt) / 160));
        baseY = lerp(222, 236, sk);
      }
      const hover = (phase === "choose" && !reducedMotion) ? Math.round(Math.sin(now / 450 + i * 2) * 1) : 0;
      let y = lerp(FLOOR_Y - 4, baseY, riseK) + hover;

      if (leaving && i === leaving.i) {
        const k = clamp01((now - leaving.at) / 450);
        x = lerp(xs[i] ?? 112.5, glove.x, easeOut(k));
        y = lerp(222, glove.y - 18, easeOut(k));
      }

      if (flushing) {
        y = lerp(y, PORT_Y - 20, easeOut(sucked));
        if (sucked >= 1) return;
      }

      // Grandiose reveal burst behind pedestal as it emerges
      if (phase === "release" && riseK > 0.25 && riseK < 0.95 && !reducedMotion) {
        const burstA = (isItemMythic ? 0.8 : 0.5) * (1 - Math.abs(riseK - 0.6) / 0.4);
        drawRays(x, y, isItemMythic ? 48 : 36, col, burstA, now);
      }

      // Uplight beam connecting to counter
      alpha((isSelected ? 0.45 : 0.2) * riseK, () => {
        R(x - 16, y + 24, 32, Math.max(0, 274 - (y + 24)), col);
        R(x - 6, y + 24, 12, Math.max(0, 274 - (y + 24)), CREAM);
      });

      // Ambient backlight glow
      alpha((isSelected ? (isItemMythic ? 0.5 : 0.35) : (isItemMythic ? 0.28 : 0.15)) * riseK, () => {
        R(x - 27, y - 28, 54, 56, col);
      });
      if (isItemMythic && riseK >= 0.95 && !reducedMotion) {
        alpha(0.25 + 0.12 * Math.sin(now / 180 + i * 2), () => {
          drawRays(x, y, 40, col, 0.4, now);
        });
      }

      // Pedestal housing (50x52)
      RR(x - 25, y - 26, 50, 52, 4, INK);
      RR(x - 24, y - 25, 48, 50, 3, isSelected ? col : STEEL_HI);
      R(x - 23, y - 25, 46, 1, isSelected ? CREAM : STEEL_LT); // top highlight
      R(x - 23, y + 24, 46, 1, VOID); // bottom shadow
      R(x - 21, y - 22, 42, 44, VOID); // dark CRT recess

      // Four corner mounting rivets in brass
      R(x - 23, y - 24, 3, 3, BRASS); R(x - 22, y - 23, 1, 1, BRASS_HI);
      R(x + 20, y - 24, 3, 3, BRASS); R(x + 21, y - 23, 1, 1, BRASS_HI);
      R(x - 23, y + 21, 3, 3, BRASS); R(x - 22, y + 22, 1, 1, BRASS_HI);
      R(x + 20, y + 21, 3, 3, BRASS); R(x + 21, y + 22, 1, 1, BRASS_HI);

      if (o.dose) { // a contaminated dose (ROADMAP 3.2): red and black hazard stripes across the pedestal's foot
        R(x - 23, y + 17, 46, 6, INK);
        for (let sx = -23; sx < 23; sx += 6) R(x + sx, y + 17, 3, 6, RED);
      }

      // Selected active border & energy glow
      if (isSelected) {
        alpha(0.28 + 0.12 * Math.sin(now / 150), () => R(x - 20, y - 21, 40, 42, col));
        // Golden corner brackets
        R(x - 21, y - 22, 4, 1, BRASS_HI); R(x - 21, y - 22, 1, 4, BRASS_HI);
        R(x + 17, y - 22, 4, 1, BRASS_HI); R(x + 20, y - 22, 1, 4, BRASS_HI);
        R(x - 21, y + 21, 4, 1, BRASS_HI); R(x - 21, y + 18, 1, 4, BRASS_HI);
        R(x + 17, y + 21, 4, 1, BRASS_HI); R(x + 20, y + 18, 1, 4, BRASS_HI);
      } else {
        alpha(0.08, () => R(x - 20, y - 21, 40, 42, col));
      }

      // Element containment ring inside recess
      alpha(isSelected ? 0.4 + 0.15 * Math.sin(now / 160) : 0.18, () => {
        g.strokeStyle = col; g.lineWidth = 1;
        g.strokeRect(x - 19.5, y - 19.5, 39, 39);
      });

      // Diagonal glass reflection sheen
      alpha(0.12, () => {
        g.fillStyle = FROST; g.beginPath();
        g.moveTo(x - 18, y + 18); g.lineTo(x - 10, y + 18);
        g.lineTo(x + 18, y - 10); g.lineTo(x + 18, y - 18);
        g.lineTo(x + 10, y - 18); g.lineTo(x - 18, y + 10); g.fill();
      });

      // The icon at its native 32 pixels (any other size smears pixel art), lifted off the dark recess by a second, additive pass
      const sh = getSheet(`icons/icon_${o.id}`);
      if (sh?.img) {
        const ix = Math.round(x - 16), iy = Math.round(y - 17);
        g.drawImage(sh.img, 0, 0, sh.frameW, sh.frameH, ix, iy, 32, 32);
        g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha = 0.28;
        g.drawImage(sh.img, 0, 0, sh.frameW, sh.frameH, ix, iy, 32, 32);
        g.restore();
      } else {
        RR(x - 14, y - 14, 28, 28, 5, INK); RR(x - 13, y - 13, 26, 26, 4, col); // code-drawn placeholder until icons/icon_<id> lands
        T(iconCode(o.id), x, y + 4, 11, INK);
      }

      // Micro Level Pips & Element indicator inside bottom CRT recess
      const pipY = y + 19;
      if (el in BADGE_FRAME && !art("badges_small", BADGE_FRAME[el], x - 19, y - 20)) R(x - 17, pipY, 4, 3, ELEMENT_COLOUR[el] || col);
      const pipStartX = x - 11;
      for (let k = 0; k < 3; k++) {
        const px = pipStartX + k * 8;
        const filled = k < haveLvl;
        const isNext = k >= haveLvl && k < toLvl; // every level this card adds blinks
        if (filled) {
          RR(px, pipY, 6, 3, 1, BRASS_HI);
          R(px + 1, pipY, 4, 1, CREAM);
        } else if (isNext) {
          const blink = Math.floor(now / 180) % 2 === 0;
          RR(px, pipY, 6, 3, 1, blink ? MINT : STEEL_HI);
        } else {
          RR(px, pipY, 6, 3, 1, STEEL);
        }
      }

      // Grandiose 1, 2, 3 Badges above pedestal
      if (riseK > 0.4 && !leaving) {
        const badgeY = y - 35;
        if (isSelected) {
          RR(x - 13, badgeY, 26, 11, 2, BRASS);
          R(x - 13, badgeY, 26, 1, BRASS_HI);
          T(String(i + 1), x, badgeY + 9, 10, INK);
          // Golden selector caret pointing down to pedestal
          g.fillStyle = BRASS_HI; g.beginPath();
          g.moveTo(x - 3, badgeY + 11); g.lineTo(x + 3, badgeY + 11); g.lineTo(x, badgeY + 14); g.fill();
        } else {
          const bgCol = isItemMythic ? BRASS_DK : PANEL;
          const rimCol = isItemMythic ? BRASS : STEEL_HI;
          const txtCol = isItemMythic ? BRASS_HI : CREAM_SH;
          RR(x - 11, badgeY + 1, 22, 10, 2, bgCol);
          R(x - 11, badgeY + 1, 22, 1, rimCol);
          T(String(i + 1), x, badgeY + 9, 9, txtCol);
        }
      }

      // Grandiose Nameplate Banner below pedestal
      if (riseK > 0.6 && !leaving) {
        const plateY = y + 27;
        const plateBg = isSelected ? PANEL : (isItemMythic ? BRASS_DK : VOID);
        const plateRim = isSelected ? BRASS_HI : (isItemMythic ? BRASS : STEEL_HI);
        RR(x - 24, plateY, 48, 10, 2, plateBg);
        R(x - 24, plateY, 48, 1, plateRim);
        const fullNm = getAugment(o.id).name.toUpperCase();
        let npx = 8;
        g.font = FONT(npx);
        while (npx > 5.5 && g.measureText(fullNm).width > 44) g.font = FONT(--npx);
        T(fullNm, x, plateY + 8, npx, isSelected ? CREAM : (isItemMythic ? BRASS_HI : CREAM_SH));
      }
    });
  }

  // Wraps text into at most maxLines lines of maxW, shrinking the font (down to 6 px) until nothing is left over: [{ text, px }].
  function fitLines(text, maxW, px, maxLines) {
    for (let p = px; ; p -= 0.5) {
      const lines = wrap(text, maxW, FONT(p));
      g.font = FONT(p);
      if (p <= 6 || (lines.length <= maxLines && lines.every((l) => g.measureText(l).width <= maxW))) return lines.slice(0, maxLines).map((t) => ({ text: t, px: p }));
    }
  }

  function wrap(text, maxW, font) {
    g.font = font; const out = []; let cur = "";
    for (const w of text.split(" ")) { const next = cur ? cur + " " + w : w; if (g.measureText(next).width > maxW && cur) { out.push(cur); cur = w; } else cur = next; }
    if (cur) out.push(cur); return out;
  }

  // The Diagnostic Terminal Dossier on the machine counter: full 3 tiers, combat stats, owned level status, and double-click/TAKE action.
  function drawTerminalDossier(now, t) {
    if (selected < 0) return;
    const o = offers[selected], a = getAugment(o.id), col = CLASS_COLOR[o.tier], haveLvl = owned.get(o.id) || 0, toLvl = Math.min(3, haveLvl + (o.gain ?? 1));
    const el = AUGMENT_ELEMENT_MAP[o.id];
    const isMythic = o.tier === "mythic";
    // The lead (your stats now → after) gets up to 3 lines clear of the TAKE button; a third line lifts the panel's top by one line.
    const lead = leadLine(o, haveLvl), dw = 176;
    const leadLines = lead ? fitLines(lead, dw - 50, 7, 3) : [];
    const extra = Math.max(0, leadLines.length - 2) * 7;
    const dx = 38, dy = 274 - extra, dh = 120 + extra, ay = dy + extra; // ay: the action bar stays put
    const openK = easeOut(clamp01((now - selectedAt) / 180));
    const curH = Math.round(dh * openK);
    g.save(); g.beginPath(); g.rect(dx, dy, dw, curH); g.clip();

    // Terminal casing and CRT raster screen
    RR(dx, dy, dw, curH, 3, INK);
    RR(dx + 1, dy + 1, dw - 2, curH - 2, 2, isMythic ? RED : STEEL_HI);
    R(dx + 2, dy + 2, dw - 4, curH - 4, VOID);
    for (let sy = dy + 3; sy < dy + curH - 2; sy += 3) alpha(0.12, () => R(dx + 2, sy, dw - 4, 1, INK));
    R(dx + 3, dy + 3, 2, 2, BRASS); R(dx + dw - 5, dy + 3, 2, 2, BRASS);
    R(dx + 3, dy + curH - 5, 2, 2, BRASS); R(dx + dw - 5, dy + curH - 5, 2, 2, BRASS);

    if (curH >= 55) {
      // 1. Header (y = dy + 11)
      T(a.name.toUpperCase(), dx + 6, dy + 11, 9, CREAM, "left");
      if (el && el !== "kinetic") {
        const elCol = ELEMENT_COLOUR[el] || col;
        const tag = elementChip(el), badgeW = ELEMENT_GLYPHS[el] ? 26 : 22;
        RR(dx + dw - 35 - badgeW, dy + 3, badgeW, 9, 2, INK);
        R(dx + dw - 35 - badgeW, dy + 3, badgeW, 1, elCol);
        T(tag, dx + dw - 35 - badgeW / 2, dy + 10, 7, elCol, "center");
        g.font = FONT(9);
        if (el in BADGE_FRAME && dx + 6 + g.measureText(a.name.toUpperCase()).width < dx + dw - 35 - badgeW - 15) art("badges_small", BADGE_FRAME[el], dx + dw - 35 - badgeW - 8, dy + 8);
      }
      RR(dx + dw - 33, dy + 3, 27, 9, 2, col);
      T("BSL-" + CLASS_OF[o.tier], dx + dw - 19.5, dy + 10, 7.5, INK, "center");

      // 2. Level status & pips (y = dy + 21)
      const max = toLvl === 3 ? " (MAX)" : "";
      let lvlStr = toLvl > 1 ? `NEW AT Lv${toLvl}${max}` : "NEW ACQUISITION (Lv1)", lvlCol = MINT;
      if (haveLvl >= 3) { lvlStr = "MAX LEVEL REACHED"; lvlCol = BRASS_HI; }
      else if (haveLvl > 0) { lvlStr = `UPGRADE: Lv${haveLvl} → Lv${toLvl}${max}`; lvlCol = toLvl === 3 ? BRASS_HI : PEACH; }
      T(lvlStr, dx + 6, dy + 21, 7.5, lvlCol, "left");

      for (let k = 0; k < 3; k++) {
        const px = dx + dw - 26 + k * 8, py = dy + 17;
        const lit = k < haveLvl, isNext = k >= haveLvl && k < toLvl;
        if (lit) { RR(px, py, 6, 5, 1, BRASS_HI); R(px + 1, py, 4, 1, CREAM); }
        else if (isNext) { RR(px, py, 6, 5, 1, Math.floor(now / 180) % 2 ? MINT : STEEL_HI); }
        else { RR(px, py, 6, 5, 1, STEEL); }
      }

      // Thin divider
      R(dx + 5, dy + 25, dw - 10, 1, STEEL);

      // 3. Three Tiers Progression (y = dy + 33..90): every tier in full, wrapped under its "Lv n:" tag (the offered tier is the highlighted row)
      T("TIER PROGRESSION:", dx + 6, dy + 33, 7, CREAM_SH, "left");
      let ly = dy + 41;
      for (let l = 1; l <= 3; l++) {
        const isCurrentTarget = l === toLvl;
        const isOwned = l <= haveLvl;
        const pfx = isCurrentTarget ? "▶ Lv" + l + ": " : isOwned ? "✓ Lv" + l + ": " : "  Lv" + l + ": ";
        g.font = FONT(7); const indent = g.measureText(pfx).width;
        const lines = fitLines(real(effectLine(o.id, l)), dw - 14 - indent, 7, 2);
        const rowH = lines.length * TIER_LH + 2;
        if (isCurrentTarget) {
          alpha(0.25, () => R(dx + 5, ly - 7, dw - 10, rowH, col));
          R(dx + 5, ly - 7, 2, rowH, BRASS_HI);
        }
        const colr = isCurrentTarget ? CREAM : isOwned ? CREAM_SH : CREAM_DK;
        T(pfx, dx + 6, ly, 7, colr, "left");
        lines.forEach((t, k) => T(t.text, dx + 6 + indent, ly + k * TIER_LH, t.px, colr, "left"));
        ly += rowH;
      }

      // 5. Combat Stats (y = dy + 91..104)
      const stats = statLines(o.id, Math.min(3, haveLvl + 1), { layers: showLayers, gun: opts.gun, owned });
      if (leadLines.length || stats.length) R(dx + 5, dy + 91, dw - 10, 1, STEEL);
      leadLines.forEach((f, k) => T(f.text, dx + 6, dy + 98 + k * 7, f.px, FROST, "left"));
      const rest = leadLines.length ? (leadLines.length === 1 ? stats.slice(0, 1) : []) : stats.slice(0, 2);
      rest.forEach((s, k) => {
        const row = leadLines.length + k, w = row === 0 ? dw - 12 : dw - 50; // the second row stops short of the TAKE button
        const [f] = fitLines("• " + s, w, 7, 1); T(f.text, dx + 6, dy + 98 + row * 7, f.px, row === 0 ? FROST : CREAM_SH, "left");
      });

      // 6. Action Bar (y = dy + 107..118)
      const pulse = Math.floor(now / 350) % 2 === 0;
      if (o.dose) T("CONTAMINATED: " + o.dose, dx + 6, ay + 115, 6.5, pulse ? RED : PINK, "left"); // the dose's cost, in place of the tap line
      else T("TAP TWICE TO TAKE", dx + 6, ay + 115, 7, pulse ? PEACH : PEACH_LO, "left");
      const bx = dx + dw - 40, by = ay + 105, bw = 34, bh = 12;
      RR(bx, by, bw, bh, 2, BRASS);
      R(bx, by, bw, 1, BRASS_HI);
      R(bx, by + bh - 1, bw, 1, BRASS_DK);
      T("TAKE", bx + bw / 2, by + 9, 8, INK, "center");
    }
    g.restore();
  }

  // Click-and-Hold Deep Inspection Blueprint Modal
  function drawDeepInspectOverlay(now, itemIdx) {
    if (itemIdx < 0 || itemIdx >= offers.length) return;
    const o = offers[itemIdx], a = getAugment(o.id), col = CLASS_COLOR[o.tier], haveLvl = owned.get(o.id) || 0;
    const el = AUGMENT_ELEMENT_MAP[o.id];
    const isMythic = o.tier === "mythic";

    alpha(0.85, () => R(0, 0, ART_W, ART_H, VOID));

    const mx = 14, my = 50, mw = 197, mh = 300;
    RR(mx, my, mw, mh, 4, INK);
    RR(mx + 1, my + 1, mw - 2, mh - 2, 3, isMythic ? RED : col);
    R(mx + 2, my + 2, mw - 4, mh - 4, VOID);
    for (let sy = my + 3; sy < my + mh - 2; sy += 3) alpha(0.12, () => R(mx + 2, sy, mw - 4, 1, INK));
    R(mx + 3, my + 3, 3, 3, BRASS); R(mx + 4, my + 4, 1, 1, BRASS_HI);
    R(mx + mw - 6, my + 3, 3, 3, BRASS); R(mx + mw - 5, my + 4, 1, 1, BRASS_HI);
    R(mx + 3, my + mh - 6, 3, 3, BRASS); R(mx + 4, my + mh - 5, 1, 1, BRASS_HI);
    R(mx + mw - 6, my + mh - 6, 3, 3, BRASS); R(mx + mw - 5, my + mh - 5, 1, 1, BRASS_HI);

    // Icon & Header
    const sh = getSheet(`icons/icon_${o.id}`);
    RR(mx + 8, my + 8, 36, 36, 3, STEEL_HI);
    R(mx + 9, my + 9, 34, 34, VOID);
    if (sh?.img) g.drawImage(sh.img, 0, 0, sh.frameW, sh.frameH, mx + 10, my + 10, 32, 32);
    else { RR(mx + 10, my + 10, 32, 32, 6, col); T(iconCode(o.id), mx + 26, my + 30, 14, INK); } // code-drawn placeholder until icons/icon_<id> lands

    T(a.name.toUpperCase(), mx + 50, my + 18, 10, CREAM, "left");
    if (el in BADGE_FRAME) art("badges", BADGE_FRAME[el], mx + mw - 20, my + 30);
    const elStr = (el && el !== "kinetic") ? " • " + el.toUpperCase() : "";
    T(`BSL-${CLASS_OF[o.tier]} ${o.tier.toUpperCase()}${elStr}`, mx + 50, my + 28, 8, col, "left");
    const lvlStatus = haveLvl === 0 ? "Not Owned (Unlocks Lv1)" : `Current: Level ${haveLvl} of 3`;
    T(lvlStatus, mx + 50, my + 38, 8, haveLvl === 0 ? MINT : BRASS_HI, "left");

    // Three Tiers Breakdown
    R(mx + 8, my + 48, mw - 16, 1, BRASS);
    T("ALL TIERS UPGRADE SPECIFICATION", mx + mw / 2, my + 57, 8, BRASS_HI);
    for (let l = 1; l <= 3; l++) {
      const isCurrentTarget = haveLvl === 0 ? l === 1 : l === haveLvl + 1;
      const isOwned = l <= haveLvl;
      const ty = my + 63 + (l - 1) * 31;
      RR(mx + 8, ty, mw - 16, 27, 2, isCurrentTarget ? PANEL : VOID);
      R(mx + 8, ty, mw - 16, 1, isCurrentTarget ? col : STEEL);
      const tag = isCurrentTarget ? " [OFFERED UPGRADE]" : isOwned ? " [ACTIVE]" : "";
      T((isCurrentTarget ? "▶ " : isOwned ? "✓ " : "  ") + `TIER ${l}${tag}`, mx + 12, ty + 9, 7.5, isCurrentTarget ? BRASS_HI : isOwned ? MINT : CREAM_SH, "left");
      fitLines(real(effectLine(o.id, l)), mw - 24, 7, 2).forEach((line, idx) => {
        T(line.text, mx + 12, ty + 17 + idx * 8, line.px, CREAM, "left");
      });
    }

    // Combat Stats
    const pv = deltaOf(o, haveLvl), stats = [...(pv.length ? [pv.join(" · ")] : []), ...statLines(o.id, Math.min(3, haveLvl + 1), { layers: showLayers, gun: opts.gun, owned })];
    R(mx + 8, my + 160, mw - 16, 1, STEEL);
    T("COMBAT MECHANICS & STATS:", mx + 12, my + 169, 7.5, FROST, "left");
    stats.slice(0, 3).forEach((s, idx) => {
      T("• " + s, mx + 14, my + 178 + idx * 8.5, 7, CREAM, "left");
    });

    // Dr. Vey's flavor lore
    if (AUGMENT_COPY[o.id]?.flavor) {
      const vy = my + 208;
      RR(mx + 8, vy, mw - 16, 32, 2, "#18142A");
      R(mx + 8, vy, mw - 16, 1, BRASS_LO);
      T("DR. VEY'S LAB LOG:", mx + 12, vy + 9, 7, PEACH_LO, "left");
      fitLines(`"${AUGMENT_COPY[o.id].flavor}"`, mw - 28, 7, 2).forEach((line, idx) => {
        T(line.text, mx + 14, vy + 18 + idx * 8, line.px, PEACH, "left");
      });
    }

    // Bottom dismiss & take prompt
    const pulse = Math.floor(now / 300) % 2 === 0;
    T("RELEASE TO RETURN • TAP ITEM TWICE TO TAKE", mx + mw / 2, my + mh - 8, 7.5, pulse ? CREAM : CREAM_SH, "center");
  }

  // The label rail (DX-10): a prescription label prints out for the item you inspect (fallback when !hasFront).
  function drawRail(now) {
    const hasFront = !!getSheet("dose/front");
    if (!hasFront) {
      R(26, 282, 173, 4, VOID); R(26, 286, 173, 1, STEEL_HI); T("Rx", 16, 288, 9, CREAM_SH);
    }
    if (selected < 0) return;
    const o = offers[selected], a = getAugment(o.id), col = CLASS_COLOR[o.tier];
    const h = Math.round(46 * easeOut(clamp01((now - selectedAt) / 250)));
    const rx = hasFront ? 24 : 30, rw = hasFront ? 142 : 165;
    g.save(); g.beginPath(); g.rect(rx, 285, rw, h); g.clip();
    R(rx, 285, rw, 46, CREAM); for (let x = rx; x < rx + rw; x += 4) R(x, 330, 2, 1, CREAM_SH);
    T(a.name, rx + 4, 294, 9, INK, "left");
    const badgeW = 28, badgeX = rx + rw - badgeW - 3;
    g.strokeStyle = col; g.lineWidth = 1; g.strokeRect(badgeX + 0.5, 287.5, badgeW, 9); T(`BSL-${CLASS_OF[o.tier]}`, badgeX + badgeW / 2, 295, 8, INK);
    const haveLvl = owned.get(o.id) || 0;
    fitLines(railLine(o, haveLvl), rw - 10, 8, 2).forEach((l, k) => T(l.text, rx + 4, 303 + k * 7, l.px, CREAM_DK, "left"));
    RR(rx + 4, 316, Math.min(80, rw - 50), 9, 2, PINK); T(SMALL_PRINT, rx + 4 + Math.min(80, rw - 50) / 2, 323, 7, INK);
    // Explicit TAKE action pill button
    RR(rx + rw - 34, 316, 31, 9, 2, BRASS);
    R(rx + rw - 34, 316, 31, 1, BRASS_HI);
    T("TAKE", rx + rw - 18, 323, 8, INK);
    g.restore();
  }

  // The floor end's rolls (ui/rolls.js): a plate over the pipes, "ROLL 2 OF 4", one capsule per roll, the opened ones dark and this one
  // pulsing. Pods are pod green; the reel that ends the visit is brass. Only when the visit has more than one roll.
  // The diver's own numbers (readable numbers, Mathew 2026-11-19): a slim plate at the top, under the roll counter, to read each card against.
  function drawDiver() {
    const line = diverLine(diver?.stats);
    if (!line) return;
    // Prominent (Mathew 2026-11-22: "they feel really subtle"): a bigger brass-framed plate, the numbers in gold, the labels in cream.
    const y = opts.rolls?.of > 1 ? 24 : 4;
    const [f] = fitLines(line, ART_W - 22, 9, 1);
    g.font = FONT(f.px); const tw = g.measureText(f.text).width, w = Math.min(ART_W - 6, tw + 14), x = Math.round((ART_W - w) / 2);
    RR(x - 2, y - 2, w + 4, 19, 4, INK); RR(x - 1, y - 1, w + 2, 17, 4, BRASS); RR(x, y, w, 15, 3, PANEL); R(x + 2, y + 1, w - 4, 1, STEEL_HI);
    let cx = ART_W / 2 - tw / 2;
    for (const word of f.text.split(/( )/)) { // word by word: a number (10, 3.0, 1.6s) in gold, a label in cream
      if (word.trim()) T(word, cx, y + 11, f.px, /\d/.test(word) ? BRASS_HI : CREAM, "left");
      cx += g.measureText(word).width;
    }
  }

  function drawRolls(now) {
    const st = opts.rolls;
    if (!st || st.of <= 1) return;
    const n = Math.min(st.of, 7), w = 68 + n * 9, x = Math.round((ART_W - w) / 2), y = 4;
    RR(x - 1, y - 1, w + 2, 18, 3, INK); RR(x, y, w, 16, 3, PANEL); R(x + 2, y + 1, w - 4, 1, STEEL_HI);
    T(`ROLL ${st.at} OF ${st.of}`, x + 6, y + 11.5, 8, CREAM, "left");
    for (let i = 0; i < n; i++) {
      const cx = x + 62 + i * 9, cur = i === st.at - 1, done = i < st.at - 1, isReel = st.reel && i === n - 1;
      const pulse = cur && !reducedMotion ? 0.6 + 0.4 * Math.sin(now / 160) : 1;
      RR(cx, y + 3, 6, 10, 2, INK);
      g.save(); g.globalAlpha = done ? 0.35 : pulse;
      RR(cx + 1, y + 4, 4, 8, 1.5, done ? STEEL : isReel ? BRASS_HI : POD_GREEN); if (!done) R(cx + 1, y + 7, 4, 1, isReel ? BRASS_LO : POD_DEEP);
      g.restore();
    }
  }

  // The thumb zone (DX-08): FLUSH with authentic beaded pull chain and brass pull ring; release handle; pill tray.
  function drawThumbZone(now) {
    const hasFront = !!getSheet("dose/front");
    const { x, y, w, h } = FLUSH;
    if (!hasFront) {
      R(x, y, w, h, STEEL); R(x, y, w, 1, STEEL_HI); R(x + w - 1, y, 1, h, INK);
      R(x + 4, y + 18, w - 8, 22, VOID); // the recess under the cover
      if (cover > 0.3 || cord > 0) {
        const cy = y + 22 + cord * 30;
        R(x + w / 2 - 0.5, y + 18, 1, cy - y - 18, CREAM_SH);
        RR(x + w / 2 - 12, cy, 24, 6, 2, RED); R(x + w / 2 - 12, cy, 24, 1, PINK);
      }
      R(x + 2, y + 2, w - 4, 12, PANEL); T("REFILLS", x + w / 2, y + 11, 8, CREAM_SH);
      const open = Math.max(0, Math.min(1.1, cover)), shut = Math.round(22 * Math.max(0, 1 - open * 1.6)), up = Math.round(14 * Math.max(0, open * 1.6 - 0.6));
      if (open > 0.1) {
        if (shut > 0) { R(x + 2, y + 18, w - 4, shut, RED); R(x + 2, y + 18, w - 4, 1, PINK); if (shut > 14) T("FLUSH", x + w / 2, y + 18 + shut / 2 + 3, 10, CREAM); }
        if (up > 0) { R(x + 2, y + 18 - up, w - 4, up, RED); R(x + 2, y + 18 - up, w - 4, 1, PINK); }
      }
      for (let i = 0; i < refillsMax; i++) RR(x + 8 + i * 17, y + 44, 12, 6, 3, i < refills ? PEACH : STEEL_HI);
    } else {
      // The FLUSH button in its recess. Ready (items out, a refill left): lit, with a slow glow. Not ready: dark, no glow, lamps off.
      // A press sinks it 2 px with an ease-out and springs it back; the lamp it spends flashes white and goes out.
      const { x: fx, y: fy, w: fw, h: fh } = FLUSH_BTN, ready = flushReady(), live = refillsMax > 0 && refills > 0;
      const pk = Math.max(0, 1 - (now - pressAt) / 220), sink = Math.round((drag?.kind === "cord" || flushing ? 2 : 2 * pk * pk) * 2) / 2;
      RR(fx - 1, fy - 1, fw + 2, fh + 3, 2, INK);
      if (ready && !reducedMotion) { g.save(); g.globalAlpha = 0.18 + 0.12 * Math.sin(now / 380); RR(fx - 3, fy - 3, fw + 6, fh + 7, 4, PINK); g.restore(); }
      RR(fx, fy + sink, fw, fh, 2, ready ? (sink > 0.5 ? "#A81F35" : RED) : live ? "#7A1C2E" : "#3E1A24");
      if (ready) { R(fx + 2, fy + 1 + sink, fw - 4, 1, PINK); R(fx + 2, fy + fh - 2 + sink, fw - 4, 1, "#7E1830"); }
      T("FLUSH", fx + fw / 2, fy + 14 + sink, 9, ready ? CREAM : CREAM_DK);
      const trade = phase === "choose" && !flushing ? (bleedOk() ? "-1 HEART" : patchOk() ? "1 LIGHT = +1 HEART" : "") : ""; // depth 3's reel trades (locker.js)
      if (trade) { const k = Math.floor(now / 350) % 2; RR(fx - 1, fy - 11, trade.length * 4 + 6, 9, 2, INK); T(trade, fx + 2, fy - 4, 7, k ? PINK : CREAM, "left"); }
      for (let i = 0; i < Math.min(refillsMax, FLUSH_STUDS.length); i++) {
        const lit = i < refills, y = FLUSH_STUDS[i], spending = i === refills && now - spentAt < 400, offer = lit && patchOk() && Math.floor(now / 350) % 2;
        R(FLUSH_STUD_X - 1, y - 1, 3, 3, spending ? (Math.floor((now - spentAt) / 80) % 2 ? MINT_HI : INK) : offer ? PINK : lit ? MINT : INK);
        if (lit) R(FLUSH_STUD_X, y - 1, 1, 1, MINT_HI);
      }
      // the beaded pull chain and brass ring under the button: it stretches with the pull, springs back past rest and settles
      const chainY = fy + fh + 2 + sink, stretch = Math.max(-0.15, cord), chainH = Math.max(1, Math.round(1 + stretch * 16));
      const sway = reducedMotion ? 0 : Math.round(Math.sin(now / 90) * Math.min(1.5, Math.abs(cordV) * 0.4));
      for (let cy = chainY; cy < chainY + chainH; cy += 3) { R(fx + fw / 2 - 1 + sway, cy, 3, 2, STEEL_LT); R(fx + fw / 2 + sway, cy + 1, 1, 1, STEEL_HI); }
      const ringX = fx + Math.floor(fw / 2) - 7 + sway, ringY = chainY + chainH;
      RR(ringX, ringY, 15, 8, 3, ready ? BRASS : BRASS_DK);
      R(ringX + 1, ringY, 13, 1, ready ? BRASS_HI : BRASS);
      R(ringX + 1, ringY + 7, 13, 1, BRASS_DK);
      RR(ringX + 3, ringY + 2, 9, 4, 2, INK);
    }
    // the release handle in its slot
    const travel = HANDLE.travel, hy = HANDLE.top + Math.max(-0.1, handle) * travel;
    if (!hasFront) {
      R(HANDLE.x - 4, HANDLE.top - 4, 8, travel + 12, VOID); R(HANDLE.x - 5, HANDLE.top - 5, 10, 1, STEEL_HI);
      for (let i = 1; i < 5; i++) R(HANDLE.x + 6, HANDLE.top + i * travel / 5, 3, 1, STEEL_HI); // detent marks
    }
    const awaiting = phase === "await" || (phase === "build" && !holding);
    const lamp = awaiting && Math.floor(now / 450) % 2 ? PEACH : PEACH_LO;
    if (!hasFront) T(P.hold ? "PULL" : "FLICK", HANDLE.x, HANDLE.top - 6, 8, lamp);
    const hasLever = art("lever_grip", 0, HANDLE.x, hy);
    if (!hasLever && (!hasFront || handle > 0.05)) {
      R(HANDLE.x - 2, HANDLE.top - 2, 4, hy - HANDLE.top + 2, STEEL_LT);
      RR(HANDLE.x - 18, hy - 4, 36, 9, 3, BRASS); R(HANDLE.x - 17, hy - 4, 34, 2, BRASS_HI); R(HANDLE.x - 17, hy + 4, 34, 1, BRASS_DK);
    }
    if (awaiting && handle < 0.05 && !reducedMotion && !hasFront) for (let i = 0; i < 2; i++) { const ay = hy + 10 + i * 6 + ((now / 120) % 6); alpha(0.6 - i * 0.25, () => { R(HANDLE.x - 3, ay, 2, 2, PEACH); R(HANDLE.x + 1, ay, 2, 2, PEACH); R(HANDLE.x - 1, ay + 2, 2, 2, PEACH); }); }
    // the pill tray
    if (!hasFront) {
      R(86, 384, 52, 12, VOID); R(86, 384, 52, 1, STEEL); RR(pill.x - 5, 389, 10, 5, 2, CREAM); R(pill.x, 389, 5, 5, PINK);
    }
  }

  function drawFx(now) {
    for (const s of shards) if (s.age > 0) { const k = s.age > s.life * 0.6 ? 0.5 : 1; R(s.x, s.y, Math.max(1, s.w * k), Math.max(1, s.h * k), s.c); }
    for (const s of sparks) if (s.age > 0) { const sz = s.age > s.life * 0.66 ? 1 : s.age > s.life * 0.33 ? 2 : 3; R(s.x, s.y, sz, sz, s.c); }
    for (const s of puffs) if (s.age > 0) alpha(1 - s.age / s.life, () => { const sz = Math.max(1, Math.round(s.s * (1 + s.age / s.life))); R(s.x - sz / 2, s.y - sz / 2, sz, sz, s.c); });
    if (ring && now >= ring.at) {
      const k = clamp01((now - ring.at) / ring.dur);
      if (k < 1) for (const x of carriers) { g.strokeStyle = CLASS_COLOR[plan.startTier]; g.globalAlpha = 0.5 * (1 - k); g.lineWidth = 2; g.beginPath(); g.arc(x, FLOOR_Y - 18, 4 + easeOut(k) * 44, 0, 7); g.stroke(); g.globalAlpha = 1; }
    }
  }

  // Your glove (DX-09): the only mint on screen. It rests on the release handle, reaches for your finger, and grips what you take.
  function drawGlove(now) {
    const { x, y } = glove;
    if (art("glove", leaving ? 2 : down ? 1 : 0, x, y + 30)) return;
    if (getSheet("dose/front")) return; // Candidate D3 front & lever_grip already feature the Diver Glove!
    R(x - 13, y + 10, 26, 30, STEEL_HI); R(x - 13, y + 10, 26, 3, STEEL_LT); // the cuff
    RR(x - 13, y - 8, 26, 20, 6, INK); RR(x - 12, y - 7, 24, 18, 5, MINT); R(x + 6, y - 5, 5, 14, MINT_SH);
    if (leaving) { RR(x - 12, y - 12, 24, 10, 4, MINT); R(x - 9, y - 10, 18, 1, MINT_SH); }
    else if (down) { RR(x - 3, y - 22, 6, 16, 3, INK); RR(x - 2, y - 21, 4, 15, 2, MINT); R(x - 1, y - 20, 1, 3, MINT_HI); for (const fx of [-10, 6]) RR(x + fx, y - 11, 5, 6, 2, MINT_SH); }
    else for (let i = 0; i < 4; i++) { RR(x - 12 + i * 6, y - 13, 5, 8, 2, INK); RR(x - 11 + i * 6, y - 12, 4, 7, 2, MINT); }
    R(x - 9, y - 5, 3, 2, MINT_HI);
  }

  function destroy() {
    bleed.remove();
    if (typeof cancelAnimationFrame === "function") cancelAnimationFrame(raf);
    holdSnd?.stop(); humSnd?.stop();
    if (typeof window !== "undefined" && window.removeEventListener) {
      window.removeEventListener("resize", fit); window.removeEventListener("pointerup", onUp); window.removeEventListener("pointercancel", onUp);
    } else if (typeof removeEventListener === "function") {
      removeEventListener("resize", fit); removeEventListener("pointerup", onUp); removeEventListener("pointercancel", onUp);
    }
    cv.remove();
  }
  return {
    remove: destroy,
    destroy,
    pace, memory: mem,
    get plan() { return plan; },
    pull: () => { if (phase === "await") autoPull = true; },
    inspect: (i) => { if (phase === "choose") inspect(i); },
    take: (i) => { if (phase === "choose") take(i); },
    flush: () => { if (phase === "choose") flush(); },
    state: () => ({ phase, pressure, holding, cracked, selected, handle, locked, refills, cover: coverOpen, face, line }),
  };
}

// Prototype helper: three offers of one class (a reel) or mixed classes (a pod), from the real item list.
export function sampleOffers(tier, rng, { pod = false, pool } = {}) {
  const ids = pool ?? [];
  const pick = (t) => { const c = ids.filter((a) => a.tier === t); return c.length ? c[Math.floor(rng() * c.length)].id : ids[0].id; };
  if (!pod) { const seen = new Set(), out = []; for (let k = 0; out.length < 3 && k < 50; k++) { const id = pick(tier); if (!seen.has(id)) { seen.add(id); out.push({ id, tier }); } } return out; }
  return [0, 1, 2].map(() => { const t = TIERS[Math.min(3, Math.floor(rng() ** 2 * 3.2))]; return { id: pick(t), tier: t }; });
}
