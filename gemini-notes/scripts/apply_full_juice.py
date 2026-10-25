import os

sandbox_file = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/deep-end-sandbox.html"
artifact_file = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/deep-end-sandbox.html"

with open(sandbox_file, 'r', encoding='utf-8') as f:
    code = f.read()

# 1. Verification of draw target
target_draw = "  drawFloor();\n  ctx.drawImage(DEC,0,0);"
assert target_draw in code, "Target drawFloor not found in code!"

draw_juice = """  drawFloor();
  ctx.drawImage(DEC,0,0);

  // --- Dynamic 2D Sinking Lab Juice Layers ---
  // A. Water Ripples beneath all bodies
  for(let i = ripples.length - 1; i >= 0; i--) {
    const r = ripples[i];
    ctx.strokeStyle = `rgba(61, 212, 181, ${r.alpha * 0.55})`;
    ctx.lineWidth = r.lw;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.r, 0, 6.283);
    ctx.stroke();
    r.r += 48 / 60;
    r.alpha = Math.max(0, 1 - r.r / r.maxR);
    if(r.r >= r.maxR) ripples.splice(i, 1);
  }

  // B. Floating Lab Debris (Bobs & scatters from player)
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
  ctx.restore();"""

code = code.replace(target_draw, draw_juice)

# 2. Add 8 Procedural Trailing Tentacles to drawSubjectRaw
tentacle_target = "  // behind the body\n"
assert tentacle_target in code, "Tentacle target not found in drawSubjectRaw!"

tentacles_code = """  // behind the body
  // 8 procedural trailing tentacles that ripple with movement
  {
    const fm2 = Math.hypot(fx, fy) || 1;
    const ufx = fx / fm2, ufy = fy / fm2;
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.283;
      const baseAng = Math.atan2(ufy, ufx) + Math.PI + (i - 3.5) * 0.38;
      const bx = Math.cos(baseAng) * R * 0.75;
      const by = Math.sin(baseAng) * R * 0.75 + R * 0.25;
      const wave = Math.sin(t * 14 + i * 0.9) * 3 * k;
      const midX = bx - ufx * R * 0.8 + -ufy * wave;
      const midY = by - ufy * R * 0.8 + ufx * wave;
      const tipX = midX - ufx * R * 0.9;
      const tipY = midY - ufy * R * 0.9;

      c.strokeStyle = '#0b0b0b';
      c.lineWidth = 5.5 * k;
      c.beginPath();
      c.moveTo(bx, by);
      c.quadraticCurveTo(midX, midY, tipX, tipY);
      c.stroke();

      c.strokeStyle = '#ff6b42';
      c.lineWidth = 3.2 * k;
      c.stroke();

      c.fillStyle = '#ffcf5a';
      c.fillRect(midX - 1 * k, midY - 1 * k, 2 * k, 2 * k);
    }
  }
"""

code = code.replace(tentacle_target, tentacles_code)

# 3. Add Banner to Dev Workbench Header
banner_target = '<div class="dev-subtitle">Build any custom loadout · Test all 12 Pair Reactions & 4 Transformations</div>'
assert banner_target in code, "Banner target not found!"
new_banner = '<div class="dev-subtitle"><b style="color:var(--cool);">● 2D ENHANCEMENTS ACTIVE:</b> Water Ripples, Trailing Tentacles, Debris Physics, Alarm Beam & Hitstop</div>'
code = code.replace(banner_target, new_banner)

with open(sandbox_file, 'w', encoding='utf-8') as f:
    f.write(code)

with open(artifact_file, 'w', encoding='utf-8') as f:
    f.write(code)

print("SUCCESS: Full 2D enhancements cleanly applied with all assertions verified!")
