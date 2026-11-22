// The living flooded station (art-spec section 6): floor, walls, siren, caustics, ripples, bubbles, debris, leaks, sparks, stains, death bursts.
// Visual only: fx reads the world and never writes to it. Each effect draws a sprite when its sheet is loaded, else a shape in PALETTE colours.
// All randomness is mulberry(seed), seed = hash(seedKey + "|fx"). Canvases (static floor layer) are browser-only and kept outside the fx state.
import { ARENA, CLEAR_SECONDS } from "../world.js";
import { hash, mulberry } from "../rng.js";
import { PALETTE, ELEMENT_COLOUR } from "./palette.js";
import { drawSprite, drawTinted, getSheet, sheetNames, SPRITE_K } from "./assets.js";
import { idleSheet } from "./enemy-sheets.js";
import { frameAt } from "./anim.js";
import { drawShot, shotLife } from "./mythic-fx.js";
import { muzzleOf } from "./hero.js";
import { font, outlined } from "./type.js";
import { showPoints, stageColour } from "./chain.js";
export const WORD_LIFE = 1.2, POINTS_LIFE = 0.8;
export const PICKUP = Object.freeze({ life: 0.9, rise: 18, ring: 30, hudPop: 0.5 }); // a collected pod's ring, rising tag and HUD pop
import { ENEMY_TYPES } from "../waves.js";
import { PROP_DEFS } from "../props.js";
import { paintProceduralDeck, drawCaustics } from "./procedural_floor.js";
import { paintRoom } from "./room.js";
import { SCATTER } from "../pods.js";

export const CAPS = { gibs: 24, impacts: 32, ripples: 40, bubbles: 60, leak: 30, sparks: 20, bursts: 24, parts: 96, stains: 40, goo: 40, hearts: 6, blasts: 24, arcs: 24, shots: 48, points: 8 };
export const ECHO_FX_GAP = 0.15, MIDAS_COINS = 5; // an echo hit plays at most once per foe per ECHO_FX_GAP s (art brief §3.3); coins per Midas burst
export const CRIT_SPARKS = 4;
const BLAST_LIFE = 0.32, ARC_LIFE = 0.16, POP_LIFE = 0.18;
const BREACH_SHARDS = 12; // torn-metal parts thrown in when a pod breaks through (A-03 adds its sprite burst on top)
const HEART_LIFE = 0.8;
const GOO_STAGGER = 0.06; // seconds between pops in the floor-clear chain
const GOO_BUDGET = CLEAR_SECONDS * 0.35 * 0.7; // fx time (the breather runs fx at 0.35x): every pop fires by ~70% of the clear cue
// Lasting gore (visual overhaul V5, Gemini's world/splat_* and world/gib_*): a kill's splat stays on the deck SPLAT_LIFE s, fading over the
// last SPLAT_FADE s; GIBS chunks tumble out and settle. "Reduce effects" (fx.low) skips both. Element impacts (V3): fx/impact_<element>.
export const SPLAT_LIFE = 30, SPLAT_FADE = 3, GIB_LIFE = 0.9, GIBS = { plain: 2, elite: 3 };
export const impactSheet = (element) => (element ? `fx/impact_${element}` : null);
const W = ARENA.w, H = ARENA.h, TILE = 16, STAIN_LIFE = 4, SIREN = { x: W / 2, y: -10, speed: 0.9, sweep: 1.1, half: 0.18, len: 760, alpha: 0.05 };
const TAU = Math.PI * 2;
const gfx = new WeakMap(); // fx -> { floor, sig, props, decals }
// Floating debris uses only the small scrap sprites; the destructible props (crates, barrels, vats) and their break sheets are arena objects, not debris.
const DEBRIS = (names) => names.filter((n) => /debris|vent/.test(n) && !/_break/.test(n));

const cap = (a, n) => { if (a.length > n) a.splice(0, a.length - n); };
const okXY = (e) => e && Number.isFinite(e.x) && Number.isFinite(e.y);
const circle = (ctx, x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); };

// Area hits (blasts, reactions, shockwaves) drawn at their real size (playtest 2026-11-10: "the animation for its damage is so small
// compared to the range"). Every one of these sheets' art reaches its frame edge, and drawSprite draws frameW * SPRITE_K * scale wide,
// so the scale below shows radius b.r.
// No cap: a big hit looks big, because it is. Returns [{ name, scale }] in draw order, [] when no sheet is loaded (the placeholder
// ring, already drawn at b.r, takes over). getSheet(name) -> { frameW } | null.
export function blastSprites(b, getSheet) {
  const at = (name) => { const sh = getSheet(name); return sh ? [{ name, scale: (2 * b.r) / (sh.frameW * SPRITE_K) }] : []; };
  const first = (...names) => { for (const n of names) { const s = at(n); if (s.length) return s; } return []; };
  if (b.kind === "blast") {
    if (b.r >= 90) { const v = at("fx/fx_volcano_burp"); if (v.length) return v; }
    if (b.colour === PALETTE.loot?.rare) { const p = at("fx/fx_pinata_burst"); if (p.length) return p; }
    const pocket = at("fx/fx_pocket_boom");
    return pocket.length ? pocket : [...at("world/fx_shockwave_ring"), ...at("world/fx_explosion_fire")];
  }
  if (b.kind === "reaction") return [...at("world/fx_shockwave_ring"), ...first("world/fx_explosion_plasma", "world/fx_explosion_fire")];
  if (b.kind === "shock" || b.kind === "quake") {
    if (b.r >= 100) { const p = at("fx/fx_phase_stomp"); if (p.length) return p; }
    if (b.kind === "quake" || b.r >= 35) { const q = at("fx/fx_quake_slam"); if (q.length) return q; }
    return at("world/fx_shockwave_ring");
  }
  return [];
}

export function createFx(seed) {
  const rng = mulberry(typeof seed === "string" ? hash(seed) : seed >>> 0), r = (a, b) => a + (b - a) * rng();
  const fx = { seed, rng, t: 0, stepT: 0, bubbleT: 0, tankT: 0, sparkT: r(2, 4), sigT: 0, ripples: [], bubbles: [], bursts: [], goo: [], parts: [], sparks: [], leakParts: [], stains: [], gibs: [], impacts: [], hearts: [], blasts: [], arcs: [], breaks: [], words: [], points: [], pickups: [], shots: [], echoT: new Map(), elementT: new Map() };
  fx.tiles = Array.from({ length: Math.ceil(W / TILE) * Math.ceil(H / TILE) }, rng);
  fx.pools = Array.from({ length: 5 }, () => ({ x: r(40, W - 40), y: r(60, H - 60), rx: r(20, 40), ry: r(10, 22) }));
  fx.wall = [];
  const cols = Math.ceil(W / TILE), rows = Math.ceil(H / TILE);
  for (let i = 0; i < cols; i++) for (const y of [0, H - TILE]) {
    const isWin = i > 0 && i < cols - 1 && rng() < 0.14;
    const isPipe = !isWin && i > 0 && i < cols - 1 && (i % 6 === 2);
    fx.wall.push({ x: Math.min(i * TILE, W - TILE), y, win: isWin, pipe: isPipe });
  }
  for (let j = 1; j < rows - 1; j++) for (const x of [0, W - TILE]) {
    const isWin = rng() < 0.14;
    const isPipe = !isWin && (j % 6 === 2);
    fx.wall.push({ x, y: j * TILE, win: isWin, pipe: isPipe });
  }
  fx.blobs = Array.from({ length: 4 }, () => ({ x: r(60, W - 60), y: r(80, H - 80), r: r(90, 150), ph: r(0, TAU), sp: r(0.05, 0.12) }));
  fx.debris = Array.from({ length: 14 }, () => {
    const a = r(0, TAU), s = r(2, 6);
    return { x: r(20, W - 20), y: r(30, H - 30), dx: Math.cos(a) * s, dy: Math.sin(a) * s, vx: 0, vy: 0, rot: r(0, TAU), vr: 0, vr0: r(-0.4, 0.4), size: r(5, 9), u: rng() };
  });
  for (const d of fx.debris) { d.vx = d.dx; d.vy = d.dy; d.vr = d.vr0; }
  fx.leaks = Array.from({ length: 2 }, (_, i) => {
    const left = i === 0, y = r(120, H - 120);
    return { x: left ? 6 : W - 6, y, ang: (left ? 0 : Math.PI) + r(-0.35, 0.35), t: r(0, 0.1) };
  });
  fx.panel = { x: r(50, W - 50), y: TILE };
  return fx;
}

