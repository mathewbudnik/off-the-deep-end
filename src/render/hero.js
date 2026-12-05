// The mutating hero (art-spec section 4): base suit + stage damage layers + up to 2 augment pieces per body slot, drawn as a paper doll.
// heroLayers is pure (no asset lookups); drawHero skips any stage/piece sheet that isn't loaded, and falls back to a mint circle if the base suit isn't.
import { getAugment } from "../augments.js";
import { HURT_IFRAMES } from "../world.js";
import { PALETTE } from "./palette.js";
import { getSheet, drawSprite, drawTinted, wornRamp } from "./assets.js";
import { frameAt, heroAnim } from "./anim.js";
import { OCTANTS, createFacing, dirOf, stepFacing } from "./facing.js";
import { boltWindow, WEAPONS } from "../shots.js";

export const SLOT_ORDER = ["back", "base", "legs", "armL", "aura", "armR", "helmet"];
const SLOTS = SLOT_ORDER.filter((s) => s !== "base");
const RARITY = { common: 0, rare: 1, prismatic: 2, mythic: 3 };
const LEVEL_SCALE = [1, 1, 1.15, 1.3];
const LEVEL_GLOW = [0, 0, 0.18, 0.32];
const FEET = 14; // hero sprite anchor is at the feet; the hit circle is centred on the player
const SECOND_OFFSET = [3, 2]; // world units, so a slot's second piece doesn't cover the first
const FALLBACK_BASE = { frameW: 64, frameH: 64, frames: 1, anchor: [32, 60] };
const shotState = new WeakMap(); // World -> WeakMap<Player, last observed shotN>; never written onto the sim.
const SHOT_WINDOW = 0.1;
// The fallback gun (the plasma pistol: there is no dart gun, Mathew 2026-11-11): its muzzle pixel, and the frame-0 spark's first
// opaque pixel. These artwork coordinates exclude transparent padding; update them if the art is replaced.
const GUN_TIP = [43, 12], SPARK_LEAD = [4, 8];
// Standing sheets with the Gun of the Day drawn in the hands: the muzzle pixel per gun (all frames), so no separate gun is drawn while idle.
const STAND_MUZZLE = { pistol: [56, 47], rifle: [56, 52], shotgun: [56, 50], sniper: [80, 46] };

// Art-spec 4.3 slot per augment.
export const AUGMENT_SLOTS = {
  "rage-juice": "back",
  "battle-scars": "aura", // item pass I2c
  "rusty-hook": "armR",
  "barnacle-boots": "legs",
  "toxic-drool": "helmet",
  "plague-pustule": "back",
  "popped-rivets": "armL",
  "meltdown-core": "aura",
  "beefcake-gland": "back",
  "fizzy-legs": "legs",
  "bubble-bladder": "back",
  "scald-aura": "aura",
  "slip-wake": "legs",
  "barnacle-orbit": "back",
  "deadeye-stance": "helmet",
  "rewind-rift": "legs", // art hook hero/piece_rewind-rift: a cracked clock dial strapped to a boot
  "bloodrush": "aura", // art hook hero/piece_bloodrush: red streaks off the shoulders
  // defence, stand-still and ally items (2026-11-07 design, ported 2026-11-19): art hooks hero/piece_<id>, no sheets yet
  "callus-patch": "armR",
  "thick-hide": "back",
  "slick-mucus": "legs",
  "heavy-heart": "aura",
  "retaliation-gland": "armL",
  "drone-dock": "back",
  "body-slam": "helmet",
  "colossus-gland": "aura",
  "plant-and-charge": "legs",
  "sentry-spawn": "back",
  "possession-spores": "helmet",
  "daisy-zapper": "armR",
  "needle-nose": "helmet",
  "boing-bullets": "armR",
  "smoldering-spit": "helmet",
  "pocket-boom": "back",
  "skid-marks": "legs",
  "bloodlust-meter": "aura",
  "desperado-dose": "armL",
  "prism-splitter": "armR",
  "frostbite-fang": "armR",
  "chain-gang-grin": "helmet",
  "pilot-light": "armR",
  "overcharged-spleen": "aura",
  "cheetah-glands": "legs",
  "lucky-tooth": "helmet",
  "revenge-pinata": "back",
  "fountain-fangs": "helmet",
  "mini-me-maker": "back",
  "healer-drone": "back",
  "quake-boots": "legs",
  "veterans-itch": "armL",
  "glass-cannon-heart": "aura",
  "bullet-hose-gland": "armR",
  "crit-cathedral": "helmet",
  "wrecking-skull": "helmet",
  "ricochet-rapture": "armR",
  "skewer-storm": "back",
  "volcano-burp": "back",
  "phase-stomp": "legs",
  "level-up-lunacy": "helmet",
  "kill-spree-fever": "aura",
  "last-gasp-glory": "aura",
  "echo-of-violence": "armL",
  "black-hole-burps": "back",
  "midas-apocalypse": "aura",
  "shadow-legion": "aura",
  "immortal-meat-pact": "armL"
};

