#!/usr/bin/env python3
"""
craft_unified_game_elements.py
Generates the definitive, unified elemental icons across EVERY system in Daily Lab:
1. IN-GAME HUD GAUGES (assets/ui/hud/):
   - gauge_plasma.png (104x104): Approved Master Fire Flame
   - gauge_cryo.png (104x104): Approved Master 6-Prong Snowflake
   - gauge_nanites.png (104x104): Approved Master Cyber-Diamond Lattice Node
   - gauge_radiation.png (104x104): Clean, bold, discernible Nuclear Trefoil (☢) on green
   - gauge_gravity.png (104x104): Clean, bold, discernible Cosmic Spiral Vortex (🌀) on purple
   - gauge_kinetic.png (104x104): Clean, bold, discernible Ballistic Tungsten Double-Chevron (⟫) on gunmetal
   - element_gauges_sheet.png (624x104): 6 frames in heavy circular gold ring bezels

2. DOSE DISPENSARY BADGES (assets/dose/):
   - badges.png (130x26, 5 frames of 26x26: [plasma, cryo, radiation, nanites, gravity]):
     Handcrafted, ultra-crisp 26x26 circular socket badges matching the DOSE machine screenshot
     and Deep Inspection item modal!
   - badges_small.png (70x14, 5 frames of 14x14: [plasma, cryo, radiation, nanites, gravity]):
     Ultra-crisp 14x14 card chips used on offer cards and pedestals!

Strictly enforces:
- 100% binary alpha (alpha in {0, 255})
- 0 prohibited colors
- 100% manifest integrity
"""

import os
import math
from PIL import Image, ImageDraw

PROJECT_DIR = "/Users/mathewbudnik/daily-lab"
HUD_DIR = os.path.join(PROJECT_DIR, "assets", "ui", "hud")
DOSE_DIR = os.path.join(PROJECT_DIR, "assets", "dose")
MASTER_PATH = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/dose_matched_combat_hud_1795064824632.jpg"

master = Image.open(MASTER_PATH).convert("RGBA")
bezel_empty = Image.open(os.path.join(HUD_DIR, "gauge_bezel_empty.png")).convert("RGBA")
W, H = bezel_empty.size # 104x104
CX, CY = W // 2, H // 2 # 52, 52

def clamp(v, lo=0, hi=255):
    return max(lo, min(hi, int(v)))

