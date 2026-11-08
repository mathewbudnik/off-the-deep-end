#!/usr/bin/env python3
"""
craft_masterpiece_surface_v2.py
Refines Deck Eruption & Punish Window (boss_amalgam_surface.png):
- Fixes rasterization gaps via backward mapping (eliminates vertical line artifacts)
- Frame 0: Explosive upward breach matching the approved burrow style, with flying metal debris & water splash
- Frame 1: Towering apex roar with whipping tendrils and outward spray droplets
- Frame 2: Heavy impact slam with squashed mass, ground shockwaves, and buckled girders (100% gap-free)
- Frame 3: Elevated stunned punish window with wedged tentacles, slumped drooling jaw, and vibrant 16-bit stun stars
"""

import os
import math
from PIL import Image, ImageDraw

REPO_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
MUTANTS_DIR = os.path.join(REPO_ROOT, "assets", "mutants")
ARTIFACT_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/3670f79d-3c89-49fe-829b-5a7c74bcd317"

idle_img = Image.open(os.path.join(MUTANTS_DIR, "boss_amalgam_idle.png")).convert("RGBA")
move_img = Image.open(os.path.join(MUTANTS_DIR, "boss_amalgam_move.png")).convert("RGBA")

move_f0 = move_img.crop((0, 0, 160, 160))
move_f2 = move_img.crop((320, 0, 480, 160)) # Apex roar
move_f4 = move_img.crop((640, 0, 800, 160)) # Low slump

PAL = {
    "ink": (7, 6, 15, 255),            # #07060F comic outline
    "white": (255, 255, 255, 255),      # #FFFFFF pure white glint/spark
    "abyss": (11, 10, 31, 255),        # #0B0A1F oral abyss
    "deep": (21, 19, 58, 255),         # #15133A
    "plate": (35, 32, 85, 255),        # #232055 dark armor plate
    "edge": (47, 43, 107, 255),        # #2F2B6B armor midtone
    "sheen": (58, 76, 143, 255),       # #3A4C8F armor highlight
    "crit": (255, 224, 58, 255),       # #FFE03A kinetic spark yellow
    "water": (159, 232, 255, 255),     # #9FE8FF cavitation water
    "v_bright": (133, 38, 254, 255),   # #8526FE crown bright royal violet
    "v_dark": (77, 63, 99, 255),       # #4D3F63 deep plum shadow
    "v_deep": (30, 14, 43, 255),       # #1E0E2B near-black abyss plum
    "plum": (111, 90, 134, 255),       # #6F5A86 mutant[0] plum
    "trans": (0, 0, 0, 0)
}

def clean_binary(img):
    pix = img.load()
    w, h = img.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = pix[x, y]
            if a < 128:
                pix[x, y] = (0, 0, 0, 0)
            else:
                pix[x, y] = (r, g, b, 255)
    return img

