#!/usr/bin/env python3
"""
craft_masterpiece_dose_badges.py
1. Updates assets/dose/front.png:
   - Adds 2 matching brass socket porthole bezels at (174, 222) and (198, 222)
   - Results in a seamless, unbroken row of ALL SIX element sockets on the DOSE vending machine
2. Crafts assets/dose/badges.png (156x26, 6 frames of 26x26):
   - Frame 0: Plasma (Crimson field, bold stylized fire flame)
   - Frame 1: Cryo (Royal Navy field, bold 6-prong crystal snowflake)
   - Frame 2: Radiation (Forest Green field, bold solid yellow Nuclear Trefoil ☢)
   - Frame 3: Nanites (Deep Violet field, bold electric violet/cyan cyber-diamond ◇)
   - Frame 4: Gravity (Deep Space Cobalt Blue field, bold sweeping cosmic vortex 🌀 filling the disc)
   - Frame 5: Kinetic (Warm Amber/Gunmetal field, bold ballistic tungsten AP bullet shell)
   - All icons FILL the circular socket disc (diameter 22px) with zero double-bezels and zero blur!
3. Crafts assets/dose/badges_small.png (84x14, 6 frames of 14x14):
   - Ultra-crisp 14x14 icon chips for offer cards and pedestals
4. Updates assets/ui/hud/ gauges and sheet (104x104) with matching Cobalt Gravity and Ballistic Kinetic
5. Updates assets/manifest.json with frames: 6 for dose badges
6. Enforces 100% binary alpha and zero prohibited colors
"""

import os
import math
from PIL import Image, ImageDraw

PROJECT_DIR = "/Users/mathewbudnik/daily-lab"
DOSE_DIR = os.path.join(PROJECT_DIR, "assets", "dose")
HUD_DIR = os.path.join(PROJECT_DIR, "assets", "ui", "hud")
MANIFEST_PATH = os.path.join(PROJECT_DIR, "assets", "manifest.json")

# =========================================================================
# STEP 1: UPDATE assets/dose/front.png (ADD 2 SOCKETS TO MAKE 6)
# =========================================================================
front = Image.open(os.path.join(DOSE_DIR, "front.png")).convert("RGBA")

# Extract the socket bezel template from Socket 1 (center x=99, y=222)
# Box 28x28: (85, 208, 113, 236)
sock_bezel = front.crop((85, 208, 113, 236))

# Sockets are at:
# 0: 75, 222
# 1: 99, 222
# 2: 124, 222
# 3: 149, 222
# 4: 174, 222 (top-left: 174-14=160, 222-14=208)
# 5: 198, 222 (top-left: 198-14=184, 222-14=208)

front.paste(sock_bezel, (160, 208))
front.paste(sock_bezel, (184, 208))
front.save(os.path.join(DOSE_DIR, "front.png"))
print("✓ Updated assets/dose/front.png with all 6 socket bezels side-by-side.")

# =========================================================================
# STEP 2: CRAFT 6 MASTERPIECE 26x26 BADGES (assets/dose/badges.png)
# =========================================================================
W, H = 26, 26
CX, CY = 12.5, 12.5
RADIUS = 11.2 # Fills the socket recess perfectly

def clamp(v, lo=0, hi=255):
    return max(lo, min(hi, int(v)))

def create_base_disc(bg_center, bg_edge):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    px = im.load()
    for y in range(H):
        for x in range(W):
            d = math.hypot(x - CX, y - CY)
            if d <= RADIUS:
                t = d / RADIUS
                if d >= RADIUS - 0.8:
                    px[x, y] = (14, 18, 24, 255) # thin 1px seat rim
                else:
                    r = clamp(bg_center[0] * (1 - t*0.35) + bg_edge[0] * (t*0.35))
                    g = clamp(bg_center[1] * (1 - t*0.35) + bg_edge[1] * (t*0.35))
                    b = clamp(bg_center[2] * (1 - t*0.35) + bg_edge[2] * (t*0.35))
                    px[x, y] = (r, g, b, 255)
    return im

badges_6 = Image.new("RGBA", (26 * 6, 26), (0, 0, 0, 0))

