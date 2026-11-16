#!/usr/bin/env python3
"""
craft_amalgam_perfection.py
Refines and perfects The Amalgam (Tuesday, Hive Mother - M4) moveset animations:
1. mutants/boss_amalgam_gulp.png:
   - Anatomically faithful articulation of the REAL right-facing mouth and jaws
   - Zero modifications to the middle of the shell
   - Seamless, organic neck/jaw skinning (zero internal tearing or holes)
   - Dynamic 4-stage action: Inhale -> Gaping Maw -> Kinetic Crunch Bite -> Slack-jawed Punish Recovery
2. mutants/boss_amalgam_surface.png:
   - Dynamic, high-impact deck eruption with flying floor plates and water geyser
   - Towering apex roar with cascading foam torrents
   - Heavy impact slam wedging tentacles into twisted steel rebar
   - Highly readable, characterful punish window with tangled tentacles, dazed slumped head, drool, and stun stars

Strict Guardrails:
- 100% binary alpha (alpha === 0 or 255)
- Exact palette tokens from src/render/palette.js
- Exact 160x160 dimensions, anchors [80, 150], 4 frames @ 8 fps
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
    "slate": (94, 107, 138, 255),      # #5E6B8A mutant[2] slate
    "steel": (156, 147, 181, 255),     # #9C93B5 mutant[5] steel lilac
    "eye_green": (134, 255, 249, 255), # #86FFF9 glowing green eyes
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
# 1. Mutants: boss_amalgam_gulp.png (160x160, 4f @ 8 fps, anchor [80, 150])
# -------------------------------------------------------------------------
def craft_perfect_amalgam_gulp(base):
    bw, bh = base.size
    fw, fh, n = 160, 160, 4
    sheet = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    base_px = base.load()

    # Smooth backward deformation mapping for organic neck/jaw skinning
    # Hinge center at (hx=88, hy=83). Mouth seam at y=83 for x >= 88.
    def warp_frame(dx_up, dy_up, dx_low, dy_low, jaw_open):
        """
        Backward maps pixels from base sprite with smooth weighting:
        - x <= 65: pure body shell (weight = 0)
        - 65 < x < 95: smooth ramp weight
        - x >= 95: full head weight
        - y < 83: upper jaw / snout
        - y >= 83: lower jaw / chin
        """
        f = Image.new("RGBA", (fw, fh), PAL["trans"])
        for y in range(fh):
            for x in range(fw):
                # Weight increases from 0 at x=65 to 1.0 at x=95
                if x <= 65:
                    w = 0.0
                elif x >= 95:
                    w = 1.0
                else:
                    t = (x - 65.0) / 30.0
                    w = t * t * (3.0 - 2.0 * t)  # smoothstep

                is_upper = (y < 83)
                dx = (dx_up if is_upper else dx_low) * w
                dy = (dy_up if is_upper else dy_low) * w

                # If jaws are parted, upper jaw shifts up, lower jaw shifts down
                if jaw_open > 0 and x >= 95 and w > 0.3:
                    part_w = min(1.0, (x - 90.0) / 35.0)
                    dy += (-jaw_open if is_upper else jaw_open) * part_w

                src_x = int(round(x - dx))
                src_y = int(round(y - dy))

                if 0 <= src_x < bw and 0 <= src_y < bh:
                    p = base_px[src_x, src_y]
                    if p[3] > 0:
                        f.putpixel((x, y), p)
        return f

    # FRAME 0: Inhale Start (Anticipation recoil back -X, jaws begin unhinging, suction streaks)
    f0 = warp_frame(dx_up=-2, dy_up=-2, dx_low=-1, dy_low=1, jaw_open=2)
    d0 = ImageDraw.Draw(f0)
    # Oral cavity interior darkening at parted mouth seam (x: 110..132, y: 80..86)
    d0.polygon([(110, 81), (128, 79), (132, 85), (112, 87)], fill=PAL["abyss"])
    # Inhale water suction lines drawing in from front (+X) into the mouth
    for sy in [74, 80, 86]:
        d0.line([(154, sy), (132, 82)], fill=PAL["water"], width=1)
        d0.point((132, 82), fill=PAL["white"])
    sheet.paste(f0, (0, 0))

    # FRAME 1: Gaping Maw Chasm (Maximum unhinged jaws facing right, dark chasm, teeth rows)
    f1 = warp_frame(dx_up=-4, dy_up=-4, dx_low=-3, dy_low=3, jaw_open=7)
    d1 = ImageDraw.Draw(f1)
    # Fill the wide oral chasm between unhinged upper and lower jaws (x: 104..134, y: 73..93)
    d1.polygon([(104, 75), (128, 71), (134, 93), (106, 95)], fill=PAL["ink"])
    d1.polygon([(106, 77), (126, 73), (132, 91), (108, 93)], fill=PAL["abyss"])
    # Glowing violet siphon gullet inside
    d1.ellipse([106, 78, 120, 88], fill=PAL["v_dark"])
    d1.ellipse([109, 80, 117, 86], fill=PAL["v_bright"])
    d1.ellipse([112, 82, 115, 84], fill=PAL["v_glow"])
    # Upper jaw razor bone teeth pointing DOWN
    for tx in range(112, 130, 4):
        d1.polygon([(tx, 73), (tx + 2, 80), (tx + 4, 73)], fill=PAL["bone"])
        d1.line([(tx, 73), (tx + 2, 80)], fill=PAL["bone_hi"])
        d1.point((tx + 2, 81), fill=PAL["white"])
    # Lower jaw razor bone teeth pointing UP
    for tx in range(114, 132, 4):
        d1.polygon([(tx, 91), (tx + 2, 84), (tx + 4, 91)], fill=PAL["bone"])
        d1.line([(tx, 91), (tx + 2, 84)], fill=PAL["bone_hi"])
        d1.point((tx + 2, 83), fill=PAL["white"])
    # Stretched fibrous tendons bridging rear jaw corner
    d1.line([(106, 76), (107, 92)], fill=PAL["flesh"], width=2)
    d1.line([(105, 77), (106, 91)], fill=PAL["ink"], width=1)
    # Violent suction vortex streaks rushing from right (+X) into mouth
    for sy, sx in [(66, 156), (73, 159), (82, 157), (90, 159), (96, 155)]:
        d1.line([(sx, sy), (126, 82)], fill=PAL["water"], width=1)
        d1.point((126, 82), fill=PAL["white"])
    sheet.paste(f1, (fw, 0))

    # FRAME 2: The Violent Chomp Clamp (Lunge forward +X, jaws snap tight, impact sparks)
    f2 = warp_frame(dx_up=6, dy_up=2, dx_low=6, dy_low=-2, jaw_open=-1)
    d2 = ImageDraw.Draw(f2)
    # Clamped bite seam with interlocking teeth grinding tight (x: 120..142, y: 81..86)
    for tx in range(120, 140, 4):
        d2.polygon([(tx, 80), (tx + 2, 85), (tx + 4, 80)], fill=PAL["bone_hi"])
        d2.polygon([(tx, 86), (tx + 2, 81), (tx + 4, 86)], fill=PAL["bone"])
    # Kinetic impact flash sparks at point of bite
    for sx, sy in [(124, 83), (131, 82), (137, 83), (143, 82)]:
        d2.point((sx, sy), fill=PAL["white"])
        d2.point((sx + 1, sy), fill=PAL["white"])
        d2.point((sx, sy - 1), fill=PAL["crit"])
        d2.point((sx, sy + 1), fill=PAL["crit"])
    # Forward cavitation shockwave arc expanding out in front of mouth (+X)
    d2.arc([140, 68, 156, 98], -1.1, 1.1, fill=PAL["water"], width=2)
    d2.arc([146, 72, 158, 94], -0.7, 0.7, fill=PAL["white"], width=1)
    sheet.paste(f2, (fw * 2, 0))

    # FRAME 3: Harmless Recovery / Punish Opening (Exhausted slump, jaw slack & open, drool)
    f3 = warp_frame(dx_up=2, dy_up=4, dx_low=2, dy_low=5, jaw_open=2)
    d3 = ImageDraw.Draw(f3)
    # Jaws hang slackly open (x: 114..134, y: 86..92)
    d3.polygon([(114, 87), (132, 86), (134, 92), (116, 93)], fill=PAL["ink"])
    d3.polygon([(116, 88), (130, 87), (132, 91), (118, 92)], fill=PAL["v_dark"])
    # Viscous saliva/slime threads dripping from teeth down
    for dx in [120, 126, 132]:
        d3.line([(dx, 90), (dx, 102)], fill=PAL["plum"], width=1)
        d3.point((dx, 103), fill=PAL["water"])
        d3.point((dx, 104), fill=PAL["white"])
    # Exhausted half-lidded eyes
    for ex in [106, 114, 122]:
        d3.line([(ex - 1, 68), (ex + 1, 68)], fill=PAL["ink"], width=1)
    # Exhausted steam/bubbles venting from cracked shell plates
    for bx, by in [(55, 42), (75, 34), (95, 46)]:
        d3.rectangle([bx - 1, by - 1, bx + 1, by + 1], fill=PAL["water"])
        d3.point((bx, by), fill=PAL["white"])
    sheet.paste(f3, (fw * 3, 0))

    clean_binary_alpha(sheet)
    out_path = os.path.join(MUTANTS_DIR, "boss_amalgam_gulp.png")
    sheet.save(out_path)
    print(f"Perfection pass crafted: {out_path} ({sheet.size[0]}x{sheet.size[1]})")

# -------------------------------------------------------------------------
# 2. Mutants: boss_amalgam_surface.png (160x160, 4f @ 8 fps, anchor [80, 150])
# -------------------------------------------------------------------------
def craft_perfect_amalgam_surface(base):
    bw, bh = base.size
    fw, fh, n = 160, 160, 4
    sheet = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    base_px = base.load()

    # FRAME 0: Violent Floor Breach (Jagged floor plates flying, upward water geyser, roaring head)
    f0 = Image.new("RGBA", (fw, fh), PAL["trans"])
    d0 = ImageDraw.Draw(f0)
    # Head and crest bursting upward from below: lower 50% still in the breach hole
    for y in range(bh):
        for x in range(bw):
            p = base_px[x, y]
            if p[3] == 0:
                continue
            if y < 85:
                ny = y + 25
                if ny < 145:
                    f0.putpixel((x, ny), p)
    # Massive ruptured deck breach at y=134..154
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

    # Tentacles firmly wedged in bent steel girders (visible pinning rebar clamping tentacles)
    for gx in [30, 52, 108, 128]:
        d3.line([(gx - 2, 142), (gx + 8, 148)], fill=PAL["plate"], width=3)
        d3.line([(gx - 1, 143), (gx + 7, 147)], fill=PAL["sheen"], width=1)
        d3.point((gx + 3, 145), fill=PAL["crit"])
    # Exposed vulnerable dorsal flesh vents (glowing soft lilac/plum)
    d3.ellipse([68, 44, 92, 56], fill=PAL["v_dark"])
    d3.ellipse([72, 47, 88, 53], fill=PAL["flesh"])
    # High-visibility animated stun stars slowly orbiting the crown
    stars = [(60, 20), (78, 14), (96, 20)]
    for sx, sy in stars:
        d3.polygon([(sx, sy - 5), (sx + 4, sy), (sx, sy + 5), (sx - 4, sy)], fill=PAL["crit"])
        d3.point((sx, sy), fill=PAL["white"])
    # Slack drooling jaw on right
    d3.line([(124, 92), (124, 104)], fill=PAL["plum"], width=1)
    d3.point((124, 105), fill=PAL["water"])
    sheet.paste(f3, (fw * 3, 0))

    clean_binary_alpha(sheet)
    out_path = os.path.join(MUTANTS_DIR, "boss_amalgam_surface.png")
    sheet.save(out_path)
    print(f"Perfection pass crafted: {out_path} ({sheet.size[0]}x{sheet.size[1]})")

if __name__ == "__main__":
    base = load_base_amalgam()
    craft_perfect_amalgam_gulp(base)
    craft_perfect_amalgam_surface(base)
