#!/usr/bin/env python3
"""
craft_masterpiece_surface.py
Crafts bespoke, elevated Deck Eruption & Punish Window (boss_amalgam_surface.png):
- Frame 0: Explosive Floor Breach (Cranial crown & chest surging upward through shattered deck,
           flying metal shards, foaming geyser plumes)
- Frame 1: Towering Apex Surge (Max vertical extension, roaring maw, cascading foam sheets, whipping tendrils)
- Frame 2: Heavy Impact Slam (Crushing deck impact, squashed mass, expanding cavitation shockwave rings)
- Frame 3: Elevated Stunned Punish Window (Tentacles wedged in bent steel girders, slumped head, drool,
           exposed glowing dorsal vents, orbiting classic 16-bit stun stars)
"""

import os
import math
from PIL import Image, ImageDraw

REPO_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
MUTANTS_DIR = os.path.join(REPO_ROOT, "assets", "mutants")
ARTIFACT_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/3670f79d-3c89-49fe-829b-5a7c74bcd317"

idle_img = Image.open(os.path.join(MUTANTS_DIR, "boss_amalgam_idle.png")).convert("RGBA")
move_img = Image.open(os.path.join(MUTANTS_DIR, "boss_amalgam_move.png")).convert("RGBA")
burrow_img = Image.open(os.path.join(MUTANTS_DIR, "boss_amalgam_burrow.png")).convert("RGBA")

move_f0 = move_img.crop((0, 0, 160, 160))
move_f2 = move_img.crop((320, 0, 480, 160)) # Apex
move_f4 = move_img.crop((640, 0, 800, 160)) # Low slump

