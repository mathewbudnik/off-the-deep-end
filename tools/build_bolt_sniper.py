#!/usr/bin/env python3
"""
tools/build_bolt_sniper.py
Authentic 16-Bit Pixel Art DSR-50 Bullpup Sniper Rifle Suite
Author: Antigravity / Gemini for Mathew Budnik (Into the Deep)

Implements the complete bolt-action sniper rifle weapon system:
1. hero/hero_weapon_bolt_sniper.png: 64x24 canvas, 5 frames, anchor [14, 14], muzzle [60, 10]
   - Frame 0: Rest (battery locked, brass handle down)
   - Frame 1: Bolt Lift (anticipation, handle rotated vertical)
   - Frame 2: Bolt Pull Back & Casing Ejection (spent brass tumbling with white gleam)
   - Frame 3: Bolt Push Forward (chambering heavy AP sabot round)
   - Frame 4: Bolt Lock (cammed down into battery lock)
2. hero/shot_bolt_sniper.png: 16x6 canvas, 2 frames @ 16 fps, anchor [8, 3]
   - Heavy AP sabot tungsten penetrator with pale tracer and mint hydrodynamic halo
3. fx/sniper_impact.png: 32x32 canvas, 5 frames @ 20 fps, anchor [16, 16]
   - White-hot kinetic penetration burst, expanding shock ring, and high-velocity spall
4. hero/hero_menu_pose_sniper.png: 160x160 canvas, 1 frame, anchor [80, 150]
   - HD Chibi Spartan Diver holding the DSR-50 in briefing stance with gloved mint gauntlets
5. hero/hero_s0_stand_sniper.png: 80x80 canvas, 4 frames @ 4 fps, anchor [40, 76]
   - Diver standing at ready with DSR-50, muzzle tip at STAND_MUZZLE [64, 48]
"""

import os
import sys
import json
import math
from PIL import Image, ImageDraw

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
ASSETS_DIR = os.path.join(PROJECT_DIR, "assets")
HERO_DIR = os.path.join(ASSETS_DIR, "hero")
FX_DIR = os.path.join(ASSETS_DIR, "fx")
REVIEW_DIR = os.path.join(ASSETS_DIR, "hero_review")
BRAIN_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/3670f79d-3c89-49fe-829b-5a7c74bcd317"
MANIFEST_PATH = os.path.join(ASSETS_DIR, "manifest.json")

os.makedirs(HERO_DIR, exist_ok=True)
os.makedirs(FX_DIR, exist_ok=True)
os.makedirs(REVIEW_DIR, exist_ok=True)
os.makedirs(BRAIN_DIR, exist_ok=True)

# -------------------------------------------------------------------------
# PALETTE DEFINITION (DOSE Bible §10 & Art Brief §1)
# -------------------------------------------------------------------------
INK         = (11, 10, 31, 255)     # #0B0A1F 1px unbroken silhouette ink
GUN_DARK    = (15, 23, 42, 255)     # #0F172A Deep receiver shadow / core
GUN_MID     = (30, 41, 59, 255)     # #1E293B Primary gunmetal navy
GUN_LIGHT   = (51, 65, 85, 255)     # #334155 Mid tone steel body
STEEL_DARK  = (71, 85, 105, 255)    # #475569 Shadow accents / monopod / ports
STEEL_MID   = (100, 116, 139, 255)  # #64748B Mechanical steel
STEEL_LIGHT = (148, 163, 184, 255)  # #94A3B8 Highlight edges / top rail
STEEL_GLINT = (226, 232, 240, 255)  # #E2E8F0 Specular glints
WHITE_HOT   = (255, 255, 255, 255)  # #FFFFFF White-hot core flash / lens glint
TRACER_PALE = (242, 247, 240, 255)  # #F2F7F0 Pale tracer round
MINT_ACCENT = (124, 245, 208, 255)  # #7CF5D0 Diver suit containment accent
MINT_GLINT  = (217, 255, 243, 255)  # #D9FFF3 Mint scope reflection
BRASS_DARK  = (217, 119, 6, 255)    # #D97706 Bolt handle shadow
BRASS_MID   = (251, 191, 36, 255)   # #FBBF24 Bolt handle / brass cartridge
BRASS_LIGHT = (253, 230, 138, 255)  # #FDE68A Bolt handle highlight
BLOOD_ORANGE= (255, 92, 0, 255)     # Visor glint
LAVENDER_MID= (139, 126, 189, 255)  # Tank lavender

