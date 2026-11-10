#!/usr/bin/env python3
"""
tools/craft_batch5_status_and_dash.py
Authentic 16-bit retro pixel art generator for Batch 5:
Status Suite (Toxic Drool, Barnacle Boots, Plague Pustule, Popped Rivets, Meltdown Core) + Quake Boots.

Creates:
1. 6 Item Icons (32x32, 1 frame):
   - icons/icon_toxic-drool.png
   - icons/icon_barnacle-boots.png
   - icons/icon_plague-pustule.png
   - icons/icon_popped-rivets.png
   - icons/icon_meltdown-core.png
   - icons/icon_quake-boots.png (removes danger yellow!)

2. 6 Diver Paper-Doll Hero Pieces (64x64, 2 frames):
   - hero/piece_barnacle-boots.png (legs, anchor [32, 53])
   - hero/piece_quake-boots.png (legs, anchor [32, 53])
   - hero/piece_toxic-drool.png (helmet, anchor [32, 18])
   - hero/piece_plague-pustule.png (back, anchor [32, 30])
   - hero/piece_popped-rivets.png (armL, anchor [23, 33])
   - hero/piece_meltdown-core.png (aura, anchor [32, 33])

3. 5 In-World VFX Sprites:
   - fx/fx_quake_slam.png (96x96, 6 frames @ 12 fps, anchor [48, 48])
   - fx/fx_barnacle_scrape.png (48x48, 4 frames @ 15 fps, anchor [24, 24])
   - fx/fx_toxic_drool.png (48x48, 6 frames @ 10 fps, anchor [24, 24])
   - fx/fx_plague_burst.png (48x48, 6 frames @ 12 fps, anchor [24, 24])
   - fx/fx_popped_rivets.png (48x48, 5 frames @ 16 fps, anchor [24, 24])
"""

import os
import math
from PIL import Image, ImageDraw

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_ASSETS = os.path.join(SCRIPT_DIR, "..", "assets")

# Palette constants strictly conforming to 24-color Cassette-Futurist palette & ART-GUARDRAILS
INK       = (7, 6, 15, 255)       # #07060F comic contour
TRANS     = (0, 0, 0, 0)
WHITE     = (255, 255, 255, 255)

# Metallic & Steel Ramps (Tungsten, Titanium, Iron)
STEEL_HI   = (217, 255, 243, 255) # Mint-silver sheen #D9FFF3
STEEL_LGT  = (160, 175, 195, 255)
STEEL_MID  = (97, 110, 138, 255)
STEEL_DRK  = (47, 43, 107, 255)  # #2F2B6B
STEEL_DEEP = (18, 14, 42, 255)

# Bronze & Brass Ramps
BRASS_HI   = (255, 224, 160, 255)
BRASS_MID  = (210, 145, 60, 255)
BRASS_DRK  = (135, 80, 25, 255)
BRASS_DEEP = (60, 32, 12, 255)

# Radiation Green Ramps (Toxic Drool, Meltdown Core, Plague Pustule)
RAD_HI    = (235, 255, 190, 255)
RAD_BRT   = (168, 255, 62, 255)  # #A8FF3E
RAD_MID   = (105, 200, 35, 255)
RAD_DRK   = (45, 120, 20, 255)
RAD_DEEP  = (15, 55, 10, 255)

# Nanite Violet & Organic Ramps (Plague Pustule, Barnacle Shells)
VIO_HI    = (240, 215, 255, 255)
VIO_BRT   = (192, 107, 255, 255) # #C06BFF
VIO_MID   = (120, 40, 200, 255)
VIO_DRK   = (77, 24, 133, 255)
VIO_DEEP  = (35, 12, 65, 255)

# Rupture Red & Kinetic Crimson Ramps (Rupture ticks, blood, cuts)
RUP_HI    = (255, 179, 193, 255) # #FFB3C1
RUP_BRT   = (255, 77, 109, 255)  # #FF4D6D
RUP_MID   = (194, 24, 58, 255)   # #C2183A
RUP_DRK   = (110, 12, 30, 255)
RUP_DEEP  = (58, 34, 40, 255)

# Plasma Orange & Heat Ramps (Popped Rivets friction, Quake exhaust)
PLA_HI    = (255, 220, 140, 255)
PLA_BRT   = (255, 138, 26, 255)  # #FF8A1A
PLA_MID   = (210, 80, 15, 255)
PLA_DRK   = (130, 40, 10, 255)

# Mint & Hero Ramps
MINT_HI   = (217, 255, 243, 255) # #D9FFF3
MINT_BRT  = (124, 245, 208, 255) # #7CF5D0
MINT_MID  = (63, 201, 164, 255)  # #3FC9A4
MINT_DRK  = (27, 62, 69, 255)

# Earth & Concussive Dust (Quake Boots shockwave)
DUST_LGT  = (205, 191, 174, 255) # #CDBFAE bone/dust
DUST_MID  = (156, 147, 181, 255) # #9C93B5
DUST_DRK  = (94, 107, 138, 255)  # #5E6B8A

def apply_ink_outline(img):
    """Encases all opaque pixels in a crisp 1px INK contour with 100% binary alpha."""
    w, h = img.size
    orig = img.copy()
    src = orig.load()
    dest = img.load()
    for y in range(h):
        for x in range(w):
            if src[x, y][3] > 0:
                continue
            # Check 8-neighborhood for opaque pixel
            has_opaque = False
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    if dx == 0 and dy == 0:
                        continue
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h and src[nx, ny][3] > 0:
                        has_opaque = True
                        break
                if has_opaque:
                    break
            if has_opaque:
                dest[x, y] = INK
    # Ensure binary alpha
    for y in range(h):
        for x in range(w):
            p = dest[x, y]
            if p[3] > 0 and p[3] < 255:
                dest[x, y] = (p[0], p[1], p[2], 255)
    return img

print("Batch 5 craft module loaded.")