// Element signatures (S3): plasma embers rise, nanites spark a short arc, gravity draws motes inward, cryo throws shards,
// radiation drips corrosion. Each is a handful of the existing particles in the element's own colour.
const ELEMENT_GAP = 0.12;
const ELEMENT_SIGS = {
  plasma: (fx, x, y, colour) => { for (let i = 0; i < 4; i++) push(fx.parts, { x: x + (fx.rng() - 0.5) * 10, y, vx: (fx.rng() - 0.5) * 30, vy: -(40 + fx.rng() * 40), age: 0, life: 0.45, r: 1.5 + fx.rng(), colour }, CAPS.parts); },
  nanites: (fx, x, y, colour) => {
    const a = fx.rng() * TAU, len = 14 + fx.rng() * 10, pts = [];
    for (let i = 0; i <= 3; i++) { const k = i / 3, j = i === 0 || i === 3 ? 0 : (fx.rng() - 0.5) * 8; pts.push([x + Math.cos(a) * len * k - Math.sin(a) * j, y + Math.sin(a) * len * k + Math.cos(a) * j]); }
    push(fx.arcs, { pts, colour, wide: false, age: 0, life: 0.12 }, CAPS.arcs);
  },
  gravity: (fx, x, y, colour) => { for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + fx.rng() * 0.5, d = 20; push(fx.parts, { x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: -Math.cos(a) * 70, vy: -Math.sin(a) * 70, age: 0, life: 0.28, r: 1.6, colour }, CAPS.parts); } },
  cryo: (fx, x, y, colour) => { for (let i = 0; i < 5; i++) { const a = fx.rng() * TAU, s = 70 + fx.rng() * 50; push(fx.parts, { x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, age: 0, life: 0.22, r: 1.1 + fx.rng() * 0.6, colour }, CAPS.parts); } },
  radiation: (fx, x, y, colour) => { for (let i = 0; i < 3; i++) push(fx.parts, { x: x + (fx.rng() - 0.5) * 12, y: y - 4, vx: (fx.rng() - 0.5) * 12, vy: 25 + fx.rng() * 20, age: 0, life: 0.5, r: 1.6 + fx.rng(), colour }, CAPS.parts); },
};

const gooColour = (type) => ENEMY_TYPES[type]?.colour || PALETTE.mutant[1];
const push = (list, item, n) => { list.push(item); cap(list, n); };