export const mutationStage = (n) => (n >= 8 ? 3 : n >= 5 ? 2 : n >= 3 ? 1 : 0);

// owned: Map<id, level> in purchase order. Returns the draw-ordered layers; stage entries cover stages 1..N on every slot.
export function heroLayers(owned, anim = "idle") {
  const layers = [{ kind: "base", name: `hero/hero_s0_${anim}`, slot: "base", level: 1 }];
  const stage = mutationStage(owned.size);
  for (let n = 1; n <= stage; n++) for (const slot of SLOTS) layers.push({ kind: "stage", name: `hero/stage${n}_${slot}`, slot, level: 1 });
  const bySlot = {};
  let order = 0;
  for (const [id, level] of owned) {
    const slot = AUGMENT_SLOTS[id], a = getAugment(id);
    if (!slot || !a) continue;
    (bySlot[slot] ||= []).push({ id, level, rarity: RARITY[a.tier] ?? 0, order: order++ });
  }
  for (const slot of SLOTS) {
    (bySlot[slot] || []).sort((a, b) => b.rarity - a.rarity || b.level - a.level || b.order - a.order).slice(0, 2)
      .forEach((p) => layers.push({ kind: "piece", name: `hero/piece_${p.id}`, slot, level: p.level }));
  }
  return layers.sort((a, b) => SLOT_ORDER.indexOf(a.slot) - SLOT_ORDER.indexOf(b.slot)); // stable: stage layers stay before pieces
}

// Sheet to draw for an animation: "hit" may be named flinch; anything missing falls back to idle.
// The diver's idle is the planted stance holding the day's gun, else the gun-less stance.
function baseSheet(anim, skin = "diver", weapon) {
  const prefix = skin === "octo" && getSheet("hero/hero_octo_idle") ? "hero/hero_octo_" : "hero/hero_s0_";
  const names = anim === "hit" ? [`${prefix}hit`, `${prefix}flinch`]
    : anim === "idle" && prefix === "hero/hero_s0_" ? [`${prefix}stand_${weapon}`, `${prefix}stand`, `${prefix}idle`] : [`${prefix}${anim}`];
  for (const n of [...names, `${prefix}idle`, "hero/hero_s0_idle"]) if (getSheet(n)) return n;
  return null;
}

// The 8-direction diver (docs/2026-11-08-art-brief-diver-8dir.md): the body faces the aim in octants (facing.js), drawn as
// hero/diver_<dir>_<anim> with dir s|se|e|ne|n; sw|w|nw mirror se|e|ne. Render state only, keyed by the player.
const facingState = new WeakMap();
// No straight-up or straight-down body (playtest 2026-11-19: the side-view gun stood on end in one hand of the front and
// back poses). Like Nuclear Throne and Enter the Gungeon, the diver stays side-on to an up or down aim and only the gun turns;
// the side is kept until the aim leans SIDE_SWITCH past vertical, so it does not flip back and forth on a straight aim.
const SIDE_SWITCH = 0.2;
export function heroFacing(world) {
  const p = world.player, now = world.t || 0, aim = Math.atan2(world.facing[1], world.facing[0]);
  let st = facingState.get(p);
  if (!st) facingState.set(p, st = { f: createFacing(aim), t: now });
  stepFacing(st.f, aim, Math.min(0.25, Math.max(0, now - st.t)));
  st.t = now;
  const cx = Math.cos(aim);
  if (Math.abs(cx) > SIDE_SWITCH || st.side == null) st.side = cx >= 0 ? 1 : -1;
  let octant = OCTANTS[st.f.oct];
  if (octant === "n") octant = st.side > 0 ? "ne" : "nw";
  else if (octant === "s") octant = st.side > 0 ? "se" : "sw";
  return { octant, ...dirOf(octant) };
}

