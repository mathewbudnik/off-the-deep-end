import os, sys, base64, json, shutil

ASSET_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab/assets"
DEST_HTML = "/Users/mathewbudnik/.gemini/antigravity/brain/3670f79d-3c89-49fe-829b-5a7c74bcd317/mythic_key_art_review.html"
DEST_IMG_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/3670f79d-3c89-49fe-829b-5a7c74bcd317/mythic_art"

os.makedirs(DEST_IMG_DIR, exist_ok=True)

ASSET_CATALOG = [
    # Category 1: Mathew's Revisions
    {
        "category": "User Revisions: Cyberpunk Rewind & Black Hole Burps",
        "id": "icon_rewind_rift",
        "title": "Futuristic Cyberpunk Rewind Rift Chronometer",
        "file": "icons/icon_rewind-rift.png",
        "fw": 32, "fh": 32, "frames": 1, "anchor": [16, 16], "fps": 1, "loop": False,
        "desc": "Octagonal titanium chassis, recessed dark OLED display with glowing amber tachymeter dial, holographic reverse chevrons, top crown, and fractured tachyon crystal core emitting leaking cyan particles. 100% binary alpha."
    },
    {
        "category": "User Revisions: Cyberpunk Rewind & Black Hole Burps",
        "id": "gut_vortex_s",
        "title": "Black Hole Burps · Small Singularity (Radius ≤ 60)",
        "file": "fx/gut_vortex_s.png",
        "fw": 96, "fh": 96, "frames": 8, "anchor": [48, 48], "fps": 12, "loop": True,
        "desc": "Initial accretion vortex covering low kill-count growth up to radius 60. Seamless 8-frame swirling accretion folds with orbiting mythic glints."
    },
    {
        "category": "User Revisions: Cyberpunk Rewind & Black Hole Burps",
        "id": "gut_vortex_m",
        "title": "Black Hole Burps · Medium Singularity (Radius 60–90)",
        "file": "fx/gut_vortex_m.png",
        "fw": 160, "fh": 160, "frames": 8, "anchor": [80, 80], "fps": 10, "loop": True,
        "desc": "Mid-tier event horizon. Deep ribbed muscular event-horizon folds plunging inward with high-velocity spiral shear."
    },
    {
        "category": "User Revisions: Cyberpunk Rewind & Black Hole Burps",
        "id": "gut_vortex_l",
        "title": "Black Hole Burps · Large Singularity (Radius 90–110+)",
        "file": "fx/gut_vortex_l.png",
        "fw": 224, "fh": 224, "frames": 8, "anchor": [112, 112], "fps": 8, "loop": True,
        "desc": "Max-tier massive singularity. Swallows room geometry with deep abyssal rift, gravitational lensing ring, and particle corona."
    },
    {
        "category": "User Revisions: Cyberpunk Rewind & Black Hole Burps",
        "id": "gut_vortex_open",
        "title": "Black Hole Burps · Opening Burst Tear",
        "file": "fx/gut_vortex_open.png",
        "fw": 80, "fh": 80, "frames": 5, "anchor": [40, 40], "fps": 15, "loop": False,
        "desc": "Kill-triggered cavitation breach tearing through the station floor, expanding into an event horizon."
    },
    {
        "category": "User Revisions: Cyberpunk Rewind & Black Hole Burps",
        "id": "gut_vortex_close",
        "title": "Black Hole Burps · Singularity Collapse & Burp Gas",
        "file": "fx/gut_vortex_close.png",
        "fw": 224, "fh": 224, "frames": 6, "anchor": [112, 112], "fps": 12, "loop": False,
        "desc": "Violent inward gravitational snap into oblivion, followed by a belch of deep purple abyssal gas."
    },
    {
        "category": "User Revisions: Cyberpunk Rewind & Black Hole Burps",
        "id": "vortex_held",
        "title": "Black Hole Burps · Spaghettified Held Foe",
        "file": "fx/vortex_held.png",
        "fw": 32, "fh": 32, "frames": 4, "anchor": [16, 16], "fps": 12, "loop": True,
        "desc": "Elongated gravitational tidal distortion streaks applied to enemies trapped inside the vortex suction field."
    },

    # Category 2: Immortal Meat Pact
    {
        "category": "Track A: Immortal Meat Pact (Fight For Your Life)",
        "id": "meat_frenzy",
        "title": "Meat Pact · Fight For Your Life Bio-Aura",
        "file": "vfx/meat_frenzy.png",
        "fw": 104, "fh": 104, "frames": 12, "anchor": [52, 52], "fps": 12, "loop": True,
        "desc": "Pulsing arterial bio-halo enveloping the diver while down. 1-second cadence matching the periodic heart regeneration tick."
    },
    {
        "category": "Track A: Immortal Meat Pact (Fight For Your Life)",
        "id": "frenzy_trigger",
        "title": "Meat Pact · Fatal Blow Bone & Heart Shatter",
        "file": "fx/frenzy_trigger.png",
        "fw": 160, "fh": 160, "frames": 8, "anchor": [80, 80], "fps": 16, "loop": False,
        "desc": "Expanding ribcage cage explosion that snaps open on zero-health strike, shattering calcified bone plates and heart crystals."
    },
    {
        "category": "Track A: Immortal Meat Pact (Fight For Your Life)",
        "id": "frenzy_heal",
        "title": "Meat Pact · Heart Pearls Revive",
        "file": "fx/frenzy_heal.png",
        "fw": 32, "fh": 32, "frames": 5, "anchor": [16, 16], "fps": 15, "loop": False,
        "desc": "Two glowing heart pearls rising into the diver's chest when a kill revives the diver."
    },
    {
        "category": "Track A: Immortal Meat Pact (Fight For Your Life)",
        "id": "frenzy_end",
        "title": "Meat Pact · Bio-Tendril Snap Expiration",
        "file": "fx/frenzy_end.png",
        "fw": 104, "fh": 104, "frames": 6, "anchor": [52, 52], "fps": 12, "loop": False,
        "desc": "Snap contraction when Fight For Your Life ends without a revival kill."
    },
    {
        "category": "Track A: Immortal Meat Pact (Fight For Your Life)",
        "id": "pact_pip",
        "title": "Meat Pact · HUD Death Prevention Pip Seals",
        "file": "ui/pact_pip.png",
        "fw": 12, "fh": 12, "frames": 2, "anchor": [6, 6], "fps": 4, "loop": False,
        "desc": "Frame 0: Full crimson bone seal. Frame 1: Shattered spent grey seal."
    },

    # Category 3: Bloodrush
    {
        "category": "Track A: Bloodrush (Predator Dash)",
        "id": "icon_bloodrush",
        "title": "Bloodrush · Flensing Blade Icon",
        "file": "icons/icon_bloodrush.png",
        "fw": 32, "fh": 32, "frames": 1, "anchor": [16, 16], "fps": 1, "loop": False,
        "desc": "Hooked flensing harvester blade mid-swipe with three trailing kinetic blood droplets."
    },
    {
        "category": "Track A: Bloodrush (Predator Dash)",
        "id": "rush_slash",
        "title": "Bloodrush · Crescent Predator Slash",
        "file": "fx/rush_slash.png",
        "fw": 64, "fh": 24, "frames": 4, "anchor": [32, 12], "fps": 20, "loop": False,
        "desc": "High-velocity tearing crescent cut along dash trajectory, decapitating and rupturing foes."
    },
    {
        "category": "Track A: Bloodrush (Predator Dash)",
        "id": "rush_refresh",
        "title": "Bloodrush · Dash Kill Refresh Burst",
        "file": "fx/rush_refresh.png",
        "fw": 64, "fh": 64, "frames": 5, "anchor": [32, 32], "fps": 20, "loop": False,
        "desc": "Radial blood-spark burst when a dash kill instantly resets the cooldown."
    },
    {
        "category": "Track A: Bloodrush (Predator Dash)",
        "id": "rush_ready",
        "title": "Bloodrush · Tension Charge Ready Halo",
        "file": "vfx/rush_ready.png",
        "fw": 104, "fh": 104, "frames": 6, "anchor": [52, 52], "fps": 12, "loop": True,
        "desc": "Crimson predatory pulse rings with converging inward directional chevrons indicating dash readiness."
    },
    {
        "category": "Track A: Bloodrush (Predator Dash)",
        "id": "rush_trail",
        "title": "Bloodrush · Crimson Afterimage Dash Streak",
        "file": "fx/rush_trail.png",
        "fw": 48, "fh": 48, "frames": 4, "anchor": [24, 24], "fps": 20, "loop": True,
        "desc": "Ghostly crimson kinematic wake trail stretching behind the diver during hyper-speed dash."
    },

    # Category 4: Shadow Legion
    {
        "category": "Track A: Shadow Legion (Obsidian Clone Squad)",
        "id": "shadow_clone_idle",
        "title": "Shadow Legion · Obsidian Diver Clone Idle",
        "file": "hero/shadow_clone_idle.png",
        "fw": 64, "fh": 64, "frames": 6, "anchor": [32, 60], "fps": 8, "loop": True,
        "desc": "Obsidian tactical diver clone with cyan slit visor, holding Gun of the Day with billowing shadowy base."
    },
    {
        "category": "Track A: Shadow Legion (Obsidian Clone Squad)",
        "id": "shadow_clone_fire",
        "title": "Shadow Legion · Obsidian Diver Clone Fire Recoil",
        "file": "hero/shadow_clone_fire.png",
        "fw": 64, "fh": 64, "frames": 4, "anchor": [32, 60], "fps": 12, "loop": False,
        "desc": "Clone firing animation with weapon recoil, shoulder kickback, and muzzle cavitation discharge."
    },
    {
        "category": "Track A: Shadow Legion (Obsidian Clone Squad)",
        "id": "clone_rise",
        "title": "Shadow Legion · Deck Shadow Eruption Rise",
        "file": "fx/clone_rise.png",
        "fw": 48, "fh": 48, "frames": 5, "anchor": [24, 24], "fps": 12, "loop": False,
        "desc": "Dark ink fountain boiling up from the floor plates as the shadow decoy spawns."
    },
    {
        "category": "Track A: Shadow Legion (Obsidian Clone Squad)",
        "id": "clone_fade",
        "title": "Shadow Legion · Clone Vapor Dissolve",
        "file": "fx/clone_fade.png",
        "fw": 64, "fh": 64, "frames": 6, "anchor": [32, 60], "fps": 12, "loop": False,
        "desc": "Sublimation puff of purple void smoke as the decoy's duration expires."
    },

    # Category 5: Rewind Rift & Echo & Midas
    {
        "category": "Track A: Rewind Rift, Echo of Violence & Midas",
        "id": "rift_portal",
        "title": "Rewind Rift · Cyberpunk Tachymeter Rift Portal",
        "file": "fx/rift_portal.png",
        "fw": 48, "fh": 48, "frames": 8, "anchor": [24, 24], "fps": 10, "loop": True,
        "desc": "Counter-clockwise rotating chronometer portal ring with holographic tachymeter scale and swirling event horizon."
    },
    {
        "category": "Track A: Rewind Rift, Echo of Violence & Midas",
        "id": "rift_open",
        "title": "Rewind Rift · Temporal Rift Tear Open",
        "file": "fx/rift_open.png",
        "fw": 48, "fh": 48, "frames": 5, "anchor": [24, 24], "fps": 15, "loop": False,
        "desc": "Initial time-dilation burst fracturing local spacetime on rift placement."
    },
    {
        "category": "Track A: Rewind Rift, Echo of Violence & Midas",
        "id": "recall_ghost",
        "title": "Rewind Rift · Path Hologram Ghost Steps",
        "file": "fx/recall_ghost.png",
        "fw": 64, "fh": 64, "frames": 3, "anchor": [32, 60], "fps": 6, "loop": False,
        "desc": "Holographic historical diver echoes marking previous positions along the rewind path."
    },
    {
        "category": "Track A: Rewind Rift, Echo of Violence & Midas",
        "id": "recall_arrive",
        "title": "Rewind Rift · Recall Arrival Snap Flash",
        "file": "fx/recall_arrive.png",
        "fw": 64, "fh": 64, "frames": 6, "anchor": [32, 32], "fps": 17, "loop": False,
        "desc": "Violent temporal shockwave as the diver snaps back into past coordinates, displacing local water."
    },
    {
        "category": "Track A: Rewind Rift, Echo of Violence & Midas",
        "id": "recall_cut",
        "title": "Rewind Rift · Timeline Cross Slash",
        "file": "fx/recall_cut.png",
        "fw": 32, "fh": 32, "frames": 4, "anchor": [16, 16], "fps": 20, "loop": False,
        "desc": "Temporal razor slash along the recall vector dealing recall damage to intersected enemies."
    },
    {
        "category": "Track A: Rewind Rift, Echo of Violence & Midas",
        "id": "echo_trail",
        "title": "Echo of Violence · Ghost Kinetic Dart",
        "file": "fx/echo_trail.png",
        "fw": 16, "fh": 8, "frames": 3, "anchor": [12, 4], "fps": 20, "loop": True,
        "desc": "Phantom delayed bullet streaking through the water behind the primary shot."
    },
    {
        "category": "Track A: Rewind Rift, Echo of Violence & Midas",
        "id": "echo_hit",
        "title": "Echo of Violence · Secondary Shockwave Hit",
        "file": "fx/echo_hit.png",
        "fw": 32, "fh": 32, "frames": 5, "anchor": [16, 16], "fps": 20, "loop": False,
        "desc": "Second-hit cavitation pop discharging when the echo impacts the target."
    },
    {
        "category": "Track A: Rewind Rift, Echo of Violence & Midas",
        "id": "midas_burst",
        "title": "Midas Apocalypse · Molten Gold Shockwave",
        "file": "fx/midas_burst.png",
        "fw": 104, "fh": 104, "frames": 6, "anchor": [52, 52], "fps": 12, "loop": False,
        "desc": "Expanding aureate shockwave transmuting enemy viscera into golden slurry."
    },
    {
        "category": "Track A: Rewind Rift, Echo of Violence & Midas",
        "id": "midas_coin",
        "title": "Midas Apocalypse · 3D Spinning Gold Doubloon",
        "file": "fx/midas_coin.png",
        "fw": 16, "fh": 16, "frames": 6, "anchor": [8, 8], "fps": 12, "loop": False,
        "desc": "3D tumbling golden coin springing outward from transmuting kills."
    }
]