// Ripples + death bursts + stains + debris blasts from kills; debris pushes from dashes; hit ripples from damage events (left for the number pool).
export function fxEvents(fx, world) {
  const ev = world.events;
  // Plain hits leave no ring (they were most of the screen's rings); the hit flash on the sprite already shows the hit.
  // fx.low ("reduce effects", set by the player or by a slow machine): a kill is just the pop and a few specks.
  for (const k of ev.kills) {
    if (!okXY(k)) continue;
    if (!fx.low && !fx.noNumbers && showPoints(k.pts)) push(fx.points, { x: k.x, y: k.y, pts: k.pts, stage: world.score?.stage ?? 0, age: 0 }, CAPS.points); // +points off a big kill (score S1)
    if (!fx.noFlash) push(fx.blasts, { kind: "pop", x: k.x, y: k.y, r: k.elite ? 34 : 18, colour: PALETTE.flash, age: 0, life: POP_LIFE }, CAPS.blasts); // a white pop on every kill; flashing off skips it (polish P10)
    const colour = gooColour(k.type), specks = fx.low ? 3 : 6;
    for (let i = 0; i < specks; i++) { // goo burst in the enemy's own colour
      const a = (i / specks) * TAU + fx.rng() * 0.6, s = 35 + fx.rng() * 45;
      push(fx.parts, { x: k.x, y: k.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, age: 0, life: 0.5, r: 2 + fx.rng() * 1.5, colour }, CAPS.parts);
    }
    if (fx.low) continue;
    push(fx.bursts, { x: k.x, y: k.y, age: 0 }, CAPS.bursts);
    push(fx.stains, { x: k.x, y: k.y, u: fx.rng(), age: 0, colour, gore: true }, CAPS.stains);
    for (let i = 0; i < (k.elite ? GIBS.elite : GIBS.plain); i++) { // chunks thrown clear, tumbling, slowed by the water
      const a = fx.rng() * TAU, sp = 60 + fx.rng() * 60;
      push(fx.gibs, { x: k.x, y: k.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, rot: fx.rng() * TAU, vr: (fx.rng() - 0.5) * 16, u: fx.rng(), age: 0, colour }, CAPS.gibs);
    }
    push(fx.bubbles, { x: k.x + (fx.rng() - 0.5) * 16, y: k.y, vy: -(18 + fx.rng() * 14), wob: fx.rng() * TAU, r: 1.5 + fx.rng() * 1.5 }, CAPS.bubbles);
    scatter(fx, k.x, k.y, 60, 70);
  }
  for (const b of ev.blasts ?? []) { // area hits: rings (blasts, dash shocks, reactions) and jagged arcs (chains, lightning, shards, beams)
    if (!okXY(b)) continue;
    if (b.kind === "arc") {
      const pts = [], n = b.straight ? 1 : 5; // straight: a gunbot's tracer, not a jagged zap
      for (let i = 0; i <= n; i++) { const k = i / n, j = i === 0 || i === n ? 0 : (fx.rng() - 0.5) * 14; pts.push([b.x + (b.x2 - b.x) * k - (b.y2 - b.y) / (Math.hypot(b.x2 - b.x, b.y2 - b.y) || 1) * j, b.y + (b.y2 - b.y) * k + (b.x2 - b.x) / (Math.hypot(b.x2 - b.x, b.y2 - b.y) || 1) * j]); }
      push(fx.arcs, { pts, colour: b.colour, wide: !!b.wide, age: 0, life: ARC_LIFE }, CAPS.arcs);
      if (!b.straight && getSheet("fx/fx_zapper_impact")) {
        push(fx.shots, { sheet: "fx/fx_zapper_impact", x: b.x2, y: b.y2, age: 0, life: shotLife("fx/fx_zapper_impact") }, CAPS.shots);
      }
      continue;
    }
    push(fx.blasts, { kind: b.kind, x: b.x, y: b.y, r: b.r, colour: b.colour, age: 0, life: BLAST_LIFE * (b.kind === "reaction" ? 1.4 : 1) }, CAPS.blasts);
    for (let i = 0; i < (fx.low ? 2 : 5); i++) {
      const a = fx.rng() * TAU, s = b.r * (1.2 + fx.rng() * 1.6);
      push(fx.parts, { x: b.x, y: b.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, age: 0, life: 0.35, r: 1.5 + fx.rng() * 1.5, colour: b.colour }, CAPS.parts);
    }
    scatter(fx, b.x, b.y, b.r * 1.3, 120);
  }
  if (ev.blasts) ev.blasts.length = 0;
  for (const b of ev.props ?? []) { // a broken prop plays its break sheet, sprays splinters in its colour and shoves the floor debris
    if (!okXY(b)) continue;
    const def = PROP_DEFS[b.type];
    push(fx.breaks, { name: def?.brk, x: b.x, y: b.y + (def?.r ?? 8) * 0.8, scale: def?.scale ?? 1, age: 0 }, CAPS.blasts);
    for (let i = 0; i < 8; i++) { const a = fx.rng() * TAU, s = 30 + fx.rng() * 50; push(fx.parts, { x: b.x, y: b.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, age: 0, life: 0.45, r: 1.5 + fx.rng() * 1.5, colour: def?.colour }, CAPS.parts); }
    scatter(fx, b.x, b.y, 50, 80);
  }
  if (ev.props) ev.props.length = 0;
  for (const e of ev.pod ?? []) { // world art plan C-01: the pod tears through the wall, then slams down and throws the pack clear
    if (!okXY(e)) continue;
    if (e.kind === "breach") {
      const [ix, iy] = e.side === "left" ? [1, 0] : e.side === "right" ? [-1, 0] : [0, 1]; // into the arena
      push(fx.breaks, { name: "world/fx_breach_debris", x: e.x, y: e.y, scale: 1, age: 0 }, CAPS.blasts); // Gemini's A-03 sheet once it lands
      push(fx.blasts, { kind: "shock", x: e.x + ix * 10, y: e.y + iy * 10, r: 44, colour: PALETTE.world.sheen, age: 0, life: BLAST_LIFE * 1.5 }, CAPS.blasts);
      for (let i = 0; i < (fx.low ? 4 : BREACH_SHARDS); i++) { // torn metal fanned into the arena, slowed by the water (fxUpdate drags parts)
        const a = Math.atan2(iy, ix) + (fx.rng() - 0.5) * 1.6, sp = 90 + fx.rng() * 110;
        push(fx.parts, { x: e.x, y: e.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, age: 0, life: 0.55, r: 1.5 + fx.rng() * 2, colour: fx.rng() < 0.5 ? PALETTE.world.sheen : PALETTE.term.dim }, CAPS.parts);
      }
      scatter(fx, e.x + ix * 30, e.y + iy * 30, 90, 160);
    } else if (e.kind === "land") {
      push(fx.blasts, { kind: "shock", x: e.x, y: e.y, r: SCATTER.radius, colour: PALETTE.world.sheen, age: 0, life: BLAST_LIFE * 1.5 }, CAPS.blasts);
      for (let i = 0; i < (fx.low ? 3 : 8); i++) { // a ring of silt kicked up off the deck
        const a = (i / 8) * TAU + fx.rng() * 0.4, sp = 50 + fx.rng() * 40;
        push(fx.parts, { x: e.x, y: e.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, age: 0, life: 0.5, r: 2 + fx.rng() * 1.5, colour: PALETTE.world.edge }, CAPS.parts);
      }
      scatter(fx, e.x, e.y, SCATTER.radius, 140);
    } else if (e.kind === "bank") { // the pod is picked up (playtest 2026-11-19: it "just disappears"): a green ring, sparks, a rising tag, the HUD pod pops
      push(fx.blasts, { kind: "shock", x: e.x, y: e.y, r: PICKUP.ring, colour: PALETTE.pod.main, age: 0, life: BLAST_LIFE * 1.5 }, CAPS.blasts);
      for (let i = 0; i < (fx.low ? 4 : 10); i++) {
        const a = (i / 10) * TAU + fx.rng() * 0.3, sp = 60 + fx.rng() * 50;
        push(fx.parts, { x: e.x, y: e.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30, age: 0, life: 0.45, r: 1.5 + fx.rng(), colour: PALETTE.pod.main }, CAPS.parts);
      }
      push(fx.pickups, { x: e.x, y: e.y, age: 0 }, 4);
      fx.bankAt = fx.t;
    }
  }
  if (ev.pod) ev.pod.length = 0;
  for (const e of ev.grate ?? []) { // C-04: the grate blows open; the sprite (A-05) is drawn from world.holes, this is the water and silt
    if (e.kind !== "burst" || !okXY(e)) continue;
    push(fx.blasts, { kind: "shock", x: e.x, y: e.y, r: 30, colour: PALETTE.world.sheen, age: 0, life: BLAST_LIFE }, CAPS.blasts);
    for (let i = 0; i < (fx.low ? 3 : 8); i++) {
      const a = (i / 8) * TAU + fx.rng() * 0.5, sp = 40 + fx.rng() * 50;
      push(fx.parts, { x: e.x, y: e.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30, age: 0, life: 0.45, r: 1.5 + fx.rng() * 1.5, colour: i % 2 ? PALETTE.world.sheen : PALETTE.world.edge }, CAPS.parts);
    }
    scatter(fx, e.x, e.y, 40, 110);
  }
  if (ev.grate) ev.grate.length = 0;
  for (const m of ev.mythic ?? []) { // mythic art hooks (render/mythic-fx.js)
    if (!okXY(m)) continue;
    if (m.sheet === "fx/needle_lance") { placeLance(fx, world, m); continue; }
    if (m.sheet === "fx/echo_hit") { if (fx.t - (fx.echoT.get(m.id) ?? -Infinity) < ECHO_FX_GAP) continue; fx.echoT.set(m.id, fx.t); if (fx.echoT.size > 200) fx.echoT.clear(); }
    push(fx.shots, { ...m, age: 0, life: shotLife(m.sheet) }, CAPS.shots);
    if (m.sheet === "fx/midas_burst" && !fx.low) for (let i = 0; i < MIDAS_COINS; i++) {
      const a = fx.rng() * TAU, sp = (m.r ?? 50) * (1 + fx.rng());
      push(fx.shots, { sheet: "fx/midas_coin", x: m.x, y: m.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, age: 0, life: 0.6 }, CAPS.shots);
    }
  }
  if (ev.mythic) ev.mythic.length = 0;
  // A crit throws CRIT_SPARKS gold sparks off the target (item design §4.3 system 1: crit → gold flare; Lucky Tooth's row).
  // The damage events stay for main.js (numbers), so only read them here. None in reduced-effects mode: the CRIT! number is enough.
  if (!fx.low) for (const d of ev.damage ?? []) {
    if (!d.crit || !okXY(d)) continue;
    const shTooth = getSheet("fx/fx_lucky_tooth_flare");
    if (shTooth) {
      push(fx.shots, { sheet: "fx/fx_lucky_tooth_flare", x: d.x, y: d.y, age: 0, life: shotLife("fx/fx_lucky_tooth_flare") }, CAPS.shots);
    }
    for (let i = 0; i < CRIT_SPARKS; i++) { const a = fx.rng() * TAU, s = 60 + fx.rng() * 60; push(fx.parts, { x: d.x, y: d.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, age: 0, life: 0.25, r: 1.2 + fx.rng(), colour: PALETTE.crit }, CAPS.parts); }
  }
  // Element hits look like their element (design 2026-11-09 S3): every non-kinetic item hit throws its element's signature,
  // at most once per foe per ELEMENT_GAP s so a burn tick or a chain storm never floods the screen. Drawn only; the sim is untouched.
  // A direct hit (not a damage-over-time tick) plays its element's impact sheet; with no sheet loaded, or on a tick, the particles show instead.
  if (!fx.low) for (const d of ev.damage ?? []) {
    const sig = ELEMENT_SIGS[d.element], hit = !d.tick ? impactSheet(d.element) : null;
    const key = d.element === "kinetic" ? `k${d.targetId}` : d.targetId; // kinetic sparks keep their own gap, so they never hide an element's burst
    if (!(sig || hit) || !okXY(d) || fx.t - (fx.elementT.get(key) ?? -Infinity) < ELEMENT_GAP) continue;
    fx.elementT.set(key, fx.t);
    if (fx.elementT.size > 128) fx.elementT.delete(fx.elementT.keys().next().value);
    if (hit) push(fx.impacts, { sheet: hit, x: d.x, y: d.y, age: 0, life: shotLife(hit) }, CAPS.impacts); // own pool: a hit storm never pushes a live lance out of fx.shots
    if (sig && !(hit && getSheet(hit))) sig(fx, d.x, d.y, ELEMENT_COLOUR[d.element]);
  }
  // A sniper round's impact on each foe it hits, so a one-hit kill reads as a hit (art hook fx/sniper_impact, mythic-fx.js SHOTS).
  if (!fx.low && world.shotSpec?.weaponId === "bolt-sniper") for (const d of ev.damage ?? []) {
    if (d.gun && okXY(d)) push(fx.shots, { sheet: "fx/sniper_impact", x: d.x, y: d.y, age: 0, life: shotLife("fx/sniper_impact") }, CAPS.shots);
  }
  // A burst pistol round's hit: a small white flash ring on the foe (white, not an element colour), so a burst visibly chews into it.
  if (!fx.low && world.shotSpec?.weaponId === "plasma-pistol") for (const d of ev.damage ?? []) {
    if (d.gun && okXY(d)) push(fx.blasts, { kind: "status", x: d.x, y: d.y, r: 7, colour: PALETTE.flash, age: 0, life: POP_LIFE * 0.7 }, CAPS.blasts);
  }
  for (const st of ev.status ?? []) if (okXY(st)) push(fx.blasts, { kind: "status", x: st.x, y: st.y, r: st.kind === "rupture" ? 22 : 16, colour: PALETTE.status[st.kind], age: 0, life: POP_LIFE }, CAPS.blasts); // a status trigger: a code-drawn ring in its colour (rupture: red, bigger), never the kill-burst sprite
  if (ev.status) ev.status.length = 0;
  for (const w of ev.words ?? []) if (okXY(w)) push(fx.words, { ...w, age: 0, life: WORD_LIFE }, 6); // VULNERABLE / RESISTED over the foe (specimens.js)
  if (ev.words) ev.words.length = 0;
  ev.cleared.forEach((c, i) => { if (okXY(c)) push(fx.goo, { x: c.x, y: c.y, type: c.type, wait: i * Math.min(GOO_STAGGER, GOO_BUDGET / ev.cleared.length) }, CAPS.goo); }); // type: the ghost sprite and the goo colour
  ev.cleared.length = 0;
  for (const d of ev.dash) {
    if (okXY(d)) {
      scatter(fx, d.x, d.y, 40, 90);
      const shHydro = getSheet("fx/fx_hydro_cavitation");
      if (shHydro) {
        const ang = Math.atan2(d.dy || 0, d.dx || 0);
        push(fx.shots, { sheet: "fx/fx_hydro_cavitation", x: d.x, y: d.y, angle: ang, age: 0, life: shotLife("fx/fx_hydro_cavitation") }, CAPS.shots);
      }
      const shFizzy = world.owned?.has("fizzy-legs") && getSheet("fx/fx_fizzy_burst");
      if (shFizzy) {
        push(fx.shots, { sheet: "fx/fx_fizzy_burst", x: d.x, y: d.y, age: 0, life: shotLife("fx/fx_fizzy_burst") }, CAPS.shots);
      }
    }
  }
  for (const h of ev.hurt ?? []) for (let i = 0; i < h.hearts; i++) push(fx.hearts, { slot: Math.max(0, h.left + i), age: 0, life: HEART_LIFE, dx: 6 + fx.rng() * 10 }, CAPS.hearts); // each lost heart cracks and flies off its HUD slot
  for (const h of ev.hurt ?? []) if (h.deep && okXY(h)) push(fx.shots, { sheet: "fx/suit_leak", x: h.x, y: h.y, follow: true, age: 0, life: shotLife("fx/suit_leak") }, CAPS.shots); // a deep endless hit splits the suit (art hook fx/suit_leak), on the diver as it moves
  if (ev.hurt) ev.hurt.length = 0;
  ev.kills.length = 0;
  ev.dash.length = 0;
}

