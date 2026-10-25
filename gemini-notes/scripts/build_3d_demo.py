import os

dst_workspace = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/deep-end-3d-demo.html"
dst_artifact = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/deep-end-3d-demo.html"

html_content = """<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=no">
  <title>Off the Deep End — 3D Top-Down Isometric Tech Demo</title>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;700&family=Silkscreen:wght@700&display=swap">
  <style>
    :root {
      --bg: #090d10;
      --panel: rgba(18, 25, 30, 0.85);
      --border: #24353f;
      --warm: #ff7a45;
      --cool: #3dd4b5;
      --fg: #e6ece9;
      --muted: #8a9ea8;
      --font-display: "Silkscreen", monospace;
      --font-body: "JetBrains Mono", monospace;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; user-select: none; }
    body, html { width: 100%; height: 100%; overflow: hidden; background: var(--bg); font-family: var(--font-body); color: var(--fg); }
    #canvas-container { width: 100%; height: 100%; position: absolute; top: 0; left: 0; }

    /* HUD Overlay */
    .hud { position: absolute; inset: 0; pointer-events: none; display: flex; flex-direction: column; justify-content: space-between; padding: 18px; }
    .hud-top { display: flex; justify-content: space-between; align-items: flex-start; }
    .badge-card { background: var(--panel); border: 1px solid var(--border); border-radius: 8px; padding: 10px 14px; backdrop-filter: blur(8px); pointer-events: auto; }
    .title { font-family: var(--font-display); font-size: 15px; color: var(--warm); letter-spacing: 0.5px; }
    .subtitle { font-size: 11px; color: var(--muted); margin-top: 2px; }

    .stats-card { display: flex; gap: 14px; align-items: center; }
    .stat-item { display: flex; flex-direction: column; }
    .stat-lbl { font-size: 9px; text-transform: uppercase; color: var(--muted); letter-spacing: 1px; }
    .stat-val { font-family: var(--font-display); font-size: 13px; color: #fff; }

    .hud-bottom { display: flex; justify-content: space-between; align-items: flex-end; }
    .controls-hint { background: var(--panel); border: 1px solid var(--border); border-radius: 8px; padding: 10px 14px; font-size: 11px; backdrop-filter: blur(8px); max-width: 420px; line-height: 1.6; }
    .controls-hint b { color: var(--warm); }
    .key-badge { display: inline-block; background: #263842; border: 1px solid #3d5564; color: #fff; border-radius: 3px; padding: 1px 6px; font-size: 10px; font-weight: bold; margin: 0 2px; }

    .dash-bar-container { display: flex; flex-direction: column; gap: 4px; width: 180px; }
    .dash-label { font-size: 10px; text-transform: uppercase; letter-spacing: 1px; color: var(--muted); display: flex; justify-content: space-between; }
    .dash-meter { height: 8px; background: #1c272e; border: 1px solid var(--border); border-radius: 4px; overflow: hidden; }
    .dash-fill { height: 100%; width: 100%; background: var(--warm); transition: width 0.05s linear; }

    /* Interactive Dev Drawer */
    .dev-drawer { position: absolute; top: 18px; right: 18px; width: 280px; background: var(--panel); border: 1px solid var(--border); border-radius: 10px; padding: 14px; backdrop-filter: blur(10px); pointer-events: auto; display: flex; flex-direction: column; gap: 10px; font-size: 11px; }
    .drawer-title { font-family: var(--font-display); font-size: 12px; color: var(--cool); border-bottom: 1px solid var(--border); padding-bottom: 6px; display: flex; justify-content: space-between; align-items: center; }
    .ctrl-row { display: flex; justify-content: space-between; align-items: center; }
    .btn-group { display: flex; gap: 6px; }
    .btn { background: #202c34; border: 1px solid #364956; color: #e6ece9; border-radius: 4px; padding: 6px 10px; font-size: 10px; font-family: var(--font-display); cursor: pointer; transition: all 0.15s; }
    .btn:hover { background: #2d3e4a; border-color: var(--warm); }
    .btn.active { background: var(--warm); color: #10161a; border-color: var(--warm); }
    .slider { -webkit-appearance: none; width: 110px; height: 5px; border-radius: 3px; background: #24353f; outline: none; }
    .slider::-webkit-slider-thumb { -webkit-appearance: none; width: 14px; height: 14px; border-radius: 50%; background: var(--cool); cursor: pointer; }
  </style>
</head>
<body>
  <div id="canvas-container"></div>

  <!-- HUD Interface -->
  <div class="hud">
    <div class="hud-top">
      <div class="badge-card">
        <div class="title">OFF THE DEEP END · 3D LAB</div>
        <div class="subtitle">3D Top-Down Isometric Prototype · Procedural Rigs & Cel Shading</div>
      </div>
      <div class="badge-card stats-card">
        <div class="stat-item">
          <span class="stat-lbl">FPS</span>
          <span class="stat-val" id="fps-counter">60</span>
        </div>
        <div class="stat-item">
          <span class="stat-lbl">Enemies</span>
          <span class="stat-val" id="enemy-counter">3</span>
        </div>
        <div class="stat-item">
          <span class="stat-lbl">Darts</span>
          <span class="stat-val" id="dart-counter">0</span>
        </div>
      </div>
    </div>

    <!-- Dev Controls Drawer -->
    <div class="dev-drawer">
      <div class="drawer-title">
        <span>3D CAMERA & JUICE</span>
        <button class="btn" id="audio-toggle">MUTE</button>
      </div>
      <div class="ctrl-row">
        <span>Camera View</span>
        <div class="btn-group">
          <button class="btn active" id="btn-iso">Isometric</button>
          <button class="btn" id="btn-top">Top-Down</button>
        </div>
      </div>
      <div class="ctrl-row">
        <span>Shading</span>
        <div class="btn-group">
          <button class="btn active" id="btn-cel">Cel / Toon</button>
          <button class="btn" id="btn-soft">Soft</button>
        </div>
      </div>
      <div class="ctrl-row">
        <span>Camera Zoom</span>
        <input type="range" class="slider" id="zoom-slider" min="15" max="45" value="26">
      </div>
      <div class="ctrl-row">
        <span>Spawn Mob</span>
        <div class="btn-group">
          <button class="btn" id="spawn-lunger">+ Lunger</button>
          <button class="btn" id="spawn-blob">+ Blob</button>
        </div>
      </div>
    </div>

    <div class="hud-bottom">
      <div class="controls-hint">
        <span class="key-badge">W</span><span class="key-badge">A</span><span class="key-badge">S</span><span class="key-badge">D</span> / Arrows to Move with <b>Procedural Tentacle Waves</b>.<br>
        <span class="key-badge">SPACE</span> to <b>3D Squash Dash</b> (with I-Frames & Trail).<br>
        <span class="key-badge">LEFT CLICK</span> or Auto to fire <b>3D Kinetic Darts</b>.
      </div>
      <div class="badge-card dash-bar-container">
        <div class="dash-label">
          <span>Dash Energy</span>
          <span id="dash-ready-text">READY</span>
        </div>
        <div class="dash-meter">
          <div class="dash-fill" id="dash-fill"></div>
        </div>
      </div>
    </div>
  </div>

  <script>
  (function() {
    // --- Audio Synthesis Setup ---
    let audioCtx = null;
    let soundEnabled = true;
    function initAudio() {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
    }
    document.addEventListener('pointerdown', initAudio, { once: true });

    function playTone(freq, type, duration, gainVal, slideFreq = null) {
      if (!soundEnabled || !audioCtx) return;
      try {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
        if (slideFreq) osc.frequency.exponentialRampToValueAtTime(slideFreq, audioCtx.currentTime + duration);
        gain.gain.setValueAtTime(gainVal, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + duration);
      } catch(e) {}
    }

    const SFX = {
      slither: () => playTone(140 + Math.random() * 40, 'triangle', 0.08, 0.05, 80),
      dash: () => playTone(380, 'sine', 0.22, 0.2, 120),
      pew: () => playTone(650 + Math.random() * 80, 'triangle', 0.09, 0.1, 280),
      hit: () => playTone(110, 'square', 0.12, 0.18, 50),
      lunge: () => playTone(220, 'sawtooth', 0.35, 0.15, 480)
    };

    // --- Three.js Isometric Scene Setup ---
    const container = document.getElementById('canvas-container');
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0c1317);
    scene.fog = new THREE.FogExp2(0x0c1317, 0.015);

    const aspect = window.innerWidth / window.innerHeight;
    let frustumSize = 26;
    const camera = new THREE.OrthographicCamera(
      frustumSize * aspect / -2, frustumSize * aspect / 2,
      frustumSize / 2, frustumSize / -2,
      0.1, 1000
    );

    // True Isometric Projection Angles
    // Camera placed along diagonal vector [1, 1, 1] looking at origin
    function applyIsoView() {
      camera.position.set(30, 36, 30);
      camera.lookAt(0, 0, 0);
    }
    function applyTopView() {
      camera.position.set(0, 50, 0.01);
      camera.lookAt(0, 0, 0);
    }
    applyIsoView();

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;
    container.appendChild(renderer.domElement);

    // --- Lighting ---
    const ambientLight = new THREE.AmbientLight(0x4a6572, 0.85);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffecd2, 1.4);
    dirLight.position.set(25, 45, 15);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.near = 5;
    dirLight.shadow.camera.far = 100;
    const d = 25;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    dirLight.shadow.bias = -0.0005;
    scene.add(dirLight);

    const rimLight = new THREE.DirectionalLight(0x3dd4b5, 0.6);
    rimLight.position.set(-20, 20, -20);
    scene.add(rimLight);

    // --- Arena Environment (Sinking Lab Floor) ---
    const ARENA_SIZE = 34;
    // Floor Tile Canvas Texture
    function createFloorTexture() {
      const cv = document.createElement('canvas');
      cv.width = 512; cv.height = 512;
      const ctx = cv.getContext('2d');
      ctx.fillStyle = '#141c21';
      ctx.fillRect(0, 0, 512, 512);
      ctx.strokeStyle = '#1e2b33';
      ctx.lineWidth = 4;
      for (let i = 0; i <= 512; i += 64) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
      }
      // Metal rivet dots
      ctx.fillStyle = '#2d3e4a';
      for (let x = 32; x < 512; x += 64) {
        for (let y = 32; y < 512; y += 64) {
          ctx.beginPath(); ctx.arc(x, y, 2.5, 0, Math.PI * 2); ctx.fill();
        }
      }
      return new THREE.CanvasTexture(cv);
    }
    const floorTex = createFloorTexture();
    floorTex.wrapS = THREE.RepeatWrapping;
    floorTex.wrapT = THREE.RepeatWrapping;
    floorTex.repeat.set(ARENA_SIZE / 4, ARENA_SIZE / 4);

    const floorMat = new THREE.MeshToonMaterial({
      map: floorTex,
      roughness: 0.6,
      color: 0xffffff
    });
    const floorGeo = new THREE.PlaneGeometry(ARENA_SIZE, ARENA_SIZE);
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // Arena Perimeter Guard Walls
    const wallMat = new THREE.MeshToonMaterial({ color: 0x1d2830 });
    const wallH = 1.4, wallThick = 0.8;
    function addWall(w, h, d, x, z) {
      const geo = new THREE.BoxGeometry(w, h, d);
      const m = new THREE.Mesh(geo, wallMat);
      m.position.set(x, h / 2, z);
      m.castShadow = true;
      m.receiveShadow = true;
      scene.add(m);
    }
    addWall(ARENA_SIZE + wallThick, wallH, wallThick, 0, ARENA_SIZE / 2);
    addWall(ARENA_SIZE + wallThick, wallH, wallThick, 0, -ARENA_SIZE / 2);
    addWall(wallThick, wallH, ARENA_SIZE, ARENA_SIZE / 2, 0);
    addWall(wallThick, wallH, ARENA_SIZE, -ARENA_SIZE / 2, 0);

    // Hazard Stripes border
    const hazardGeo = new THREE.PlaneGeometry(ARENA_SIZE, 0.4);
    const hazardMat = new THREE.MeshBasicMaterial({ color: 0xffa338 });
    const h1 = new THREE.Mesh(hazardGeo, hazardMat);
    h1.rotation.x = -Math.PI / 2;
    h1.position.set(0, 0.01, ARENA_SIZE / 2 - 0.3);
    scene.add(h1);
    const h2 = h1.clone();
    h2.position.set(0, 0.01, -ARENA_SIZE / 2 + 0.3);
    scene.add(h2);

    // --- Procedural 3D Octopus Character ---
    const playerGroup = new THREE.Group();
    scene.add(playerGroup);

    // Octopus Head (Bulbous Dome)
    const octopusMat = new THREE.MeshToonMaterial({
      color: 0xff6b42,
      specular: 0xffaa88,
      shininess: 40
    });
    const headGeo = new THREE.SphereGeometry(1.0, 24, 20);
    headGeo.scale(1, 1.25, 1);
    const head = new THREE.Mesh(headGeo, octopusMat);
    head.position.y = 1.2;
    head.castShadow = true;
    playerGroup.add(head);

    // Deadpan Eyes
    const eyeWhiteMat = new THREE.MeshToonMaterial({ color: 0xf4f9f7 });
    const eyePupilMat = new THREE.MeshBasicMaterial({ color: 0x111619 });
    const eyeLidMat = new THREE.MeshToonMaterial({ color: 0xcc4f2b });

    function createEye(isLeft) {
      const eyeGroup = new THREE.Group();
      const whiteGeo = new THREE.SphereGeometry(0.24, 16, 16);
      const white = new THREE.Mesh(whiteGeo, eyeWhiteMat);
      eyeGroup.add(white);

      const pupilGeo = new THREE.SphereGeometry(0.12, 12, 12);
      pupilGeo.scale(1.2, 0.5, 1); // horizontal slit deadpan pupil
      const pupil = new THREE.Mesh(pupilGeo, eyePupilMat);
      pupil.position.z = 0.18;
      eyeGroup.add(pupil);

      // Droopy eyelid
      const lidGeo = new THREE.SphereGeometry(0.26, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2.2);
      const lid = new THREE.Mesh(lidGeo, eyeLidMat);
      lid.rotation.x = -Math.PI / 7;
      lid.position.y = 0.04;
      eyeGroup.add(lid);

      eyeGroup.position.set(isLeft ? -0.36 : 0.36, 1.2, 0.85);
      return eyeGroup;
    }
    const leftEye = createEye(true);
    const rightEye = createEye(false);
    playerGroup.add(leftEye);
    playerGroup.add(rightEye);

    // 8 Procedural Jointed Tentacles
    const NUM_TENTACLES = 8;
    const tentacles = [];
    for (let i = 0; i < NUM_TENTACLES; i++) {
      const angle = (i / NUM_TENTACLES) * Math.PI * 2;
      const tentGroup = new THREE.Group();
      tentGroup.position.set(Math.cos(angle) * 0.55, 0.35, Math.sin(angle) * 0.55);
      tentGroup.rotation.y = -angle + Math.PI / 2;

      // 3 segments per tentacle for ripple IK
      const segs = [];
      let parent = tentGroup;
      for (let s = 0; s < 3; s++) {
        const segLen = 0.45 - s * 0.08;
        const segRadius = 0.14 - s * 0.035;
        const segGeo = new THREE.CylinderGeometry(segRadius * 0.7, segRadius, segLen, 8);
        segGeo.translate(0, segLen / 2, 0);
        const segMesh = new THREE.Mesh(segGeo, octopusMat);
        segMesh.castShadow = true;
        parent.add(segMesh);

        const nextJoint = new THREE.Group();
        nextJoint.position.y = segLen;
        parent.add(nextJoint);
        segs.push({ mesh: segMesh, joint: nextJoint });
        parent = nextJoint;
      }
      playerGroup.add(tentGroup);
      tentacles.push({ base: tentGroup, angle, segs });
    }

    // Dynamic Blob Shadow under Player
    const shadowGeo = new THREE.PlaneGeometry(1.8, 1.8);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.45,
      depthWrite: false
    });
    const playerShadow = new THREE.Mesh(shadowGeo, shadowMat);
    playerShadow.rotation.x = -Math.PI / 2;
    playerShadow.position.y = 0.02;
    scene.add(playerShadow);

    // --- Enemies Setup ---
    const enemies = [];
    const enemyGeos = {
      lungerCore: new THREE.ConeGeometry(0.85, 1.6, 6),
      lungerShield: new THREE.CylinderGeometry(0.9, 0.4, 0.4, 6),
      blob: new THREE.SphereGeometry(0.8, 16, 12)
    };
    const enemyMats = {
      lungerTeal: new THREE.MeshToonMaterial({ color: 0x22cbb5, roughness: 0.4 }),
      lungerDark: new THREE.MeshToonMaterial({ color: 0x144942 }),
      lungerEyeGlow: new THREE.MeshBasicMaterial({ color: 0xff3b5c }),
      blobGel: new THREE.MeshToonMaterial({ color: 0x5cdb5a, transparent: true, opacity: 0.9 })
    };

    function spawnLunger(x, z) {
      const g = new THREE.Group();
      g.position.set(x, 0, z);

      // Core body (spiky crystal top)
      const core = new THREE.Mesh(enemyGeos.lungerCore, enemyMats.lungerTeal);
      core.position.y = 1.0;
      core.rotation.x = Math.PI;
      core.castShadow = true;
      g.add(core);

      // Shield rim
      const rim = new THREE.Mesh(enemyGeos.lungerShield, enemyMats.lungerDark);
      rim.position.y = 1.25;
      rim.castShadow = true;
      g.add(rim);

      // Threat Eye
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), enemyMats.lungerEyeGlow);
      eye.position.set(0, 1.0, 0.55);
      g.add(eye);

      // Shadow
      const sh = new THREE.Mesh(shadowGeo, shadowMat);
      sh.rotation.x = -Math.PI / 2;
      sh.position.y = 0.02;
      sh.scale.set(0.9, 0.9, 0.9);
      scene.add(sh);

      scene.add(g);
      enemies.push({
        type: 'lunger',
        group: g,
        shadow: sh,
        core,
        hp: 3,
        state: 'chase',
        timer: Math.random() * 2,
        vx: 0, vz: 0,
        telegraphT: 0
      });
      updateEnemyCounter();
    }

    function spawnBlob(x, z) {
      const g = new THREE.Group();
      g.position.set(x, 0, z);

      const m = new THREE.Mesh(enemyGeos.blob, enemyMats.blobGel);
      m.position.y = 0.7;
      m.castShadow = true;
      g.add(m);

      const sh = new THREE.Mesh(shadowGeo, shadowMat);
      sh.rotation.x = -Math.PI / 2;
      sh.position.y = 0.02;
      sh.scale.set(0.8, 0.8, 0.8);
      scene.add(sh);

      scene.add(g);
      enemies.push({
        type: 'blob',
        group: g,
        shadow: sh,
        mesh: m,
        hp: 2,
        state: 'chase',
        timer: Math.random() * 3,
        phase: Math.random() * 10
      });
      updateEnemyCounter();
    }

    // Initial Spawns
    spawnLunger(-8, -6);
    spawnLunger(8, 6);
    spawnBlob(6, -8);

    function updateEnemyCounter() {
      document.getElementById('enemy-counter').textContent = enemies.length;
    }

    // --- 3D Kinetic Darts ---
    const darts = [];
    const dartGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.7, 8);
    dartGeo.rotateX(Math.PI / 2);
    const dartMat = new THREE.MeshBasicMaterial({ color: 0xffcf5a });

    function fireDart(fromX, fromZ, targetX, targetZ) {
      const dx = targetX - fromX, dz = targetZ - fromZ;
      const len = Math.hypot(dx, dz) || 1;
      const vx = (dx / len) * 26, vz = (dz / len) * 26;

      const m = new THREE.Mesh(dartGeo, dartMat);
      m.position.set(fromX, 0.9, fromZ);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(vx, 0, vz).normalize());
      scene.add(m);

      darts.push({ mesh: m, vx, vz, life: 1.2 });
      SFX.pew();
      document.getElementById('dart-counter').textContent = darts.length;
    }

    // Particle Burst System for 3D Hits & Dash
    const particles = [];
    const partGeo = new THREE.BoxGeometry(0.12, 0.12, 0.12);
    const partMatWarm = new THREE.MeshBasicMaterial({ color: 0xff7a45 });
    const partMatCool = new THREE.MeshBasicMaterial({ color: 0x3dd4b5 });

    function spawnBurst(x, y, z, isWarm = true, count = 10) {
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(partGeo, isWarm ? partMatWarm : partMatCool);
        m.position.set(x, y, z);
        scene.add(m);
        const theta = Math.random() * Math.PI * 2;
        const speed = 3 + Math.random() * 8;
        particles.push({
          mesh: m,
          vx: Math.cos(theta) * speed,
          vy: 2 + Math.random() * 5,
          vz: Math.sin(theta) * speed,
          life: 0.4 + Math.random() * 0.3
        });
      }
    }

    // --- Controls & Player State ---
    const keys = {};
    window.addEventListener('keydown', e => {
      keys[e.code] = true;
      if (e.code === 'Space') {
        e.preventDefault();
        tryDash();
      }
    });
    window.addEventListener('keyup', e => { keys[e.code] = false; });

    let playerX = 0, playerZ = 0;
    let targetFacingAngle = 0;
    let currentFacingAngle = 0;
    let isMoving = false;
    let walkCycle = 0;
    let lastStepTime = 0;

    // Dash state
    let isDashing = false;
    let dashCd = 0;
    const DASH_CD_MAX = 1.4;
    let dashT = 0;
    let dashVx = 0, dashVz = 0;

    function tryDash() {
      if (dashCd > 0 || isDashing) return;
      isDashing = true;
      dashCd = DASH_CD_MAX;
      dashT = 0.22; // dash duration

      // Dash in movement direction or facing direction
      let dx = 0, dz = 0;
      if (keys['KeyW'] || keys['ArrowUp']) dz -= 1;
      if (keys['KeyS'] || keys['ArrowDown']) dz += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) dx -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) dx += 1;
      if (dx === 0 && dz === 0) {
        dx = Math.sin(currentFacingAngle);
        dz = Math.cos(currentFacingAngle);
      }
      const len = Math.hypot(dx, dz) || 1;
      dashVx = (dx / len) * 28;
      dashVz = (dz / len) * 28;

      spawnBurst(playerX, 0.4, playerZ, true, 16);
      SFX.dash();
    }

    // Left Click to Aim/Shoot
    window.addEventListener('pointerdown', e => {
      if (e.target.closest('.hud') || e.target.closest('.dev-drawer')) return;
      // Raycast to floor
      const mouse = new THREE.Vector2(
        (e.clientX / window.innerWidth) * 2 - 1,
        -(e.clientY / window.innerHeight) * 2 + 1
      );
      const ray = new THREE.Raycaster();
      ray.setFromCamera(mouse, camera);
      const hits = ray.intersectObject(floor);
      if (hits.length > 0) {
        fireDart(playerX, playerZ, hits[0].point.x, hits[0].point.z);
      }
    });

    // Auto-fire interval at closest enemy
    let autoFireTimer = 0;

    // --- Main Game & Animation Loop ---
    let lastTime = performance.now();
    let frameCount = 0;
    let lastFpsUpdate = 0;

    function animate(now) {
      requestAnimationFrame(animate);
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      // FPS Counter
      frameCount++;
      if (now - lastFpsUpdate >= 500) {
        document.getElementById('fps-counter').textContent = Math.round((frameCount * 1000) / (now - lastFpsUpdate));
        frameCount = 0;
        lastFpsUpdate = now;
      }

      // 1. Dash Cooldown UI
      if (dashCd > 0) {
        dashCd = Math.max(0, dashCd - dt);
        const pct = (1 - dashCd / DASH_CD_MAX) * 100;
        document.getElementById('dash-fill').style.width = pct + '%';
        document.getElementById('dash-ready-text').textContent = dashCd === 0 ? 'READY' : (dashCd.toFixed(1) + 's');
      }

      // 2. Player Movement & Physics
      let mx = 0, mz = 0;
      if (!isDashing) {
        if (keys['KeyW'] || keys['ArrowUp']) mz -= 1;
        if (keys['KeyS'] || keys['ArrowDown']) mz += 1;
        if (keys['KeyA'] || keys['ArrowLeft']) mx -= 1;
        if (keys['KeyD'] || keys['ArrowRight']) mx += 1;
      }

      const moveLen = Math.hypot(mx, mz);
      isMoving = moveLen > 0.01;

      if (isDashing) {
        dashT -= dt;
        playerX += dashVx * dt;
        playerZ += dashVz * dt;
        if (dashT <= 0) isDashing = false;

        // Squash-and-Stretch deformation during dash
        head.scale.set(1.4, 0.45, 0.8);
        head.position.y = 0.55;
      } else if (isMoving) {
        const speed = 9.5;
        playerX += (mx / moveLen) * speed * dt;
        playerZ += (mz / moveLen) * speed * dt;
        targetFacingAngle = Math.atan2(mx, mz);

        // Walk cycle & slither sound
        walkCycle += dt * 14;
        if (now - lastStepTime > 260) {
          SFX.slither();
          lastStepTime = now;
        }

        // Running head bob
        head.scale.set(1.0 + Math.sin(walkCycle * 2) * 0.08, 1.25 - Math.sin(walkCycle * 2) * 0.08, 1.0);
        head.position.y = 1.1 + Math.abs(Math.sin(walkCycle)) * 0.22;
      } else {
        // Idle breathing
        const idleBreath = Math.sin(now * 0.003) * 0.04;
        head.scale.set(1.0 + idleBreath, 1.25 - idleBreath, 1.0);
        head.position.y = 1.15 + idleBreath * 0.5;
      }

      // Constrain player to arena boundaries
      const bound = ARENA_SIZE / 2 - 1.2;
      playerX = Math.max(-bound, Math.min(bound, playerX));
      playerZ = Math.max(-bound, Math.min(bound, playerZ));
      playerGroup.position.set(playerX, 0, playerZ);
      playerShadow.position.set(playerX, 0.02, playerZ);

      // Smooth turning interpolation
      let angleDiff = targetFacingAngle - currentFacingAngle;
      while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
      while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
      currentFacingAngle += angleDiff * Math.min(1, dt * 15);
      playerGroup.rotation.y = currentFacingAngle;

      // 3. Procedural Tentacle IK / Wave Gait
      tentacles.forEach((t, i) => {
        const offset = i * 0.785; // 45 degree phase stagger
        if (isMoving) {
          // Dynamic walking stride: tentacles reach out and push back
          const wave = Math.sin(walkCycle + offset);
          t.base.rotation.z = wave * 0.4;
          t.segs[0].joint.rotation.z = Math.abs(wave) * 0.5;
          t.segs[1].joint.rotation.z = -wave * 0.35;
        } else {
          // Idle ambient curling
          const idleWave = Math.sin(now * 0.002 + offset);
          t.base.rotation.z = idleWave * 0.15;
          t.segs[0].joint.rotation.z = Math.abs(idleWave) * 0.2;
          t.segs[1].joint.rotation.z = -idleWave * 0.15;
        }
      });

      // 4. Auto-Fire at nearest enemy
      autoFireTimer += dt;
      if (autoFireTimer >= 0.45 && enemies.length > 0) {
        autoFireTimer = 0;
        let nearestE = null, minDist = Infinity;
        enemies.forEach(e => {
          const d = Math.hypot(e.group.position.x - playerX, e.group.position.z - playerZ);
          if (d < minDist) { minDist = d; nearestE = e; }
        });
        if (nearestE && minDist < 18) {
          fireDart(playerX, playerZ, nearestE.group.position.x, nearestE.group.position.z);
        }
      }

      // 5. Update Darts
      for (let i = darts.length - 1; i >= 0; i--) {
        const d = darts[i];
        d.mesh.position.x += d.vx * dt;
        d.mesh.position.z += d.vz * dt;
        d.life -= dt;

        // Check enemy collision
        let hitEnemy = false;
        for (let j = enemies.length - 1; j >= 0; j--) {
          const e = enemies[j];
          const dist = Math.hypot(e.group.position.x - d.mesh.position.x, e.group.position.z - d.mesh.position.z);
          if (dist < 1.1) {
            e.hp--;
            hitEnemy = true;
            spawnBurst(d.mesh.position.x, 0.9, d.mesh.position.z, false, 12);
            SFX.hit();

            // Hit flash & knockback
            if (e.hp <= 0) {
              scene.remove(e.group);
              scene.remove(e.shadow);
              enemies.splice(j, 1);
              updateEnemyCounter();
              spawnBurst(e.group.position.x, 0.8, e.group.position.z, false, 25);
            } else {
              e.group.position.x += d.vx * 0.03;
              e.group.position.z += d.vz * 0.03;
            }
            break;
          }
        }

        if (d.life <= 0 || hitEnemy || Math.abs(d.mesh.position.x) > ARENA_SIZE / 2 || Math.abs(d.mesh.position.z) > ARENA_SIZE / 2) {
          scene.remove(d.mesh);
          darts.splice(i, 1);
        }
      }
      document.getElementById('dart-counter').textContent = darts.length;

      // 6. Update Particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.vy -= 18 * dt; // gravity
        p.life -= dt;
        p.mesh.scale.multiplyScalar(0.94);
        if (p.life <= 0 || p.mesh.position.y < 0) {
          scene.remove(p.mesh);
          particles.splice(i, 1);
        }
      }

      // 7. Update Enemy Behaviors & Telegraphs
      enemies.forEach(e => {
        const ex = e.group.position.x, ez = e.group.position.z;
        const dx = playerX - ex, dz = playerZ - ez;
        const dist = Math.hypot(dx, dz) || 1;

        if (e.type === 'lunger') {
          e.timer -= dt;
          if (e.state === 'chase') {
            // Hover toward player
            const speed = 3.8;
            e.group.position.x += (dx / dist) * speed * dt;
            e.group.position.z += (dz / dist) * speed * dt;
            e.group.rotation.y = Math.atan2(dx, dz);
            e.group.position.y = 0.2 + Math.sin(now * 0.005 + e.timer) * 0.15;

            // Trigger lunge when close enough
            if (dist < 11 && e.timer <= 0) {
              e.state = 'telegraph';
              e.telegraphT = 0.65; // telegraph duration
              SFX.lunge();
            }
          } else if (e.state === 'telegraph') {
            e.telegraphT -= dt;
            // Coiled spring squash anticipation!
            const progress = 1 - (e.telegraphT / 0.65);
            e.core.scale.set(1.4 + progress * 0.4, 0.45 - progress * 0.2, 1.4 + progress * 0.4);
            e.group.position.y = 0.05 + Math.random() * 0.04; // threat vibrating shake

            if (e.telegraphT <= 0) {
              e.state = 'lunging';
              e.vx = (dx / dist) * 22;
              e.vz = (dz / dist) * 22;
              e.timer = 0.35; // lunge duration
              spawnBurst(ex, 0.4, ez, false, 14);
            }
          } else if (e.state === 'lunging') {
            e.timer -= dt;
            e.group.position.x += e.vx * dt;
            e.group.position.z += e.vz * dt;
            // Stretched piercing spike shape!
            e.core.scale.set(0.6, 2.2, 0.6);
            if (e.timer <= 0) {
              e.state = 'chase';
              e.timer = 1.8 + Math.random(); // cooldown before next lunge
              e.core.scale.set(1, 1, 1);
            }
          }
        } else if (e.type === 'blob') {
          // Bouncy gelatinous pursuit
          e.phase += dt * 6;
          const speed = 2.4;
          e.group.position.x += (dx / dist) * speed * dt;
          e.group.position.z += (dz / dist) * speed * dt;
          e.group.rotation.y = Math.atan2(dx, dz);

          // Jello deformation
          const jello = Math.sin(e.phase);
          e.mesh.scale.set(1 + jello * 0.2, 1 - jello * 0.2, 1 + jello * 0.2);
          e.group.position.y = Math.abs(jello) * 0.4;
        }

        // Clamp to arena
        e.group.position.x = Math.max(-bound, Math.min(bound, e.group.position.x));
        e.group.position.z = Math.max(-bound, Math.min(bound, e.group.position.z));
        e.shadow.position.set(e.group.position.x, 0.02, e.group.position.z);
      });

      // 8. Dynamic Camera Follow
      const targetCamX = (camera.position.y > 40) ? playerX : playerX + 30;
      const targetCamZ = (camera.position.y > 40) ? playerZ : playerZ + 30;
      camera.position.x += (targetCamX - camera.position.x) * 0.08;
      camera.position.z += (targetCamZ - camera.position.z) * 0.08;

      renderer.render(scene, camera);
    }

    requestAnimationFrame(animate);

    // --- Dev Drawer Interactivity ---
    document.getElementById('audio-toggle').onclick = (e) => {
      soundEnabled = !soundEnabled;
      e.target.textContent = soundEnabled ? 'MUTE' : 'UNMUTE';
      e.target.classList.toggle('active', !soundEnabled);
    };

    document.getElementById('btn-iso').onclick = (e) => {
      applyIsoView();
      document.querySelectorAll('#btn-iso, #btn-top').forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
    };

    document.getElementById('btn-top').onclick = (e) => {
      applyTopView();
      document.querySelectorAll('#btn-iso, #btn-top').forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
    };

    document.getElementById('btn-cel').onclick = (e) => {
      renderer.toneMapping = THREE.NoToneMapping;
      document.querySelectorAll('#btn-cel, #btn-soft').forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
    };

    document.getElementById('btn-soft').onclick = (e) => {
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      document.querySelectorAll('#btn-cel, #btn-soft').forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
    };

    document.getElementById('zoom-slider').oninput = (e) => {
      frustumSize = parseFloat(e.target.value);
      const asp = window.innerWidth / window.innerHeight;
      camera.left = -frustumSize * asp / 2;
      camera.right = frustumSize * asp / 2;
      camera.top = frustumSize / 2;
      camera.bottom = -frustumSize / 2;
      camera.updateProjectionMatrix();
    };

    document.getElementById('spawn-lunger').onclick = () => {
      const angle = Math.random() * Math.PI * 2;
      spawnLunger(playerX + Math.cos(angle) * 12, playerZ + Math.sin(angle) * 12);
    };

    document.getElementById('spawn-blob').onclick = () => {
      const angle = Math.random() * Math.PI * 2;
      spawnBlob(playerX + Math.cos(angle) * 10, playerZ + Math.sin(angle) * 10);
    };

    window.addEventListener('resize', () => {
      const asp = window.innerWidth / window.innerHeight;
      camera.left = -frustumSize * asp / 2;
      camera.right = frustumSize * asp / 2;
      camera.top = frustumSize / 2;
      camera.bottom = -frustumSize / 2;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

  })();
  </script>
</body>
</html>
"""

with open(dst_workspace, 'w', encoding='utf-8') as f:
    f.write(html_content)

with open(dst_artifact, 'w', encoding='utf-8') as f:
    f.write(html_content)

print("SUCCESS: 3D Isometric Tech Demo generated at workspace and artifact path!")