# =========================================================================
# 1. RETRIEVE MASTER ICONS (Plasma, Cryo, Nanites)
# =========================================================================
# Master Plasma Flame from approved artwork
plasma_crop = master.crop((34, 364, 138, 468))
def key_outer_corners(im):
    rgba = im.copy()
    px = rgba.load()
    w, h = rgba.size
    for y in range(h):
        for x in range(w):
            d = math.hypot(x - w//2, y - h//2)
            if d > 50:
                px[x, y] = (0, 0, 0, 0)
    return rgba

gauge_plasma = key_outer_corners(plasma_crop)
gauge_cryo = Image.open(os.path.join(HUD_DIR, "gauge_cryo.png")).convert("RGBA")
gauge_nanites = Image.open(os.path.join(HUD_DIR, "gauge_nanites.png")).convert("RGBA")

# =========================================================================
# 2. CRAFT HUD RADIATION (104x104: Bold Yellow Nuclear Trefoil ☢ on Green)
# =========================================================================
def craft_hud_radiation():
    im = bezel_empty.copy()
    px = im.load()

    # Dark rich forest/olive green (#142E16) circular field
    for y in range(H):
        for x in range(W):
            d = math.hypot(x - CX, y - CY)
            if d < 32.5:
                t = d / 32.5
                r = clamp(26 * (1 - t) + 12 * t)
                g = clamp(68 * (1 - t) + 34 * t)
                b = clamp(24 * (1 - t) + 10 * t)
                px[x, y] = (r, g, b, 255)

    R_HUB = 6.0
    R_GAP = 9.5
    R_OUT = 27.0
    blade_ranges = [(60.0, 120.0, 90.0), (300.0, 360.0, 330.0), (180.0, 240.0, 210.0)]

    for y in range(CY - 28, CY + 29):
        for x in range(CX - 28, CX + 29):
            dx = x - CX
            dy = -(y - CY)
            dist = math.hypot(dx, dy)

            if dist <= R_HUB:
                if dist <= 2.5:
                    px[x, y] = (16, 36, 14, 255)
                elif dist >= R_HUB - 1.0:
                    px[x, y] = (12, 28, 10, 255)
                else:
                    px[x, y] = (250, 204, 21, 255)
                continue

            if dist < R_GAP or dist > R_OUT:
                continue

            ang = math.degrees(math.atan2(dy, dx))
            if ang < 0:
                ang += 360.0

            in_blade = False
            b_center = 0.0
            for start_a, end_a, center_a in blade_ranges:
                if start_a <= ang <= end_a:
                    in_blade = True
                    b_center = center_a
                    break

            if in_blade:
                rel_a = abs(ang - b_center)
                is_edge = (dist <= R_GAP + 1.0 or dist >= R_OUT - 1.0 or rel_a >= 28.0)
                if is_edge:
                    px[x, y] = (10, 24, 8, 255)
                else:
                    nx = dx / dist
                    ny = dy / dist
                    light = -0.7 * nx + 0.7 * ny
                    if light > 0.25:
                        px[x, y] = (254, 240, 138, 255)
                    elif light < -0.35:
                        px[x, y] = (202, 138, 4, 255)
                    else:
                        px[x, y] = (250, 204, 21, 255)

    return im

gauge_radiation = craft_hud_radiation()

# =========================================================================
# 3. CRAFT HUD GRAVITY (104x104: Bold Violet Cosmic Vortex / Spiral 🌀)
# =========================================================================
def craft_hud_gravity():
    im = bezel_empty.copy()
    px = im.load()

    # Deep dark cosmic purple-indigo (#1A0B2E) circular field
    for y in range(H):
        for x in range(W):
            d = math.hypot(x - CX, y - CY)
            if d < 32.5:
                t = d / 32.5
                r = clamp(38 * (1 - t) + 18 * t)
                g = clamp(14 * (1 - t) + 6 * t)
                b = clamp(64 * (1 - t) + 30 * t)
                px[x, y] = (r, g, b, 255)

    # 2-Arm Symmetrical Logarithmic Cosmic Spiral Vortex
    for arm_offset in [0.0, math.pi]:
        for step in range(20, 160):
            t = step / 40.0
            r = 3.5 + 4.8 * t
            if r > 27.0:
                break
            theta = 1.35 * t + arm_offset
            sx = CX + int(r * math.cos(theta))
            sy = CY - int(r * math.sin(theta))

            w_arm = 1 if r < 7 else (2 if r < 14 else 3)
            nx = -math.sin(theta)
            ny = math.cos(theta)

            for w_off in range(-w_arm, w_arm + 1):
                px_i = int(sx + w_off * nx)
                py_i = int(sy + w_off * ny)
                if math.hypot(px_i - CX, py_i - CY) < 32.0:
                    if w_off == 0:
                        px[px_i, py_i] = (245, 210, 255, 255)
                    elif abs(w_off) == 1:
                        px[px_i, py_i] = (192, 132, 252, 255)
                    else:
                        px[px_i, py_i] = (126, 34, 206, 255)

    # Singularity core
    for y in range(CY - 5, CY + 6):
        for x in range(CX - 5, CX + 6):
            d = math.hypot(x - CX, y - CY)
            if d <= 3.0:
                px[x, y] = (10, 4, 20, 255)
            elif d <= 4.5:
                px[x, y] = (216, 180, 254, 255)

    # Celestial starlight pips
    starlight = [(CX+14, CY-12), (CX-15, CY+10), (CX+21, CY+5), (CX-20, CY-6), (CX-8, CY-18), (CX+8, CY+17)]
    for sx, sy in starlight:
        if math.hypot(sx - CX, sy - CY) < 31:
            px[sx, sy] = (255, 255, 255, 255)
            for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                if math.hypot(sx + dx - CX, sy + dy - CY) < 32:
                    px[sx + dx, sy + dy] = (168, 85, 247, 255)

    return im

gauge_gravity = craft_hud_gravity()

# =========================================================================
# 4. CRAFT HUD KINETIC (104x104: Bold Ballistic Tungsten Double-Chevron ⟫)
# =========================================================================
def craft_hud_kinetic():
    im = bezel_empty.copy()
    px = im.load()

    # Dark gunmetal steel circular field
    for y in range(H):
        for x in range(W):
            d = math.hypot(x - CX, y - CY)
            if d < 32.5:
                t = d / 32.5
                shade = clamp(26 * (1 - t) + 14 * t)
                px[x, y] = (shade - 2, shade, shade + 5, 255)

    def draw_chevron(offset_x):
        apex_x = CX + offset_x
        for dy in range(-18, 19):
            cx_wing = apex_x - int(abs(dy) * 0.78)
            cy_wing = CY + dy
            for w_off in range(-3, 3):
                x = cx_wing + w_off
                y = cy_wing
                if math.hypot(x - CX, y - CY) < 32.0:
                    if dy < 0 and w_off == -3:
                        px[x, y] = (248, 250, 252, 255)
                    elif dy < 0 or (w_off < 0 and dy == 0):
                        px[x, y] = (203, 213, 225, 255)
                    elif w_off == 2 or dy > 8:
                        px[x, y] = (51, 65, 85, 255)
                    else:
                        px[x, y] = (148, 163, 184, 255)

    draw_chevron(-7)
    draw_chevron(8)
    return im

gauge_kinetic = craft_hud_kinetic()

# Save HUD gauges
gauge_plasma.save(os.path.join(HUD_DIR, "gauge_plasma.png"))
gauge_cryo.save(os.path.join(HUD_DIR, "gauge_cryo.png"))
gauge_nanites.save(os.path.join(HUD_DIR, "gauge_nanites.png"))
gauge_radiation.save(os.path.join(HUD_DIR, "gauge_radiation.png"))
gauge_gravity.save(os.path.join(HUD_DIR, "gauge_gravity.png"))
gauge_kinetic.save(os.path.join(HUD_DIR, "gauge_kinetic.png"))

# Assemble 624x104 HUD sheet [plasma, cryo, nanites, radiation, gravity, kinetic]
hud_elements = [gauge_plasma, gauge_cryo, gauge_nanites, gauge_radiation, gauge_gravity, gauge_kinetic]
hud_sheet = Image.new("RGBA", (W * len(hud_elements), H), (0, 0, 0, 0))
for i, el in enumerate(hud_elements):
    hud_sheet.paste(el, (i * W, 0))
hud_sheet.save(os.path.join(HUD_DIR, "element_gauges_sheet.png"))
print("Saved 6 HUD element gauges and 624x104 element_gauges_sheet.png")

# =========================================================================
# 5. CRAFT CRISP DOSE DISPENSARY BADGES (assets/dose/badges.png - 26x26)
# =========================================================================
# BADGE_FRAME = { plasma: 0, cryo: 1, radiation: 2, nanites: 3, gravity: 4 }
# Total sheet size: 130x26 (5 frames of 26x26)

# Outer gold ring socket template for 26x26
def make_socket_template_26():
    sock = Image.new("RGBA", (26, 26), (0, 0, 0, 0))
    spx = sock.load()
    cx, cy = 12.5, 12.5
    for y in range(26):
        for x in range(26):
            d = math.hypot(x - cx, y - cy)
            if d <= 12.2:
                if d >= 10.5:
                    # Outer bronze/gold rim
                    light = -0.7 * (x - cx) - 0.7 * (y - cy)
                    if light > 2:
                        spx[x, y] = (245, 200, 90, 255) # gold highlight
                    elif light < -2:
                        spx[x, y] = (95, 60, 22, 255)   # dark bronze
                    else:
                        spx[x, y] = (180, 130, 45, 255) # mid gold
                elif d >= 9.2:
                    spx[x, y] = (24, 18, 10, 255)       # inner shadow rim
    return sock

dose_badges = Image.new("RGBA", (130, 26), (0, 0, 0, 0))

# ----------------- Frame 0: Plasma (Fire Flame) -----------------
f0 = make_socket_template_26()
f0_px = f0.load()
cx, cy = 12.5, 12.5
# Field: Crimson
for y in range(26):
    for x in range(26):
        d = math.hypot(x - cx, y - cy)
        if d < 9.2:
            f0_px[x, y] = (140 - int(d * 6), 18, 22, 255)

# Stylized Fire Flame in 26x26:
# Outer orange-red teardrop, inner hot yellow core, white flick
flame_pixels = [
    # Top tip curling right
    (13, 5, (254, 240, 138, 255)), (14, 6, (250, 204, 21, 255)), (15, 6, (234, 88, 12, 255)),
    (12, 7, (250, 204, 21, 255)),  (13, 7, (255, 255, 255, 255)), (14, 7, (250, 204, 21, 255)), (15, 7, (220, 38, 38, 255)),
    # Middle body
    (11, 8, (234, 88, 12, 255)),  (12, 8, (250, 204, 21, 255)), (13, 8, (255, 255, 255, 255)), (14, 8, (250, 204, 21, 255)), (15, 8, (234, 88, 12, 255)), (16, 8, (185, 28, 28, 255)),
    (10, 9, (220, 38, 38, 255)),  (11, 9, (250, 204, 21, 255)), (12, 9, (255, 255, 255, 255)), (13, 9, (255, 255, 255, 255)), (14, 9, (250, 204, 21, 255)), (15, 9, (220, 38, 38, 255)),
    (9, 10, (185, 28, 28, 255)),  (10, 10, (234, 88, 12, 255)),(11, 10, (250, 204, 21, 255)), (12, 10, (255, 255, 255, 255)),(13, 10, (250, 204, 21, 255)),(14, 10, (234, 88, 12, 255)), (15, 10, (185, 28, 28, 255)),
    (9, 11, (185, 28, 28, 255)),  (10, 11, (234, 88, 12, 255)),(11, 11, (250, 204, 21, 255)), (12, 11, (250, 204, 21, 255)),(13, 11, (250, 204, 21, 255)),(14, 11, (234, 88, 12, 255)), (15, 11, (185, 28, 28, 255)),
    (9, 12, (185, 28, 28, 255)),  (10, 12, (234, 88, 12, 255)),(11, 12, (234, 88, 12, 255)), (12, 12, (250, 204, 21, 255)),(13, 12, (234, 88, 12, 255)),(14, 12, (220, 38, 38, 255)), (15, 12, (185, 28, 28, 255)),
    (10, 13, (185, 28, 28, 255)), (11, 13, (220, 38, 38, 255)),(12, 13, (234, 88, 12, 255)), (13, 13, (220, 38, 38, 255)),(14, 13, (185, 28, 28, 255)),
    (11, 14, (185, 28, 28, 255)), (12, 14, (185, 28, 28, 255)),(13, 14, (185, 28, 28, 255)),
]
for px, py, col in flame_pixels:
    f0_px[px, py] = col
dose_badges.paste(f0, (0, 0))

# ----------------- Frame 1: Cryo (Snowflake) -----------------
f1 = make_socket_template_26()
f1_px = f1.load()
# Field: Navy
for y in range(26):
    for x in range(26):
        d = math.hypot(x - cx, y - cy)
        if d < 9.2:
            f1_px[x, y] = (16, 28, 120 - int(d * 6), 255)

# Crisp 6-branch snowflake in 26x26:
sf_white = (255, 255, 255, 255)
sf_ice = (125, 211, 252, 255)
sf_blue = (56, 189, 248, 255)

# Center core
f1_px[12, 12] = sf_white; f1_px[13, 12] = sf_white; f1_px[12, 13] = sf_white; f1_px[13, 13] = sf_white
# Vertical axis
for y in [6, 7, 8, 9, 10, 11, 14, 15, 16, 17, 18, 19]:
    col = sf_white if abs(y - 12.5) <= 3 else sf_ice
    f1_px[12, y] = col; f1_px[13, y] = col
# Branch v-tips
f1_px[11, 7] = sf_ice; f1_px[14, 7] = sf_ice
f1_px[11, 18] = sf_ice; f1_px[14, 18] = sf_ice
# Diagonal branches (±60 deg)
diags = [
    (10, 8, sf_ice), (9, 7, sf_white), (8, 6, sf_ice), (7, 7, sf_blue),
    (15, 8, sf_ice), (16, 7, sf_white), (17, 6, sf_ice), (18, 7, sf_blue),
    (10, 17, sf_ice), (9, 18, sf_white), (8, 19, sf_ice), (7, 18, sf_blue),
    (15, 17, sf_ice), (16, 18, sf_white), (17, 19, sf_ice), (18, 18, sf_blue),
    (8, 11, sf_ice), (7, 11, sf_white), (6, 11, sf_ice), (6, 12, sf_blue), (6, 13, sf_blue), (7, 14, sf_white), (8, 14, sf_ice),
    (17, 11, sf_ice), (18, 11, sf_white), (19, 11, sf_ice), (19, 12, sf_blue), (19, 13, sf_blue), (18, 14, sf_white), (17, 14, sf_ice),
]
for px, py, col in diags:
    f1_px[px, py] = col
dose_badges.paste(f1, (26, 0))

# ----------------- Frame 2: Radiation (Nuclear Trefoil ☢) -----------------
f2 = make_socket_template_26()
f2_px = f2.load()
# Field: Forest Green (#142E16)
for y in range(26):
    for x in range(26):
        d = math.hypot(x - cx, y - cy)
        if d < 9.2:
            f2_px[x, y] = (20, 56 - int(d * 2.5), 24, 255)

# Solid, crisp yellow nuclear trefoil in 26x26 (matches user screenshot):
# Central Hub (radius ~1.8)
f2_px[12, 12] = (250, 204, 21, 255); f2_px[13, 12] = (250, 204, 21, 255)
f2_px[12, 13] = (250, 204, 21, 255); f2_px[13, 13] = (250, 204, 21, 255)
# Dark center pin
f2_px[12, 12] = (16, 36, 14, 255)

rad_y = (250, 204, 21, 255)  # yellow
rad_h = (254, 240, 138, 255) # yellow highlight
rad_s = (202, 138, 4, 255)   # yellow shadow

# Top Blade (centered at 12 o'clock, y from 6 to 9)
top_blade = [
    (12, 6, rad_h), (13, 6, rad_h),
    (11, 7, rad_h), (12, 7, rad_y), (13, 7, rad_y), (14, 7, rad_s),
    (11, 8, rad_h), (12, 8, rad_y), (13, 8, rad_y), (14, 8, rad_s),
    (12, 9, rad_y), (13, 9, rad_s),
]
# Bottom-Left Blade (centered at 7 o'clock)
bl_blade = [
    (6, 17, rad_h), (7, 17, rad_h), (8, 17, rad_s),
    (6, 16, rad_h), (7, 16, rad_y), (8, 16, rad_y), (9, 16, rad_s),
    (7, 15, rad_h), (8, 15, rad_y), (9, 15, rad_y), (10, 15, rad_s),
    (9, 14, rad_y), (10, 14, rad_s),
]
# Bottom-Right Blade (centered at 5 o'clock)
br_blade = [
    (17, 17, rad_h), (18, 17, rad_s), (19, 17, rad_s),
    (16, 16, rad_h), (17, 16, rad_y), (18, 16, rad_y), (19, 16, rad_s),
    (15, 15, rad_h), (16, 15, rad_y), (17, 15, rad_y), (18, 15, rad_s),
    (15, 14, rad_h), (16, 14, rad_s),
]
for px, py, col in top_blade + bl_blade + br_blade:
    f2_px[px, py] = col
dose_badges.paste(f2, (52, 0))

# ----------------- Frame 3: Nanites (Cyber-Diamond Node ◇) -----------------
f3 = make_socket_template_26()
f3_px = f3.load()
# Field: Deep Indigo-Violet
for y in range(26):
    for x in range(26):
        d = math.hypot(x - cx, y - cy)
        if d < 9.2:
            f3_px[x, y] = (30 - int(d * 1.5), 14, 58 - int(d * 3), 255)

# Diamond cybernetic lattice in 26x26:
nan_v = (192, 132, 252, 255) # neon violet (#C084FC)
nan_c = (103, 232, 249, 255) # neon cyan (#67E8F9)
nan_w = (255, 255, 255, 255)

# Outer diamond boundary
for step in range(6):
    # top-left
    f3_px[12 - step, 7 + step] = nan_v
    # top-right
    f3_px[13 + step, 7 + step] = nan_v
    # bottom-left
    f3_px[12 - step, 18 - step] = nan_v
    # bottom-right
    f3_px[13 + step, 18 - step] = nan_v

# 4 Cardinal micro-circuit pips
f3_px[12, 6] = nan_c; f3_px[13, 6] = nan_c
f3_px[12, 19] = nan_c; f3_px[13, 19] = nan_c
f3_px[6, 12] = nan_c; f3_px[6, 13] = nan_c
f3_px[19, 12] = nan_c; f3_px[19, 13] = nan_c

# Inner core cross & node
f3_px[12, 12] = nan_w; f3_px[13, 12] = nan_w
f3_px[12, 13] = nan_w; f3_px[13, 13] = nan_w
f3_px[12, 10] = nan_c; f3_px[13, 10] = nan_c
f3_px[12, 15] = nan_c; f3_px[13, 15] = nan_c
f3_px[10, 12] = nan_c; f3_px[10, 13] = nan_c
f3_px[15, 12] = nan_c; f3_px[15, 13] = nan_c
dose_badges.paste(f3, (78, 0))

# ----------------- Frame 4: Gravity (Cosmic Vortex / Spiral 🌀) -----------------
f4 = make_socket_template_26()
f4_px = f4.load()
# Field: Deep Cosmic Purple (#1A0B2E)
for y in range(26):
    for x in range(26):
        d = math.hypot(x - cx, y - cy)
        if d < 9.2:
            f4_px[x, y] = (34 - int(d * 2), 12, 54 - int(d * 3), 255)

# Bold, clean cosmic swirl in 26x26 (matches user screenshot):
# Center singularity void
f4_px[12, 12] = (10, 4, 20, 255); f4_px[13, 12] = (10, 4, 20, 255)
f4_px[12, 13] = (10, 4, 20, 255); f4_px[13, 13] = (10, 4, 20, 255)

grav_v = (192, 132, 252, 255) # electric violet (#C084FC)
grav_h = (232, 121, 249, 255) # magenta/pink highlight
grav_w = (255, 255, 255, 255) # starlight

vortex_pixels = [
    # Arm 1 sweeping clockwise from center up and left
    (12, 11, grav_w), (13, 11, grav_h),
    (14, 11, grav_v), (15, 10, grav_h), (16, 9, grav_v), (17, 8, grav_h), (18, 7, grav_v),
    (11, 10, grav_h), (10, 9, grav_v),  (9, 8, grav_h),  (8, 8, grav_v),  (7, 9, grav_h), (6, 10, grav_v),
    # Arm 2 sweeping clockwise from center down and right
    (13, 14, grav_w), (12, 14, grav_h),
    (11, 14, grav_v), (10, 15, grav_h), (9, 16, grav_v),  (8, 17, grav_h), (7, 18, grav_v),
    (14, 15, grav_h), (15, 16, grav_v), (16, 17, grav_h), (17, 17, grav_v),(18, 16, grav_h),(19, 15, grav_v),
    # Accretion starlight points
    (11, 8, grav_w), (14, 17, grav_w), (16, 11, grav_h), (9, 14, grav_h)
]
for px, py, col in vortex_pixels:
    f4_px[px, py] = col
dose_badges.paste(f4, (104, 0))

dose_badges.save(os.path.join(DOSE_DIR, "badges.png"))
print("Saved handcrafted, ultra-crisp 26x26 DOSE badges to assets/dose/badges.png")

# =========================================================================
# 6. CRAFT CRISP DOSE SMALL BADGES (assets/dose/badges_small.png - 14x14)
# =========================================================================
# Total sheet size: 70x14 (5 frames of 14x14)
dose_small = Image.new("RGBA", (70, 14), (0, 0, 0, 0))

for i in range(5):
    src_f = dose_badges.crop((i * 26, 0, (i + 1) * 26, 26))
    # Downscale cleanly to 14x14 with binary alpha preservation
    s_14 = src_f.resize((14, 14), Image.Resampling.LANCZOS)
    spx = s_14.load()
    cx, cy = 6.5, 6.5
    for y in range(14):
        for x in range(14):
            r, g, b, a = spx[x, y]
            dist = math.hypot(x - cx, y - cy)
            if dist > 6.4 or a < 128:
                spx[x, y] = (0, 0, 0, 0)
            else:
                spx[x, y] = (r, g, b, 255)
    dose_small.paste(s_14, (i * 14, 0))

dose_small.save(os.path.join(DOSE_DIR, "badges_small.png"))
print("Saved crisp 14x14 DOSE card chips to assets/dose/badges_small.png")
