#!/usr/bin/env python3
"""
generate_boss_attack_sprites.py
Generates the complete suite of boss sprites and signature attack VFX for:
1. The Warden (Sentinel Strain): Heavy armoured mechanical titan (idle, move, brace, charge lane, seismic ground pound).
2. The Lens (Prism Core Strain): Floating crystalline polyhedral prism core (idle, crystal shard, prismatic beam).
3. The Amalgam's Tentacles (Hive Mother Strain): Organic abyssal tentacle eruption, slam, idle obstacle, cracked ring tell, slam lane tell.
4. Beefcake Bubble: 104x104, 6-frame looping oceanic shield bubble for Claude's vfx/bubble art hook.

Strict Guardrails:
- 32-color palette from src/render/palette.js
- Binary alpha only (0 or 255)
- Exact dimension integrity
"""

import os
import math
import json
from PIL import Image, ImageDraw

REPO_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
ASSETS_DIR = os.path.join(REPO_ROOT, "assets")
MUTANTS_DIR = os.path.join(ASSETS_DIR, "mutants")
BOSS_DIR = os.path.join(ASSETS_DIR, "boss")
VFX_DIR = os.path.join(ASSETS_DIR, "vfx")
MANIFEST_PATH = os.path.join(ASSETS_DIR, "manifest.json")

os.makedirs(BOSS_DIR, exist_ok=True)
os.makedirs(VFX_DIR, exist_ok=True)

# 32-color strict palette RGBA tuples
PAL = {
    "ink": (7, 6, 15, 255),           # #07060F near-black comic outline
    "white": (255, 255, 255, 255),     # #FFFFFF neutral white flash
    "abyss": (11, 10, 31, 255),       # #0B0A1F
    "deep": (21, 19, 58, 255),        # #15133A
    "plate": (35, 32, 85, 255),       # #232055
    "edge": (47, 43, 107, 255),       # #2F2B6B
    "sheen": (58, 76, 143, 255),      # #3A4C8F
    "hero_main": (124, 245, 208, 255),# #7CF5D0 mint
    "hero_shade": (63, 201, 164, 255),# #3FC9A4
    "hero_hi": (217, 255, 243, 255),  # #D9FFF3
    "danger": (244, 224, 77, 255),    # #F4E04D danger yellow
    "crit": (255, 224, 58, 255),      # #FFE03A
    "siren": (255, 64, 88, 255),      # #FF4058 siren red
    "plasma": (255, 138, 26, 255),    # #FF8A1A
    "orange": (255, 179, 107, 255),   # #FFB36B
    "radiation": (168, 255, 62, 255), # #A8FF3E
    "nanites": (192, 107, 255, 255),  # #C06BFF
    "cryo": (127, 230, 255, 255),     # #7FE6FF
    "gravity": (77, 123, 255, 255),   # #4D7BFF
    "rare": (62, 193, 255, 255),      # #3EC1FF
    "m_grey": (94, 107, 138, 255),    # #5E6B8A
    "m_bone": (205, 191, 174, 255),   # #CDBFAE
    "m_purple": (111, 90, 134, 255),  # #6F5A86
    "m_dark": (77, 63, 99, 255),      # #4D3F63
    "trans": (0, 0, 0, 0)
}

def set_px(draw, x, y, col):
    draw.point((x, y), fill=col)

def draw_thick_circle(draw, cx, cy, r, outline_col, fill_col=None):
    r_int = int(round(r))
    for dy in range(-r_int, r_int + 1):
        for dx in range(-r_int, r_int + 1):
            d2 = dx * dx + dy * dy
            if d2 <= r_int * r_int:
                if fill_col:
                    set_px(draw, cx + dx, cy + dy, fill_col)
                if (r_int - 1.5) * (r_int - 1.5) <= d2:
                    set_px(draw, cx + dx, cy + dy, outline_col)

