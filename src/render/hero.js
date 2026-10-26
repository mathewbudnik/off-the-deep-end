// The mutating hero (art-spec section 4): base suit + stage damage layers + up to 2 augment pieces per body slot, drawn as a paper doll.
// heroLayers is pure (no asset lookups); drawHero skips any sheet that isn't loaded and falls back to the mint circle plus a dot per occupied slot.
import { getAugment } from "../augments.js";
import { PALETTE } from "./palette.js";
import { getSheet, drawSprite } from "./assets.js";
import { frameAt, heroAnim } from "./anim.js";

export const SLOT_ORDER = ["back", "base", "legs", "armL", "aura", "armR", "helmet"];
const SLOTS = SLOT_ORDER.filter((s) => s !== "base");
const RARITY = { common: 0, rare: 1, prismatic: 2, mythic: 3 };
const LEVEL_SCALE = [1, 1, 1.15, 1.3];
const LEVEL_GLOW = [0, 0, 0.18, 0.32];
const FEET = 14; // hero sprite anchor is at the feet; the hit circle is centred on the player
const SECOND_OFFSET = [3, 2]; // world units, so a slot's second piece doesn't cover the first
const DOT_AT = { back: [-9, -2], legs: [0, 10], armL: [-11, 2], aura: [0, 3], armR: [11, 2], helmet: [0, -11] };
const DOT_COLOUR = { back: PALETTE.hero.tank, legs: PALETTE.hero.shade, armL: PALETTE.hero.tankShade, aura: PALETTE.hero.glint, armR: PALETTE.hero.hi, helmet: PALETTE.hero.visor };

// Art-spec 4.3 slot per augment.
export const AUGMENT_SLOTS = {
  "rage-juice": "back",
  "twitch-finger": "armR",
  "eagle-eyeballs": "helmet",
  "fang-multiplier": "armR",
  "beefcake-gland": "back",
  "jet-heels": "legs",
  "fizzy-legs": "legs",
  "spare-guts": "aura",
  "daisy-zapper": "armR",
  "needle-nose": "helmet",
  "boing-bullets": "armR",
  "smoldering-spit": "helmet",
  "pocket-boom": "back",
  "loot-goblin": "back",
  "gut-snack": "aura",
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
  "ironclad-liver": "aura",
  "revenge-pinata": "back",
  "fountain-fangs": "helmet",
  "mini-me-maker": "back",
  "quake-boots": "legs",
  "mirage-mojo": "aura",
  "hoarders-hunger": "back",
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
    (bySlot[slot] ||= []).push({ id, level, rarity: RARITY[a.rarity] ?? 0, order: order++ });
  }
  for (const slot of SLOTS) {
    (bySlot[slot] || []).sort((a, b) => b.rarity - a.rarity || b.level - a.level || b.order - a.order).slice(0, 2)
      .forEach((p) => layers.push({ kind: "piece", name: `hero/piece_${p.id}`, slot, level: p.level }));
  }
  return layers.sort((a, b) => SLOT_ORDER.indexOf(a.slot) - SLOT_ORDER.indexOf(b.slot)); // stable: stage layers stay before pieces
}

// Sheet to draw for an animation: "hit" may be named flinch; anything missing falls back to idle.
function baseSheet(anim) {
  const names = anim === "hit" ? ["hero/hero_s0_hit", "hero/hero_s0_flinch"] : [`hero/hero_s0_${anim}`];
  for (const n of [...names, "hero/hero_s0_idle"]) if (getSheet(n)) return n;
  return null;
}

function fallback(ctx, p, layers) {
  ctx.fillStyle = PALETTE.hero.main;
  ctx.beginPath(); ctx.arc(p.x, p.y, 10, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.hero.hi; ctx.lineWidth = 2; ctx.stroke();
  for (const slot of new Set(layers.filter((l) => l.kind === "piece").map((l) => l.slot))) {
    ctx.fillStyle = DOT_COLOUR[slot];
    ctx.beginPath(); ctx.arc(p.x + DOT_AT[slot][0], p.y + DOT_AT[slot][1], 2.5, 0, Math.PI * 2); ctx.fill();
  }
}

const DEFAULT_AT = { helmet: [0.5, 0.12], armL: [0.25, 0.5], armR: [0.75, 0.5], back: [0.5, 0.45], legs: [0.5, 0.85], aura: [0.5, 0.5] }; // fractions of the frame

// World-unit offset of a slot from the hero's feet: the manifest slot for this frame, else a proportional default. Mirrored when flipped.
export function pieceAnchor(base, frame, slot, flip = false) {
  const at = base.slots?.[frame % base.frames]?.[slot] ?? [DEFAULT_AT[slot][0] * base.frameW, DEFAULT_AT[slot][1] * base.frameH];
  const dx = (at[0] - base.anchor[0]) * 0.5;
  return [flip ? -dx : dx, (at[1] - base.anchor[1]) * 0.5];
}

export function drawHero(ctx, world) {
  const p = world.player, anim = heroAnim(world);
  const layers = heroLayers(world.owned, anim.name);
  if (world.iframes > 0) ctx.globalAlpha = 0.55;
  const baseName = baseSheet(anim.name), base = baseName && getSheet(baseName);
  if (!base) fallback(ctx, p, layers);
  else {
    const flip = world.facing[0] < 0, fx = p.x, fy = p.y + FEET;
    const frame = frameAt(base, anim.t);
    const seen = {};
    for (const l of layers) {
      if (l.kind === "base") { drawSprite(ctx, baseName, frame, fx, fy, { flip }); continue; }
      const sheet = getSheet(l.name);
      if (!sheet && l.kind === "stage") continue;
      const k = l.kind === "piece" ? seen[l.slot] = (seen[l.slot] || 0) + 1 : 1;
      const at = pieceAnchor(base, frame, l.slot, flip), off = k > 1 ? SECOND_OFFSET : [0, 0];
      const x = fx + at[0] + off[0] * (flip ? -1 : 1), y = fy + at[1] + off[1];
      if (!sheet) {
        ctx.fillStyle = DOT_COLOUR[l.slot];
        ctx.beginPath(); ctx.arc(x, y, 2.5, 0, Math.PI * 2); ctx.fill();
        continue;
      }
      const f = frameAt(sheet, anim.t), scale = LEVEL_SCALE[l.level] ?? 1.3;
      drawSprite(ctx, l.name, f, x, y, { flip, scale });
      if (l.level >= 2) {
        ctx.save(); ctx.globalCompositeOperation = "lighter";
        drawSprite(ctx, l.name, f, x, y, { flip, scale, alpha: LEVEL_GLOW[Math.min(3, l.level)] });
        ctx.restore();
      }
    }
  }
  ctx.globalAlpha = 1;
}
