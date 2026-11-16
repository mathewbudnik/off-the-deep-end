#!/usr/bin/env python3
"""
tools/craft_four_items_suite.py
Pixel-by-pixel authentic 16-bit retro pixel art generator for the 4 Movement Items:
1. Scald Aura:
   - icons/icon_scald-aura.png (32x32)
   - hero/piece_scald-aura.png (64x64, 2f @ 6fps)
   - fx/scald_aura.png (96x96, 6f @ 10fps)
2. Slip Wake:
   - icons/icon_slip-wake.png (32x32)
   - hero/piece_slip-wake.png (64x64, 2f @ 6fps)
   - fx/slip_wake.png (64x64, 4f @ 4fps)
3. Barnacle Orbit:
   - icons/icon_barnacle-orbit.png (32x32)
   - hero/piece_barnacle-orbit.png (64x64, 2f @ 4fps)
   - fx/barnacle_orbiter.png (32x32, 4f @ 12fps)
   - fx/barnacle_hit.png (24x24, 4f @ 20fps)
4. Deadeye Stance:
   - icons/icon_deadeye-stance.png (32x32)
   - hero/piece_deadeye-stance.png (64x64, 2f @ 4fps)
   - vfx/deadeye_ready.png (64x64, 4f @ 12fps)
   - hero/shot_heavy.png (24x10, 2f @ 16fps)
"""

import os
import math
from PIL import Image

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_ASSETS = os.path.join(SCRIPT_DIR, "..", "assets")

INK = (7, 6, 15, 255)       # #07060F / #0B0A1F
TRANS = (0, 0, 0, 0)
WHITE = (255, 255, 255, 255)

# Palettes
# Plasma Orange (Scald Aura)
PL_HOT  = (255, 250, 210, 255)
PL_HI   = (255, 195, 60, 255)
PL_MAIN = (255, 138, 26, 255)   # #FF8A1A
PL_DEEP = (185, 65, 15, 255)
PL_DARK = (110, 30, 10, 255)

# Cryo Cyan (Slip Wake)
CR_HOT  = (240, 255, 255, 255)
CR_HI   = (175, 245, 255, 255)
CR_MAIN = (127, 230, 255, 255)  # #7FE6FF
CR_DEEP = (45, 140, 200, 255)
CR_DARK = (15, 55, 110, 255)

# Nanite Violet (Barnacle Orbit)
NA_HOT  = (250, 230, 255, 255)
NA_HI   = (225, 160, 255, 255)
NA_MAIN = (192, 107, 255, 255)  # #C06BFF
NA_DEEP = (125, 45, 185, 255)
NA_DARK = (60, 18, 95, 255)
SHELL_HI   = (190, 180, 195, 255)
SHELL_MID  = (130, 115, 140, 255)
SHELL_DARK = (65, 50, 75, 255)

# Mint & White (Deadeye Stance)
MT_HOT  = (245, 255, 250, 255)
MT_HI   = (175, 250, 225, 255)
MT_MAIN = (124, 245, 208, 255)  # #7CF5D0
MT_DEEP = (45, 170, 135, 255)
MT_DARK = (15, 75, 60, 255)

# Diver Base Tones (for piece integration)
D_MINT  = (124, 245, 208, 255)
D_STEEL = (61, 71, 95, 255)
D_CHAR  = (21, 19, 36, 255)

