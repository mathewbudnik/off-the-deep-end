// Mythic art hooks (docs/2026-11-07-art-brief-mythics.md, docs/ART-HOOKS.md): one-shot moments and looping sheets.
// A hook draws its sprite once the sheet is in assets/manifest.json, else the placeholder shape here. The sim only pushes
// world.events.mythic {sheet, x, y, angle?, r?, id?}; fx.js turns each into a shot {sheet, x, y, angle, r, age, life} and
// draws it with drawShot. x2: the sheet is authored at 1 art px per world unit and drawn at 2x (the brief's big area effects).
import { getSheet, drawSprite, SPRITE_K } from "./assets.js";
import { frameAt } from "./anim.js";

const TAU = Math.PI * 2;
const VIOLET = "#C084FC", GOLD = "#FFC233", RED = "#FF2D55", MEAT = "#FF3D6E", AMBER = "#FFB36B", ECHO = "#C06BFF", VOID = "#1A1033", SMOKE = "#3A3550";
const CRYO = "#7FE6FF", MINT = "#7CF5D0", RAD = "#A8FF3E", BRASS = "#D2913C";
const PLASMA = "#FF8A1A", FIRE = "#FF5A1F", RUPTURE = "#C2183A", ACID = "#D4FF5A"; // plasma and rupture match palette.js element/status colours
const ring = (ctx, x, y, r, colour, width, alpha) => { ctx.globalAlpha = alpha; ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.beginPath(); ctx.arc(x, y, Math.max(0.1, r), 0, TAU); ctx.stroke(); };
const disc = (ctx, x, y, r, colour, alpha) => { ctx.globalAlpha = alpha; ctx.fillStyle = colour; ctx.beginPath(); ctx.arc(x, y, Math.max(0.1, r), 0, TAU); ctx.fill(); };