def enforce_binary_alpha(im):
    out = im.convert("RGBA")
    pix = out.load()
    w, h = out.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = pix[x, y]
            pix[x, y] = (0, 0, 0, 0) if a < 128 else (r, g, b, 255)
    return out

def save_and_mirror(im, dest_rel_path):
    clean = enforce_binary_alpha(im)
    target_path = os.path.join(ASSETS_DIR, dest_rel_path)
    os.makedirs(os.path.dirname(target_path), exist_ok=True)
    clean.save(target_path)
    
    # Also copy to brain directory for artifact review
    filename = os.path.basename(dest_rel_path)
    brain_path = os.path.join(BRAIN_DIR, filename)
    clean.save(brain_path)
    print(f"  [SAVED] {dest_rel_path} -> ({clean.width}x{clean.height})")
    return clean

# -------------------------------------------------------------------------
# 1. DSR-50 SNIPER RIFLE SPRITE GENERATION (hero_weapon_bolt_sniper.png)
# -------------------------------------------------------------------------
def render_dsr50_frame(bolt_state='rest'):
    """
    Renders one 64x24 frame of the Black Ops 2 DSR-50 bullpup sniper rifle.
    Anchor at grip [14, 14], muzzle bore tip at [60, 10].
    """
    im = Image.new("RGBA", (64, 24), (0, 0, 0, 0))
    pix = im.load()

    # --- 1. BUTTSTOCK & MONOPOD (x: 0..6, y: 6..20) ---
    # Rubber recoil butt pad (x: 0..1, y: 9..19)
    for y in range(9, 20):
        pix[0, y] = INK
        pix[1, y] = GUN_DARK
    # Adjustable cheek rest riser (x: 2..5, y: 6..7)
    for x in range(2, 6):
        pix[x, 6] = INK
        pix[x, 7] = STEEL_DARK
    # Skeletal stock body (x: 2..6, y: 8..17)
    for y in range(8, 17):
        for x in range(2, 6):
            pix[x, y] = GUN_MID
    for x in range(2, 6):
        pix[x, 8] = STEEL_LIGHT # top bevel
    # Rear monopod benchrest leg (x: 1..2, y: 17..20)
    pix[1, 19] = STEEL_DARK
    pix[1, 20] = INK
    pix[2, 19] = INK

    # --- 2. REAR BULLPUP FEEDING MAGAZINE (x: 6..10, y: 13..18) ---
    for y in range(13, 18):
        for x in range(6, 11):
            pix[x, y] = GUN_DARK
    for y in range(14, 17):
        pix[7, y] = STEEL_DARK
        pix[9, y] = STEEL_DARK
    for x in range(6, 11):
        pix[x, 17] = INK

    # --- 3. RECEIVER & ACTION (x: 6..16, y: 8..13) ---
    for y in range(8, 14):
        for x in range(6, 17):
            pix[x, y] = GUN_MID
    for x in range(6, 17):
        pix[x, 8] = STEEL_LIGHT
    pix[11, 13] = INK
    pix[12, 13] = INK

    # --- 4. PISTOL GRIP & TRIGGER GUARD (anchor [14, 14]) ---
    for y in range(13, 20):
        pix[13, y] = GUN_DARK
        pix[14, y] = GUN_MID
        pix[15, y] = GUN_MID
    pix[13, 19] = INK
    pix[14, 19] = INK
    pix[15, 19] = INK
    pix[16, 14] = STEEL_LIGHT # beaver tail
    # Trigger guard & match trigger
    pix[17, 14] = INK
    pix[18, 14] = INK
    pix[19, 14] = INK
    pix[20, 13] = INK
    pix[18, 13] = STEEL_LIGHT # trigger blade

    # --- 5. FORWARD SPARE MAGAZINE HOLDER (x: 21..25, y: 13..17) ---
    # Signature Black Ops 2 DSR-50 feature!
    for y in range(13, 17):
        for x in range(21, 26):
            pix[x, y] = GUN_DARK
    pix[22, 14] = STEEL_DARK
    pix[24, 14] = STEEL_DARK
    for x in range(21, 26):
        pix[x, 16] = INK

    # --- 6. VENTILATED HANDGUARD & HEAT SHIELD (x: 17..42, y: 8..13) ---
    for y in range(8, 13):
        for x in range(17, 43):
            pix[x, y] = GUN_MID
    for x in range(17, 43):
        pix[x, 8] = STEEL_LIGHT # top rail
    # Horizontal cooling vent ports
    for sx in [20, 24, 28, 32, 36, 40]:
        pix[sx, 10] = INK
        pix[sx + 1, 10] = INK
        pix[sx, 11] = GUN_DARK
        pix[sx + 1, 11] = GUN_DARK
    for x in range(26, 43):
        pix[x, 12] = STEEL_DARK
    # Diver mint containment accent rings
    pix[21, 9] = MINT_ACCENT
    pix[21, 10] = MINT_ACCENT
    pix[42, 9] = MINT_ACCENT
    pix[42, 10] = MINT_ACCENT

    # --- 7. FOLDED BIPOD (x: 33..41, y: 13..15) ---
    for x in range(33, 42):
        pix[x, 13] = STEEL_DARK
    pix[34, 14] = INK
    pix[38, 14] = INK
    pix[41, 14] = INK

    # --- 8. MATCH FLUTED BARREL (x: 43..54, y: 9..11) ---
    for x in range(43, 54):
        pix[x, 9] = STEEL_LIGHT
        pix[x, 10] = STEEL_MID
        pix[x, 11] = GUN_DARK
    for fx in [45, 48, 51]:
        pix[fx, 10] = INK # fluting channels

    # --- 9. TANK MUZZLE BRAKE (x: 54..61, y: 7..13) ---
    # Massive rectangular 3-chamber brake with side vents!
    for y in range(7, 14):
        for x in range(54, 62):
            pix[x, y] = GUN_DARK
    for x in range(54, 62):
        pix[x, 7] = STEEL_LIGHT
        pix[x, 13] = INK
    # 3 vertical exhaust ports
    for bx in [56, 58, 60]:
        for by in range(8, 13):
            pix[bx, by] = INK
    # Muzzle crown & bore hole tip at [60, 10]
    pix[61, 9] = STEEL_LIGHT
    pix[61, 10] = INK       # bore aperture
    pix[61, 11] = STEEL_DARK

    # --- 10. HIGH-POWER TACTICAL SCOPE (x: 25..47, y: 1..7) ---
    # Scope rail mounting rings
    pix[28, 6] = INK; pix[29, 6] = INK
    pix[28, 7] = STEEL_DARK; pix[29, 7] = STEEL_DARK
    pix[41, 6] = INK; pix[42, 6] = INK
    pix[41, 7] = STEEL_DARK; pix[42, 7] = STEEL_DARK
    # Main scope tube
    for y in range(3, 6):
        for x in range(27, 46):
            pix[x, y] = GUN_DARK
    for x in range(28, 45):
        pix[x, 3] = STEEL_LIGHT
    # Elevation turret on top
    pix[34, 1] = INK; pix[35, 1] = INK
    pix[34, 2] = STEEL_LIGHT; pix[35, 2] = STEEL_LIGHT
    # Front objective bell & sunshade (x: 44..47, y: 2..6)
    for y in range(2, 7):
        pix[44, y] = STEEL_LIGHT
        pix[45, y] = GUN_DARK
        pix[46, y] = GUN_DARK
        pix[47, y] = INK
    pix[45, 2] = MINT_ACCENT
    pix[45, 6] = MINT_ACCENT
    # Lens glint
    pix[46, 3] = MINT_GLINT
    pix[46, 4] = WHITE_HOT
    # Rear eyepiece (x: 25..27, y: 2..6)
    for y in range(2, 7):
        pix[25, y] = INK
        pix[26, y] = GUN_DARK
        pix[27, y] = STEEL_LIGHT
    pix[26, 2] = STEEL_LIGHT
    pix[26, 6] = INK

    # --- 11. 5-FRAME BOLT ACTION MECHANISM (x: 5..14, y: 5..12) ---
    if bolt_state == 'rest' or bolt_state == 'lock':
        # Ejection port closed with steel bolt sleeve
        for x in range(8, 13):
            pix[x, 9] = STEEL_MID
            pix[x, 10] = STEEL_DARK
        # Brass bolt handle locked down
        pix[9, 10] = BRASS_LIGHT
        pix[9, 11] = BRASS_MID
        pix[10, 11] = BRASS_DARK
        if bolt_state == 'lock':
            pix[9, 9] = STEEL_GLINT # lock settle flash

    elif bolt_state == 'lift':
        # Ejection port still closed, handle rotated up vertical
        for x in range(8, 13):
            pix[x, 9] = STEEL_MID
            pix[x, 10] = STEEL_DARK
        pix[9, 8] = BRASS_LIGHT
        pix[9, 7] = BRASS_MID
        pix[9, 6] = BRASS_LIGHT

    elif bolt_state == 'pull':
        # Bolt pulled rearward: dark ejection port open at x: 9..12
        for x in range(9, 13):
            pix[x, 9] = INK
            pix[x, 10] = INK
        # Bolt body drawn back to x: 5..8
        for x in range(5, 9):
            pix[x, 9] = STEEL_LIGHT
        # Bolt handle at rear
        pix[5, 8] = BRASS_LIGHT
        pix[5, 7] = BRASS_MID
        pix[5, 6] = BRASS_LIGHT
        # Ejected spent brass casing tumbling up and right!
        pix[13, 6] = BRASS_LIGHT
        pix[14, 5] = BRASS_MID
        pix[13, 5] = WHITE_HOT

    elif bolt_state == 'push':
        # Bolt pushing forward, feeding next heavy AP round
        for x in range(8, 13):
            pix[x, 9] = STEEL_LIGHT
            pix[x, 10] = STEEL_MID
        # Bolt handle at forward position, still up
        pix[9, 8] = BRASS_LIGHT
        pix[9, 7] = BRASS_MID
        pix[9, 6] = BRASS_LIGHT

    # --- 12. 1PX UNBROKEN INK OUTLINE PASS ---
    out = Image.new("RGBA", (64, 24), (0, 0, 0, 0))
    o_pix = out.load()
    for y in range(24):
        for x in range(64):
            if pix[x, y][3] > 0:
                o_pix[x, y] = pix[x, y]
            else:
                # Check 4-way neighbors for edge outline
                has_n = False
                for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < 64 and 0 <= ny < 24 and pix[nx, ny][3] > 0:
                        has_n = True
                        break
                if has_n:
                    o_pix[x, y] = INK

    return out

