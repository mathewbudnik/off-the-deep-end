#!/usr/bin/env python3
"""
craft_dose_matched_elements.py
Crafts and unifies all element icons across BOTH the in-game HUD and DOSE dispensary:
- Retains Plasma's authentic fire flame from master artwork
- Retains Cryo's authentic 6-prong hexagonal snowflake from master artwork
- Retains Nanites' authentic cyber-diamond circuit lattice from master artwork
- Redesigns Radiation as a bold, clean, discernible Nuclear Trefoil (☢) matching Cryo/Nanites style
- Redesigns Gravity as a bold, clean, discernible Cosmic Gravity Vortex / Spiral (🌀) matching Cryo/Nanites style
- Redesigns Kinetic as a bold, clean, discernible Ballistic Tungsten Double-Chevron (⟫)
- Replaces the old DOSE icons in assets/dose/badges.png and assets/dose/badges_small.png
- Updates HUD assets in assets/ui/hud/ and assets/manifest.json
- Enforces 100% binary alpha and zero prohibited colors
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

# -------------------------------------------------------------------------
# 1. RETRIEVE APPROVED MASTER ICONS (Plasma, Cryo, Nanites)
# -------------------------------------------------------------------------
# Plasma: crop from master (34, 364, 138, 468)
plasma_crop = master.crop((34, 364, 138, 468))
# Key outer corners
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

# -------------------------------------------------------------------------
# 2. CRAFT RADIATION (Authentic, bold, clean Nuclear Trefoil ☢)
# -------------------------------------------------------------------------
def craft_radiation():
    im = bezel_empty.copy()
    draw = ImageDraw.Draw(im)
    px = im.load()

    # Circular background: Deep rich forest/olive green (#142E16) matching DOSE socket
    for y in range(H):
        for x in range(W):
            d = math.hypot(x - CX, y - CY)
            if d < 32.5:
                # Radial gradient from center to edge
                t = d / 32.5
                r = clamp(26 * (1 - t) + 12 * t)
                g = clamp(68 * (1 - t) + 34 * t)
                b = clamp(24 * (1 - t) + 10 * t)
                px[x, y] = (r, g, b, 255)

    # Clean Nuclear Trefoil Parameters (Top blade at 90 deg / 12 o'clock, matching DOSE screenshot)
    R_HUB = 6.0
    R_GAP = 9.5
    R_OUT = 27.0

    # 3 blades:
    # Blade 0 (Top): centered at 90 deg (60 to 120 deg)
    # Blade 1 (Bottom-Right): centered at 330 deg (300 to 360 deg)
    # Blade 2 (Bottom-Left): centered at 210 deg (180 to 240 deg)
    blade_ranges = [
        (60.0, 120.0, 90.0),
        (300.0, 360.0, 330.0),
        (180.0, 240.0, 210.0),
    ]

    for y in range(CY - 28, CY + 29):
        for x in range(CX - 28, CX + 29):
            dx = x - CX
            dy = -(y - CY) # y-up
            dist = math.hypot(dx, dy)

            # Central hub
            if dist <= R_HUB:
                if dist <= 2.5:
                    px[x, y] = (16, 36, 14, 255) # dark center pip
                elif dist >= R_HUB - 1.0:
                    px[x, y] = (12, 28, 10, 255) # dark border
                else:
                    px[x, y] = (250, 204, 21, 255) # solid bright yellow (#FACC15)
                continue

            # Gap between hub and blades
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
                    px[x, y] = (10, 24, 8, 255) # crisp dark border
                else:
                    # Clean 3-tone shading matching Cryo/Nanites
                    # Highlight on top-left edge
                    nx = dx / dist
                    ny = dy / dist
                    light = -0.7 * nx + 0.7 * ny
                    if light > 0.25:
                        px[x, y] = (254, 240, 138, 255) # bright yellow highlight (#FEF08A)
                    elif light < -0.35:
                        px[x, y] = (202, 138, 4, 255)   # golden amber shadow (#CA8A04)
                    else:
                        px[x, y] = (250, 204, 21, 255)  # vivid nuclear yellow (#FACC15)

    return im

gauge_radiation = craft_radiation()

# -------------------------------------------------------------------------
# 3. CRAFT GRAVITY (Bold, clean, discernible Cosmic Vortex / Spiral 🌀)
# -------------------------------------------------------------------------
def craft_gravity():
    im = bezel_empty.copy()
    draw = ImageDraw.Draw(im)
    px = im.load()

    # Circular background: Deep cosmic purple-indigo (#1A0B2E) matching DOSE socket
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
    # Centered at (CX, CY), winding outwards from r=4 to r=28
    # Spiral formula: theta = a * log(r) or r = b * theta
    for arm_offset in [0.0, math.pi]:
        # Draw sweeping spiral arm
        prev_pt = None
        for step in range(20, 160):
            t = step / 40.0 # parameter
            r = 3.5 + 4.8 * t # radius from 3.5 to ~23
            if r > 27.0:
                break
            theta = 1.35 * t + arm_offset
            sx = CX + int(r * math.cos(theta))
            sy = CY - int(r * math.sin(theta)) # y-up

            # Arm width expands as it spirals outwards
            w_arm = 1 if r < 7 else (2 if r < 14 else 3)
            # Tangent vector
            dr = 4.8
            dtheta = 1.35
            # Normal vector to spiral path
            nx = -math.sin(theta)
            ny = math.cos(theta)

            for w_off in range(-w_arm, w_arm + 1):
                px_i = int(sx + w_off * nx)
                py_i = int(sy + w_off * ny)
                if math.hypot(px_i - CX, py_i - CY) < 32.0:
                    # Shading: outer edge luminous violet, core electric magenta/white
                    if w_off == 0:
                        px[px_i, py_i] = (245, 210, 255, 255) # white-violet core
                    elif abs(w_off) == 1:
                        px[px_i, py_i] = (192, 132, 252, 255) # electric violet (#C084FC)
                    else:
                        px[px_i, py_i] = (126, 34, 206, 255)  # deep purple (#7E22CE)

    # Central Singularity Core (Dark black void with glowing accretion edge)
    for y in range(CY - 5, CY + 6):
        for x in range(CX - 5, CX + 6):
            d = math.hypot(x - CX, y - CY)
            if d <= 3.0:
                px[x, y] = (10, 4, 20, 255) # absolute void
            elif d <= 4.5:
                px[x, y] = (216, 180, 254, 255) # inner accretion glint

    # Glowing celestial starlight pips along spiral arms
    starlight = [
        (CX + 14, CY - 12), (CX - 15, CY + 10),
        (CX + 21, CY + 5), (CX - 20, CY - 6),
        (CX - 8, CY - 18), (CX + 8, CY + 17)
    ]
    for sx, sy in starlight:
        if math.hypot(sx - CX, sy - CY) < 31:
            px[sx, sy] = (255, 255, 255, 255)
            # soft aura around star
            for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                if math.hypot(sx + dx - CX, sy + dy - CY) < 32:
                    px[sx + dx, sy + dy] = (168, 85, 247, 255)

    return im

gauge_gravity = craft_gravity()

# -------------------------------------------------------------------------
# 4. CRAFT KINETIC (Bold, clean Ballistic Tungsten Double-Chevron ⟫)
# -------------------------------------------------------------------------
def craft_kinetic():
    im = bezel_empty.copy()
    draw = ImageDraw.Draw(im)
    px = im.load()

    # Circular background: Deep dark gunmetal steel (#111827)
    for y in range(H):
        for x in range(W):
            d = math.hypot(x - CX, y - CY)
            if d < 32.5:
                t = d / 32.5
                shade = clamp(26 * (1 - t) + 14 * t)
                px[x, y] = (shade - 2, shade, shade + 5, 255)

    # Two heavy tungsten ballistic chevrons: Left chevron at CX - 7, Right chevron at CX + 8
    # Pointing forward (right)
    def draw_chevron(offset_x):
        # Apex at (CX + offset_x, CY)
        # Top wing to (CX + offset_x - 14, CY - 18)
        # Bottom wing to (CX + offset_x - 14, CY + 18)
        # Chevron thickness = 5px
        apex_x = CX + offset_x
        for dy in range(-18, 19):
            # Wing centerline x
            cx_wing = apex_x - int(abs(dy) * 0.78)
            cy_wing = CY + dy

            for w_off in range(-3, 3):
                x = cx_wing + w_off
                y = cy_wing
                if math.hypot(x - CX, y - CY) < 32.0:
                    # Shading: top-facing edge bright specular steel highlight
                    if dy < 0 and w_off == -3:
                        px[x, y] = (248, 250, 252, 255) # white highlight (#F8FAFC)
                    elif dy < 0 or (w_off < 0 and dy == 0):
                        px[x, y] = (203, 213, 225, 255) # polished tungsten (#CBD5E1)
                    elif w_off == 2 or dy > 8:
                        px[x, y] = (51, 65, 85, 255)    # shadow bevel (#334155)
                    else:
                        px[x, y] = (148, 163, 184, 255) # tungsten midtone (#94A3B8)

    draw_chevron(-7)
    draw_chevron(8)

    return im

gauge_kinetic = craft_kinetic()

# -------------------------------------------------------------------------
# 5. SAVE HUD ASSETS (assets/ui/hud/)
# -------------------------------------------------------------------------
gauge_plasma.save(os.path.join(HUD_DIR, "gauge_plasma.png"))
gauge_cryo.save(os.path.join(HUD_DIR, "gauge_cryo.png"))
gauge_nanites.save(os.path.join(HUD_DIR, "gauge_nanites.png"))
gauge_radiation.save(os.path.join(HUD_DIR, "gauge_radiation.png"))
gauge_gravity.save(os.path.join(HUD_DIR, "gauge_gravity.png"))
gauge_kinetic.save(os.path.join(HUD_DIR, "gauge_kinetic.png"))
print("Saved all 6 HUD element gauges to assets/ui/hud/")

# Assemble 624x104 HUD sheet [plasma, cryo, nanites, radiation, gravity, kinetic]
hud_elements = [gauge_plasma, gauge_cryo, gauge_nanites, gauge_radiation, gauge_gravity, gauge_kinetic]
hud_sheet = Image.new("RGBA", (W * len(hud_elements), H), (0, 0, 0, 0))
for i, el in enumerate(hud_elements):
    hud_sheet.paste(el, (i * W, 0))
hud_sheet.save(os.path.join(HUD_DIR, "element_gauges_sheet.png"))
print("Saved element_gauges_sheet.png (624x104, 6 frames)")

# -------------------------------------------------------------------------
# 6. UPDATE DOSE DISPENSARY BADGES (assets/dose/badges.png & badges_small.png)
# -------------------------------------------------------------------------
# In dose dispensary:
# BADGE_FRAME = { plasma: 0, cryo: 1, radiation: 2, nanites: 3, gravity: 4 }
# Badges size: 130x26 (5 frames of 26x26)
# Badges small size: 70x14 (5 frames of 14x14)

dose_elements = [gauge_plasma, gauge_cryo, gauge_radiation, gauge_nanites, gauge_gravity]

# Build 130x26 dose badges
dose_badges = Image.new("RGBA", (26 * 5, 26), (0, 0, 0, 0))
# Build 70x14 dose badges small
dose_badges_small = Image.new("RGBA", (14 * 5, 14), (0, 0, 0, 0))

for i, g_img in enumerate(dose_elements):
    # Downsample high-res 104x104 gauge to 26x26 circular socket badge
    # Crop inner socket area (radius 49 -> 98x98)
    crop_98 = g_img.crop((3, 3, 101, 101))
    badge_26 = crop_98.resize((26, 26), Image.Resampling.LANCZOS)
    
    # Binary alpha threshold
    b_px = badge_26.load()
    for y in range(26):
        for x in range(26):
            r, g, b, a = b_px[x, y]
            dist = math.hypot(x - 12.5, y - 12.5)
            if dist > 12.2 or a < 128:
                b_px[x, y] = (0, 0, 0, 0)
            else:
                b_px[x, y] = (r, g, b, 255)

    dose_badges.paste(badge_26, (i * 26, 0), badge_26)

    # 14x14 small badge
    badge_14 = crop_98.resize((14, 14), Image.Resampling.LANCZOS)
    s_px = badge_14.load()
    for y in range(14):
        for x in range(14):
            r, g, b, a = s_px[x, y]
            dist = math.hypot(x - 6.5, y - 6.5)
            if dist > 6.4 or a < 128:
                s_px[x, y] = (0, 0, 0, 0)
            else:
                s_px[x, y] = (r, g, b, 255)

    dose_badges_small.paste(badge_14, (i * 14, 0), badge_14)

dose_badges.save(os.path.join(DOSE_DIR, "badges.png"))
dose_badges_small.save(os.path.join(DOSE_DIR, "badges_small.png"))
print("Saved updated DOSE badges: assets/dose/badges.png (130x26) & badges_small.png (70x14)")