def craft_icons():
    print("Crafting Item Icons (32x32)...")
    icons_dir = os.path.join(ROOT_ASSETS, "icons")
    os.makedirs(icons_dir, exist_ok=True)

    # 1. icon_scald-aura.png: Boiling heat ring with rising steam & embers
    im1 = Image.new("RGBA", (32, 32), TRANS)
    p1 = im1.load()
    # Centered circular boiling ring (radius 10)
    for y in range(4, 28):
        for x in range(4, 28):
            d = math.hypot(x - 16, y - 16)
            if 8.5 <= d <= 12.5:
                # Ring perimeter outline
                if d > 11.5 or d < 9.5:
                    p1[x, y] = INK
                elif 9.5 <= d <= 10.5:
                    p1[x, y] = PL_HOT if y < 16 else PL_HI
                else:
                    p1[x, y] = PL_MAIN if (x + y) % 3 != 0 else PL_HI
    # Boiling bubbles & steam vents rising
    steam_px = [(16, 6), (15, 5), (17, 7), (12, 8), (11, 7), (20, 8), (21, 7), (16, 2), (15, 3), (12, 4), (20, 4)]
    for sx, sy in steam_px:
        p1[sx, sy] = PL_HI if sy > 4 else PL_HOT
    # Dark core & heat convection waves
    for x in range(13, 20):
        p1[x, 15] = PL_MAIN
        p1[x, 16] = PL_DEEP
        p1[x, 17] = PL_HOT
    im1.save(os.path.join(icons_dir, "icon_scald-aura.png"))

    # 2. icon_slip-wake.png: Curved cold wake streak flaring off diver boot
    im2 = Image.new("RGBA", (32, 32), TRANS)
    p2 = im2.load()
    # Armored Diver Boot silhouette (top left to center)
    for y in range(8, 22):
        for x in range(6, 20):
            if (x - 6)*0.8 + (y - 8)*1.1 < 14:
                p2[x, y] = D_MINT if x < 12 else D_STEEL
    # Boot sole & tread
    for x in range(6, 18):
        p2[x, 21] = INK
        p2[x, 20] = D_CHAR
    # Outer boot ink
    for y in range(7, 23):
        for x in range(5, 21):
            if p2[x, y] != TRANS:
                for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                    if p2[x + dx, y + dy] == TRANS:
                        p2[x + dx, y + dy] = INK
    # Curved icy wake streaks curling out bottom right
    for k in range(16):
        wx = 14 + k
        wy = int(21 - math.sin(k / 15 * math.pi) * 8 + (k * 0.4))
        if 0 <= wx < 32 and 0 <= wy < 32:
            p2[wx, wy] = CR_HOT if k < 6 else CR_HI
            if wy + 1 < 32: p2[wx, wy + 1] = CR_MAIN
            if wy + 2 < 32: p2[wx, wy + 2] = CR_DEEP
            if wy + 3 < 32: p2[wx, wy + 3] = INK
            # Upper frost sparkles
            if k % 4 == 0 and wy - 2 >= 0:
                p2[wx, wy - 2] = WHITE
                p2[wx, wy - 1] = CR_HOT
    im2.save(os.path.join(icons_dir, "icon_slip-wake.png"))

    # 3. icon_barnacle-orbit.png: Two spiky nanite barnacles orbiting on circular track
    im3 = Image.new("RGBA", (32, 32), TRANS)
    p3 = im3.load()
    # Faint nanite orbital track
    for y in range(4, 28):
        for x in range(4, 28):
            d = math.hypot(x - 16, y - 16)
            if 10.5 <= d <= 12.0:
                p3[x, y] = NA_DARK if (x + y) % 2 == 0 else NA_DEEP
    # Barnacle 1: Top-Right (cx=22, cy=10)
    draw_mini_barnacle(p3, 22, 10, NA_MAIN, NA_HOT)
    # Barnacle 2: Bottom-Left (cx=10, cy=22)
    draw_mini_barnacle(p3, 10, 22, NA_MAIN, NA_HOT)
    # Orbital kinetic motion chevrons
    for ox, oy in [(25, 17), (24, 18), (7, 14), (8, 15)]:
        p3[ox, oy] = NA_HI
    im3.save(os.path.join(icons_dir, "icon_barnacle-orbit.png"))

    # 4. icon_deadeye-stance.png: Tactical sniper scope crosshair over orange visor slit
    im4 = Image.new("RGBA", (32, 32), TRANS)
    p4 = im4.load()
    # Helmet visor silhouette in background
    for y in range(12, 21):
        for x in range(6, 26):
            p4[x, y] = INK if (y in (12, 20) or x in (6, 25)) else PL_MAIN
    for x in range(8, 24):
        p4[x, 15] = PL_HOT
        p4[x, 16] = PL_HI
    # Crisp Tactical Scope Reticle in White & Mint
    # 4 Corner brackets (radius 10)
    for bx, by, sx, sy in [(6, 6, 1, 1), (25, 6, -1, 1), (6, 25, 1, -1), (25, 25, -1, -1)]:
        for i in range(5):
            p4[bx + i*sx, by] = WHITE
            p4[bx, by + i*sy] = WHITE
            p4[bx + i*sx, by + sy] = INK
            p4[bx + sx, by + i*sy] = INK
    # Crosshair ticks (4px on each side)
    for x in range(10, 14): p4[x, 16] = MT_HOT
    for x in range(19, 23): p4[x, 16] = MT_HOT
    for y in range(10, 14): p4[16, y] = MT_HOT
    for y in range(19, 23): p4[16, y] = MT_HOT
    # Center targeting pip & glint
    p4[16, 16] = WHITE
    p4[15, 16] = MT_MAIN
    p4[17, 16] = MT_MAIN
    p4[16, 15] = MT_MAIN
    p4[16, 17] = MT_MAIN
    im4.save(os.path.join(icons_dir, "icon_deadeye-stance.png"))