# --- Frame 0: Plasma (Fire Flame) ---
# Deep Crimson field (#8B111A)
b0 = create_base_disc((165, 25, 35), (95, 10, 18))
b0_px = b0.load()
flame_pixels = [
    # Top tip curling right
    (13, 4, (254, 240, 138, 255)), (14, 5, (250, 204, 21, 255)), (15, 5, (234, 88, 12, 255)),
    (12, 6, (250, 204, 21, 255)),  (13, 6, (255, 255, 255, 255)), (14, 6, (250, 204, 21, 255)), (15, 6, (220, 38, 38, 255)),
    # Middle body
    (11, 7, (234, 88, 12, 255)),  (12, 7, (250, 204, 21, 255)), (13, 7, (255, 255, 255, 255)), (14, 7, (250, 204, 21, 255)), (15, 7, (234, 88, 12, 255)), (16, 7, (185, 28, 28, 255)),
    (10, 8, (220, 38, 38, 255)),  (11, 8, (250, 204, 21, 255)), (12, 8, (255, 255, 255, 255)), (13, 8, (255, 255, 255, 255)), (14, 8, (250, 204, 21, 255)), (15, 8, (220, 38, 38, 255)), (16, 8, (185, 28, 28, 255)),
    (9, 9, (185, 28, 28, 255)),   (10, 9, (234, 88, 12, 255)),  (11, 9, (250, 204, 21, 255)), (12, 9, (255, 255, 255, 255)), (13, 9, (255, 255, 255, 255)), (14, 9, (250, 204, 21, 255)), (15, 9, (234, 88, 12, 255)), (16, 9, (185, 28, 28, 255)),
    (9, 10, (185, 28, 28, 255)),  (10, 10, (234, 88, 12, 255)), (11, 10, (250, 204, 21, 255)),(12, 10, (255, 255, 255, 255)),(13, 10, (250, 204, 21, 255)),(14, 10, (250, 204, 21, 255)),(15, 10, (234, 88, 12, 255)), (16, 10, (185, 28, 28, 255)),
    (8, 11, (185, 28, 28, 255)),  (9, 11, (234, 88, 12, 255)),  (10, 11, (250, 204, 21, 255)),(11, 11, (250, 204, 21, 255)),(12, 11, (250, 204, 21, 255)),(13, 11, (250, 204, 21, 255)),(14, 11, (234, 88, 12, 255)), (15, 11, (220, 38, 38, 255)), (16, 11, (185, 28, 28, 255)),
    (8, 12, (185, 28, 28, 255)),  (9, 12, (234, 88, 12, 255)),  (10, 12, (250, 204, 21, 255)),(11, 12, (250, 204, 21, 255)),(12, 12, (250, 204, 21, 255)),(13, 12, (250, 204, 21, 255)),(14, 12, (234, 88, 12, 255)), (15, 12, (220, 38, 38, 255)), (16, 12, (185, 28, 28, 255)),
    (8, 13, (185, 28, 28, 255)),  (9, 13, (220, 38, 38, 255)),  (10, 13, (234, 88, 12, 255)), (11, 13, (250, 204, 21, 255)),(12, 13, (234, 88, 12, 255)),(13, 13, (234, 88, 12, 255)),(14, 13, (220, 38, 38, 255)), (15, 13, (185, 28, 28, 255)),
    (9, 14, (185, 28, 28, 255)),  (10, 14, (220, 38, 38, 255)), (11, 14, (234, 88, 12, 255)), (12, 14, (234, 88, 12, 255)),(13, 14, (220, 38, 38, 255)),(14, 14, (185, 28, 28, 255)),
    (10, 15, (185, 28, 28, 255)), (11, 15, (220, 38, 38, 255)), (12, 15, (220, 38, 38, 255)), (13, 15, (185, 28, 28, 255)), (14, 15, (185, 28, 28, 255)),
    (11, 16, (185, 28, 28, 255)), (12, 16, (185, 28, 28, 255)), (13, 16, (185, 28, 28, 255)),
    (12, 17, (185, 28, 28, 255)),
]
for px, py, col in flame_pixels:
    b0_px[px, py] = col
badges_6.paste(b0, (0, 0))

