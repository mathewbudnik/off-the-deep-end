#!/usr/bin/env python3
"""
build_authentic_explosions.py
Generates high-impact, authentic 16-bit retro arcade pixel art for:
1. world/fx_explosion_fire.png (80x80, 8 frames @ 12 fps)
2. world/fx_explosion_plasma.png (80x80, 8 frames @ 12 fps)

Strictly adheres to:
- 32-color PALETTE
- Binary alpha only (0 or 255)
- Dynamic volumetric cloud lobes, incandescent core expansion, flying ember debris, and rolling smoke dissipation
- Zero tiny faint dithered dots
"""

import math
import random
from PIL import Image, ImageDraw

REPO_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"

# 32-color Palette
PAL = {
    "trans": (0, 0, 0, 0),
    "ink": (7, 6, 15, 255),             # #07060F
    "white": (255, 255, 255, 255),       # #FFFFFF
    "flash": (255, 255, 255, 255),       # #FFFFFF
    "danger": (244, 224, 77, 255),       # #F4E04D
    "siren": (255, 64, 88, 255),         # #FF4058
    "crit": (255, 224, 58, 255),         # #FFE03A
    
    # Hero
    "hero_main": (124, 245, 208, 255),   # #7CF5D0
    "hero_shade": (63, 201, 164, 255),   # #3FC9A4
    "hero_hi": (217, 255, 243, 255),     # #D9FFF3
    
    # World
    "world_abyss": (11, 10, 31, 255),    # #0B0A1F
    "world_deep": (21, 19, 58, 255),     # #15133A
    "world_plate": (35, 32, 85, 255),    # #232055
    "world_edge": (47, 43, 107, 255),    # #2F2B6B
    "world_sheen": (58, 76, 143, 255),   # #3A4C8F
    
    # Mutant
    "m0": (111, 90, 134, 255),          # #6F5A86
    "m1": (77, 63, 99, 255),            # #4D3F63
    "m2": (94, 107, 138, 255),          # #5E6B8A
    "m3": (205, 191, 174, 255),         # #CDBFAE
    "m4": (176, 143, 138, 255),         # #B08F8A
    "m5": (156, 147, 181, 255),         # #9C93B5
    
    # Hope
    "hope_peach": (255, 181, 154, 255),  # #FFB59A
    "hope_pink": (255, 158, 199, 255),   # #FF9EC7
    "hope_orange": (255, 179, 107, 255), # #FFB36B
    
    # Elements
    "el_plasma": (255, 138, 26, 255),    # #FF8A1A
    "el_radiation": (168, 255, 62, 255), # #A8FF3E
    "el_nanites": (192, 107, 255, 255),  # #C06BFF
    "el_cryo": (127, 230, 255, 255),     # #7FE6FF
    "el_gravity": (77, 123, 255, 255),   # #4D7BFF
    
    # Loot
    "loot_rare": (62, 193, 255, 255),    # #3EC1FF
}

def draw_blob(draw, ox, cx, cy, r, fill, outline=None):
    draw.ellipse([ox + cx - r, cy - r, ox + cx + r, cy + r], fill=fill, outline=outline)

def draw_cluster(draw, ox, cx, cy, radii, fill, outline=None):
    for dx, dy, r in radii:
        draw_blob(draw, ox, cx + dx, cy + dy, r, fill, outline)