# Read assets into base64 and copy to brain directory
embedded_data = {}
for item in ASSET_CATALOG:
    src_path = os.path.join(ASSET_ROOT, item["file"])
    with open(src_path, "rb") as f:
        raw = f.read()
    b64 = base64.b64encode(raw).decode('ascii')
    item["data_uri"] = f"data:image/png;base64,{b64}"
    embedded_data[item["id"]] = item["data_uri"]
    
    # Also save clean PNG copy to DEST_IMG_DIR
    flat_name = item["file"].replace("/", "__")
    dest_copy = os.path.join(DEST_IMG_DIR, flat_name)
    shutil.copyfile(src_path, dest_copy)
    item["flat_name"] = flat_name

print(f"Loaded and encoded {len(ASSET_CATALOG)} assets as base64.")

# Generate HTML
html = []
html.append("""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Into the Deep · Mythics & Prismatic Suite (Track A Complete)</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: #0B0A1F;
      color: #F4F1E8;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, monospace;
      padding: 24px;
      line-height: 1.5;
    }
    header {
      border-bottom: 2px solid #232055;
      padding-bottom: 16px;
      margin-bottom: 24px;
    }
    h1 {
      font-size: 26px;
      color: #7CF5D0;
      letter-spacing: 0.05em;
    }
    .subtitle {
      font-size: 14px;
      color: #9C93B5;
      margin-top: 4px;
    }
    .global-toolbar {
      background: #15133A;
      border: 1px solid #2F2B6B;
      border-radius: 8px;
      padding: 12px 18px;
      margin-bottom: 24px;
      display: flex;
      flex-wrap: wrap;
      gap: 16px;
      align-items: center;
    }
    .toolbar-group {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .toolbar-label {
      font-size: 12px;
      color: #A59DBF;
      text-transform: uppercase;
      font-weight: bold;
    }
    .btn {
      background: #232055;
      border: 1px solid #3EC1FF;
      color: #F4F1E8;
      padding: 4px 10px;
      border-radius: 4px;
      font-size: 12px;
      cursor: pointer;
      font-weight: 500;
      transition: all 0.15s;
    }
    .btn:hover {
      background: #3EC1FF;
      color: #07060F;
    }
    .btn.active {
      background: #7CF5D0;
      color: #07060F;
      font-weight: bold;
      border-color: #7CF5D0;
    }
    .badge {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: bold;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      margin-right: 6px;
    }
    .badge-art { background: #3EC1FF; color: #07060F; }
    .badge-clean { background: #5BE38A; color: #07060F; }
    .badge-mythic { background: #C084FC; color: #07060F; }
    .badge-rev { background: #FFB36B; color: #07060F; }
    
    .section-title {
      font-size: 20px;
      color: #FFB36B;
      margin: 32px 0 16px;
      border-left: 4px solid #FF8A1A;
      padding-left: 12px;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(480px, 1fr));
      gap: 24px;
      margin-bottom: 24px;
    }
    .card {
      background: #15133A;
      border: 2px solid #2F2B6B;
      border-radius: 8px;
      padding: 18px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      border-bottom: 1px solid #232055;
      padding-bottom: 8px;
    }
    .card-title {
      font-size: 16px;
      font-weight: bold;
      color: #FFE03A;
    }
    .card-meta {
      font-size: 12px;
      color: #7FE6FF;
      font-family: monospace;
    }
    .card-desc {
      font-size: 13px;
      color: #C3BEDB;
      line-height: 1.4;
    }
    .card-main-stage {
      display: flex;
      gap: 16px;
      align-items: flex-start;
      background: #0B0A1F;
      border: 1px solid #232055;
      border-radius: 6px;
      padding: 14px;
    }
    .anim-display {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      min-width: 140px;
    }
    .canvas-box {
      background: #15133A;
      border: 2px solid #3EC1FF;
      border-radius: 4px;
      padding: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
    }
    .bg-checker {
      background-image: linear-gradient(45deg, #1C1A42 25%, transparent 25%), 
                        linear-gradient(-45deg, #1C1A42 25%, transparent 25%), 
                        linear-gradient(45deg, transparent 75%, #1C1A42 75%), 
                        linear-gradient(-45deg, transparent 75%, #1C1A42 75%);
      background-size: 16px 16px;
      background-position: 0 0, 0 8px, 8px -8px, -8px 0px;
      background-color: #110F2B;
    }
    canvas {
      image-rendering: pixelated;
      image-rendering: crisp-edges;
      display: block;
    }
    .anim-controls {
      display: flex;
      gap: 6px;
      align-items: center;
    }
    .anim-btn {
      background: #232055;
      border: 1px solid #7FE6FF;
      color: #F4F1E8;
      border-radius: 3px;
      padding: 2px 6px;
      font-size: 11px;
      cursor: pointer;
    }
    .anim-btn:hover {
      background: #7FE6FF;
      color: #07060F;
    }
    .frame-indicator {
      font-size: 11px;
      color: #7FE6FF;
      font-family: monospace;
    }
    
    .filmstrip-box {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 6px;
      overflow-x: auto;
    }
    .filmstrip-label {
      font-size: 11px;
      text-transform: uppercase;
      font-weight: bold;
      color: #A59DBF;
    }
    .filmstrip-frames {
      display: flex;
      gap: 6px;
      overflow-x: auto;
      padding-bottom: 6px;
    }
    .frame-thumb {
      background: #110F2B;
      border: 1px solid #3E3875;
      border-radius: 4px;
      padding: 4px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
    }
    .frame-thumb-canvas {
      image-rendering: pixelated;
      image-rendering: crisp-edges;
    }
    .frame-num {
      font-size: 10px;
      color: #9C93B5;
      font-family: monospace;
    }
    .sheet-full-view {
      margin-top: 4px;
      background: #0B0A1F;
      border: 1px dashed #2F2B6B;
      border-radius: 4px;
      padding: 8px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .sheet-img-wrap {
      overflow-x: auto;
      padding: 4px 0;
    }
    .sheet-img-wrap img {
      image-rendering: pixelated;
      image-rendering: crisp-edges;
      max-height: 80px;
      display: block;
    }
  </style>
</head>
<body>

  <header>
    <h1>INTO THE DEEP · MYTHIC KEY ART & ANIMATIONS</h1>
    <div class="subtitle">
      <span class="badge badge-art">Art Certified</span>
      <span class="badge badge-clean">100% Clean Guardrails</span>
      <span class="badge badge-mythic">30 Track A Assets</span>
      <span class="badge badge-rev">Self-Contained Base64 Review Board</span>
      All assets embedded directly as Base64 data URIs — guaranteed immediate visual display across all browsers and webviews.
    </div>
  </header>

  <div class="global-toolbar">
    <div class="toolbar-group">
      <span class="toolbar-label">Global Playback:</span>
      <button class="btn active" id="btn_play_all" onclick="togglePlayAll(true)">▶ Play All</button>
      <button class="btn" id="btn_pause_all" onclick="togglePlayAll(false)">⏸ Pause All</button>
    </div>
    <div class="toolbar-group">
      <span class="toolbar-label">Speed:</span>
      <button class="btn" onclick="setSpeed(0.25)">0.25×</button>
      <button class="btn" onclick="setSpeed(0.5)">0.5×</button>
      <button class="btn active" id="btn_speed_1" onclick="setSpeed(1.0)">1.0×</button>
      <button class="btn" onclick="setSpeed(2.0)">2.0×</button>
    </div>
    <div class="toolbar-group">
      <span class="toolbar-label">Background:</span>
      <button class="btn active" id="btn_bg_checker" onclick="toggleBackground('checker')">Checker</button>
      <button class="btn" id="btn_bg_dark" onclick="toggleBackground('dark')">Dark Void</button>
    </div>
  </div>
""")

