import os

src_file = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/deep-end-daily.html"
dst_workspace = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/deep-end-sandbox.html"
dst_artifact = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/deep-end-sandbox.html"

with open(src_file, 'r', encoding='utf-8') as f:
    src = f.read()

dev_styles = """
/* Developer Sandbox Styles */
body { max-width: 1300px; margin: 0 auto; padding: 12px; }
.dev-layout { display: flex; flex-direction: column; gap: 20px; }
@media (min-width: 960px) {
  .dev-layout { display: grid; grid-template-columns: 420px 1fr; gap: 24px; align-items: start; }
}
.dev-panel { background: #141c21; border: 2px solid #24323a; border-radius: 12px; padding: 18px; display: flex; flex-direction: column; gap: 16px; color: #e6ece9; }
.dev-header { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #24323a; padding-bottom: 12px; }
.dev-title { font-family: var(--display); font-size: 16px; color: var(--warm); font-weight: bold; }
.dev-subtitle { font-size: 11px; color: var(--muted); }

.dev-controls { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; background: #0c1114; padding: 12px; border-radius: 8px; border: 1px solid #24323a; }
.dev-btn { font-family: var(--display); font-size: 12px; padding: 8px 14px; border-radius: 4px; border: none; cursor: pointer; background: var(--warm); color: #1a0d06; font-weight: bold; transition: opacity .15s, transform .1s; }
.dev-btn:hover { opacity: .9; transform: translateY(-1px); }
.dev-btn.secondary { background: #1c272d; color: var(--fg); border: 1px solid #24323a; }
.dev-btn.secondary:hover { background: #26353d; }
.dev-btn.accent { background: #ffcf5a; color: #1a0d06; }
.dev-select { background: #1c272d; border: 1px solid #24323a; color: #e6ece9; padding: 6px 10px; border-radius: 4px; font-family: var(--body); font-size: 12px; }
.dev-check { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--muted); cursor: pointer; user-select: none; }
.dev-check input { cursor: pointer; accent-color: var(--warm); }

.presets-container { display: flex; flex-direction: column; gap: 6px; }
.section-label { font-family: var(--display); font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: var(--muted); }
.preset-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.preset-chip { font-family: var(--display); font-size: 10px; background: #1c272d; border: 1px solid #24323a; color: #cdd6d4; padding: 4px 8px; border-radius: 4px; cursor: pointer; transition: all .15s; }
.preset-chip:hover { border-color: var(--warm); color: var(--warm); background: #223038; }

.synergies-box { background: #0c1114; border: 1px solid #24323a; border-radius: 8px; padding: 12px; display: flex; flex-direction: column; gap: 8px; }
.synergy-pills { display: flex; flex-wrap: wrap; gap: 6px; min-height: 28px; }
.syn-pill { font-family: var(--display); font-size: 10px; padding: 3px 8px; border-radius: 4px; font-weight: bold; display: inline-flex; align-items: center; gap: 4px; }
.syn-pill.reaction { background: rgba(255,122,69,0.25); border: 1px solid var(--warm); color: var(--warm); box-shadow: 0 0 8px rgba(255,122,69,0.3); }
.syn-pill.transform { background: rgba(92,207,90,0.25); border: 1px solid var(--cool); color: var(--cool); box-shadow: 0 0 8px rgba(92,207,90,0.3); }
.syn-pill.abyss { background: rgba(181,140,255,0.25); border: 1px solid var(--t-abyss); color: var(--t-abyss); box-shadow: 0 0 8px rgba(181,140,255,0.3); }
.no-syn { font-size: 11px; color: var(--muted); font-style: italic; }

.catalog-container { display: flex; flex-direction: column; gap: 10px; }
.catalog-groups { display: flex; flex-direction: column; gap: 14px; max-height: 480px; overflow-y: auto; padding-right: 4px; overscroll-behavior: contain; }
.group-title { font-family: var(--display); font-size: 11px; color: var(--muted); letter-spacing: 1px; text-transform: uppercase; margin-bottom: 6px; display: flex; justify-content: space-between; }
.serum-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 8px; }
.s-card { background: #10161a; border: 1px solid #24323a; border-radius: 6px; padding: 8px; cursor: pointer; transition: all .15s; display: flex; flex-direction: column; gap: 3px; position: relative; user-select: none; }
.s-card:hover { background: #172026; border-color: #3b505c; }
.s-card.selected { background: #1c272f; border-color: var(--card-tier-color, var(--warm)); box-shadow: 0 0 6px rgba(255,122,69,0.25); }
.s-card .s-top { display: flex; justify-content: space-between; align-items: center; }
.s-card .s-name { font-family: var(--display); font-size: 11px; font-weight: bold; color: #fff; }
.s-card.selected .s-name { color: var(--card-tier-color, var(--warm)); }
.s-card .s-check { width: 14px; height: 14px; border-radius: 3px; border: 1px solid #3b505c; display: flex; align-items: center; justify-content: center; font-size: 9px; font-weight: bold; }
.s-card.selected .s-check { background: var(--card-tier-color, var(--warm)); border-color: var(--card-tier-color, var(--warm)); color: #10161a; }
.s-card .s-label { font-size: 10px; color: #c3d8d4; line-height: 1.3; }
.s-card .s-line { font-size: 9px; color: var(--muted); font-style: italic; }

.details-box { border-top: 1px solid #24323a; padding-top: 12px; }
.details-summary { font-family: var(--display); font-size: 11px; color: var(--muted); cursor: pointer; }
.details-content { font-size: 11px; color: var(--fg); line-height: 1.6; margin-top: 8px; }
"""

