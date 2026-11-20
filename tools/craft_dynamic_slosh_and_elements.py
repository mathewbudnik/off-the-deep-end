#!/usr/bin/env python3
"""
craft_dynamic_slosh_and_elements.py
Refines and unifies:
1. PNEUMATIC HEARTS DRAMATIC SLOSHING LIQUID:
   - Full-bodied liquid sloshing left-to-right across a 6-frame continuous loop
   - High fluid surges climbing up to y=42 (almost hitting the top of the glass jar)
   - Dynamic fluid meniscus tilting at ~35-40 degrees with splash droplets
   - Frame 6: Depressurized empty glass capsule with bare internal brass plunger
2. GRAVITY COLOR IDENTITY OVERHAUL:
   - Distinct from Nanites (Nanites is Purple/Magenta, Gravity is Deep Cosmic Cobalt-Azure/Blue)
   - Cosmic vortex in electric cobalt (#3B82F6), celestial cyan (#38BDF8), and starlight white on pitch-black void (#020617)
3. KINETIC EMBLEM OVERHAUL:
   - Replaces generic chevrons with a bold, chunky Ballistic Heavy Tungsten Armor-Piercing Cartridge / Bullet Shell
   - Brass casing base, machined tungsten AP penetrator head, and supersonic shockwave arcs
   - Fits the emblem roster (Flame, Snowflake, Nuclear, Cyber-Diamond, Vortex, Bullet)
4. DEPLOY ACROSS BOTH HUD & DOSE DISPENSARY:
   - assets/ui/hud/gauge_*.png & element_gauges_sheet.png (104x104)
   - assets/ui/hud/hearts_pneumatic_sheet.png (448x100, 7 frames)
   - assets/dose/badges.png (130x26) & badges_small.png (70x14)
"""

import os
import math
from PIL import Image, ImageDraw

PROJECT_DIR = "/Users/mathewbudnik/daily-lab"
HUD_DIR = os.path.join(PROJECT_DIR, "assets", "ui", "hud")
DOSE_DIR = os.path.join(PROJECT_DIR, "assets", "dose")
BRAIN_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074"
MASTER_PATH = os.path.join(BRAIN_DIR, "dose_matched_combat_hud_1795064824632.jpg")

master = Image.open(MASTER_PATH).convert("RGBA")
bezel_empty = Image.open(os.path.join(HUD_DIR, "gauge_bezel_empty.png")).convert("RGBA")
W, H = bezel_empty.size # 104x104
CX, CY = W // 2, H // 2 # 52, 52

def clamp(v, lo=0, hi=255):
    return max(lo, min(hi, int(v)))

# =========================================================================
# PART 1: DRAMATIC FULL-BODIED SLOSHING PNEUMATIC HEARTS (64x100, 7 FRAMES)
# =========================================================================
full_master = Image.open(os.path.join(HUD_DIR, "heart_pneumatic_full.png")).convert("RGBA")
empty_master = Image.open(os.path.join(HUD_DIR, "heart_pneumatic_empty.png")).convert("RGBA")

slosh_frames = []
NUM_SLOSH = 6

# Heart dimensions: width 64, height 100
# Center x = 32
# Left peak x = 21, Right peak x = 43
# Base fluid level = 56.0
# Peak slosh tilt = +- 13.5 px (reaching y = 42.5 at shoulder!)