# -------------------------------------------------------------
# 1. THE WARDEN (Sentinel Strain Boss)
# -------------------------------------------------------------
def create_warden_idle():
    fw, fh, n = 64, 64, 4
    img = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    draw = ImageDraw.Draw(img)
    for f in range(n):
        ox = f * fw
        cx, cy = ox + 32, 34 + int(math.sin(f * math.pi / 2) * 1.5)
        # Drop shadow
        draw.ellipse([cx - 20, 56, cx + 20, 62], fill=PAL["ink"])
        # Heavy hydraulic bipedal legs
        for leg_dir in [-1, 1]:
            lx = cx + leg_dir * 14
            draw.rectangle([lx - 4, cy + 10, lx + 4, cy + 22], fill=PAL["ink"])
            draw.rectangle([lx - 3, cy + 11, lx + 3, cy + 21], fill=PAL["plate"])
            # Foot pod
            draw.rectangle([lx - 6, cy + 21, lx + 6, cy + 25], fill=PAL["ink"])
            draw.rectangle([lx - 5, cy + 22, lx + 5, cy + 24], fill=PAL["m_grey"])
        # Massive torso block
        draw.polygon([(cx - 18, cy + 12), (cx + 18, cy + 12), (cx + 22, cy - 14), (cx - 22, cy - 14)], fill=PAL["ink"])
        draw.polygon([(cx - 16, cy + 10), (cx + 16, cy + 10), (cx + 20, cy - 12), (cx - 20, cy - 12)], fill=PAL["deep"])
        # Armored chest carapace
        draw.polygon([(cx - 14, cy + 6), (cx + 14, cy + 6), (cx + 17, cy - 8), (cx - 17, cy - 8)], fill=PAL["plate"])
        draw.rectangle([cx - 12, cy - 6, cx + 12, cy + 4], fill=PAL["edge"])
        # Shoulder pauldron blocks
        for p_dir in [-1, 1]:
            px = cx + p_dir * 20
            draw.rectangle([px - 5, cy - 12, px + 5, cy + 2], fill=PAL["ink"])
            draw.rectangle([px - 4, cy - 11, px + 4, cy + 1], fill=PAL["m_grey"])
            # Exhaust vent
            draw.rectangle([px - 2, cy - 16, px + 2, cy - 12], fill=PAL["ink"])
            draw.rectangle([px - 1, cy - 15, px + 1, cy - 13], fill=PAL["sheen"])
            # Vent steam puff on frame 2 & 3
            if f in (2, 3):
                set_px(draw, px, cy - 17, PAL["white"])
                set_px(draw, px + 1, cy - 18, PAL["hero_hi"])
        # Amber cyclops optic visor (pulses slightly)
        draw.rectangle([cx - 8, cy - 4, cx + 8, cy], fill=PAL["ink"])
        optic_col = PAL["orange"] if f % 2 == 0 else PAL["danger"]
        draw.rectangle([cx - 7, cy - 3, cx + 7, cy - 1], fill=optic_col)
        set_px(draw, cx - 2, cy - 2, PAL["white"])
        set_px(draw, cx - 1, cy - 2, PAL["white"])
        # Heavy hydraulic claw fists
        for c_dir in [-1, 1]:
            claw_x = cx + c_dir * 24
            claw_y = cy + 4 + int(math.sin(f * math.pi / 2 + c_dir) * 1.5)
            draw.rectangle([claw_x - 4, claw_y, claw_x + 4, claw_y + 8], fill=PAL["ink"])
            draw.rectangle([claw_x - 3, claw_y + 1, claw_x + 3, claw_y + 7], fill=PAL["plate"])
            # Pincer claws
            draw.polygon([(claw_x - 4, claw_y + 8), (claw_x - 1, claw_y + 14), (claw_x, claw_y + 8)], fill=PAL["ink"])
            draw.polygon([(claw_x + 4, claw_y + 8), (claw_x + 1, claw_y + 14), (claw_x, claw_y + 8)], fill=PAL["ink"])
            set_px(draw, claw_x - 2, claw_y + 11, PAL["danger"])
            set_px(draw, claw_x + 2, claw_y + 11, PAL["danger"])
    return img

def create_warden_move():
    fw, fh, n = 64, 64, 6
    img = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    draw = ImageDraw.Draw(img)
    for f in range(n):
        ox = f * fw
        phase = (f / n) * math.pi * 2
        bob = int(abs(math.sin(phase)) * 3)
        cx, cy = ox + 32, 34 - bob
        draw.ellipse([cx - 20, 56, cx + 20, 62], fill=PAL["ink"])
        # Alternating leg stride
        leg_l_off = int(math.sin(phase) * 5)
        leg_r_off = -leg_l_off
        for leg_dir, loff in [(-1, leg_l_off), (1, leg_r_off)]:
            lx = cx + leg_dir * 14 + int(loff * 0.4)
            ly = cy + 10
            draw.rectangle([lx - 4, ly, lx + 4, ly + 12 - int(loff * 0.5)], fill=PAL["ink"])
            draw.rectangle([lx - 3, ly + 1, lx + 3, ly + 11 - int(loff * 0.5)], fill=PAL["plate"])
            draw.rectangle([lx - 6, ly + 12 - int(loff * 0.5), lx + 6, ly + 16 - int(loff * 0.5)], fill=PAL["ink"])
            draw.rectangle([lx - 5, ly + 13 - int(loff * 0.5), lx + 5, ly + 15 - int(loff * 0.5)], fill=PAL["m_grey"])
        # Torso
        draw.polygon([(cx - 18, cy + 12), (cx + 18, cy + 12), (cx + 22, cy - 14), (cx - 22, cy - 14)], fill=PAL["ink"])
        draw.polygon([(cx - 16, cy + 10), (cx + 16, cy + 10), (cx + 20, cy - 12), (cx - 20, cy - 12)], fill=PAL["deep"])
        draw.polygon([(cx - 14, cy + 6), (cx + 14, cy + 6), (cx + 17, cy - 8), (cx - 17, cy - 8)], fill=PAL["plate"])
        draw.rectangle([cx - 12, cy - 6, cx + 12, cy + 4], fill=PAL["edge"])
        # Pauldrons
        for p_dir in [-1, 1]:
            px = cx + p_dir * 20
            draw.rectangle([px - 5, cy - 12, px + 5, cy + 2], fill=PAL["ink"])
            draw.rectangle([px - 4, cy - 11, px + 4, cy + 1], fill=PAL["m_grey"])
            draw.rectangle([px - 2, cy - 16, px + 2, cy - 12], fill=PAL["ink"])
            draw.rectangle([px - 1, cy - 15, px + 1, cy - 13], fill=PAL["sheen"])
        # Optic
        draw.rectangle([cx - 8, cy - 4, cx + 8, cy], fill=PAL["ink"])
        draw.rectangle([cx - 7, cy - 3, cx + 7, cy - 1], fill=PAL["orange"])
        set_px(draw, cx - 1, cy - 2, PAL["white"])
        # Arms swinging with stride
        for c_dir, loff in [(-1, leg_l_off), (1, leg_r_off)]:
            claw_x = cx + c_dir * 24
            claw_y = cy + 4 - int(loff * 0.8)
            draw.rectangle([claw_x - 4, claw_y, claw_x + 4, claw_y + 8], fill=PAL["ink"])
            draw.rectangle([claw_x - 3, claw_y + 1, claw_x + 3, claw_y + 7], fill=PAL["plate"])
            draw.polygon([(claw_x - 4, claw_y + 8), (claw_x - 1, claw_y + 14), (claw_x, claw_y + 8)], fill=PAL["ink"])
            draw.polygon([(claw_x + 4, claw_y + 8), (claw_x + 1, claw_y + 14), (claw_x, claw_y + 8)], fill=PAL["ink"])
            set_px(draw, claw_x - 2, claw_y + 11, PAL["danger"])
            set_px(draw, claw_x + 2, claw_y + 11, PAL["danger"])
    return img