# Group assets by category
categories = {}
for item in ASSET_CATALOG:
    cat = item["category"]
    if cat not in categories:
        categories[cat] = []
    categories[cat].append(item)

for cat_name, items in categories.items():
    html.append(f'<div class="section-title">{cat_name}</div>')
    html.append('<div class="grid">')
    for it in items:
        cid = it["id"]
        fw, fh = it["fw"], it["fh"]
        frames = it["frames"]
        fps = it["fps"]
        loop = "true" if it["loop"] else "false"
        
        # Calculate optimal canvas display zoom
        display_scale = 1
        if max(fw, fh) <= 32:
            display_scale = 3
        elif max(fw, fh) <= 64:
            display_scale = 2
        elif max(fw, fh) <= 104:
            display_scale = 1.5
        else:
            display_scale = 1
        
        disp_w = int(fw * display_scale)
        disp_h = int(fh * display_scale)
        
        html.append(f"""
      <div class="card" id="card_{cid}">
        <div class="card-header">
          <span class="card-title">{it["title"]}</span>
          <span class="card-meta"><code>{it["file"]}</code> · {fw}×{fh} · {frames}f @ {fps}fps</span>
        </div>
        <div class="card-desc">
          {it["desc"]}
        </div>
        <div class="card-main-stage">
          <div class="anim-display">
            <div class="canvas-box bg-checker" id="box_{cid}">
              <canvas id="cv_{cid}" width="{disp_w}" height="{disp_h}"></canvas>
            </div>
            <div class="anim-controls">
              <button class="anim-btn" onclick="animControllers['{cid}'].togglePlay()">⏯</button>
              <button class="anim-btn" onclick="animControllers['{cid}'].prevFrame()">◀</button>
              <button class="anim-btn" onclick="animControllers['{cid}'].nextFrame()">▶</button>
              <span class="frame-indicator" id="fidx_{cid}">0 / {frames}</span>
            </div>
          </div>
          <div class="filmstrip-box">
            <div class="filmstrip-label">Frame Filmstrip ({frames} frames)</div>
            <div class="filmstrip-frames" id="strip_{cid}">
              <!-- Rendered via JS from embedded image -->
            </div>
          </div>
        </div>
        <div class="sheet-full-view">
          <span class="filmstrip-label">Full Spritesheet Raw (1×)</span>
          <div class="sheet-img-wrap">
            <img src="{it["data_uri"]}" alt="{it["title"]}">
          </div>
        </div>
      </div>
        """)
    html.append('</div>')

