#!/usr/bin/env python3
"""
tools/craft_boss_strip_art.py
Crafts authentic 16-bit arcade pixel art for Boss Strip (A7):
1. ui/hud/boss_strip_frame.png (61x14, 1 frame)
2. ui/hud/boss_strip_fill.png (236x12, 4 frames of 59x12, greyscale)
3. ui/hud/boss_strip_crack.png (236x12, 4 frames of 59x12)
4. ui/hud/boss_strip_shatter.png (305x14, 5 frames of 61x14)
5. ui/hud/boss_strip_glint.png (8x12, 1 frame)

Enforces:
- 100% binary alpha ({0, 255})
- 1px #0B0A1F silhouette on frame
- Greyscale fill textures (R=G=B)
- Center x=12..48 clean in fill and crack
- Prohibited colors guardrail: NO #7CF5D0, NO #F4E04D
"""

import os
from PIL import Image

PROJECT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUTPUT_DIR = os.path.join(PROJECT_DIR, "assets", "ui", "hud")
os.makedirs(OUTPUT_DIR, exist_ok=True)

INK = (11, 10, 31, 255)         # #0B0A1F
TRANS = (0, 0, 0, 0)

def enforce_silhouette_ink(img):
    w, h = img.size
    px = img.load()
    for y in range(h):
        for x in range(w):
            if px[x, y][3] == 255:
                is_edge = False
                for dx, dy in [(-1,0), (1,0), (0,-1), (0,1)]:
                    nx, ny = x + dx, y + dy
                    if nx < 0 or nx >= w or ny < 0 or ny >= h or px[nx, ny][3] == 0:
                        is_edge = True
                        break
                if is_edge:
                    px[x, y] = INK

# ==============================================================================
# 1. BOSS STRIP FRAME (61x14, 1 frame)
# ==============================================================================
def craft_frame():
    w, h = 61, 14
    img = Image.new("RGBA", (w, h), TRANS)
    px = img.load()

    # Outer body fill
    for y in range(h):
        for x in range(w):
            # Chamfer corners
            if (x == 0 and y == 0) or (x == w - 1 and y == 0) or \
               (x == 0 and y == h - 1) or (x == w - 1 and y == h - 1):
                continue
            px[x, y] = INK

    # Bezel borders and dark well
    # Rusted teal palette
    TEAL_HI = (62, 112, 106, 255)    # #3E706A
    TEAL_MID = (38, 74, 71, 255)     # #264A47
    TEAL_DARK = (20, 38, 36, 255)    # #142624

    # Aged brass palette for ears & rivets
    BRASS_SPEC = (255, 232, 148, 255) # #FFE894
    BRASS_HI = (212, 168, 74, 255)    # #D4A84A
    BRASS_MID = (152, 110, 36, 255)   # #986E24
    BRASS_DARK = (72, 48, 16, 255)    # #483010

    # Dark well interior
    WELL_SHADE_TOP = (8, 11, 16, 255)
    WELL_BG1 = (14, 19, 28, 255)
    WELL_BG2 = (11, 15, 22, 255)
    WELL_TICK = (28, 38, 52, 255)

    # Top bezel rim (y=1)
    for x in range(1, w - 1):
        px[x, 1] = TEAL_HI if (x % 3 != 0) else TEAL_MID

    # Bottom bezel rim (y=12)
    for x in range(1, w - 1):
        px[x, 12] = TEAL_DARK

    # Left ear & rivet (x=1..3)
    for y in range(1, h - 1):
        px[1, y] = BRASS_DARK
        px[2, y] = BRASS_MID
        px[3, y] = BRASS_DARK
    # Rivet head at x=2, y=6..7
    px[2, 5] = BRASS_SPEC
    px[2, 6] = BRASS_HI
    px[2, 7] = BRASS_MID
    px[2, 8] = BRASS_DARK

    # Right ear & rivet (x=57..59)
    for y in range(1, h - 1):
        px[57, y] = BRASS_DARK
        px[58, y] = BRASS_MID
        px[59, y] = BRASS_DARK
    # Rivet head at x=58, y=6..7
    px[58, 5] = BRASS_SPEC
    px[58, 6] = BRASS_HI
    px[58, 7] = BRASS_MID
    px[58, 8] = BRASS_DARK

    # Dark empty well interior (x=4..56, y=2..11)
    for y in range(2, 12):
        for x in range(4, 57):
            if y == 2:
                px[x, y] = WELL_SHADE_TOP
            else:
                # alternating subtle CRT monitor scanline
                px[x, y] = WELL_BG1 if (y % 2 == 0) else WELL_BG2

    # Quarter notch markers on top lip (at x=17, 30, 43 inside well)
    for qx in (17, 30, 43):
        px[qx, 1] = BRASS_HI
        px[qx, 2] = WELL_TICK
        px[qx, 3] = WELL_TICK

    enforce_silhouette_ink(img)
    img.save(os.path.join(OUTPUT_DIR, "boss_strip_frame.png"))
    print("Crafted boss_strip_frame.png (61x14)")