def create_warden_brace():
    fw, fh, n = 64, 64, 4
    img = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    draw = ImageDraw.Draw(img)
    for f in range(n):
        ox = f * fw
        cx, cy = ox + 32, 38 # Lower crouching stance
        draw.ellipse([cx - 24, 56, cx + 24, 63], fill=PAL["ink"])
        # Wide braced legs
        for leg_dir in [-1, 1]:
            lx = cx + leg_dir * 18
            draw.rectangle([lx - 5, cy + 8, lx + 5, cy + 18], fill=PAL["ink"])
            draw.rectangle([lx - 4, cy + 9, lx + 4, cy + 17], fill=PAL["plate"])
            draw.rectangle([lx - 7, cy + 17, lx + 7, cy + 22], fill=PAL["ink"])
            draw.rectangle([lx - 6, cy + 18, lx + 6, cy + 21], fill=PAL["m_grey"])
        # Crouched forward-leaning torso
        draw.polygon([(cx - 20, cy + 10), (cx + 20, cy + 10), (cx + 24, cy - 12), (cx - 24, cy - 12)], fill=PAL["ink"])
        draw.polygon([(cx - 18, cy + 8), (cx + 18, cy + 8), (cx + 22, cy - 10), (cx - 22, cy - 10)], fill=PAL["deep"])
        draw.polygon([(cx - 15, cy + 4), (cx + 15, cy + 4), (cx + 18, cy - 6), (cx - 18, cy - 6)], fill=PAL["plate"])
        # Rear thruster ignition flare! (Grows frame by frame)
        for p_dir in [-1, 1]:
            px = cx + p_dir * 22
            draw.rectangle([px - 5, cy - 10, px + 5, cy + 4], fill=PAL["ink"])
            draw.rectangle([px - 4, cy - 9, px + 4, cy + 3], fill=PAL["m_grey"])
            # Thruster jet flame behind
            flame_len = 6 + f * 4
            draw.polygon([(px - 3, cy - 10), (px + 3, cy - 10), (px, cy - 10 - flame_len)], fill=PAL["siren"])
            draw.polygon([(px - 2, cy - 10), (px + 2, cy - 10), (px, cy - 10 - int(flame_len * 0.7))], fill=PAL["orange"])
            draw.polygon([(px - 1, cy - 10), (px + 1, cy - 10), (px, cy - 10 - int(flame_len * 0.4))], fill=PAL["white"])
        # High-intensity red/amber charging eye
        draw.rectangle([cx - 9, cy - 3, cx + 9, cy + 2], fill=PAL["ink"])
        draw.rectangle([cx - 8, cy - 2, cx + 8, cy + 1], fill=PAL["siren"])
        set_px(draw, cx - 1, cy - 1, PAL["white"])
        set_px(draw, cx, cy - 1, PAL["white"])
        # Forward locked punch fists
        for c_dir in [-1, 1]:
            claw_x = cx + c_dir * 16
            claw_y = cy + 12
            draw.rectangle([claw_x - 5, claw_y, claw_x + 5, claw_y + 9], fill=PAL["ink"])
            draw.rectangle([claw_x - 4, claw_y + 1, claw_x + 4, claw_y + 8], fill=PAL["plate"])
    return img