# Scripts
html.append(f"""
  <script>
    const ASSETS = {json.dumps(ASSET_CATALOG)};
    const animControllers = {{}};
    let globalSpeed = 1.0;
    let globalPlaying = true;

    function initReview() {{
      ASSETS.forEach(item => {{
        const cid = item.id;
        const img = new Image();
        img.src = item.data_uri;
        
        const cv = document.getElementById('cv_' + cid);
        const ctx = cv ? cv.getContext('2d') : null;
        if (ctx) {{
          ctx.imageSmoothingEnabled = false;
        }}
        const fidx = document.getElementById('fidx_' + cid);
        const strip = document.getElementById('strip_' + cid);
        
        let currentFrame = 0;
        let playing = true;
        let lastFrameTime = 0;
        
        img.onload = () => {{
          // 1. Build Filmstrip
          if (strip) {{
            strip.innerHTML = '';
            for (let i = 0; i < item.frames; i++) {{
              const thumbDiv = document.createElement('div');
              thumbDiv.className = 'frame-thumb';
              
              const tcv = document.createElement('canvas');
              const tScale = item.fw <= 32 ? 2 : (item.fw <= 64 ? 1.5 : 1);
              tcv.width = Math.round(item.fw * tScale);
              tcv.height = Math.round(item.fh * tScale);
              tcv.className = 'frame-thumb-canvas';
              const tctx = tcv.getContext('2d');
              tctx.imageSmoothingEnabled = false;
              tctx.drawImage(img, i * item.fw, 0, item.fw, item.fh, 0, 0, tcv.width, tcv.height);
              
              const lbl = document.createElement('span');
              lbl.className = 'frame-num';
              lbl.innerText = 'f' + i;
              
              thumbDiv.appendChild(tcv);
              thumbDiv.appendChild(lbl);
              strip.appendChild(thumbDiv);
            }}
          }}

          // 2. Animation loop controller
          function drawFrame(f) {{
            if (!ctx) return;
            ctx.clearRect(0, 0, cv.width, cv.height);
            ctx.drawImage(img, f * item.fw, 0, item.fw, item.fh, 0, 0, cv.width, cv.height);
            if (fidx) fidx.innerText = f + ' / ' + item.frames;
          }}

          drawFrame(0);

          function tick(now) {{
            if (playing && globalPlaying && item.frames > 1) {{
              const frameInterval = (1000 / item.fps) / globalSpeed;
              if (now - lastFrameTime >= frameInterval) {{
                currentFrame = (currentFrame + 1) % item.frames;
                drawFrame(currentFrame);
                lastFrameTime = now;
              }}
            }}
            requestAnimationFrame(tick);
          }}
          requestAnimationFrame(tick);

          animControllers[cid] = {{
            togglePlay: () => {{
              playing = !playing;
            }},
            setPlay: (p) => {{
              playing = p;
            }},
            nextFrame: () => {{
              playing = false;
              currentFrame = (currentFrame + 1) % item.frames;
              drawFrame(currentFrame);
            }},
            prevFrame: () => {{
              playing = false;
              currentFrame = (currentFrame - 1 + item.frames) % item.frames;
              drawFrame(currentFrame);
            }}
          }};
        }};
      }});
    }}

    function togglePlayAll(play) {{
      globalPlaying = play;
      document.getElementById('btn_play_all').classList.toggle('active', play);
      document.getElementById('btn_pause_all').classList.toggle('active', !play);
    }}

    function setSpeed(s) {{
      globalSpeed = s;
      document.querySelectorAll('.global-toolbar .btn').forEach(b => {{
        if (b.innerText === s + '×') b.classList.add('active');
        else if (b.innerText.endsWith('×')) b.classList.remove('active');
      }});
    }}

    function toggleBackground(mode) {{
      const boxes = document.querySelectorAll('.canvas-box');
      boxes.forEach(b => {{
        if (mode === 'checker') {{
          b.classList.add('bg-checker');
          b.style.backgroundColor = '';
        }} else {{
          b.classList.remove('bg-checker');
          b.style.backgroundColor = '#07060F';
        }}
      }});
      document.getElementById('btn_bg_checker').classList.toggle('active', mode === 'checker');
      document.getElementById('btn_bg_dark').classList.toggle('active', mode === 'dark');
    }}

    window.addEventListener('DOMContentLoaded', initReview);
  </script>
</body>
</html>
""")

with open(DEST_HTML, "w", encoding="utf-8") as f:
    f.write("".join(html))

print(f"Successfully generated self-contained review artifact at: {DEST_HTML} ({len(''.join(html))} bytes)")
