#!/usr/bin/env python3
"""
test_amalgam_rework.py
Prototypes the anatomically accurate, bespoke pixel art for:
1. mutants/boss_amalgam_gulp.png (Maw Gulp Bite on the right-facing mouth)
2. mutants/boss_amalgam_surface.png (Dynamic deck eruption and characterful punish window)
"""

import os
import math
from PIL import Image, ImageDraw

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS_DIR = os.path.join(REPO_ROOT, "assets")
MUTANTS_DIR = os.path.join(ASSETS_DIR, "mutants")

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
    "eye_green": (134, 255, 249, 255), # #86FFF9 glowing green/cyan eyes
    "trans": (0, 0, 0, 0)
}

def clean_binary_alpha(img):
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
    return Image.open(idle_path).convert("RGBA")

# -------------------------------------------------------------------------
# Bespoke Maw Gulp (Right-facing mouth articulation)
# -------------------------------------------------------------------------
def generate_bespoke_gulp(base):
    bw, bh = base.size
    fw, fh, n = 160, 160, 4
    sheet = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    base_px = base.load()

    # Anatomy partition:
    # Mouth hinge is around (x=105, y=82)
    # Upper head/jaw: x >= 90 and y < 82
    # Lower jaw/chin: x >= 90 and 82 <= y <= 112
    # Body/Shell/Tentacles: everything else

    # FRAME 0: Inhale Start (Anticipation recoil back -X, mouth begins opening, suction streaks)
    f0 = Image.new("RGBA", (fw, fh), PAL["trans"])
    d0 = ImageDraw.Draw(f0)
    for y in range(bh):
        for x in range(bw):
            p = base_px[x, y]
            if p[3] == 0:
                continue
            if x >= 90 and y < 82:
                # Upper head tilts up-left slightly
                f0.putpixel((x - 2, y - 2), p)
            elif x >= 90 and 82 <= y <= 112:
                # Lower jaw drops down-left slightly
                f0.putpixel((x - 1, min(fh - 1, y + 2)), p)
            else:
                # Body shell remains stable, subtle tension
                f0.putpixel((x, y), p)

    # Oral cavity interior darkening as jaws part
    d0.polygon([(106, 80), (124, 76), (128, 86), (110, 88)], fill=PAL["abyss"])
    # Inhale streaks coming from the FRONT (+X, x=135..155) into the mouth
    for sy in [76, 82, 88]:
        d0.line([(155, sy), (130, 82)], fill=PAL["water"], width=1)
        d0.point((130, 82), fill=PAL["white"])
    sheet.paste(f0, (0, 0))

    # FRAME 1: Gaping Maw Chasm (Maximum unhinged jaws facing right, dark chasm, teeth rows)
    f1 = Image.new("RGBA", (fw, fh), PAL["trans"])
    d1 = ImageDraw.Draw(f1)
    for y in range(bh):
        for x in range(bw):
            p = base_px[x, y]
            if p[3] == 0:
                continue
            if x >= 90 and y < 82:
                # Upper head unhinges UP and back (-X: -4, -Y: -7)
                f1.putpixel((x - 4, y - 7), p)
            elif x >= 90 and 82 <= y <= 112:
                # Lower jaw unhinges DOWN and back (-X: -3, +Y: +7)
                f1.putpixel((x - 3, min(fh - 1, y + 7)), p)
            else:
                # Body shell: subtle backpedal arch
                dx = -1 if x > 60 else 0
                f1.putpixel((x + dx, y), p)

    # Draw the expanded oral chasm between upper jaw (y~73) and lower jaw (y~92)
    # 1. Dark abyssal throat void
    d1.polygon([(102, 75), (126, 73), (132, 91), (105, 93)], fill=PAL["ink"])
    d1.polygon([(104, 77), (124, 75), (130, 89), (107, 91)], fill=PAL["abyss"])
    # 2. Glowing purple esophagus / gullet siphon inside
    d1.ellipse([105, 78, 117, 88], fill=PAL["v_dark"])
    d1.ellipse([108, 80, 115, 86], fill=PAL["v_bright"])
    # 3. Upper jaw razor bone teeth pointing DOWN
    for tx in range(112, 128, 4):
        d1.polygon([(tx, 73), (tx + 2, 79), (tx + 4, 73)], fill=PAL["bone"])
        d1.line([(tx, 73), (tx + 2, 79)], fill=PAL["bone_hi"])
        d1.point((tx + 2, 80), fill=PAL["white"])
    # 4. Lower jaw razor bone teeth pointing UP
    for tx in range(114, 130, 4):
        d1.polygon([(tx, 91), (tx + 2, 85), (tx + 4, 91)], fill=PAL["bone"])
        d1.line([(tx, 91), (tx + 2, 85)], fill=PAL["bone_hi"])
        d1.point((tx + 2, 84), fill=PAL["white"])
    # 5. Fibrous muscular tendons stretching at jaw hinge (x=102..106)
    d1.line([(104, 75), (105, 92)], fill=PAL["flesh"], width=2)
    d1.line([(103, 76), (104, 91)], fill=PAL["ink"], width=1)
    # 6. High-velocity intake vortex streaks rushing from right into mouth
    for sy, sx in [(68, 155), (75, 158), (83, 156), (92, 158), (98, 154)]:
        d1.line([(sx, sy), (124, 83)], fill=PAL["water"], width=1)
        d1.point((124, 83), fill=PAL["white"])
    sheet.paste(f1, (fw, 0))

    # FRAME 2: The Violent Chomp Clamp (Lunge forward +X, jaws snap tight, impact sparks)
    f2 = Image.new("RGBA", (fw, fh), PAL["trans"])
    d2 = ImageDraw.Draw(f2)
    for y in range(bh):
        for x in range(bw):
            p = base_px[x, y]
            if p[3] == 0:
                continue
            if x >= 90 and y < 82:
                # Upper head thrusts forward (+X: +5) and slams down (+Y: +3)
                f2.putpixel((x + 5, y + 3), p)
            elif x >= 90 and 82 <= y <= 112:
                # Lower jaw thrusts forward (+X: +5) and slams up (-Y: -3)
                f2.putpixel((x + 5, y - 3), p)
            else:
                # Torso lunges forward slightly (+X: +2)
                f2.putpixel((x + 2, y), p)

    # Clamped bite seam with interlocking jagged teeth (y ~ 82..86, x: 115..138)
    for tx in range(116, 136, 4):
        d2.polygon([(tx, 81), (tx + 2, 86), (tx + 4, 81)], fill=PAL["bone_hi"])
        d2.polygon([(tx, 87), (tx + 2, 82), (tx + 4, 87)], fill=PAL["bone"])
    # White kinetic impact sparks at point of bite
    for sx, sy in [(120, 84), (128, 83), (135, 84), (140, 83)]:
        d2.point((sx, sy), fill=PAL["white"])
        d2.point((sx + 1, sy), fill=PAL["white"])
        d2.point((sx, sy - 1), fill=PAL["crit"])
        d2.point((sx, sy + 1), fill=PAL["crit"])
    # Forward cavitation shockwave arc expanding out in front of mouth (+X)
    d2.arc([136, 68, 154, 98], -1.2, 1.2, fill=PAL["water"], width=2)
    d2.arc([144, 72, 158, 94], -0.8, 0.8, fill=PAL["white"], width=1)
    sheet.paste(f2, (fw * 2, 0))

    # FRAME 3: Harmless Recovery / Punish Opening (Exhausted slump, jaw slack & open, drool)
    f3 = Image.new("RGBA", (fw, fh), PAL["trans"])
    d3 = ImageDraw.Draw(f3)
    for y in range(bh):
        for x in range(bw):
            p = base_px[x, y]
            if p[3] == 0:
                continue
            if x >= 90 and y <= 112:
                # Head slumps forward and down (+X: +1, +Y: +4)
                f3.putpixel((x + 1, min(fh - 1, y + 4)), p)
            else:
                f3.putpixel((x, y), p)

    # Jaws hang slackly open (y: 84..90, x: 114..134)
    d3.polygon([(114, 86), (132, 85), (134, 91), (116, 92)], fill=PAL["ink"])
    d3.polygon([(116, 87), (130, 86), (132, 90), (118, 91)], fill=PAL["v_dark"])
    # Viscous saliva/slime threads dripping from teeth down
    for dx in [120, 126, 132]:
        d3.line([(dx, 90), (dx, 102)], fill=PAL["plum"], width=1)
        d3.point((dx, 103), fill=PAL["water"])
        d3.point((dx, 104), fill=PAL["white"])
    # Half-lidded / exhausted green eyes
    for ex in [106, 114, 122]:
        d3.line([(ex - 1, 64), (ex + 1, 64)], fill=PAL["ink"], width=1)
    # Steam/bubbles venting from cracked shell plates
    for bx, by in [(55, 42), (75, 34), (95, 46)]:
        d3.rectangle([bx - 1, by - 1, bx + 1, by + 1], fill=PAL["water"])
        d3.point((bx, by), fill=PAL["white"])
    sheet.paste(f3, (fw * 3, 0))

    clean_binary_alpha(sheet)
    return sheet

