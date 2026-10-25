import os

dst_workspace = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/deep-end-juiced-2d.html"
dst_artifact = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/deep-end-juiced-2d.html"

html_content = """<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=no, viewport-fit=cover">
  <title>Off the Deep End — Juiced 2D Prototype</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600;800&family=Silkscreen:wght@700&display=swap">
  <style>
    :root {
      --bg: #090e12;
      --panel: #141c22;
      --border: #233440;
      --line: #1c2a33;
      --warm: #ff7a45;
      --warm-glow: rgba(255, 122, 69, 0.35);
      --cool: #3dd4b5;
      --cool-glow: rgba(61, 212, 181, 0.35);
      --gold: #ffcf5a;
      --fg: #e6ece9;
      --muted: #8499a6;
      --font-display: "Silkscreen", monospace;
      --font-body: "JetBrains Mono", monospace;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; user-select: none; }
    body, html { width: 100%; height: 100%; overflow: hidden; background: var(--bg); font-family: var(--font-body); color: var(--fg); display: flex; align-items: center; justify-content: center; }

    /* Layout Wrapper */
    .app-layout { display: flex; flex-direction: column; gap: 14px; align-items: center; max-width: 100%; padding: 12px; }
    @media (min-width: 900px) {
      .app-layout { flex-direction: row; gap: 24px; align-items: flex-start; justify-content: center; }
    }

    /* Game Screen Frame */
    .game-screen {
      position: relative;
      width: min(92vw, 400px);
      aspect-ratio: 2 / 3;
      background: #0f171d;
      border: 3px solid var(--border);
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 16px 48px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.05);
    }
    #game-canvas { display: block; width: 100%; height: 100%; image-rendering: pixelated; }

    /* In-Game HUD Elements */
    .game-hud { position: absolute; inset: 0; pointer-events: none; padding: 12px; display: flex; flex-direction: column; justify-content: space-between; }
    .hud-header { display: flex; justify-content: space-between; align-items: center; }
    .title-tag { font-family: var(--font-display); font-size: 13px; color: var(--warm); text-shadow: 0 0 8px var(--warm-glow); }
    .floor-pill { font-family: var(--font-display); font-size: 10px; background: rgba(30, 44, 54, 0.8); border: 1px solid var(--border); padding: 3px 8px; border-radius: 4px; color: var(--cool); }

    .hud-bottom-bar { display: flex; justify-content: space-between; align-items: flex-end; }
    .dash-meter-box { width: 130px; background: rgba(15, 23, 29, 0.85); border: 1px solid var(--border); border-radius: 6px; padding: 6px; backdrop-filter: blur(6px); }
    .meter-label { font-size: 9px; text-transform: uppercase; color: var(--muted); letter-spacing: 1px; display: flex; justify-content: space-between; margin-bottom: 3px; }
    .meter-track { height: 6px; background: #18232b; border-radius: 3px; overflow: hidden; border: 1px solid #233440; }
    .meter-fill { height: 100%; width: 100%; background: var(--warm); transition: width 0.05s linear; }

    .kill-counter { font-family: var(--font-display); font-size: 12px; color: var(--gold); background: rgba(15, 23, 29, 0.85); border: 1px solid var(--border); padding: 5px 10px; border-radius: 6px; }

    /* Sidebar Juice Workbench */
    .workbench {
      width: min(92vw, 380px);
      background: var(--panel);
      border: 2px solid var(--border);
      border-radius: 12px;
      padding: 18px;
      display: flex;
      flex-direction: column;
      gap: 14px;
      font-size: 12px;
      box-shadow: 0 12px 32px rgba(0,0,0,0.4);
    }
    .wb-title { font-family: var(--font-display); font-size: 13px; color: var(--cool); border-bottom: 1px solid var(--border); padding-bottom: 8px; display: flex; justify-content: space-between; align-items: center; }
    .wb-section-title { font-family: var(--font-display); font-size: 10px; color: var(--muted); text-transform: uppercase; letter-spacing: 1px; margin-top: 2px; }

    .juice-toggles { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .toggle-label { display: flex; align-items: center; gap: 6px; font-size: 11px; cursor: pointer; color: #cfdce3; user-select: none; }
    .toggle-label input { cursor: pointer; accent-color: var(--cool); }

    .wb-actions { display: flex; flex-wrap: wrap; gap: 6px; }
    .wb-btn { background: #1c272f; border: 1px solid var(--border); color: #fff; border-radius: 6px; padding: 8px 12px; font-family: var(--font-display); font-size: 10px; cursor: pointer; transition: all 0.15s; }
    .wb-btn:hover { background: #263642; border-color: var(--warm); }
    .wb-btn.primary { background: var(--warm); color: #10161a; border-color: var(--warm); font-weight: bold; }
    .wb-btn.primary:hover { opacity: 0.9; }

    .hint-box { font-size: 11px; color: var(--muted); line-height: 1.5; background: #0c1216; border: 1px solid var(--border); border-radius: 8px; padding: 10px 12px; }
    .hint-box b { color: var(--warm); }
  </style>
</head>
<body>

  <div class="app-layout">
    <!-- Game Screen -->
    <div class="game-screen" id="screen">
      <canvas id="game-canvas"></canvas>

      <div class="game-hud">
        <div class="hud-header">
          <span class="title-tag">OFF THE DEEP END</span>
          <span class="floor-pill" id="hud-floor">FLOOR 1 · SINKING</span>
        </div>
        <div class="hud-bottom-bar">
          <div class="dash-meter-box">
            <div class="meter-label">
              <span>Dash (SPACE)</span>
              <span id="dash-txt">READY</span>
            </div>
            <div class="meter-track">
              <div class="meter-fill" id="dash-fill"></div>
            </div>
          </div>
          <div class="kill-counter" id="kill-txt">0 KILLS</div>
        </div>
      </div>
    </div>

    <!-- Side Workbench & Toggles -->
    <div class="workbench">
      <div class="wb-title">
        <span>2D JUICE & POLISH LAB</span>
        <button class="wb-btn" id="sfx-toggle">AUDIO ON</button>
      </div>

      <div class="wb-section-title">✨ Interactive 2D Juice Toggles</div>
      <div class="juice-toggles">
        <label class="toggle-label">
          <input type="checkbox" id="chk-ripples" checked>
          <span>Water Ripples</span>
        </label>
        <label class="toggle-label">
          <input type="checkbox" id="chk-alarm" checked>
          <span>Alarm Sweep</span>
        </label>
        <label class="toggle-label">
          <input type="checkbox" id="chk-debris" checked>
          <span>Floating Debris</span>
        </label>
        <label class="toggle-label">
          <input type="checkbox" id="chk-hitstop" checked>
          <span>Hitstop (Freeze)</span>
        </label>
        <label class="toggle-label">
          <input type="checkbox" id="chk-tentacles" checked>
          <span>Slither Tentacles</span>
        </label>
        <label class="toggle-label">
          <input type="checkbox" id="chk-decals" checked>
          <span>Ink & Blood Stains</span>
        </label>
        <label class="toggle-label">
          <input type="checkbox" id="chk-damage" checked>
          <span>Bouncy Dmg Popups</span>
        </label>
        <label class="toggle-label">
          <input type="checkbox" id="chk-sparks" checked>
          <span>Ceiling Wire Sparks</span>
        </label>
      </div>

      <div class="wb-section-title">🧪 Spawn Controls</div>
      <div class="wb-actions">
        <button class="wb-btn" id="btn-spawn-lunger">+ Telegraphed Lunger</button>
        <button class="wb-btn" id="btn-spawn-blob">+ Accordion Blob</button>
        <button class="wb-btn" id="btn-spawn-spitter">+ Throat-Swell Spitter</button>
        <button class="wb-btn primary" id="btn-surge">Trigger 10s Surge</button>
        <button class="wb-btn" id="btn-clean-decals">Mop Floor Stains</button>
      </div>

      <div class="hint-box">
        <b>Controls:</b> <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or Arrows to slither.<br>
        <kbd>SPACE</kbd> for <b>Squash & Smear Dash</b>.<br>
        Watch: <b>Eyes squint</b> when firing or near explosions; <b>Lunger coils like a spring</b> before piercing; <b>Water ripples</b> react dynamically to footsteps.
      </div>
    </div>
  </div>

  <script>
  (function() {
    // --- Canvas & Scaling Setup ---
    const cv = document.getElementById('game-canvas');
    const ctx = cv.getContext('2d');
    const W = 360, H = 540;

    function resize() {
      const rect = document.getElementById('screen').getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(rect.width * dpr);
      cv.height = Math.round(rect.height * dpr);
    }
    window.addEventListener('resize', resize);
    resize();

    // --- Juice Configuration Toggles ---
    const JUICE = {
      ripples: true,
      alarm: true,
      debris: true,
      hitstop: true,
      tentacles: true,
      decals: true,
      damageNumbers: true,
      sparks: true
    };

    ['ripples', 'alarm', 'debris', 'hitstop', 'tentacles', 'decals', 'damage', 'sparks'].forEach(key => {
      const chk = document.getElementById('chk-' + key);
      if (chk) {
        chk.onchange = () => {
          JUICE[key === 'damage' ? 'damageNumbers' : key] = chk.checked;
        };
      }
    });

    // --- WebAudio Synthesizer ---
    let AC = null, soundOn = true;
    function audio() {
      if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
      if (AC.state === 'suspended') AC.resume();
    }
    window.addEventListener('pointerdown', audio, { once: true });
    window.addEventListener('keydown', audio, { once: true });

    document.getElementById('sfx-toggle').onclick = (e) => {
      soundOn = !soundOn;
      e.target.textContent = soundOn ? 'AUDIO ON' : 'AUDIO MUTED';
      e.target.style.opacity = soundOn ? '1' : '0.6';
    };

    function playTone(freq, type, dur, gainVal, endFreq = null) {
      if (!soundOn || !AC) return;
      try {
        const osc = AC.createOscillator();
        const g = AC.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, AC.currentTime);
        if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, AC.currentTime + dur);
        g.gain.setValueAtTime(gainVal, AC.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + dur);
        osc.connect(g);
        g.connect(AC.destination);
        osc.start();
        osc.stop(AC.currentTime + dur);
      } catch(e) {}
    }

    const SFX = {
      slither: () => playTone(120 + Math.random() * 50, 'sine', 0.08, 0.04, 70),
      dash: () => playTone(360, 'triangle', 0.2, 0.22, 100),
      pew: () => playTone(720 + Math.random() * 80, 'triangle', 0.08, 0.1, 260),
      hit: () => playTone(95, 'square', 0.12, 0.2, 45),
      kill: () => playTone(280, 'square', 0.22, 0.25, 60),
      telegraph: () => playTone(240, 'sawtooth', 0.35, 0.14, 520),
      alarmHum: () => playTone(80, 'sine', 0.4, 0.03)
    };

    // --- Offscreen Floor Decal Canvas (Ink, Acid, Scorch Stains) ---
    const decalCanvas = document.createElement('canvas');
    decalCanvas.width = W; decalCanvas.height = H;
    const decalCtx = decalCanvas.getContext('2d');

    function addDecal(x, y, color, radius = 12) {
      if (!JUICE.decals) return;
      decalCtx.save();
      decalCtx.fillStyle = color;
      decalCtx.beginPath();
      decalCtx.arc(x, y, radius, 0, Math.PI * 2);
      decalCtx.fill();
      // Splatter droplets around stain
      for (let i = 0; i < 4; i++) {
        const a = Math.random() * Math.PI * 2;
        const d = radius + Math.random() * 8;
        decalCtx.beginPath();
        decalCtx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, 1.5 + Math.random() * 2, 0, Math.PI * 2);
        decalCtx.fill();
      }
      decalCtx.restore();
    }

    document.getElementById('btn-clean-decals').onclick = () => {
      decalCtx.clearRect(0, 0, W, H);
    };

    // --- Water Ripples System ---
    const ripples = [];
    function addRipple(x, y, maxR = 24, lw = 1.5) {
      if (!JUICE.ripples) return;
      ripples.push({ x, y, r: 2, maxR, alpha: 0.8, lw });
    }

    // --- Floating Lab Debris System ---
    const debris = [];
    const DEBRIS_TYPES = [
      { type: 'vial', w: 6, h: 14, color: '#ff4d6d' },
      { type: 'barrel', w: 12, h: 12, color: '#ffcf5a' },
      { type: 'clipboard', w: 10, h: 14, color: '#e6ece9' },
      { type: 'glass', w: 7, h: 7, color: '#3dd4b5' }
    ];
    for (let i = 0; i < 18; i++) {
      const t = DEBRIS_TYPES[Math.floor(Math.random() * DEBRIS_TYPES.length)];
      debris.push({
        x: 30 + Math.random() * (W - 60),
        y: 30 + Math.random() * (H - 60),
        vx: (Math.random() - 0.5) * 5,
        vy: (Math.random() - 0.5) * 5,
        rot: Math.random() * 6.28,
        vrot: (Math.random() - 0.5) * 1.5,
        type: t.type,
        w: t.w,
        h: t.h,
        color: t.color
      });
    }

    // --- Dangling Ceiling Wire Sparks ---
    const wireSparks = [];
    let nextSparkTime = 0;

    // --- Floating Damage Numbers ---
    const damageNums = [];
    function addDamageNumber(x, y, num, isCrit = false) {
      if (!JUICE.damageNumbers) return;
      damageNums.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y - 10,
        vy: -70 - Math.random() * 30,
        vx: (Math.random() - 0.5) * 20,
        text: num.toString(),
        isCrit,
        life: 0.75,
        scale: isCrit ? 1.4 : 1.0
      });
    }

    // --- Player (Octopus) ---
    const P = {
      x: W / 2, y: H / 2,
      vx: 0, vy: 0,
      facingX: 0, facingY: 1,
      speed: 160,
      isDashing: false,
      dashCd: 0,
      dashMaxCd: 1.3,
      dashT: 0,
      dashVx: 0, dashVy: 0,
      blinkT: 0,
      squintT: 0,
      hitFlinchT: 0,
      walkCycle: 0,
      tentacles: []
    };

    // Initialize 8 procedural trailing tentacles
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      P.tentacles.push({
        baseAngle: a,
        points: [
          { x: P.x, y: P.y },
          { x: P.x, y: P.y },
          { x: P.x, y: P.y }
        ]
      });
    }

    // --- Enemies ---
    const enemies = [];
    let killCount = 0;

    function spawnLunger(x, y) {
      enemies.push({
        type: 'lunger',
        x, y,
        hp: 3, maxHp: 3,
        r: 13,
        state: 'chase',
        timer: Math.random() * 2,
        telegraphT: 0,
        vx: 0, vy: 0,
        hitFlinch: 0,
        pupilAngle: 0
      });
    }

    function spawnBlob(x, y) {
      enemies.push({
        type: 'blob',
        x, y,
        hp: 2, maxHp: 2,
        r: 12,
        state: 'chase',
        phase: Math.random() * 10,
        vx: 0, vy: 0,
        hitFlinch: 0
      });
    }

    function spawnSpitter(x, y) {
      enemies.push({
        type: 'spitter',
        x, y,
        hp: 3, maxHp: 3,
        r: 14,
        state: 'chase',
        timer: 1.5 + Math.random(),
        swellT: 0,
        vx: 0, vy: 0,
        hitFlinch: 0
      });
    }

    // Initial enemy spawns
    spawnLunger(80, 100);
    spawnBlob(280, 120);
    spawnSpitter(180, 80);

    // Darts & Enemy Projectiles
    const darts = [];
    const eshots = [];
    let autoFireTimer = 0;

    function fireDart(tx, ty) {
      const dx = tx - P.x, dy = ty - P.y;
      const len = Math.hypot(dx, dy) || 1;
      darts.push({
        x: P.x, y: P.y - 2,
        vx: (dx / len) * 440,
        vy: (dy / len) * 440,
        r: 3,
        life: 1.1
      });
      SFX.pew();
      P.squintT = 0.12; // squint on shooting!
    }

    // --- Input Handling ---
    const keys = {};
    window.addEventListener('keydown', e => {
      keys[e.code] = true;
      if (e.code === 'Space') {
        e.preventDefault();
        tryDash();
      }
    });
    window.addEventListener('keyup', e => { keys[e.code] = false; });

    let joyPos = null;
    cv.addEventListener('pointerdown', e => {
      const rect = cv.getBoundingClientRect();
      const sx = (e.clientX - rect.left) / rect.width * W;
      const sy = (e.clientY - rect.top) / rect.height * H;
      fireDart(sx, sy);
    });

    function tryDash() {
      if (P.dashCd > 0 || P.isDashing) return;
      P.isDashing = true;
      P.dashCd = P.dashMaxCd;
      P.dashT = 0.22;

      let dx = 0, dy = 0;
      if (keys['KeyW'] || keys['ArrowUp']) dy -= 1;
      if (keys['KeyS'] || keys['ArrowDown']) dy += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) dx -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) dx += 1;
      if (dx === 0 && dy === 0) { dx = P.facingX; dy = P.facingY; }
      const m = Math.hypot(dx, dy) || 1;
      P.dashVx = (dx / m) * 520;
      P.dashVy = (dy / m) * 520;

      addRipple(P.x, P.y, 42, 2.5);
      addDecal(P.x, P.y, 'rgba(255, 122, 69, 0.12)', 20);
      SFX.dash();
      screenShake = 4.0;
    }

    // Button Event Listeners
    document.getElementById('btn-spawn-lunger').onclick = () => spawnLunger(40 + Math.random() * (W - 80), 40 + Math.random() * 120);
    document.getElementById('btn-spawn-blob').onclick = () => spawnBlob(40 + Math.random() * (W - 80), 40 + Math.random() * 120);
    document.getElementById('btn-spawn-spitter').onclick = () => spawnSpitter(40 + Math.random() * (W - 80), 40 + Math.random() * 120);

    let isSurge = false;
    document.getElementById('btn-surge').onclick = () => {
      isSurge = !isSurge;
      document.getElementById('hud-floor').textContent = isSurge ? 'FLOOR COLLAPSE · 0:08 SURGE!' : 'FLOOR 1 · SINKING';
      document.getElementById('hud-floor').style.color = isSurge ? '#ff4d6d' : '#3dd4b5';
      screenShake = 6.0;
      for (let i = 0; i < 4; i++) spawnLunger(40 + Math.random() * (W - 80), 40 + Math.random() * 140);
    };

    // --- Main Game Loop & Juice Engine ---
    let lastT = performance.now();
    let hitstopCountdown = 0;
    let screenShake = 0;
    let alarmAngle = 0;
    let clock = 0;
    let stepSoundTimer = 0;

    function loop(now) {
      requestAnimationFrame(loop);
      const dt = Math.min((now - lastT) / 1000, 0.1);
      lastT = now;
      clock += dt;

      // 1. HITSTOP: Global micro-freeze on impactful kills
      if (hitstopCountdown > 0 && JUICE.hitstop) {
        hitstopCountdown--;
        render(); // keep drawing current state without advancing physics
        return;
      }

      // 2. Alarm Light Sweep Rotation
      alarmAngle += dt * 1.6;

      // 3. Screen Shake Decay
      if (screenShake > 0) screenShake = Math.max(0, screenShake - dt * 14);

      // 4. Dash Cooldown UI
      if (P.dashCd > 0) {
        P.dashCd = Math.max(0, P.dashCd - dt);
        const pct = (1 - P.dashCd / P.dashMaxCd) * 100;
        document.getElementById('dash-fill').style.width = pct + '%';
        document.getElementById('dash-txt').textContent = P.dashCd === 0 ? 'READY' : (P.dashCd.toFixed(1) + 's');
      }

      // 5. Player Physics & Trailing Tentacles
      let mx = 0, my = 0;
      if (!P.isDashing) {
        if (keys['KeyW'] || keys['ArrowUp']) my -= 1;
        if (keys['KeyS'] || keys['ArrowDown']) my += 1;
        if (keys['KeyA'] || keys['ArrowLeft']) mx -= 1;
        if (keys['KeyD'] || keys['ArrowRight']) mx += 1;
      }
      const moveM = Math.hypot(mx, my);
      const isMoving = moveM > 0.01;

      if (P.isDashing) {
        P.dashT -= dt;
        P.x += P.dashVx * dt;
        P.y += P.dashVy * dt;
        if (P.dashT <= 0) P.isDashing = false;
        if (Math.random() < 0.4) addRipple(P.x, P.y, 18, 1);
      } else if (isMoving) {
        P.x += (mx / moveM) * P.speed * dt;
        P.y += (my / moveM) * P.speed * dt;
        P.facingX = mx / moveM;
        P.facingY = my / moveM;
        P.walkCycle += dt * 16;

        stepSoundTimer += dt;
        if (stepSoundTimer >= 0.22) {
          stepSoundTimer = 0;
          SFX.slither();
          addRipple(P.x, P.y + 4, 16, 1.2);
        }
      }

      // Clamp player within arena walls
      P.x = Math.max(22, Math.min(W - 22, P.x));
      P.y = Math.max(26, Math.min(H - 26, P.y));

      // Procedural Tentacle Drag Physics (Rubbery lag behind movement)
      P.tentacles.forEach((tent, i) => {
        const spreadAngle = P.isDashing ? Math.atan2(P.dashVy, P.dashVx) + Math.PI : Math.atan2(P.facingY, P.facingX) + Math.PI;
        const targetBaseAngle = isMoving ? spreadAngle + (i - 3.5) * 0.35 : tent.baseAngle;

        // Base joint attaches to octopus perimeter
        const bx = P.x + Math.cos(targetBaseAngle) * 9;
        const by = P.y + Math.sin(targetBaseAngle) * 9 + 4;
        tent.points[0].x = bx;
        tent.points[0].y = by;

        // Drag second and third joints with distance lag
        for (let j = 1; j < 3; j++) {
          const prev = tent.points[j - 1];
          const cur = tent.points[j];
          const dx = cur.x - prev.x, dy = cur.y - prev.y;
          const dist = Math.hypot(dx, dy) || 1;
          const targetDist = 7;
          cur.x = prev.x + (dx / dist) * targetDist;
          cur.y = prev.y + (dy / dist) * targetDist;

          // Add subtle sinusoidal swimming wave
          if (isMoving && JUICE.tentacles) {
            const wave = Math.sin(P.walkCycle + i * 0.8) * 3;
            cur.x += -P.facingY * wave * dt * 8;
            cur.y += P.facingX * wave * dt * 8;
          }
        }
      });

      // Deadpan Eyelid & Squint Timers
      P.blinkT += dt;
      if (P.blinkT > 4.2) P.blinkT = 0;
      if (P.squintT > 0) P.squintT = Math.max(0, P.squintT - dt);
      if (P.hitFlinchT > 0) P.hitFlinchT = Math.max(0, P.hitFlinchT - dt);

      // 6. Floating Debris Interaction (Push away when stepped near)
      if (JUICE.debris) {
        debris.forEach(d => {
          d.x += d.vx * dt; d.y += d.vy * dt;
          d.rot += d.vrot * dt;
          d.vx *= 0.96; d.vy *= 0.96;

          // Push from player
          const pdx = d.x - P.x, pdy = d.y - P.y;
          const pDist = Math.hypot(pdx, pdy);
          if (pDist < 26) {
            d.vx += (pdx / pDist) * 120;
            d.vy += (pdy / pDist) * 120;
            addRipple(d.x, d.y, 10, 1);
          }

          // Bounce off walls
          if (d.x < 15 || d.x > W - 15) d.vx *= -1;
          if (d.y < 15 || d.y > H - 15) d.vy *= -1;
        });
      }

      // 7. Ceiling Wire Electrical Sparks
      if (JUICE.sparks && now > nextSparkTime) {
        nextSparkTime = now + 1200 + Math.random() * 2000;
        const sx = 60 + Math.random() * (W - 120);
        const sy = 40 + Math.random() * (H - 80);
        for (let i = 0; i < 6; i++) {
          wireSparks.push({
            x: sx, y: sy,
            vx: (Math.random() - 0.5) * 80,
            vy: 40 + Math.random() * 90,
            life: 0.4
          });
        }
        addRipple(sx, sy + 15, 18, 1.5);
      }
      for (let i = wireSparks.length - 1; i >= 0; i--) {
        const sp = wireSparks[i];
        sp.x += sp.vx * dt; sp.y += sp.vy * dt;
        sp.life -= dt;
        if (sp.life <= 0) wireSparks.splice(i, 1);
      }

      // 8. Water Ripples Expansion
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.r += dt * 45;
        r.alpha = Math.max(0, 1 - r.r / r.maxR);
        if (r.r >= r.maxR) ripples.splice(i, 1);
      }

      // 9. Floating Damage Numbers Animation
      for (let i = damageNums.length - 1; i >= 0; i--) {
        const dn = damageNums[i];
        dn.x += dn.vx * dt;
        dn.y += dn.vy * dt;
        dn.vy += 120 * dt; // gravity
        dn.life -= dt;
        if (dn.life <= 0) damageNums.splice(i, 1);
      }

      // 10. Auto-Fire at closest enemy
      autoFireTimer += dt;
      if (autoFireTimer >= 0.45 && enemies.length > 0) {
        autoFireTimer = 0;
        let near = enemies[0], minD = Infinity;
        enemies.forEach(e => {
          const d = Math.hypot(e.x - P.x, e.y - P.y);
          if (d < minD) { minD = d; near = e; }
        });
        if (near && minD < 260) fireDart(near.x, near.y);
      }

      // 11. Update Darts & Collisions
      for (let i = darts.length - 1; i >= 0; i--) {
        const d = darts[i];
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.life -= dt;

        let hit = false;
        for (let j = enemies.length - 1; j >= 0; j--) {
          const e = enemies[j];
          if (Math.hypot(e.x - d.x, e.y - d.y) < e.r + d.r) {
            e.hp--;
            e.hitFlinch = 0.12; // 2-frame hit flinch!
            hit = true;
            SFX.hit();

            // Knockback
            e.x += (d.vx * 0.035);
            e.y += (d.vy * 0.035);

            // Floating Damage Number
            const isCrit = Math.random() < 0.25;
            addDamageNumber(e.x, e.y, isCrit ? 24 : 12, isCrit);
            addRipple(d.x, d.y, 20, 2);

            // Enemy Death
            if (e.hp <= 0) {
              SFX.kill();
              killCount++;
              document.getElementById('kill-txt').textContent = killCount + ' KILLS';
              addDecal(e.x, e.y, e.type === 'blob' ? 'rgba(92, 207, 90, 0.35)' : 'rgba(61, 212, 181, 0.35)', 18);
              addRipple(e.x, e.y, 36, 2.5);

              // 💥 HITSTOP IMPACT TRIGGER
              if (JUICE.hitstop) hitstopCountdown = 3; // freeze 3 frames
              screenShake = 5.0;

              enemies.splice(j, 1);
            }
            break;
          }
        }

        if (d.life <= 0 || hit || d.x < 10 || d.x > W - 10 || d.y < 10 || d.y > H - 10) {
          darts.splice(i, 1);
        }
      }

      // 12. Update Enemy Behaviors (Spring Lunger, Jello Blob, Throat Spitter)
      enemies.forEach(e => {
        const dx = P.x - e.x, dy = P.y - e.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (e.hitFlinch > 0) e.hitFlinch = Math.max(0, e.hitFlinch - dt);

        if (e.type === 'lunger') {
          e.timer -= dt;
          if (e.state === 'chase') {
            const speed = 65;
            e.x += (dx / dist) * speed * dt;
            e.y += (dy / dist) * speed * dt;
            e.pupilAngle = Math.atan2(dy, dx);
            if (dist < 110 && e.timer <= 0) {
              e.state = 'telegraph';
              e.telegraphT = 0.55; // 0.55s coiled spring telegraph
              SFX.telegraph();
            }
          } else if (e.state === 'telegraph') {
            e.telegraphT -= dt;
            // Vibrating threat shake
            e.x += (Math.random() - 0.5) * 2;
            if (e.telegraphT <= 0) {
              e.state = 'lunging';
              e.vx = (dx / dist) * 380;
              e.vy = (dy / dist) * 380;
              e.timer = 0.32;
              addRipple(e.x, e.y, 28, 2);
            }
          } else if (e.state === 'lunging') {
            e.timer -= dt;
            e.x += e.vx * dt; e.y += e.vy * dt;
            if (e.timer <= 0) {
              e.state = 'chase';
              e.timer = 2.0; // cooldown
            }
          }
        } else if (e.type === 'blob') {
          // Accordion bounce movement
          e.phase += dt * 7;
          const bounceSpeed = Math.max(0, Math.sin(e.phase)) * 85;
          e.x += (dx / dist) * bounceSpeed * dt;
          e.y += (dy / dist) * bounceSpeed * dt;
        } else if (e.type === 'spitter') {
          // Keep distance & swell throat
          e.timer -= dt;
          if (dist < 80) { e.x -= (dx / dist) * 40 * dt; e.y -= (dy / dist) * 40 * dt; }
          else if (dist > 160) { e.x += (dx / dist) * 40 * dt; e.y += (dy / dist) * 40 * dt; }

          if (e.timer < 0.4 && e.timer > 0) {
            e.swellT = 1 - (e.timer / 0.4); // swell throat outward
          }
          if (e.timer <= 0) {
            e.timer = 2.2;
            e.swellT = 0;
            // Spit projectile
            eshots.push({
              x: e.x, y: e.y,
              vx: (dx / dist) * 180,
              vy: (dy / dist) * 180,
              life: 2.0
            });
            addRipple(e.x, e.y, 20, 1.5);
          }
        }

        e.x = Math.max(20, Math.min(W - 20, e.x));
        e.y = Math.max(20, Math.min(H - 20, e.y));
      });

      // Update Enemy Shots
      for (let i = eshots.length - 1; i >= 0; i--) {
        const s = eshots[i];
        s.x += s.vx * dt; s.y += s.vy * dt;
        s.life -= dt;
        if (s.life <= 0 || s.x < 10 || s.x > W - 10 || s.y < 10 || s.y > H - 10) eshots.splice(i, 1);
      }

      render();
    }

    // --- High-Performance 2D Renderer ---
    function render() {
      ctx.save();

      // Screen Shake
      if (screenShake > 0) {
        const sx = (Math.random() - 0.5) * screenShake * 2;
        const sy = (Math.random() - 0.5) * screenShake * 2;
        ctx.translate(sx, sy);
      }

      // Clear & Base Sinking Water Tint
      ctx.fillStyle = '#0a1014';
      ctx.fillRect(0, 0, W, H);

      // 1. Grid Floor Tiles & Deep Seams
      ctx.strokeStyle = '#141d24';
      ctx.lineWidth = 1;
      for (let x = 0; x <= W; x += 36) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 0; y <= H; y += 36) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

      // 2. Draw Baked Floor Decals (Ink/Slime Stains)
      if (JUICE.decals) ctx.drawImage(decalCanvas, 0, 0);

      // 3. Draw Water Ripples
      if (JUICE.ripples) {
        ripples.forEach(r => {
          ctx.strokeStyle = `rgba(61, 212, 181, ${r.alpha * 0.4})`;
          ctx.lineWidth = r.lw;
          ctx.beginPath();
          ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
          ctx.stroke();
        });
      }

      // 4. Draw Floating Lab Debris (Test tubes, barrels)
      if (JUICE.debris) {
        debris.forEach(d => {
          ctx.save();
          ctx.translate(d.x, d.y);
          ctx.rotate(d.rot);
          ctx.fillStyle = d.color;
          if (d.type === 'vial') {
            ctx.fillRect(-2, -5, 4, 10);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(-1.5, -6, 3, 2);
          } else if (d.type === 'barrel') {
            ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#22323a'; ctx.lineWidth = 1.5; ctx.stroke();
          } else {
            ctx.fillRect(-d.w / 2, -d.h / 2, d.w, d.h);
          }
          ctx.restore();
        });
      }

      // 5. Draw Emergency Rotating Light Beam
      if (JUICE.alarm) {
        ctx.save();
        ctx.translate(W / 2, H / 2);
        ctx.rotate(alarmAngle);
        const grad = ctx.createRadialGradient(0, 0, 10, 0, 0, 320);
        grad.addColorStop(0, 'rgba(255, 60, 40, 0.18)');
        grad.addColorStop(0.5, 'rgba(255, 60, 40, 0.05)');
        grad.addColorStop(1, 'rgba(255, 60, 40, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, 320, -0.4, 0.4);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // 6. Draw Wire Sparks
      if (JUICE.sparks) {
        ctx.fillStyle = '#ffcf5a';
        wireSparks.forEach(sp => {
          ctx.fillRect(sp.x - 1, sp.y - 1, 2.5, 2.5);
        });
      }

      // 7. Draw Darts
      darts.forEach(d => {
        ctx.save();
        ctx.fillStyle = '#ffcf5a';
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
        // Dart trail streak
        ctx.strokeStyle = 'rgba(255, 207, 90, 0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - d.vx * 0.03, d.y - d.vy * 0.03);
        ctx.stroke();
        ctx.restore();
      });

      // 8. Draw Enemy Spit Shots
      eshots.forEach(s => {
        ctx.fillStyle = '#3dd4b5';
        ctx.beginPath();
        ctx.arc(s.x, s.y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.stroke();
      });

      // 9. Draw Enemies with Mechanical Tells & Squash-and-Stretch
      enemies.forEach(e => {
        ctx.save();
        ctx.translate(e.x, e.y);

        // Flash white on hit
        if (e.hitFlinch > 0) {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(0, 0, e.r * 1.25, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          return;
        }

        if (e.type === 'lunger') {
          // Coiled spring squash anticipation!
          if (e.state === 'telegraph') {
            const prog = 1 - (e.telegraphT / 0.55);
            ctx.scale(1 + prog * 0.45, 0.6 - prog * 0.2); // flatten like a spring!
            ctx.strokeStyle = '#ff3b5c';
            ctx.lineWidth = 2;
            ctx.strokeRect(-e.r - 2, -e.r - 2, (e.r + 2) * 2, (e.r + 2) * 2);
          } else if (e.state === 'lunging') {
            const angle = Math.atan2(e.vy, e.vx);
            ctx.rotate(angle);
            ctx.scale(1.8, 0.55); // stretch along lunge trajectory!
          }

          // Lunger Shell Body
          ctx.fillStyle = '#1a3835';
          ctx.beginPath();
          ctx.arc(0, 0, e.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#22cbb5';
          ctx.beginPath();
          ctx.arc(0, 0, e.r - 3, 0, Math.PI * 2);
          ctx.fill();

          // Tracking Pupil
          const px = Math.cos(e.pupilAngle || 0) * 4;
          const py = Math.sin(e.pupilAngle || 0) * 4;
          ctx.fillStyle = '#ff3b5c';
          ctx.beginPath();
          ctx.arc(px, py, 3, 0, Math.PI * 2);
          ctx.fill();

        } else if (e.type === 'blob') {
          // Accordion Jello Deformation
          const jello = Math.sin(e.phase);
          ctx.scale(1 + jello * 0.2, 1 - jello * 0.2);
          ctx.fillStyle = '#5cdb5a';
          ctx.beginPath();
          ctx.arc(0, 0, e.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#8ce88a';
          ctx.fillRect(-4, -4, 4, 4);

        } else if (e.type === 'spitter') {
          // Throat Swell Animation
          const swell = (e.swellT || 0) * 7;
          ctx.fillStyle = '#267b84';
          ctx.beginPath();
          ctx.arc(0, 0, e.r + swell, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#3dd4b5';
          ctx.beginPath();
          ctx.arc(0, 0, e.r - 2, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      });

      // 10. Draw The Living Octopus (Procedural Tentacles & Expressive Face)
      ctx.save();
      ctx.translate(P.x, P.y);

      // Dash Smear Distortion
      if (P.isDashing) {
        const dashAngle = Math.atan2(P.dashVy, P.dashVx);
        ctx.rotate(dashAngle);
        ctx.scale(1.65, 0.55); // extreme squash & stretch smear!
      }

      // Draw 8 Procedural Trailing Tentacles
      if (JUICE.tentacles) {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        P.tentacles.forEach(tent => {
          ctx.strokeStyle = '#10161a';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(tent.points[0].x - P.x, tent.points[0].y - P.y);
          ctx.quadraticCurveTo(
            tent.points[1].x - P.x, tent.points[1].y - P.y,
            tent.points[2].x - P.x, tent.points[2].y - P.y
          );
          ctx.stroke();

          ctx.strokeStyle = '#ff6b42';
          ctx.lineWidth = 3.5;
          ctx.stroke();

          // Sucker dots
          ctx.fillStyle = '#ffcf5a';
          ctx.fillRect(tent.points[1].x - P.x - 1, tent.points[1].y - P.y - 1, 2, 2);
        });
      }

      // Octopus Head Body Dome
      ctx.fillStyle = '#10161a';
      ctx.beginPath();
      ctx.arc(0, 0, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff6b42';
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();

      // Deadpan Eyes
      const eyeSpacing = 4.5;
      const isBlinking = P.blinkT < 0.14;
      const isSquinting = P.squintT > 0;

      [-eyeSpacing, eyeSpacing].forEach(ox => {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ox, -1, 3.2, 0, Math.PI * 2);
        ctx.fill();

        if (isBlinking) {
          // Closed slit eyelid
          ctx.strokeStyle = '#c4302b';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(ox - 3, -1); ctx.lineTo(ox + 3, -1);
          ctx.stroke();
        } else {
          // Deadpan horizontal slit pupil that tracks auto-aim
          const aimLen = Math.hypot(P.facingX, P.facingY) || 1;
          const px = ox + (P.facingX / aimLen) * 1.3;
          const py = -1 + (P.facingY / aimLen) * 1.3;

          ctx.fillStyle = '#111619';
          ctx.fillRect(px - 1.5, py - (isSquinting ? 0.4 : 0.8), 3, isSquinting ? 0.8 : 1.6);

          // Droopy eyelid
          ctx.fillStyle = '#c4302b';
          ctx.fillRect(ox - 3, -4, 6, isSquinting ? 2.5 : 1.5);
        }
      });

      ctx.restore();

      // 11. Draw Floating Bouncy Damage Numbers
      if (JUICE.damageNumbers) {
        damageNums.forEach(dn => {
          ctx.save();
          ctx.font = dn.isCrit ? "bold 13px Silkscreen" : "bold 11px Silkscreen";
          ctx.fillStyle = dn.isCrit ? "#ff4d6d" : "#ffcf5a";
          ctx.shadowColor = "#000000";
          ctx.shadowBlur = 4;
          ctx.fillText((dn.isCrit ? "CRIT " : "") + dn.text, dn.x, dn.y);
          ctx.restore();
        });
      }

      ctx.restore();
    }

    requestAnimationFrame(loop);

  })();
  </script>
</body>
</html>
"""

with open(dst_workspace, 'w', encoding='utf-8') as f:
    f.write(html_content)

with open(dst_artifact, 'w', encoding='utf-8') as f:
    f.write(html_content)

print("SUCCESS: Juiced 2D Prototype generated cleanly!")