// A direction not drawn yet borrows its nearest drawn neighbour (ne shows se until it lands), and the east-facing diver stands in for any aim
// until its own direction is drawn; then today's sheets take over.
// Only sheets marked "approved": true in the manifest count, so a fresh art drop never replaces the diver before review.
const DIR_FALLBACK = { s: ["s", "se", "e"], se: ["se", "e", "s"], e: ["e", "se"], ne: ["ne", "se", "e"], n: ["n", "ne", "se", "e"] }; // the east-facing diver is the last resort for every aim
const DIVER_ANIM = { idle: "idle", walk: "run", dash: "dash", hit: "hit", death: "idle" };
// The aim's own direction comes first: a dash or hit not drawn facing south shows the south idle, not the side-on slide.
function diverSheet(anim, dir) {
  for (const d of DIR_FALLBACK[dir]) for (const a of [DIVER_ANIM[anim] ?? "idle", "idle"]) if (getSheet(`hero/diver_${d}_${a}`)?.approved) return `hero/diver_${d}_${a}`;
  return null;
}
const AWAY = new Set(["n", "ne", "nw"]); // facing away from the camera: the gun is drawn behind the body

// The gun hangs on the frame's grip point when the art gives one, else on the right arm. It is held no higher than GRIP_TORSO art px
// above the feet: the east sheets' raised fist put it in front of the face (Mathew 2026-11-12: "in the torso hand region").
export const GRIP_TORSO = 29;
function gripAnchor(base, frame, flip) {
  const g = base?.slots?.[frame % base.frames]?.grip;
  if (!g) return pieceAnchor(base || FALLBACK_BASE, frame, "armR", flip);
  const dx = (g[0] - base.anchor[0]) * 0.5;
  const gy = base.hold ? g[1] : Math.max(g[1], base.anchor[1] - GRIP_TORSO); // a held gun rides the frame's bob
  return [flip ? -dx : dx, (gy - base.anchor[1]) * 0.5];
}