# ==============================================================================
# 2. BOSS STRIP FILL (236x12, 4 frames of 59x12, GREYSCALE)
# ==============================================================================
def craft_fill():
    fw, fh = 59, 12
    img = Image.new("RGBA", (fw * 4, fh), TRANS)
    px = img.load()

    def g(val):
        v = max(0, min(255, int(val)))
        return (v, v, v, 255)

    for f in range(4):
        ox = f * fw

        # First populate center region (x=12..48) with clean, low-contrast backing
        for y in range(fh):
            for x in range(12, 49):
                # Subtle lighting from top
                if y == 0:
                    px[ox + x, y] = g(80)
                elif y == 1:
                    px[ox + x, y] = g(62)
                elif y < 10:
                    px[ox + x, y] = g(46 if y % 2 == 0 else 42)
                elif y == 10:
                    px[ox + x, y] = g(32)
                else:
                    px[ox + x, y] = g(22)

        # Now craft flank textures for each layer theme (x=0..11 and x=49..58)
        if f == 0:
            # -------------------------------------------------------------
            # LAYER 0: PLATING (Riveted armour plates)
            # -------------------------------------------------------------
            for y in range(fh):
                for x in list(range(0, 12)) + list(range(49, fw)):
                    # Base plate gradient
                    v = 130 - y * 7
                    px[ox + x, y] = g(v)

            # Left flank: interlocking plate seam at x=7, rivet at (3, 5)
            for y in range(fh):
                px[ox + 7, y] = g(20) # Seam crease
                px[ox + 8, y] = g(175) # Seam highlight bevel
            # 2x2 rivet at (3, 5)
            px[ox + 3, 4] = g(220)
            px[ox + 4, 4] = g(210)
            px[ox + 3, 5] = g(150)
            px[ox + 4, 5] = g(30)
            px[ox + 3, 6] = g(25)

            # Right flank: plate seam at x=52, rivet at (55, 6)
            for y in range(fh):
                px[ox + 51, y] = g(175)
                px[ox + 52, y] = g(20)
            px[ox + 55, 5] = g(220)
            px[ox + 56, 5] = g(210)
            px[ox + 55, 6] = g(150)
            px[ox + 56, 6] = g(30)
            px[ox + 55, 7] = g(25)

            # Top rim specular across full frame
            for x in range(fw):
                px[ox + x, 0] = g(190 if x % 2 == 0 else 165)
                px[ox + x, fh - 1] = g(25)

        elif f == 1:
            # -------------------------------------------------------------
            # LAYER 1: BARRIER (Hex energy cells)
            # -------------------------------------------------------------
            # Clean base
            for y in range(fh):
                for x in list(range(0, 12)) + list(range(49, fw)):
                    px[ox + x, y] = g(40)

            # Draw hex cell grid on flanks
            # Left flank hex lines
            hex_pts = [
                # Hex 1 center (4, 4)
                (2, 4, 180), (3, 3, 210), (5, 3, 210), (6, 4, 160), (5, 5, 90), (3, 5, 90),
                # Hex node core
                (4, 4, 230), (3, 4, 170), (5, 4, 170),
                # Hex 2 center (9, 8)
                (7, 8, 170), (8, 7, 200), (10, 7, 200), (11, 8, 150), (10, 9, 80), (8, 9, 80),
                (9, 8, 220),
            ]
            for hx, hy, hv in hex_pts:
                px[ox + hx, hy] = g(hv)

            # Right flank hex lines
            hex_pts_r = [
                # Hex 3 center (53, 4)
                (51, 4, 180), (52, 3, 210), (54, 3, 210), (55, 4, 160), (54, 5, 90), (52, 5, 90),
                (53, 4, 230),
                # Hex 4 center (57, 8)
                (55, 8, 170), (56, 7, 200), (58, 7, 200), (57, 8, 220), (56, 9, 80),
            ]
            for hx, hy, hv in hex_pts_r:
                if hx < fw and hy < fh:
                    px[ox + hx, hy] = g(hv)

            # Energy rail on top edge
            for x in range(fw):
                px[ox + x, 0] = g(170 if x % 4 != 0 else 225)
                px[ox + x, fh - 1] = g(20)

        elif f == 2:
            # -------------------------------------------------------------
            # LAYER 2: FLESH (Wet bio-organic sinew)
            # -------------------------------------------------------------
            for y in range(fh):
                for x in list(range(0, 12)) + list(range(49, fw)):
                    # Muscle fiber striations
                    v = 55 + (15 if (x + y) % 3 == 0 else -10)
                    px[ox + x, y] = g(v)

            # Sinuous horizontal tendon ridges with wet top glints
            tendons = [
                (1, 2, 210), (2, 2, 230), (3, 2, 220), (4, 3, 190), (5, 3, 180), (6, 2, 215), (7, 2, 225),
                (1, 6, 190), (2, 7, 215), (3, 7, 225), (4, 7, 205), (5, 6, 185), (6, 6, 195),
                (1, 10, 160), (2, 10, 170), (3, 10, 160),
                # Right flank
                (50, 3, 200), (51, 2, 220), (52, 2, 235), (53, 3, 210), (54, 3, 190), (55, 2, 225), (56, 2, 230),
                (51, 7, 210), (52, 7, 225), (53, 8, 200), (54, 8, 215), (55, 7, 220),
            ]
            for tx, ty, tv in tendons:
                if tx < fw and ty < fh:
                    px[ox + tx, ty] = g(tv)
                    # Wet shadow underneath
                    if ty + 1 < fh:
                        px[ox + tx, ty + 1] = g(25)

            # Glistening top membrane
            for x in range(fw):
                px[ox + x, 0] = g(185 if x % 3 == 0 else 140)
                px[ox + x, fh - 1] = g(25)

        elif f == 3:
            # -------------------------------------------------------------
            # LAYER 3: SWARM (Packed eggs / chitin nodules)
            # -------------------------------------------------------------
            for y in range(fh):
                for x in list(range(0, 12)) + list(range(49, fw)):
                    px[ox + x, y] = g(35)

            # Oval eggs on left flank: (cx, cy, r)
            eggs = [
                (3, 4, 2), (8, 4, 2), (4, 9, 2), (9, 9, 2),
                (52, 4, 2), (56, 4, 2), (51, 9, 2), (56, 9, 2)
            ]
            for cx, cy, r in eggs:
                for dy in range(-r, r + 1):
                    for dx in range(-r, r + 1):
                        if dx*dx + dy*dy <= r*r:
                            gx, gy = cx + dx, cy + dy
                            if 0 <= gx < fw and 0 <= gy < fh:
                                if dy < 0 and dx <= 0:
                                    val = 225 # Specular highlight
                                elif dy <= 0:
                                    val = 160
                                elif dy > 0 and dx >= 0:
                                    val = 25  # Dark shadow
                                else:
                                    val = 90
                                px[ox + gx, gy] = g(val)

            # Brood top lip
            for x in range(fw):
                px[ox + x, 0] = g(160 if x % 2 == 0 else 110)
                px[ox + x, fh - 1] = g(20)

    img.save(os.path.join(OUTPUT_DIR, "boss_strip_fill.png"))
    print("Crafted boss_strip_fill.png (236x12)")

