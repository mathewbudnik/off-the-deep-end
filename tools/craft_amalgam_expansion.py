#!/usr/bin/env python3
"""
craft_amalgam_expansion.py
Crafts bespoke, production-grade 16-bit retro pixel art sprite sheets for
The Amalgam (Tuesday, Hive Mother - Milestone M4) boss moveset expansion:

1. mutants/boss_amalgam_gulp.png    (160x160, 4f @ 8 fps, anchor [80, 150]) - Maw Gulp bite
2. mutants/boss_amalgam_burrow.png  (160x160, 4f @ 8 fps, anchor [80, 150]) - Sinking into floor plates
3. mutants/boss_amalgam_surface.png (160x160, 4f @ 8 fps, anchor [80, 150]) - Surface stun punish window
4. boss/amalgam_sweep_arm.png       (32x256, 4f @ 10 fps, anchor [16, 248]) - Giant sweep tentacle
5. boss/amalgam_sac.png             (24x24, 4f @ 6 fps, anchor [12, 22])   - Pulsing egg sac prop
6. boss/amalgam_sac_burst.png       (24x24, 6f @ 12 fps, anchor [12, 22])  - Egg sac hatch/break burst
7. boss/amalgam_bloom_wall.png      (48x48 tile, 4f @ 6 fps, anchor [24, 44]) - Perimeter tentacle bloom wall
"""

import os
import math
import json
from PIL import Image, ImageDraw

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS_DIR = os.path.join(REPO_ROOT, "assets")
MUTANTS_DIR = os.path.join(ASSETS_DIR, "mutants")
BOSS_DIR = os.path.join(ASSETS_DIR, "boss")
MANIFEST_PATH = os.path.join(ASSETS_DIR, "manifest.json")

os.makedirs(MUTANTS_DIR, exist_ok=True)
os.makedirs(BOSS_DIR, exist_ok=True)

# Exact Palette Tokens
PAL = {
    "ink": (7, 6, 15, 255),            # #07060F near-black comic outline
    "white": (255, 255, 255, 255),      # #FFFFFF pure white glint/spark
    "abyss": (11, 10, 31, 255),        # #0B0A1F
    "deep": (21, 19, 58, 255),         # #15133A
    "plate": (35, 32, 85, 255),        # #232055 dark armor plate
    "edge": (47, 43, 107, 255),        # #2F2B6B armor midtone
    "sheen": (58, 76, 143, 255),       # #3A4C8F armor highlight
    "danger": (244, 224, 77, 255),     # #F4E04D danger yellow
    "crit": (255, 224, 58, 255),       # #FFE03A kinetic spark yellow
    "siren": (255, 64, 88, 255),       # #FF4058 siren red
    "water": (159, 232, 255, 255),     # #9FE8FF cavitation water
    
    # Amalgam Royal Violet & Plum Tones
    "v_bright": (133, 38, 254, 255),   # #8526FE crown bright royal violet
    "v_mid": (105, 57, 164, 255),      # #6939A4 royal violet midtone
    "v_dark": (77, 63, 99, 255),       # #4D3F63 deep plum shadow
    "v_deep": (30, 14, 43, 255),       # #1E0E2B near-black abyss plum
    "v_glow": (192, 107, 255, 255),    # #C06BFF nanite/glow violet
    "v_light": (185, 164, 255, 255),   # #B9A4FF lilac highlight
    "plum": (111, 90, 134, 255),       # #6F5A86 mutant[0] plum
    "bone": (205, 191, 174, 255),      # #CDBFAE mutant[3] bone ivory
    "bone_hi": (244, 241, 232, 255),   # #F4F1E8 bone highlight
    "flesh": (176, 143, 138, 255),     # #B08F8A mutant[4] flesh
    "slate": (94, 107, 138, 255),      # #5E6B8A mutant[2] slate
    "steel": (156, 147, 181, 255),     # #9C93B5 mutant[5] steel lilac
    "sac_purple": (156, 111, 176, 255),# #9C6FB0 sac prop base
    "slime": (168, 255, 62, 255),      # #A8FF3E acid / bile green hint
    "trans": (0, 0, 0, 0)
}

def clean_binary_alpha(img):
    """Ensure strict binary alpha (0 or 255) across every pixel."""
    pixels = img.load()
    w, h = img.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = pixels[x, y]
            if a < 128:
                pixels[x, y] = (0, 0, 0, 0)
            else:
                pixels[x, y] = (r, g, b, 255)
    return img

def load_base_amalgam():
    idle_path = os.path.join(MUTANTS_DIR, "boss_amalgam_idle.png")
    if not os.path.exists(idle_path):
        raise FileNotFoundError(f"Missing base {idle_path}")
    return Image.open(idle_path).convert("RGBA")