def create_charge_lane():
    fw, fh, n = 32, 64, 4
    img = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    draw = ImageDraw.Draw(img)
    for f in range(n):
        ox = f * fw
        # Outer boundary rails
        for x in (ox + 1, ox + 2, ox + fw - 3, ox + fw - 2):
            for y in range(fh):
                if (y + f * 4) % 8 < 5:
                    set_px(draw, x, y, PAL["siren"])
        # Animated forward chevron arrows
        chevron_phase = (f * 16) % 32
        for cy in range(-16, fh + 16, 24):
            y = cy + chevron_phase
            if 4 <= y <= fh - 12:
                for step in range(10):
                    # Chevron point pointing downwards
                    px_l = ox + 16 - step
                    px_r = ox + 16 + step
                    py = int(y + step * 0.7)
                    if 0 <= py < fh:
                        set_px(draw, px_l, py, PAL["danger"])
                        set_px(draw, px_r, py, PAL["danger"])
                        if step < 4:
                            set_px(draw, px_l, py, PAL["white"])
                            set_px(draw, px_r, py, PAL["white"])
    return img

def create_ground_pound():
    # 96x96, 6 frames seismic ground pound shockwave ring with escape gap
    fw, fh, n = 96, 96, 6
    img = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    draw = ImageDraw.Draw(img)
    cx, cy = 48, 48
    for f in range(n):
        ox = f * fw
        progress = (f + 1) / n
        radius = 12 + progress * 32
        # Draw broken hexagonal ring with an opening/gap at top-right (-45 deg)
        for a_deg in range(0, 360, 4):
            # Escape gap between 30 and 80 degrees
            if 30 <= a_deg <= 80:
                continue
            rad = math.radians(a_deg)
            # Hexagonal deformation
            r_mod = radius * (1 + 0.08 * math.cos(6 * rad))
            px = int(round(ox + cx + math.cos(rad) * r_mod))
            py = int(round(cy + math.sin(rad) * r_mod))
            if ox <= px < ox + fw and 0 <= py < fh:
                set_px(draw, px, py, PAL["siren"] if f < 3 else PAL["danger"])
                # Inner rim
                px_in = int(round(ox + cx + math.cos(rad) * (r_mod - 2)))
                py_in = int(round(cy + math.sin(rad) * (r_mod - 2)))
                if ox <= px_in < ox + fw and 0 <= py_in < fh:
                    set_px(draw, px_in, py_in, PAL["orange"] if f < 3 else PAL["crit"])
        # Central impact crater cracks
        if f <= 3:
            for i in range(8):
                ang = i * (math.pi / 4) + 0.2
                cr_len = (f + 1) * 4
                for d in range(cr_len):
                    cpx = int(round(ox + cx + math.cos(ang) * d))
                    cpy = int(round(cy + math.sin(ang) * d))
                    if ox <= cpx < ox + fw and 0 <= cpy < fh:
                        set_px(draw, cpx, cpy, PAL["ink"])
                        if d < cr_len - 2:
                            set_px(draw, cpx + 1, cpy, PAL["plate"])
    return img

# -------------------------------------------------------------
# 2. THE LENS (Prism Core Boss)
# -------------------------------------------------------------
def create_lens_idle():
    fw, fh, n = 64, 64, 6
    img = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    draw = ImageDraw.Draw(img)
    for f in range(n):
        ox = f * fw
        cx, cy = ox + 32, 32 + int(math.sin(f * math.pi / 3) * 2.5)
        # Drop shadow on water floor
        draw.ellipse([cx - 16, 56, cx + 16, 61], fill=PAL["ink"])
        # 4 Orbiting crystal floating shard satellites
        for s_idx in range(4):
            sat_ang = (s_idx * math.pi / 2) + (f * math.pi / 6)
            sat_dist = 22 + math.sin(f * math.pi / 3 + s_idx) * 2
            sat_x = int(cx + math.cos(sat_ang) * sat_dist)
            sat_y = int(cy + math.sin(sat_ang) * (sat_dist * 0.65))
            # Diamond facet shard
            draw.polygon([(sat_x, sat_y - 4), (sat_x + 3, sat_y), (sat_x, sat_y + 4), (sat_x - 3, sat_y)], fill=PAL["ink"])
            draw.polygon([(sat_x, sat_y - 3), (sat_x + 2, sat_y), (sat_x, sat_y + 3), (sat_x - 2, sat_y)], fill=PAL["cryo"])
            set_px(draw, sat_x, sat_y, PAL["white"])
        # Main Octagonal Crystal Core
        pts_outer = []
        pts_inner = []
        for i in range(8):
            ang = (i * math.pi / 4) + (math.pi / 8)
            pts_outer.append((cx + int(math.cos(ang) * 16), cy + int(math.sin(ang) * 16)))
            pts_inner.append((cx + int(math.cos(ang) * 14), cy + int(math.sin(ang) * 14)))
        draw.polygon(pts_outer, fill=PAL["ink"])
        draw.polygon(pts_inner, fill=PAL["nanites"])
        # Inner Rotating Geometric Facets
        facet_rot = f * (math.pi / 6)
        core_pts = []
        for i in range(6):
            ang = (i * math.pi / 3) + facet_rot
            core_pts.append((cx + int(math.cos(ang) * 9), cy + int(math.sin(ang) * 9)))
        draw.polygon(core_pts, fill=PAL["deep"])
        # Central brilliant refractive core
        draw.ellipse([cx - 4, cy - 4, cx + 4, cy + 4], fill=PAL["cryo"])
        draw.ellipse([cx - 2, cy - 2, cx + 2, cy + 2], fill=PAL["white"])
        # Refractive glint rays
        set_px(draw, cx - 8, cy, PAL["hero_hi"])
        set_px(draw, cx + 8, cy, PAL["hero_hi"])
        set_px(draw, cx, cy - 8, PAL["hero_hi"])
        set_px(draw, cx, cy + 8, PAL["hero_hi"])
    return img