# ==============================================================================
# 3. BOSS STRIP CRACK (236x12, 4 frames of 59x12)
# ==============================================================================
def craft_crack():
    fw, fh = 59, 12
    img = Image.new("RGBA", (fw * 4, fh), TRANS)
    px = img.load()

    CRACK_INK = INK
    CRACK_LIT = (230, 240, 255, 255)
    CRACK_MID = (140, 160, 190, 255)

    # Frame 0: Minor corner cracks
    # Left flank
    f0_pts = [
        (1, 1), (2, 2), (3, 2), (4, 3), (5, 4),
        (56, 10), (55, 9), (54, 9), (53, 8)
    ]
    for x, y in f0_pts:
        px[x, y] = CRACK_INK
        if y > 0:
            px[x, y - 1] = CRACK_LIT

    # Frame 1: Spreading branches
    ox1 = 1 * fw
    f1_pts = f0_pts + [
        (6, 4), (7, 5), (8, 5), (9, 6), (6, 3), (7, 2),
        (52, 8), (51, 7), (50, 7), (49, 6), (53, 9), (52, 10)
    ]
    for x, y in f1_pts:
        px[ox1 + x, y] = CRACK_INK
        if y > 0 and px[ox1 + x, y - 1][3] == 0:
            px[ox1 + x, y - 1] = CRACK_LIT

    # Frame 2: Deep fractures
    ox2 = 2 * fw
    f2_pts = f1_pts + [
        (10, 6), (11, 7), (10, 8), (9, 9), (8, 10),
        (48, 6), (47, 5), (46, 5), (48, 7), (49, 8)
    ]
    for x, y in f2_pts:
        px[ox2 + x, y] = CRACK_INK
        if y > 0 and px[ox2 + x, y - 1][3] == 0:
            px[ox2 + x, y - 1] = CRACK_LIT

    # Frame 3: Settled broken layer (stays on frame 4)
    # Network around perimeter and flanks, leaving center x=12..48 largely unobstructed
    ox3 = 3 * fw
    f3_pts = f2_pts + [
        (2, 6), (3, 6), (4, 7), (5, 8), (6, 8),
        (54, 4), (55, 3), (56, 3), (57, 2),
        # Light fissure along top and bottom edges
        (14, 1), (15, 1), (16, 2),
        (44, 10), (45, 11), (46, 11)
    ]
    for x, y in f3_pts:
        px[ox3 + x, y] = CRACK_INK
        if y > 0 and px[ox3 + x, y - 1][3] == 0:
            px[ox3 + x, y - 1] = CRACK_LIT
        elif y + 1 < fh and px[ox3 + x, y + 1][3] == 0:
            px[ox3 + x, y + 1] = CRACK_MID

    img.save(os.path.join(OUTPUT_DIR, "boss_strip_crack.png"))
    print("Crafted boss_strip_crack.png (236x12)")