// Needle Nose's lasers (combat.js fireLance, one per ray per trigger): drawn from the held gun's muzzle to the end of the hit line, and while
// a ray is still showing the next trigger refreshes that ray rather than stacking another, so a fast gun (the burst pistol's 20 a second,
// the rifle's stream) shows one steady lance instead of a strobe of overlapping ones (Mathew 2026-11-12). Drawing only.
function placeLance(fx, world, m) {
  const from = muzzleOf(world) ?? m, reach = m.r ?? 160;
  const end = { x: m.x + Math.cos(m.angle ?? 0) * reach, y: m.y + Math.sin(m.angle ?? 0) * reach };
  const lance = { ...m, x: from.x, y: from.y, angle: Math.atan2(end.y - from.y, end.x - from.x), r: Math.max(12, Math.hypot(end.x - from.x, end.y - from.y)), start: 0, age: 0, life: m.life ?? shotLife(m.sheet) };
  const live = fx.shots.find((s) => s.sheet === m.sheet && s.age < s.life && (s.ray ?? 0) === (m.ray ?? 0));
  if (live) Object.assign(live, lance);
  else push(fx.shots, lance, CAPS.shots);
}

function scatter(fx, x, y, radius, speed) {
  for (const d of fx.debris) {
    const dx = d.x - x, dy = d.y - y, dist = Math.hypot(dx, dy);
    if (dist >= radius) continue;
    const k = speed * (1 - dist / radius) + 20, n = dist || 1;
    d.vx += (dx / n) * k; d.vy += (dy / n) * k; d.vr = Math.max(-3, Math.min(3, d.vr + (fx.rng() - 0.5) * 3));
  }
}