def create_crystal_shard():
    # 16x16, 4 frames projectile shard
    fw, fh, n = 16, 16, 4
    img = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    draw = ImageDraw.Draw(img)
    for f in range(n):
        ox = f * fw
        cx, cy = ox + 8, 8
        # Elongated diamond projectile
        draw.polygon([(cx - 7, cy), (cx, cy - 4), (cx + 7, cy), (cx, cy + 4)], fill=PAL["ink"])
        draw.polygon([(cx - 6, cy), (cx, cy - 3), (cx + 6, cy), (cx, cy + 3)], fill=PAL["nanites"] if f % 2 == 0 else PAL["cryo"])
        # White kinetic penetrator tip
        draw.polygon([(cx + 2, cy - 1), (cx + 6, cy), (cx + 2, cy + 1)], fill=PAL["white"])
        draw.line([(cx - 4, cy), (cx + 2, cy)], fill=PAL["hero_hi"])
    return img

def create_prismatic_beam():
    # 32x32, 4 frames prismatic beam repeating tile
    fw, fh, n = 32, 32, 4
    img = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    draw = ImageDraw.Draw(img)
    for f in range(n):
        ox = f * fw
        # Outer chromatic edge dispersion
        draw.rectangle([ox, 6, ox + fw - 1, 25], fill=PAL["ink"])
        # Cyan & Purple outer mantle
        draw.rectangle([ox, 8, ox + fw - 1, 23], fill=PAL["nanites"])
        draw.rectangle([ox, 10, ox + fw - 1, 21], fill=PAL["cryo"])
        # Intense white plasma core
        draw.rectangle([ox, 12, ox + fw - 1, 19], fill=PAL["white"])
        # Periodic chromatic energy nodes
        node_x = ox + (f * 8) % fw
        draw.ellipse([node_x - 3, 9, node_x + 3, 22], fill=PAL["hero_hi"])
        draw.ellipse([node_x - 1, 11, node_x + 1, 20], fill=PAL["white"])
    return img

# -------------------------------------------------------------
# 3. THE AMALGAM'S TENTACLES (Hive Mother Boss)
# -------------------------------------------------------------
def create_tentacle_erupt():
    # 48x64, 6 frames
    fw, fh, n = 48, 64, 6
    img = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    draw = ImageDraw.Draw(img)
    cx = 24
    for f in range(n):
        ox = f * fw
        progress = (f + 1) / n
        height = int(progress * 46)
        base_y = 56
        top_y = base_y - height
        # Boiling maw on floor
        draw.ellipse([ox + cx - 14, base_y - 4, ox + cx + 14, base_y + 4], fill=PAL["ink"])
        draw.ellipse([ox + cx - 12, base_y - 3, ox + cx + 12, base_y + 3], fill=PAL["m_dark"])
        # Slime splash droplets at base
        if f >= 1:
            for s_x, s_y in [(-12, -4), (12, -5), (-8, -8), (9, -7)]:
                sp_x = ox + cx + s_x
                sp_y = base_y + s_y - (f * 2)
                if 0 <= sp_y < fh:
                    set_px(draw, sp_x, sp_y, PAL["hero_main"])
        # Rising segmented tentacle trunk
        curve = math.sin(f * 0.8) * 4
        # Draw segmented links
        for y_step in range(base_y, top_y, -2):
            frac = (base_y - y_step) / max(1, height)
            w = int((1 - frac * 0.6) * 10)
            cur_x = ox + cx + int(math.sin(frac * math.pi) * curve)
            draw.rectangle([cur_x - w, y_step - 1, cur_x + w, y_step + 1], fill=PAL["ink"])
            draw.rectangle([cur_x - w + 1, y_step, cur_x + w - 1, y_step], fill=PAL["m_purple"])
            # Bioluminescent suction cups on side
            if y_step % 6 == 0:
                suck_x = cur_x + (w - 2)
                set_px(draw, suck_x, y_step, PAL["hero_main"])
                set_px(draw, suck_x + 1, y_step, PAL["hero_hi"])
        # Tentacle tip
        draw.ellipse([ox + cx + int(curve) - 3, top_y - 3, ox + cx + int(curve) + 3, top_y + 3], fill=PAL["ink"])
        draw.ellipse([ox + cx + int(curve) - 2, top_y - 2, ox + cx + int(curve) + 2, top_y + 2], fill=PAL["m_purple"])
        set_px(draw, ox + cx + int(curve), top_y - 1, PAL["hero_hi"])
    return img