def craft_all_icons():
    print("Crafting 6 Upgraded Item Icons (32x32)...")
    icons_dir = os.path.join(ROOT_ASSETS, "icons")
    os.makedirs(icons_dir, exist_ok=True)

    # 1. icon_toxic-drool.png (Chunky, rich 24x26 specimen jar)
    im1 = Image.new("RGBA", (32, 32), TRANS)
    p1 = im1.load()
    # Bronze threaded cap & collar (x: 10..22, y: 4..8)
    for y in range(4, 9):
        for x in range(10, 23):
            if y == 4:
                p1[x, y] = BRASS_HI if 12 <= x <= 19 else BRASS_MID
            elif y in (5, 6):
                p1[x, y] = BRASS_HI if (x % 2 == 0) else BRASS_MID
            elif y == 7:
                p1[x, y] = BRASS_MID if (x % 2 == 0) else BRASS_DRK
            else:
                p1[x, y] = BRASS_DEEP
    # Glass cylinder walls (x: 7..25, y: 9..27)
    for y in range(9, 28):
        for x in range(7, 26):
            # Outer glass reflections
            if x in (7, 8):
                p1[x, y] = STEEL_HI if y < 20 else STEEL_LGT
            elif x == 9:
                p1[x, y] = STEEL_LGT if y % 2 == 0 else STEEL_MID
            elif x in (24, 25):
                p1[x, y] = STEEL_DEEP if y > 20 else STEEL_DRK
            elif x == 23:
                p1[x, y] = STEEL_MID
            elif y in (26, 27):
                p1[x, y] = STEEL_DRK if 9 <= x <= 22 else STEEL_DEEP
            elif y >= 11:
                # Dense radioactive toxic goo
                if y == 11:
                    p1[x, y] = RAD_HI if 11 <= x <= 19 else RAD_BRT
                elif y in (12, 13):
                    p1[x, y] = RAD_BRT if (x + y) % 3 != 0 else RAD_HI
                elif y < 20:
                    p1[x, y] = RAD_BRT if 10 <= x <= 21 else RAD_MID
                elif y < 24:
                    p1[x, y] = RAD_MID if (x + y) % 2 == 0 else RAD_DRK
                else:
                    p1[x, y] = RAD_DRK if 9 <= x <= 22 else RAD_DEEP
            else:
                # Upper empty glass reflections
                if x in (11, 12) and y in (9, 10):
                    p1[x, y] = STEEL_HI
    # Bubbles inside goo
    for bx, by in [(11, 15), (12, 15), (15, 13), (16, 13), (18, 17), (19, 17), (13, 21), (20, 22), (16, 24)]:
        p1[bx, by] = RAD_HI
    # Heavy diagonal glass fracture fissure
    for cx, cy in [(10, 13), (11, 14), (12, 15), (13, 16), (14, 17), (15, 19), (16, 20), (17, 22), (18, 23)]:
        p1[cx, cy] = WHITE
        p1[cx + 1, cy] = RAD_HI
    # Thick viscous toxic slime oozing down right side
    drool_px = [
        (23, 9), (24, 9), (24, 10), (25, 10), (25, 11), (26, 11), (26, 12), (26, 13),
        (25, 14), (26, 15), (26, 16), (27, 17), (27, 18), (27, 19), (26, 20), (26, 21),
        (25, 22), (26, 23), (26, 24), (27, 25), (27, 26), (27, 27), (26, 28), (26, 29),
        (25, 29), (25, 30)
    ]
    for dx, dy in drool_px:
        if 0 <= dx < 32 and 0 <= dy < 32:
            p1[dx, dy] = RAD_BRT if dy % 2 == 0 else RAD_HI
    # Acidic vapor wisps rising
    for vx, vy in [(12, 1), (13, 2), (11, 3), (19, 1), (20, 2), (21, 3), (18, 3)]:
        if 0 <= vx < 32 and 0 <= vy < 32:
            p1[vx, vy] = RAD_BRT if vy % 2 == 0 else RAD_HI
    apply_ink_outline(im1)
    im1.save(os.path.join(icons_dir, "icon_toxic-drool.png"))
    print("  Saved icon_toxic-drool.png")

    # 2. icon_barnacle-boots.png (Chunky, wide tactical diving boot)
    im2 = Image.new("RGBA", (32, 32), TRANS)
    p2 = im2.load()
    # Boot leg & ankle (x: 8..18, y: 5..19)
    for y in range(5, 20):
        for x in range(8, 19):
            if x in (8, 9):
                p2[x, y] = STEEL_HI if y < 11 else STEEL_LGT
            elif x in (10, 11, 12):
                p2[x, y] = STEEL_LGT if (x + y) % 2 == 0 else STEEL_MID
            elif x in (13, 14, 15):
                p2[x, y] = STEEL_MID
            elif x in (16, 17):
                p2[x, y] = STEEL_DRK
            else:
                p2[x, y] = STEEL_DEEP
    # Wide boot foot bed & reinforced toe (x: 6..27, y: 19..26)
    for y in range(19, 27):
        for x in range(6, 28):
            if x >= 24 and y <= 20:
                continue
            if x >= 26 and y <= 21:
                continue
            if y == 19:
                p2[x, y] = STEEL_HI if 11 <= x <= 22 else STEEL_LGT
            elif y in (20, 21):
                p2[x, y] = STEEL_LGT if 16 <= x <= 25 else STEEL_MID
            elif y in (22, 23):
                p2[x, y] = STEEL_MID if 8 <= x <= 23 else STEEL_DRK
            else:
                p2[x, y] = STEEL_DRK if 7 <= x <= 26 else STEEL_DEEP
    # Cleated sole teeth (tread lugs)
    for tx in (7, 8, 11, 12, 15, 16, 19, 20, 23, 24, 26):
        p2[tx, 27] = STEEL_LGT
        p2[tx, 28] = STEEL_DRK
    # Prominent clustered razor barnacles on heel & back
    heel_clusters = [
        (4, 12, VIO_HI), (5, 12, WHITE), (6, 12, VIO_BRT), (4, 13, VIO_BRT), (5, 13, VIO_MID), (6, 13, VIO_DRK),
        (4, 14, VIO_HI), (5, 14, WHITE), (6, 14, VIO_BRT), (7, 14, VIO_MID), (4, 15, VIO_BRT), (5, 15, VIO_MID),
        (4, 16, VIO_HI), (5, 16, WHITE), (6, 16, VIO_BRT), (7, 16, VIO_DRK), (4, 17, VIO_BRT), (5, 17, VIO_MID),
        (5, 18, VIO_MID), (6, 18, VIO_DRK), (4, 19, VIO_HI), (5, 19, VIO_BRT), (6, 19, VIO_MID)
    ]
    for bx, by, col in heel_clusters:
        p2[bx, by] = col
    # Barnacles on instep & toe cap
    for bx, by, col in [
        (14, 16, VIO_HI), (15, 16, WHITE), (16, 16, VIO_BRT), (14, 17, VIO_BRT), (15, 17, VIO_MID),
        (22, 18, VIO_HI), (23, 18, WHITE), (24, 18, VIO_BRT), (23, 19, VIO_MID), (25, 20, VIO_BRT)
    ]:
        p2[bx, by] = col
    # Rupture score slits & dripping crimson blood
    for rx, ry in [(10, 22), (11, 22), (12, 23), (15, 22), (16, 23), (17, 23), (20, 22), (21, 23)]:
        p2[rx, ry] = RUP_BRT
    # Dripping crimson blood droplets
    for dx, dy in [(5, 21), (5, 22), (4, 23), (4, 24), (5, 28), (5, 29), (5, 30)]:
        p2[dx, dy] = RUP_BRT if dy % 2 == 0 else RUP_MID
    apply_ink_outline(im2)
    im2.save(os.path.join(icons_dir, "icon_barnacle-boots.png"))
    print("  Saved icon_barnacle-boots.png")

    # 3. icon_plague-pustule.png
    im3 = Image.new("RGBA", (32, 32), TRANS)
    p3 = im3.load()
    # Brass petri dish / specimen base (x: 5..26, y: 21..27)
    for y in range(21, 28):
        for x in range(5, 27):
            d = math.hypot((x - 15.5) / 10.5, (y - 23.5) / 3.5)
            if d <= 1.0:
                if y == 21:
                    p3[x, y] = BRASS_HI if 9 <= x <= 22 else BRASS_MID
                elif y in (22, 23):
                    p3[x, y] = BRASS_MID if (x + y) % 2 == 0 else BRASS_DRK
                elif y in (24, 25):
                    p3[x, y] = BRASS_DRK
                else:
                    p3[x, y] = BRASS_DEEP
    # Swollen translucent viral pustule dome (x: 8..23, y: 8..22)
    for y in range(8, 23):
        for x in range(8, 24):
            d = math.hypot((x - 15.5) / 7.5, (y - 16.0) / 7.0)
            if d <= 1.0:
                # Membrane layers & glowing core
                if d > 0.8:
                    p3[x, y] = VIO_MID if y > 15 else VIO_BRT
                elif d > 0.5:
                    p3[x, y] = RAD_BRT if (x + y) % 2 == 0 else VIO_MID
                else:
                    p3[x, y] = RAD_HI if (x <= 16 and y <= 15) else RAD_BRT
    # Top-left specular highlight on dome
    spec_px = [(12, 10), (13, 10), (11, 11), (12, 11), (13, 11), (14, 11), (12, 12), (13, 12)]
    for sx, sy in spec_px:
        p3[sx, sy] = WHITE
    # Nanite veins branching across pustule
    veins = [(14, 13), (15, 14), (16, 15), (17, 15), (18, 16), (14, 16), (13, 17), (12, 18), (17, 13), (18, 12), (19, 13)]
    for vx, vy in veins:
        p3[vx, vy] = VIO_HI
    # Swollen blister point ready to burst on top
    blister = [(16, 7), (15, 8), (16, 8), (17, 8), (15, 9), (16, 9), (17, 9)]
    for bx, by in blister:
        p3[bx, by] = RAD_HI if by == 7 or (bx == 16 and by == 8) else RAD_BRT
    # Drifting airborne spore motes
    spores = [(8, 5), (11, 6), (19, 5), (22, 6), (24, 10), (25, 14), (7, 13), (14, 4), (17, 3)]
    for sx, sy in spores:
        p3[sx, sy] = RAD_BRT if (sx + sy) % 2 == 0 else VIO_HI
    apply_ink_outline(im3)
    im3.save(os.path.join(icons_dir, "icon_plague-pustule.png"))
    print("  Saved icon_plague-pustule.png")

    # 4. icon_popped-rivets.png
    im4 = Image.new("RGBA", (32, 32), TRANS)
    p4 = im4.load()
    # Buckled submarine hull plate (x: 6..24, y: 9..25)
    for y in range(9, 26):
        for x in range(6, 25):
            # Angled rhombus/plate with bevels
            if x - y > 12 or y - x > 14:
                continue
            if x in (6, 7) or y == 9:
                p4[x, y] = STEEL_HI if (x + y) % 2 == 0 else STEEL_LGT
            elif x in (23, 24) or y in (24, 25):
                p4[x, y] = STEEL_DEEP if (x + y) % 2 == 0 else STEEL_DRK
            else:
                p4[x, y] = STEEL_MID if (x + y) % 3 != 0 else STEEL_LGT
    # Buckled pressure warp crease across plate
    crease = [(8, 17), (9, 17), (10, 16), (11, 16), (12, 15), (13, 16), (14, 16), (15, 15), (16, 15), (17, 14), (18, 14)]
    for cx, cy in crease:
        p4[cx, cy] = STEEL_HI
        p4[cx, cy + 1] = STEEL_DEEP
    # Sheared blowout rivet holes with burrs
    holes = [(11, 13), (16, 18), (19, 12)]
    for hx, hy in holes:
        p4[hx, hy] = STEEL_DEEP
        p4[hx + 1, hy] = STEEL_DEEP
        p4[hx, hy + 1] = STEEL_DEEP
        p4[hx + 1, hy + 1] = STEEL_DEEP
        # Jagged white rupture burrs
        p4[hx - 1, hy] = WHITE
        p4[hx + 2, hy + 1] = PLA_BRT
    # Three heavy brass rivets flying outward with kinetic heat streaks
    # Rivet 1: flying top-right (x: 23..26, y: 4..7)
    r1 = [(24, 5, BRASS_HI), (25, 5, WHITE), (23, 6, BRASS_MID), (24, 6, BRASS_HI), (25, 6, BRASS_MID), (24, 7, BRASS_DRK)]
    for rx, ry, col in r1:
        p4[rx, ry] = col
    streak1 = [(22, 7), (21, 8), (20, 9), (19, 10), (19, 11)]
    for sx, sy in streak1:
        p4[sx, sy] = PLA_BRT if (sx + sy) % 2 == 0 else PLA_HI
    # Rivet 2: flying top-left (x: 5..8, y: 4..7)
    r2 = [(6, 5, BRASS_HI), (7, 5, WHITE), (5, 6, BRASS_MID), (6, 6, BRASS_HI), (7, 6, BRASS_MID), (6, 7, BRASS_DRK)]
    for rx, ry, col in r2:
        p4[rx, ry] = col
    streak2 = [(8, 8), (9, 9), (10, 10), (10, 11), (11, 12)]
    for sx, sy in streak2:
        p4[sx, sy] = PLA_BRT if (sx + sy) % 2 == 0 else PLA_HI
    # Rivet 3: flying top-center (x: 14..17, y: 4..7)
    r3 = [(15, 4, BRASS_HI), (16, 4, WHITE), (14, 5, BRASS_MID), (15, 5, BRASS_HI), (16, 5, BRASS_MID), (15, 6, BRASS_DRK)]
    for rx, ry, col in r3:
        p4[rx, ry] = col
    streak3 = [(15, 8), (15, 9), (16, 11), (16, 13), (16, 15), (16, 17)]
    for sx, sy in streak3:
        p4[sx, sy] = PLA_BRT if sy % 2 == 0 else PLA_HI
    # Flying shrapnel sparks
    shrapnel = [(18, 5), (19, 4), (13, 7), (12, 6), (22, 10), (9, 8)]
    for sx, sy in shrapnel:
        p4[sx, sy] = WHITE
    apply_ink_outline(im4)
    im4.save(os.path.join(icons_dir, "icon_popped-rivets.png"))
    print("  Saved icon_popped-rivets.png")

    # 5. icon_meltdown-core.png
    im5 = Image.new("RGBA", (32, 32), TRANS)
    p5 = im5.load()
    # Diagonal hexagonal control rod (angled from (8, 24) to (23, 7))
    for t in range(24):
        cx = int(8 + t * (15.0 / 23.0))
        cy = int(24 - t * (17.0 / 23.0))
        for w in range(-4, 5):
            px = cx + w
            py = cy + w
            if 0 <= px < 32 and 0 <= py < 32:
                # Graphite outer casing vs inner fissile core
                if abs(w) == 4:
                    p5[px, py] = STEEL_DEEP
                elif abs(w) == 3:
                    p5[px, py] = STEEL_DRK
                elif abs(w) == 2:
                    p5[px, py] = RAD_DRK if (t + w) % 2 == 0 else STEEL_MID
                elif abs(w) == 1:
                    p5[px, py] = RAD_MID if t % 2 == 0 else RAD_BRT
                else:
                    # Core supercritical fission seam
                    p5[px, py] = WHITE if 6 <= t <= 18 else RAD_HI
    # Supercritical fracture fissure venting radiation plasma
    fissures = [
        (13, 17), (14, 17), (14, 16), (15, 16), (15, 15), (16, 15), (16, 14), (17, 14),
        (12, 18), (11, 19), (17, 13), (18, 12), (19, 11)
    ]
    for fx, fy in fissures:
        p5[fx, fy] = WHITE
    # Containment rings / collars (BRASS & STEEL)
    collars = [
        # Lower collar
        [(10, 20), (11, 21), (12, 22), (13, 23), (9, 21), (10, 22), (11, 23), (12, 24)],
        # Upper collar
        [(18, 11), (19, 12), (20, 13), (21, 14), (19, 10), (20, 11), (21, 12), (22, 13)]
    ]
    for ring in collars:
        for rx, ry in ring:
            p5[rx, ry] = BRASS_HI if (rx + ry) % 2 == 0 else BRASS_MID
    # Venting nuclear ionization steam & plasma flares
    plasma_flares = [
        (15, 13), (14, 13), (13, 12), (12, 12), (11, 11),
        (16, 17), (17, 18), (18, 18), (19, 19), (20, 19),
        (15, 11), (14, 10), (17, 20), (18, 21)
    ]
    for px, py in plasma_flares:
        p5[px, py] = RAD_BRT if (px + py) % 2 == 0 else RAD_HI
    apply_ink_outline(im5)
    im5.save(os.path.join(icons_dir, "icon_meltdown-core.png"))
    print("  Saved icon_meltdown-core.png")

    # 6. icon_quake-boots.png (Heavy pneumatic pile-driver diving boot - ZERO DANGER YELLOW)
    im6 = Image.new("RGBA", (32, 32), TRANS)
    p6 = im6.load()
    # Upper leg & pneumatic collar (x: 9..20, y: 4..10)
    for y in range(4, 11):
        for x in range(9, 21):
            if y == 4:
                p6[x, y] = BRASS_HI if 12 <= x <= 17 else BRASS_MID
            elif y == 5:
                p6[x, y] = BRASS_MID if (x % 2 == 0) else BRASS_HI
            elif x in (9, 10):
                p6[x, y] = STEEL_HI if y % 2 == 0 else STEEL_LGT
            elif x in (11, 12, 13, 14):
                p6[x, y] = STEEL_MID if (x + y) % 2 == 0 else STEEL_LGT
            elif x in (15, 16, 17):
                p6[x, y] = STEEL_MID
            else:
                p6[x, y] = STEEL_DRK
    # Dual hydraulic cylinder pistons on heel (x: 7..13, y: 11..21)
    for y in range(11, 22):
        for x in range(7, 14):
            if x in (7, 8):
                p6[x, y] = BRASS_HI if y % 2 == 0 else BRASS_MID
            elif x in (9, 10):
                p6[x, y] = STEEL_HI if (x + y) % 2 == 0 else STEEL_LGT
            elif x in (11, 12):
                p6[x, y] = STEEL_MID
            else:
                p6[x, y] = STEEL_DRK
    # Reinforced titanium boot foot bed & chunky sole (x: 8..27, y: 15..26)
    for y in range(15, 27):
        for x in range(8, 28):
            if x >= 24 and y <= 17:
                continue
            if x >= 26 and y <= 19:
                continue
            if y == 15:
                p6[x, y] = STEEL_HI if 14 <= x <= 22 else STEEL_LGT
            elif y in (16, 17, 18):
                p6[x, y] = STEEL_LGT if 18 <= x <= 25 else STEEL_MID
            elif y in (19, 20, 21):
                p6[x, y] = STEEL_MID if 10 <= x <= 23 else STEEL_DRK
            elif y in (22, 23, 24):
                p6[x, y] = STEEL_DRK if 8 <= x <= 25 else STEEL_DEEP
            else:
                p6[x, y] = STEEL_DEEP
    # Heavy hydraulic tread lugs
    for tx in (8, 9, 12, 13, 16, 17, 20, 21, 24, 25):
        p6[tx, 26] = STEEL_HI
        p6[tx, 27] = STEEL_DRK
    # Concussive deck impact fractures (Kinetic steel, white fracture seams, bone dust)
    floor_cracks = [
        (3, 29), (4, 28), (5, 28), (6, 27), (7, 27),
        (10, 28), (11, 29), (14, 28), (15, 29), (18, 28), (19, 29),
        (23, 27), (24, 28), (25, 28), (26, 29), (27, 29), (28, 30)
    ]
    for fx, fy in floor_cracks:
        p6[fx, fy] = WHITE
        if fy < 31:
            p6[fx, fy + 1] = STEEL_HI
    # Billowing concussive dust shockwave plumes
    for dx, dy in [(3, 25), (4, 24), (4, 25), (5, 23), (5, 24), (6, 24),
                   (25, 24), (26, 23), (26, 24), (27, 23), (27, 24), (28, 24)]:
        p6[dx, dy] = DUST_LGT if dy % 2 == 0 else DUST_MID
    # Hydraulic exhaust vents
    for ex, ey in [(10, 8), (9, 7), (8, 7), (7, 6)]:
        p6[ex, ey] = WHITE if ey % 2 == 0 else STEEL_HI
    apply_ink_outline(im6)
    im6.save(os.path.join(icons_dir, "icon_quake-boots.png"))
    print("  Saved icon_quake-boots.png")