export function fxUpdate(fx, dt, world) {
  if (!(dt > 0)) return;
  const p = world.player, rng = fx.rng;
  if (world.deathT != null && world.deathT < 1.3 && rng() < 0.6) // the flooded suit lets its air go
    push(fx.bubbles, { x: p.x + (rng() - 0.5) * 10, y: p.y - 6, vy: -(30 + rng() * 25), wob: rng() * TAU, r: 1.5 + rng() * 2.5 }, CAPS.bubbles);
  fx.t += dt;
  fx.stepT -= dt; fx.bubbleT -= dt; fx.tankT -= dt; fx.sparkT -= dt;
  if (p.moving && fx.stepT <= 0) { fx.stepT = 0.22; push(fx.ripples, { x: p.x, y: p.y + 8, age: 0, life: 0.6, r: 10 }, CAPS.ripples); }
  if (fx.bubbleT <= 0) { fx.bubbleT = 0.15 + rng() * 0.2; push(fx.bubbles, { x: 12 + rng() * (W - 24), y: H - 10, vy: -(14 + rng() * 16), wob: rng() * TAU, r: 1.5 + rng() * 2 }, CAPS.bubbles); }
  if (fx.tankT <= 0) { fx.tankT = 0.35 + rng() * 0.3; push(fx.bubbles, { x: p.x + (rng() - 0.5) * 6, y: p.y - 10, vy: -(20 + rng() * 14), wob: rng() * TAU, r: 1.5 + rng() }, CAPS.bubbles); }
  for (const l of fx.leaks) {
    l.t -= dt;
    if (l.t > 0) continue;
    l.t = 0.06;
    const a = l.ang + (rng() - 0.5) * 0.4, s = 50 + rng() * 30;
    push(fx.leakParts, { x: l.x, y: l.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, age: 0, life: 0.4 + rng() * 0.2, r: 2 }, CAPS.leak);
  }
  if (fx.sparkT <= 0) {
    fx.sparkT = 2 + rng() * 2;
    for (let i = 0; i < 5; i++) push(fx.sparks, { x: fx.panel.x, y: fx.panel.y, vx: (rng() - 0.5) * 60, vy: 10 + rng() * 40, age: 0, life: 0.5 + rng() * 0.4 }, CAPS.sparks);
  }
  for (const g of fx.goo) g.wait -= dt;
  for (const g of fx.goo.filter((q) => q.wait <= 0)) { // the chain pops: a death burst, ripple, goo spray, stain and a bubble
    push(fx.ripples, { x: g.x, y: g.y, age: 0, life: 1, r: 30 }, CAPS.ripples);
    push(fx.bursts, { x: g.x, y: g.y, age: 0 }, CAPS.bursts);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + rng() * 0.6, s = 25 + rng() * 25;
      push(fx.parts, { x: g.x, y: g.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, age: 0, life: 0.5, r: 2 + rng() * 1.5, colour: gooColour(g.type) }, CAPS.parts);
    }
    push(fx.stains, { x: g.x, y: g.y, u: rng(), age: 0, colour: gooColour(g.type) }, CAPS.stains);
    push(fx.bubbles, { x: g.x, y: g.y, vy: -(18 + rng() * 14), wob: rng() * TAU, r: 1.5 + rng() * 1.5 }, CAPS.bubbles);
  }
  fx.goo = fx.goo.filter((q) => q.wait > 0);
  for (const r of fx.ripples) r.age += dt;
  fx.ripples = fx.ripples.filter((r) => r.age < r.life);
  for (const h of fx.hearts) h.age += dt;
  fx.hearts = fx.hearts.filter((h) => h.age < h.life);
  for (const s of fx.stains) s.age += dt;
  const goreLife = splats().length ? SPLAT_LIFE : STAIN_LIFE; // a kill's splat lasts once the sheets load; the tinted-decal fallback fades fast
  fx.stains = fx.stains.filter((s) => s.age < (s.gore ? goreLife : STAIN_LIFE));
  for (const g of fx.gibs) { g.age += dt; const drag = Math.max(0, 1 - 4 * dt); g.x += g.vx * dt; g.y += g.vy * dt; g.vx *= drag; g.vy *= drag; g.rot += g.vr * dt; g.vr *= drag; }
  fx.gibs = fx.gibs.filter((g) => g.age < GIB_LIFE);
  for (const b of fx.breaks) b.age += dt;
  fx.breaks = fx.breaks.filter((b) => b.age < 0.4);
  for (const p of fx.points) p.age += dt;
  fx.points = fx.points.filter((p) => p.age < POINTS_LIFE);
  for (const w of fx.words) w.age += dt;
  fx.words = fx.words.filter((w) => w.age < w.life);
  for (const q of fx.pickups) q.age += dt;
  fx.pickups = fx.pickups.filter((q) => q.age < PICKUP.life);
  for (const b of fx.blasts) b.age += dt;
  fx.blasts = fx.blasts.filter((b) => b.age < b.life);
  for (const q of fx.shots) { q.age += dt; if (q.follow) { q.x = p.x; q.y = p.y; } if (q.vx) { q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 1 - 3 * dt; q.vy *= 1 - 3 * dt; } }
  fx.shots = fx.shots.filter((q) => q.age < q.life);
  for (const q of fx.impacts) q.age += dt;
  fx.impacts = fx.impacts.filter((q) => q.age < q.life);
  for (const a of fx.arcs) a.age += dt;
  fx.arcs = fx.arcs.filter((a) => a.age < a.life);
  for (const b of fx.bursts) b.age += dt;
  fx.bursts = fx.bursts.filter((b) => b.age < 0.5);
  for (const b of fx.bubbles) { b.y += b.vy * dt; b.x += Math.sin(fx.t * 3 + b.wob) * 6 * dt; }
  fx.bubbles = fx.bubbles.filter((b) => b.y > -6);
  for (const q of fx.parts) { q.age += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 1 - 2 * dt; q.vy *= 1 - 2 * dt; }
  fx.parts = fx.parts.filter((q) => q.age < q.life);
  for (const q of fx.leakParts) { q.age += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 1 - 2 * dt; q.vy *= 1 - 2 * dt; }
  fx.leakParts = fx.leakParts.filter((q) => q.age < q.life);
  for (const s of fx.sparks) { s.age += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 120 * dt; }
  fx.sparks = fx.sparks.filter((s) => s.age < s.life);
  const relax = Math.min(1, dt * 1.5);
  for (const d of fx.debris) {
    d.vx += (d.dx - d.vx) * relax; d.vy += (d.dy - d.vy) * relax;
    d.x += d.vx * dt; d.y += d.vy * dt; d.vr += (d.vr0 - d.vr) * relax; d.vr = Math.max(-3, Math.min(3, d.vr)); d.rot += d.vr * dt;
    if (d.x < 10 || d.x > W - 10) { d.vx = -d.vx; d.dx = -d.dx; d.x = Math.min(W - 10, Math.max(10, d.x)); }
    if (d.y < 10 || d.y > H - 10) { d.vy = -d.vy; d.dy = -d.dy; d.y = Math.min(H - 10, Math.max(10, d.y)); }
  }
}

// ---- drawing ----
const browser = () => typeof document !== "undefined";
const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };

function paintStatic(g, fx) {
  g.fillStyle = PALETTE.world.deep; g.fillRect(0, 0, W, H);
  if (paintRoom(g, fx?.seedKey || fx?.seed || 1, fx?.tier || 1)) {
    floodGrade(g);
    return;
  }
  const floors = sheetNames("world/floor_"), walls = sheetNames("world/wall_");
  if (floors.length) {
    if (sheetNames("world/floor_plate_clean").length && paintProceduralDeck(g, fx?.seedKey || fx?.seed || 1, fx?.tier || 1)) {
      // Procedural deck & decals rendered
    } else {
      const cols = Math.ceil(W / TILE), WT = { plate: 0.65, welded: 0.2, grate: 0.1, puddle: 0.05 };
      const w = floors.map((n) => Object.entries(WT).find(([k]) => n.includes(k))?.[1] ?? 0.1), tot = w.reduce((x, y) => x + y, 0);
      const pud = floors.findIndex((n) => n.includes("puddle")), plate = Math.max(0, floors.findIndex((n) => n.includes("plate"))), pick = [];
      fx.tiles.forEach((u, i) => {
        let k = 0, acc = w[0] / tot;
        while (u * 1 >= acc && k < floors.length - 1) acc += w[++k] / tot;
        if (k === pud && ((i % cols && pick[i - 1] === pud) || pick[i - cols] === pud)) k = plate;
        pick[i] = k;
        drawSprite(g, floors[k], 0, (i % cols) * TILE + TILE / 2, Math.floor(i / cols) * TILE + TILE / 2);
      });
    }
  } else {
    g.fillStyle = PALETTE.world.plate; g.fillRect(0, 0, W, H);
    g.strokeStyle = PALETTE.world.edge; g.lineWidth = 1; g.beginPath();
    for (let x = 0; x <= W; x += 32) { g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, H); }
    for (let y = 0; y <= H; y += 32) { g.moveTo(0, y + 0.5); g.lineTo(W, y + 0.5); }
    g.stroke();
    g.fillStyle = PALETTE.world.deep; g.globalAlpha = 0.55;
    for (const p of fx.pools) { g.beginPath(); g.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, TAU); g.fill(); }
    g.globalAlpha = 1;
  }
  const depth = Math.min(6, Math.max(1, fx?.tier || 1));
  const dBulk = `world/wall_d${depth}_bulkhead`;
  const dPort = `world/wall_d${depth}_porthole`;
  const dPipe = `world/wall_d${depth}_pipe`;
  const win = getSheet(dPort) ? dPort : walls.find((n) => n.includes("window"));
  const bulk = getSheet(dBulk) ? dBulk : (walls.find((n) => !n.includes("window")) || win);
  const pipe = getSheet(dPipe) ? dPipe : bulk;
  if (walls.length) {
    for (const t of fx.wall) {
      let sheetToDraw = bulk;
      if (t.win && win) sheetToDraw = win;
      else if (t.pipe && pipe) sheetToDraw = pipe;
      drawSprite(g, sheetToDraw, 0, t.x + TILE / 2, t.y + TILE / 2);
    }
  } else {
    g.fillStyle = PALETTE.world.abyss;
    g.fillRect(0, 0, W, 10); g.fillRect(0, H - 10, W, 10); g.fillRect(0, 0, 10, H); g.fillRect(W - 10, 0, 10, H);
    g.fillStyle = PALETTE.world.edge;
    for (const t of fx.wall) if (t.win) {
      if (t.y === 0) g.fillRect(t.x + 2, 2, 12, 5); else if (t.y === H - TILE) g.fillRect(t.x + 2, H - 7, 12, 5);
      else if (t.x === 0) g.fillRect(2, t.y + 2, 5, 12); else g.fillRect(W - 7, t.y + 2, 5, 12);
    }
  }
  floodGrade(g);
}

// The flooded-lab grade (visual overhaul V2, after Mathew's Gemini target): the baked deck is recoloured toward deep teal water and
// pushed darker, once per floor at bake time, so lights, shots and the diver are the brightest things on screen. No per-frame cost.
export const FLOOD_GRADE = Object.freeze({ hue: "#0f5c60", hueAlpha: 0.85, shade: "#7f9ca0" });
function floodGrade(g) {
  if (!("globalCompositeOperation" in g)) return;
  g.save();
  g.globalCompositeOperation = "color"; g.globalAlpha = FLOOD_GRADE.hueAlpha; g.fillStyle = FLOOD_GRADE.hue; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = "multiply"; g.globalAlpha = 1; g.fillStyle = FLOOD_GRADE.shade; g.fillRect(0, 0, W, H);
  g.restore();
}

// Blits the part of a 2x arena-sized canvas inside rect ({x0,y0,x1,y1} in arena units, clamped to the arena; whole arena without one).
function blitArena(ctx, c, rect) {
  const x0 = Math.max(0, Math.floor(rect ? rect.x0 : 0)), y0 = Math.max(0, Math.floor(rect ? rect.y0 : 0));
  const x1 = Math.min(W, Math.ceil(rect ? rect.x1 : W)), y1 = Math.min(H, Math.ceil(rect ? rect.y1 : H));
  if (x1 > x0 && y1 > y0) ctx.drawImage(c, x0 * 2, y0 * 2, (x1 - x0) * 2, (y1 - y0) * 2, x0, y0, x1 - x0, y1 - y0);
}

// Static floor + walls rendered once per set of loaded world sheets (browser). Without a DOM, paints straight to ctx.
function drawFloor(ctx, fx, rect) {
  if (!browser()) { paintStatic(ctx, fx); return; }
  let s = gfx.get(fx);
  if (!s) gfx.set(fx, s = { floor: null, sig: null, decal: null, fadeT: 0, lastStain: -1e9, props: [], decals: [] });
  if (!s.floor || fx.t >= fx.sigT) {
    fx.sigT = fx.t + 1;
    const sig = sheetNames("world/").join();
    if (sig !== s.sig || !s.floor) {
      s.sig = sig; s.props = DEBRIS(sheetNames("world/prop_")); s.decals = sheetNames("world/decal_"); s.floor = canvas(W * 2, H * 2);
      const g = s.floor.getContext("2d"); g.scale(2, 2); paintStatic(g, fx);
    }
  }
  ctx.save(); ctx.imageSmoothingEnabled = false; blitArena(ctx, s.floor, rect); ctx.restore();
}

// A decal frame tinted toward the goo colour, cached per sheet and colour (browser only; null elsewhere).
const tinted = new Map();
const MAX_TINTED = 80;
function tintedDecal(name, colour) {
  if (!browser()) return null;
  const sh = getSheet(name), key = `${name}|${colour}`;
  if (!sh) return null;
  let c = tinted.get(key);
  if (c && c.img === sh.img) return c.cv;
  if (tinted.size >= MAX_TINTED) {
    const firstKey = tinted.keys().next().value;
    tinted.delete(firstKey);
  }
  const cv = canvas(sh.frameW, sh.frameH), t = cv.getContext("2d");
  if (!t) return null;
  t.drawImage(sh.img, 0, 0, sh.frameW, sh.frameH, 0, 0, sh.frameW, sh.frameH);
  t.globalCompositeOperation = "source-atop"; t.globalAlpha = 0.6; t.fillStyle = colour; t.fillRect(0, 0, sh.frameW, sh.frameH);
  tinted.set(key, { cv, img: sh.img });
  return cv;
}

const splats = () => sheetNames("world/splat_");