// One-shot hooks: life (s) without a sprite (with one: frames / fps), and the placeholder at progress u (0..1).
export const SHOTS = {
  // Defence, stand-still and ally items (2026-11-07 design, ported 2026-11-19): placeholders until their sheets land.
  "fx/spore_rise": { life: 0.4, ph: (ctx, s, u) => { for (let i = 0; i < 5; i++) disc(ctx, s.x + Math.cos(i * 1.3) * 6, s.y - 14 * u - i * 2, 1.5, "#D9FFF3", 1 - u); } },
  "fx/sentry_grow": { life: 0.4, ph: (ctx, s, u) => { ctx.globalAlpha = 1; ctx.fillStyle = "#FFB59A"; ctx.beginPath(); ctx.moveTo(s.x - 7 * u, s.y + 3); ctx.lineTo(s.x + 7 * u, s.y + 3); ctx.lineTo(s.x, s.y + 3 - 13 * u); ctx.closePath(); ctx.fill(); } },
  "fx/shrug": { life: 0.45, ph: (ctx, s, u) => { ctx.globalAlpha = 1 - u; ctx.fillStyle = "#C9C3D9"; ctx.font = "bold 8px monospace"; ctx.textAlign = "center"; ctx.fillText("SHRUG", s.x, s.y - 22 - 8 * u); } },
  "fx/drone_block": { life: 0.25, ph: (ctx, s, u) => ring(ctx, s.x, s.y, 4 + 8 * u, "#E9FFF8", 2, 1 - u) },
  "fx/slam_hit": { life: 0.25, ph: (ctx, s, u) => ring(ctx, s.x, s.y, 6 + 14 * u, "#FFB59A", 3, 1 - u) },
  "fx/retaliate": { life: 0.35, ph: (ctx, s, u) => ring(ctx, s.x, s.y, (s.r ?? 67) * u, "#FF8A5C", 4, 1 - u) },
  "fx/gut_vortex_open": { life: 0.33, x2: true, ph: (ctx, s, u) => { ring(ctx, s.x, s.y, 35 * u, VIOLET, 3, 1 - u * 0.5); disc(ctx, s.x, s.y, 10 * (1 - u), VOID, 0.9); } },
  "fx/gut_vortex_close": { life: 0.5, x2: true, ph: (ctx, s, u) => { const r = s.r ?? 110; if (u < 0.6) disc(ctx, s.x, s.y, r * (1 - u / 0.6), VOID, 0.5); else ring(ctx, s.x, s.y, 20 + 40 * (u - 0.6) / 0.4, VIOLET, 2, 1 - u); } },
  "fx/frenzy_trigger": { life: 0.5, ph: (ctx, s, u) => { ring(ctx, s.x, s.y - 4, 10 + 70 * u, MEAT, 4, 1 - u); ring(ctx, s.x, s.y - 4, 40 * (1 - u), MEAT, 2, 0.8); } },
  "fx/frenzy_heal": { life: 0.33, ph: (ctx, s, u) => { disc(ctx, s.x - 2.5, s.y - 14 - 6 * u, 3, MEAT, 1 - u); disc(ctx, s.x + 2.5, s.y - 14 - 6 * u, 3, MEAT, 1 - u); } },
  // Gunbot Brood: a gunbot hatches beside the diver (art hook fx/gunbot_hatch, see the Gemini brief 2026-11-12).
  "fx/gunbot_hatch": { life: 0.3, ph: (ctx, s, u) => { ring(ctx, s.x, s.y - 4, 6 + 22 * u, MINT, 2.5, 1 - u); disc(ctx, s.x, s.y - 4, 5 * (1 - u), "#FFFFFF", 1 - u); } },
  "fx/gunbot_hit": { life: 0.16, ph: (ctx, s, u) => { disc(ctx, s.x, s.y, 7 * (1 - u), "#FFFFFF", 1 - u); ring(ctx, s.x, s.y, 5 + 10 * u, MINT, 2.5, 1 - u); } },
    // Healer Drone's boons (world.js tickDrone): shield, rally (fire rate), heart, fury (damage).
  "fx/drone_shield": { life: 0.4, ph: (ctx, s, u) => ring(ctx, s.x, s.y - 4, 10 + 14 * u, CRYO, 2.5, 1 - u) },
  "fx/drone_rally": { life: 0.4, ph: (ctx, s, u) => ring(ctx, s.x, s.y - 4, 10 + 18 * u, MINT, 2.5, 1 - u) },
  "fx/drone_heart": { life: 0.5, ph: (ctx, s, u) => { disc(ctx, s.x, s.y - 16 - 10 * u, 3.5, MEAT, 1 - u); ring(ctx, s.x, s.y - 4, 8 + 12 * u, MEAT, 2, 1 - u); } },
  "fx/drone_fury": { life: 0.4, ph: (ctx, s, u) => ring(ctx, s.x, s.y - 4, 10 + 18 * u, RED, 2.5, 1 - u) },
  "fx/frenzy_end": { life: 0.5, ph: (ctx, s, u) => ring(ctx, s.x, s.y - 4, 34 * (1 - u), MEAT, 2, 0.9 * (1 - u)) },
  "fx/echo_hit": { life: 0.25, ph: (ctx, s, u) => { ring(ctx, s.x + 3, s.y - 3, 4 + 10 * u, ECHO, 2, 1 - u); ring(ctx, s.x + 3, s.y - 3, 2 + 6 * u, ECHO, 1, 1 - u); } },
  "fx/midas_burst": { life: 0.5, x2: true, ph: (ctx, s, u) => { disc(ctx, s.x, s.y, (s.r ?? 52) * Math.min(1, u * 3), GOLD, 0.35 * (1 - u)); ring(ctx, s.x, s.y, (s.r ?? 52) * u, GOLD, 2, 1 - u); } },
  // Midas Apocalypse's gild (item pass I1): a gold ring snapping shut on the foe; a shard is a gold streak flying from the shattered foe to (tx, ty).
  "fx/gild_on": { life: 0.35, ph: (ctx, s, u) => { ring(ctx, s.x, s.y, 30 * (1 - u) + 10, GOLD, 3, 1 - u * 0.6); disc(ctx, s.x, s.y, 14 * (1 - u), "#FFF4C2", 0.8 * (1 - u)); } },
  "fx/gild_shard": { life: 0.22, ph: (ctx, s, u) => {
    const tx = s.tx ?? s.x, ty = s.ty ?? s.y, h = Math.min(1, u * 1.4), t0 = Math.max(0, h - 0.4);
    const hx = s.x + (tx - s.x) * h, hy = s.y + (ty - s.y) * h;
    ctx.globalAlpha = 1 - u * 0.5; ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(s.x + (tx - s.x) * t0, s.y + (ty - s.y) * t0); ctx.lineTo(hx, hy); ctx.stroke();
    disc(ctx, hx, hy, 3, "#FFF4C2", 1 - u * 0.5);
  } },
  "fx/midas_coin": { life: 0.6, ph: (ctx, s, u) => { ctx.globalAlpha = 1 - u; ctx.fillStyle = GOLD; const w = 2.5 * Math.abs(Math.cos(u * 12)); ctx.fillRect(s.x - w / 2, s.y - 2, Math.max(0.5, w), 4); } },
  "fx/clone_rise": { life: 0.4, ph: (ctx, s, u) => { ctx.globalAlpha = 0.8; ctx.fillStyle = VOID; ctx.beginPath(); ctx.ellipse(s.x, s.y + 6, 12 * u, 4 * u, 0, 0, TAU); ctx.fill(); } },
  "fx/clone_fade": { life: 0.5, ph: (ctx, s, u) => { for (let i = 0; i < 3; i++) disc(ctx, s.x + (i - 1) * 6, s.y - 4 - 14 * u - i * 3, 4 * (1 - u) + 1, SMOKE, 0.7 * (1 - u)); } },
  // Item pass I3 (Mathew 2026-11-11: "hard to see"): the cut is a 40 px X, white core on a red edge, that snaps open and fades;
  // the slash and refresh sprites draw at 2x.
  "fx/rush_cut": { life: 0.28, ph: (ctx, s, u) => {
    const k = Math.min(1, u * 5), L = 22 * k, a = s.angle ?? 0;
    ctx.translate(s.x, s.y); ctx.rotate(a); ctx.lineCap = "round";
    for (const [w, c, al] of [[9, RED, 0.55], [3.5, "#FFFFFF", 1]]) {
      ctx.globalAlpha = al * (1 - u); ctx.strokeStyle = c; ctx.lineWidth = w * (1 - u * 0.5);
      ctx.beginPath(); ctx.moveTo(-L, -L * 0.55); ctx.lineTo(L, L * 0.55); ctx.moveTo(-L, L * 0.55); ctx.lineTo(L, -L * 0.55); ctx.stroke();
    }
    for (let i = 0; i < 5; i++) { const b = (i / 5) * TAU + 0.3, r = 10 + 26 * u; disc(ctx, Math.cos(b) * r, Math.sin(b) * r, 2.2 * (1 - u), RED, 1 - u); }
  } },
  "fx/rush_slash": { life: 0.2, x2: true, ph: (ctx, s, u) => { ctx.save(); ctx.translate(s.x, s.y); ctx.rotate((s.angle ?? 0) + Math.PI / 2); ctx.globalAlpha = 1 - u; ctx.strokeStyle = RED; ctx.lineWidth = 3 * (1 - u) + 1; ctx.beginPath(); ctx.arc(0, 6, 14, -Math.PI * 0.85, -Math.PI * 0.15); ctx.stroke(); ctx.restore(); } },
  "fx/rush_refresh": { life: 0.25, x2: true, ph: (ctx, s, u) => { ring(ctx, s.x, s.y - 4, 12 + 22 * u, RED, 3, 1 - u); for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.4; disc(ctx, s.x + Math.cos(a) * 26 * u, s.y - 4 + Math.sin(a) * 26 * u, 1.5, RED, 1 - u); } } },
  "fx/rift_open": { life: 0.5, x2: true, ph: (ctx, s, u) => { ring(ctx, s.x, s.y, 28 * u, AMBER, 3.5, 1 - u * 0.4); disc(ctx, s.x, s.y, 14 * (1 - u), AMBER, 0.5 * (1 - u)); } },
  "fx/recall_arrive": { life: 0.5, x2: true, ph: (ctx, s, u) => { ring(ctx, s.x, s.y, 36 * (1 - u) + 4, AMBER, 4, 1 - u * 0.5); disc(ctx, s.x, s.y, 16 * u, AMBER, 0.7 * (1 - u)); } },
  "fx/sniper_impact": { life: 0.22, ph: (ctx, s, u) => { disc(ctx, s.x, s.y, 7 * (1 - u), "#F2F7F0", 0.9 * (1 - u)); ring(ctx, s.x, s.y, 4 + 14 * u, "#F2F7F0", 2, 1 - u); } }, // the bolt sniper's round landing (weapon, not mythic)
  "fx/recall_cut": { life: 0.35, x2: true, ph: (ctx, s, u) => { ctx.globalAlpha = 1 - u; ctx.strokeStyle = AMBER; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(s.x - 14, s.y - 14); ctx.lineTo(s.x + 14, s.y + 14); ctx.moveTo(s.x + 14, s.y - 14); ctx.lineTo(s.x - 14, s.y + 14); ctx.stroke(); } },
  "fx/fx_daisy_zapper": { life: 0.26, ph: (ctx, s, u) => { ring(ctx, s.x, s.y, 16 * u, VIOLET, 2, 1 - u); } },
  "fx/fx_zapper_impact": { life: 0.22, ph: (ctx, s, u) => { disc(ctx, s.x, s.y, 6 * (1 - u), VIOLET, 0.9); ring(ctx, s.x, s.y, 12 * u, "#FFFFFF", 1.5, 1 - u); } },
  // Needle Nose's plasma laser (combat.js fireLance): its hit line, s.r long and s.w wide; s.form is the gun's (shots.js lanceShape).
  "fx/needle_lance": { life: 0.2, ph: (ctx, s, u) => plasmaLaser(ctx, s, u) },
  "fx/fx_pierce_burst": { life: 0.20, ph: (ctx, s, u) => { ring(ctx, s.x, s.y, 14 * u, MINT, 2, 1 - u); } },
  "fx/fx_boing_bounce": { life: 0.20, ph: (ctx, s, u) => { ring(ctx, s.x, s.y, 12 * u, BRASS, 2, 1 - u); } },
  "fx/fx_frost_shatter": { life: 0.42, ph: (ctx, s, u) => { ring(ctx, s.x, s.y, 22 * u, CRYO, 3, 1 - u); disc(ctx, s.x, s.y, 8 * (1 - u), CRYO, 0.8); } },
  "fx/fx_pocket_boom": { life: 0.50, ph: (ctx, s, u) => { disc(ctx, s.x, s.y, 24 * (1 - u), "#FF8A1A", 0.8); ring(ctx, s.x, s.y, 32 * u, "#FFE03A", 3, 1 - u); } },
  "fx/fx_blood_siphon": { life: 0.42, ph: (ctx, s, u) => { disc(ctx, s.x, s.y, 5 * (1 - u * 0.5), RED, 0.9); ring(ctx, s.x, s.y, 10 * u, MEAT, 1.5, 1 - u); } },
  "fx/fx_meltdown_burst": { life: 0.50, ph: (ctx, s, u) => { disc(ctx, s.x, s.y, 28 * (1 - u), RAD, 0.6); ring(ctx, s.x, s.y, 36 * u, RAD, 3, 1 - u); } },
  "fx/fx_prism_split": { life: 0.20, ph: (ctx, s, u) => { ring(ctx, s.x, s.y, 14 * u, CRYO, 2, 1 - u); disc(ctx, s.x, s.y, 5 * (1 - u), MINT, 0.8); } },
  "fx/fx_volcano_burp": { life: 0.50, ph: (ctx, s, u) => { disc(ctx, s.x, s.y, 42 * (1 - u), "#FF8A1A", 0.75); ring(ctx, s.x, s.y, 50 * u, "#FFE03A", 4, 1 - u); } },
  "fx/fx_phase_stomp": { life: 0.50, ph: (ctx, s, u) => { ring(ctx, s.x, s.y, 56 * u, MINT, 4, 1 - u); ring(ctx, s.x, s.y, 28 * (1 - u), CRYO, 2, 0.7); } },
  "fx/fx_pinata_burst": { life: 0.33, ph: (ctx, s, u) => { disc(ctx, s.x, s.y, 26 * (1 - u), RED, 0.8); ring(ctx, s.x, s.y, 32 * u, GOLD, 3, 1 - u); } },
  "fx/fx_lucky_tooth_flare": { life: 0.25, ph: (ctx, s, u) => { ring(ctx, s.x, s.y, 12 * u, GOLD, 2, 1 - u); disc(ctx, s.x, s.y, 4 * (1 - u), GOLD, 0.9); } },
  "fx/fx_spore_contagion": { life: 0.35, ph: (ctx, s, u) => { ring(ctx, s.x, s.y, 20 * u, RAD, 2.5, 1 - u); disc(ctx, s.x, s.y, 8 * (1 - u), VIOLET, 0.6); } },
  "fx/fx_chain_gang_surge": { life: 0.25, ph: (ctx, s, u) => { ring(ctx, s.x, s.y, 22 * u, VIOLET, 2.5, 1 - u); } },
  "fx/fx_hydro_cavitation": { life: 0.22, ph: (ctx, s, u) => { ring(ctx, s.x, s.y, 16 * u, MINT, 1.5, 1 - u); } },
  "fx/fx_shield_pop": { life: 0.25, ph: (ctx, s, u) => { ring(ctx, s.x, s.y, 20 * u, MINT, 2.5, 1 - u); } },
  "fx/fx_desperado_surge": { life: 0.33, ph: (ctx, s, u) => { ring(ctx, s.x, s.y, 20 * u, RED, 2, 1 - u); } },
  "fx/fx_barnacle_orbit": { life: 0.40, ph: (ctx, s, u) => { disc(ctx, s.x, s.y, 6, "#61799E", 0.9); } },
  "fx/fx_slip_wake": { life: 0.33, ph: (ctx, s, u) => { ring(ctx, s.x, s.y, 16 * u, MINT, 2, 1 - u); } },
  "fx/fx_scald_aura": { life: 0.50, ph: (ctx, s, u) => { ring(ctx, s.x, s.y, 40 * u, "#FF8A1A", 3, 1 - u); } },
  "fx/fx_popped_rivets": { life: 0.28, ph: (ctx, s, u) => { disc(ctx, s.x, s.y, 4 * (1 - u), "#9A96BE", 0.9); } },
  "fx/fx_deadeye_reticle": { life: 0.40, ph: (ctx, s, u) => { ring(ctx, s.x, s.y, 12, MINT, 2, 1 - u); } },
  "fx/fx_fizzy_burst": { life: 0.33, ph: (ctx, s, u) => { disc(ctx, s.x, s.y, 10 * u, CRYO, 0.8 * (1 - u)); } },
  "fx/fx_barnacle_scrape": { life: 0.26, ph: (ctx, s, u) => { disc(ctx, s.x, s.y, 14 * (1 - u), "#61799E", 0.8); ring(ctx, s.x, s.y, 20 * u, RED, 2.5, 1 - u); } },
  "fx/fx_toxic_drool": { life: 0.60, ph: (ctx, s, u) => { disc(ctx, s.x, s.y, 16 * (1 - u * 0.4), RAD, 0.7 * (1 - u)); ring(ctx, s.x, s.y, 20 * u, ACID, 2, 1 - u); } },
  "fx/fx_plague_burst": { life: 0.50, ph: (ctx, s, u) => { disc(ctx, s.x, s.y, 24 * (1 - u), RAD, 0.8 * (1 - u)); ring(ctx, s.x, s.y, 28 * u, VIOLET, 2.5, 1 - u); } },
  "fx/fx_hook_impact": { life: 0.22, ph: (ctx, s, u) => { ring(ctx, s.x, s.y, 14 * u, RED, 3, 1 - u); disc(ctx, s.x, s.y, 6 * (1 - u), RUPTURE, 0.9); } },
  "fx/fx_spit_impact": { life: 0.22, ph: (ctx, s, u) => { ring(ctx, s.x, s.y, 16 * u, FIRE, 3, 1 - u); disc(ctx, s.x, s.y, 8 * (1 - u), PLASMA, 0.9); } },
  "fx/fx_frost_impact": { life: 0.22, ph: (ctx, s, u) => { ring(ctx, s.x, s.y, 16 * u, CRYO, 2.5, 1 - u); disc(ctx, s.x, s.y, 6 * (1 - u), "#FFFFFF", 0.9); } },
};