# -------------------------------------------------------------------------
# 1. MUTANTS: boss_amalgam_gulp.png (160x160, 4f @ 8 fps, anchor [80, 150])
# -------------------------------------------------------------------------
def craft_amalgam_gulp(base_img):
    fw, fh, n = 160, 160, 4
    sheet = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    bw, bh = base_img.size
    base_pixels = base_img.load()

    # Frame 0: Inhale Start (Tension, slight recoil, mouth begins parting)
    f0 = Image.new("RGBA", (fw, fh), PAL["trans"])
    d0 = ImageDraw.Draw(f0)
    for y in range(bh):
        for x in range(bw):
            p = base_pixels[x, y]
            if p[3] == 0:
                continue
            # crown shifts up 2px
            dy = -2 if y < 75 else 0
            # mouth crease opens slightly
            if 75 <= y <= 100 and 55 <= x <= 105:
                if (x + y) % 3 == 0:
                    f0.putpixel((x, y + dy), PAL["ink"])
                    continue
            f0.putpixel((x, y + dy), p)
    # add intake streaks
    for ang, dist in [(0.2, 55), (0.7, 60), (1.4, 50), (2.0, 58), (2.6, 52), (3.1, 56)]:
        ix = int(80 + math.cos(ang) * dist)
        iy = int(88 + math.sin(ang) * dist)
        tx = int(80 + math.cos(ang) * (dist - 12))
        ty = int(88 + math.sin(ang) * (dist - 12))
        d0.line([(ix, iy), (tx, ty)], fill=PAL["water"], width=1)
    sheet.paste(f0, (0, 0))

    # Frame 1: Max Inhale (Gaping Maw Chasm: crown lifted high, jaws gaping wide, serrated fangs)
    f1 = Image.new("RGBA", (fw, fh), PAL["trans"])
    d1 = ImageDraw.Draw(f1)
    for y in range(bh):
        for x in range(bw):
            p = base_pixels[x, y]
            if p[3] == 0:
                continue
            if y < 75:
                # Crown lifted up by 7px and flared back
                f1.putpixel((x, y - 7), p)
            elif y > 105:
                # Lower jaw and ground tentacles depressed 4px
                f1.putpixel((x, min(fh - 1, y + 4)), p)
            else:
                # Flanks remain
                if x < 48 or x > 112:
                    f1.putpixel((x, y), p)

    # Draw the massive oral cavern in center (x: 48..112, y: 68..112)
    # 1. Dark abyssal throat void
    d1.ellipse([50, 70, 110, 110], fill=PAL["ink"])
    d1.ellipse([54, 74, 106, 106], fill=PAL["abyss"])
    # 2. Concentric pulsing violet esophagus rings
    d1.ellipse([62, 80, 98, 100], fill=PAL["v_dark"])
    d1.ellipse([68, 84, 92, 96], fill=PAL["v_bright"])
    d1.ellipse([74, 87, 86, 93], fill=PAL["v_glow"])
    # 3. Upper jaw razor bone teeth
    for tx in range(54, 106, 6):
        d1.polygon([(tx, 69), (tx + 3, 79), (tx + 6, 69)], fill=PAL["bone"])
        d1.line([(tx + 1, 70), (tx + 3, 78)], fill=PAL["bone_hi"])
        d1.point((tx + 3, 79), fill=PAL["white"])
    # 4. Lower jaw razor bone teeth
    for tx in range(56, 104, 6):
        d1.polygon([(tx, 111), (tx + 3, 101), (tx + 6, 111)], fill=PAL["bone"])
        d1.line([(tx + 1, 110), (tx + 3, 102)], fill=PAL["bone_hi"])
        d1.point((tx + 3, 101), fill=PAL["white"])
    # 5. Fibrous tendon cords bridging jaw corners
    for side in [49, 111]:
        d1.line([(side, 72), (side, 108)], fill=PAL["flesh"], width=2)
        d1.line([(side - 1, 74), (side - 1, 106)], fill=PAL["ink"], width=1)
    # 6. Siphon intake streaks converging into throat
    for ang, r0 in [(0.4, 75), (1.1, 70), (1.9, 72), (2.5, 78), (3.6, 68), (4.3, 72), (5.2, 76), (5.9, 70)]:
        x0 = int(80 + math.cos(ang) * r0)
        y0 = int(90 + math.sin(ang) * r0)
        x1 = int(80 + math.cos(ang) * (r0 - 20))
        y1 = int(90 + math.sin(ang) * (r0 - 20))
        d1.line([(x0, y0), (x1, y1)], fill=PAL["water"], width=1)
        d1.point((x1, y1), fill=PAL["white"])
    sheet.paste(f1, (fw, 0))

    # Frame 2: The Violent Crunch Bite (Snap clamp, jaws crushed shut, white impact sparks)
    f2 = Image.new("RGBA", (fw, fh), PAL["trans"])
    d2 = ImageDraw.Draw(f2)
    for y in range(bh):
        for x in range(bw):
            p = base_pixels[x, y]
            if p[3] == 0:
                continue
            # Crown slams down 4px, spreads 3px horizontally
            if y < 85:
                nx = int(80 + (x - 80) * 1.05)
                ny = y + 4
                if 0 <= nx < fw and 0 <= ny < fh:
                    f2.putpixel((nx, ny), p)
            else:
                # Lower body bulges laterally
                nx = int(80 + (x - 80) * 1.04)
                if 0 <= nx < fw:
                    f2.putpixel((nx, y), p)

    # Teeth grinding impact seam with interlocking bone teeth
    for tx in range(50, 110, 5):
        tooth_top = 88 if (tx // 5) % 2 == 0 else 92
        d2.polygon([(tx, 84), (tx + 2, tooth_top), (tx + 4, 84)], fill=PAL["bone"])
        d2.polygon([(tx, 96), (tx + 2, tooth_top), (tx + 4, 96)], fill=PAL["bone_hi"])
    # Kinetic impact flash sparks along bite line
    for sx in [52, 63, 74, 85, 96, 107]:
        d2.point((sx, 90), fill=PAL["white"])
        d2.point((sx + 1, 90), fill=PAL["white"])
        d2.point((sx, 89), fill=PAL["crit"])
        d2.point((sx, 91), fill=PAL["crit"])
    # Shockwave wake ripples radiating horizontally
    d2.line([(32, 90), (48, 90)], fill=PAL["water"], width=2)
    d2.line([(112, 90), (128, 90)], fill=PAL["water"], width=2)
    sheet.paste(f2, (fw * 2, 0))

    # Frame 3: Harmless Recovery / Punish Window (Slack jaw, dripping slime, exhausted slump)
    f3 = Image.new("RGBA", (fw, fh), PAL["trans"])
    d3 = ImageDraw.Draw(f3)
    for y in range(bh):
        for x in range(bw):
            p = base_pixels[x, y]
            if p[3] == 0:
                continue
            # Head slumps down 3px
            dy = 3 if y < 90 else 0
            f3.putpixel((x, y + dy), p)

    # Loose slack jaw opening (y: 88..98, x: 60..100)
    d3.ellipse([62, 88, 98, 98], fill=PAL["ink"])
    d3.ellipse([64, 90, 96, 96], fill=PAL["v_dark"])
    # Drooping slime saliva threads dripping from teeth down toward feet
    for dx in [68, 76, 84, 92]:
        d3.line([(dx, 94), (dx, 108)], fill=PAL["plum"], width=1)
        d3.point((dx, 109), fill=PAL["steel"])
        d3.point((dx, 110), fill=PAL["water"])
    # Exhausted steam/bubble puffs from dorsal vents
    for bx, by in [(55, 45), (105, 45), (80, 32)]:
        d3.rectangle([bx - 1, by - 1, bx + 1, by + 1], fill=PAL["water"])
        d3.point((bx, by), fill=PAL["white"])
    sheet.paste(f3, (fw * 3, 0))

    clean_binary_alpha(sheet)
    out_path = os.path.join(MUTANTS_DIR, "boss_amalgam_gulp.png")
    sheet.save(out_path)
    print(f"Crafted {out_path} ({sheet.size[0]}x{sheet.size[1]})")

# -------------------------------------------------------------------------
# 2. MUTANTS: boss_amalgam_burrow.png (160x160, 4f @ 8 fps, anchor [80, 150])
# -------------------------------------------------------------------------
def craft_amalgam_burrow(base_img):
    fw, fh, n = 160, 160, 4
    sheet = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    bw, bh = base_img.size
    base_pixels = base_img.load()

    # Frame 0: Pre-dive Compression (Wide squat, deck seams buckling)
    f0 = Image.new("RGBA", (fw, fh), PAL["trans"])
    d0 = ImageDraw.Draw(f0)
    for y in range(bh):
        for x in range(bw):
            p = base_pixels[x, y]
            if p[3] == 0:
                continue
            # Squash vertically (0.9), stretch horizontally (1.08), anchored at y=150
            ny = int(150 - (150 - y) * 0.90)
            nx = int(80 + (x - 80) * 1.08)
            if 0 <= nx < fw and 0 <= ny < fh:
                f0.putpixel((nx, ny), p)
    # Buckling deck seam lines at feet (y: 145..154)
    d0.line([(25, 148), (135, 148)], fill=PAL["ink"], width=2)
    d0.line([(35, 149), (125, 149)], fill=PAL["edge"], width=1)
    for cx in [40, 65, 80, 95, 120]:
        d0.line([(cx, 146), (cx + 3, 154)], fill=PAL["sheen"], width=1)
    sheet.paste(f0, (0, 0))

    # Frame 1: Sinking 40% (Lower third submerged in ruptured breach hole)
    f1 = Image.new("RGBA", (fw, fh), PAL["trans"])
    d1 = ImageDraw.Draw(f1)
    cut_y = 120
    for y in range(bh):
        for x in range(bw):
            p = base_pixels[x, y]
            if p[3] == 0:
                continue
            # Torso plunges down 20px, clip if y > 120
            ny = y + 20
            if ny < 145 and y < 118:
                f1.putpixel((x, ny), p)
    # Ruptured deck hole (y: 130..152, x: 30..130)
    d1.ellipse([32, 134, 128, 152], fill=PAL["ink"])
    d1.ellipse([36, 136, 124, 150], fill=PAL["abyss"])
    # Torn floor plate shards flaring upward
    for px, py in [(35, 133), (48, 131), (112, 131), (125, 133)]:
        d1.polygon([(px, py + 4), (px + 4, py), (px + 8, py + 4)], fill=PAL["plate"])
        d1.line([(px, py + 4), (px + 4, py), (px + 8, py + 4)], fill=PAL["sheen"])
    # Froth & bubbles
    for fx in range(42, 118, 8):
        d1.point((fx, 136), fill=PAL["v_bright"])
        d1.point((fx + 2, 137), fill=PAL["water"])
    sheet.paste(f1, (fw, 0))

    # Frame 2: Sinking 80% (Only cranial crown & eye ridges above hole)
    f2 = Image.new("RGBA", (fw, fh), PAL["trans"])
    d2 = ImageDraw.Draw(f2)
    for y in range(bh):
        for x in range(bw):
            p = base_pixels[x, y]
            if p[3] == 0:
                continue
            # Plunge down 65px, only keep top crown (y < 65)
            ny = y + 65
            if ny < 144 and y < 65:
                f2.putpixel((x, ny), p)
    # Violent swirling hole
    d2.ellipse([40, 135, 120, 153], fill=PAL["ink"])
    d2.ellipse([44, 137, 116, 151], fill=PAL["v_dark"])
    d2.ellipse([50, 139, 110, 149], fill=PAL["v_bright"])
    # Expanding wake ripples
    d2.ellipse([26, 132, 134, 156], outline=PAL["sheen"], width=1)
    d2.ellipse([16, 128, 144, 158], outline=PAL["water"], width=1)
    sheet.paste(f2, (fw * 2, 0))

    # Frame 3: Subterranean Hole Vortex (Entire body subterranean, churning void on deck)
    f3 = Image.new("RGBA", (fw, fh), PAL["trans"])
    d3 = ImageDraw.Draw(f3)
    # Churning concentric vortex hole
    d3.ellipse([36, 134, 124, 154], fill=PAL["ink"])
    d3.ellipse([40, 136, 120, 152], fill=PAL["abyss"])
    d3.ellipse([52, 139, 108, 149], fill=PAL["v_deep"])
    d3.ellipse([64, 141, 96, 147], fill=PAL["v_mid"])
    # Spiral vortex filaments
    for rot in [0, 1.2, 2.4, 3.6, 4.8]:
        rx0 = int(80 + math.cos(rot) * 28)
        ry0 = int(144 + math.sin(rot) * 6)
        rx1 = int(80 + math.cos(rot + 0.8) * 12)
        ry1 = int(144 + math.sin(rot + 0.8) * 3)
        d3.line([(rx0, ry0), (rx1, ry1)], fill=PAL["v_bright"], width=1)
        d3.point((rx0, ry0), fill=PAL["water"])
    # Concentric deck ripples
    d3.ellipse([22, 130, 138, 158], outline=PAL["edge"], width=1)
    d3.ellipse([10, 126, 150, 160], outline=PAL["sheen"], width=1)
    sheet.paste(f3, (fw * 3, 0))

    clean_binary_alpha(sheet)
    out_path = os.path.join(MUTANTS_DIR, "boss_amalgam_burrow.png")
    sheet.save(out_path)
    print(f"Crafted {out_path} ({sheet.size[0]}x{sheet.size[1]})")

# -------------------------------------------------------------------------
# 3. MUTANTS: boss_amalgam_surface.png (160x160, 4f @ 8 fps, anchor [80, 150])
# -------------------------------------------------------------------------
def craft_amalgam_surface(base_img):
    fw, fh, n = 160, 160, 4
    sheet = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    bw, bh = base_img.size
    base_pixels = base_img.load()

    # Frame 0: Explosive Floor Breach (Cranial crown smashing through deck, debris flying)
    f0 = Image.new("RGBA", (fw, fh), PAL["trans"])
    d0 = ImageDraw.Draw(f0)
    for y in range(bh):
        for x in range(bw):
            p = base_pixels[x, y]
            if p[3] == 0:
                continue
            # Surging upward: lower parts still below deck (y < 90 rendered)
            ny = y + 25
            if ny < 145 and y < 85:
                f0.putpixel((x, ny), p)
    # Upward eruption geyser and flying floor shards
    for px, py in [(45, 95), (60, 80), (75, 70), (85, 70), (100, 80), (115, 95)]:
        d0.polygon([(px - 4, py + 8), (px, py), (px + 4, py + 8)], fill=PAL["water"])
        d0.point((px, py - 1), fill=PAL["white"])
    # Flying metal debris plates
    for dx, dy in [(30, 75), (42, 60), (118, 60), (130, 75)]:
        d0.polygon([(dx, dy), (dx + 6, dy - 3), (dx + 8, dy + 4), (dx + 2, dy + 7)], fill=PAL["sheen"])
        d0.polygon([(dx + 1, dy + 1), (dx + 5, dy - 2), (dx + 7, dy + 3), (dx + 3, dy + 5)], fill=PAL["plate"])
    d0.ellipse([30, 136, 130, 154], fill=PAL["ink"])
    sheet.paste(f0, (0, 0))

    # Frame 1: Apex Vertical Towering Surge (Full height stretch, cascading water sheets)
    f1 = Image.new("RGBA", (fw, fh), PAL["trans"])
    d1 = ImageDraw.Draw(f1)
    for y in range(bh):
        for x in range(bw):
            p = base_pixels[x, y]
            if p[3] == 0:
                continue
            # Stretch vertically (1.10), anchor at y=150
            ny = int(150 - (150 - y) * 1.10)
            if 0 <= ny < fh:
                f1.putpixel((x, ny), p)
    # Cascading water / slime sheets pouring off shoulders
    for wx in [46, 58, 70, 90, 102, 114]:
        d1.line([(wx, 60), (wx, 120)], fill=PAL["water"], width=1)
        d1.point((wx, 121), fill=PAL["white"])
    # Upward whipping tendrils at top
    d1.line([(70, 24), (66, 14)], fill=PAL["v_bright"], width=2)
    d1.line([(90, 24), (94, 14)], fill=PAL["v_bright"], width=2)
    sheet.paste(f1, (fw, 0))

    # Frame 2: Ground Slam & Impact Lodge (Slam onto deck, tentacles wedged in girders)
    f2 = Image.new("RGBA", (fw, fh), PAL["trans"])
    d2 = ImageDraw.Draw(f2)
    for y in range(bh):
        for x in range(bw):
            p = base_pixels[x, y]
            if p[3] == 0:
                continue
            # Impact compression: squash 0.92, widen 1.06
            ny = int(150 - (150 - y) * 0.92)
            nx = int(80 + (x - 80) * 1.06)
            if 0 <= nx < fw and 0 <= ny < fh:
                f2.putpixel((nx, ny), p)
    # Ruptured girders and twisted plates gripping the base
    for gx in [30, 50, 110, 130]:
        d2.line([(gx, 142), (gx + 5, 150)], fill=PAL["edge"], width=2)
        d2.point((gx + 2, 146), fill=PAL["sheen"])
    # Kinetic dust/froth shockwave expanding horizontally
    d2.ellipse([14, 142, 146, 156], outline=PAL["water"], width=2)
    sheet.paste(f2, (fw * 2, 0))

    # Frame 3: Stuck & Stunned Punish Opening (Head slumped, daze bubbles, limp posture)
    f3 = Image.new("RGBA", (fw, fh), PAL["trans"])
    d3 = ImageDraw.Draw(f3)
    for y in range(bh):
        for x in range(bw):
            p = base_pixels[x, y]
            if p[3] == 0:
                continue
            # Head slumps down 5px, lower body wedged at floor
            dy = 5 if y < 90 else 0
            f3.putpixel((x, y + dy), p)

    # Wedged floor plates pinning the lower tentacles
    d3.line([(28, 146), (132, 146)], fill=PAL["ink"], width=2)
    d3.line([(32, 147), (128, 147)], fill=PAL["plate"], width=1)
    # Stun daze stars / bubbles circling overhead
    for sx, sy in [(65, 26), (80, 20), (95, 26)]:
        d3.polygon([(sx, sy - 3), (sx + 3, sy), (sx, sy + 3), (sx - 3, sy)], fill=PAL["crit"])
        d3.point((sx, sy), fill=PAL["white"])
    # Exposed vulnerable dorsal flesh vents glowing soft plum/lilac
    d3.ellipse([70, 48, 90, 58], fill=PAL["v_dark"])
    d3.ellipse([74, 51, 86, 55], fill=PAL["flesh"])
    sheet.paste(f3, (fw * 3, 0))

    clean_binary_alpha(sheet)
    out_path = os.path.join(MUTANTS_DIR, "boss_amalgam_surface.png")
    sheet.save(out_path)
    print(f"Crafted {out_path} ({sheet.size[0]}x{sheet.size[1]})")

# -------------------------------------------------------------------------
# 4. BOSS: amalgam_sweep_arm.png (32x256, 4f @ 10 fps, anchor [16, 248])
# -------------------------------------------------------------------------
def craft_amalgam_sweep_arm():
    fw, fh, n = 32, 256, 4
    sheet = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    
    # Tentacle root at y=248, extends up to y=8 (240px long, matches sweepLen=240)
    for f in range(n):
        ox = f * fw
        img = Image.new("RGBA", (fw, fh), PAL["trans"])
        d = ImageDraw.Draw(img)
        phase = (f / n) * math.pi * 2
        
        # Build tentacle spine centerline from y=248 up to y=8
        pts = []
        for y in range(8, 250):
            # lateral wave undulation
            dist_from_base = 248 - y
            k = dist_from_base / 240.0
            # S-curve whip wave
            wave = math.sin(dist_from_base * 0.030 + phase) * (k * 7.5)
            # slight forward sickle curve towards the strike edge (+X)
            curve = math.sin(k * math.pi) * 3.5
            cx = 16.0 + wave + curve
            # width tapers: 26px at base (y=248) -> 6px at tip (y=8)
            hw = 13.0 - (10.0 * k)
            pts.append((y, cx, hw))
            
        # Draw tentacle flesh & core
        for y, cx, hw in pts:
            # ink outline bounds
            x0 = int(cx - hw)
            x1 = int(cx + hw)
            d.line([(x0, y), (x1, y)], fill=PAL["v_dark"])
            # inner core flesh
            d.line([(x0 + 1, y), (x1 - 1, y)], fill=PAL["v_mid"])
            # highlight stripe along central vein
            d.line([(int(cx - 1), y), (int(cx + 1), y)], fill=PAL["v_bright"])
            if (y + f * 2) % 12 < 4:
                d.point((int(cx), y), fill=PAL["v_glow"])
            # outer 1px ink outline
            d.point((x0 - 1, y), fill=PAL["ink"])
            d.point((x1 + 1, y), fill=PAL["ink"])

        # Leading strike edge bone spurs / scythe thorns along +X edge
        for y, cx, hw in pts:
            if y % 16 == (f * 4) % 16 and y > 20 and y < 235:
                sx = int(cx + hw)
                # Ivory bone thorn pointing forward/upward
                d.polygon([(sx, y), (sx + 5, y - 4), (sx, y - 2)], fill=PAL["bone"])
                d.line([(sx, y), (sx + 5, y - 4)], fill=PAL["bone_hi"])
                d.point((sx + 5, y - 4), fill=PAL["white"])
                d.point((sx + 5, y - 3), fill=PAL["ink"])

        # Trailing suction cups along -X underside
        for y, cx, hw in pts:
            if y % 14 == ((f * 3) + 7) % 14 and y > 25 and y < 240:
                sx = int(cx - hw)
                d.rectangle([sx - 3, y - 2, sx, y + 2], fill=PAL["v_deep"])
                d.rectangle([sx - 2, y - 1, sx - 1, y + 1], fill=PAL["flesh"])
                d.point((sx - 3, y - 2), fill=PAL["ink"])
                d.point((sx - 3, y + 2), fill=PAL["ink"])

        # Root collar at y=244..252 (anchoring into the boss body)
        d.rectangle([3, 244, 29, 252], fill=PAL["ink"])
        d.rectangle([4, 245, 28, 251], fill=PAL["v_dark"])
        d.rectangle([6, 247, 26, 250], fill=PAL["plate"])

        # Tip whip barb at y=8
        tip_x = int(pts[0][1])
        d.polygon([(tip_x - 2, 10), (tip_x, 6), (tip_x + 2, 10)], fill=PAL["bone"])
        d.point((tip_x, 6), fill=PAL["white"])
        d.point((tip_x, 5), fill=PAL["ink"])

        sheet.paste(img, (ox, 0))

    clean_binary_alpha(sheet)
    out_path = os.path.join(BOSS_DIR, "amalgam_sweep_arm.png")
    sheet.save(out_path)
    print(f"Crafted {out_path} ({sheet.size[0]}x{sheet.size[1]})")

# -------------------------------------------------------------------------
# 5. BOSS: amalgam_sac.png (24x24, 4f @ 6 fps, anchor [12, 22])
# -------------------------------------------------------------------------
def craft_amalgam_sac():
    fw, fh, n = 24, 24, 4
    sheet = Image.new("RGBA", (fw * n, fh), PAL["trans"])

    for f in range(n):
        ox = f * fw
        img = Image.new("RGBA", (fw, fh), PAL["trans"])
        d = ImageDraw.Draw(img)

        # Subtle biological breathing/pulsing squash & stretch
        # Frame 0: rest (14w x 16h)
        # Frame 1: inhale (16w x 15h)
        # Frame 2: peak distension (17w x 14h)
        # Frame 3: muscular recoil (13w x 17h)
        widths = [7, 8, 9, 6]
        heights = [8, 7, 7, 9]
        rx = widths[f]
        ry = heights[f]
        cx, cy = 12, 22 - ry

        # Floor slime puddle anchor at (12, 22)
        d.ellipse([cx - rx - 2, 20, cx + rx + 2, 23], fill=PAL["ink"])
        d.ellipse([cx - rx - 1, 21, cx + rx + 1, 23], fill=PAL["v_dark"])

        # Leathery outer pod membrane
        d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=PAL["ink"])
        d.ellipse([cx - rx + 1, cy - ry + 1, cx + rx - 1, cy + ry - 1], fill=PAL["sac_purple"])
        d.ellipse([cx - rx + 2, cy - ry + 2, cx + rx - 2, cy + ry - 2], fill=PAL["v_mid"])

        # Glowing embryonic swarmer silhouette inside
        d.ellipse([cx - rx + 3, cy - ry + 4, cx + rx - 3, cy + ry - 3], fill=PAL["v_dark"])
        # Embryo core
        d.rectangle([cx - 2, cy - 2, cx + 2, cy + 2], fill=PAL["v_bright"])
        d.point((cx - 1, cy - 1), fill=PAL["bone"])
        d.point((cx + 1, cy - 1), fill=PAL["bone"])

        # Bioluminescent veins flaring during peak distension
        if f in [1, 2]:
            d.line([(cx - rx + 3, cy), (cx - 2, cy - 1)], fill=PAL["v_glow"])
            d.line([(cx + 2, cy - 1), (cx + rx - 3, cy)], fill=PAL["v_glow"])
            # Specular white glint on taut membrane
            d.point((cx - 3, cy - ry + 3), fill=PAL["white"])
            d.point((cx - 2, cy - ry + 3), fill=PAL["white"])
        else:
            d.point((cx - 3, cy - ry + 3), fill=PAL["steel"])

        sheet.paste(img, (ox, 0))

    clean_binary_alpha(sheet)
    out_path = os.path.join(BOSS_DIR, "amalgam_sac.png")
    sheet.save(out_path)
    print(f"Crafted {out_path} ({sheet.size[0]}x{sheet.size[1]})")