// Goo stains: the floor decal sprites tinted to the enemy's colour (a flat ellipse when no decal sheet is loaded), fading over STAIN_LIFE.
// Drawn in the floor layer, under the depth darkness.
function drawStains(ctx, fx) {
  const names = sheetNames("world/decal_"), gore = splats();
  for (const st of fx.stains) {
    if (st.gore && gore.length) { // dark ichor, drawn as painted (never tinted), fading out over its last SPLAT_FADE s
      drawSprite(ctx, gore[Math.floor(st.u * gore.length)], 0, st.x, st.y, { alpha: Math.min(1, (SPLAT_LIFE - st.age) / SPLAT_FADE) });
      continue;
    }
    const alpha = 0.5 * (1 - st.age / STAIN_LIFE), colour = st.colour || PALETTE.mutant[1];
    if (names.length) {
      const name = names[Math.floor(st.u * names.length)], cv = tintedDecal(name, colour), sh = getSheet(name);
      if (cv) {
        const k = SPRITE_K;
        ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = alpha;
        ctx.drawImage(cv, st.x - sh.anchor[0] * k, st.y - sh.anchor[1] * k, sh.frameW * k, sh.frameH * k);
        ctx.restore();
      } else drawSprite(ctx, name, 0, st.x, st.y, { alpha });
      continue;
    }
    ctx.globalAlpha = alpha; ctx.fillStyle = colour;
    ctx.beginPath(); ctx.ellipse(st.x, st.y, 8 + st.u * 6, 5 + st.u * 4, st.u * TAU, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// Gibs: Gemini's world/gib_* chunks, turned as they tumble; a small square in the foe's colour until the art loads. Fade over the last third.
function drawGibs(ctx, fx) {
  const names = sheetNames("world/gib_");
  for (const g of fx.gibs) {
    const alpha = Math.min(1, 3 * (1 - g.age / GIB_LIFE));
    ctx.save(); ctx.translate(g.x, g.y); ctx.rotate(g.rot);
    if (names.length) drawSprite(ctx, names[Math.floor(g.u * names.length)], 0, 0, 0, { alpha });
    else { ctx.globalAlpha = alpha; ctx.fillStyle = g.colour || PALETTE.mutant[1]; ctx.fillRect(-1.5, -1.5, 3, 3); }
    ctx.restore();
  }
}

function drawDebris(ctx, fx) {
  const props = browser() ? gfx.get(fx)?.props || [] : DEBRIS(sheetNames("world/prop_"));
  for (const d of fx.debris) {
    ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.rot);
    if (!props.length || !drawSprite(ctx, props[Math.floor(d.u * props.length)], 0, 0, 0, { alpha: 0.9 })) {
      ctx.globalAlpha = 0.8; ctx.fillStyle = d.u < 0.5 ? PALETTE.world.edge : PALETTE.mutant[1];
      ctx.fillRect(-d.size / 2, -d.size / 3, d.size, d.size * 0.66);
    }
    ctx.restore();
  }
}

function drawBubble(ctx, b) {
  if (drawSprite(ctx, "world/fx_bubble", 0, b.x, b.y, { scale: Math.max(0.6, (b.r * 4) / 16), alpha: 0.7 })) return;
  ctx.save();
  ctx.globalAlpha = 0.4; ctx.fillStyle = PALETTE.world.sheen;
  ctx.fillRect(b.x - 1, b.y - 1, 2, 2);
  ctx.globalAlpha = 0.75; ctx.fillStyle = PALETTE.flash;
  ctx.fillRect(b.x - 0.5, b.y - 1, 1, 1);
  ctx.restore();
}

// A cleared enemy waiting for its pop in the tier-clear chain (design 2026-11-02 flow T1, after Brotato's wave end): it
// stands where it was, flashing white faster as its pop nears. The sim already removed it; this is drawing only.
function drawWaiting(ctx, g, t) {
  const flash = 0.2 + 0.4 * (0.5 + 0.5 * Math.sin(t * (12 + 40 / (g.wait + 0.15))));
  const name = idleSheet(g.type, getSheet), sh = getSheet(name);
  if (sh && drawSprite(ctx, name, 0, g.x, g.y)) { drawTinted(ctx, name, 0, g.x, g.y, { colour: PALETTE.flash, alpha: flash }); return; }
  ctx.save(); ctx.globalAlpha = 0.85; ctx.fillStyle = gooColour(g.type);
  ctx.beginPath(); ctx.arc(g.x, g.y, ENEMY_TYPES[g.type]?.radius ?? 8, 0, TAU); ctx.fill();
  ctx.restore();
}

// The deck the art paints: the floor, unless the intro dive shows another (artTier, unset on every real deck).
export const deckTier = (world) => world.artTier ?? world.tier;

// rect (optional, arena units) limits the floor and stain blits to the visible area.
export function fxDraw(ctx, fx, world, layer, rect) {
  if (world) {
    if (world.day?.seedKey && !fx.seedKey) fx.seedKey = world.day.seedKey;
    const tier = deckTier(world);
    if (tier && fx.tier !== tier) {
      fx.tier = tier;
      const s = gfx.get(fx);
      if (s) s.floor = null;
    }
  }
  ctx.save();
  if (layer === "floor") {
    drawFloor(ctx, fx, rect);
    if (!fx.low) drawCaustics(ctx, fx, rect); // a full-view blended overlay every frame: the first thing a slow machine sheds
    drawStains(ctx, fx);
    ctx.fillStyle = PALETTE.world.sheen;
    for (const b of fx.blobs) {
      const x = b.x + Math.sin(fx.t * b.sp * 4 + b.ph) * 30, y = b.y + Math.cos(fx.t * b.sp * 3 + b.ph) * 30;
      for (const k of [1, 0.7, 0.4]) { ctx.globalAlpha = 0.02; circle(ctx, x, y, b.r * k); ctx.fill(); }
    }
    drawDebris(ctx, fx);
    ctx.strokeStyle = PALETTE.world.sheen; ctx.lineWidth = 1.2;
    for (const r of fx.ripples) {
      const k = r.age / r.life;
      ctx.globalAlpha = 0.22 * (1 - k);
      ctx.beginPath(); ctx.ellipse(r.x, r.y, 4 + r.r * k, (4 + r.r * k) * 0.5, 0, 0, TAU); ctx.stroke();
    }
  } else {
    for (const g of fx.goo) drawWaiting(ctx, g, fx.t); // cleared enemies stand until their own pop (no one-frame vanish)
    for (const b of fx.bubbles) drawBubble(ctx, b);
    for (const b of fx.bursts) {
      const sh = getSheet("world/fx_death_burst");
      if (sh) drawSprite(ctx, "world/fx_death_burst", frameAt(sh, b.age), b.x, b.y, { scale: 1.35 });
    }
    drawGibs(ctx, fx);
    for (const b of fx.breaks) { const sh = b.name && getSheet(b.name); if (sh) drawSprite(ctx, b.name, Math.min(sh.frames - 1, frameAt(sh, b.age)), b.x, b.y, { scale: b.scale }); }
    for (const q of fx.impacts) drawShot(ctx, q); // element impacts (V3): the sheet once loaded, else nothing (the particles stood in)
    for (const q of fx.shots) drawShot(ctx, q); // mythic art hooks: sprite once delivered, else the placeholder
    for (const b of fx.blasts) {
      const progress = Math.min(1, Math.max(0, b.age / b.life));
      let drewSprite = false;

      const sprites = blastSprites(b, getSheet);
      for (const { name, scale } of sprites) {
        const sh = getSheet(name);
        drawSprite(ctx, name, Math.min(sh.frames - 1, Math.floor(progress * sh.frames)), b.x, b.y, { scale });
      }
      if (sprites.length) drewSprite = true;
      else if (b.kind === "status") {
        const shRupture = (b.r >= 20 || b.colour === PALETTE.status?.rupture) && getSheet("fx/fx_status_rupture");
        const shMeltdown = (b.colour === PALETTE.status?.toxin) && getSheet("fx/fx_meltdown_burst");
        if (shRupture) {
          const f = Math.min(shRupture.frames - 1, Math.floor(progress * shRupture.frames));
          drawSprite(ctx, "fx/fx_status_rupture", f, b.x, b.y, { scale: 1.25 });
          drewSprite = true;
        } else if (shMeltdown) {
          const f = Math.min(shMeltdown.frames - 1, Math.floor(progress * shMeltdown.frames));
          drawSprite(ctx, "fx/fx_meltdown_burst", f, b.x, b.y, { scale: 0.95 });
          drewSprite = true;
        }
      } else if (b.kind === "bubble") {
        const shShieldPop = getSheet("fx/fx_shield_pop");
        if (shShieldPop) {
          const pFrame = Math.min(shShieldPop.frames - 1, Math.floor(progress * shShieldPop.frames));
          drawSprite(ctx, "fx/fx_shield_pop", pFrame, b.x, b.y, { scale: 1.1 });
          drewSprite = true;
        }
      } else if (b.kind === "pop") {
        const shBurst = getSheet("world/fx_death_burst");
        if (shBurst) {
          const fFrame = Math.min(shBurst.frames - 1, Math.floor(progress * shBurst.frames));
          drawSprite(ctx, "world/fx_death_burst", fFrame, b.x, b.y, { scale: 1.4 });
          drewSprite = true;
        }
      }

      if (!drewSprite) {
        const k = b.age / b.life, e = 1 - (1 - k) * (1 - k), r = b.r * (0.3 + 0.7 * e);
        ctx.save();
        // Dynamic jagged blast shockwave (no raw smooth CAD circles!)
        const numPts = 10;
        ctx.beginPath();
        for (let i = 0; i < numPts; i++) {
          const a = (i / numPts) * Math.PI * 2;
          const dist = r * (0.9 + 0.2 * Math.sin(i * 3 + b.age * 20));
          const px = b.x + Math.cos(a) * dist, py = b.y + Math.sin(a) * dist;
          i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
        }
        ctx.closePath();
        ctx.globalAlpha = 0.22 * (1 - k); ctx.fillStyle = b.colour; ctx.fill();
        ctx.globalAlpha = 0.9 * (1 - k); ctx.strokeStyle = b.colour; ctx.lineWidth = 1 + 3 * (1 - k); ctx.stroke();
        // Flying ember sparks
        ctx.fillStyle = PALETTE.flash; ctx.globalAlpha = 0.85 * (1 - k);
        for (let i = 0; i < 4; i++) {
          const sa = (i / 4) * Math.PI * 2 + k * 2;
          ctx.fillRect(b.x + Math.cos(sa) * (r + 4) - 1, b.y + Math.sin(sa) * (r + 4) - 1, 2, 2);
        }
        ctx.restore();
      }
    }
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    for (const a of fx.arcs) { // a coloured glow under a white core
      const k = a.age / a.life;
      for (const [w, col, al] of [[a.wide ? 9 : 4, a.colour, 0.55], [a.wide ? 3 : 1.5, PALETTE.flash, 0.95]]) {
        ctx.globalAlpha = al * (1 - k); ctx.strokeStyle = col; ctx.lineWidth = w;
        ctx.beginPath(); a.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
      }
    }
    for (const q of fx.parts) { ctx.fillStyle = q.colour || PALETTE.mutant[1]; ctx.globalAlpha = 0.7 * (1 - q.age / q.life); circle(ctx, q.x, q.y, q.r); ctx.fill(); }
    const puff = getSheet("world/fx_steam_puff");
    for (const q of fx.leakParts) {
      const k = q.age / q.life;
      if (puff && drawSprite(ctx, "world/fx_steam_puff", Math.floor(k * puff.frames), q.x, q.y, { alpha: 0.7 * (1 - k) })) continue;
      ctx.fillStyle = PALETTE.world.sheen; ctx.globalAlpha = 0.7 * (1 - k); circle(ctx, q.x, q.y, q.r); ctx.fill();
    }
    ctx.fillStyle = PALETTE.term.text;
    for (const s of fx.sparks) { ctx.globalAlpha = 1 - s.age / s.life; ctx.fillRect(s.x - 1, s.y - 1, 2, 2); }
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = font(9);
    for (const p of fx.points) { // +points rise off the kill in the chain's warm colour, popping in then fading
      const k = p.age / POINTS_LIFE, size = 9 + Math.min(3, Math.floor(p.pts / 60));
      ctx.globalAlpha = k < 0.6 ? 1 : (1 - k) / 0.4; ctx.font = font(size);
      outlined(ctx, `+${p.pts}`, p.x, p.y - 8 - 16 * k, stageColour(p.stage), size);
    }
    ctx.font = font(9);
    for (const w of fx.words) { // the read rises and fades; green when the build breaks the layer, grey when it is resisted
      const k = w.age / w.life;
      ctx.globalAlpha = k < 0.7 ? 1 : (1 - k) / 0.3;
      outlined(ctx, w.word, w.x, w.y - 10 * k, w.tone === "strong" ? PALETTE.done : PALETTE.missed, 9);
    }
    for (const q of fx.pickups) { // a collected pod: its capsule pops up off the deck with "POD BANKED", then fades (Isaac's item hold-up, kept short)
      const k = q.age / PICKUP.life, pop = Math.min(1, q.age / 0.12), rise = PICKUP.rise * (1 - (1 - k) * (1 - k));
      ctx.globalAlpha = k < 0.7 ? 1 : (1 - k) / 0.3;
      const cx = q.x, cy = q.y - 14 - rise, s = 0.6 + 0.4 * pop + 0.15 * Math.sin(pop * Math.PI);
      ctx.fillStyle = PALETTE.ink; ctx.fillRect(cx - 5 * s, cy - 7 * s, 10 * s, 14 * s);
      ctx.fillStyle = PALETTE.pod.main; ctx.fillRect(cx - 4 * s, cy - 6 * s, 8 * s, 12 * s);
      ctx.fillStyle = PALETTE.pod.deep; ctx.fillRect(cx - 4 * s, cy - 2 * s, 8 * s, 1.5 * s); ctx.fillRect(cx - 4 * s, cy + 2 * s, 8 * s, 1.5 * s);
      outlined(ctx, "POD BANKED", cx, cy - 14 * s, PALETTE.pod.main, 9);
    }
    const a = Math.PI / 2 + Math.sin(fx.t * SIREN.speed) * SIREN.sweep, ex = SIREN.x + Math.cos(a) * SIREN.len, ey = SIREN.y + Math.sin(a) * SIREN.len;
    const gr = ctx.createLinearGradient?.(SIREN.x, SIREN.y, ex, ey), rgb = [1, 3, 5].map((i) => parseInt(PALETTE.siren.slice(i, i + 2), 16)).join();
    if (gr) { gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(1, `rgba(${rgb},0)`); }
    ctx.globalAlpha = gr ? SIREN.alpha : SIREN.alpha / 2; ctx.fillStyle = gr || PALETTE.siren;
    ctx.beginPath(); ctx.moveTo(SIREN.x, SIREN.y);
    ctx.lineTo(SIREN.x + Math.cos(a - SIREN.half) * SIREN.len, SIREN.y + Math.sin(a - SIREN.half) * SIREN.len);
    ctx.lineTo(SIREN.x + Math.cos(a + SIREN.half) * SIREN.len, SIREN.y + Math.sin(a + SIREN.half) * SIREN.len);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