// The life of a shot: the sheet's own length once it exists (frames / fps), else the placeholder's.
export function shotLife(sheet) {
  const sh = getSheet(sheet);
  return sh && sh.fps ? sh.frames / sh.fps : SHOTS[sheet]?.life ?? 0.3;
}

// One shot at its age: the sheet's frames once (held on the last), turned by angle; else the placeholder.
// Light-blue plasma in the game's pixel style: flat bands (soft blue edge, blue body, pale inner, white core) that step in at both ends, with
// a few square sparks coming off the tip. Drawn as wide as its hit line. It holds full strength, then narrows out. Drawing only.
const LASER_LAYERS = [["#2F7DFF", 0.35, 1.45], ["#3FB4FF", 0.95, 1], ["#9BE9FF", 1, 0.55], ["#FFFFFF", 1, 0.2]];
const LASER_STEPS = [0.4, 0.7]; // the band's width on each step in from an end
function plasmaLaser(ctx, s, u) {
  const r = Math.max(12, s.r ?? 160), age = s.age ?? 0, hold = u < 0.6 ? 1 : (1 - u) / 0.4;
  const w = Math.max(2, s.w ?? 6) * (0.5 + 0.5 * hold), step = Math.max(2, Math.round(w * 0.6));
  ctx.translate(s.x, s.y); ctx.rotate(s.angle ?? 0);
  for (const [colour, alpha, scale] of LASER_LAYERS) {
    const h = w * scale;
    ctx.globalAlpha = alpha * hold; ctx.fillStyle = colour;
    ctx.fillRect(step * 2, -h / 2, r - step * 4, h);
    LASER_STEPS.forEach((f, i) => { ctx.fillRect(step * i, -h * f / 2, step, h * f); ctx.fillRect(r - step * (i + 1), -h * f / 2, step, h * f); });
  }
  ctx.fillStyle = "#9BE9FF";
  for (let i = 0; i < 3; i++) { // sparks leaving the tip
    const d = (age * 70 + i * 4) % 12, size = Math.max(1.5, w * 0.22);
    ctx.globalAlpha = hold * (1 - d / 12);
    ctx.fillRect(r + d, (i - 1) * w * (0.35 + d / 24) - size / 2, size, size);
  }
}