# -------------------------------------------------------------------------
# 6. BOSS: amalgam_sac_burst.png (24x24, 6f @ 12 fps, anchor [12, 22])
# -------------------------------------------------------------------------
def craft_amalgam_sac_burst():
    fw, fh, n = 24, 24, 6
    sheet = Image.new("RGBA", (fw * n, fh), PAL["trans"])

    for f in range(n):
        ox = f * fw
        img = Image.new("RGBA", (fw, fh), PAL["trans"])
        d = ImageDraw.Draw(img)
        cx, cy = 12, 14

        if f == 0:
            # Frame 0: Rupture Seam (Pressurized top tear, brilliant spark)
            d.ellipse([cx - 7, cy - 6, cx + 7, cy + 8], fill=PAL["ink"])
            d.ellipse([cx - 6, cy - 5, cx + 6, cy + 7], fill=PAL["sac_purple"])
            # Jagged rupture seam
            d.line([(cx - 4, cy - 7), (cx, cy - 2), (cx + 4, cy - 7)], fill=PAL["white"], width=1)
            d.point((cx, cy - 2), fill=PAL["crit"])
            d.point((cx, cy - 8), fill=PAL["white"])

        elif f == 1:
            # Frame 1: Explosive Tear (Membrane peeling, twin swarmer heads emerging)
            # Peeling pod flaps
            d.polygon([(cx - 9, cy + 6), (cx - 7, cy - 2), (cx - 3, cy + 7)], fill=PAL["sac_purple"])
            d.polygon([(cx + 9, cy + 6), (cx + 7, cy - 2), (cx + 3, cy + 7)], fill=PAL["sac_purple"])
            # Twin swarmer silhouettes launching up-left & up-right
            d.ellipse([cx - 8, cy - 8, cx - 2, cy - 2], fill=PAL["ink"])
            d.ellipse([cx - 7, cy - 7, cx - 3, cy - 3], fill=PAL["v_bright"])
            d.point((cx - 5, cy - 6), fill=PAL["bone"])
            d.ellipse([cx + 2, cy - 8, cx + 8, cy - 2], fill=PAL["ink"])
            d.ellipse([cx + 3, cy - 7, cx + 7, cy - 3], fill=PAL["v_bright"])
            d.point((cx + 5, cy - 6), fill=PAL["bone"])
            # Burst fluid droplets
            d.point((cx, cy - 10), fill=PAL["white"])
            d.point((cx - 2, cy - 6), fill=PAL["water"])
            d.point((cx + 2, cy - 6), fill=PAL["water"])

        elif f == 2:
            # Frame 2: Peak Radial Ejection (Swarmers clear rim, radial splatter)
            # Swarmers higher up
            d.ellipse([cx - 10, cy - 12, cx - 4, cy - 6], fill=PAL["v_bright"])
            d.point((cx - 7, cy - 9), fill=PAL["bone"])
            d.ellipse([cx + 4, cy - 12, cx + 10, cy - 6], fill=PAL["v_bright"])
            d.point((cx + 7, cy - 9), fill=PAL["bone"])
            # Radial splatter droplets
            for ang, dist in [(0.3, 11), (1.1, 12), (2.1, 10), (3.3, 11), (4.5, 12), (5.7, 10)]:
                dx = int(cx + math.cos(ang) * dist)
                dy = int(cy + math.sin(ang) * dist)
                if 0 <= dx < fw and 0 <= dy < fh:
                    d.point((dx, dy), fill=PAL["water"] if (dx + dy) % 2 == 0 else PAL["sac_purple"])
            # Collapsed pod base
            d.ellipse([cx - 8, 18, cx + 8, 22], fill=PAL["ink"])
            d.ellipse([cx - 7, 19, cx + 7, 21], fill=PAL["v_dark"])

        elif f == 3:
            # Frame 3: Collapse & Splatter (Swarmers exited frame footprint, pool on floor)
            d.ellipse([cx - 9, 18, cx + 9, 23], fill=PAL["ink"])
            d.ellipse([cx - 8, 19, cx + 8, 22], fill=PAL["sac_purple"])
            d.ellipse([cx - 4, 19, cx + 4, 21], fill=PAL["v_mid"])
            # Lingering droplets
            d.point((cx - 7, 14), fill=PAL["water"])
            d.point((cx + 8, 15), fill=PAL["water"])

        elif f == 4:
            # Frame 4: Organic Ground Decal Slime Pool
            d.ellipse([cx - 8, 19, cx + 8, 23], fill=PAL["ink"])
            d.ellipse([cx - 7, 20, cx + 7, 22], fill=PAL["v_dark"])
            d.point((cx - 3, 21), fill=PAL["bone"])
            d.point((cx + 2, 21), fill=PAL["water"])

        elif f == 5:
            # Frame 5: Fading Residue
            d.ellipse([cx - 6, 20, cx + 6, 23], fill=PAL["ink"])
            d.ellipse([cx - 5, 21, cx + 5, 22], fill=PAL["v_deep"])
            d.point((cx, 21), fill=PAL["water"])

        sheet.paste(img, (ox, 0))

    clean_binary_alpha(sheet)
    out_path = os.path.join(BOSS_DIR, "amalgam_sac_burst.png")
    sheet.save(out_path)
    print(f"Crafted {out_path} ({sheet.size[0]}x{sheet.size[1]})")