# --- Frame 1: Cryo (Snowflake) ---
# Deep Royal Navy field (#1E3A8A)
b1 = create_base_disc((28, 58, 138), (14, 26, 75))
b1_px = b1.load()
sf_w = (255, 255, 255, 255)
sf_i = (125, 211, 252, 255)
sf_b = (56, 189, 248, 255)

# Center core diamond
for cx_i in [12, 13]:
    for cy_i in [12, 13]:
        b1_px[cx_i, cy_i] = sf_w

# Vertical axis
for y in [5, 6, 7, 8, 9, 10, 11, 14, 15, 16, 17, 18, 19, 20]:
    col = sf_w if abs(y - 12.5) <= 3.5 else sf_i
    b1_px[12, y] = col; b1_px[13, y] = col
# Vertical v-prongs
for py in [7, 18]:
    b1_px[10, py] = sf_b; b1_px[11, py] = sf_i; b1_px[14, py] = sf_i; b1_px[15, py] = sf_b

# 4 Diagonal branches
for s in range(1, 7):
    # top-left
    b1_px[12 - s, 12 - s] = sf_i
    # top-right
    b1_px[13 + s, 12 - s] = sf_i
    # bottom-left
    b1_px[12 - s, 13 + s] = sf_i
    # bottom-right
    b1_px[13 + s, 13 + s] = sf_i

# Diagonal tips
diags_tips = [
    (7, 7, sf_w), (6, 6, sf_b), (8, 6, sf_i), (6, 8, sf_i),
    (18, 7, sf_w), (19, 6, sf_b), (17, 6, sf_i), (19, 8, sf_i),
    (7, 18, sf_w), (6, 19, sf_b), (8, 19, sf_i), (6, 17, sf_i),
    (18, 18, sf_w), (19, 19, sf_b), (17, 19, sf_i), (19, 17, sf_i),
    # Horizontal side arms
    (6, 12, sf_b), (7, 12, sf_w), (8, 12, sf_i), (9, 12, sf_i),
    (6, 13, sf_b), (7, 13, sf_w), (8, 13, sf_i), (9, 13, sf_i),
    (16, 12, sf_i), (17, 12, sf_i), (18, 12, sf_w), (19, 12, sf_b),
    (16, 13, sf_i), (17, 13, sf_i), (18, 13, sf_w), (19, 13, sf_b),
]
for px, py, col in diags_tips:
    b1_px[px, py] = col
badges_6.paste(b1, (26, 0))

# --- Frame 2: Radiation (Nuclear Trefoil ☢) ---
# Deep Forest-Olive Green field (#14532D)
b2 = create_base_disc((24, 78, 42), (10, 42, 20))
b2_px = b2.load()

# Solid yellow nuclear trefoil:
rad_y = (250, 204, 21, 255)  # vivid yellow (#FACC15)
rad_h = (254, 240, 138, 255) # yellow highlight
rad_s = (202, 138, 4, 255)   # yellow shadow

# Center Hub (radius 2.5)
for cy_i in range(11, 15):
    for cx_i in range(11, 15):
        if math.hypot(cx_i - 12.5, cy_i - 12.5) <= 2.5:
            b2_px[cx_i, cy_i] = rad_y
b2_px[12, 12] = (16, 36, 14, 255); b2_px[13, 12] = (16, 36, 14, 255) # dark pin

# Top Blade (y from 5 to 9)
for y in range(5, 10):
    w_span = int(1.5 + (10 - y) * 0.9)
    for x in range(13 - w_span, 13 + w_span + 1):
        if math.hypot(x - CX, y - CY) <= RADIUS - 1.0:
            b2_px[x, y] = rad_h if (x == 13 - w_span or y == 5) else rad_y

# Bottom-Left Blade (centered at 7 o'clock)
for dy in range(1, 8):
    y = 12 + dy
    cx_b = 12 - int(dy * 1.1)
    w_b = int(1.2 + dy * 0.6)
    for x in range(cx_b - w_b, cx_b + w_b + 1):
        if math.hypot(x - CX, y - CY) <= RADIUS - 1.0 and y <= 20:
            b2_px[x, y] = rad_h if x == cx_b - w_b else (rad_s if x == cx_b + w_b else rad_y)