# Replace title
src = src.replace("<title>Off the Deep End Daily</title>", "<title>Off the Deep End — Dev Lab & Sandbox</title>")

# Insert styles before </style>
src = src.replace("</style>", dev_styles + "\n</style>")

# Replace <div class="wrap"> with <div class="dev-layout"><div class="wrap">
src = src.replace('<div class="wrap">', '<div class="dev-layout">\n  <div class="wrap">')

dev_panel_html = """
  <!-- Developer Workbench Panel -->
  <div class="dev-panel" id="devPanel">
    <div class="dev-header">
      <div>
        <div class="dev-title">🧪 DEV LAB & SYNERGY SANDBOX</div>
        <div class="dev-subtitle">Build any custom loadout · Test all 12 Pair Reactions & 4 Transformations</div>
      </div>
      <button class="dev-btn secondary" id="devResetBtn" style="font-size:10px;padding:4px 8px;">Reset All</button>
    </div>

    <!-- Active Build Controls -->
    <div class="dev-controls">
      <button class="dev-btn" id="devLaunchBtn">▶ PLAY BUILD</button>
      <select class="dev-select" id="devFloorSelect">
        <option value="1">Floor 1 (Intro)</option>
        <option value="2">Floor 2 (Mid-Sinking)</option>
        <option value="3">Floor 3 (Endless/Abyss)</option>
      </select>
      <label class="dev-check">
        <input type="checkbox" id="devGodMode" checked>
        <span>God Mode (Infinite HP)</span>
      </label>
      <label class="dev-check">
        <input type="checkbox" id="devInfiniteTime">
        <span>Infinite Timer</span>
      </label>
      <button class="dev-btn secondary" id="devSpawnBtn" style="margin-left:auto;">+15 Enemies</button>
    </div>

    <!-- Active Synergies & Transformations -->
    <div class="synergies-box">
      <div class="section-label" style="display:flex;justify-content:space-between;">
        <span>Active Synergies & Transformations</span>
        <span id="devSelectedCount" style="color:var(--warm);">0 selected</span>
      </div>
      <div class="synergy-pills" id="devSynergyPills">
        <span class="no-syn">Select serums below to activate set forms and reactions...</span>
      </div>
    </div>

    <!-- Quick Synergy Presets -->
    <div class="presets-container">
      <div class="section-label">⚡ One-Click Synergy Presets</div>
      <div class="preset-chips">
        <button class="preset-chip" data-preset="octopus">🐙 Full Octopus (Cephalopod)</button>
        <button class="preset-chip" data-preset="bomb">💣 Walking Bomb (Volatile)</button>
        <button class="preset-chip" data-preset="pinball">🎾 Pinball Storm (Rubber)</button>
        <button class="preset-chip" data-preset="lightning">⚡ Lightning Rod (Static)</button>
        <button class="preset-chip" data-preset="clones">👾 Clone Army (Echo + Afterimage)</button>
        <button class="preset-chip" data-preset="void">🌪️ Ink Vortex (Black Hole)</button>
        <button class="preset-chip" data-preset="toxic">☠️ Toxic Rot (Poison Spores)</button>
        <button class="preset-chip" data-preset="glass">💥 Glass Cannon (Triple Dmg)</button>
      </div>
    </div>

    <!-- Full Serum Catalog (Grouped) -->
    <div class="catalog-container">
      <div class="section-label">🧬 Serums Catalog (Click to Toggle)</div>
      <div class="catalog-groups" id="devCatalog">
        <!-- Rendered by JavaScript -->
      </div>
    </div>

    <!-- Synergies Encyclopedia Reference -->
    <details class="details-box">
      <summary class="details-summary">📖 Full Synergies & Reactions Encyclopedia</summary>
      <div class="details-content">
        <strong style="color:var(--cool);">4 Set Transformations (3 matching):</strong>
        <ul style="margin:4px 0 10px 18px;">
          <li><b>Cephalopod:</b> FULL OCTOPUS (Eight arms. Zero enthusiasm.)</li>
          <li><b>Volatile:</b> WALKING BOMB (I am the problem now.)</li>
          <li><b>Rubber:</b> PINBALL (Everything bounces. Including me.)</li>
          <li><b>Static:</b> LIGHTNING ROD (My hair would stand up. If I had hair.)</li>
        </ul>
        <strong style="color:var(--warm);">12 Named Pair Reactions:</strong>
        <ul style="margin:4px 0 0 18px;">
          <li><b>CHAIN REACTION:</b> Volatile Plasma + Fission (explosions split & cascade)</li>
          <li><b>ECHO CHAMBER:</b> Rubber Membrane + Sonar Ping (shockwaves echo off walls)</li>
          <li><b>PINBALL MADNESS:</b> Rubber Membrane + Ricochet Neurons (bouncing multiplier)</li>
          <li><b>TOXIC INK:</b> Ink Sacs + Necrotic Tip (contagious blinding acid)</li>
          <li><b>STORM DANCE:</b> Static Buildup + Twitch Reflex (continuous lightning dashing)</li>
          <li><b>ROT GARDEN:</b> Spore Pod + Necrotic Tip (festering spore colony)</li>
          <li><b>BUBBLE STORM:</b> Hiccups + Sonar Ping (exploding acoustic bubbles)</li>
          <li><b>LIVE WIRE:</b> Spare Arm + Static Buildup (electrified tentacle slaps)</li>
          <li><b>INK BOMB:</b> Ink Sacs + Volatile Plasma (detonating ink clouds)</li>
          <li><b>SHRAPNEL DRILL:</b> Suction Cups + Split Tip (stuck enemies get drilled)</li>
          <li><b>CLONE ARMY:</b> Afterimage + Hollow Echo (double gunner clone swarm)</li>
          <li><b>INK VORTEX:</b> Pocket Void + Ink Sacs (black hole sucks in ink storm)</li>
        </ul>
      </div>
    </details>

  </div>
</div> <!-- end dev-layout -->
"""

