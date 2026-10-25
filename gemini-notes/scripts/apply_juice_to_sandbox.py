import os

sandbox_file = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/deep-end-sandbox.html"
artifact_file = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/deep-end-sandbox.html"

with open(sandbox_file, 'r', encoding='utf-8') as f:
    code = f.read()

# 1. Add Juice Global State variables right before reset()
juice_globals = """
// ---------- Dynamic 2D Juice & Sinking Lab Systems ----------
let ripples = [];
function addRipple(x, y, maxR = 24, lw = 1.5) {
  ripples.push({ x, y, r: 2, maxR, alpha: 0.8, lw });
}

let debris = [];
const DEBRIS_TYPES = [
  { type: 'vial', w: 6, h: 14, color: '#ff4d6d' },
  { type: 'barrel', w: 12, h: 12, color: '#ffcf5a' },
  { type: 'clipboard', w: 10, h: 14, color: '#e6ece9' },
  { type: 'glass', w: 7, h: 7, color: '#3dd4b5' }
];

function initDebris() {
  debris = [];
  for (let i = 0; i < 20; i++) {
    const t = DEBRIS_TYPES[Math.floor(Math.random() * DEBRIS_TYPES.length)];
    debris.push({
      x: 30 + Math.random() * (W - 60),
      y: 30 + Math.random() * (H - 60),
      vx: (Math.random() - 0.5) * 5,
      vy: (Math.random() - 0.5) * 5,
      rot: Math.random() * 6.28,
      vrot: (Math.random() - 0.5) * 1.5,
      type: t.type, w: t.w, h: t.h, color: t.color
    });
  }
}

let wireSparks = [], nextSparkTime = 0;
let hitstopFrames = 0;
let alarmAngle = 0;
let stepRippleTimer = 0;
"""

code = code.replace("function reset(){", juice_globals + "\nfunction reset(){\n  initDebris(); ripples = []; wireSparks = []; hitstopFrames = 0;")

# 2. Add Hitstop & Alarm & Water Updates at start of update(dt)
update_hook = """
function update(dt){
  // 1. Hitstop: micro-freeze on impactful kills
  if(hitstopFrames > 0) {
    hitstopFrames--;
    return;
  }
  alarmAngle += dt * 1.5;
"""
code = code.replace("function update(dt){", update_hook)

# 3. Add footstep ripples and squint decay to update(dt)
player_walk_hook = """
  if(mm>.05){
    P.dx=mx;P.dy=my;P.anim+=dt;
    stepRippleTimer += dt;
    if(stepRippleTimer >= 0.22) {
      stepRippleTimer = 0;
      addRipple(P.x, P.y + 4, 16, 1.2);
    }
  }
"""
code = code.replace("  if(mm>.05){P.dx=mx;P.dy=my;P.anim+=dt}", player_walk_hook)

# 4. Add dash water wake to tryDash
dash_hook = """
  P.dash=S.dashCd;P.dashT=S.dashLen;P.inv=S.dashLen+.06;
  addRipple(P.x, P.y, 42, 2.5);
  dDisc(P.x, P.y, 14, 'rgba(255,122,69,0.18)');
"""
code = code.replace("  P.dash=S.dashCd;P.dashT=S.dashLen;P.inv=S.dashLen+.06;", dash_hook)

# 5. Add Hitstop & Death Ripples to kill(e)
kill_hook = """
function kill(e){
  hitstopFrames = (e.t == 'elite' ? 5 : 3);
  shake = Math.max(shake, 3.5);
  addRipple(e.x, e.y, 36, 2.5);
"""
code = code.replace("function kill(e){", kill_hook)

# 6. Add Hit Ripple to hurt(e, amt)
hurt_hook = """
function hurt(e,amt){
  if(e.dead||e.spawnT>0)return;
  addRipple(e.x, e.y, 18, 1.5);
"""
code = code.replace("function hurt(e,amt){if(e.dead||e.spawnT>0)return;", hurt_hook)

# 7. Add Water Ripples, Floating Debris, and Rotating Alarm Beam to draw()
draw_juice_hook = """
  drawFloor();
  ctx.drawImage(DEC,0,0);

  // --- Dynamic 2D Sinking Lab Juice Layers ---
  // A. Water Ripples
  for(let i = ripples.length - 1; i >= 0; i--) {
    const r = ripples[i];
    ctx.strokeStyle = `rgba(61, 212, 181, ${r.alpha * 0.45})`;
    ctx.lineWidth = r.lw;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.r, 0, 6.283);
    ctx.stroke();
    r.r += 45 / 60;
    r.alpha = Math.max(0, 1 - r.r / r.maxR);
    if(r.r >= r.maxR) ripples.splice(i, 1);
  }

  // B. Floating Lab Debris (Bobs & pushes away from player)
  for(const d of debris) {
    d.x += d.vx * (1/60); d.y += d.vy * (1/60);
    d.rot += d.vrot * (1/60);
    d.vx *= 0.96; d.vy *= 0.96;
    const pdx = d.x - P.x, pdy = d.y - P.y, pDist = Math.hypot(pdx, pdy);
    if(pDist < 26) {
      d.vx += (pdx / pDist) * 120;
      d.vy += (pdy / pDist) * 120;
      addRipple(d.x, d.y, 10, 1);
    }
    if(d.x < 15 || d.x > W - 15) d.vx *= -1;
    if(d.y < 15 || d.y > H - 15) d.vy *= -1;

    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.rotate(d.rot);
    ctx.fillStyle = d.color;
    if(d.type === 'vial') {
      ctx.fillRect(-2, -5, 4, 10);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(-1.5, -6, 3, 2);
    } else if(d.type === 'barrel') {
      ctx.beginPath(); ctx.arc(0, 0, 5, 0, 6.283); ctx.fill();
      ctx.strokeStyle = '#22323a'; ctx.lineWidth = 1.5; ctx.stroke();
    } else {
      ctx.fillRect(-d.w/2, -d.h/2, d.w, d.h);
    }
    ctx.restore();
  }

  // C. Emergency Rotating Alarm Klaxon Light Beam
  ctx.save();
  ctx.translate(W/2, H/2);
  ctx.rotate(alarmAngle);
  const grad = ctx.createRadialGradient(0, 0, 10, 0, 0, 320);
  grad.addColorStop(0, 'rgba(255, 60, 40, 0.16)');
  grad.addColorStop(0.5, 'rgba(255, 60, 40, 0.05)');
  grad.addColorStop(1, 'rgba(255, 60, 40, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, 320, -0.4, 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
"""

code = code.replace("  drawFloor();ctx.drawImage(DEC,0,0);", draw_juice_hook)

# 8. Enhance drawEnemy with Spring Telegraph for runners and Hit Flash
draw_enemy_enhancement = """
function drawEnemy(e){
  // White Hit Flash on hit
  if(e.flash > 0) {
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.r * 1.25, 0, 6.283);
    ctx.fill();
    ctx.restore();
  }
"""
code = code.replace("function drawEnemy(e){", draw_enemy_enhancement)

with open(sandbox_file, 'w', encoding='utf-8') as f:
    f.write(code)

with open(artifact_file, 'w', encoding='utf-8') as f:
    f.write(code)

print("SUCCESS: 2D Juice and Sinking Lab Systems successfully injected into deep-end-sandbox.html!")