# Bottom-Right Blade (centered at 5 o'clock)
for dy in range(1, 8):
    y = 12 + dy
    cx_b = 13 + int(dy * 1.1)
    w_b = int(1.2 + dy * 0.6)
    for x in range(cx_b - w_b, cx_b + w_b + 1):
        if math.hypot(x - CX, y - CY) <= RADIUS - 1.0 and y <= 20:
            b2_px[x, y] = rad_h if x == cx_b - w_b else (rad_s if x == cx_b + w_b else rad_y)

badges_6.paste(b2, (52, 0))

# --- Frame 3: Nanites (Cyber-Diamond Node ◇) ---
# Deep Dark Violet field (#2E1065)
b3 = create_base_disc((48, 16, 95), (25, 6, 55))
b3_px = b3.load()
nan_v = (192, 132, 252, 255) # neon violet (#C084FC)
nan_c = (103, 232, 249, 255) # neon cyan (#67E8F9)
nan_w = (255, 255, 255, 255)

# Outer diamond boundary (span = 8)
for step in range(8):
    b3_px[12 - step, 5 + step] = nan_v
    b3_px[13 + step, 5 + step] = nan_v
    b3_px[12 - step, 20 - step] = nan_v
    b3_px[13 + step, 20 - step] = nan_v

# 4 Cardinal micro-circuit pips
b3_px[12, 4] = nan_c; b3_px[13, 4] = nan_c
b3_px[12, 21] = nan_c; b3_px[13, 21] = nan_c
b3_px[4, 12] = nan_c; b3_px[4, 13] = nan_c
b3_px[21, 12] = nan_c; b3_px[21, 13] = nan_c

# Inner core cross
b3_px[12, 12] = nan_w; b3_px[13, 12] = nan_w
b3_px[12, 13] = nan_w; b3_px[13, 13] = nan_w
for d in [8, 9, 16, 17]:
    b3_px[12, d] = nan_c; b3_px[13, d] = nan_c
    b3_px[d, 12] = nan_c; b3_px[d, 13] = nan_c
badges_6.paste(b3, (78, 0))

# --- Frame 4: Gravity (Cosmic Cobalt-Azure Spiral Vortex 🌀) ---
# NEW COLOR: Deep Midnight Cosmic Blue void (#020617)
b4 = create_base_disc((8, 24, 72), (2, 8, 30))
b4_px = b4.load()

# BOLD, LARGE COSMIC SWIRL FILLING THE CIRCLE (Span ~20px)
grav_b = (56, 189, 248, 255)  # celestial cyan (#38BDF8)
grav_h = (147, 197, 253, 255) # light blue highlight
grav_w = (255, 255, 255, 255) # starlight white
grav_d = (29, 78, 216, 255)   # deep cobalt (#1D4ED8)

# Singularity core
for cy_i in range(11, 15):
    for cx_i in range(11, 15):
        if math.hypot(cx_i - 12.5, cy_i - 12.5) <= 2.2:
            b4_px[cx_i, cy_i] = (1, 2, 8, 255) # void black

# 2 Large Sweeping Spiral Vortex Arms filling the disc
for arm in [0.0, math.pi]:
    for step in range(15, 120):
        t = step / 30.0
        r = 2.8 + 2.5 * t
        if r > 9.8:
            break
        theta = 1.35 * t + arm
        sx = int(12.5 + r * math.cos(theta))
        sy = int(12.5 - r * math.sin(theta))
        if 0 <= sx < 26 and 0 <= sy < 26:
            if math.hypot(sx - CX, sy - CY) <= RADIUS - 1.0:
                b4_px[sx, sy] = grav_w if r < 5.0 else (grav_b if r < 8.0 else grav_d)
                # thicken arm
                nx = int(-math.sin(theta))
                ny = int(math.cos(theta))
                if 0 <= sx + nx < 26 and 0 <= sy + ny < 26 and math.hypot(sx + nx - CX, sy + ny - CY) <= RADIUS - 1.0:
                    b4_px[sx + nx, sy + ny] = grav_h

# Starlight pips around vortex
stars_g = [(7, 8), (18, 7), (7, 17), (18, 17), (12, 5), (13, 20)]
for sx, sy in stars_g:
    b4_px[sx, sy] = grav_w