// The two-handed hold (Mathew 2026-12-05, art in assets/hero_review/pixellab_test/gun_hold): on sheets marked `hold` the
// diver's arms are drawn in code, so they follow the gun at any aim and the body's bob. Fists sit on each gun's grip and
// handguard (gun sprite px); the far arm goes behind the gun, the near arm and both fists in front.
export const HOLD_FISTS = Object.freeze({
  "hero/hero_weapon_plasma_rifle": { rear: [14, 15], front: [38, 14] },
  "hero/hero_weapon_plasma_pistol": { rear: [10, 22], front: [34, 21] },
  "hero/hero_weapon_trench_shotgun": { rear: [14, 16], front: [38, 16] },
  "hero/hero_weapon_bolt_sniper": { rear: [15, 15], front: [36, 13] },
});
const SHOULDER = { near: [-2, -4], far: [-4, -2.5] }; // world units from the grip, facing right (art px [-4,-8] and [-8,-5])
// Pure: where the arms go, in world units. x, y: the grip; aim: radians; recoil: the gun's kick back along the aim;
// k: world units per gun px (SPRITE_K * the gun's scale); anchor: the gun's anchor; fists: a HOLD_FISTS entry.
export function holdPoints({ x, y, aim, flip, recoil = 0, k, anchor, fists }) {
  const dir = flip ? -1 : 1, c = Math.cos(aim), s = Math.sin(aim);
  const fist = ([px, py]) => {
    const lx = (px - anchor[0]) * k - recoil, ly = (py - anchor[1]) * k * (flip ? -1 : 1);
    return [x + c * lx - s * ly, y + s * lx + c * ly];
  };
  const local = ([wx, wy]) => [(wx - x) * dir, wy - y], world = ([ux, uy]) => [x + ux * dir, y + uy];
  const rear = fist(fists.rear), front = fist(fists.front);
  const [rx, ry] = local(rear), [fx, fy] = local(front), [nx, ny] = SHOULDER.near, [ax, ay] = SHOULDER.far;
  return {
    near: [world(SHOULDER.near), world([Math.min(nx, rx) - 1, Math.max(ny + 3.5, ry + 0.5)]), rear], // elbow low and back: an L
    far: [world(SHOULDER.far), world([(ax + fx) / 2 - 0.5, (ay + fy) / 2 + 1.5]), front],
    fists: [rear, front],
  };
}
const ARM_INK = PALETTE.world.abyss;
function drawArm(ctx, [a, e, b], fill, hi) {
  ctx.save();
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  for (const [w, col, dy] of [[2.4, ARM_INK, 0], [1.4, fill, 0], [0.6, hi, -0.3]]) {
    ctx.strokeStyle = col; ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(a[0], a[1] + dy); ctx.lineTo(e[0], e[1] + dy); ctx.lineTo(b[0], b[1] + dy); ctx.stroke();
  }
  ctx.restore();
}
function drawFist(ctx, [x, y], fill, hi) {
  ctx.fillStyle = ARM_INK; ctx.beginPath(); ctx.arc(x, y, 1.45, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y, 1, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = hi; ctx.fillRect(x - 0.75, y - 0.75, 0.5, 0.5);
}

function fallback(ctx, p) {
  ctx.fillStyle = PALETTE.hero.main;
  ctx.beginPath(); ctx.arc(p.x, p.y, 10, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.hero.hi; ctx.lineWidth = 2; ctx.stroke();
}

const DEFAULT_AT = { helmet: [0.5, 0.12], armL: [0.25, 0.5], armR: [0.75, 0.5], back: [0.5, 0.45], legs: [0.5, 0.85], aura: [0.5, 0.5] }; // fractions of the frame

// World-unit offset of a slot from the hero's feet: the manifest slot for this frame, else a proportional default. Mirrored when flipped.
export function pieceAnchor(base, frame, slot, flip = false) {
  const at = base.slots?.[frame % base.frames]?.[slot] ?? [DEFAULT_AT[slot][0] * base.frameW, DEFAULT_AT[slot][1] * base.frameH];
  const dx = (at[0] - base.anchor[0]) * 0.5;
  return [flip ? -dx : dx, (at[1] - base.anchor[1]) * 0.5];
}

function heroFrame(sheet, anim, backpedaling) {
  const f = frameAt(sheet, anim.t);
  return anim.name === "walk" && backpedaling ? sheet.frames - 1 - f : f;
}

// A new shot since the last drawn frame flashes once; recoil fades over SHOT_WINDOW.
function shotFlash(world) {
  let seen = shotState.get(world);
  if (!seen) shotState.set(world, seen = new WeakMap());
  const previous = seen.get(world.player) ?? 0, shotN = world.shotN || 0;
  seen.set(world.player, shotN);
  const age = world.t - world.lastShotT;
  const fresh = shotN > 0 && age >= 0 && age < SHOT_WINDOW;
  return { flash: fresh && shotN > previous, recoil: fresh ? 1.5 * (1 - age / SHOT_WINDOW) : 0 };
}

// Muzzle spark with its leading edge at (muzzleX, muzzleY) in the current transform.
function drawSpark(ctx, muzzleX, muzzleY, size = 1) {
  const sparkName = "hero/hero_muzzle_spark", spark = getSheet(sparkName);
  if (spark) {
    const scale = Math.min(0.75, 12 / spark.frameW, 12 / spark.frameH) * size; // size 2: the sniper's bigger flash
    drawSprite(ctx, sparkName, 0,
      muzzleX - (SPARK_LEAD[0] - spark.anchor[0]) * 0.5 * scale,
      muzzleY - (SPARK_LEAD[1] - spark.anchor[1]) * 0.5 * scale, { scale });
  }
  else {
    ctx.translate(muzzleX, muzzleY); ctx.scale(size, size);
    ctx.fillStyle = PALETTE.hope.peach; ctx.fillRect(0, -1, 4, 2);
    ctx.fillStyle = PALETTE.hero.glint; ctx.fillRect(1, -2, 2, 4);
  }
}

// The scope's aim line to the locked target (rotated gun space, +x along the aim): faint while the bolt cycles, brightening
// as the next round readies, so you can read when the shot comes (Nuclear Throne's sniper laser).
function drawScopeLine(ctx, world, x, y, muzzleX, muzzleY, ready) {
  const t = world.enemies?.find((e) => e.id === world.aimId);
  if (!t) return;
  const d = Math.hypot(t.x - x, t.y - y) - muzzleX;
  if (!(d > 0)) return;
  ctx.save();
  ctx.globalAlpha = 0.12 + 0.43 * ready; ctx.fillStyle = PALETTE.hero.hi; // the hero's colour: yellow is for enemy wind-ups
  ctx.fillRect(muzzleX, muzzleY - 0.25, d, 0.5);
  ctx.restore();
}

// The bolt sniper's beat (shots.js boltWindow): bolt 0..1 through the cycle after a shot (null outside it), and ready 0..1 over
// the last stretch before the next round, which brightens the scope line. Drawing only.
export function sniperBeat(world) {
  const spec = world.shotSpec, interval = 1 / ((world.stats?.fireRate ?? 3) * (spec?.rateMult ?? 1)), win = boltWindow(spec, interval);
  if (!win) return null;
  const age = world.t - world.lastShotT;
  const bolt = age >= win.at && age < win.at + win.dur ? (age - win.at) / win.dur : null;
  const ready = !Number.isFinite(age) ? 1 : Math.min(1, Math.max(0, (age - (win.at + win.dur)) / Math.max(0.01, interval - win.at - win.dur)));
  return { bolt, ready };
}

// Where the gun's muzzle was last drawn, in world units (render state, per world), so Needle Nose's lance starts at the barrel of
// whichever gun is held instead of the diver's centre. null before the gun is first drawn.
const muzzleAt = new WeakMap();
export const muzzleOf = (world) => muzzleAt.get(world) ?? null;

// Render-only size tweaks per held gun (Mathew 2026-11-20: the plasma rifle read too small). Kept out of shots.js so the sim fingerprint holds.
export const GUN_GROW = Object.freeze({ "hero/hero_weapon_plasma_rifle": 1.15 });
function drawWeapon(ctx, world, x, y, flip, hold = false) {
  const { flash, recoil } = shotFlash(world);
  const held = world.shotSpec?.gun;
  const isSniper = world.weapon === "sniper" || held?.sprite?.includes("sniper");
  const fallbackGun = isSniper ? "hero/hero_weapon_bolt_sniper" : "hero/hero_weapon_plasma_pistol";
  const levelName = held && getSheet(held.sprite) ? held.sprite : (getSheet(fallbackGun) ? fallbackGun : (held?.sprite ?? fallbackGun));
  const gunName = levelName, gun = getSheet(gunName);
  const tip = gunName === held?.sprite ? held.tip : (isSniper ? [73, 10] : GUN_TIP);
  const beat = sniperBeat(world);
  // Scale guns 20% larger in-game (+20% size per Mathew):
  const span = held ? (held.span ?? (isSniper ? 50 : 34)) : 28;
  const scale = (gun ? (held ? Math.min(1.2, span / gun.frameW, (24 / gun.frameH) * 1.2) : Math.min(1, 28 / gun.frameW, 24 / gun.frameH)) : 1) * (GUN_GROW[gunName] ?? 1);
  const muzzleX = gun ? (tip[0] - gun.anchor[0]) * 0.5 * scale : (isSniper ? 24 : 12);
  const muzzleY = gun ? (tip[1] - gun.anchor[1]) * 0.5 * scale : 0;
  const aim = Math.atan2(world.facing[1], world.facing[0]), my = flip ? -muzzleY : muzzleY;
  muzzleAt.set(world, { x: x + Math.cos(aim) * muzzleX - Math.sin(aim) * my, y: y + Math.sin(aim) * muzzleX + Math.cos(aim) * my });
  const burst = !!world.shotSpec?.burst, kick = recoil * (beat ? 2.5 : burst ? 2 : 1);
  const fists = hold && gun && HOLD_FISTS[gunName];
  const arms = fists && holdPoints({ x, y, aim, flip, recoil: kick, k: 0.5 * scale, anchor: gun.anchor, fists });
  const suit = arms && wornRamp();
  if (arms) drawArm(ctx, arms.far, PALETTE.hero.tankShade, PALETTE.hero.tank);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(aim);
  if (flip) ctx.scale(1, -1); // Keep the grip below the barrel on the left, without reversing aim.
  if (beat) drawScopeLine(ctx, world, x, y, muzzleX, muzzleY, beat.ready);
  ctx.translate(-kick, 0); // the sniper kicks harder, the burst pistol bucks with every round
  // Bolt art: frame 0 at rest, frames 1.. play through the bolt cycle. Authentic DSR-50 sprite always takes precedence.
  if (gun) drawSprite(ctx, gunName, beat?.bolt != null && gun.frames > 1 ? 1 + Math.min(gun.frames - 2, Math.floor(beat.bolt * (gun.frames - 1))) : 0, 0, 0, { scale });
  else {
    ctx.fillStyle = PALETTE.world.abyss; ctx.fillRect(-2, -3, 14 * scale, 8 * scale);
    ctx.fillStyle = PALETTE.hero.hi; ctx.fillRect(0, -2 * scale, 12 * scale, 3 * scale);
    ctx.fillStyle = PALETTE.hero.shade; ctx.fillRect(0, 1 * scale, 7 * scale, 3 * scale);
    ctx.fillStyle = PALETTE.hero.main; ctx.fillRect(-1 * scale, 1 * scale, 3 * scale, 4 * scale);
  }
  if (flash) drawSpark(ctx, muzzleX, muzzleY, beat ? 2 : burst ? 1.7 : 1);
  ctx.restore();
  if (arms) {
    drawArm(ctx, arms.near, suit.shade, suit.main);
    for (const f of arms.fists) drawFist(ctx, f, suit.shade, suit.main);
  }
}

// The gun is part of the standing sheet: only the spark, at the drawn muzzle, mirrored with the body.
function drawBakedFlash(ctx, world, base, muzzle, fx, fy, flip) {
  if (!shotFlash(world).flash) return;
  ctx.save();
  ctx.translate(fx + (flip ? -1 : 1) * (muzzle[0] - base.anchor[0]) * 0.5, fy + (muzzle[1] - base.anchor[1]) * 0.5);
  if (flip) ctx.scale(-1, 1);
  drawSpark(ctx, 0, 0);
  ctx.restore();
}

export const PICK_FLASH = 0.15;
const HURT_FLASH = 0.15, HURT_BLINK = 0.1; // seconds
export const wallSeconds = () => (globalThis.performance?.now?.() ?? 0) / 1000;
// A bigger hit flashes longer and redder (damage tiers, design 2026-11-01 §12.1); 1 heart keeps the original 0.15 s at 0.55.
export const hurtFlashFor = (hearts) => ({ dur: HURT_FLASH * (1 + 0.5 * (hearts - 1)), alpha: Math.min(0.85, 0.55 + 0.15 * (hearts - 1)) });

// The death beat (world.deathT seconds into game "dying"): a white flash, then the flooded suit tilts, sinks and fades,
// while the screen darkens. Pure, so it is tested; DEATH_SECONDS (game.js) is 2. At DEATH_STAMP_AT, after a beat of silence,
// TERMINATED stamps down and holds into the report (boss-to-ending design §7.2: the kill beat mirrored).
export const DEATH_STAMP_AT = 0.9;
export function deathPose(t) {
  const k = Math.min(1, t / 1.4);
  return {
    white: Math.max(0, 1 - t / 0.25),
    sink: 18 * k * k, // world units, easing in like a body going under
    tilt: 0.55 * Math.min(1, t / 0.9), // radians
    alpha: t < 0.5 ? 1 : Math.max(0, 1 - (t - 0.5) / 0.9),
    screen: Math.min(0.55, t * 0.45), // navy over the arena
  };
}

// Colossus Gland: the diver is drawn at its real (bigger) size, about the feet (augments.js colossus.scale).
export function drawHero(ctx, world) {
  const p = world.player, anim = heroAnim(world);
  const layers = heroLayers(world.owned, anim.name);
  ctx.save();
  let hidden = false;
  if (world.iframes > 0 && p.hurtT < HURT_IFRAMES) {
    hidden = Math.floor(p.hurtT / HURT_BLINK) % 2 === 1; // after a hurt: hidden every other 0.1 s
    if (hidden) ctx.globalAlpha = 0;
  } else if (world.iframes > 0) {
    const reducedMotion = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    // Smooth 2 Hz pulse in simulation time; drawSprite multiplies this alpha for every layer.
    ctx.globalAlpha *= reducedMotion ? 0.55 : 0.775 - 0.225 * Math.cos(world.t * Math.PI * 4);
  }
  const skin = world.skin || "diver";
  const face = skin === "diver" ? heroFacing(world) : null;
  const diverName = face && diverSheet(anim.name, face.dir);
  const baseName = diverName ?? baseSheet(anim.name, skin, world.weapon), base = baseName && getSheet(baseName);
  const flip = diverName ? face.flip : world.facing[0] < 0, fx = p.x;
  let fy = p.y + FEET;
  const big = world.owned.has("colossus-gland") ? getAugment("colossus-gland").colossus.scale : 1;
  if (big !== 1) { ctx.translate(fx, fy); ctx.scale(big, big); ctx.translate(-fx, -fy); }
  const dying = world.deathT != null ? deathPose(world.deathT) : null;
  if (dying) {
    fy += dying.sink;
    ctx.globalAlpha *= dying.alpha;
    ctx.translate(fx, fy); ctx.rotate(flip ? -dying.tilt : dying.tilt); ctx.translate(-fx, -fy); // topples about the feet
  }
  const hit = hurtFlashFor(p.lastHitHearts ?? 1), flashing = p.hurtT < hit.dur && !hidden, redA = hit.alpha * (1 - p.hurtT / hit.dur);
  let tinted = false;
  const frame = base ? heroFrame(base, anim, p.backpedaling) : 0;
  const gunBehind = !!diverName && AWAY.has(face.octant);
  if (gunBehind) { const hand = gripAnchor(base, frame, flip); drawWeapon(ctx, world, fx + hand[0], fy + hand[1], flip); }
  if (!base) fallback(ctx, p);
  else {
    const seen = {};
    for (const l of layers) {
      if (l.kind === "base") {
        if (world.dashLeft > 0) {
          // Dynamic high-speed ghost afterimages along dash trajectory
          const [mx, my] = world.moveFacing || [0, -1];
          const hasFireDash = world.owned.has("skid-marks") || world.owned.has("pilot-light");
          const hasClones = world.owned.has("shadow-legion");
          const tint1 = hasFireDash ? PALETTE.element.plasma : (hasClones ? PALETTE.hero.hi : PALETTE.hero.main);
          const tint2 = hasFireDash ? PALETTE.loot.rare : (hasClones ? PALETTE.element.nanites : PALETTE.element.cryo);
          drawTinted(ctx, baseName, frame, fx - mx * 14, fy - my * 14, { flip, colour: tint1, alpha: 0.42 });
          drawTinted(ctx, baseName, frame, fx - mx * 28, fy - my * 28, { flip, colour: tint2, alpha: 0.22 });
          // Hydrodynamic cavitation thrust jet plume (light translucent background layer)
          const shDash = getSheet("vfx/fx_dash_burst");
          if (shDash) {
            const ang = Math.atan2(my, mx) + Math.PI;
            ctx.save();
            ctx.translate(fx, fy - 10);
            ctx.rotate(ang);
            const dFr = Math.floor((world.t * 12) % shDash.frames);
            drawSprite(ctx, "vfx/fx_dash_burst", dFr, 0, 0, { scale: 1.1, alpha: 0.32 });
            ctx.restore();
          }
        }
        drawSprite(ctx, baseName, frame, fx, fy, { flip });
        if (flashing) tinted = drawTinted(ctx, baseName, frame, fx, fy, { flip, colour: PALETTE.heart.full, alpha: redA }) || tinted;
        if (dying?.white) drawTinted(ctx, baseName, frame, fx, fy, { flip, colour: PALETTE.flash, alpha: dying.white });
        continue;
      }
      const sheet = getSheet(l.name);
      if (!sheet) continue; // stage/piece art not delivered yet: draw nothing rather than a floating dot
      const k = l.kind === "piece" ? seen[l.slot] = (seen[l.slot] || 0) + 1 : 1;
      const at = pieceAnchor(base, frame, l.slot, flip), off = k > 1 ? SECOND_OFFSET : [0, 0];
      const x = fx + at[0] + off[0] * (flip ? -1 : 1), y = fy + at[1] + off[1];
      const f = heroFrame(sheet, anim, p.backpedaling), scale = LEVEL_SCALE[l.level] ?? 1.3;
      drawSprite(ctx, l.name, f, x, y, { flip, scale });
      if (flashing) drawTinted(ctx, l.name, f, x, y, { flip, scale, colour: PALETTE.heart.full, alpha: redA });
      if (l.level >= 2) {
        ctx.save(); ctx.globalCompositeOperation = "lighter";
        drawSprite(ctx, l.name, f, x, y, { flip, scale, alpha: LEVEL_GLOW[Math.min(3, l.level)] });
        ctx.restore();
      }
    }
  }
  const muzzle = baseName === `hero/hero_s0_stand_${world.weapon}` && STAND_MUZZLE[world.weapon];
  if (muzzle) drawBakedFlash(ctx, world, base, muzzle, fx, fy, flip);
  else if (!gunBehind) {
    const hand = gripAnchor(base, frame, flip);
    drawWeapon(ctx, world, fx + hand[0], fy + hand[1], flip, !!base?.hold);
  }
  // On the wall clock (seconds, main.js flashHero), not world.t: a pick lands just before a tier card, when world.t stands
  // still, and the bloom froze at full over the diver for the whole 2 s countdown. Drawing only, so the clock is allowed here.
  const sincePick = wallSeconds() - (world.pickFlashAt ?? -Infinity);
  if (sincePick >= 0 && sincePick < PICK_FLASH && !hidden) { // pick flash: a fading white bloom over the hero
    ctx.globalAlpha = 0.7 * (1 - sincePick / PICK_FLASH); ctx.fillStyle = PALETTE.flash;
    ctx.beginPath(); ctx.arc(p.x, p.y, 11, 0, Math.PI * 2); ctx.fill();
  }
  if (flashing && !tinted) { // no sprite to tint (no DOM or no art): a red disc instead
    ctx.globalAlpha = redA; ctx.fillStyle = PALETTE.heart.full;
    ctx.beginPath(); ctx.arc(p.x, p.y, 11, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// The diver holding the Gun of the Day for the paper screens (home tank, briefing, personnel file), drawn by drawHero
// itself so it always matches the fight: east-facing, standing, the gun in the raised hand. Returns a PNG data URL
// cropped to the drawing, or null before the approved diver sheet has loaded (callers keep their old art then).
export function heroPortrait(weapon = "pistol", px = 4) {
  if (!getSheet("hero/diver_e_idle")?.approved || typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = c.height = 120 * px;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;
  ctx.scale(px, px);
  const gun = WEAPONS[weapon]?.gun;
  drawHero(ctx, { t: 0, owned: new Map(), weapon, shotSpec: gun ? { gun } : undefined, facing: [1, 0], moveFacing: [1, 0], iframes: 0,
    dashLeft: 0, shotN: 0, lastShotT: -Infinity, player: { x: 50, y: 60, hp: 5, hurtT: Infinity, moving: false, backpedaling: false } });
  const { data, width, height } = ctx.getImageData(0, 0, c.width, c.height);
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (data[(y * width + x) * 4 + 3]) {
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  if (x1 < 0) return null;
  const out = document.createElement("canvas");
  out.width = x1 - x0 + 1; out.height = y1 - y0 + 1;
  out.getContext("2d").drawImage(c, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
  return out.toDataURL();
}
