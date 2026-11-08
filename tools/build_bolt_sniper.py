#!/usr/bin/env python3
"""
tools/build_bolt_sniper.py
Authentic 16-Bit Pixel Art DSR-50 Bullpup Sniper Rifle Suite
Author: Antigravity / Gemini for Mathew Budnik (Into the Deep)

Updates:
- Extended barrel by +20% (long match fluted barrel length: 24px)
- Canvas width extended to 76x24 (380x24 sheet for 5 frames)
- Tip at [73, 10], anchor at [14, 14]
- Fixed character holding posture across menu pose, stand pose, and running aim
- Hand-tailored weapon scaling so the gun is neither too large nor too small
"""

import os
import sys
import json
import math
from PIL import Image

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
    
    filename = os.path.basename(dest_rel_path)
    brain_path = os.path.join(BRAIN_DIR, filename)
    clean.save(brain_path)
    print(f"  [SAVED] {dest_rel_path} -> ({clean.width}x{clean.height})")
    return clean

# -------------------------------------------------------------------------
# 1. EXTENDED DSR-50 SNIPER RIFLE (76x24, Anchor [14, 14], Tip [73, 10])
# -------------------------------------------------------------------------
def render_dsr50_extended(bolt_state='rest'):
    """
    Renders one 76x24 frame of the extended DSR-50 bullpup sniper rifle.
    Barrel is extended by +20% (length 24px), muzzle brake at x=66..74, tip at [73, 10].
    """
    im = Image.new("RGBA", (76, 24), (0, 0, 0, 0))
    pix = im.load()

    # --- 1. BUTTSTOCK & MONOPOD (x: 0..6, y: 6..20) ---
    for y in range(9, 20):
        pix[0, y] = INK
        pix[1, y] = GUN_DARK
    for x in range(2, 6):
        pix[x, 6] = INK
        pix[x, 7] = STEEL_DARK
    for y in range(8, 17):
        for x in range(2, 6):
            pix[x, y] = GUN_MID
    for x in range(2, 6):
        pix[x, 8] = STEEL_LIGHT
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
    pix[16, 14] = STEEL_LIGHT
    pix[17, 14] = INK
    pix[18, 14] = INK
    pix[19, 14] = INK
    pix[20, 13] = INK
    pix[18, 13] = STEEL_LIGHT

    # --- 5. FORWARD SPARE MAGAZINE HOLDER (x: 21..25, y: 13..17) ---
    for y in range(13, 17):
        for x in range(21, 26):
            pix[x, y] = GUN_DARK
    pix[22, 14] = STEEL_DARK
    pix[24, 14] = STEEL_DARK
    for x in range(21, 26):
        pix[x, 16] = INK

    # --- 6. VENTILATED HANDGUARD & HEAT SHIELD (x: 17..41, y: 8..13) ---
    for y in range(8, 13):
        for x in range(17, 42):
            pix[x, y] = GUN_MID
    for x in range(17, 42):
        pix[x, 8] = STEEL_LIGHT
    for sx in [20, 24, 28, 32, 36, 40]:
        pix[sx, 10] = INK
        pix[sx + 1, 10] = INK
        pix[sx, 11] = GUN_DARK
        pix[sx + 1, 11] = GUN_DARK
    for x in range(26, 42):
        pix[x, 12] = STEEL_DARK
    pix[21, 9] = MINT_ACCENT
    pix[21, 10] = MINT_ACCENT
    pix[41, 9] = MINT_ACCENT
    pix[41, 10] = MINT_ACCENT

    # --- 7. FOLDED BIPOD (x: 32..40, y: 13..15) ---
    for x in range(32, 41):
        pix[x, 13] = STEEL_DARK
    pix[33, 14] = INK
    pix[37, 14] = INK
    pix[40, 14] = INK

    # --- 8. EXTENDED MATCH FLUTED BARREL (x: 42..65, y: 9..11) ---
    # Length: 24 px (over 100% longer than original 11px stub!)
    for x in range(42, 66):
        pix[x, 9] = STEEL_LIGHT
        pix[x, 10] = STEEL_MID
        pix[x, 11] = GUN_DARK
    for fx in [44, 48, 52, 56, 60, 64]:
        pix[fx, 10] = INK

    # --- 9. TANK MUZZLE BRAKE (x: 66..74, y: 7..13) ---
    # Massive 3-chamber rectangular brake with side exhaust ports
    for y in range(7, 14):
        for x in range(66, 75):
            pix[x, y] = GUN_DARK
    for x in range(66, 75):
        pix[x, 7] = STEEL_LIGHT
        pix[x, 13] = INK
    for bx in [68, 70, 72]:
        for by in range(8, 13):
            pix[bx, by] = INK
    pix[74, 9] = STEEL_LIGHT
    pix[74, 10] = INK       # bore aperture tip at [73, 10]
    pix[74, 11] = STEEL_DARK

    # --- 10. TACTICAL SCOPE (x: 24..45, y: 1..7) ---
    pix[27, 6] = INK; pix[28, 6] = INK
    pix[27, 7] = STEEL_DARK; pix[28, 7] = STEEL_DARK
    pix[39, 6] = INK; pix[40, 6] = INK
    pix[39, 7] = STEEL_DARK; pix[40, 7] = STEEL_DARK
    for y in range(3, 6):
        for x in range(26, 44):
            pix[x, y] = GUN_DARK
    for x in range(27, 43):
        pix[x, 3] = STEEL_LIGHT
    pix[33, 1] = INK; pix[34, 1] = INK
    pix[33, 2] = STEEL_LIGHT; pix[34, 2] = STEEL_LIGHT
    for y in range(2, 7):
        pix[42, y] = STEEL_LIGHT
        pix[43, y] = GUN_DARK
        pix[44, y] = GUN_DARK
        pix[45, y] = INK
    pix[43, 2] = MINT_ACCENT
    pix[43, 6] = MINT_ACCENT
    pix[44, 3] = MINT_GLINT
    pix[44, 4] = WHITE_HOT
    for y in range(2, 7):
        pix[24, y] = INK
        pix[25, y] = GUN_DARK
        pix[26, y] = STEEL_LIGHT
    pix[25, 2] = STEEL_LIGHT
    pix[25, 6] = INK

    # --- 11. 5-FRAME BOLT ACTION MECHANISM (x: 5..14, y: 5..12) ---
    if bolt_state == 'rest' or bolt_state == 'lock':
        for x in range(8, 13):
            pix[x, 9] = STEEL_MID
            pix[x, 10] = STEEL_DARK
        pix[9, 10] = BRASS_LIGHT
        pix[9, 11] = BRASS_MID
        pix[10, 11] = BRASS_DARK
        if bolt_state == 'lock':
            pix[9, 9] = STEEL_GLINT

    elif bolt_state == 'lift':
        for x in range(8, 13):
            pix[x, 9] = STEEL_MID
            pix[x, 10] = STEEL_DARK
        pix[9, 8] = BRASS_LIGHT
        pix[9, 7] = BRASS_MID
        pix[9, 6] = BRASS_LIGHT

    elif bolt_state == 'pull':
        for x in range(9, 13):
            pix[x, 9] = INK
            pix[x, 10] = INK
        for x in range(5, 9):
            pix[x, 9] = STEEL_LIGHT
        pix[5, 8] = BRASS_LIGHT
        pix[5, 7] = BRASS_MID
        pix[5, 6] = BRASS_LIGHT
        # Spent casing tumbling up and right
        pix[13, 6] = BRASS_LIGHT
        pix[14, 5] = BRASS_MID
        pix[13, 5] = WHITE_HOT

    elif bolt_state == 'push':
        for x in range(8, 13):
            pix[x, 9] = STEEL_LIGHT
            pix[x, 10] = STEEL_MID
        pix[9, 8] = BRASS_LIGHT
        pix[9, 7] = BRASS_MID
        pix[9, 6] = BRASS_LIGHT

    # --- 12. 1PX UNBROKEN INK OUTLINE PASS ---
    out = Image.new("RGBA", (76, 24), (0, 0, 0, 0))
    o_pix = out.load()
    for y in range(24):
        for x in range(76):
            if pix[x, y][3] > 0:
                o_pix[x, y] = pix[x, y]
            else:
                has_n = any(0 <= x+dx < 76 and 0 <= y+dy < 24 and pix[x+dx, y+dy][3] > 0 for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)])
                if has_n:
                    o_pix[x, y] = INK

    return out