for f in range(NUM_SLOSH):
    phase = 2.0 * math.pi * f / float(NUM_SLOSH)
    # Tilt: positive = right surge, negative = left surge
    tilt = math.sin(phase)
    # Acceleration / vertical compression
    vert_press = 1.0 + 0.12 * math.cos(phase * 2)

    frm = full_master.copy()
    f_px = frm.load()
    e_px = empty_master.load()

    # Calculate sloshing liquid column for each x in [8, 56]
    for x in range(8, 56):
        x_rel = (x - 32.0) / 16.0 # -1.0 at left lobe, +1.0 at right lobe
        # Slosh surface meniscus calculation
        # Tilt term + dynamic surface wave
        surf_y = 56.0 - (tilt * x_rel * 13.0) + (1.5 * math.cos(x_rel * math.pi * 1.5 + phase))

        # Render column from y=38 to y=92
        for y in range(38, 92):
            orig_rgba = full_master.getpixel((x, y))
            empty_rgba = empty_master.getpixel((x, y))

            # Only affect inside the glass container chamber
            if empty_rgba[3] == 0:
                continue

            # Check if this pixel is inside the glass heart bulb
            # If y < surf_y: Air / empty glass space above liquid
            if y < surf_y - 1.2:
                # Top air space: show empty jar glass transmission
                f_px[x, y] = empty_rgba
            elif y <= surf_y + 1.2:
                # Liquid meniscus foam & bright specular wave edge
                f_px[x, y] = (255, 180, 200, 255) # white-pink foam
            else:
                # Inside dense crimson liquid
                # Modulate red intensity by depth and pulse
                depth_ratio = (y - surf_y) / (90.0 - surf_y)
                r = clamp(225 * vert_press * (1.0 - depth_ratio * 0.35))
                g = clamp(25 * (1.0 - depth_ratio * 0.5))
                b = clamp(40 * (1.0 - depth_ratio * 0.5))

                # Preserve glass specular highlights on left side
                if x in [17, 18] and orig_rgba[0] > 180 and orig_rgba[1] > 150:
                    f_px[x, y] = orig_rgba
                else:
                    f_px[x, y] = (r, g, b, 255)

    # Splash droplets jumping against the top of the jar at peak slosh
    if abs(tilt) > 0.6:
        splash_side = 1 if tilt > 0 else -1
        # Droplet coordinates near top inner shoulder
        drop_xs = [32 + splash_side * 14, 32 + splash_side * 16, 32 + splash_side * 18]
        for dx in drop_xs:
            dy = 40 + int(abs(dx - 32) * 0.2)
            if 0 <= dx < 64 and 0 <= dy < 100:
                f_px[dx, dy] = (255, 210, 225, 255) # splash drop glint
                f_px[dx, dy + 1] = (200, 20, 45, 255) # splash drop core

    # Rising micro-bubbles churning through sloshing liquid
    bubbles = [
        (32, 84, 0.0),
        (26, 76, 1.8),
        (38, 78, 3.5),
        (30, 68, 5.0)
    ]
    for bx_base, by_start, b_phase in bubbles:
        prog = ((f / float(NUM_SLOSH)) + (b_phase / (2.0 * math.pi))) % 1.0
        by = int(by_start - prog * (by_start - 50))
        # Bubble drifts along with the slosh tilt
        bx = int(bx_base + tilt * 4.0)
        if 44 <= by <= by_start and 14 <= bx <= 50:
            f_px[bx, by] = (255, 240, 245, 255)
            if by + 1 < 92:
                f_px[bx, by + 1] = (140, 15, 30, 255)

    slosh_frames.append(frm)

print("Generated 6 dramatic sloshing fluid frames.")

# Save GIF preview for verification
slosh_frames[0].save(
    os.path.join(BRAIN_DIR, "pneumatic_heart_dramatic_slosh.gif"),
    save_all=True,
    append_images=slosh_frames[1:],
    duration=130,
    loop=0
)
print("Saved dramatic slosh GIF: pneumatic_heart_dramatic_slosh.gif")

# Build 7-frame sheet: 6 animated slosh frames + 1 empty frame (448x100)
hearts_sheet = Image.new("RGBA", (64 * 7, 100), (0, 0, 0, 0))
for i, sf in enumerate(slosh_frames):
    hearts_sheet.paste(sf, (i * 64, 0))
hearts_sheet.paste(empty_master, (6 * 64, 0))
hearts_sheet.save(os.path.join(HUD_DIR, "hearts_pneumatic_sheet.png"))
print("Saved assets/ui/hud/hearts_pneumatic_sheet.png (448x100, 7 frames)")

# =========================================================================
# PART 2: OVERHAUL GRAVITY (COSMIC COBALT-AZURE / SINGULARITY BLUE)
# =========================================================================
# Replaces purple with deep cosmic blue/azure, completely distinct from Nanites
def craft_cobalt_gravity_gauge():
    im = bezel_empty.copy()
    px = im.load()

    # Circular background: Deep Midnight / Singularity Void (#020617)
    for y in range(H):
        for x in range(W):
            d = math.hypot(x - CX, y - CY)
            if d < 32.5:
                t = d / 32.5
                r = clamp(4 * (1 - t) + 1 * t)
                g = clamp(14 * (1 - t) + 4 * t)
                b = clamp(48 * (1 - t) + 16 * t)
                px[x, y] = (r, g, b, 255)

    # 2-Arm Symmetrical Cosmic Spiral in Electric Cobalt & Celestial Cyan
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
                        px[px_i, py_i] = (240, 248, 255, 255) # brilliant white-azure core
                    elif abs(w_off) == 1:
                        px[px_i, py_i] = (56, 189, 248, 255)  # celestial cyan (#38BDF8)
                    else:
                        px[px_i, py_i] = (29, 78, 216, 255)   # deep cosmic cobalt (#1D4ED8)

    # Singularity Core Void
    for y in range(CY - 5, CY + 6):
        for x in range(CX - 5, CX + 6):
            d = math.hypot(x - CX, y - CY)
            if d <= 3.0:
                px[x, y] = (1, 2, 8, 255) # absolute void
            elif d <= 4.5:
                px[x, y] = (147, 197, 253, 255) # electric cyan accretion glint

    # Starlight pips
    starlight = [(CX+14, CY-12), (CX-15, CY+10), (CX+21, CY+5), (CX-20, CY-6), (CX-8, CY-18), (CX+8, CY+17)]
    for sx, sy in starlight:
        if math.hypot(sx - CX, sy - CY) < 31:
            px[sx, sy] = (255, 255, 255, 255)
            for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                if math.hypot(sx + dx - CX, sy + dy - CY) < 32:
                    px[sx + dx, sy + dy] = (59, 130, 246, 255)

    return im

