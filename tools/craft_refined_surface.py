#!/usr/bin/env python3
"""
craft_refined_surface.py
Refines Deck Eruption & Punish Window (boss_amalgam_surface.png):
- Zero prison-bar vertical lines
- Zero artificial stickers/circles on the fin
- Organic water splash arcs and geyser plumes on breach
- Apex roar with outward spray droplets
- Heavy deck impact slam with floor shockwaves and buckled girders
- Authentic slumped, dazed punish window with drool and bright orbiting stun stars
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
move_f2 = move_img.crop((320, 0, 480, 160)) # Apex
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
    "v_mid": (105, 57, 164, 255),      # #6939A4 royal violet midtone
    "v_dark": (77, 63, 99, 255),       # #4D3F63 deep plum shadow
    "v_deep": (30, 14, 43, 255),       # #1E0E2B near-black abyss plum
    "plum": (111, 90, 134, 255),       # #6F5A86 mutant[0] plum
    "bone": (205, 191, 174, 255),      # #CDBFAE mutant[3] bone ivory
    "flesh": (176, 143, 138, 255),     # #B08F8A mutant[4] flesh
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

def build_refined_surface():
    fw, fh = 160, 160
    sheet = Image.new("RGBA", (fw * 4, fh), PAL["trans"])
    base_px = idle_img.load()

    # -------------------------------------------------------------
    # FRAME 0: Explosive Floor Breach (Surging Upward from Hole)
    # -------------------------------------------------------------
    f0 = Image.new("RGBA", (fw, fh), PAL["trans"])
    d0 = ImageDraw.Draw(f0)

    # 1. Emerging body (rising up from hole, offset +18px Y, clip smoothly into the breach)
    for y in range(fh):
        for x in range(fw):
            p = base_px[x, y]
            if p[3] == 0:
                continue
            ny = y + 18
            if ny < 144 and y < 118:
                f0.putpixel((x, ny), p)

    # 2. Ruptured deck hole rim at floor (y: 136..154, x: 26..134)
    # Textured organic breach rim with foaming froth
    d0.ellipse([26, 138, 134, 154], fill=PAL["ink"])
    d0.ellipse([30, 140, 130, 152], fill=PAL["abyss"])
    d0.ellipse([44, 142, 116, 150], fill=PAL["v_deep"])

    # Froth & water splash foam around hole rim
    for fx in range(30, 130, 5):
        d0.point((fx, 140), fill=PAL["water"])
        d0.point((fx + 2, 139), fill=PAL["white"])
        d0.point((fx + 1, 141), fill=PAL["v_bright"])

    # 3. Flying metal floor shards blasting outward
    shards = [
        [(20, 120), (28, 105), (34, 122)],
        [(38, 96), (46, 82), (44, 102)],
        [(116, 84), (126, 70), (122, 94)],
        [(128, 105), (138, 92), (134, 114)]
    ]
    for poly in shards:
        d0.polygon(poly, fill=PAL["plate"])
        d0.polygon([(px + 1, py + 1) for px, py in poly], fill=PAL["sheen"])
        d0.line(poly + [poly[0]], fill=PAL["ink"], width=1)

    # 4. Outward water cavitation spray arcs
    d0.arc([16, 110, 48, 145], 1.2, 3.0, fill=PAL["water"], width=2)
    d0.arc([112, 110, 144, 145], 0.1, 1.9, fill=PAL["water"], width=2)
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
    f2 = Image.new("RGBA", (fw, fh), PAL["trans"])
    d2 = ImageDraw.Draw(f2)
    
    m0_px = move_f0.load()
    # Squash vertically (0.94), stretch horizontally (1.06), anchor at y=150
    for y in range(fh):
        for x in range(fw):
            p = m0_px[x, y]
            if p[3] == 0:
                continue
            ny = int(150 - (150 - y) * 0.94)
            nx = int(80 + (x - 80) * 1.06)
            if 0 <= nx < fw and 0 <= ny < fh:
                f2.putpixel((nx, ny), p)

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
        # Four-pointed diamond star
        d3.polygon([(sx, sy - 5), (sx + 4, sy), (sx, sy + 5), (sx - 4, sy)], fill=PAL["crit"])
        d3.polygon([(sx, sy - 3), (sx + 2, sy), (sx, sy + 3), (sx - 2, sy)], fill=PAL["white"])
        d3.point((sx, sy), fill=PAL["white"])
        # Dizzy trailing orbit dots
        d3.point((sx - 6, sy + 2), fill=PAL["crit"])
        d3.point((sx + 6, sy - 2), fill=PAL["water"])

    sheet.paste(f3, (fw * 3, 0))

    clean_binary(sheet)
    return sheet

if __name__ == "__main__":
    sheet = build_refined_surface()
    out_path = os.path.join(MUTANTS_DIR, "boss_amalgam_surface.png")
    sheet.save(out_path)
    print("Saved refined boss_amalgam_surface.png")
    preview = sheet.resize((sheet.width * 2, sheet.height * 2), Image.NEAREST)
    preview.save(os.path.join(ARTIFACT_DIR, "refined_surface_2x.png"))
    print("Saved refined_surface_2x.png")
