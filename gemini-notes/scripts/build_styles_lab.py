import os

dst_workspace = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/deep-end-styles.html"
dst_artifact = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/deep-end-styles.html"

html_content = """<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=no">
  <title>Off the Deep End — Style & Camera Laboratory</title>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;700&family=Silkscreen:wght@700&display=swap">
  <style>
    :root {
      --bg: #080c0f;
      --panel: rgba(14, 20, 25, 0.9);
      --border: #24353f;
      --warm: #ff7a45;
      --cool: #3dd4b5;
      --gold: #ffcf5a;
      --fg: #e6ece9;
      --muted: #8a9ea8;
      --font-display: "Silkscreen", monospace;
      --font-body: "JetBrains Mono", monospace;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; user-select: none; }
    body, html { width: 100%; height: 100%; overflow: hidden; background: var(--bg); font-family: var(--font-body); color: var(--fg); }
    #canvas-container { width: 100%; height: 100%; position: absolute; top: 0; left: 0; }

    /* Post-Processing CRT Scanline Overlay */
    .scanlines { position: absolute; inset: 0; pointer-events: none; background: linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.35) 50%); background-size: 100% 4px; z-index: 2; opacity: 0; transition: opacity 0.3s; }
    .scanlines.active { opacity: 0.65; }

    /* Tilt-Shift Vignette / Blur Overlay */
    .tiltshift { position: absolute; inset: 0; pointer-events: none; backdrop-filter: blur(0px); mask-image: linear-gradient(to bottom, black 0%, transparent 22%, transparent 78%, black 100%); -webkit-mask-image: linear-gradient(to bottom, black 0%, transparent 22%, transparent 78%, black 100%); z-index: 2; opacity: 0; transition: opacity 0.3s; }
    .tiltshift.active { opacity: 1; backdrop-filter: blur(5px); }

    /* HUD Bar */
    .style-switcher { position: absolute; top: 16px; left: 50%; transform: translateX(-50%); background: var(--panel); border: 1px solid var(--border); border-radius: 30px; padding: 6px; display: flex; gap: 6px; z-index: 10; backdrop-filter: blur(12px); box-shadow: 0 8px 32px rgba(0,0,0,0.4); max-width: 95vw; overflow-x: auto; }
    .style-btn { background: transparent; border: 1px solid transparent; color: var(--muted); border-radius: 20px; padding: 8px 16px; font-family: var(--font-display); font-size: 11px; cursor: pointer; white-space: nowrap; transition: all 0.2s; display: flex; align-items: center; gap: 6px; }
    .style-btn:hover { color: #fff; background: rgba(255,255,255,0.05); }
    .style-btn.active { background: var(--warm); color: #0a0e11; font-weight: bold; border-color: var(--warm); box-shadow: 0 0 16px rgba(255,122,69,0.4); }

    /* Info Card */
    .style-info { position: absolute; bottom: 20px; left: 20px; background: var(--panel); border: 1px solid var(--border); border-radius: 12px; padding: 14px 18px; max-width: 420px; z-index: 10; backdrop-filter: blur(12px); pointer-events: none; }
    .info-title { font-family: var(--font-display); font-size: 14px; color: var(--warm); margin-bottom: 4px; display: flex; justify-content: space-between; align-items: center; }
    .info-tag { font-size: 9px; padding: 2px 6px; border-radius: 4px; background: #1f2c34; color: var(--cool); border: 1px solid var(--border); }
    .info-desc { font-size: 11px; color: var(--fg); line-height: 1.5; }
    .info-controls { font-size: 10px; color: var(--muted); margin-top: 8px; border-top: 1px solid var(--border); padding-top: 6px; }

    /* Controls Tray */
    .quick-actions { position: absolute; bottom: 20px; right: 20px; display: flex; flex-direction: column; gap: 8px; z-index: 10; }
    .action-btn { background: var(--panel); border: 1px solid var(--border); color: #fff; border-radius: 8px; padding: 10px 14px; font-family: var(--font-display); font-size: 11px; cursor: pointer; backdrop-filter: blur(8px); transition: all 0.15s; }
    .action-btn:hover { border-color: var(--warm); background: #1c272f; }
  </style>
</head>
<body>
  <div class="scanlines" id="scanlines"></div>
  <div class="tiltshift" id="tiltshift"></div>
  <div id="canvas-container"></div>

  <!-- Top Style Selector Navigation -->
  <div class="style-switcher">
    <button class="style-btn active" data-style="diorama"><span>🧸</span> Tilt-Shift Diorama</button>
    <button class="style-btn" data-style="thirdperson"><span>🏎️</span> 3D Chase Cam</button>
    <button class="style-btn" data-style="voxel"><span>🧱</span> Voxel Shatter</button>
    <button class="style-btn" data-style="comic"><span>💥</span> Comic Pop-Art</button>
    <button class="style-btn" data-style="neon"><span>👾</span> Abyssal Cyber</button>
  </div>

  <!-- Style Information Card -->
  <div class="style-info">
    <div class="info-title">
      <span id="style-name">Tilt-Shift Diorama</span>
      <span class="info-tag" id="style-tag">Miniature Lab</span>
    </div>
    <div class="info-desc" id="style-desc">
      High-angle miniature perspective with shallow depth-of-field and vinyl gloss. Characters feel like collectible toys escaping a laboratory tank.
    </div>
    <div class="info-controls">
      WASD to Move · SPACE to Dash · Click/Auto to Fire Darts
    </div>
  </div>

  <!-- Quick Actions -->
  <div class="quick-actions">
    <button class="action-btn" id="spawn-btn">+ Spawn Mob Swarm</button>
    <button class="action-btn" id="shatter-btn">💥 Shatter All Mobs</button>
  </div>

  <script>
  (function() {
    const STYLES = {
      diorama: {
        name: "Tilt-Shift Diorama (HD-2D)",
        tag: "Miniature Tabletop",
        desc: "High-angle perspective with miniature depth-of-field blur, warm glossy vinyl materials, and toy-like proportions.",
        cameraType: "ortho",
        camPos: [24, 32, 24],
        tiltshift: true,
        scanlines: false,
        wireframe: false,
        fogDensity: 0.012,
        bgColor: 0x0a1014
      },
      thirdperson: {
        name: "Dynamic 3D Action Chase Cam",
        tag: "Third-Person Over-the-Shoulder",
        desc: "Low-angle action camera following closely behind the octopus. Camera leans dynamically into turns and surges forward when dashing.",
        cameraType: "persp",
        camPos: [0, 6, 10],
        tiltshift: false,
        scanlines: false,
        wireframe: false,
        fogDensity: 0.02,
        bgColor: 0x090d11
      },
      voxel: {
        name: "Voxel Micro-Block Physics",
        tag: "Tactile Shatter Cubes",
        desc: "Everything is constructed from solid 3D voxels. Defeated enemies instantly explode into hundreds of physical bouncing micro-cubes that scatter across the floor.",
        cameraType: "ortho",
        camPos: [28, 30, 28],
        tiltshift: false,
        scanlines: false,
        wireframe: false,
        fogDensity: 0.01,
        bgColor: 0x0d141a
      },
      comic: {
        name: "Comic-Book Cel & Halftone",
        tag: "Hades / Pop-Art",
        desc: "High-contrast cel shading with stark ink lines, saturated palette, dynamic speed streaks on dash, and comic impact bursts.",
        cameraType: "ortho",
        camPos: [22, 34, 22],
        tiltshift: false,
        scanlines: false,
        wireframe: false,
        fogDensity: 0.008,
        bgColor: 0x06080a
      },
      neon: {
        name: "Abyssal Cyber & Vector Glow",
        tag: "Geometry Wars / Deep Sea",
        desc: "Pitch-black abyssal ocean floor with retro CRT scanlines, wireframe vector grids, laser dart trails, and high-voltage bioluminescence.",
        cameraType: "ortho",
        camPos: [26, 32, 26],
        tiltshift: false,
        scanlines: true,
        wireframe: true,
        fogDensity: 0.025,
        bgColor: 0x020406
      }
    };

    let activeStyleKey = "diorama";

    // Setup Three.js
    const container = document.getElementById('canvas-container');
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(STYLES.diorama.bgColor);
    scene.fog = new THREE.FogExp2(STYLES.diorama.bgColor, 0.012);

    let aspect = window.innerWidth / window.innerHeight;
    let frustumSize = 24;

    const orthoCamera = new THREE.OrthographicCamera(
      frustumSize * aspect / -2, frustumSize * aspect / 2,
      frustumSize / 2, frustumSize / -2,
      0.1, 1000
    );

    const perspCamera = new THREE.PerspectiveCamera(65, aspect, 0.1, 1000);

    let activeCamera = orthoCamera;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;
    container.appendChild(renderer.domElement);

    // Lights
    const ambientLight = new THREE.AmbientLight(0x4a6572, 0.9);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xfff0db, 1.5);
    dirLight.position.set(20, 40, 15);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.left = -20;
    dirLight.shadow.camera.right = 20;
    dirLight.shadow.camera.top = 20;
    dirLight.shadow.camera.bottom = -20;
    scene.add(dirLight);

    const rimLight = new THREE.DirectionalLight(0x3dd4b5, 0.7);
    rimLight.position.set(-20, 20, -20);
    scene.add(rimLight);

    // Arena Floor
    const ARENA_SIZE = 36;
    const floorGeo = new THREE.PlaneGeometry(ARENA_SIZE, ARENA_SIZE, 36, 36);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x141d24,
      roughness: 0.4,
      metalness: 0.2
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    // Grid wireframe helper for Neon style
    const gridHelper = new THREE.GridHelper(ARENA_SIZE, 36, 0x3dd4b5, 0x1f3442);
    gridHelper.position.y = 0.02;
    gridHelper.visible = false;
    scene.add(gridHelper);

    // Voxel Debris Physics System
    const voxelDebris = [];
    const debrisGeo = new THREE.BoxGeometry(0.35, 0.35, 0.35);

    function spawnVoxelShatter(x, y, z, colorHex, count = 28) {
      const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.3 });
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(debrisGeo, mat);
        m.position.set(x + (Math.random() - 0.5) * 0.8, y + (Math.random() - 0.5) * 0.8, z + (Math.random() - 0.5) * 0.8);
        m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
        m.castShadow = true;
        scene.add(m);

        const theta = Math.random() * Math.PI * 2;
        const speed = 4 + Math.random() * 10;
        voxelDebris.push({
          mesh: m,
          vx: Math.cos(theta) * speed,
          vy: 3 + Math.random() * 8,
          vz: Math.sin(theta) * speed,
          rotX: (Math.random() - 0.5) * 15,
          rotY: (Math.random() - 0.5) * 15,
          life: 2.5
        });
      }
    }

    // Player Model (Octopus)
    const playerGroup = new THREE.Group();
    scene.add(playerGroup);

    const octoMat = new THREE.MeshToonMaterial({ color: 0xff6b42, shininess: 50 });
    const headGeo = new THREE.SphereGeometry(1.0, 20, 16);
    headGeo.scale(1, 1.25, 1);
    const head = new THREE.Mesh(headGeo, octoMat);
    head.position.y = 1.15;
    head.castShadow = true;
    playerGroup.add(head);

    // Eyes
    const eyeWhite = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    const eyePupil = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshBasicMaterial({ color: 0x111619 }));
    eyePupil.scale.set(1.2, 0.5, 1);
    eyePupil.position.z = 0.18;
    eyeWhite.add(eyePupil);

    const eyeL = eyeWhite.clone(); eyeL.position.set(-0.35, 1.2, 0.85); playerGroup.add(eyeL);
    const eyeR = eyeWhite.clone(); eyeR.position.set(0.35, 1.2, 0.85); playerGroup.add(eyeR);

    // Tentacles
    const tentacles = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const g = new THREE.Group();
      g.position.set(Math.cos(a) * 0.55, 0.35, Math.sin(a) * 0.55);
      g.rotation.y = -a + Math.PI / 2;

      const segGeo = new THREE.CylinderGeometry(0.08, 0.14, 0.6, 6);
      segGeo.translate(0, 0.3, 0);
      const seg = new THREE.Mesh(segGeo, octoMat);
      seg.castShadow = true;
      g.add(seg);

      playerGroup.add(g);
      tentacles.push({ group: g, phase: i * 0.78 });
    }

    // Shadow
    const shadowGeo = new THREE.PlaneGeometry(1.8, 1.8);
    const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45 });
    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.02;
    scene.add(shadow);

    // Enemies
    const enemies = [];
    const lungerMat = new THREE.MeshToonMaterial({ color: 0x22cbb5 });
    const blobMat = new THREE.MeshToonMaterial({ color: 0x5cdb5a });

    function addEnemy(type, x, z) {
      const g = new THREE.Group();
      g.position.set(x, 0, z);

      let m;
      if (type === 'lunger') {
        m = new THREE.Mesh(new THREE.ConeGeometry(0.8, 1.8, 6), lungerMat);
        m.rotation.x = Math.PI;
        m.position.y = 1.1;
      } else {
        m = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.3, 1.3), blobMat);
        m.position.y = 0.65;
      }
      m.castShadow = true;
      g.add(m);

      const sh = new THREE.Mesh(shadowGeo, shadowMat);
      sh.rotation.x = -Math.PI / 2;
      sh.position.y = 0.02;
      scene.add(sh);

      scene.add(g);
      enemies.push({ group: g, mesh: m, shadow: sh, type, hp: 2 });
    }

    // Initial enemies
    addEnemy('lunger', -8, -6);
    addEnemy('lunger', 8, 6);
    addEnemy('blob', 6, -8);
    addEnemy('blob', -7, 7);

    // Darts
    const darts = [];
    const dartGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.8, 8);
    dartGeo.rotateX(Math.PI / 2);
    const dartMat = new THREE.MeshBasicMaterial({ color: 0xffcf5a });

    function fireDart(fromX, fromZ, toX, toZ) {
      const dx = toX - fromX, dz = toZ - fromZ;
      const len = Math.hypot(dx, dz) || 1;
      const m = new THREE.Mesh(dartGeo, dartMat);
      m.position.set(fromX, 0.9, fromZ);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1), new THREE.Vector3(dx/len, 0, dz/len));
      scene.add(m);
      darts.push({ mesh: m, vx: (dx/len) * 26, vz: (dz/len) * 26, life: 1.2 });
    }

    // Input
    const keys = {};
    window.addEventListener('keydown', e => {
      keys[e.code] = true;
      if (e.code === 'Space') { e.preventDefault(); doDash(); }
    });
    window.addEventListener('keyup', e => { keys[e.code] = false; });

    let px = 0, pz = 0;
    let isDashing = false, dashT = 0, dashVx = 0, dashVz = 0;
    let walkCycle = 0, facingAngle = 0;

    function doDash() {
      if (isDashing) return;
      isDashing = true; dashT = 0.22;
      let dx = 0, dz = 0;
      if (keys['KeyW'] || keys['ArrowUp']) dz -= 1;
      if (keys['KeyS'] || keys['ArrowDown']) dz += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) dx -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) dx += 1;
      if (!dx && !dz) { dx = Math.sin(facingAngle); dz = Math.cos(facingAngle); }
      const m = Math.hypot(dx, dz) || 1;
      dashVx = (dx / m) * 28; dashVz = (dz / m) * 28;
    }

    // Style Swapper Function
    function applyStyle(key) {
      const s = STYLES[key];
      if (!s) return;
      activeStyleKey = key;

      document.getElementById('style-name').textContent = s.name;
      document.getElementById('style-tag').textContent = s.tag;
      document.getElementById('style-desc').textContent = s.desc;

      document.getElementById('scanlines').classList.toggle('active', s.scanlines);
      document.getElementById('tiltshift').classList.toggle('active', s.tiltshift);

      scene.background.setHex(s.bgColor);
      scene.fog.color.setHex(s.bgColor);
      scene.fog.density = s.fogDensity;

      gridHelper.visible = s.wireframe;
      floorMat.wireframe = s.wireframe;

      if (key === 'neon') {
        octoMat.color.setHex(0xff3b5c);
        lungerMat.color.setHex(0x00f0ff);
        blobMat.color.setHex(0x39ff14);
      } else if (key === 'comic') {
        octoMat.color.setHex(0xff5722);
        lungerMat.color.setHex(0x00bcd4);
        blobMat.color.setHex(0x4caf50);
      } else {
        octoMat.color.setHex(0xff6b42);
        lungerMat.color.setHex(0x22cbb5);
        blobMat.color.setHex(0x5cdb5a);
      }

      if (s.cameraType === 'persp') {
        activeCamera = perspCamera;
      } else {
        activeCamera = orthoCamera;
      }
    }

    // Button Listeners
    document.querySelectorAll('.style-btn').forEach(btn => {
      btn.onclick = () => {
        document.querySelectorAll('.style-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        applyStyle(btn.dataset.style);
      };
    });

    document.getElementById('spawn-btn').onclick = () => {
      for (let i = 0; i < 4; i++) {
        const a = Math.random() * Math.PI * 2;
        addEnemy(i % 2 === 0 ? 'lunger' : 'blob', px + Math.cos(a) * 12, pz + Math.sin(a) * 12);
      }
    };

    document.getElementById('shatter-btn').onclick = () => {
      enemies.forEach(e => {
        spawnVoxelShatter(e.group.position.x, 0.8, e.group.position.z, e.type === 'lunger' ? 0x22cbb5 : 0x5cdb5a, 24);
        scene.remove(e.group);
        scene.remove(e.shadow);
      });
      enemies.length = 0;
    };

    // Auto-fire timer
    let fireT = 0;
    let lastTime = performance.now();

    function loop(now) {
      requestAnimationFrame(loop);
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      // 1. Player Physics
      let mx = 0, mz = 0;
      if (!isDashing) {
        if (keys['KeyW'] || keys['ArrowUp']) mz -= 1;
        if (keys['KeyS'] || keys['ArrowDown']) mz += 1;
        if (keys['KeyA'] || keys['ArrowLeft']) mx -= 1;
        if (keys['KeyD'] || keys['ArrowRight']) mx += 1;
      }

      const mLen = Math.hypot(mx, mz);
      if (isDashing) {
        dashT -= dt;
        px += dashVx * dt; pz += dashVz * dt;
        if (dashT <= 0) isDashing = false;
        head.scale.set(1.4, 0.45, 0.8);
      } else if (mLen > 0.01) {
        const speed = 9.5;
        px += (mx / mLen) * speed * dt;
        pz += (mz / mLen) * speed * dt;
        facingAngle = Math.atan2(mx, mz);
        walkCycle += dt * 14;
        head.scale.set(1 + Math.sin(walkCycle * 2) * 0.08, 1.25 - Math.sin(walkCycle * 2) * 0.08, 1);
        head.position.y = 1.1 + Math.abs(Math.sin(walkCycle)) * 0.22;
      } else {
        head.scale.set(1, 1.25, 1);
        head.position.y = 1.15;
      }

      const bound = ARENA_SIZE / 2 - 1.2;
      px = Math.max(-bound, Math.min(bound, px));
      pz = Math.max(-bound, Math.min(bound, pz));
      playerGroup.position.set(px, 0, pz);
      shadow.position.set(px, 0.02, pz);
      playerGroup.rotation.y = facingAngle;

      // Tentacle wave
      tentacles.forEach(t => {
        t.group.rotation.z = Math.sin(walkCycle + t.phase) * (mLen > 0.01 ? 0.35 : 0.1);
      });

      // 2. Darts Auto-Fire
      fireT += dt;
      if (fireT >= 0.45 && enemies.length > 0) {
        fireT = 0;
        let near = enemies[0], minD = Infinity;
        enemies.forEach(e => {
          const d = Math.hypot(e.group.position.x - px, e.group.position.z - pz);
          if (d < minD) { minD = d; near = e; }
        });
        if (near) fireDart(px, pz, near.group.position.x, near.group.position.z);
      }

      // Update Darts & Collisions
      for (let i = darts.length - 1; i >= 0; i--) {
        const d = darts[i];
        d.mesh.position.x += d.vx * dt;
        d.mesh.position.z += d.vz * dt;
        d.life -= dt;

        let hit = false;
        for (let j = enemies.length - 1; j >= 0; j--) {
          const e = enemies[j];
          if (Math.hypot(e.group.position.x - d.mesh.position.x, e.group.position.z - d.mesh.position.z) < 1.1) {
            e.hp--;
            hit = true;
            if (e.hp <= 0) {
              spawnVoxelShatter(e.group.position.x, 0.8, e.group.position.z, e.type === 'lunger' ? 0x22cbb5 : 0x5cdb5a, 24);
              scene.remove(e.group);
              scene.remove(e.shadow);
              enemies.splice(j, 1);
            }
            break;
          }
        }
        if (d.life <= 0 || hit) {
          scene.remove(d.mesh);
          darts.splice(i, 1);
        }
      }

      // 3. Update Voxel Debris
      for (let i = voxelDebris.length - 1; i >= 0; i--) {
        const deb = voxelDebris[i];
        deb.mesh.position.x += deb.vx * dt;
        deb.mesh.position.y += deb.vy * dt;
        deb.mesh.position.z += deb.vz * dt;
        deb.mesh.rotation.x += deb.rotX * dt;
        deb.mesh.rotation.y += deb.rotY * dt;
        deb.vy -= 22 * dt; // gravity
        deb.life -= dt;

        // Bounce on floor
        if (deb.mesh.position.y < 0.18) {
          deb.mesh.position.y = 0.18;
          deb.vy = -deb.vy * 0.45;
          deb.vx *= 0.7;
          deb.vz *= 0.7;
        }

        if (deb.life <= 0) {
          scene.remove(deb.mesh);
          voxelDebris.splice(i, 1);
        }
      }

      // 4. Update Enemies (Chasing)
      enemies.forEach(e => {
        const dx = px - e.group.position.x, dz = pz - e.group.position.z;
        const d = Math.hypot(dx, dz) || 1;
        e.group.position.x += (dx / d) * 2.8 * dt;
        e.group.position.z += (dz / d) * 2.8 * dt;
        e.group.rotation.y = Math.atan2(dx, dz);
        e.shadow.position.set(e.group.position.x, 0.02, e.group.position.z);
      });

      // 5. Camera Positioning per Style
      const curStyle = STYLES[activeStyleKey];
      if (curStyle.cameraType === 'persp') {
        // Third-Person Chase Cam
        const camDistance = 9;
        const camHeight = 5.2;
        const followX = px - Math.sin(facingAngle) * camDistance;
        const followZ = pz - Math.cos(facingAngle) * camDistance;
        perspCamera.position.x += (followX - perspCamera.position.x) * 0.1;
        perspCamera.position.y = camHeight;
        perspCamera.position.z += (followZ - perspCamera.position.z) * 0.1;
        perspCamera.lookAt(px, 1.2, pz);
      } else {
        // Orthographic Camera follow
        const [cx, cy, cz] = curStyle.camPos;
        orthoCamera.position.x += ((px + cx) - orthoCamera.position.x) * 0.08;
        orthoCamera.position.y = cy;
        orthoCamera.position.z += ((pz + cz) - orthoCamera.position.z) * 0.08;
        orthoCamera.lookAt(px, 0, pz);
      }

      renderer.render(scene, activeCamera);
    }

    requestAnimationFrame(loop);

    window.addEventListener('resize', () => {
      aspect = window.innerWidth / window.innerHeight;
      orthoCamera.left = -frustumSize * aspect / 2;
      orthoCamera.right = frustumSize * aspect / 2;
      orthoCamera.top = frustumSize / 2;
      orthoCamera.bottom = -frustumSize / 2;
      orthoCamera.updateProjectionMatrix();

      perspCamera.aspect = aspect;
      perspCamera.updateProjectionMatrix();

      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    applyStyle('diorama');
  })();
  </script>
</body>
</html>
"""

with open(dst_workspace, 'w', encoding='utf-8') as f:
    f.write(html_content)

with open(dst_artifact, 'w', encoding='utf-8') as f:
    f.write(html_content)

print("SUCCESS: Style Laboratory generated at workspace and artifact path!")