def create_tentacle_slam():
    # 48x80, 6 frames
    # Frames 0-2: Overhead arch & whip windup
    # Frame 3: Impact frame (vertical straight downward smash)
    # Frames 4-5: Ground splatter & shockwave recoil
    fw, fh, n = 48, 80, 6
    img = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    draw = ImageDraw.Draw(img)
    cx, base_y = 24, 70
    for f in range(n):
        ox = f * fw
        if f <= 2:
            # Windup overhead whip arching back then forward
            arch_bend = (f - 1) * 12
            for step in range(25):
                t_frac = step / 25.0
                tx = ox + cx + int(math.sin(t_frac * math.pi) * arch_bend)
                ty = base_y - int(t_frac * 55)
                w = int((1 - t_frac * 0.5) * 8)
                draw.rectangle([tx - w, ty - 1, tx + w, ty + 1], fill=PAL["ink"])
                draw.rectangle([tx - w + 1, ty, tx + w - 1, ty], fill=PAL["m_purple"])
                if step % 5 == 0:
                    set_px(draw, tx + w - 1, ty, PAL["hero_main"])
        elif f == 3:
            # High-velocity straight impact strike!
            # Heavy vertical column smashing down
            draw.polygon([(ox + cx - 10, base_y), (ox + cx + 10, base_y), (ox + cx + 5, base_y - 65), (ox + cx - 5, base_y - 65)], fill=PAL["ink"])
            draw.polygon([(ox + cx - 8, base_y), (ox + cx + 8, base_y), (ox + cx + 4, base_y - 64), (ox + cx - 4, base_y - 64)], fill=PAL["m_purple"])
            # White kinetic impact flash line
            draw.line([(ox + cx, base_y - 60), (ox + cx, base_y)], fill=PAL["white"], width=2)
            # Ground impact shockwave dust/slime splat
            draw.ellipse([ox + cx - 22, base_y - 6, ox + cx + 22, base_y + 6], fill=PAL["siren"])
            draw.ellipse([ox + cx - 16, base_y - 4, ox + cx + 16, base_y + 4], fill=PAL["white"])
        else:
            # Recoil & dissolving slime residue
            fade = 5 - f
            draw.ellipse([ox + cx - 18, base_y - 5, ox + cx + 18, base_y + 5], fill=PAL["ink"])
            draw.ellipse([ox + cx - 15, base_y - 4, ox + cx + 15, base_y + 4], fill=PAL["m_dark"])
            # Slime pools
            for sx, sy in [(-14, 0), (14, 0), (-8, -3), (8, 2)]:
                draw.ellipse([ox + cx + sx - 3, base_y + sy - 2, ox + cx + sx + 3, base_y + sy + 2], fill=PAL["hero_main"])
    return img

def create_tentacle_idle():
    # 48x64, 4 frames looping writhing obstacle pillar
    fw, fh, n = 48, 64, 4
    img = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    draw = ImageDraw.Draw(img)
    cx, base_y = 24, 56
    for f in range(n):
        ox = f * fw
        # Ground base socket
        draw.ellipse([ox + cx - 12, base_y - 4, ox + cx + 12, base_y + 4], fill=PAL["ink"])
        draw.ellipse([ox + cx - 10, base_y - 3, ox + cx + 10, base_y + 3], fill=PAL["m_dark"])
        # Writhing muscular column
        sway = math.sin(f * math.pi / 2) * 5
        for step in range(22):
            frac = step / 22.0
            ty = base_y - int(frac * 48)
            tx = ox + cx + int(math.sin(frac * math.pi * 1.5) * sway)
            w = int((1 - frac * 0.5) * 8)
            draw.rectangle([tx - w, ty - 1, tx + w, ty + 1], fill=PAL["ink"])
            draw.rectangle([tx - w + 1, ty, tx + w - 1, ty], fill=PAL["m_purple"])
            if step % 4 == 0:
                suck_x = tx + (w - 1)
                set_px(draw, suck_x, ty, PAL["hero_main"])
                set_px(draw, suck_x - 1, ty, PAL["hero_hi"])
        # Bulbous head
        tip_x = ox + cx + int(sway)
        draw.ellipse([tip_x - 4, base_y - 52, tip_x + 4, base_y - 44], fill=PAL["ink"])
        draw.ellipse([tip_x - 3, base_y - 51, tip_x + 3, base_y - 45], fill=PAL["m_purple"])
        set_px(draw, tip_x, base_y - 48, PAL["hero_main"])
    return img

