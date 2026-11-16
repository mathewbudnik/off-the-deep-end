#!/usr/bin/env python3
"""
tools/build_bolt_sniper.py
Authentic 16-Bit Pixel Art DSR-50 Bullpup Sniper Rifle Suite
Author: Antigravity / Gemini for Mathew Budnik (Into the Deep)

Revisions per Mathew's feedback:
1. HD Briefing Pose (hero_menu_pose_sniper.png): Scaled to 104x33 ("a little larger here"),
   with natural two-handed grip: right hand on pistol grip [70..74, 94..98], left hand supporting handguard [100..106, 94..98].
2. Vivid Muzzle Spark (hero_muzzle_spark.png): Brilliant incandescent white-hot core, vivid neon gold and blaze orange corona,
   with directional baffle exhaust vent jets. Leading pixel strictly at [4, 8].
3. Extended DSR-50 rifle (76x24, anchor [14, 14], tip [73, 10]) with full 5-frame animated bolt cycle.
4. Standing armed sheet (hero_s0_stand_sniper.png, 80x80) with muzzle at [76, 47].
5. Diver running aim preview GIF (80x80 diver with vivid muzzle flash).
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
BRAIN_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074"
MANIFEST_PATH = os.path.join(ASSETS_DIR, "manifest.json")

os.makedirs(HERO_DIR, exist_ok=True)
os.makedirs(FX_DIR, exist_ok=True)
os.makedirs(REVIEW_DIR, exist_ok=True)
os.makedirs(BRAIN_DIR, exist_ok=True)

# -------------------------------------------------------------------------
# PALETTE DEFINITIONS (Vivid Authentic Marksman: Warm Timber, Steel & Brass)
# -------------------------------------------------------------------------
INK         = (11, 10, 31, 255)     # #0B0A1F 1px unbroken comic ink
GUN_DARK    = (18, 20, 32, 255)     # Receiver shadow / core
GUN_MID     = (38, 44, 62, 255)     # Primary gunmetal navy
GUN_LIGHT   = (62, 72, 98, 255)     # Mid tone steel body
STEEL_DARK  = (75, 88, 110, 255)    # Shadow accents / monopod / ports
STEEL_MID   = (125, 142, 168, 255)  # Mechanical steel
STEEL_LIGHT = (200, 214, 232, 255)  # Fluted stainless highlight
STEEL_GLINT = (255, 255, 255, 255)  # Specular glints
WHITE_HOT   = (255, 255, 255, 255)  # White-hot core flash / lens glint
TRACER_PALE = (242, 247, 240, 255)  # Pale tracer round
MINT_ACCENT = (124, 245, 208, 255)  # Diver suit containment accent

# Warm Timber (Walnut / Mahogany Furniture)
WOOD_DARK   = (90, 40, 20, 255)     # Walnut shadow
WOOD_MID    = (148, 68, 32, 255)    # Rich mahogany tone
WOOD_LIGHT  = (205, 105, 48, 255)   # Walnut warmth highlight
WOOD_HI     = (240, 145, 75, 255)   # Timber rim glow

# Multi-coated Ruby Optic Glare
RUBY_DARK   = (255, 45, 85, 255)    # Ruby lens coating
RUBY_LIGHT  = (255, 140, 165, 255)  # Iridescent ruby reflection

# Radiant Polished Brass Ammo & Hardware
BRASS_DARK  = (195, 100, 5, 255)    # Casing shadow / bolt handle shadow
BRASS_MID   = (255, 195, 30, 255)   # Polished .50 BMG brass
BRASS_LIGHT = (255, 240, 130, 255)  # Specular brass / gold trigger

# Vivid Muzzle Flash Palette
FLASH_WHITE = (255, 255, 255, 255)  # Incandescent white-hot core
FLASH_GOLD  = (255, 220, 0, 255)    # Vivid electric gold
FLASH_ORANGE= (255, 110, 0, 255)    # Saturated blaze orange
FLASH_RED   = (230, 50, 0, 255)     # Deep thermal orange-red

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
    im = Image.new("RGBA", (76, 24), (0, 0, 0, 0))
    pix = im.load()

    # Buttstock & monopod
    for y in range(9, 20):
        pix[0, y] = INK; pix[1, y] = GUN_DARK
    for x in range(2, 6):
        pix[x, 6] = INK; pix[x, 7] = STEEL_DARK
    # Warm Timber Cheek Rest
    for y in range(8, 17):
        for x in range(2, 6):
            pix[x, y] = WOOD_MID
    for x in range(2, 6):
        pix[x, 8] = WOOD_LIGHT
    for y in range(14, 17):
        for x in range(2, 5):
            pix[x, y] = WOOD_DARK
    pix[1, 19] = STEEL_DARK; pix[1, 20] = INK; pix[2, 19] = INK

    # Rear bullpup magazine
    for y in range(13, 18):
        for x in range(6, 11):
            pix[x, y] = GUN_DARK
    for y in range(14, 17):
        pix[7, y] = STEEL_DARK; pix[9, y] = STEEL_DARK
    for x in range(6, 11):
        pix[x, 17] = INK

    # Receiver & action
    for y in range(8, 14):
        for x in range(6, 17):
            pix[x, y] = GUN_MID
    for x in range(6, 17):
        pix[x, 8] = STEEL_LIGHT
    pix[11, 13] = INK; pix[12, 13] = INK

    # Pistol grip & trigger guard (anchor [14, 14]) with timber panel & gold trigger
    for y in range(13, 20):
        pix[13, y] = GUN_DARK
        pix[14, y] = WOOD_MID
        pix[15, y] = WOOD_LIGHT
    pix[13, 19] = INK; pix[14, 19] = INK; pix[15, 19] = INK
    pix[16, 14] = BRASS_LIGHT  # Gleaming gold trigger!
    pix[17, 14] = INK; pix[18, 14] = INK; pix[19, 14] = INK; pix[20, 13] = INK
    pix[18, 13] = STEEL_LIGHT

    # Forward spare magazine holder with loaded brass .50 BMG cartridges
    for y in range(13, 17):
        for x in range(21, 26):
            pix[x, y] = GUN_DARK
    pix[22, 14] = STEEL_DARK; pix[24, 14] = STEEL_DARK
    for x in range(21, 26):
        pix[x, 16] = INK
    # Gleaming brass rounds in spare holder
    pix[22, 15] = BRASS_MID; pix[23, 15] = BRASS_LIGHT; pix[24, 15] = BRASS_MID
    pix[23, 16] = BRASS_DARK

    # Ventilated handguard with timber lower grip
    for y in range(8, 13):
        for x in range(17, 42):
            pix[x, y] = GUN_MID
    for x in range(17, 42):
        pix[x, 8] = STEEL_LIGHT
    for sx in [20, 24, 28, 32, 36, 40]:
        pix[sx, 10] = INK; pix[sx + 1, 10] = INK
        pix[sx, 11] = GUN_DARK; pix[sx + 1, 11] = GUN_DARK
    # Warm Timber under-grip
    for x in range(26, 42):
        pix[x, 12] = WOOD_MID
        pix[x, 11] = WOOD_LIGHT
    # Brass chassis screws
    pix[21, 9] = BRASS_MID; pix[21, 10] = BRASS_MID
    pix[41, 9] = BRASS_MID; pix[41, 10] = BRASS_MID

    # Folded bipod
    for x in range(32, 41):
        pix[x, 13] = STEEL_DARK
    pix[33, 14] = INK; pix[37, 14] = INK; pix[40, 14] = INK

    # Extended match fluted barrel (x: 42..65, length 24px) with polished stainless highlights
    for x in range(42, 66):
        pix[x, 9] = STEEL_LIGHT
        pix[x, 10] = STEEL_MID
        pix[x, 11] = GUN_DARK
    for fx in [44, 48, 52, 56, 60, 64]:
        pix[fx, 10] = INK
        pix[fx - 1, 9] = STEEL_GLINT  # Stainless fluting specular glints!

    # Tank muzzle brake (x: 66..74, y: 7..13)
    for y in range(7, 14):
        for x in range(66, 75):
            pix[x, y] = GUN_DARK
    for x in range(66, 75):
        pix[x, 7] = STEEL_LIGHT; pix[x, 13] = INK
    for bx in [68, 70, 72]:
        for by in range(8, 13):
            pix[bx, by] = INK
    pix[74, 9] = STEEL_LIGHT
    pix[74, 10] = INK       # bore tip at [73, 10]
    pix[74, 11] = STEEL_DARK
    pix[67, 8] = STEEL_GLINT; pix[71, 8] = STEEL_GLINT; pix[73, 8] = STEEL_GLINT

    # Tactical precision scope with multi-coated ruby optic glare & brass turret caps
    pix[27, 6] = INK; pix[28, 6] = INK; pix[27, 7] = STEEL_DARK; pix[28, 7] = STEEL_DARK
    pix[39, 6] = INK; pix[40, 6] = INK; pix[39, 7] = STEEL_DARK; pix[40, 7] = STEEL_DARK
    for y in range(3, 6):
        for x in range(26, 44):
            pix[x, y] = GUN_DARK
    for x in range(27, 43):
        pix[x, 3] = STEEL_LIGHT
    # Brass elevation turret knob
    pix[33, 1] = INK; pix[34, 1] = INK
    pix[33, 2] = BRASS_LIGHT; pix[34, 2] = BRASS_MID
    # Multi-coated Ruby objective lens
    for y in range(2, 7):
        pix[42, y] = STEEL_LIGHT; pix[43, y] = GUN_DARK; pix[44, y] = GUN_DARK; pix[45, y] = INK
    pix[43, 2] = RUBY_DARK; pix[43, 6] = RUBY_DARK
    pix[43, 3] = RUBY_DARK; pix[43, 4] = RUBY_DARK; pix[43, 5] = RUBY_DARK
    pix[44, 3] = RUBY_LIGHT; pix[44, 4] = WHITE_HOT; pix[44, 5] = RUBY_LIGHT
    # Eyepiece with ruby lens reflection
    for y in range(2, 7):
        pix[24, y] = INK; pix[25, y] = GUN_DARK; pix[26, y] = STEEL_LIGHT
    pix[25, 2] = STEEL_LIGHT; pix[25, 6] = INK
    pix[25, 3] = RUBY_DARK; pix[25, 4] = RUBY_LIGHT

    # Bolt cycle with gleaming brass .50 BMG cartridges & polished handle
    if bolt_state == 'rest' or bolt_state == 'lock':
        for x in range(8, 13):
            pix[x, 9] = STEEL_MID; pix[x, 10] = STEEL_DARK
        pix[8, 10] = BRASS_LIGHT; pix[9, 10] = BRASS_LIGHT
        pix[9, 11] = BRASS_MID; pix[10, 11] = BRASS_DARK; pix[10, 10] = BRASS_DARK
        if bolt_state == 'lock':
            pix[9, 9] = STEEL_GLINT
    elif bolt_state == 'lift':
        for x in range(8, 13):
            pix[x, 9] = STEEL_MID; pix[x, 10] = STEEL_DARK
        pix[9, 8] = BRASS_LIGHT; pix[9, 7] = BRASS_MID; pix[9, 6] = BRASS_LIGHT
        pix[8, 7] = BRASS_DARK
    elif bolt_state == 'pull':
        for x in range(9, 13):
            pix[x, 9] = INK; pix[x, 10] = INK
        for x in range(5, 9):
            pix[x, 9] = STEEL_LIGHT
        pix[5, 8] = BRASS_LIGHT; pix[5, 7] = BRASS_MID; pix[5, 6] = BRASS_LIGHT
        # Spinning ejected gleaming brass casing with white-hot specular glint
        pix[13, 6] = BRASS_LIGHT; pix[14, 5] = BRASS_MID; pix[13, 5] = WHITE_HOT
        pix[14, 6] = BRASS_DARK
    elif bolt_state == 'push':
        for x in range(8, 13):
            pix[x, 9] = STEEL_LIGHT; pix[x, 10] = STEEL_MID
        pix[9, 8] = BRASS_LIGHT; pix[9, 7] = BRASS_MID; pix[9, 6] = BRASS_LIGHT

    # Ink outline
    out = Image.new("RGBA", (76, 24), (0, 0, 0, 0))
    o_pix = out.load()
    for y in range(24):
        for x in range(76):
            if pix[x, y][3] > 0:
                o_pix[x, y] = pix[x, y]
            else:
                has_n = any(0 <= x+dx < 76 and 0 <= y+dy < 24 and pix[x+dx, y+dy][3] > 0 for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)])
                if has_n: o_pix[x, y] = INK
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
# 2. VIVID & INTENSE MUZZLE FLASH FOR ALL GUNS (hero/hero_muzzle_spark.png)
# -------------------------------------------------------------------------
def build_vivid_muzzle_spark():
    print("\n--- 2. Building vivid hero/hero_muzzle_spark.png (2 frames, 32x16) ---")
    spark = Image.new("RGBA", (32, 16), (0, 0, 0, 0))
    pix = spark.load()

    # --- FRAME 0: POWERFUL EXPANDING INCANDESCENT STARBURST ---
    # Leading edge strictly at [4, 8]
    pix[4, 8] = INK
    pix[5, 8] = FLASH_GOLD
    for x in range(6, 11):
        pix[x, 8] = FLASH_WHITE
    pix[11, 8] = FLASH_WHITE
    pix[12, 8] = FLASH_GOLD
    pix[13, 8] = FLASH_ORANGE
    pix[14, 8] = FLASH_RED
    pix[15, 8] = INK

    # Rows 7 & 9
    for y in [7, 9]:
        pix[6, y] = INK
        pix[7, y] = FLASH_WHITE
        pix[8, y] = FLASH_WHITE
        pix[9, y] = FLASH_WHITE
        pix[10, y] = FLASH_GOLD
        pix[11, y] = FLASH_GOLD
        pix[12, y] = FLASH_ORANGE
        pix[13, y] = INK

    # Rows 6 & 10
    for y in [6, 10]:
        pix[7, y] = INK
        pix[8, y] = FLASH_WHITE
        pix[9, y] = FLASH_GOLD
        pix[10, y] = FLASH_GOLD
        pix[11, y] = FLASH_ORANGE
        pix[12, y] = INK

    # Rows 5 & 11 (Baffle exhaust vent jets)
    for y in [5, 11]:
        pix[8, y] = INK
        pix[9, y] = FLASH_GOLD
        pix[10, y] = FLASH_ORANGE
        pix[11, y] = INK

    # Rows 4 & 12 (Jet tips)
    for y in [4, 12]:
        pix[9, y] = INK
        pix[10, y] = FLASH_RED
        pix[11, y] = INK

    # Forward spall sparks
    pix[14, 6] = FLASH_ORANGE; pix[15, 6] = INK
    pix[14, 10] = FLASH_ORANGE; pix[15, 10] = INK

    # Verify leftmost pixel constraint: strictly at (4, 8)
    leftmost = min(x for x in range(16) for y in range(16) if pix[x, y][3] > 0)
    leftmost_y = [y for y in range(16) if pix[leftmost, y][3] > 0]
    assert leftmost == 4 and leftmost_y == [8], f"Constraint failed: {leftmost}, {leftmost_y}"

    # --- FRAME 1: EXPANDING DISSIPATING PLASMA SHOCK & EMBERS ---
    ox = 16
    pix[ox + 7, 8] = FLASH_WHITE
    pix[ox + 8, 8] = FLASH_WHITE
    pix[ox + 9, 8] = FLASH_GOLD

    for y in [6, 10]:
        pix[ox + 6, y] = INK
        pix[ox + 7, y] = FLASH_GOLD
        pix[ox + 8, y] = FLASH_GOLD
        pix[ox + 9, y] = INK
    for y in [5, 11]:
        pix[ox + 8, y] = INK
        pix[ox + 9, y] = FLASH_ORANGE
        pix[ox + 10, y] = INK
    for y in [4, 12]:
        pix[ox + 10, y] = FLASH_RED
        pix[ox + 11, y] = INK
    for y in [3, 13]:
        pix[ox + 12, y] = INK

    pix[ox + 11, 7] = FLASH_GOLD; pix[ox + 12, 7] = FLASH_ORANGE; pix[ox + 13, 7] = INK
    pix[ox + 12, 8] = FLASH_WHITE; pix[ox + 13, 8] = FLASH_GOLD; pix[ox + 14, 8] = FLASH_ORANGE; pix[ox + 15, 8] = INK
    pix[ox + 11, 9] = FLASH_GOLD; pix[ox + 12, 9] = FLASH_ORANGE; pix[ox + 13, 9] = INK
    pix[ox + 5, 8] = INK

    save_and_mirror(spark, "hero/hero_muzzle_spark.png")

    sf0 = spark.crop((0, 0, 16, 16)).resize((64, 64), Image.NEAREST)
    sf1 = spark.crop((16, 0, 32, 16)).resize((64, 64), Image.NEAREST)
    sf0.save(os.path.join(REVIEW_DIR, "vivid_muzzle_flash_4x.gif"), save_all=True, append_images=[sf1], duration=80, loop=0)
    sf0.save(os.path.join(BRAIN_DIR, "vivid_muzzle_flash_4x.gif"), save_all=True, append_images=[sf1], duration=80, loop=0)

# -------------------------------------------------------------------------
# 3. HD MENU BRIEFING SCREEN POSE (hero_menu_pose_sniper.png, 160x160)
# -------------------------------------------------------------------------
def build_menu_pose(f_rest):
    print("\n--- 3. Building hero/hero_menu_pose_sniper.png (104x33 scaled weapon) ---")
    base_menu = Image.open(os.path.join(HERO_DIR, "hero_menu_pose_rifle.png")).convert("RGBA")
    comp = base_menu.copy()
    pix = comp.load()

    # Clear old weapon pixels across diver chest (x: 84..134, y: 84..116)
    for y in range(84, 118):
        for x in range(84, 136):
            r, g, b, a = pix[x, y]
            if a > 0 and (r < 75 and g < 75 and b < 95):
                pix[x, y] = (0, 0, 0, 0)

    # Scale 76x24 extended DSR-50 to 104x33 ("a little larger here" per Mathew)
    hd_sniper = f_rest.resize((104, 33), Image.NEAREST)

    # Position across chest: stock at shoulder [50], grip at right hand [69], muzzle extending to [154]
    gx, gy = 50, 76
    comp.paste(hd_sniper, (gx, gy), hd_sniper)

    # Diver's right hand securely around grip [70..74, 94..98]
    for dy in range(4):
        for dx in range(4):
            pix[70 + dx, 94 + dy] = MINT_ACCENT
    for dx in range(4):
        pix[70 + dx, 98] = INK

    # Diver's left hand supporting forward handguard [100..106, 94..98]
    for dy in range(3):
        for dx in range(6):
            pix[100 + dx, 94 + dy] = MINT_ACCENT
    for dx in range(6):
        pix[100 + dx, 97] = INK

    save_and_mirror(comp, "hero/hero_menu_pose_sniper.png")

    comp_2x = comp.resize((320, 320), Image.NEAREST)
    comp_2x.save(os.path.join(REVIEW_DIR, "hero_menu_pose_sniper_2x.png"))
    comp_2x.save(os.path.join(BRAIN_DIR, "hero_menu_pose_sniper_2x.png"))

# -------------------------------------------------------------------------
# 4. STANDING ARMED SHEET (hero_s0_stand_sniper.png, 80x80)
# -------------------------------------------------------------------------
def build_stand_sheet(f_rest):
    print("\n--- 4. Building hero/hero_s0_stand_sniper.png (4 frames, 320x80) ---")
    idle_80_path = os.path.join(HERO_DIR, "hero_s0_idle_80.png")
    if not os.path.exists(idle_80_path):
        idle_80_path = os.path.join(HERO_DIR, "hero_s0_stand_rifle.png")
    idle_80 = Image.open(idle_80_path).convert("RGBA")

    # In-hand scale: 55x18 (+20% larger per Mathew's direction)
    scaled_gun = f_rest.resize((55, 18), Image.NEAREST)
    bobs = [0, -1, 0, 1]

    gx, gy = 28, 39
    hand_pos = (46, 51)

    stand_sheet = Image.new("RGBA", (320, 80), (0, 0, 0, 0))
    for f in range(4):
        frame = idle_80.crop((f * 80, 0, (f + 1) * 80, 80))
        bob = bobs[f]
        frame.paste(scaled_gun, (gx, gy + bob), scaled_gun)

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
# 5. DIVER RUN & SHOOT WITH VIVID MUZZLE FLASH (80x80 Runner)
# -------------------------------------------------------------------------
def build_diver_shoot_and_bolt_preview(gun_frames):
    print("\n--- 5. Building Diver Shoot & Bolt Cycle Composite Preview (80x80 diver!) ---")
    run_sheet = Image.open(os.path.join(HERO_DIR, "diver_side_run.png")).convert("RGBA")
    run_frames = [run_sheet.crop((i * 80, 0, (i + 1) * 80, 80)) for i in range(8)]

    # Gun in-hand scale: 42x13
    scaled_guns = [g.resize((42, 13), Image.NEAREST) for g in gun_frames]

    gun_map = [
        (0, -5, 0),  # Frame 0: Firing recoil kick (-5px)
        (0, -2, 0),  # Frame 1: Settling
        (0, 0, 0),   # Frame 2: Rest
        (1, 0, 0),   # Frame 3: Bolt lift
        (2, 0, 0),   # Frame 4: Bolt pull & casing
        (3, 0, 0),   # Frame 5: Bolt push
        (4, 0, 0),   # Frame 6: Bolt lock
        (0, 0, 0),   # Frame 7: Ready
    ]

    comp_frames = []
    for i in range(8):
        canvas = Image.new("RGBA", (104, 80), (11, 10, 31, 255))
        diver = run_frames[i]
        canvas.paste(diver, (0, 0), diver)

        g_idx, g_recoil, g_y = gun_map[i]
        gun = scaled_guns[g_idx]
        gx = 38 + g_recoil
        gy = 36 + g_y
        canvas.paste(gun, (gx, gy), gun)

        # Vivid muzzle flash on firing frame 0
        if i == 0:
            pix = canvas.load()
            fx, fy = gx + 41, gy + 5
            # White core
            for dy in range(-2, 3):
                for dx in range(-1, 4):
                    if math.hypot(dx, dy) <= 2.2 and 0 <= fx + dx < 104 and 0 <= fy + dy < 80:
                        pix[fx + dx, fy + dy] = FLASH_WHITE
            # Vivid gold corona & baffle vents
            for dy in range(-3, 4):
                for dx in range(-2, 6):
                    d = math.hypot(dx, dy)
                    if 2.2 < d <= 3.8 and 0 <= fx + dx < 104 and 0 <= fy + dy < 80:
                        pix[fx + dx, fy + dy] = FLASH_GOLD
                    elif 3.8 < d <= 5.0 and 0 <= fx + dx < 104 and 0 <= fy + dy < 80:
                        pix[fx + dx, fy + dy] = FLASH_ORANGE

        comp_frames.append(canvas)

    c_1x = comp_frames
    c_2x = [c.resize((208, 160), Image.NEAREST) for c in comp_frames]
    c_1x[0].save(os.path.join(REVIEW_DIR, "diver_aim_sniper_bolt_1x.gif"), save_all=True, append_images=c_1x[1:], duration=120, loop=0)
    c_1x[0].save(os.path.join(BRAIN_DIR, "diver_aim_sniper_bolt_1x.gif"), save_all=True, append_images=c_1x[1:], duration=120, loop=0)
    c_2x[0].save(os.path.join(REVIEW_DIR, "diver_aim_sniper_bolt_2x.gif"), save_all=True, append_images=c_2x[1:], duration=120, loop=0)
    c_2x[0].save(os.path.join(BRAIN_DIR, "diver_aim_sniper_bolt_2x.gif"), save_all=True, append_images=c_2x[1:], duration=120, loop=0)
    print("  [SAVED] diver_aim_sniper_bolt_1x.gif & 2x.gif")

# -------------------------------------------------------------------------
# 6. IN-FLIGHT SHOT & IMPACT SHEETS
# -------------------------------------------------------------------------
def build_shot_sheet():
    sheet = Image.new("RGBA", (32, 6), (0, 0, 0, 0))
    pix = sheet.load()
    for f in range(2):
        ox = f * 16
        for y in range(1, 5):
            for x in range(ox + 1, ox + 15):
                pix[x, y] = INK
        for x in range(ox + 2, ox + 13):
            pix[x, 2] = TRACER_PALE; pix[x, 3] = STEEL_LIGHT
        for x in range(ox + 5, ox + 14):
            pix[x, 2] = WHITE_HOT; pix[x, 3] = WHITE_HOT
        pix[ox + 14, 2] = WHITE_HOT; pix[ox + 14, 3] = STEEL_LIGHT; pix[ox + 15, 2] = TRACER_PALE
        if f == 0:
            pix[ox + 3, 1] = MINT_ACCENT; pix[ox + 6, 1] = MINT_ACCENT; pix[ox + 9, 1] = MINT_ACCENT
            pix[ox + 4, 4] = MINT_ACCENT; pix[ox + 7, 4] = MINT_ACCENT
        else:
            pix[ox + 4, 1] = MINT_ACCENT; pix[ox + 7, 1] = MINT_ACCENT; pix[ox + 10, 1] = MINT_ACCENT
            pix[ox + 3, 4] = MINT_ACCENT; pix[ox + 6, 4] = MINT_ACCENT
    save_and_mirror(sheet, "hero/shot_bolt_sniper.png")

def build_impact_sheet():
    sheet = Image.new("RGBA", (160, 32), (0, 0, 0, 0))
    pix = sheet.load()
    ox = 0 * 32
    for dy in range(-3, 4):
        for dx in range(-3, 4):
            dist = math.hypot(dx, dy)
            if dist <= 2.2: pix[ox + 16 + dx, 16 + dy] = WHITE_HOT
            elif dist <= 3.4: pix[ox + 16 + dx, 16 + dy] = TRACER_PALE
            elif dist <= 4.2: pix[ox + 16 + dx, 16 + dy] = INK
    ox = 1 * 32; cx, cy = ox + 16, 16
    for dy in range(-8, 9):
        for dx in range(-8, 9):
            dist = math.hypot(dx, dy)
            if 5.5 <= dist <= 7.5: pix[cx + dx, cy + dy] = WHITE_HOT
            elif 4.5 <= dist <= 8.5: pix[cx + dx, cy + dy] = TRACER_PALE
    pix[cx, cy] = WHITE_HOT; pix[cx - 1, cy] = TRACER_PALE; pix[cx + 1, cy] = TRACER_PALE
    for sx, sy in [(9, -4), (-8, 5), (6, 8), (-7, -6), (10, 3)]:
        pix[cx + sx, cy + sy] = WHITE_HOT; pix[cx + sx // 2, cy + sy // 2] = MINT_ACCENT
    ox = 2 * 32; cx, cy = ox + 16, 16
    for a in range(0, 360, 18):
        rad = math.radians(a)
        rx, ry = int(cx + (11 + math.sin(a * 4) * 0.8) * math.cos(rad)), int(cy + (11 + math.sin(a * 4) * 0.8) * math.sin(rad))
        if 0 <= rx < 160 and 0 <= ry < 32: pix[rx, ry] = TRACER_PALE
    for sx, sy in [(13, -6), (-12, 7), (8, 12), (-10, -9), (14, 4)]:
        if 0 <= cx + sx < 160 and 0 <= cy + sy < 32:
            pix[cx + sx, cy + sy] = STEEL_LIGHT; pix[cx + sx - 1, cy + sy] = MINT_ACCENT
    ox = 3 * 32; cx, cy = ox + 16, 16
    for a in range(0, 360, 36):
        rad = math.radians(a)
        rx, ry = int(cx + 13.5 * math.cos(rad)), int(cy + 13.5 * math.sin(rad))
        if 0 <= rx < 160 and 0 <= ry < 32: pix[rx, ry] = STEEL_LIGHT
    for sx, sy in [(15, -7), (-14, 8), (10, 14), (-12, -10)]:
        if 0 <= cx + sx < 160 and 0 <= cy + sy < 32: pix[cx + sx, cy + sy] = STEEL_DARK
    ox = 4 * 32; cx, cy = ox + 16, 16
    for sx, sy in [(7, -5), (-6, 4), (5, 6), (-5, -4)]:
        pix[cx + sx, cy + sy] = STEEL_DARK
    save_and_mirror(sheet, "fx/sniper_impact.png")

def main():
    print("=================================================================")
    print("  UPDATING DSR-50 SUITE & ENHANCING VIVID MUZZLE FLASHES         ")
    print("=================================================================")
    gun_frames = build_weapon_sheet()
    build_shot_sheet()
    build_impact_sheet()
    build_vivid_muzzle_spark()
    build_menu_pose(gun_frames[0])
    build_stand_sheet(gun_frames[0])
    build_diver_shoot_and_bolt_preview(gun_frames)
    print("\nSuite build completed successfully!\n")

if __name__ == "__main__":
    main()