# -------------------------------------------------------------
# 1. VOLUMETRIC FIRE EXPLOSION (80x80, 8 frames)
# -------------------------------------------------------------
def make_fire_explosion():
    fw, fh, n = 80, 80, 8
    img = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    draw = ImageDraw.Draw(img)
    cx, cy = 40, 40

    for f in range(n):
        ox = f * fw

        if f == 0:
            # Frame 0: Initial hypersonic ignition flash
            # Dark containment rim
            draw_blob(draw, ox, cx, cy, 18, PAL["ink"])
            draw_blob(draw, ox, cx, cy, 16, PAL["siren"])
            draw_blob(draw, ox, cx, cy, 13, PAL["el_plasma"])
            draw_blob(draw, ox, cx, cy, 9, PAL["danger"])
            draw_blob(draw, ox, cx, cy, 6, PAL["white"])
            # Outward flash needles
            for a in range(0, 360, 45):
                rad = math.radians(a)
                x1 = ox + cx + int(math.cos(rad) * 16)
                y1 = cy + int(math.sin(rad) * 16)
                x2 = ox + cx + int(math.cos(rad) * 25)
                y2 = cy + int(math.sin(rad) * 25)
                draw.line([(x1, y1), (x2, y2)], fill=PAL["white"], width=2)

        elif f == 1:
            # Frame 1: Rapid violent expansion & shockwave bloom
            draw_blob(draw, ox, cx, cy, 27, PAL["ink"])
            draw_blob(draw, ox, cx, cy, 25, PAL["siren"])
            # Multi-lobe fire core
            lobes = [(0, 0, 22), (-6, -5, 14), (6, -4, 15), (-5, 6, 14), (7, 5, 13)]
            draw_cluster(draw, ox, cx, cy, lobes, PAL["el_plasma"])
            # Inner white/danger core
            draw_blob(draw, ox, cx, cy, 16, PAL["danger"])
            draw_blob(draw, ox, cx, cy, 11, PAL["crit"])
            draw_blob(draw, ox, cx, cy, 7, PAL["white"])
            # Sparks
            for (sx, sy) in [(-22, -18), (24, -16), (-20, 22), (22, 20), (0, -28), (0, 28)]:
                draw.rectangle([ox + cx + sx - 1, cy + sy - 1, ox + cx + sx + 1, cy + sy + 1], fill=PAL["danger"])

        elif f == 2:
            # Frame 2: Peak fireball detonation with dense shaded volumetric billows
            # Deep dark border
            lobes_ext = [
                (0, 0, 32), (-12, -10, 20), (12, -9, 21), (-13, 11, 20), (14, 10, 20),
                (0, -18, 17), (0, 18, 17), (-20, 0, 16), (20, 0, 16)
            ]
            draw_cluster(draw, ox, cx, cy, lobes_ext, PAL["ink"])
            draw_cluster(draw, ox, cx, cy, [(dx, dy, r - 2) for dx, dy, r in lobes_ext], PAL["siren"])
            draw_cluster(draw, ox, cx, cy, [(dx, dy, r - 5) for dx, dy, r in lobes_ext], PAL["el_plasma"])
            draw_cluster(draw, ox, cx, cy, [(0, 0, 18), (-6, -4, 12), (6, -4, 13), (0, 6, 13)], PAL["hope_orange"])
            draw_cluster(draw, ox, cx, cy, [(0, 0, 12), (-3, -2, 8), (3, -2, 8)], PAL["danger"])
            draw_blob(draw, ox, cx, cy, 7, PAL["white"])
            # Flying embers
            for (sx, sy) in [(-32, -15), (31, -20), (-28, 26), (30, 24), (-8, -34), (8, 33)]:
                draw.rectangle([ox + cx + sx - 1, cy + sy - 1, ox + cx + sx + 1, cy + sy + 1], fill=PAL["crit"])

        elif f == 3:
            # Frame 3: Rolling turbulent fireball lobes separating
            lobes_billow = [
                (-10, -12, 22), (12, -11, 22), (-12, 12, 21), (13, 13, 20),
                (-22, -2, 16), (22, 1, 16), (1, -24, 16), (-1, 24, 16)
            ]
            draw_cluster(draw, ox, cx, cy, lobes_billow, PAL["ink"])
            draw_cluster(draw, ox, cx, cy, [(dx, dy, r - 2) for dx, dy, r in lobes_billow], PAL["m1"])
            draw_cluster(draw, ox, cx, cy, [(dx, dy, r - 5) for dx, dy, r in lobes_billow], PAL["siren"])
            draw_cluster(draw, ox, cx, cy, [(dx, dy, r - 8) for dx, dy, r in lobes_billow if r > 18], PAL["el_plasma"])
            # Residual hot spots in centers of lobes
            for dx, dy, _ in lobes_billow[:4]:
                draw_blob(draw, ox, cx + dx, cy + dy, 7, PAL["hope_orange"])
                draw_blob(draw, ox, cx + dx, cy + dy, 4, PAL["danger"])
                draw.point((ox + cx + dx, cy + dy), fill=PAL["white"])
            # Flying sparks
            for (sx, sy) in [(-34, -22), (35, -24), (-33, 28), (34, 26), (18, -32), (-20, 31)]:
                draw.rectangle([ox + cx + sx - 1, cy + sy - 1, ox + cx + sx + 1, cy + sy + 1], fill=PAL["danger"])

        elif f == 4:
            # Frame 4: Expanding mushroom lobes cooling into heavy smoke with ember cores
            lobes_cool = [
                (-14, -15, 20), (15, -14, 20), (-15, 15, 19), (16, 15, 19),
                (-24, -4, 15), (25, 3, 15), (3, -27, 15), (-2, 26, 15)
            ]
            draw_cluster(draw, ox, cx, cy, lobes_cool, PAL["ink"])
            draw_cluster(draw, ox, cx, cy, [(dx, dy, r - 2) for dx, dy, r in lobes_cool], PAL["world_plate"])
            draw_cluster(draw, ox, cx, cy, [(dx, dy, r - 5) for dx, dy, r in lobes_cool], PAL["m1"])
            draw_cluster(draw, ox, cx, cy, [(dx, dy, r - 8) for dx, dy, r in lobes_cool if r > 16], PAL["m0"])
            # Scattered inner fire cracks
            for dx, dy in [(-12, -13), (13, -12), (-13, 13), (14, 13)]:
                draw_blob(draw, ox, cx + dx, cy + dy, 5, PAL["siren"])
                draw_blob(draw, ox, cx + dx, cy + dy, 3, PAL["el_plasma"])
                draw.point((ox + cx + dx, cy + dy), fill=PAL["danger"])
            # Spark debris
            for (sx, sy) in [(-35, -28), (36, -26), (-34, 30), (33, 30)]:
                draw.point((ox + cx + sx, cy + sy), fill=PAL["danger"])

        elif f == 5:
            # Frame 5: Dispersing smoke cloud with glowing fissures
            smoke_lobes = [
                (-16, -18, 17), (18, -16, 17), (-18, 17, 16), (19, 17, 16),
                (-26, -5, 13), (27, 4, 13), (4, -29, 13), (-3, 28, 13)
            ]
            draw_cluster(draw, ox, cx, cy, smoke_lobes, PAL["ink"])
            draw_cluster(draw, ox, cx, cy, [(dx, dy, r - 2) for dx, dy, r in smoke_lobes], PAL["world_deep"])
            draw_cluster(draw, ox, cx, cy, [(dx, dy, r - 5) for dx, dy, r in smoke_lobes], PAL["m1"])
            draw_cluster(draw, ox, cx, cy, [(dx, dy, r - 8) for dx, dy, r in smoke_lobes if r > 14], PAL["m5"])
            # Subtle ember sparks in center
            for dx, dy in [(-10, -10), (12, -9), (-11, 11), (12, 11)]:
                draw.point((ox + cx + dx, cy + dy), fill=PAL["siren"])
                draw.point((ox + cx + dx + 1, cy + dy), fill=PAL["el_plasma"])

        elif f == 6:
            # Frame 6: Thinning smoke billows separating outwards
            smoke_thin = [
                (-18, -20, 14), (20, -18, 14), (-20, 19, 13), (21, 19, 13),
                (-28, -6, 10), (29, 5, 10), (5, -31, 10), (-4, 30, 10)
            ]
            draw_cluster(draw, ox, cx, cy, smoke_thin, PAL["ink"])
            draw_cluster(draw, ox, cx, cy, [(dx, dy, r - 2) for dx, dy, r in smoke_thin], PAL["world_deep"])
            draw_cluster(draw, ox, cx, cy, [(dx, dy, r - 5) for dx, dy, r in smoke_thin if r > 11], PAL["m1"])

        elif f == 7:
            # Frame 7: Fading wisps of vapor
            smoke_wisps = [
                (-20, -22, 10), (22, -20, 10), (-22, 21, 9), (23, 21, 9),
                (-30, -7, 7), (31, 6, 7), (6, -33, 7), (-5, 32, 7)
            ]
            draw_cluster(draw, ox, cx, cy, smoke_wisps, PAL["ink"])
            draw_cluster(draw, ox, cx, cy, [(dx, dy, r - 2) for dx, dy, r in smoke_wisps if r > 7], PAL["world_deep"])

    return img