# -------------------------------------------------------------------------
# 7. BOSS: amalgam_bloom_wall.png (48x48 tile, 4f @ 6 fps, anchor [24, 44])
# -------------------------------------------------------------------------
def craft_amalgam_bloom_wall():
    fw, fh, n = 48, 48, 4
    sheet = Image.new("RGBA", (fw * n, fh), PAL["trans"])

    for f in range(n):
        ox = f * fw
        img = Image.new("RGBA", (fw, fh), PAL["trans"])
        d = ImageDraw.Draw(img)
        phase = (f / n) * math.pi * 2

        # 1. Seamless Horizontal Biomass Foundation Ridge (y: 36..46)
        # Left edge (x=0) and right edge (x=47) match exactly in thickness and tone!
        for x in range(fw):
            # Base undulation
            h_base = int(38 + math.sin(x * 0.26) * 2)
            d.line([(x, h_base), (x, 46)], fill=PAL["v_dark"])
            d.line([(x, h_base + 1), (x, 45)], fill=PAL["v_mid"])
            d.point((x, h_base - 1), fill=PAL["ink"])
            d.point((x, 46), fill=PAL["ink"])
            # Glistening slime dots along ridge
            if (x + f) % 8 == 0:
                d.point((x, h_base), fill=PAL["v_glow"])

        # 2. Three Intertwined Waving Tentacles per tile
        # Stalk 1 (Left): center around x=10, height to y=8..12
        # Stalk 2 (Center): center around x=24, height to y=4..8
        # Stalk 3 (Right): center around x=38, height to y=8..12
        stalk_defs = [
            (10, 8, 0.0),             # (base_x, top_y, phase_offset)
            (24, 5, math.pi * 0.5),
            (38, 9, math.pi * 1.0),
        ]

        for base_x, top_y, offset in stalk_defs:
            sway_phase = phase + offset
            pts = []
            for y in range(top_y, 42):
                k = (42 - y) / (42 - top_y)
                # underwater current sway
                sway = math.sin(y * 0.12 + sway_phase) * (k * 4.5)
                cx = base_x + sway
                hw = 3.5 - (k * 2.0)  # tapers from 3.5px at base to 1.5px at tip
                pts.append((y, cx, hw))

            # Draw stalk body
            for y, cx, hw in pts:
                x0 = int(cx - hw)
                x1 = int(cx + hw)
                d.line([(x0, y), (x1, y)], fill=PAL["v_dark"])
                d.line([(x0 + 1, y), (x1 - 1, y)], fill=PAL["v_mid"])
                d.point((int(cx), y), fill=PAL["v_bright"])
                # 1px ink outline
                d.point((x0 - 1, y), fill=PAL["ink"])
                d.point((x1 + 1, y), fill=PAL["ink"])

            # Bone thorns along stalk
            for y, cx, hw in pts:
                if y % 8 == ((f * 2) + int(offset * 2)) % 8 and y > top_y + 4 and y < 38:
                    tx = int(cx + hw)
                    d.polygon([(tx, y), (tx + 3, y - 2), (tx, y - 1)], fill=PAL["bone"])
                    d.point((tx + 3, y - 2), fill=PAL["white"])
                    d.point((tx + 3, y - 1), fill=PAL["ink"])

            # Suction cups along opposite side
            for y, cx, hw in pts:
                if y % 7 == ((f * 2) + 3) % 7 and y > top_y + 6 and y < 39:
                    sx = int(cx - hw)
                    d.point((sx - 1, y), fill=PAL["ink"])
                    d.point((sx, y), fill=PAL["v_deep"])

            # Crown tip barb
            tip_x = int(pts[0][1])
            d.polygon([(tip_x - 1, top_y + 2), (tip_x, top_y), (tip_x + 1, top_y + 2)], fill=PAL["bone"])
            d.point((tip_x, top_y), fill=PAL["white"])
            d.point((tip_x, top_y - 1), fill=PAL["ink"])

        # 3. Verify Seamless Horizontal Edges at x=0 and x=47
        # Ensure left edge column (x=0) and right edge column (x=47) join cleanly
        for y in range(fh):
            # If x=0 has pixel, ensure x=47 boundary is consistent
            p0 = img.getpixel((0, y))
            p47 = img.getpixel((47, y))
            if p0[3] != p47[3] and y >= 38:
                # Harmonize base connection
                col = p0 if p0[3] > 0 else p47
                img.putpixel((0, y), col)
                img.putpixel((47, y), col)

        sheet.paste(img, (ox, 0))

    clean_binary_alpha(sheet)
    out_path = os.path.join(BOSS_DIR, "amalgam_bloom_wall.png")
    sheet.save(out_path)
    print(f"Crafted {out_path} ({sheet.size[0]}x{sheet.size[1]})")

# -------------------------------------------------------------------------
# Main Orchestrator
# -------------------------------------------------------------------------
def main():
    print("==========================================")
    print("  THE AMALGAM (HIVE MOTHER - M4) ART SUITE")
    print("==========================================\n")

    base_img = load_base_amalgam()
    print("Base Amalgam idle sheet loaded successfully.")

    craft_amalgam_gulp(base_img)
    craft_amalgam_burrow(base_img)
    craft_amalgam_surface(base_img)
    craft_amalgam_sweep_arm()
    craft_amalgam_sac()
    craft_amalgam_sac_burst()
    craft_amalgam_bloom_wall()

    print("\nAll 7 Amalgam M4 sprite sheets crafted successfully.")

if __name__ == "__main__":
    main()