PAL = {
    "ink": (7, 6, 15, 255),            # #07060F near-black comic outline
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

def build_masterpiece_surface():
    fw, fh = 160, 160
    sheet = Image.new("RGBA", (fw * 4, fh), PAL["trans"])
    base_px = idle_img.load()

    # -------------------------------------------------------------
    # FRAME 0: Explosive Floor Breach (Rising violently through deck)
    # -------------------------------------------------------------
    # Creature is bursting upward from below:
    # Top 60% of creature is surging up, emerging out of a deep churning void hole
    f0 = Image.new("RGBA", (fw, fh), PAL["trans"])
    d0 = ImageDraw.Draw(f0)

    # 1. Deck breach hole at floor (y: 132..154, x: 25..135)
    d0.ellipse([26, 134, 134, 154], fill=PAL["ink"])
    d0.ellipse([30, 136, 130, 152], fill=PAL["abyss"])
    d0.ellipse([42, 138, 118, 150], fill=PAL["v_deep"])

    # 2. Emerging body (rising up from hole, clip below y=140 so it emerges cleanly from hole)
    for y in range(fh):
        for x in range(fw):
            p = base_px[x, y]
            if p[3] == 0:
                continue
            # Surging upward: offset +20px down from normal, so upper body is breaching
            ny = y + 20
            # Keep parts above the hole ellipse boundary
            if ny < 140 and y < 115:
                f0.putpixel((x, ny), p)

    # 3. Foaming water crests and splash rim around the breach hole
    for fx in range(32, 128, 6):
        d0.point((fx, 138), fill=PAL["v_bright"])
        d0.point((fx + 1, 137), fill=PAL["water"])
        d0.point((fx + 2, 136), fill=PAL["white"])

    # 4. Flying deck plate debris & severed rebar shards blasting upward
    shards = [
        [(22, 115), (32, 98), (36, 118)],
        [(42, 90), (52, 74), (48, 96)],
        [(112, 78), (124, 64), (118, 88)],
        [(128, 98), (140, 84), (134, 108)]
    ]
    for poly in shards:
        d0.polygon(poly, fill=PAL["plate"])
        d0.polygon([(px + 1, py + 1) for px, py in poly], fill=PAL["sheen"])
        d0.line(poly + [poly[0]], fill=PAL["ink"], width=1)

    # 5. Upward cavitation geysers spraying on flanks
    for gx, gy in [(36, 120), (50, 100), (110, 100), (126, 120)]:
        d0.polygon([(gx - 3, gy + 16), (gx, gy), (gx + 3, gy + 16)], fill=PAL["water"])
        d0.point((gx, gy - 1), fill=PAL["white"])
    sheet.paste(f0, (0, 0))

    # -------------------------------------------------------------
    # FRAME 1: Towering Apex Surge (Max Height Roar & Cascading Water)
    # -------------------------------------------------------------
    # move_f2 is the towering lunge at full height!
    f1 = move_f2.copy()
    d1 = ImageDraw.Draw(f1)

    # Cascading torrents of white cavitation foam pouring off the carapace shoulders
    cascades = [38, 52, 66, 84, 98, 112]
    for cx in cascades:
        d1.line([(cx, 60), (cx, 128)], fill=PAL["water"], width=1)
        d1.point((cx, 129), fill=PAL["white"])
        d1.point((cx + 1, 128), fill=PAL["water"])

    # Whipping tendril tips clearing the water at the crown
    d1.line([(68, 18), (64, 8)], fill=PAL["v_bright"], width=2)
    d1.line([(92, 18), (96, 8)], fill=PAL["v_bright"], width=2)
    d1.point((64, 8), fill=PAL["white"])
    d1.point((96, 8), fill=PAL["white"])
    sheet.paste(f1, (fw, 0))

    # -------------------------------------------------------------
    # FRAME 2: Heavy Impact Slam (Ground Slam & Shockwave)
    # -------------------------------------------------------------
    # move_f0 squashed horizontally for crushing mass!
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

    # Heavy impact floor shockwave rings spreading out across the deck
    d2.ellipse([10, 142, 150, 156], outline=PAL["water"], width=2)
    d2.ellipse([16, 144, 144, 154], outline=PAL["white"], width=1)

    # Bent ruptured deck girders clamping around lower tentacles
    for gx in [26, 46, 114, 134]:
        d2.line([(gx, 140), (gx + 6, 150)], fill=PAL["plate"], width=3)
        d2.line([(gx + 1, 141), (gx + 5, 149)], fill=PAL["sheen"], width=1)
        d2.line([(gx, 140), (gx + 6, 150)], fill=PAL["ink"], width=1)
    sheet.paste(f2, (fw * 2, 0))

    # -------------------------------------------------------------
    # FRAME 3: Elevated Stunned Punish Window (Exhausted, Wedged, Stun Stars)
    # -------------------------------------------------------------
    # move_f4 is low slump pose!
    f3 = move_f4.copy()
    d3 = ImageDraw.Draw(f3)

    # 1. Tentacles firmly wedged in bent steel girders (showing the boss is stuck!)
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

    # 4. Exposed glowing dorsal flesh vents (Weak point tell!)
    d3.ellipse([70, 48, 86, 58], fill=PAL["v_dark"])
    d3.ellipse([73, 50, 83, 56], fill=PAL["flesh"])
    d3.point((78, 53), fill=PAL["white"])

    # 5. CLASSIC 16-BIT RETRO STUN STARS!
    # Orbiting four-pointed yellow and white stars floating above the head
    # Distinct, fun, punchy, unmistakable punish indicator!
    star_positions = [(58, 20), (78, 12), (98, 18), (118, 26)]
    for sx, sy in star_positions:
        # Four-pointed star diamond
        d3.polygon([(sx, sy - 5), (sx + 4, sy), (sx, sy + 5), (sx - 4, sy)], fill=PAL["crit"])
        d3.polygon([(sx, sy - 3), (sx + 2, sy), (sx, sy + 3), (sx - 2, sy)], fill=PAL["white"])
        # Tiny sparkle glint
        d3.point((sx, sy), fill=PAL["white"])
        # Dizzy trailing orbit dots
        d3.point((sx - 6, sy + 2), fill=PAL["crit"])
        d3.point((sx + 6, sy - 2), fill=PAL["water"])

    sheet.paste(f3, (fw * 3, 0))

    clean_binary(sheet)
    return sheet

if __name__ == "__main__":
    sheet = build_masterpiece_surface()
    out_path = os.path.join(MUTANTS_DIR, "boss_amalgam_surface.png")
    sheet.save(out_path)
    print("Saved boss_amalgam_surface.png")
    preview = sheet.resize((sheet.width * 2, sheet.height * 2), Image.NEAREST)
    preview.save(os.path.join(ARTIFACT_DIR, "masterpiece_surface_2x.png"))
    print("Saved masterpiece_surface_2x.png")