gauge_gravity = craft_cobalt_gravity_gauge()

# =========================================================================
# PART 3: OVERHAUL KINETIC (HEAVY BALLISTIC TUNGSTEN AP CARTRIDGE)
# =========================================================================
# Replaces chevrons with a bold, chunky Ballistic Munition Shell
def craft_ballistic_kinetic_gauge():
    im = bezel_empty.copy()
    draw = ImageDraw.Draw(im)
    px = im.load()

    # Circular background: Deep industrial gunmetal slate (#111827)
    for y in range(H):
        for x in range(W):
            d = math.hypot(x - CX, y - CY)
            if d < 32.5:
                t = d / 32.5
                shade = clamp(30 * (1 - t) + 14 * t)
                px[x, y] = (shade - 2, shade, shade + 6, 255)

    # Centered Upright Heavy Ballistic Munition (Cartridge + AP Tungsten Bullet)
    # Total height = 44px (y: 30 to 74)
    # Width = 18px (x: 43 to 61)
    
    # 1. Brass Casing Base (y: 52 to 73)
    casing_top = 52
    casing_bottom = 72
    for y in range(casing_top, casing_bottom + 1):
        for x in range(CX - 7, CX + 8):
            # Cylindrical lighting: left highlight, right shadow
            nx = (x - CX) / 7.0
            if nx < -0.7:
                px[x, y] = (254, 240, 138, 255) # brass highlight (#FEF08A)
            elif nx < 0.2:
                px[x, y] = (234, 179, 8, 255)   # bright brass (#EAB308)
            elif nx < 0.7:
                px[x, y] = (180, 83, 9, 255)    # shadow brass (#B45309)
            else:
                px[x, y] = (120, 53, 15, 255)   # dark bronze casing edge

    # Extractor groove & rim at bottom (y: 69..73)
    for x in range(CX - 8, CX + 9):
        px[x, 72] = (202, 138, 4, 255)
        px[x, 73] = (113, 63, 18, 255)
    for x in range(CX - 6, CX + 7):
        px[x, 70] = (69, 26, 3, 255) # extractor groove recess

    # 2. Hardened Tungsten Armor-Piercing Bullet Head (y: 30 to 52)
    # Ogive / needle contour pointing up
    for y in range(30, casing_top):
        prog = (y - 30) / 22.0 # 0 at needle tip, 1 at casing mouth
        half_w = max(0, int(prog * 6.8))

        for x in range(CX - half_w, CX + half_w + 1):
            nx = (x - CX) / max(1.0, float(half_w))
            if nx < -0.6:
                px[x, y] = (248, 250, 252, 255) # polished steel highlight (#F8FAFC)
            elif nx < 0.1:
                px[x, y] = (203, 213, 225, 255) # tungsten metal (#CBD5E1)
            elif nx < 0.6:
                px[x, y] = (100, 116, 139, 255) # slate metal (#64748B)
            else:
                px[x, y] = (51, 65, 85, 255)    # dark bevel (#334155)

    # Sharp specular sparkle at needle tip (CX, 30)
    px[CX, 30] = (255, 255, 255, 255)
    px[CX - 1, 31] = (255, 255, 255, 255)
    px[CX, 31] = (255, 255, 255, 255)

    # Supersonic shockwave mach arcs snapping off the penetrator tip
    shock_pts = [
        # Left mach wing
        (CX - 7, 34), (CX - 12, 38), (CX - 17, 44), (CX - 21, 51),
        # Right mach wing
        (CX + 7, 34), (CX + 12, 38), (CX + 17, 44), (CX + 21, 51),
    ]
    for sx, sy in shock_pts:
        if math.hypot(sx - CX, sy - CY) < 32:
            px[sx, sy] = (186, 230, 253, 255) # mach shock highlight
            px[sx, sy + 1] = (56, 189, 248, 255)

    return im

gauge_kinetic = craft_ballistic_kinetic_gauge()