craft_all_icons()

def craft_all_hero_pieces():
    print("Crafting 6 Diver Paper-Doll Hero Pieces (64x64, 2 frames)...")
    hero_dir = os.path.join(ROOT_ASSETS, "hero")
    os.makedirs(hero_dir, exist_ok=True)

    # 1. hero/piece_barnacle-boots.png (slot legs, anchor [32, 53], 2 frames -> 128x64)
    im_bb = Image.new("RGBA", (128, 64), TRANS)
    p_bb = im_bb.load()
    for fr in range(2):
        ox = fr * 64
        # Left boot barnacles (x: 25..29, y: 50..57)
        left_pts = [
            (25, 51, VIO_HI), (26, 51, WHITE), (27, 51, VIO_BRT), (25, 52, VIO_BRT), (26, 52, VIO_MID),
            (27, 52, VIO_DRK), (26, 53, VIO_MID), (27, 53, VIO_DRK), (25, 54, VIO_HI), (26, 54, WHITE),
            (25, 55, VIO_BRT), (26, 55, VIO_MID), (25, 56, RUP_BRT if fr == 1 else RUP_MID)
        ]
        # Right boot barnacles (x: 35..39, y: 50..57)
        right_pts = [
            (36, 51, VIO_HI), (37, 51, WHITE), (38, 51, VIO_BRT), (36, 52, VIO_BRT), (37, 52, VIO_MID),
            (38, 52, VIO_DRK), (37, 53, VIO_MID), (38, 53, VIO_DRK), (36, 54, VIO_HI), (37, 54, WHITE),
            (37, 55, VIO_BRT), (38, 55, VIO_MID), (38, 56, RUP_BRT if fr == 0 else RUP_MID)
        ]
        # Small rupture drip between boots
        drip_y = 57 if fr == 0 else 58
        for pt_x, pt_y, col in left_pts + right_pts:
            shift_y = 1 if (fr == 1 and pt_x >= 35) else 0
            p_bb[ox + pt_x, pt_y + shift_y] = col
        p_bb[ox + 26, drip_y] = RUP_BRT
    apply_ink_outline(im_bb)
    im_bb.save(os.path.join(hero_dir, "piece_barnacle-boots.png"))
    print("  Saved hero/piece_barnacle-boots.png")

    # 2. hero/piece_quake-boots.png (slot legs, anchor [32, 53], 2 frames -> 128x64)
    im_qb = Image.new("RGBA", (128, 64), TRANS)
    p_qb = im_qb.load()
    for fr in range(2):
        ox = fr * 64
        # Left boot pneumatic piston (x: 23..26, y: 48..56)
        # Right boot pneumatic piston (x: 38..41, y: 48..56)
        comp = 1 if fr == 1 else 0
        for px_base in (23, 38):
            for y in range(48, 57):
                if y in (48, 49):
                    # Brass mounting clamp
                    p_qb[ox + px_base, y] = BRASS_HI
                    p_qb[ox + px_base + 1, y] = BRASS_MID
                    p_qb[ox + px_base + 2, y] = BRASS_DRK
                elif y < 53 + comp:
                    # Polished steel piston rod
                    p_qb[ox + px_base + 1, y] = STEEL_HI if y % 2 == 0 else STEEL_LGT
                else:
                    # Lower hydraulic cylinder housing
                    p_qb[ox + px_base, y] = STEEL_LGT
                    p_qb[ox + px_base + 1, y] = STEEL_MID
                    p_qb[ox + px_base + 2, y] = STEEL_DRK
        # Frame 1: steam exhaust puffs from pressure vents
        if fr == 1:
            p_qb[ox + 22, 49] = WHITE
            p_qb[ox + 21, 48] = STEEL_HI
            p_qb[ox + 42, 49] = WHITE
            p_qb[ox + 43, 48] = STEEL_HI
    apply_ink_outline(im_qb)
    im_qb.save(os.path.join(hero_dir, "piece_quake-boots.png"))
    print("  Saved hero/piece_quake-boots.png")

    # 3. hero/piece_toxic-drool.png (slot helmet, anchor [32, 18], 2 frames -> 128x64)
    im_td = Image.new("RGBA", (128, 64), TRANS)
    p_td = im_td.load()
    for fr in range(2):
        ox = fr * 64
        # Respirator canister clamped to helmet right side (x: 37..43, y: 16..23)
        for y in range(16, 24):
            for x in range(37, 44):
                if y in (16, 23):
                    p_td[ox + x, y] = BRASS_HI if x == 39 else BRASS_MID
                elif x in (37, 43):
                    p_td[ox + x, y] = BRASS_DRK
                else:
                    # Glass sight tube with glowing toxic green fluid
                    if y == 17:
                        p_td[ox + x, y] = STEEL_HI if x == 39 else STEEL_LGT
                    elif y in (18, 19, 20, 21):
                        bubble_y = 19 if fr == 0 else 18
                        if x == 40 and y == bubble_y:
                            p_td[ox + x, y] = RAD_HI
                        else:
                            p_td[ox + x, y] = RAD_BRT if x <= 40 else RAD_MID
                    else:
                        p_td[ox + x, y] = RAD_DRK
        # Coiled flex tube leading into diver collar
        tube_pts = [(36, 20), (35, 21), (34, 21), (33, 22)]
        for tx, ty in tube_pts:
            p_td[ox + tx, ty] = BRASS_MID if (tx + ty) % 2 == 0 else BRASS_DRK
    apply_ink_outline(im_td)
    im_td.save(os.path.join(hero_dir, "piece_toxic-drool.png"))
    print("  Saved hero/piece_toxic-drool.png")

    # 4. hero/piece_plague-pustule.png (slot back, anchor [32, 30], 2 frames -> 128x64)
    im_pp = Image.new("RGBA", (128, 64), TRANS)
    p_pp = im_pp.load()
    for fr in range(2):
        ox = fr * 64
        # Specimen incubator mounted alongside tank (x: 19..25, y: 23..32)
        pulse = 1 if fr == 1 else 0
        for y in range(23, 33):
            for x in range(19, 26):
                if y in (23, 32) or x in (19, 25):
                    p_pp[ox + x, y] = BRASS_MID if y % 2 == 0 else BRASS_DRK
                else:
                    # Pulsing viral cyst
                    d = math.hypot(x - 22, y - 27.5)
                    if d <= 2.8:
                        if pulse and d <= 1.2:
                            p_pp[ox + x, y] = RAD_HI
                        elif d <= 1.5:
                            p_pp[ox + x, y] = RAD_BRT
                        else:
                            p_pp[ox + x, y] = VIO_BRT if (x + y) % 2 == 0 else VIO_MID
        # Tiny spore motes venting
        spore_y = 21 if fr == 0 else 20
        p_pp[ox + 22, spore_y] = RAD_BRT
        if fr == 1:
            p_pp[ox + 21, spore_y - 2] = VIO_HI
    apply_ink_outline(im_pp)
    im_pp.save(os.path.join(hero_dir, "piece_plague-pustule.png"))
    print("  Saved hero/piece_plague-pustule.png")

    # 5. hero/piece_popped-rivets.png (slot armL, anchor [23, 33], 2 frames -> 128x64)
    im_pr = Image.new("RGBA", (128, 64), TRANS)
    p_pr = im_pr.load()
    for fr in range(2):
        ox = fr * 64
        # Bolted submarine hull vambrace buckler on left forearm (x: 18..26, y: 28..37)
        for y in range(28, 38):
            for x in range(18, 27):
                if x == 18 or y == 28:
                    p_pr[ox + x, y] = STEEL_HI if (x + y) % 2 == 0 else STEEL_LGT
                elif x == 26 or y == 37:
                    p_pr[ox + x, y] = STEEL_DEEP
                else:
                    p_pr[ox + x, y] = STEEL_MID
        # Two prominent brass rivets + one blown-out sheared rivet socket
        p_pr[ox + 20, 30] = BRASS_HI; p_pr[ox + 21, 30] = BRASS_MID
        p_pr[ox + 20, 35] = BRASS_HI; p_pr[ox + 21, 35] = BRASS_MID
        # Blown-out rivet socket at (24, 32)
        p_pr[ox + 24, 32] = STEEL_DEEP
        p_pr[ox + 25, 32] = STEEL_DEEP
        # Kinetic spark at sheared socket on frame 1
        if fr == 1:
            p_pr[ox + 24, 31] = WHITE
            p_pr[ox + 26, 32] = PLA_BRT
    apply_ink_outline(im_pr)
    im_pr.save(os.path.join(hero_dir, "piece_popped-rivets.png"))
    print("  Saved hero/piece_popped-rivets.png")

    # 6. hero/piece_meltdown-core.png (slot aura, anchor [32, 33], 2 frames -> 128x64)
    im_mc = Image.new("RGBA", (128, 64), TRANS)
    p_mc = im_mc.load()
    for fr in range(2):
        ox = fr * 64
        # Orbiting ionizing radiation sparks around torso (radius ~15..20)
        base_angles = [0, math.pi / 2, math.pi, 3 * math.pi / 2]
        rot = (math.pi / 4) * fr
        for a in base_angles:
            ang = a + rot
            sx = int(32 + math.cos(ang) * 16)
            sy = int(33 + math.sin(ang) * 15)
            if 0 <= sx < 64 and 0 <= sy < 64:
                p_mc[ox + sx, sy] = WHITE
                if 0 <= sx + 1 < 64:
                    p_mc[ox + sx + 1, sy] = RAD_BRT
                if 0 <= sy + 1 < 64:
                    p_mc[ox + sx, sy + 1] = RAD_MID
        # Subtle radioactive thermal chest vent
        p_mc[ox + 31, 30] = RAD_HI if fr == 1 else RAD_BRT
        p_mc[ox + 32, 30] = RAD_HI if fr == 0 else RAD_BRT
    apply_ink_outline(im_mc)
    im_mc.save(os.path.join(hero_dir, "piece_meltdown-core.png"))
    print("  Saved hero/piece_meltdown-core.png")