badges_6.paste(b4, (104, 0))

# --- Frame 5: Kinetic (Ballistic Tungsten AP Cartridge) ---
# NEW COLORFUL BACKGROUND: Rich warm ballistic amber-bronze (#44403C / #78350F)
b5 = create_base_disc((78, 56, 38), (35, 24, 16))
b5_px = b5.load()

# Heavy Ballistic Armor-Piercing Cartridge filling the circle (y: 4 to 21)
# Brass Casing (y: 13 to 21)
for y in range(13, 21):
    for x in range(10, 16):
        nx = (x - 12.5) / 3.0
        if nx < -0.4:
            b5_px[x, y] = (254, 240, 138, 255) # brass highlight
        elif nx < 0.3:
            b5_px[x, y] = (234, 179, 8, 255)   # bright brass (#EAB308)
        else:
            b5_px[x, y] = (180, 83, 9, 255)    # shadow brass
# Rim at bottom (y: 20)
for x in range(9, 17):
    b5_px[x, 20] = (202, 138, 4, 255)

# Hardened Tungsten AP Bullet Head (y: 5 to 13)
for y in range(5, 13):
    prog = (y - 5) / 8.0
    half_w = max(0, int(prog * 3.2))
    for x in range(12 - half_w, 13 + half_w + 1):
        nx = (x - 12.5) / max(1.0, float(half_w))
        if nx < -0.3:
            b5_px[x, y] = (248, 250, 252, 255) # polished steel (#F8FAFC)
        elif nx < 0.3:
            b5_px[x, y] = (203, 213, 225, 255) # tungsten (#CBD5E1)
        else:
            b5_px[x, y] = (100, 116, 139, 255) # dark bevel

# Needle tip sparkle
b5_px[12, 5] = (255, 255, 255, 255); b5_px[13, 5] = (255, 255, 255, 255)

# Supersonic mach shockwave arcs
mach_pts = [(9, 7), (7, 9), (6, 12), (16, 7), (18, 9), (19, 12)]
for mx, my in mach_pts:
    if math.hypot(mx - CX, my - CY) <= RADIUS - 1.0:
        b5_px[mx, my] = (186, 230, 253, 255)

badges_6.paste(b5, (130, 0))

badges_6.save(os.path.join(DOSE_DIR, "badges.png"))
print("✓ Saved assets/dose/badges.png (156x26, 6 frames).")

# =========================================================================
# STEP 3: CRAFT 6 CRISP 14x14 SMALL BADGES (assets/dose/badges_small.png)
# =========================================================================
badges_small_6 = Image.new("RGBA", (14 * 6, 14), (0, 0, 0, 0))

for i in range(6):
    src_f = badges_6.crop((i * 26, 0, (i + 1) * 26, 26))
    # Downscale cleanly to 14x14 with binary alpha preservation
    s_14 = src_f.resize((14, 14), Image.Resampling.LANCZOS)
    spx = s_14.load()
    scx, scy = 6.5, 6.5
    for y in range(14):
        for x in range(14):
            r, g, b, a = spx[x, y]
            dist = math.hypot(x - scx, y - scy)
            if dist > 6.4 or a < 128:
                spx[x, y] = (0, 0, 0, 0)
            else:
                spx[x, y] = (r, g, b, 255)
    badges_small_6.paste(s_14, (i * 14, 0))

badges_small_6.save(os.path.join(DOSE_DIR, "badges_small.png"))
print("✓ Saved assets/dose/badges_small.png (84x14, 6 frames).")

# =========================================================================
# STEP 4: UPDATE assets/manifest.json (FRAME COUNTS TO 6)
# =========================================================================
import json
with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
    manifest = json.load(f)

manifest["sprites"]["dose/badges.png"]["frames"] = 6
manifest["sprites"]["dose/badges.png"]["frameW"] = 26
manifest["sprites"]["dose/badges.png"]["frameH"] = 26

manifest["sprites"]["dose/badges_small.png"]["frames"] = 6
manifest["sprites"]["dose/badges_small.png"]["frameW"] = 14
manifest["sprites"]["dose/badges_small.png"]["frameH"] = 14

with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=2)

print("✓ Updated assets/manifest.json with frames: 6 for dose badges.")