export function drawShot(ctx, s) {
  const def = SHOTS[s.sheet], sh = getSheet(s.sheet), u = Math.min(1, s.age / s.life);
  ctx.save();
  if (sh) {
    const f = Math.min(sh.frames - 1, Math.floor(s.age * (sh.fps || 12)));
    ctx.translate(s.x, s.y); if (s.angle) ctx.rotate(s.angle);
    drawSprite(ctx, s.sheet, f, 0, 0, { scale: def?.x2 ? 2 : 1 });
  } else def?.ph(ctx, s, u);
  ctx.restore();
}

// A looping hook: draws the sheet's frame at time t (or the given frame) and returns true; false when there is no sprite yet,
// so the caller draws its placeholder.
export function drawLoop(ctx, sheet, x, y, t, { scale = 1, angle = 0, frame = null, alpha = 1 } = {}) {
  const sh = getSheet(sheet);
  if (!sh) return false;
  ctx.save(); ctx.translate(x, y); if (angle) ctx.rotate(angle);
  drawSprite(ctx, sheet, frame ?? frameAt(sh, t), 0, 0, { scale, alpha });
  ctx.restore();
  return true;
}

// Black Hole Burps' stage sheets: each drawn for one radius (brief §3.1), picked by the live radius and never scaled.
export const VORTEX_STAGES = [{ sheet: "fx/gut_vortex_s", upTo: 60 }, { sheet: "fx/gut_vortex_m", upTo: 90 }, { sheet: "fx/gut_vortex_l", upTo: Infinity }];
export const vortexStage = (r) => VORTEX_STAGES.find((s) => r <= s.upTo).sheet;
// The vortex at the hole's real radius (it was a fixed scale 2, up to 37% past it), see-through so the foes it holds stay readable
// (playtest 2026-11-10: "too big, it blocks too much of the screen"). The code-drawn core ring stays opaque: it marks the real hold.
// -> { sheet, scale, alpha }, or null when the stage's sheet isn't loaded. getSheet(name) -> { frameW } | null.
export const HOLE_ALPHA = 0.55;
export function vortexLook(r, sheetOf = getSheet) {
  const sheet = vortexStage(r), sh = sheetOf(sheet);
  return sh ? { sheet, scale: (2 * r) / (sh.frameW * SPRITE_K), alpha: HOLE_ALPHA } : null;
}