def create_cracked_ring():
    # 48x48, 6 frames cracked floor warning sigil (Illaoi-style tell)
    fw, fh, n = 48, 48, 6
    img = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    draw = ImageDraw.Draw(img)
    cx, cy = 24, 24
    for f in range(n):
        ox = f * fw
        progress = (f + 1) / n
        radius = 10 + int(progress * 10)
        # Cracked outer boundary
        for a_deg in range(0, 360, 10):
            rad = math.radians(a_deg)
            px = int(round(ox + cx + math.cos(rad) * radius))
            py = int(round(cy + math.sin(rad) * radius * 0.75))
            if (a_deg + f * 20) % 30 < 20:
                set_px(draw, px, py, PAL["siren"])
                if f >= 3:
                    set_px(draw, px, py - 1, PAL["orange"])
        # Fissures radiating from center
        for i in range(5):
            ang = (i * math.pi * 2 / 5) + 0.3
            f_len = int(progress * 16)
            for d in range(2, f_len):
                fx = int(round(ox + cx + math.cos(ang) * d))
                fy = int(round(cy + math.sin(ang) * d * 0.75))
                set_px(draw, fx, fy, PAL["ink"])
                if d % 2 == 0:
                    set_px(draw, fx, fy - 1, PAL["hero_main"])
    return img

def create_slam_lane():
    # 32x64, 4 frames linear slam danger runway
    fw, fh, n = 32, 64, 4
    img = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    draw = ImageDraw.Draw(img)
    for f in range(n):
        ox = f * fw
        # Side guide tracks
        for y in range(fh):
            if (y + f * 3) % 6 < 4:
                set_px(draw, ox + 3, y, PAL["siren"])
                set_px(draw, ox + fw - 4, y, PAL["siren"])
        # Danger crosshatch pattern
        for y in range(0, fh, 12):
            draw.line([(ox + 4, y + f * 2), (ox + fw - 5, y + f * 2 + 8)], fill=PAL["danger"])
    return img

# -------------------------------------------------------------
# 4. BEEFCAKE BUBBLE (vfx/bubble for ART-HOOKS.md)
# -------------------------------------------------------------
def create_beefcake_bubble():
    # 104x104, 6 frames looping oceanic shield bubble
    fw, fh, n = 104, 104, 6
    img = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    draw = ImageDraw.Draw(img)
    cx, cy = 52, 52
    r = 44 # 44 px radius (22 world units, exactly matches R=25 scaled)
    for f in range(n):
        ox = f * fw
        center_x = ox + cx
        # 1. Outer rim boundary in ink & cryo glow
        draw_thick_circle(draw, center_x, cy, r, PAL["ink"])
        draw_thick_circle(draw, center_x, cy, r - 1, PAL["cryo"])
        draw_thick_circle(draw, center_x, cy, r - 2, PAL["hero_main"])
        
        # 2. Specular reflection arc (top-left)
        for a_deg in range(120, 165):
            rad = math.radians(a_deg)
            px = int(round(center_x + math.cos(rad) * (r - 4)))
            py = int(round(cy - math.sin(rad) * (r - 4)))
            set_px(draw, px, py, PAL["white"])
            set_px(draw, px + 1, py, PAL["hero_hi"])
        
        # 3. Secondary bottom-right sheen
        for a_deg in range(300, 335):
            rad = math.radians(a_deg)
            px = int(round(center_x + math.cos(rad) * (r - 5)))
            py = int(round(cy - math.sin(rad) * (r - 5)))
            set_px(draw, px, py, PAL["rare"])

        # 4. Orbiting shimmer micro-pearl bubbles
        for i in range(3):
            orbit_ang = (i * math.pi * 2 / 3) + (f * math.pi / 3)
            bx = int(round(center_x + math.cos(orbit_ang) * (r - 3)))
            by = int(round(cy + math.sin(orbit_ang) * (r - 3)))
            draw.rectangle([bx - 1, by - 1, bx + 1, by + 1], fill=PAL["white"])
            set_px(draw, bx, by, PAL["hero_hi"])
    return img