# Insert dev panel
src = src.replace(
    '  <div class="hint">Move: WASD or arrows, or drag anywhere. Dash: Space or the Dash button. Dashing makes you briefly untouchable.</div>\n</div>',
    '  <div class="hint">Move: WASD or arrows, or drag anywhere. Dash: Space or the Dash button. Dashing makes you briefly untouchable.</div>\n</div>\n' + dev_panel_html
)

# 1. Update loop hooks for God Mode & Infinite Time
update_hook = """
    if(window.devGodMode && typeof P !== 'undefined' && P) P.hp = P.max;
    if(window.devInfiniteTime && state === 'play') ft = Math.min(ft, 35);
    if(state=='play'){
"""
src = src.replace("    if(state=='play'){", update_hook, 1)

# 2. Modify SKEY to avoid localStorage collision with daily run
src = src.replace("const SKEY='otde-daily-v3-'+KEY;", "const SKEY='otde-sandbox-v1';")

# 3. Replace end of script with dev launch logic and UI initialization
old_end = """reset();
const prior=loadResult();
if(prior)showResult(prior,true);else showTitle();
draw();
requestAnimationFrame(frame);
})();
</script>"""

new_end = """
// Expose global developer launch function
window.devLaunchBuild = (ids, f = 1) => {
  audio();
  if (AC && AC.state === 'suspended') AC.resume();
  reset();
  floor = f;
  ids.forEach(id => {
    if (BYID[id]) pickSerum(BYID[id]);
  });
  if (inj) inj.t = inj.len;
  ov.hidden = true;
  previews = [];
  startFloor();
  if (cv) cv.focus();
  return Object.keys(forms);
};

window.devSpawnEnemies = (count = 15) => {
  if (state !== 'play') return;
  const ts = ['blob', 'runner', 'drone', 'crew'];
  for (let i = 0; i < count; i++) {
    const t = ts[Math.floor(Math.random() * ts.length)];
    spawnEnemy(t);
  }
};

window.__build = window.devLaunchBuild;

reset();
showTitle();
draw();
requestAnimationFrame(frame);

// ---------- Dev Sandbox Controller Logic ----------
(function initDevUI() {
  const selected = new Set(['ink', 'tentacle', 'suction']);
  const floorSel = $('devFloorSelect');
  const godChk = $('devGodMode');
  const infChk = $('devInfiniteTime');
  const launchBtn = $('devLaunchBtn');
  const resetBtn = $('devResetBtn');
  const spawnBtn = $('devSpawnBtn');
  const pillsBox = $('devSynergyPills');
  const countBox = $('devSelectedCount');
  const catalogBox = $('devCatalog');

  window.devGodMode = godChk ? godChk.checked : true;
  window.devInfiniteTime = infChk ? infChk.checked : false;

  if (godChk) godChk.onchange = () => { window.devGodMode = godChk.checked; };
  if (infChk) infChk.onchange = () => { window.devInfiniteTime = infChk.checked; };

  const PRESETS = {
    octopus: ['ink', 'tentacle', 'suction', 'camo'],
    bomb: ['plasma', 'fission', 'hiccups'],
    pinball: ['rubber', 'ricochet', 'sonar'],
    lightning: ['static', 'twitch', 'afterimage'],
    clones: ['afterimage', 'echo', 'split'],
    void: ['gravity', 'ink', 'necrotic'],
    toxic: ['spore', 'necrotic', 'fork'],
    glass: ['glass', 'fork', 'ricochet', 'plasma']
  };

  document.querySelectorAll('.preset-chip').forEach(btn => {
    btn.onclick = () => {
      const p = btn.dataset.preset;
      if (PRESETS[p]) {
        selected.clear();
        PRESETS[p].forEach(id => selected.add(id));
        updateUI();
        launchBuild();
      }
    };
  });

  if (resetBtn) {
    resetBtn.onclick = () => {
      selected.clear();
      updateUI();
    };
  }

  if (spawnBtn) {
    spawnBtn.onclick = () => {
      window.devSpawnEnemies(15);
    };
  }

  if (launchBtn) {
    launchBtn.onclick = () => {
      launchBuild();
    };
  }

  function launchBuild() {
    const f = floorSel ? (parseInt(floorSel.value, 10) || 1) : 1;
    const ids = Array.from(selected);
    window.devLaunchBuild(ids, f);
  }

  // Render Catalog
  const GROUPS = [
    { title: '🦑 Cephalopod Set', set: 'ceph' },
    { title: '💣 Volatile Set', set: 'boom' },
    { title: '🎾 Rubber Set', set: 'rubber' },
    { title: '⚡ Static Set', set: 'zap' },
    { title: '🗡️ Standalone Weapons', filter: s => !s.set && s.tier === 'common' },
    { title: '⚠️ Cursed / Side Effects', filter: s => s.tier === 'side' },
    { title: '🌌 Abyssal Rule-Breakers', filter: s => s.tier === 'abyss' },
  ];

  if (catalogBox) {
    catalogBox.innerHTML = '';
    GROUPS.forEach(g => {
      const groupDiv = document.createElement('div');
      const titleDiv = document.createElement('div');
      titleDiv.className = 'group-title';
      titleDiv.textContent = g.title;
      groupDiv.appendChild(titleDiv);

      const grid = document.createElement('div');
      grid.className = 'serum-grid';

      const serums = g.set ? SERUMS.filter(s => s.set === g.set) : SERUMS.filter(g.filter);
      serums.forEach(s => {
        const card = document.createElement('div');
        card.className = 's-card';
        card.dataset.id = s.id;
        const tHex = TIERHEX[s.tier] || '#d9c7b0';
        card.style.setProperty('--card-tier-color', tHex);

        card.innerHTML = `
          <div class="s-top">
            <span class="s-name">${s.name}</span>
            <span class="s-check"></span>
          </div>
          <div class="s-label">${s.label}</div>
          <div class="s-line">"${s.line}"</div>
        `;

        card.onclick = () => {
          if (selected.has(s.id)) selected.delete(s.id);
          else selected.add(s.id);
          updateUI();
        };
        grid.appendChild(card);
      });

      groupDiv.appendChild(grid);
      catalogBox.appendChild(groupDiv);
    });
  }

  function updateUI() {
    if (countBox) countBox.textContent = `${selected.size} selected`;
    // Update card selection styles
    document.querySelectorAll('.s-card').forEach(card => {
      const id = card.dataset.id;
      const sel = selected.has(id);
      card.classList.toggle('selected', sel);
      const chk = card.querySelector('.s-check');
      if (chk) chk.textContent = sel ? '✓' : '';
    });

    // Check Set Transformations
    const pills = [];
    const setCounts = {};
    selected.forEach(id => {
      const s = BYID[id];
      if (s && s.set) setCounts[s.set] = (setCounts[s.set] || 0) + 1;
    });

    for (const [setKey, count] of Object.entries(setCounts)) {
      if (count >= 3 && SETS[setKey]) {
        pills.push({ type: 'transform', name: `FORM: ${SETS[setKey].form}`, icon: '✨' });
      }
    }

    // Check Pair Reactions
    for (const [rKey, r] of Object.entries(REACT)) {
      if (r.need.every(needId => selected.has(needId))) {
        pills.push({ type: 'reaction', name: r.name, icon: '💥' });
      }
    }

    // Check Abyss Serums
    selected.forEach(id => {
      const s = BYID[id];
      if (s && s.tier === 'abyss') {
        pills.push({ type: 'abyss', name: s.name, icon: '🌌' });
      }
    });

    if (pillsBox) {
      if (pills.length === 0) {
        pillsBox.innerHTML = '<span class="no-syn">Select serums to activate set forms and reactions...</span>';
      } else {
        pillsBox.innerHTML = pills.map(p => `
          <span class="syn-pill ${p.type}">${p.icon} ${p.name}</span>
        `).join('');
      }
    }
  }

  updateUI();
})();

})();
</script>"""

if old_end in src:
    src = src.replace(old_end, new_end)
else:
    print("WARNING: old_end marker not found!")

with open(dst_workspace, 'w', encoding='utf-8') as f:
    f.write(src)

with open(dst_artifact, 'w', encoding='utf-8') as f:
    f.write(src)

print("SUCCESS: re-generated deep-end-sandbox.html cleanly!")
