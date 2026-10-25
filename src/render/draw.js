// Canvas drawing: shapes only. The 360x640 logical arena is scaled to fit the canvas (letterboxed).
// Player warm orange with each owned augment's icon orbiting it (bigger at higher level);
// enemies cool (colour from their type); shots warm yellow, enemy bullets cyan.
import { getAugment } from "../augments.js";
import { ARENA } from "../world.js";
import { ENEMY_TYPES, TIER_SECONDS, FINAL_TIER } from "../waves.js";
import { formatTime } from "../ui/lab.js";

// View for a canvas of cw x ch device pixels: uniform scale plus centring offset.
export function computeView(cw, ch) {
  const scale = Math.min(cw / ARENA.w, ch / ARENA.h);
  return { scale, ox: (cw - ARENA.w * scale) / 2, oy: (ch - ARENA.h * scale) / 2, cw, ch };
}

const circle = (ctx, x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); };

function drawEffects(ctx, world) {
  for (const fx of world.effects) {
    if (fx.kind === "clone") {
      ctx.globalAlpha = 0.45; ctx.fillStyle = "#ff8a3d"; circle(ctx, fx.x, fx.y, 10); ctx.fill();
    } else {
      const r = fx.radius || 40;
      ctx.globalAlpha = 0.22; ctx.fillStyle = fx.colour || "#ff9a3c"; circle(ctx, fx.x, fx.y, r); ctx.fill();
      ctx.globalAlpha = 0.6; ctx.strokeStyle = fx.kind === "blackHole" ? "#f3ebdd" : fx.colour || "#ff9a3c";
      ctx.lineWidth = 1.5; ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

function drawPlayer(ctx, world) {
  const p = world.player;
  if (world.iframes > 0) ctx.globalAlpha = 0.55;
  ctx.fillStyle = "#ff8a3d"; circle(ctx, p.x, p.y, 10); ctx.fill();
  ctx.strokeStyle = "#ffe2b8"; ctx.lineWidth = 2; ctx.stroke();
  ctx.globalAlpha = 1;
  const ids = [...world.owned.keys()];
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ids.forEach((id, i) => {
    const a = getAugment(id);
    if (!a) return;
    const lvl = world.owned.get(id);
    const ang = world.t * 1.6 + (i / ids.length) * Math.PI * 2;
    ctx.font = `${9 + lvl * 3}px system-ui, sans-serif`;
    ctx.fillText(a.icon, p.x + Math.cos(ang) * (20 + lvl * 2), p.y + Math.sin(ang) * (20 + lvl * 2));
  });
}

function drawHud(ctx, world) {
  const p = world.player;
  ctx.textBaseline = "top"; ctx.fillStyle = "#f3ebdd"; ctx.font = "700 12px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(world.endless ? `ENDLESS · Tier ${world.tier}` : `Tier ${world.tier}/${FINAL_TIER}`, 8, 8);
  ctx.textAlign = "center";
  const left = world.endless ? world.endlessT : TIER_SECONDS - world.tierT;
  ctx.fillText(formatTime(world.endless ? Math.floor(left) : Math.ceil(Math.max(0, left))), ARENA.w / 2, 8);
  ctx.textAlign = "right"; ctx.fillStyle = "#ffcf5a";
  ctx.fillText(`${world.wallet.coins.toLocaleString("en-US")} coins`, ARENA.w - 8, 8);
  ctx.fillStyle = "#3a2218"; ctx.fillRect(8, 26, 110, 7);
  ctx.fillStyle = "#ff5a3c"; ctx.fillRect(8, 26, 110 * Math.max(0, p.hp / p.maxHp), 7);
  ctx.textAlign = "left"; ctx.fillStyle = "#f3ebdd"; ctx.fillText(`Lv ${p.level}`, 124, 23);
  const boss = world.enemies.find((e) => e.type === "boss");
  if (boss) {
    ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(40, 42, ARENA.w - 80, 8);
    ctx.fillStyle = "#18a8a0"; ctx.fillRect(40, 42, (ARENA.w - 80) * Math.max(0, boss.hp / boss.maxHp), 8);
  }
}

// Draws one frame. `pool` (optional NumberPool) is drawn in arena coordinates.
export function draw(ctx, world, view, pool) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#0b0d10"; ctx.fillRect(0, 0, view.cw, view.ch);
  ctx.setTransform(view.scale, 0, 0, view.scale, view.ox, view.oy);
  ctx.fillStyle = "#12181d"; ctx.fillRect(0, 0, ARENA.w, ARENA.h);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, ARENA.w, ARENA.h); ctx.clip();
  drawEffects(ctx, world);
  for (const e of world.enemies) { ctx.fillStyle = ENEMY_TYPES[e.type].colour; circle(ctx, e.x, e.y, e.radius); ctx.fill(); }
  ctx.fillStyle = "#ffd84a";
  for (const s of world.shots) { circle(ctx, s.x, s.y, 3); ctx.fill(); }
  ctx.fillStyle = "#4fe3ff";
  for (const s of world.enemyShots) { circle(ctx, s.x, s.y, 3.5); ctx.fill(); }
  ctx.fillStyle = "#f3ebdd";
  for (const h of world.helpers) { circle(ctx, h.x, h.y, 4); ctx.fill(); }
  drawPlayer(ctx, world);
  if (pool) pool.draw(ctx);
  drawHud(ctx, world);
  ctx.restore();
}

// Floating thumbstick, drawn in client-pixel space (dpr = canvas pixels per client pixel).
export function drawStick(ctx, stick, radius, dpr) {
  if (!stick) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.globalAlpha = 0.35; ctx.strokeStyle = "#f3ebdd"; ctx.fillStyle = "#f3ebdd"; ctx.lineWidth = 2;
  circle(ctx, stick.x0, stick.y0, radius); ctx.stroke();
  const d = Math.hypot(stick.x - stick.x0, stick.y - stick.y0) || 1, k = Math.min(1, radius / d);
  circle(ctx, stick.x0 + (stick.x - stick.x0) * k, stick.y0 + (stick.y - stick.y0) * k, 18); ctx.fill();
  ctx.globalAlpha = 1;
}