def build_weapon_sheet():
    print("\n--- 1. Building hero/hero_weapon_bolt_sniper.png (5 frames, 320x24) ---")
    states = ['rest', 'lift', 'pull', 'push', 'lock']
    frames = [render_dsr50_frame(s) for s in states]

    sheet = Image.new("RGBA", (320, 24), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        sheet.paste(f, (i * 64, 0))

    save_and_mirror(sheet, "hero/hero_weapon_bolt_sniper.png")

    # Review frames and animations
    for i, (name, f) in enumerate(zip(states, frames)):
        f.save(os.path.join(REVIEW_DIR, f"sniper_f{i}_{name}.png"))
        f.save(os.path.join(BRAIN_DIR, f"sniper_f{i}_{name}.png"))
        f4x = f.resize((f.width * 4, f.height * 4), Image.NEAREST)
        f4x.save(os.path.join(REVIEW_DIR, f"sniper_f{i}_{name}_4x.png"))
        f4x.save(os.path.join(BRAIN_DIR, f"sniper_f{i}_{name}_4x.png"))

    # Bolt cycle GIF: rest -> lift -> pull -> push -> lock
    gif_frames_1x = frames
    gif_frames_2x = [f.resize((f.width * 2, f.height * 2), Image.NEAREST) for f in frames]
    gif_frames_4x = [f.resize((f.width * 4, f.height * 4), Image.NEAREST) for f in frames]

    durations = [300, 100, 120, 100, 200] # Realistic cycle timings in ms
    for scale, gframes in [(1, gif_frames_1x), (2, gif_frames_2x), (4, gif_frames_4x)]:
        p_rev = os.path.join(REVIEW_DIR, f"sniper_bolt_cycle_{scale}x.gif")
        p_brn = os.path.join(BRAIN_DIR, f"sniper_bolt_cycle_{scale}x.gif")
        gframes[0].save(p_rev, save_all=True, append_images=gframes[1:], duration=durations, loop=0, disposal=2)
        gframes[0].save(p_brn, save_all=True, append_images=gframes[1:], duration=durations, loop=0, disposal=2)

    return frames

# -------------------------------------------------------------------------
# 2. IN-FLIGHT ARMOR PIERCING PROJECTILE (hero/shot_bolt_sniper.png)
# -------------------------------------------------------------------------
def build_shot_sheet():
    print("\n--- 2. Building hero/shot_bolt_sniper.png (2 frames, 32x6) ---")
    sheet = Image.new("RGBA", (32, 6), (0, 0, 0, 0))
    pix = sheet.load()

    for f in range(2):
        ox = f * 16
        # Outline / cavitation boundary
        for y in range(1, 5):
            for x in range(ox + 1, ox + 15):
                pix[x, y] = INK

        # Pale tracer trail & tungsten penetrator body
        for x in range(ox + 2, ox + 13):
            pix[x, 2] = TRACER_PALE
            pix[x, 3] = STEEL_LIGHT
        # White-hot razor needle core
        for x in range(ox + 5, ox + 14):
            pix[x, 2] = WHITE_HOT
            pix[x, 3] = WHITE_HOT
        pix[ox + 14, 2] = WHITE_HOT
        pix[ox + 14, 3] = STEEL_LIGHT
        pix[ox + 15, 2] = TRACER_PALE # sharp point

        # Hydrodynamic cavitation halo (diver mint)
        if f == 0:
            pix[ox + 3, 1] = MINT_ACCENT
            pix[ox + 6, 1] = MINT_ACCENT
            pix[ox + 9, 1] = MINT_ACCENT
            pix[ox + 4, 4] = MINT_ACCENT
            pix[ox + 7, 4] = MINT_ACCENT
        else:
            pix[ox + 4, 1] = MINT_ACCENT
            pix[ox + 7, 1] = MINT_ACCENT
            pix[ox + 10, 1] = MINT_ACCENT
            pix[ox + 3, 4] = MINT_ACCENT
            pix[ox + 6, 4] = MINT_ACCENT

    save_and_mirror(sheet, "hero/shot_bolt_sniper.png")

    # Review GIF
    f0 = sheet.crop((0, 0, 16, 6))
    f1 = sheet.crop((16, 0, 32, 6))
    f0_4x = f0.resize((64, 24), Image.NEAREST)
    f1_4x = f1.resize((64, 24), Image.NEAREST)
    f0_4x.save(os.path.join(REVIEW_DIR, "shot_bolt_sniper_4x.gif"), save_all=True, append_images=[f1_4x], duration=62, loop=0)
    f0_4x.save(os.path.join(BRAIN_DIR, "shot_bolt_sniper_4x.gif"), save_all=True, append_images=[f1_4x], duration=62, loop=0)

# -------------------------------------------------------------------------
# 3. KINETIC PENETRATION IMPACT EFFECT (fx/sniper_impact.png)
# -------------------------------------------------------------------------
def build_impact_sheet():
    print("\n--- 3. Building fx/sniper_impact.png (5 frames, 160x32) ---")
    sheet = Image.new("RGBA", (160, 32), (0, 0, 0, 0))
    pix = sheet.load()

    # Center is [16, 16] in each 32x32 cell
    # Frame 0: White-hot impact core flash
    ox = 0 * 32
    for dy in range(-3, 4):
        for dx in range(-3, 4):
            dist = math.hypot(dx, dy)
            if dist <= 2.2:
                pix[ox + 16 + dx, 16 + dy] = WHITE_HOT
            elif dist <= 3.4:
                pix[ox + 16 + dx, 16 + dy] = TRACER_PALE
            elif dist <= 4.2:
                pix[ox + 16 + dx, 16 + dy] = INK

    # Frame 1: Rapid kinetic ring expansion (radius ~7px) + high-speed tungsten spall
    ox = 1 * 32
    cx, cy = ox + 16, 16
    for dy in range(-8, 9):
        for dx in range(-8, 9):
            dist = math.hypot(dx, dy)
            if 5.5 <= dist <= 7.5:
                pix[cx + dx, cy + dy] = WHITE_HOT
            elif 4.5 <= dist <= 8.5:
                pix[cx + dx, cy + dy] = TRACER_PALE
    # Core residual flash
    pix[cx, cy] = WHITE_HOT
    pix[cx - 1, cy] = TRACER_PALE
    pix[cx + 1, cy] = TRACER_PALE
    # Spall fragments
    for sx, sy in [(9, -4), (-8, 5), (6, 8), (-7, -6), (10, 3)]:
        pix[cx + sx, cy + sy] = WHITE_HOT
        pix[cx + sx // 2, cy + sy // 2] = MINT_ACCENT

    # Frame 2: Expanding segmented ring (radius ~11px) + outward fragment dispersal
    ox = 2 * 32
    cx, cy = ox + 16, 16
    for a in range(0, 360, 18):
        rad = math.radians(a)
        r = 11 + math.sin(a * 4) * 0.8
        rx, ry = int(cx + r * math.cos(rad)), int(cy + r * math.sin(rad))
        if 0 <= rx < 160 and 0 <= ry < 32:
            pix[rx, ry] = TRACER_PALE
    # Spall particles further out
    for sx, sy in [(13, -6), (-12, 7), (8, 12), (-10, -9), (14, 4)]:
        if 0 <= cx + sx < 160 and 0 <= cy + sy < 32:
            pix[cx + sx, cy + sy] = STEEL_LIGHT
            pix[cx + sx - 1, cy + sy] = MINT_ACCENT

    # Frame 3: Dissipating pressure arcs & cooling sparks
    ox = 3 * 32
    cx, cy = ox + 16, 16
    for a in range(0, 360, 36):
        rad = math.radians(a)
        r = 13.5
        rx, ry = int(cx + r * math.cos(rad)), int(cy + r * math.sin(rad))
        if 0 <= rx < 160 and 0 <= ry < 32:
            pix[rx, ry] = STEEL_LIGHT
    for sx, sy in [(15, -7), (-14, 8), (10, 14), (-12, -10)]:
        if 0 <= cx + sx < 160 and 0 <= cy + sy < 32:
            pix[cx + sx, cy + sy] = STEEL_DARK

    # Frame 4: Final micro-vapor trace disappearing
    ox = 4 * 32
    cx, cy = ox + 16, 16
    for sx, sy in [(7, -5), (-6, 4), (5, 6), (-5, -4)]:
        pix[cx + sx, cy + sy] = STEEL_DARK

    save_and_mirror(sheet, "fx/sniper_impact.png")

    # Review GIF
    iframes = [sheet.crop((i * 32, 0, (i + 1) * 32, 32)) for i in range(5)]
    iframes_4x = [f.resize((128, 128), Image.NEAREST) for f in iframes]
    iframes_4x[0].save(os.path.join(REVIEW_DIR, "sniper_impact_4x.gif"), save_all=True, append_images=iframes_4x[1:], duration=50, loop=0)
    iframes_4x[0].save(os.path.join(BRAIN_DIR, "sniper_impact_4x.gif"), save_all=True, append_images=iframes_4x[1:], duration=50, loop=0)

# -------------------------------------------------------------------------
# 4. HD MENU / BRIEFING SCREEN POSE (hero/hero_menu_pose_sniper.png)
# -------------------------------------------------------------------------
def build_menu_pose(f_rest):
    print("\n--- 4. Building hero/hero_menu_pose_sniper.png (160x160) ---")
    base_menu = Image.open(os.path.join(HERO_DIR, "hero_menu_pose_rifle.png")).convert("RGBA")
    comp = base_menu.copy()
    pix = comp.load()

    # Clear old weapon pixels across diver chest (x: 88..130, y: 88..115)
    for y in range(86, 116):
        for x in range(88, 132):
            r, g, b, a = pix[x, y]
            # Clear dark gunmetal of old rifle
            if a > 0 and (r < 75 and g < 75 and b < 95):
                pix[x, y] = (0, 0, 0, 0)

    # Scale the DSR-50 rest frame to crisp 2x HD briefing scale (64x24 -> 128x48)
    hd_sniper = f_rest.resize((128, 48), Image.NEAREST)
    
    # Position sniper diagonally held across chest:
    # Grip aligns with right hand at [86, 96]
    # Muzzle extends majestically to the right
    comp.paste(hd_sniper, (50, 72), hd_sniper)

    # Wrap diver's armored Seafoam Mint gauntlets & dark glove outlines around the DSR-50
    # Right hand on pistol grip [84, 98]
    for dy in range(6):
        for dx in range(5):
            pix[82 + dx, 96 + dy] = MINT_ACCENT
    for dx in range(5):
        pix[82 + dx, 102] = INK

    # Left hand supporting forward handguard [110, 96]
    for dy in range(5):
        for dx in range(6):
            pix[108 + dx, 95 + dy] = MINT_ACCENT
    for dx in range(6):
        pix[108 + dx, 100] = INK

    save_and_mirror(comp, "hero/hero_menu_pose_sniper.png")

    comp_2x = comp.resize((320, 320), Image.NEAREST)
    comp_2x.save(os.path.join(REVIEW_DIR, "hero_menu_pose_sniper_2x.png"))
    comp_2x.save(os.path.join(BRAIN_DIR, "hero_menu_pose_sniper_2x.png"))

# -------------------------------------------------------------------------
# 5. STANDING ARMED SHEET (hero/hero_s0_stand_sniper.png)
# -------------------------------------------------------------------------
def build_stand_sheet(f_rest):
    print("\n--- 5. Building hero/hero_s0_stand_sniper.png (4 frames, 320x80) ---")
    idle_80_path = os.path.join(HERO_DIR, "hero_s0_idle_80.png")
    if not os.path.exists(idle_80_path):
        idle_80_path = os.path.join(HERO_DIR, "hero_s0_stand_rifle.png")
    idle_80 = Image.open(idle_80_path).convert("RGBA")

    # In-hand scale: 36px span length (matches shotSpec.gun.span: 36)
    # 64x24 -> 36x14
    scaled_gun = f_rest.resize((36, 14), Image.NEAREST)

    # Breathing bobs across 4 frames
    bobs = [0, -1, 0, 1]

    # STAND_MUZZLE.sniper = [64, 48].
    # Gun muzzle tip is at x=34, y=6 inside 36x14 image.
    # gx + 34 = 64 -> gx = 30
    # gy + 6 = 48 -> gy = 42
    gx, gy = 30, 42
    hand_pos = (48, 51)

    stand_sheet = Image.new("RGBA", (320, 80), (0, 0, 0, 0))
    for f in range(4):
        frame = idle_80.crop((f * 80, 0, (f + 1) * 80, 80))
        bob = bobs[f]
        frame.paste(scaled_gun, (gx, gy + bob), scaled_gun)

        # Draw mint gauntlet fingers clasping fore-end
        fpix = frame.load()
        hx, hy = hand_pos[0], hand_pos[1] + bob
        fpix[hx, hy] = MINT_ACCENT
        fpix[hx + 1, hy] = INK
        fpix[hx, hy + 1] = INK
        fpix[hx - 1, hy] = MINT_ACCENT

        stand_sheet.paste(frame, (f * 80, 0))

    save_and_mirror(stand_sheet, "hero/hero_s0_stand_sniper.png")

    # Review animation GIF
    sf_1x = [stand_sheet.crop((i * 80, 0, (i + 1) * 80, 80)) for i in range(4)]
    sf_2x = [f.resize((160, 160), Image.NEAREST) for f in sf_1x]
    sf_2x[0].save(os.path.join(REVIEW_DIR, "hero_s0_stand_sniper_2x.gif"), save_all=True, append_images=sf_2x[1:], duration=250, loop=0)
    sf_2x[0].save(os.path.join(BRAIN_DIR, "hero_s0_stand_sniper_2x.gif"), save_all=True, append_images=sf_2x[1:], duration=250, loop=0)

# -------------------------------------------------------------------------
# 6. COMPOSITE RUN & SHOOT WITH BOLT CYCLE PREVIEW GIF
# -------------------------------------------------------------------------
def build_diver_shoot_and_bolt_preview(gun_frames):
    print("\n--- 6. Building Diver Shoot & Bolt Cycle Composite Preview ---")
    run_sheet = Image.open(os.path.join(HERO_DIR, "diver_side_run.png")).convert("RGBA")
    run_f_w = 48
    run_frames = [run_sheet.crop((i * run_f_w, 0, (i + 1) * run_f_w, 48)) for i in range(8)]

    # Simulation timeline:
    # Shot happens at frame 0 (recoil kick: gun translates -6px back and up, diver absorbs)
    # Frames 1-2: gun settles
    # Frame 3: bolt lifts (Frame 1)
    # Frame 4: bolt pulls back & brass casing flies (Frame 2)
    # Frame 5: bolt pushes forward (Frame 3)
    # Frame 6: bolt locks (Frame 4)
    # Frame 7: at rest ready for next shot (Frame 0)
    
    comp_frames = []
    # Gun scaled to in-game size: span 36 -> 36x14
    scaled_guns = [g.resize((36, 14), Image.NEAREST) for g in gun_frames]

    gun_map = [
        (0, -5, 0),  # shot recoil kick!
        (0, -2, 0),  # settling
        (0, 0, 0),   # rest
        (1, 0, 0),   # lift
        (2, 0, 0),   # pull & casing
        (3, 0, 0),   # push
        (4, 0, 0),   # lock
        (0, 0, 0),   # ready
    ]

    for i in range(8):
        canvas = Image.new("RGBA", (80, 56), (11, 10, 31, 255)) # Dark abyss background
        diver = run_frames[i]
        canvas.paste(diver, (6, 4), diver)

        g_idx, g_recoil, g_y = gun_map[i]
        gun = scaled_guns[g_idx]
        gx = 20 + g_recoil
        gy = 18 + g_y
        canvas.paste(gun, (gx, gy), gun)

        # If frame 0: draw muzzle flash spark at tip [60, 10]
        if i == 0:
            pix = canvas.load()
            fx, fy = gx + 34, gy + 6
            for dy in range(-2, 3):
                for dx in range(-2, 3):
                    if math.hypot(dx, dy) <= 1.8 and 0 <= fx + dx < 80 and 0 <= fy + dy < 56:
                        pix[fx + dx, fy + dy] = WHITE_HOT

        comp_frames.append(canvas)

    c_2x = [c.resize((160, 112), Image.NEAREST) for c in comp_frames]
    c_2x[0].save(os.path.join(REVIEW_DIR, "diver_aim_sniper_bolt_2x.gif"), save_all=True, append_images=c_2x[1:], duration=120, loop=0)
    c_2x[0].save(os.path.join(BRAIN_DIR, "diver_aim_sniper_bolt_2x.gif"), save_all=True, append_images=c_2x[1:], duration=120, loop=0)
    print("  [SAVED] diver_aim_sniper_bolt_2x.gif")

# -------------------------------------------------------------------------
# 7. MANIFEST.JSON REGISTRATION & HERO.JS HOOKS
# -------------------------------------------------------------------------
def update_manifest_and_code():
    print("\n--- 7. Updating manifest.json and hero.js ---")
    with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
        manifest = json.load(f)

    sprites = manifest.setdefault("sprites", {})

    new_entries = {
        "hero/hero_weapon_bolt_sniper.png": {
            "file": "hero/hero_weapon_bolt_sniper.png",
            "name": "Weapon: DSR-50 Bullpup Bolt Sniper",
            "frameW": 64,
            "frameH": 24,
            "frames": 5,
            "fps": 10,
            "anchor": [14, 14]
        },
        "hero/shot_bolt_sniper.png": {
            "file": "hero/shot_bolt_sniper.png",
            "name": "DSR-50 Armor-Piercing Sabot Dart",
            "frameW": 16,
            "frameH": 6,
            "frames": 2,
            "fps": 16,
            "loop": True,
            "anchor": [8, 3]
        },
        "fx/sniper_impact.png": {
            "file": "fx/sniper_impact.png",
            "name": "Sniper Kinetic Penetration Impact Burst",
            "frameW": 32,
            "frameH": 32,
            "frames": 5,
            "fps": 20,
            "loop": False,
            "anchor": [16, 16]
        },
        "hero/hero_menu_pose_sniper.png": {
            "file": "hero/hero_menu_pose_sniper.png",
            "name": "Hero Menu Pose (Bolt Sniper)",
            "frameW": 160,
            "frameH": 160,
            "frames": 1,
            "anchor": [80, 150],
            "fps": 1
        },
        "hero/hero_s0_stand_sniper.png": {
            "file": "hero/hero_s0_stand_sniper.png",
            "name": "Hero Stage 0 Standing Armed (Bolt Sniper)",
            "frameW": 80,
            "frameH": 80,
            "frames": 4,
            "anchor": [40, 76],
            "fps": 4,
            "loop": True
        }
    }

    for k, v in new_entries.items():
        sprites[k] = v

    with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
    print("  [UPDATED] assets/manifest.json registered all 5 sniper assets.")

    # Update src/render/hero.js STAND_MUZZLE
    hero_js_path = os.path.join(PROJECT_DIR, "src", "render", "hero.js")
    with open(hero_js_path, "r", encoding="utf-8") as f:
        hero_code = f.read()

    old_muzzle = "const STAND_MUZZLE = { pistol: [56, 47], rifle: [56, 52], shotgun: [56, 50] };"
    new_muzzle = "const STAND_MUZZLE = { pistol: [56, 47], rifle: [56, 52], shotgun: [56, 50], sniper: [64, 48] };"
    if old_muzzle in hero_code:
        hero_code = hero_code.replace(old_muzzle, new_muzzle)
        with open(hero_js_path, "w", encoding="utf-8") as f:
            f.write(hero_code)
        print("  [UPDATED] src/render/hero.js STAND_MUZZLE.sniper = [64, 48]")
    else:
        print("  [NOTE] STAND_MUZZLE already updated or not found.")

def main():
    print("=================================================================")
    print("  BUILDING AUTHENTIC PIXEL ART DSR-50 BOLT SNIPER SUITE          ")
    print("=================================================================")
    gun_frames = build_weapon_sheet()
    build_shot_sheet()
    build_impact_sheet()
    build_menu_pose(gun_frames[0])
    build_stand_sheet(gun_frames[0])
    build_diver_shoot_and_bolt_preview(gun_frames)
    update_manifest_and_code()
    print("\nAll sniper assets generated and registered successfully!\n")

if __name__ == "__main__":
    main()