def draw_mini_barnacle(pix, cx, cy, glow, hot):
    """Draws a 7x7 spiky bio-mechanical barnacle"""
    for dy in range(-3, 4):
        for dx in range(-3, 4):
            r = math.hypot(dx, dy)
            if r <= 3.2:
                if r >= 2.4:
                    pix[cx + dx, cy + dy] = INK
                elif r <= 1.2:
                    pix[cx + dx, cy + dy] = hot if (dx == 0 and dy == 0) else glow
                else:
                    pix[cx + dx, cy + dy] = SHELL_MID if dx < 0 else SHELL_DARK
    # Spiky rim crowns
    for sx, sy in [(-3, -2), (3, -2), (-2, 3), (2, 3)]:
        pix[cx + sx, cy + sy] = SHELL_HI
        pix[cx + sx - 1, cy + sy] = INK

def craft_hero_pieces():
    print("Crafting Hero Pieces (64x64)...")
    hero_dir = os.path.join(ROOT_ASSETS, "hero")
    os.makedirs(hero_dir, exist_ok=True)

    # 1. piece_scald-aura.png: 64x64, 2 frames @ 6fps (128x64)
    # Heat exhaust vents on shoulders and collar glowing orange
    im_sa = Image.new("RGBA", (128, 64), TRANS)
    p_sa = im_sa.load()
    for f in range(2):
        ox = f * 64
        # Left shoulder vent (x: 23..27, y: 31..35)
        # Right shoulder vent (x: 37..41, y: 31..35)
        # Collar heat radiator (x: 29..35, y: 34..37)
        hot = PL_HOT if f == 0 else WHITE
        hi  = PL_HI  if f == 0 else PL_HOT
        main= PL_MAIN if f == 0 else PL_HI
        for sx in [23, 37]:
            for dy in range(4):
                for dx in range(5):
                    if dx in (0, 4) or dy in (0, 3):
                        p_sa[ox + sx + dx, 31 + dy] = INK
                    else:
                        p_sa[ox + sx + dx, 31 + dy] = hi
            p_sa[ox + sx + 2, 32] = hot
            # Micro heat exhaust jet
            p_sa[ox + sx + 2, 29] = main
            p_sa[ox + sx + 2, 30] = hi
        # Collar thermal mesh
        for x in range(29, 36):
            p_sa[ox + x, 34] = INK
            p_sa[ox + x, 37] = INK
            p_sa[ox + x, 35] = hi if x % 2 == 0 else main
            p_sa[ox + x, 36] = main if x % 2 == 0 else PL_DEEP
    im_sa.save(os.path.join(hero_dir, "piece_scald-aura.png"))

    # 2. piece_slip-wake.png: 64x64, 2 frames @ 6fps (128x64)
    # Frosted hydro-fins on diver boots
    im_sw = Image.new("RGBA", (128, 64), TRANS)
    p_sw = im_sw.load()
    for f in range(2):
        ox = f * 64
        # Left boot fin (x: 23..27, y: 50..56)
        # Right boot fin (x: 36..41, y: 50..56)
        fin_shift = 1 if f == 1 else 0
        for fx, fy in [(23, 50), (37, 50)]:
            for i in range(6):
                p_sw[ox + fx - i, fy + i + fin_shift] = CR_HI
                p_sw[ox + fx - i, fy + i + 1 + fin_shift] = CR_MAIN
                p_sw[ox + fx - i, fy + i + 2 + fin_shift] = INK
                p_sw[ox + fx - i + 1, fy + i + fin_shift] = CR_HOT
    im_sw.save(os.path.join(hero_dir, "piece_slip-wake.png"))

    # 3. piece_barnacle-orbit.png: 64x64, 2 frames @ 4fps (128x64)
    # Barnacle cluster fused onto the back tank
    im_bo = Image.new("RGBA", (128, 64), TRANS)
    p_bo = im_bo.load()
    for f in range(2):
        ox = f * 64
        # Back tank cluster at x: 20..26, y: 26..35
        glow = NA_MAIN if f == 0 else NA_HOT
        # Barnacle shell 1
        draw_mini_barnacle(p_bo, ox + 22, 28, glow, NA_HOT)
        # Barnacle shell 2
        draw_mini_barnacle(p_bo, ox + 23, 33, glow, NA_HOT)
        # Rooting tendrils connecting to diver suit
        p_bo[ox + 26, 30] = INK
        p_bo[ox + 26, 31] = NA_DEEP
        p_bo[ox + 26, 32] = INK
    im_bo.save(os.path.join(hero_dir, "piece_barnacle-orbit.png"))

    # 4. piece_deadeye-stance.png: 64x64, 2 frames @ 4fps (128x64)
    # Flip-down targeting monocle over right eye on helmet
    im_ds = Image.new("RGBA", (128, 64), TRANS)
    p_ds = im_ds.load()
    for f in range(2):
        ox = f * 64
        # Targeting lens over eye (x: 35..39, y: 16..20)
        # Metal flip arm from helmet brow (x: 33..37, y: 13..16)
        p_ds[ox + 34, 13] = INK
        p_ds[ox + 35, 14] = S_MID = (139, 155, 180, 255)
        p_ds[ox + 36, 15] = S_HI  = (223, 231, 242, 255)
        # Lens ring
        for y in range(16, 21):
            for x in range(35, 40):
                if x in (35, 39) or y in (16, 20):
                    p_ds[ox + x, y] = INK
                else:
                    p_ds[ox + x, y] = MT_HOT if (f == 1 and x == 37 and y == 18) else MT_MAIN
        # Crosshair glint
        p_ds[ox + 37, 18] = WHITE
    im_ds.save(os.path.join(hero_dir, "piece_deadeye-stance.png"))