# Retain Master Plasma, Cryo, Nanites, and Approved Radiation
gauge_plasma = Image.open(os.path.join(HUD_DIR, "gauge_plasma.png")).convert("RGBA")
gauge_cryo = Image.open(os.path.join(HUD_DIR, "gauge_cryo.png")).convert("RGBA")
gauge_nanites = Image.open(os.path.join(HUD_DIR, "gauge_nanites.png")).convert("RGBA")
gauge_radiation = Image.open(os.path.join(HUD_DIR, "gauge_radiation.png")).convert("RGBA")

# Save refined HUD assets
gauge_gravity.save(os.path.join(HUD_DIR, "gauge_gravity.png"))
gauge_kinetic.save(os.path.join(HUD_DIR, "gauge_kinetic.png"))

hud_elements = [gauge_plasma, gauge_cryo, gauge_nanites, gauge_radiation, gauge_gravity, gauge_kinetic]
hud_sheet = Image.new("RGBA", (W * len(hud_elements), H), (0, 0, 0, 0))
for i, el in enumerate(hud_elements):
    hud_sheet.paste(el, (i * W, 0))
hud_sheet.save(os.path.join(HUD_DIR, "element_gauges_sheet.png"))
print("Saved refined HUD gauges and 624x104 element_gauges_sheet.png")

# =========================================================================
# PART 4: UPDATE DOSE DISPENSARY BADGES (26x26 & 14x14)
# =========================================================================
# Socket template
def make_socket_template_26():
    sock = Image.new("RGBA", (26, 26), (0, 0, 0, 0))
    spx = sock.load()
    cx, cy = 12.5, 12.5
    for y in range(26):
        for x in range(26):
            d = math.hypot(x - cx, y - cy)
            if d <= 12.2:
                if d >= 10.5:
                    light = -0.7 * (x - cx) - 0.7 * (y - cy)
                    spx[x, y] = (245, 200, 90, 255) if light > 2 else ((95, 60, 22, 255) if light < -2 else (180, 130, 45, 255))
                elif d >= 9.2:
                    spx[x, y] = (24, 18, 10, 255)
    return sock

dose_badges = Image.open(os.path.join(DOSE_DIR, "badges.png")).convert("RGBA")

# Overwrite Frame 4 (Gravity) with Cobalt Blue Vortex
f4 = make_socket_template_26()
f4_px = f4.load()
cx, cy = 12.5, 12.5
for y in range(26):
    for x in range(26):
        d = math.hypot(x - cx, y - cy)
        if d < 9.2:
            f4_px[x, y] = (4, 14, 48 - int(d * 2.5), 255) # Deep Cosmic Cobalt

# Center void
f4_px[12, 12] = (1, 2, 8, 255); f4_px[13, 12] = (1, 2, 8, 255)
f4_px[12, 13] = (1, 2, 8, 255); f4_px[13, 13] = (1, 2, 8, 255)

grav_b = (56, 189, 248, 255)  # celestial cyan (#38BDF8)
grav_h = (147, 197, 253, 255) # light blue highlight
grav_w = (255, 255, 255, 255) # starlight white

vortex_cobalt_pixels = [
    # Arm 1 sweeping clockwise from center up and left
    (12, 11, grav_w), (13, 11, grav_h),
    (14, 11, grav_b), (15, 10, grav_h), (16, 9, grav_b), (17, 8, grav_h), (18, 7, grav_b),
    (11, 10, grav_h), (10, 9, grav_b),  (9, 8, grav_h),  (8, 8, grav_b),  (7, 9, grav_h), (6, 10, grav_b),
    # Arm 2 sweeping clockwise from center down and right
    (13, 14, grav_w), (12, 14, grav_h),
    (11, 14, grav_b), (10, 15, grav_h), (9, 16, grav_b),  (8, 17, grav_h), (7, 18, grav_b),
    (14, 15, grav_h), (15, 16, grav_b), (16, 17, grav_h), (17, 17, grav_b),(18, 16, grav_h),(19, 15, grav_b),
    # Accretion starlight points
    (11, 8, grav_w), (14, 17, grav_w), (16, 11, grav_h), (9, 14, grav_h)
]
for px, py, col in vortex_cobalt_pixels:
    f4_px[px, py] = col

dose_badges.paste(f4, (104, 0))
dose_badges.save(os.path.join(DOSE_DIR, "badges.png"))
print("Saved updated DOSE badges (assets/dose/badges.png) with Cobalt Gravity")

# Update 14x14 small badges
dose_small = Image.new("RGBA", (70, 14), (0, 0, 0, 0))
for i in range(5):
    src_f = dose_badges.crop((i * 26, 0, (i + 1) * 26, 26))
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
    dose_small.paste(s_14, (i * 14, 0))

dose_small.save(os.path.join(DOSE_DIR, "badges_small.png"))
print("Saved updated DOSE badges_small (assets/dose/badges_small.png)")