def build_masterpiece_surface():
    fw, fh = 160, 160
    sheet = Image.new("RGBA", (fw * 4, fh), PAL["trans"])
    base_px = idle_img.load()

    # -------------------------------------------------------------
    # FRAME 0: Explosive Floor Breach (Bursting Upward from Deck)
    # -------------------------------------------------------------
    f0 = Image.new("RGBA", (fw, fh), PAL["trans"])
    d0 = ImageDraw.Draw(f0)

    # 1. Emerging body (rising 15px higher than burrow_f1: offset +12px Y)
    # Clip along the curve of the floor hole ellipse at y: 140..152
    for y in range(fh):
        for x in range(fw):
            p = base_px[x, y]
            if p[3] == 0:
                continue
            ny = y + 12
            # Hole ellipse equation: center at (80, 144), rx=52, ry=10
            # If (x-80)^2 / 52^2 + (ny-144)^2 / 10^2 < 1.0, it's inside/below the hole
            dx_rel = (x - 80.0) / 52.0
            dy_rel = (ny - 144.0) / 10.0
            in_hole = (dx_rel * dx_rel + dy_rel * dy_rel) < 1.0
            if ny < 144 and not in_hole and y < 125:
                f0.putpixel((x, ny), p)

    # 2. Ruptured deck hole at floor (y: 136..154, x: 28..132)
    d0.ellipse([28, 136, 132, 154], fill=PAL["ink"])
    d0.ellipse([32, 138, 128, 152], fill=PAL["abyss"])
    d0.ellipse([44, 140, 116, 150], fill=PAL["v_deep"])

    # Froth & water splash foam along the rim
    for fx in range(32, 128, 6):
        d0.point((fx, 138), fill=PAL["v_bright"])
        d0.point((fx + 1, 137), fill=PAL["water"])
        d0.point((fx + 2, 136), fill=PAL["white"])

    # 3. Flying metal floor shards blasting outward
    shards = [
        [(22, 118), (30, 102), (36, 120)],
        [(40, 94), (48, 80), (46, 100)],
        [(114, 82), (124, 68), (120, 92)],
        [(126, 102), (136, 88), (132, 112)]
    ]
    for poly in shards:
        d0.polygon(poly, fill=PAL["plate"])
        d0.polygon([(px + 1, py + 1) for px, py in poly], fill=PAL["sheen"])
        d0.line(poly + [poly[0]], fill=PAL["ink"], width=1)

    # 4. Outward water cavitation spray arcs
    d0.arc([16, 108, 48, 142], 1.2, 3.0, fill=PAL["water"], width=2)
    d0.arc([112, 108, 144, 142], 0.1, 1.9, fill=PAL["water"], width=2)
    sheet.paste(f0, (0, 0))

    # -------------------------------------------------------------
    # FRAME 1: Towering Apex Surge (Max Height Roar & Outward Splash)
    # -------------------------------------------------------------
    f1 = move_f2.copy()
    d1 = ImageDraw.Draw(f1)

    # Whipping tendril tips clearing water at crown
    d1.line([(68, 18), (64, 8)], fill=PAL["v_bright"], width=2)
    d1.line([(92, 18), (96, 8)], fill=PAL["v_bright"], width=2)
    d1.point((64, 8), fill=PAL["white"])
    d1.point((96, 8), fill=PAL["white"])

    # Outward cavitation spray droplets flaring off flanks into air
    spray_drops = [
        (24, 75), (28, 68), (32, 85),
        (134, 65), (140, 72), (144, 82), (148, 76)
    ]
    for sx, sy in spray_drops:
        d1.point((sx, sy), fill=PAL["white"])
        d1.point((sx, sy + 1), fill=PAL["water"])
        d1.point((sx - 1, sy), fill=PAL["water"])
    sheet.paste(f1, (fw, 0))

    # -------------------------------------------------------------
    # FRAME 2: Heavy Impact Slam (Crushing Ground Impact & Shockwaves)
    # -------------------------------------------------------------
    # Backward mapping avoids any pixel skipping or vertical line gaps!
    f2 = Image.new("RGBA", (fw, fh), PAL["trans"])
    d2 = ImageDraw.Draw(f2)
    
    m0_px = move_f0.load()
    scale_x = 1.06
    scale_y = 0.94
    for y in range(fh):
        for x in range(fw):
            # Backward map: find corresponding src_x, src_y in move_f0
            src_x = int(round(80 + (x - 80) / scale_x))
            src_y = int(round(150 - (150 - y) / scale_y))
            if 0 <= src_x < fw and 0 <= src_y < fh:
                p = m0_px[src_x, src_y]
                if p[3] > 0:
                    f2.putpixel((x, y), p)

    # Massive ground impact shockwave rings expanding horizontally
    d2.ellipse([10, 142, 150, 156], outline=PAL["water"], width=2)
    d2.ellipse([18, 144, 142, 154], outline=PAL["white"], width=1)

    # Buckled deck girders clamping around lower tentacles
    for gx in [26, 46, 114, 134]:
        d2.line([(gx, 140), (gx + 6, 150)], fill=PAL["plate"], width=3)
        d2.line([(gx + 1, 141), (gx + 5, 149)], fill=PAL["sheen"], width=1)
        d2.line([(gx, 140), (gx + 6, 150)], fill=PAL["ink"], width=1)
    sheet.paste(f2, (fw * 2, 0))

    # -------------------------------------------------------------
    # FRAME 3: Elevated Stunned Punish Window (Slumped Head, Drool, Stun Stars)
    # -------------------------------------------------------------
    f3 = move_f4.copy()
    d3 = ImageDraw.Draw(f3)

    # 1. Tentacles firmly wedged in bent steel girders
    for gx in [28, 50, 110, 130]:
        d3.line([(gx - 2, 142), (gx + 8, 148)], fill=PAL["plate"], width=3)
        d3.line([(gx - 1, 143), (gx + 7, 147)], fill=PAL["sheen"], width=1)
        d3.point((gx + 3, 145), fill=PAL["crit"])

    # 2. Slumped drooling jaw with slime dripping to deck
    for dx in [118, 126, 132]:
        d3.line([(dx, 94), (dx, 110)], fill=PAL["plum"], width=1)
        d3.point((dx, 111), fill=PAL["water"])
        d3.point((dx, 112), fill=PAL["white"])

    # 3. Dazed eyelids over cyan eyes
    d3.line([(108, 60), (122, 60)], fill=PAL["ink"], width=1)
    d3.line([(112, 64), (119, 64)], fill=PAL["ink"], width=1)

    # 4. Orbiting retro 16-bit stun stars!
    star_positions = [(58, 20), (78, 12), (98, 18), (118, 26)]
    for sx, sy in star_positions:
        d3.polygon([(sx, sy - 5), (sx + 4, sy), (sx, sy + 5), (sx - 4, sy)], fill=PAL["crit"])
        d3.polygon([(sx, sy - 3), (sx + 2, sy), (sx, sy + 3), (sx - 2, sy)], fill=PAL["white"])
        d3.point((sx, sy), fill=PAL["white"])
        d3.point((sx - 6, sy + 2), fill=PAL["crit"])
        d3.point((sx + 6, sy - 2), fill=PAL["water"])

    sheet.paste(f3, (fw * 3, 0))

    clean_binary(sheet)
    return sheet

if __name__ == "__main__":
    sheet = build_masterpiece_surface()
    out_path = os.path.join(MUTANTS_DIR, "boss_amalgam_surface.png")
    sheet.save(out_path)
    print("Saved masterpiece boss_amalgam_surface.png")
    preview = sheet.resize((sheet.width * 2, sheet.height * 2), Image.NEAREST)
    preview.save(os.path.join(ARTIFACT_DIR, "masterpiece_surface_v2_2x.png"))
    print("Saved masterpiece_surface_v2_2x.png")