# -------------------------------------------------------------------------
# Dynamic Deck Eruption & Characterful Punish Window
# -------------------------------------------------------------------------
def generate_bespoke_surface(base):
    bw, bh = base.size
    fw, fh, n = 160, 160, 4
    sheet = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    base_px = base.load()

    # FRAME 0: Violent Floor Breach (Jagged floor plates flying, upward water geyser, roaring head)
    f0 = Image.new("RGBA", (fw, fh), PAL["trans"])
    d0 = ImageDraw.Draw(f0)
    # The creature is bursting upward from below: lower 50% still in the breach hole
    for y in range(bh):
        for x in range(bw):
            p = base_px[x, y]
            if p[3] == 0:
                continue
            # Surge upward: tilt head up (+Y: +22, only render upper half y < 90)
            if y < 85:
                ny = y + 25
                if ny < 145:
                    f0.putpixel((x, ny), p)
    # Massive floor rupture hole at y=134..154
    d0.ellipse([25, 134, 135, 154], fill=PAL["ink"])
    d0.ellipse([30, 136, 130, 152], fill=PAL["abyss"])
    # Violent upward debris: severed girders, warped steel plates
    debris_shards = [
        [(22, 110), (30, 95), (36, 112)],
        [(40, 85), (52, 70), (48, 92)],
        [(115, 75), (128, 62), (122, 85)],
        [(130, 95), (142, 82), (136, 105)]
    ]
    for poly in debris_shards:
        d0.polygon(poly, fill=PAL["sheen"])
        d0.polygon([(px + 1, py + 1) for px, py in poly], fill=PAL["plate"])
        d0.line(poly + [poly[0]], fill=PAL["ink"], width=1)
    # Violent upward water plume / cavitation geysers
    for px, py in [(35, 115), (50, 95), (65, 80), (95, 80), (110, 95), (125, 115)]:
        d0.polygon([(px - 4, py + 14), (px, py), (px + 4, py + 14)], fill=PAL["water"])
        d0.point((px, py - 1), fill=PAL["white"])
    sheet.paste(f0, (0, 0))

    # FRAME 1: Towering Apex Surge (Max vertical extension, roaring jaw, cascading waterfalls)
    f1 = Image.new("RGBA", (fw, fh), PAL["trans"])
    d1 = ImageDraw.Draw(f1)
    for y in range(bh):
        for x in range(bw):
            p = base_px[x, y]
            if p[3] == 0:
                continue
            # Vertical stretch 1.12 anchored at y=150
            ny = int(150 - (150 - y) * 1.12)
            if 0 <= ny < fh:
                f1.putpixel((x, ny), p)
    # Cascading torrents of white water & slime draining off flanks
    for wx in [38, 52, 68, 88, 105, 122]:
        d1.line([(wx, 50), (wx, 130)], fill=PAL["water"], width=1)
        d1.point((wx, 131), fill=PAL["white"])
    # Whipping tentacle tips clearing water
    d1.line([(68, 18), (62, 8)], fill=PAL["v_bright"], width=2)
    d1.line([(92, 18), (98, 8)], fill=PAL["v_bright"], width=2)
    sheet.paste(f1, (fw, 0))

    # FRAME 2: Heavy Impact Slam & Rebar Wedge (Ground impact slam, tentacles wedged in girders)
    f2 = Image.new("RGBA", (fw, fh), PAL["trans"])
    d2 = ImageDraw.Draw(f2)
    for y in range(bh):
        for x in range(bw):
            p = base_px[x, y]
            if p[3] == 0:
                continue
            # Squash 0.90, widen 1.08
            ny = int(150 - (150 - y) * 0.90)
            nx = int(80 + (x - 80) * 1.08)
            if 0 <= nx < fw and 0 <= ny < fh:
                f2.putpixel((nx, ny), p)
    # Bent twisted rebar and steel girders clamping tentacles
    for gx in [28, 48, 112, 132]:
        d2.line([(gx, 140), (gx + 6, 150)], fill=PAL["plate"], width=3)
        d2.line([(gx + 1, 141), (gx + 5, 149)], fill=PAL["sheen"], width=1)
        d2.line([(gx, 140), (gx + 6, 150)], fill=PAL["ink"], width=1)
    # Heavy shockwave ring on deck
    d2.ellipse([12, 142, 148, 156], outline=PAL["water"], width=2)
    d2.ellipse([18, 144, 142, 154], outline=PAL["white"], width=1)
    sheet.paste(f2, (fw * 2, 0))

    # FRAME 3: Stuck & Stunned Punish Window (Exposed dorsal flesh, dazed spiral eyes, stun stars)
    f3 = Image.new("RGBA", (fw, fh), PAL["trans"])
    d3 = ImageDraw.Draw(f3)
    for y in range(bh):
        for x in range(bw):
            p = base_px[x, y]
            if p[3] == 0:
                continue
            # Head slumps heavily forward/down (+X: +2, +Y: +6)
            if y < 90:
                f3.putpixel((x + 2, y + 6), p)
            else:
                f3.putpixel((x, y), p)

    # Tentacles firmly wedged in bent steel girders (visible pinning bars)
    for gx in [30, 52, 108, 128]:
        d3.line([(gx - 2, 142), (gx + 8, 148)], fill=PAL["plate"], width=3)
        d3.line([(gx - 1, 143), (gx + 7, 147)], fill=PAL["sheen"], width=1)
        d3.point((gx + 3, 145), fill=PAL["crit"])
    # Exposed vulnerable dorsal flesh vents (glowing soft lilac/plum)
    d3.ellipse([68, 44, 92, 56], fill=PAL["v_dark"])
    d3.ellipse([72, 47, 88, 53], fill=PAL["flesh"])
    # Stun stars / bubbles slowly orbiting the crown
    stars = [(62, 22), (80, 16), (98, 22)]
    for sx, sy in stars:
        d3.polygon([(sx, sy - 4), (sx + 3, sy), (sx, sy + 4), (sx - 3, sy)], fill=PAL["crit"])
        d3.point((sx, sy), fill=PAL["white"])
    # Slack drooling jaw on right
    d3.line([(124, 92), (124, 104)], fill=PAL["plum"], width=1)
    d3.point((124, 105), fill=PAL["water"])
    sheet.paste(f3, (fw * 3, 0))

    clean_binary_alpha(sheet)
    return sheet

if __name__ == "__main__":
    base = load_base_amalgam()
    gulp = generate_bespoke_gulp(base)
    gulp.save(os.path.join(MUTANTS_DIR, "boss_amalgam_gulp.png"))
    print("Saved reworked boss_amalgam_gulp.png")

    surface = generate_bespoke_surface(base)
    surface.save(os.path.join(MUTANTS_DIR, "boss_amalgam_surface.png"))
    print("Saved reworked boss_amalgam_surface.png")