def craft_fx_sheets():
    print("Crafting In-World Effects...")
    fx_dir = os.path.join(ROOT_ASSETS, "fx")
    vfx_dir = os.path.join(ROOT_ASSETS, "vfx")
    hero_dir = os.path.join(ROOT_ASSETS, "hero")
    os.makedirs(fx_dir, exist_ok=True)
    os.makedirs(vfx_dir, exist_ok=True)

    # 1. fx/scald_aura.png: 96x96, 6 frames @ 10fps (576x96)
    # Shimmering heat ring, radius ~46 world units (44px on sheet), bubbles rising
    im_sa = Image.new("RGBA", (96 * 6, 96), TRANS)
    p_sa = im_sa.load()
    for f in range(6):
        ox = f * 96
        # Heat convection ring radius ~38..44
        phase_ang = f * (math.pi / 3)
        for y in range(2, 94):
            for x in range(2, 94):
                d = math.hypot(x - 48, y - 48)
                ang = math.atan2(y - 48, x - 48)
                wave = math.sin(ang * 8 + phase_ang) * 1.5
                eff_d = d + wave
                if 38 <= eff_d <= 43:
                    if eff_d > 42 or eff_d < 39:
                        p_sa[ox + x, y] = INK if (x + y + f) % 2 == 0 else PL_DARK
                    elif 40 <= eff_d <= 41:
                        p_sa[ox + x, y] = PL_HOT if (x * 7 + y * 3 + f) % 5 == 0 else PL_MAIN
                    else:
                        p_sa[ox + x, y] = PL_HI
        # Rising boiling bubbles around perimeter
        for b_i in range(8):
            b_ang = b_i * (math.pi / 4) + (f * 0.15)
            b_r = 34 + (f * 2 + b_i * 3) % 10
            bx = int(48 + math.cos(b_ang) * b_r)
            by = int(48 + math.sin(b_ang) * b_r)
            if 2 <= bx < 94 and 2 <= by < 94:
                p_sa[ox + bx, by] = PL_HOT
                p_sa[ox + bx + 1, by] = PL_HI
                p_sa[ox + bx, by + 1] = INK
    im_sa.save(os.path.join(fx_dir, "scald_aura.png"))

    # 2. fx/slip_wake.png: 64x64, 4 frames (256x64)
    # Patch of supercooled icy water, bright then breaking up
    im_sw = Image.new("RGBA", (64 * 4, 64), TRANS)
    p_sw = im_sw.load()
    for f in range(4):
        ox = f * 64
        # Needle crystals radiating
        crystal_len = [18, 22, 16, 10][f]
        alpha_prob  = [1.0, 0.85, 0.55, 0.25][f]
        for c_i in range(8):
            ang = c_i * (math.pi / 4) + (c_i * 0.2)
            for step in range(crystal_len):
                if (step * 7 + f * 3) % 10 > alpha_prob * 10:
                    continue
                cx = int(32 + math.cos(ang) * step)
                cy = int(32 + math.sin(ang) * step)
                if 1 <= cx < 63 and 1 <= cy < 63:
                    c = WHITE if step < 4 else (CR_HOT if step < 9 else (CR_MAIN if step < 14 else CR_DEEP))
                    p_sw[ox + cx, cy] = c
                    # Outline
                    if step % 2 == 0:
                        p_sw[ox + cx + 1, cy] = INK
    im_sw.save(os.path.join(fx_dir, "slip_wake.png"))

    # 3. fx/barnacle_orbiter.png: 32x32, 4 frames @ 12fps (128x32)
    # Spinning bio-mechanical barnacle with glowing tip
    im_bo = Image.new("RGBA", (32 * 4, 32), TRANS)
    p_bo = im_bo.load()
    for f in range(4):
        ox = f * 32
        rot = f * (math.pi / 2)
        for y in range(8, 24):
            for x in range(8, 24):
                dx = x - 16
                dy = y - 16
                rx = dx * math.cos(rot) - dy * math.sin(rot)
                ry = dx * math.sin(rot) + dy * math.cos(rot)
                r = math.hypot(rx, ry)
                if r <= 6.5:
                    if r > 5.2:
                        p_bo[ox + x, y] = INK
                    elif r <= 2.2:
                        p_bo[ox + x, y] = NA_HOT if (f % 2 == 0) else WHITE
                    elif rx > 0:
                        p_bo[ox + x, y] = NA_MAIN
                    else:
                        p_bo[ox + x, y] = SHELL_MID
        # Spinning spiky tooth
        tip_x = int(16 + math.cos(rot) * 7)
        tip_y = int(16 + math.sin(rot) * 7)
        p_bo[ox + tip_x, tip_y] = NA_HOT
    im_bo.save(os.path.join(fx_dir, "barnacle_orbiter.png"))

    # 4. fx/barnacle_hit.png: 24x24, 4 frames @ 20fps (96x24)
    # Shell-chip burst on foe
    im_bh = Image.new("RGBA", (24 * 4, 24), TRANS)
    p_bh = im_bh.load()
    for f in range(4):
        ox = f * 24
        # Flying shards
        shard_r = 3 + f * 3.5
        for s_i in range(6):
            s_ang = s_i * (math.pi / 3) + 0.3
            sx = int(12 + math.cos(s_ang) * shard_r)
            sy = int(12 + math.sin(s_ang) * shard_r)
            if 1 <= sx < 23 and 1 <= sy < 23:
                p_bh[ox + sx, sy] = NA_HOT if f < 2 else NA_MAIN
                p_bh[ox + sx + 1, sy] = INK
                p_bh[ox + sx, sy + 1] = SHELL_HI
    im_bh.save(os.path.join(fx_dir, "barnacle_hit.png"))

    # 5. vfx/deadeye_ready.png: 64x64, 4 frames @ 12fps (256x64)
    # 4 reticle corners closing in plus white lens glint
    im_dr = Image.new("RGBA", (64 * 4, 64), TRANS)
    p_dr = im_dr.load()
    for f in range(4):
        ox = f * 64
        # Distance closes in from 24 down to 14
        r = int(24 - f * 2.8)
        # 4 corners
        for cx_s, cy_s in [(-1, -1), (1, -1), (-1, 1), (1, 1)]:
            cx = 32 + cx_s * r
            cy = 32 + cy_s * r
            for i in range(7):
                p_dr[ox + cx - cx_s * i, cy] = WHITE
                p_dr[ox + cx, cy - cy_s * i] = WHITE
                p_dr[ox + cx - cx_s * i, cy + cy_s] = INK
                p_dr[ox + cx + cx_s, cy - cy_s * i] = INK
        # Center piercing glint
        glint_w = [1, 2, 4, 2][f]
        for gx in range(32 - glint_w, 32 + glint_w + 1):
            p_dr[ox + gx, 32] = WHITE
        for gy in range(32 - glint_w, 32 + glint_w + 1):
            p_dr[ox + 32, gy] = WHITE
    im_dr.save(os.path.join(vfx_dir, "deadeye_ready.png"))

    # 6. hero/shot_heavy.png: 24x10, 2 frames @ 16fps (48x10)
    # Fat mint-white slug with hard tracer
    im_sh = Image.new("RGBA", (48, 10), TRANS)
    p_sh = im_sh.load()
    for f in range(2):
        ox = f * 24
        # Slug length 14, height 6 (y: 2..7, x: 8..21)
        for y in range(2, 8):
            for x in range(8, 22):
                if y in (2, 7) or x == 21:
                    p_sh[ox + x, y] = INK
                elif y in (3, 6):
                    p_sh[ox + x, y] = MT_MAIN
                else:
                    p_sh[ox + x, y] = WHITE if x >= 14 else MT_HOT
        # Nose cone bevel
        p_sh[ox + 21, 3] = INK
        p_sh[ox + 21, 6] = INK
        p_sh[ox + 22, 4] = INK
        p_sh[ox + 22, 5] = INK
        p_sh[ox + 21, 4] = WHITE
        p_sh[ox + 21, 5] = WHITE
        # Tracer trail left (x: 0..7)
        for x in range(0, 8):
            t_col = MT_HOT if (x + f) % 2 == 0 else MT_MAIN
            p_sh[ox + x, 4] = t_col
            p_sh[ox + x, 5] = t_col
            p_sh[ox + x, 3] = INK if x > 3 else TRANS
            p_sh[ox + x, 6] = INK if x > 3 else TRANS
    im_sh.save(os.path.join(hero_dir, "shot_heavy.png"))

if __name__ == "__main__":
    craft_icons()
    craft_hero_pieces()
    craft_fx_sheets()
    print("All 4 Movement Items Crafted Successfully!")