craft_all_hero_pieces()

def craft_all_vfx():
    print("Crafting 5 In-World VFX Sprites...")
    fx_dir = os.path.join(ROOT_ASSETS, "fx")
    os.makedirs(fx_dir, exist_ok=True)

    # 1. fx/fx_quake_slam.png (96x96, 6 frames @ 12 fps, anchor [48, 48] -> 576x96)
    im_qs = Image.new("RGBA", (576, 96), TRANS)
    p_qs = im_qs.load()
    for fr in range(6):
        ox = fr * 96
        cx, cy = 48, 48
        # Radial shock expansion factor
        radii = [10, 20, 30, 38, 44, 46]
        r = radii[fr]
        
        # Concussive impact flash at center
        if fr == 0:
            for y in range(40, 57):
                for x in range(40, 57):
                    d = math.hypot(x - cx, y - cy)
                    if d <= 6:
                        p_qs[ox + x, y] = WHITE
                    elif d <= 10:
                        p_qs[ox + x, y] = STEEL_HI if (x + y) % 2 == 0 else STEEL_LGT
        # Jagged floor fracture arms radiating outward
        num_arms = 8
        arm_angles = [i * (2 * math.pi / num_arms) + 0.2 * math.sin(i * 2) for i in range(num_arms)]
        for a in arm_angles:
            for step in range(4, int(r * 0.95)):
                # Jitter crack path
                jx = int(cx + math.cos(a) * step + 1.2 * math.sin(step * 3))
                jy = int(cy + math.sin(a) * step + 1.2 * math.cos(step * 3))
                if 0 <= jx < 96 and 0 <= jy < 96:
                    if fr in (0, 1):
                        p_qs[ox + jx, jy] = WHITE if step < 12 else STEEL_HI
                    elif fr in (2, 3):
                        p_qs[ox + jx, jy] = STEEL_HI if step % 2 == 0 else STEEL_LGT
                    else:
                        p_qs[ox + jx, jy] = DUST_MID if (jx + jy) % 2 == 0 else DUST_DRK

        # Expanding concussive shock ring with solid 3-4px band of fractured deck plates & dust
        if fr >= 1:
            ring_r = r
            half_w = 2 if fr in (1, 2) else (3 if fr == 3 else 2)
            num_pts = int(ring_r * 12.0)
            for i in range(num_pts):
                ang = i * (2 * math.pi / num_pts)
                dist_base = ring_r + 2.0 * math.sin(i * 3 + fr * 2.5)
                for dr in range(-half_w, half_w + 1):
                    dist = dist_base + dr
                    px = int(cx + math.cos(ang) * dist)
                    py = int(cy + math.sin(ang) * dist)
                    if 0 <= px < 96 and 0 <= py < 96:
                        if fr in (1, 2):
                            if dr == 0:
                                p_qs[ox + px, py] = WHITE if (i + dr) % 4 == 0 else STEEL_HI
                            elif abs(dr) == 1:
                                p_qs[ox + px, py] = STEEL_HI if (i + dr) % 2 == 0 else STEEL_LGT
                            else:
                                p_qs[ox + px, py] = DUST_LGT
                        elif fr == 3:
                            if dr == 0:
                                p_qs[ox + px, py] = STEEL_HI if i % 3 == 0 else DUST_LGT
                            else:
                                p_qs[ox + px, py] = DUST_LGT if (i + dr) % 2 == 0 else DUST_MID
                        elif fr == 4:
                            if (i + dr) % 2 == 0:
                                p_qs[ox + px, py] = DUST_MID if abs(dr) <= 1 else DUST_DRK
                        else:
                            if (i + dr) % 4 == 0:
                                p_qs[ox + px, py] = DUST_DRK

        # Flying metallic shrapnel chunks tumbling in air
        if fr in (1, 2, 3, 4):
            shrapnel_count = 12
            for s in range(shrapnel_count):
                sa = s * (2 * math.pi / shrapnel_count) + 0.4 * s
                sdist = (r * 0.7) + (fr * 4) + (s % 5)
                sx = int(cx + math.cos(sa) * sdist)
                sy = int(cy + math.sin(sa) * sdist)
                if 0 <= sx < 96 and 0 <= sy < 96:
                    p_qs[ox + sx, sy] = STEEL_HI if fr <= 2 else DUST_LGT
                    if 0 <= sx + 1 < 96:
                        p_qs[ox + sx + 1, sy] = STEEL_MID if fr <= 2 else DUST_DRK

    apply_ink_outline(im_qs)
    im_qs.save(os.path.join(fx_dir, "fx_quake_slam.png"))
    print("  Saved fx/fx_quake_slam.png")

    # 2. fx/fx_barnacle_scrape.png (48x48, 4 frames @ 15 fps, anchor [24, 24] -> 192x48)
    im_bs = Image.new("RGBA", (192, 48), TRANS)
    p_bs = im_bs.load()
    for fr in range(4):
        ox = fr * 48
        cx, cy = 24, 24
        if fr == 0:
            # Impact point contact flash & dense friction sparks
            for y in range(21, 28):
                for x in range(21, 28):
                    if math.hypot(x - cx, y - cy) <= 3:
                        p_bs[ox + x, y] = WHITE
            # Friction sparks spraying outward
            spk = [(20, 20), (28, 21), (22, 27), (26, 26), (19, 23), (29, 24), (24, 18), (25, 29)]
            for sx, sy in spk:
                p_bs[ox + sx, sy] = PLA_BRT if (sx + sy) % 2 == 0 else PLA_HI
        elif fr == 1:
            # Sweeping razor rupture crescent slash arc
            for deg in range(-60, 75, 2):
                rad = math.radians(deg)
                dist = 14 + 1.2 * math.sin(deg * 0.1)
                px = int(cx + math.cos(rad) * dist)
                py = int(cy + math.sin(rad) * dist)
                if 0 <= px < 48 and 0 <= py < 48:
                    p_bs[ox + px, py] = RUP_BRT if abs(deg) < 30 else RUP_MID
                    if 0 <= px - 1 < 48:
                        p_bs[ox + px - 1, py] = WHITE if abs(deg) < 20 else RUP_HI
            # Ejected sharp barnacle shell chips
            chips = [(18, 14, VIO_HI), (16, 26, VIO_BRT), (30, 16, VIO_MID), (32, 28, WHITE)]
            for cx_pt, cy_pt, col in chips:
                p_bs[ox + cx_pt, cy_pt] = col
        elif fr == 2:
            # Rupture crescent breaking up into dripping droplets & shell debris
            for deg in range(-50, 65, 4):
                rad = math.radians(deg)
                dist = 18 + (deg % 5) * 0.5
                px = int(cx + math.cos(rad) * dist)
                py = int(cy + math.sin(rad) * dist)
                if 0 <= px < 48 and 0 <= py < 48:
                    p_bs[ox + px, py] = RUP_BRT if deg % 3 == 0 else RUP_MID
            # Scattered blood drops
            drops = [(14, 16), (12, 28), (34, 18), (36, 30), (24, 34)]
            for dx, dy in drops:
                p_bs[ox + dx, dy] = RUP_MID
        else:
            # Dissipating crimson mist & fading spark motes
            faint = [(12, 14), (36, 16), (22, 36), (16, 32), (32, 34), (24, 14)]
            for fx_pt, fy_pt in faint:
                p_bs[ox + fx_pt, fy_pt] = RUP_DRK if (fx_pt + fy_pt) % 2 == 0 else VIO_DEEP

    apply_ink_outline(im_bs)
    im_bs.save(os.path.join(fx_dir, "fx_barnacle_scrape.png"))
    print("  Saved fx/fx_barnacle_scrape.png")

    # 3. fx/fx_toxic_drool.png (48x48, 6 frames @ 10 fps, anchor [24, 24] -> 288x48)
    im_td = Image.new("RGBA", (288, 48), TRANS)
    p_td = im_td.load()
    for fr in range(6):
        ox = fr * 48
        cx, cy = 24, 24
        # Spreading radioactive acid pool
        r = [6, 10, 14, 16, 15, 12][fr]
        for y in range(cy - r, cy + r + 1):
            for x in range(cx - r, cx + r + 1):
                d = math.hypot((x - cx) * 1.2, y - cy)
                if d <= r:
                    if d > r - 1.5:
                        p_td[ox + x, y] = RAD_DRK
                    elif d > r - 3:
                        p_td[ox + x, y] = RAD_MID if (x + y) % 2 == 0 else RAD_BRT
                    else:
                        p_td[ox + x, y] = RAD_BRT if (x + y) % 3 != 0 else RAD_HI
        # Boiling bubbles on puddle surface
        bubble_seeds = [
            [(24, 23, 2), (22, 25, 1)],
            [(23, 22, 2), (26, 24, 2), (20, 25, 2)],
            [(21, 21, 3), (25, 22, 3), (24, 26, 2), (27, 25, 2)],
            [(22, 20, 2), (26, 21, 3), (20, 24, 2), (25, 26, 2)],
            [(23, 22, 2), (25, 24, 2), (21, 25, 1)],
            [(24, 23, 1), (22, 24, 1)]
        ][fr]
        for bx, by, br in bubble_seeds:
            for dy in range(-br, br + 1):
                for dx in range(-br, br + 1):
                    if math.hypot(dx, dy) <= br:
                        p_td[ox + bx + dx, by + dy] = RAD_HI if (dx == -1 and dy == -1) else WHITE

        # Rising acidic vapor puffs
        if fr in (2, 3, 4):
            v_offset = (fr - 2) * 3
            vapors = [(22, 16 - v_offset), (25, 15 - v_offset), (20, 18 - v_offset), (27, 17 - v_offset)]
            for vx, vy in vapors:
                if 0 <= vy < 48:
                    p_td[ox + vx, vy] = RAD_BRT if vy % 2 == 0 else RAD_HI

    apply_ink_outline(im_td)
    im_td.save(os.path.join(fx_dir, "fx_toxic_drool.png"))
    print("  Saved fx/fx_toxic_drool.png")

    # 4. fx/fx_plague_burst.png (48x48, 6 frames @ 12 fps, anchor [24, 24] -> 288x48)
    im_pb = Image.new("RGBA", (288, 48), TRANS)
    p_pb = im_pb.load()
    for fr in range(6):
        ox = fr * 48
        cx, cy = 24, 24
        if fr == 0:
            # Core cyst rupture flash
            for y in range(20, 29):
                for x in range(20, 29):
                    if math.hypot(x - cx, y - cy) <= 4:
                        p_pb[ox + x, y] = WHITE
                    elif math.hypot(x - cx, y - cy) <= 6:
                        p_pb[ox + x, y] = RAD_HI
        else:
            # Expanding viral spore shock ring
            burst_r = [0, 8, 14, 19, 22, 24][fr]
            num_spores = int(burst_r * 4.5)
            for i in range(num_spores):
                ang = i * (2 * math.pi / num_spores)
                sdist = burst_r + (i % 3) * 1.2
                sx = int(cx + math.cos(ang) * sdist)
                sy = int(cy + math.sin(ang) * sdist)
                if 0 <= sx < 48 and 0 <= sy < 48:
                    if fr in (1, 2):
                        p_pb[ox + sx, sy] = RAD_BRT if i % 2 == 0 else VIO_BRT
                    elif fr == 3:
                        p_pb[ox + sx, sy] = VIO_BRT if i % 2 == 0 else VIO_MID
                    elif fr == 4:
                        if i % 2 == 0:
                            p_pb[ox + sx, sy] = VIO_MID
                    else:
                        if i % 3 == 0:
                            p_pb[ox + sx, sy] = VIO_DRK
            # Nanite filament sparks
            if fr in (1, 2, 3):
                filaments = [(cx + int(burst_r * 0.7 * math.cos(k)), cy + int(burst_r * 0.7 * math.sin(k))) for k in (0.8, 2.1, 3.5, 4.8)]
                for fx_pt, fy_pt in filaments:
                    if 0 <= fx_pt < 48 and 0 <= fy_pt < 48:
                        p_pb[ox + fx_pt, fy_pt] = VIO_HI

    apply_ink_outline(im_pb)
    im_pb.save(os.path.join(fx_dir, "fx_plague_burst.png"))
    print("  Saved fx/fx_plague_burst.png")

    # 5. fx/fx_popped_rivets.png (48x48, 5 frames @ 16 fps, anchor [24, 24] -> 240x48)
    im_pr = Image.new("RGBA", (240, 48), TRANS)
    p_pr = im_pr.load()
    angles = [math.radians(-40), math.radians(80), math.radians(200)]
    for fr in range(5):
        ox = fr * 48
        cx, cy = 24, 24
        if fr == 0:
            # Muzzle blowout center flash
            for y in range(21, 28):
                for x in range(21, 28):
                    if math.hypot(x - cx, y - cy) <= 3:
                        p_pr[ox + x, y] = WHITE
                    elif math.hypot(x - cx, y - cy) <= 5:
                        p_pr[ox + x, y] = PLA_BRT
        else:
            # 3 heavy brass rivets flying outward with cavitation streaks
            dist = [0, 6, 12, 17, 21][fr]
            for a in angles:
                rx = int(cx + math.cos(a) * dist)
                ry = int(cy + math.sin(a) * dist)
                # Rivet head (2x2)
                if 0 <= rx < 47 and 0 <= ry < 47:
                    p_pr[ox + rx, ry] = BRASS_HI if fr <= 2 else BRASS_MID
                    p_pr[ox + rx + 1, ry] = WHITE if fr <= 2 else BRASS_HI
                    p_pr[ox + rx, ry + 1] = BRASS_MID if fr <= 2 else BRASS_DRK
                    p_pr[ox + rx + 1, ry + 1] = BRASS_DRK
                # Trailing white cavitation streak
                for s in range(1, 5):
                    tx = int(cx + math.cos(a) * max(0, dist - s * 2))
                    ty = int(cy + math.sin(a) * max(0, dist - s * 2))
                    if 0 <= tx < 48 and 0 <= ty < 48:
                        if fr <= 2:
                            p_pr[ox + tx, ty] = WHITE if s <= 2 else PLA_BRT
                        else:
                            p_pr[ox + tx, ty] = STEEL_HI if s <= 2 else STEEL_LGT
            # Flying shrapnel sparks
            if fr in (1, 2):
                shrapnel = [(cx + 4, cy - 5), (cx - 5, cy + 3), (cx + 2, cy + 6), (cx - 3, cy - 4)]
                for sx, sy in shrapnel:
                    p_pr[ox + sx, sy] = WHITE

    apply_ink_outline(im_pr)
    im_pr.save(os.path.join(fx_dir, "fx_popped_rivets.png"))
    print("  Saved fx/fx_popped_rivets.png")

craft_all_vfx()
print("\nAll Batch 5 Sprites Crafted Successfully!")