def main():
    print("Generating comprehensive Boss & Signature Attack Sprite Suite...")
    
    tasks = [
        # Warden
        (os.path.join(MUTANTS_DIR, "boss_warden_idle.png"), create_warden_idle()),
        (os.path.join(MUTANTS_DIR, "boss_warden_move.png"), create_warden_move()),
        (os.path.join(MUTANTS_DIR, "boss_warden_brace.png"), create_warden_brace()),
        (os.path.join(BOSS_DIR, "tell_charge_lane.png"), create_charge_lane()),
        (os.path.join(BOSS_DIR, "fx_warden_ground_pound.png"), create_ground_pound()),
        # Lens
        (os.path.join(MUTANTS_DIR, "boss_lens_idle.png"), create_lens_idle()),
        (os.path.join(BOSS_DIR, "lens_crystal_shard.png"), create_crystal_shard()),
        (os.path.join(BOSS_DIR, "fx_prismatic_beam.png"), create_prismatic_beam()),
        # Amalgam Tentacles
        (os.path.join(BOSS_DIR, "amalgam_tentacle_erupt.png"), create_tentacle_erupt()),
        (os.path.join(BOSS_DIR, "amalgam_tentacle_slam.png"), create_tentacle_slam()),
        (os.path.join(BOSS_DIR, "amalgam_tentacle_idle.png"), create_tentacle_idle()),
        (os.path.join(BOSS_DIR, "tell_cracked_ring.png"), create_cracked_ring()),
        (os.path.join(BOSS_DIR, "tell_slam_lane.png"), create_slam_lane()),
        # Beefcake Bubble
        (os.path.join(VFX_DIR, "bubble.png"), create_beefcake_bubble()),
    ]

    for path, img in tasks:
        img.save(path, "PNG")
        print(f" -> Generated {os.path.relpath(path, REPO_ROOT)} ({img.size[0]}x{img.size[1]})")

    # Update manifest.json with all newly created sprites
    print("\nUpdating assets/manifest.json...")
    with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
        manifest = json.load(f)

    sprites = manifest.setdefault("sprites", {})

    new_entries = {
        "mutants/boss_warden_idle.png": {
            "file": "mutants/boss_warden_idle.png", "name": "The Warden Heavy Armoured Titan Idle",
            "frameW": 64, "frameH": 64, "frames": 4, "fps": 8, "loop": True, "anchor": [32, 48]
        },
        "mutants/boss_warden_move.png": {
            "file": "mutants/boss_warden_move.png", "name": "The Warden Heavy Hydraulic Stomp",
            "frameW": 64, "frameH": 64, "frames": 6, "fps": 8, "loop": True, "anchor": [32, 48]
        },
        "mutants/boss_warden_brace.png": {
            "file": "mutants/boss_warden_brace.png", "name": "The Warden Defensive Charge Brace",
            "frameW": 64, "frameH": 64, "frames": 4, "fps": 8, "loop": False, "anchor": [32, 48]
        },
        "boss/tell_charge_lane.png": {
            "file": "boss/tell_charge_lane.png", "name": "The Warden Charge Runway Tell",
            "frameW": 32, "frameH": 64, "frames": 4, "fps": 8, "loop": True, "anchor": [16, 0]
        },
        "boss/fx_warden_ground_pound.png": {
            "file": "boss/fx_warden_ground_pound.png", "name": "The Warden Seismic Ground Pound Shockwave",
            "frameW": 96, "frameH": 96, "frames": 6, "fps": 10, "loop": False, "anchor": [48, 48]
        },
        "mutants/boss_lens_idle.png": {
            "file": "mutants/boss_lens_idle.png", "name": "The Lens Crystalline Prism Core",
            "frameW": 64, "frameH": 64, "frames": 6, "fps": 8, "loop": True, "anchor": [32, 32]
        },
        "boss/lens_crystal_shard.png": {
            "file": "boss/lens_crystal_shard.png", "name": "The Lens Crystal Fan Projectile Shard",
            "frameW": 16, "frameH": 16, "frames": 4, "fps": 12, "loop": True, "anchor": [8, 8]
        },
        "boss/fx_prismatic_beam.png": {
            "file": "boss/fx_prismatic_beam.png", "name": "The Lens Prismatic Laser Beam Core",
            "frameW": 32, "frameH": 32, "frames": 4, "fps": 12, "loop": True, "anchor": [16, 16]
        },
        "boss/amalgam_tentacle_erupt.png": {
            "file": "boss/amalgam_tentacle_erupt.png", "name": "The Amalgam Tentacle Eruption",
            "frameW": 48, "frameH": 64, "frames": 6, "fps": 10, "loop": False, "anchor": [24, 56]
        },
        "boss/amalgam_tentacle_slam.png": {
            "file": "boss/amalgam_tentacle_slam.png", "name": "The Amalgam Overhead Tentacle Slam",
            "frameW": 48, "frameH": 80, "frames": 6, "fps": 10, "loop": False, "anchor": [24, 70]
        },
        "boss/amalgam_tentacle_idle.png": {
            "file": "boss/amalgam_tentacle_idle.png", "name": "The Amalgam Obstacle Tentacle Idle",
            "frameW": 48, "frameH": 64, "frames": 4, "fps": 8, "loop": True, "anchor": [24, 56]
        },
        "boss/tell_cracked_ring.png": {
            "file": "boss/tell_cracked_ring.png", "name": "The Amalgam Cracked Ground Warning Sigil",
            "frameW": 48, "frameH": 48, "frames": 6, "fps": 8, "loop": True, "anchor": [24, 24]
        },
        "boss/tell_slam_lane.png": {
            "file": "boss/tell_slam_lane.png", "name": "The Amalgam Linear Slam Lane Tell",
            "frameW": 32, "frameH": 64, "frames": 4, "fps": 8, "loop": True, "anchor": [16, 0]
        },
        "vfx/bubble.png": {
            "file": "vfx/bubble.png", "name": "Beefcake Gland Oceanic Shield Bubble",
            "frameW": 104, "frameH": 104, "frames": 6, "fps": 6, "loop": True, "anchor": [52, 52]
        }
    }

    sprites.update(new_entries)

    with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)

    print(f" -> Added {len(new_entries)} entries to manifest.json.")

if __name__ == "__main__":
    main()