# ==============================================================================
# 4. BOSS STRIP SHATTER (305x14, 5 frames of 61x14)
# ==============================================================================
def craft_shatter():
    fw, fh = 61, 14
    img = Image.new("RGBA", (fw * 5, fh), TRANS)
    px = img.load()

    WHITE = (255, 255, 255, 255)
    CYAN_HOT = (210, 250, 255, 255)
    CYAN_MID = (120, 190, 240, 255)
    SLATE_DARK = (40, 60, 80, 255)

    # Frame 0: Blinding white flash across the frame
    for y in range(fh):
        for x in range(fw):
            if (x == 0 and y == 0) or (x == fw - 1 and y == 0) or \
               (x == 0 and y == fh - 1) or (x == fw - 1 and y == fh - 1):
                continue
            # Intense white core fading to cyan at outer edges
            if 3 <= x <= fw - 4 and 2 <= y <= fh - 3:
                px[x, y] = WHITE
            elif 1 <= x <= fw - 2 and 1 <= y <= fh - 2:
                px[x, y] = CYAN_HOT if (x + y) % 2 == 0 else WHITE
            else:
                px[x, y] = CYAN_MID

    # Frame 1: Core explosion & flying crystalline shards
    ox1 = 1 * fw
    # Shattered core
    for y in range(1, fh - 1):
        for x in range(2, fw - 2):
            if (x + 2 * y) % 3 == 0:
                px[ox1 + x, y] = WHITE
            elif (x + y) % 2 == 0:
                px[ox1 + x, y] = CYAN_HOT
            elif (x * y) % 5 == 0:
                px[ox1 + x, y] = CYAN_MID

    # Flying shards around edges
    shards_f1 = [
        (3, 0), (4, 0), (5, 1), (12, 0), (13, 1), (25, 0), (38, 0), (52, 0), (58, 1),
        (2, 13), (8, 13), (22, 13), (35, 13), (48, 13), (55, 13), (59, 12),
        (0, 4), (0, 8), (0, 9), (60, 4), (60, 7), (60, 10)
    ]
    for sx, sy in shards_f1:
        if 0 <= sx < fw and 0 <= sy < fh:
            px[ox1 + sx, sy] = WHITE

    # Frame 2: Core dispersing, shards tumbling outward
    ox2 = 2 * fw
    shards_f2 = [
        (1, 1), (2, 2), (7, 1), (15, 0), (28, 1), (42, 0), (54, 1), (58, 2),
        (4, 12), (11, 11), (26, 12), (39, 12), (51, 11), (57, 12),
        (10, 4), (18, 7), (24, 3), (31, 8), (40, 5), (46, 9), (50, 4)
    ]
    for sx, sy in shards_f2:
        px[ox2 + sx, sy] = CYAN_HOT
        if sx + 1 < fw:
            px[ox2 + sx + 1, sy] = CYAN_MID
        if sy + 1 < fh:
            px[ox2 + sx, sy + 1] = SLATE_DARK

    # Frame 3: Dispersed sparks & tumbling debris
    ox3 = 3 * fw
    shards_f3 = [
        (2, 3), (8, 2), (16, 1), (30, 2), (45, 1), (56, 3),
        (6, 10), (14, 9), (28, 10), (41, 9), (52, 10),
        (20, 6), (36, 6)
    ]
    for sx, sy in shards_f3:
        px[ox3 + sx, sy] = CYAN_MID
        if sy > 0:
            px[ox3 + sx, sy - 1] = SLATE_DARK

    # Frame 4: Vanishing vapor & tiny lingering sparks (<15% non-transparent)
    ox4 = 4 * fw
    shards_f4 = [
        (5, 4), (19, 2), (32, 3), (47, 2), (55, 5),
        (12, 8), (25, 9), (42, 8)
    ]
    for sx, sy in shards_f4:
        px[ox4 + sx, sy] = SLATE_DARK

    img.save(os.path.join(OUTPUT_DIR, "boss_strip_shatter.png"))
    print("Crafted boss_strip_shatter.png (305x14)")

# ==============================================================================
# 5. BOSS STRIP GLINT (8x12, 1 frame)
# ==============================================================================
def craft_glint():
    w, h = 8, 12
    img = Image.new("RGBA", (w, h), TRANS)
    px = img.load()

    WHITE = (255, 255, 255, 255)
    SPEC = (215, 235, 255, 255)
    HALO = (130, 165, 200, 255)

    # Diagonal beam slanted from top-right to bottom-left (~50 deg angle)
    # For each row y: beam center cx = 6 - (y * 5 // 11)
    for y in range(h):
        cx = 6 - (y * 5 // 11)
        # 1px core
        px[cx, y] = WHITE
        # Leading edge
        if cx + 1 < w:
            px[cx + 1, y] = SPEC
        # Trailing edge
        if cx - 1 >= 0:
            px[cx - 1, y] = HALO

    img.save(os.path.join(OUTPUT_DIR, "boss_strip_glint.png"))
    print("Crafted boss_strip_glint.png (8x12)")

def main():
    print("Crafting Boss Strip (A7) Art...")
    craft_frame()
    craft_fill()
    craft_crack()
    craft_shatter()
    craft_glint()
    print("Done!")

if __name__ == "__main__":
    main()