# -------------------------------------------------------------
# 2. VOLATILE PLASMA NOVA EXPLOSION (80x80, 8 frames)
# -------------------------------------------------------------
def make_plasma_explosion():
    fw, fh, n = 80, 80, 8
    img = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    draw = ImageDraw.Draw(img)
    cx, cy = 40, 40

    for f in range(n):
        ox = f * fw

        if f == 0:
            # Frame 0: High-energy electric singularity flash
            draw_blob(draw, ox, cx, cy, 18, PAL["ink"])
            draw_blob(draw, ox, cx, cy, 16, PAL["el_nanites"])
            draw_blob(draw, ox, cx, cy, 13, PAL["el_cryo"])
            draw_blob(draw, ox, cx, cy, 9, PAL["hero_main"])
            draw_blob(draw, ox, cx, cy, 6, PAL["white"])
            # Outward electric lightning needles
            for a in range(15, 375, 45):
                rad = math.radians(a)
                x1 = ox + cx + int(math.cos(rad) * 16)
                y1 = cy + int(math.sin(rad) * 16)
                x2 = ox + cx + int(math.cos(rad) * 26)
                y2 = cy + int(math.sin(rad) * 26)
                draw.line([(x1, y1), (x2, y2)], fill=PAL["white"], width=2)

        elif f == 1:
            # Frame 1: Rapid violent plasma nova detonation
            draw_blob(draw, ox, cx, cy, 27, PAL["ink"])
            draw_blob(draw, ox, cx, cy, 25, PAL["el_nanites"])
            lobes = [(0, 0, 22), (-6, -6, 14), (6, -5, 15), (-6, 6, 14), (7, 6, 13)]
            draw_cluster(draw, ox, cx, cy, lobes, PAL["loot_rare"])
            draw_cluster(draw, ox, cx, cy, [(0, 0, 16), (-4, -4, 11), (4, -4, 11), (0, 4, 11)], PAL["hero_main"])
            draw_cluster(draw, ox, cx, cy, [(0, 0, 10), (0, 0, 8)], PAL["hero_hi"])
            draw_blob(draw, ox, cx, cy, 6, PAL["white"])
            # Electric arc discharge nodes
            for (sx, sy) in [(-24, -18), (25, -16), (-22, 23), (24, 21), (0, -29), (0, 29)]:
                draw.rectangle([ox + cx + sx - 1, cy + sy - 1, ox + cx + sx + 1, cy + sy + 1], fill=PAL["hero_hi"])

        elif f == 2:
            # Frame 2: Peak volumetric plasma cloud with orbiting nanite energy lobes
            lobes_ext = [
                (0, 0, 32), (-12, -10, 20), (12, -9, 21), (-13, 11, 20), (14, 10, 20),
                (0, -18, 17), (0, 18, 17), (-20, 0, 16), (20, 0, 16)
            ]
            draw_cluster(draw, ox, cx, cy, lobes_ext, PAL["ink"])
            draw_cluster(draw, ox, cx, cy, [(dx, dy, r - 2) for dx, dy, r in lobes_ext], PAL["el_nanites"])
            draw_cluster(draw, ox, cx, cy, [(dx, dy, r - 5) for dx, dy, r in lobes_ext], PAL["loot_rare"])
            draw_cluster(draw, ox, cx, cy, [(0, 0, 18), (-6, -4, 12), (6, -4, 13), (0, 6, 13)], PAL["hero_main"])
            draw_cluster(draw, ox, cx, cy, [(0, 0, 12), (-3, -2, 8), (3, -2, 8)], PAL["hero_hi"])
            draw_blob(draw, ox, cx, cy, 7, PAL["white"])
            # Outward crackling arc sparks
            for (sx, sy) in [(-33, -16), (32, -21), (-29, 27), (31, 25), (-9, -35), (9, 34)]:
                draw.rectangle([ox + cx + sx - 1, cy + sy - 1, ox + cx + sx + 1, cy + sy + 1], fill=PAL["white"])

        elif f == 3:
            # Frame 3: Segmented ionized plasma lobes separating
            lobes_billow = [
                (-10, -12, 22), (12, -11, 22), (-12, 12, 21), (13, 13, 20),
                (-22, -2, 16), (22, 1, 16), (1, -24, 16), (-1, 24, 16)
            ]
            draw_cluster(draw, ox, cx, cy, lobes_billow, PAL["ink"])
            draw_cluster(draw, ox, cx, cy, [(dx, dy, r - 2) for dx, dy, r in lobes_billow], PAL["world_edge"])
            draw_cluster(draw, ox, cx, cy, [(dx, dy, r - 5) for dx, dy, r in lobes_billow], PAL["el_nanites"])
            draw_cluster(draw, ox, cx, cy, [(dx, dy, r - 8) for dx, dy, r in lobes_billow if r > 18], PAL["loot_rare"])
            # Core ionized nodes
            for dx, dy, _ in lobes_billow[:4]:
                draw_blob(draw, ox, cx + dx, cy + dy, 7, PAL["hero_main"])
                draw_blob(draw, ox, cx + dx, cy + dy, 4, PAL["hero_hi"])
                draw.point((ox + cx + dx, cy + dy), fill=PAL["white"])
            for (sx, sy) in [(-35, -23), (36, -25), (-34, 29), (35, 27)]:
                draw.rectangle([ox + cx + sx - 1, cy + sy - 1, ox + cx + sx + 1, cy + sy + 1], fill=PAL["hero_hi"])

        elif f == 4:
            # Frame 4: Turbulent ionized gas cooling with electric filaments
            lobes_cool = [
                (-14, -15, 20), (15, -14, 20), (-15, 15, 19), (16, 15, 19),
                (-24, -4, 15), (25, 3, 15), (3, -27, 15), (-2, 26, 15)
            ]
            draw_cluster(draw, ox, cx, cy, lobes_cool, PAL["ink"])
            draw_cluster(draw, ox, cx, cy, [(dx, dy, r - 2) for dx, dy, r in lobes_cool], PAL["world_deep"])
            draw_cluster(draw, ox, cx, cy, [(dx, dy, r - 5) for dx, dy, r in lobes_cool], PAL["world_edge"])
            draw_cluster(draw, ox, cx, cy, [(dx, dy, r - 8) for dx, dy, r in lobes_cool if r > 16], PAL["el_nanites"])
            # Arc remnants
            for dx, dy in [(-12, -13), (13, -12), (-13, 13), (14, 13)]:
                draw_blob(draw, ox, cx + dx, cy + dy, 5, PAL["loot_rare"])
                draw_blob(draw, ox, cx + dx, cy + dy, 3, PAL["hero_main"])
                draw.point((ox + cx + dx, cy + dy), fill=PAL["white"])

        elif f == 5:
            # Frame 5: Dispersing ionized plasma cloud
            smoke_lobes = [
                (-16, -18, 17), (18, -16, 17), (-18, 17, 16), (19, 17, 16),
                (-26, -5, 13), (27, 4, 13), (4, -29, 13), (-3, 28, 13)
            ]
            draw_cluster(draw, ox, cx, cy, smoke_lobes, PAL["ink"])
            draw_cluster(draw, ox, cx, cy, [(dx, dy, r - 2) for dx, dy, r in smoke_lobes], PAL["world_deep"])
            draw_cluster(draw, ox, cx, cy, [(dx, dy, r - 5) for dx, dy, r in smoke_lobes], PAL["world_edge"])
            draw_cluster(draw, ox, cx, cy, [(dx, dy, r - 8) for dx, dy, r in smoke_lobes if r > 14], PAL["el_nanites"])
            for dx, dy in [(-10, -10), (12, -9), (-11, 11), (12, 11)]:
                draw.point((ox + cx + dx, cy + dy), fill=PAL["hero_main"])

        elif f == 6:
            # Frame 6: Thinning plasma dissipation
            smoke_thin = [
                (-18, -20, 14), (20, -18, 14), (-20, 19, 13), (21, 19, 13),
                (-28, -6, 10), (29, 5, 10), (5, -31, 10), (-4, 30, 10)
            ]
            draw_cluster(draw, ox, cx, cy, smoke_thin, PAL["ink"])
            draw_cluster(draw, ox, cx, cy, [(dx, dy, r - 2) for dx, dy, r in smoke_thin], PAL["world_deep"])
            draw_cluster(draw, ox, cx, cy, [(dx, dy, r - 5) for dx, dy, r in smoke_thin if r > 11], PAL["world_edge"])

        elif f == 7:
            # Frame 7: Soft dissolving ionized wisps
            smoke_wisps = [
                (-20, -22, 10), (22, -20, 10), (-22, 21, 9), (23, 21, 9),
                (-30, -7, 7), (31, 6, 7), (6, -33, 7), (-5, 32, 7)
            ]
            draw_cluster(draw, ox, cx, cy, smoke_wisps, PAL["ink"])
            draw_cluster(draw, ox, cx, cy, [(dx, dy, r - 2) for dx, dy, r in smoke_wisps if r > 7], PAL["world_deep"])

    return img

def main():
    print("Generating Authentic Volumetric Fire Explosion...")
    fire_img = make_fire_explosion()
    fire_path = f"{REPO_ROOT}/assets/world/fx_explosion_fire.png"
    fire_img.save(fire_path)
    print("Saved:", fire_path, fire_img.size)

    print("Generating Authentic Volatile Plasma Nova...")
    plas_img = make_plasma_explosion()
    plas_path = f"{REPO_ROOT}/assets/world/fx_explosion_plasma.png"
    plas_img.save(plas_path)
    print("Saved:", plas_path, plas_img.size)

if __name__ == "__main__":
    main()