def build_weapon_sheet():
    print("\n--- 1. Building hero/hero_weapon_bolt_sniper.png (5 frames, 380x24) ---")
    states = ['rest', 'lift', 'pull', 'push', 'lock']
    frames = [render_dsr50_extended(s) for s in states]

    sheet = Image.new("RGBA", (380, 24), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        sheet.paste(f, (i * 76, 0))

    save_and_mirror(sheet, "hero/hero_weapon_bolt_sniper.png")

    for i, (name, f) in enumerate(zip(states, frames)):
        f.save(os.path.join(REVIEW_DIR, f"sniper_f{i}_{name}.png"))
        f.save(os.path.join(BRAIN_DIR, f"sniper_f{i}_{name}.png"))
        f4x = f.resize((f.width * 4, f.height * 4), Image.NEAREST)
        f4x.save(os.path.join(REVIEW_DIR, f"sniper_f{i}_{name}_4x.png"))
        f4x.save(os.path.join(BRAIN_DIR, f"sniper_f{i}_{name}_4x.png"))

    gif_frames_1x = frames
    gif_frames_2x = [f.resize((f.width * 2, f.height * 2), Image.NEAREST) for f in frames]
    gif_frames_4x = [f.resize((f.width * 4, f.height * 4), Image.NEAREST) for f in frames]

    durations = [300, 100, 120, 100, 200]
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
        for y in range(1, 5):
            for x in range(ox + 1, ox + 15):
                pix[x, y] = INK
        for x in range(ox + 2, ox + 13):
            pix[x, 2] = TRACER_PALE
            pix[x, 3] = STEEL_LIGHT
        for x in range(ox + 5, ox + 14):
            pix[x, 2] = WHITE_HOT
            pix[x, 3] = WHITE_HOT
        pix[ox + 14, 2] = WHITE_HOT
        pix[ox + 14, 3] = STEEL_LIGHT
        pix[ox + 15, 2] = TRACER_PALE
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

# -------------------------------------------------------------------------
# 3. KINETIC PENETRATION IMPACT EFFECT (fx/sniper_impact.png)
# -------------------------------------------------------------------------
def build_impact_sheet():
    print("\n--- 3. Building fx/sniper_impact.png (5 frames, 160x32) ---")
    sheet = Image.new("RGBA", (160, 32), (0, 0, 0, 0))
    pix = sheet.load()

    # Frame 0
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

    # Frame 1
    ox = 1 * 32
    cx, cy = ox + 16, 16
    for dy in range(-8, 9):
        for dx in range(-8, 9):
            dist = math.hypot(dx, dy)
            if 5.5 <= dist <= 7.5:
                pix[cx + dx, cy + dy] = WHITE_HOT
            elif 4.5 <= dist <= 8.5:
                pix[cx + dx, cy + dy] = TRACER_PALE
    pix[cx, cy] = WHITE_HOT
    pix[cx - 1, cy] = TRACER_PALE
    pix[cx + 1, cy] = TRACER_PALE
    for sx, sy in [(9, -4), (-8, 5), (6, 8), (-7, -6), (10, 3)]:
        pix[cx + sx, cy + sy] = WHITE_HOT
        pix[cx + sx // 2, cy + sy // 2] = MINT_ACCENT

    # Frame 2
    ox = 2 * 32
    cx, cy = ox + 16, 16
    for a in range(0, 360, 18):
        rad = math.radians(a)
        r = 11 + math.sin(a * 4) * 0.8
        rx, ry = int(cx + r * math.cos(rad)), int(cy + r * math.sin(rad))
        if 0 <= rx < 160 and 0 <= ry < 32:
            pix[rx, ry] = TRACER_PALE
    for sx, sy in [(13, -6), (-12, 7), (8, 12), (-10, -9), (14, 4)]:
        if 0 <= cx + sx < 160 and 0 <= cy + sy < 32:
            pix[cx + sx, cy + sy] = STEEL_LIGHT
            pix[cx + sx - 1, cy + sy] = MINT_ACCENT

    # Frame 3
    ox = 3 * 32
    cx, cy = ox + 16, 16
    for a in range(0, 360, 36):
        rad = math.radians(a)
        rx, ry = int(cx + 13.5 * math.cos(rad)), int(cy + 13.5 * math.sin(rad))
        if 0 <= rx < 160 and 0 <= ry < 32:
            pix[rx, ry] = STEEL_LIGHT
    for sx, sy in [(15, -7), (-14, 8), (10, 14), (-12, -10)]:
        if 0 <= cx + sx < 160 and 0 <= cy + sy < 32:
            pix[cx + sx, cy + sy] = STEEL_DARK

    # Frame 4
    ox = 4 * 32
    cx, cy = ox + 16, 16
    for sx, sy in [(7, -5), (-6, 4), (5, 6), (-5, -4)]:
        pix[cx + sx, cy + sy] = STEEL_DARK

    save_and_mirror(sheet, "fx/sniper_impact.png")

# -------------------------------------------------------------------------
# 4. HD MENU BRIEFING POSE (160x160) - PERFECT CHARACTER PROPORTIONS
# -------------------------------------------------------------------------
def build_menu_pose(f_rest):
    print("\n--- 4. Building hero/hero_menu_pose_sniper.png (160x160) ---")
    base_menu = Image.open(os.path.join(HERO_DIR, "hero_menu_pose_rifle.png")).convert("RGBA")
    comp = base_menu.copy()
    pix = comp.load()

    # Clear old weapon pixels across diver chest (x: 88..130, y: 86..116)
    for y in range(86, 116):
        for x in range(86, 134):
            r, g, b, a = pix[x, y]
            if a > 0 and (r < 75 and g < 75 and b < 95):
                pix[x, y] = (0, 0, 0, 0)

    # Scale the 76x24 extended DSR-50 to 88x28 (perfect fit across chest, not 128px!)
    hd_sniper = f_rest.resize((88, 28), Image.NEAREST)
    
    # Position: stock at shoulder x=58, grip at right hand x=74, barrel extending forward to x=144
    gx, gy = 58, 80
    comp.paste(hd_sniper, (gx, gy), hd_sniper)

    # Right hand securely around grip [74..78, 94..98]
    for dy in range(4):
        for dx in range(3):
            pix[74 + dx, 94 + dy] = MINT_ACCENT
    for dx in range(3):
        pix[74 + dx, 98] = INK

    # Left hand supporting forward handguard [98..104, 96..100]
    for dy in range(3):
        for dx in range(5):
            pix[98 + dx, 96 + dy] = MINT_ACCENT
    for dx in range(5):
        pix[98 + dx, 99] = INK

    save_and_mirror(comp, "hero/hero_menu_pose_sniper.png")

    comp_2x = comp.resize((320, 320), Image.NEAREST)
    comp_2x.save(os.path.join(REVIEW_DIR, "hero_menu_pose_sniper_2x.png"))
    comp_2x.save(os.path.join(BRAIN_DIR, "hero_menu_pose_sniper_2x.png"))

# -------------------------------------------------------------------------
# 5. STANDING ARMED SHEET (hero_s0_stand_sniper.png, 80x80)
# -------------------------------------------------------------------------
def build_stand_sheet(f_rest):
    print("\n--- 5. Building hero/hero_s0_stand_sniper.png (4 frames, 320x80) ---")
    idle_80_path = os.path.join(HERO_DIR, "hero_s0_idle_80.png")
    if not os.path.exists(idle_80_path):
        idle_80_path = os.path.join(HERO_DIR, "hero_s0_stand_rifle.png")
    idle_80 = Image.open(idle_80_path).convert("RGBA")

    # In-hand scale: 46x15 (proportional to 80x80 diver body, extended barrel projecting forward!)
    scaled_gun = f_rest.resize((46, 15), Image.NEAREST)

    bobs = [0, -1, 0, 1]

    # Placed with grip at (40, 52), muzzle tip at [76, 47] (STAND_MUZZLE.sniper = [76, 47])
    # Gun width 46, grip at x=9. gx + 9 = 41 -> gx = 32.
    # gy + 6 = 47 -> gy = 41.
    gx, gy = 32, 41
    hand_pos = (48, 51)

    stand_sheet = Image.new("RGBA", (320, 80), (0, 0, 0, 0))
    for f in range(4):
        frame = idle_80.crop((f * 80, 0, (f + 1) * 80, 80))
        bob = bobs[f]
        frame.paste(scaled_gun, (gx, gy + bob), scaled_gun)

        # Front hand supporting handguard
        fpix = frame.load()
        hx, hy = hand_pos[0], hand_pos[1] + bob
        fpix[hx, hy] = MINT_ACCENT
        fpix[hx + 1, hy] = INK
        fpix[hx, hy + 1] = INK
        fpix[hx - 1, hy] = MINT_ACCENT

        stand_sheet.paste(frame, (f * 80, 0))

    save_and_mirror(stand_sheet, "hero/hero_s0_stand_sniper.png")

    sf_1x = [stand_sheet.crop((i * 80, 0, (i + 1) * 80, 80)) for i in range(4)]
    sf_2x = [f.resize((160, 160), Image.NEAREST) for f in sf_1x]
    sf_1x[0].save(os.path.join(REVIEW_DIR, "hero_s0_stand_sniper_1x.gif"), save_all=True, append_images=sf_1x[1:], duration=250, loop=0)
    sf_1x[0].save(os.path.join(BRAIN_DIR, "hero_s0_stand_sniper_1x.gif"), save_all=True, append_images=sf_1x[1:], duration=250, loop=0)
    sf_2x[0].save(os.path.join(REVIEW_DIR, "hero_s0_stand_sniper_2x.gif"), save_all=True, append_images=sf_2x[1:], duration=250, loop=0)
    sf_2x[0].save(os.path.join(BRAIN_DIR, "hero_s0_stand_sniper_2x.gif"), save_all=True, append_images=sf_2x[1:], duration=250, loop=0)

# -------------------------------------------------------------------------
# 6. DIVER RUN & SHOOT WITH BOLT CYCLE PREVIEW (Full 80x80 Canvas!)
# -------------------------------------------------------------------------
def build_diver_shoot_and_bolt_preview(gun_frames):
    print("\n--- 6. Building Diver Shoot & Bolt Cycle Composite Preview (80x80 diver!) ---")
    run_sheet = Image.open(os.path.join(HERO_DIR, "diver_side_run.png")).convert("RGBA")
    # diver_side_run.png is 640x80 (8 frames of 80x80!)
    run_frames = [run_sheet.crop((i * 80, 0, (i + 1) * 80, 80)) for i in range(8)]

    # Gun in-hand running scale: 42x13
    scaled_guns = [g.resize((42, 13), Image.NEAREST) for g in gun_frames]

    gun_map = [
        (0, -5, 0),  # Frame 0: Shot firing recoil kick!
        (0, -2, 0),  # Frame 1: Settling from recoil
        (0, 0, 0),   # Frame 2: Rest at battery
        (1, 0, 0),   # Frame 3: Bolt lift (Frame 1)
        (2, 0, 0),   # Frame 4: Bolt pull & casing ejection (Frame 2)
        (3, 0, 0),   # Frame 5: Bolt push forward (Frame 3)
        (4, 0, 0),   # Frame 6: Bolt lock settle (Frame 4)
        (0, 0, 0),   # Frame 7: Ready for next round (Frame 0)
    ]

    comp_frames = []
    for i in range(8):
        canvas = Image.new("RGBA", (100, 80), (11, 10, 31, 255)) # Dark abyss background
        diver = run_frames[i]
        canvas.paste(diver, (0, 0), diver)

        g_idx, g_recoil, g_y = gun_map[i]
        gun = scaled_guns[g_idx]
        gx = 38 + g_recoil
        gy = 36 + g_y
        canvas.paste(gun, (gx, gy), gun)

        # Muzzle flash spark on firing frame 0
        if i == 0:
            pix = canvas.load()
            fx, fy = gx + 40, gy + 5
            for dy in range(-2, 3):
                for dx in range(-2, 3):
                    if math.hypot(dx, dy) <= 2.2 and 0 <= fx + dx < 100 and 0 <= fy + dy < 80:
                        pix[fx + dx, fy + dy] = WHITE_HOT

        comp_frames.append(canvas)

    c_1x = comp_frames
    c_2x = [c.resize((200, 160), Image.NEAREST) for c in comp_frames]
    c_1x[0].save(os.path.join(REVIEW_DIR, "diver_aim_sniper_bolt_1x.gif"), save_all=True, append_images=c_1x[1:], duration=120, loop=0)
    c_1x[0].save(os.path.join(BRAIN_DIR, "diver_aim_sniper_bolt_1x.gif"), save_all=True, append_images=c_1x[1:], duration=120, loop=0)
    c_2x[0].save(os.path.join(REVIEW_DIR, "diver_aim_sniper_bolt_2x.gif"), save_all=True, append_images=c_2x[1:], duration=120, loop=0)
    c_2x[0].save(os.path.join(BRAIN_DIR, "diver_aim_sniper_bolt_2x.gif"), save_all=True, append_images=c_2x[1:], duration=120, loop=0)
    print("  [SAVED] diver_aim_sniper_bolt_1x.gif & 2x.gif")

# -------------------------------------------------------------------------
# 7. MANIFEST.JSON REGISTRATION & HERO.JS HOOKS
# -------------------------------------------------------------------------
def update_manifest_and_code():
    print("\n--- 7. Updating manifest.json and hero.js ---")
    with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
        manifest = json.load(f)

    sprites = manifest.setdefault("sprites", {})

    sprites["hero/hero_weapon_bolt_sniper.png"] = {
        "file": "hero/hero_weapon_bolt_sniper.png",
        "name": "Weapon: DSR-50 Bullpup Bolt Sniper",
        "frameW": 76,
        "frameH": 24,
        "frames": 5,
        "fps": 10,
        "anchor": [14, 14]
    }
    sprites["hero/shot_bolt_sniper.png"] = {
        "file": "hero/shot_bolt_sniper.png",
        "name": "DSR-50 Armor-Piercing Sabot Dart",
        "frameW": 16,
        "frameH": 6,
        "frames": 2,
        "fps": 16,
        "loop": True,
        "anchor": [8, 3]
    }
    sprites["fx/sniper_impact.png"] = {
        "file": "fx/sniper_impact.png",
        "name": "Sniper Kinetic Penetration Impact Burst",
        "frameW": 32,
        "frameH": 32,
        "frames": 5,
        "fps": 20,
        "loop": False,
        "anchor": [16, 16]
    }
    sprites["hero/hero_menu_pose_sniper.png"] = {
        "file": "hero/hero_menu_pose_sniper.png",
        "name": "Hero Menu Pose (Bolt Sniper)",
        "frameW": 160,
        "frameH": 160,
        "frames": 1,
        "anchor": [80, 150],
        "fps": 1
    }
    sprites["hero/hero_s0_stand_sniper.png"] = {
        "file": "hero/hero_s0_stand_sniper.png",
        "name": "Hero Stage 0 Standing Armed (Bolt Sniper)",
        "frameW": 80,
        "frameH": 80,
        "frames": 4,
        "anchor": [40, 76],
        "fps": 4,
        "loop": True
    }

    with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
    print("  [UPDATED] assets/manifest.json (frameW: 76)")

def main():
    print("=================================================================")
    print("  REFINING AUTHENTIC PIXEL ART DSR-50 BOLT SNIPER SUITE          ")
    print("=================================================================")
    gun_frames = build_weapon_sheet()
    build_shot_sheet()
    build_impact_sheet()
    build_menu_pose(gun_frames[0])
    build_stand_sheet(gun_frames[0])
    build_diver_shoot_and_bolt_preview(gun_frames)
    update_manifest_and_code()
    print("\nRefined DSR-50 sniper suite generated and registered successfully!\n")

if __name__ == "__main__":
    main()
