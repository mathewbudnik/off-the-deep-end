#!/usr/bin/env python3
"""
tools/craft_rules_art.py
Crafts the 10 Daily Rule rubber stamps for Brief A8:
1. volatile: a burst
2. swarm: many small dots
3. heavy: one large shape
4. dry: a crossed-out pod
5. overclock: a gauge
6. thin_air: a feather
7. contaminated: a vial
8. long_chain: long links
9. fragile_chain: a broken link
10. no_rerolls: a crossed-out arrow loop

Enforces:
- Exact size 48x48, 1 frame each
- 100% binary alpha ({0, 255})
- 1px #0B0A1F silhouette outline
- At most 3 colors plus outline per stamp
- No prohibited colors (#7CF5D0, #F4E04D)
- Retro-arcade laboratory rubber stamp aesthetic
"""

import os
from PIL import Image

PROJECT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUTPUT_DIR = os.path.join(PROJECT_DIR, "assets", "ui", "rules")
os.makedirs(OUTPUT_DIR, exist_ok=True)

INK = (11, 10, 31, 255)         # #0B0A1F
TRANS = (0, 0, 0, 0)

def enforce_silhouette_ink(img):
    w, h = img.size
    px = img.load()
    edges = []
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
                    edges.append((x, y))
    for x, y in edges:
        px[x, y] = INK
    return img

def create_stamp_base(c_dark, c_mid, c_hi):
    """Creates a 48x48 distressed circular rubber stamp ring."""
    img = Image.new("RGBA", (48, 48), TRANS)
    px = img.load()

    # Outer stamp ring: radius 20, center at (23.5, 23.5)
    cx, cy = 23.5, 23.5
    for y in range(48):
        for x in range(48):
            d2 = (x - cx)**2 + (y - cy)**2
            if 18.5**2 <= d2 <= 21.5**2:
                # Distressed stamped ring breaks
                if (x * 7 + y * 13) % 23 != 0:
                    px[x, y] = c_mid

    return img, px

# 1. VOLATILE: A burst (Hazard Orange/Red)
def craft_volatile():
    C_DARK = (160, 40, 25, 255)
    C_MID = (225, 75, 45, 255)
    C_HI = (255, 160, 100, 255)
    img, px = create_stamp_base(C_DARK, C_MID, C_HI)

    # Multi-pointed burst
    # Fill burst center
    cx, cy = 24, 24
    for y in range(12, 36):
        for x in range(12, 36):
            d = ((x - cx)**2 + (y - cy)**2)**0.5
            if d <= 6:
                px[x, y] = C_HI if d <= 3 else C_MID

    # Burst spike rays
    spikes = [
        # North, South, East, West
        [(24, 10), (23, 11), (25, 11), (23, 12), (24, 12), (25, 12), (24, 13)],
        [(24, 37), (23, 36), (25, 36), (23, 35), (24, 35), (25, 35), (24, 34)],
        [(10, 24), (11, 23), (11, 25), (12, 23), (12, 24), (12, 25), (13, 24)],
        [(37, 24), (36, 23), (36, 25), (35, 23), (35, 24), (35, 25), (34, 24)],
        # Diagonals
        [(14, 14), (15, 15), (16, 15), (15, 16), (16, 16)],
        [(33, 14), (32, 15), (31, 15), (32, 16), (31, 16)],
        [(14, 33), (15, 32), (16, 32), (15, 31), (16, 31)],
        [(33, 33), (32, 32), (31, 32), (32, 31), (31, 31)],
    ]
    for pts in spikes:
        for x, y in pts:
            px[x, y] = C_MID
    px[24, 10] = C_HI; px[24, 37] = C_HI; px[10, 24] = C_HI; px[37, 24] = C_HI

    enforce_silhouette_ink(img)
    img.save(os.path.join(OUTPUT_DIR, "volatile.png"))

# 2. SWARM: Many small dots (Bio Violet/Crimson)
def craft_swarm():
    C_DARK = (120, 35, 130, 255)
    C_MID = (185, 65, 195, 255)
    C_HI = (235, 135, 245, 255)
    img, px = create_stamp_base(C_DARK, C_MID, C_HI)

    dots = [
        (24, 24, 2), (19, 21, 2), (29, 21, 2), (21, 28, 2), (27, 27, 2),
        (15, 18, 1), (32, 17, 1), (16, 27, 1), (31, 28, 1), (24, 16, 1),
        (24, 32, 1), (18, 33, 1), (29, 33, 1), (13, 23, 1), (34, 23, 1)
    ]
    for dx, dy, r in dots:
        for y in range(dy - r, dy + r + 1):
            for x in range(dx - r, dx + r + 1):
                if (x - dx)**2 + (y - dy)**2 <= r**r:
                    px[x, y] = C_HI if (x == dx and y == dy and r > 1) else C_MID

    enforce_silhouette_ink(img)
    img.save(os.path.join(OUTPUT_DIR, "swarm.png"))

# 3. HEAVY: One large shape / Anvil Weight (Steel Slate Indigo)
def craft_heavy():
    C_DARK = (50, 70, 95, 255)
    C_MID = (90, 120, 155, 255)
    C_HI = (165, 195, 230, 255)
    img, px = create_stamp_base(C_DARK, C_MID, C_HI)

    # Anvil/weight shape in center
    # Top horn & face: (15..32, 16..19)
    for y in range(16, 20):
        for x in range(15, 33):
            px[x, y] = C_HI if y == 16 else C_MID
    # Waist: (20..27, 20..26)
    for y in range(20, 27):
        for x in range(20, 28):
            px[x, y] = C_MID if x < 26 else C_DARK
    # Heavy base: (14..33, 27..33)
    for y in range(27, 34):
        for x in range(14, 34):
            px[x, y] = C_HI if y == 27 else (C_MID if y < 32 else C_DARK)

    enforce_silhouette_ink(img)
    img.save(os.path.join(OUTPUT_DIR, "heavy.png"))

# 4. DRY: A crossed-out pod (Desiccated Amber Rust)
def craft_dry():
    C_DARK = (145, 75, 20, 255)
    C_MID = (210, 125, 45, 255)
    C_HI = (255, 185, 105, 255)
    img, px = create_stamp_base(C_DARK, C_MID, C_HI)

    # Pod capsule (oval at center: cx=24, cy=24, w=14, h=22)
    for y in range(14, 34):
        for x in range(18, 30):
            dx = (x - 23.5) / 5.5
            dy = (y - 23.5) / 9.5
            if dx*dx + dy*dy <= 1.0:
                px[x, y] = C_HI if dx < 0 and dy < 0 else C_MID
    # Pod bands
    for x in range(18, 30):
        if px[x, 21][3] > 0: px[x, 21] = C_DARK
        if px[x, 26][3] > 0: px[x, 26] = C_DARK

    # Bold diagonal slash (x=14..33, y=14..33)
    for i in range(22):
        sx = 13 + i
        sy = 13 + i
        px[sx, sy] = C_HI
        if sx + 1 < 48: px[sx + 1, sy] = C_DARK
        if sy + 1 < 48: px[sx, sy + 1] = C_DARK

    enforce_silhouette_ink(img)
    img.save(os.path.join(OUTPUT_DIR, "dry.png"))

# 5. OVERCLOCK: A gauge (Electric Cyan Blue)
def craft_overclock():
    C_DARK = (30, 95, 150, 255)
    C_MID = (65, 165, 235, 255)
    C_HI = (175, 225, 255, 255)
    img, px = create_stamp_base(C_DARK, C_MID, C_HI)

    # Dial arc
    cx, cy = 24, 27
    for y in range(14, 34):
        for x in range(14, 34):
            d = ((x - cx)**2 + (y - cy)**2)**0.5
            if 8.5 <= d <= 11.5 and y <= 28:
                px[x, y] = C_MID

    # Radial tick marks at angles
    ticks = [(15, 24), (17, 18), (24, 15), (31, 18), (33, 24)]
    for tx, ty in ticks:
        px[tx, ty] = C_HI

    # Needle pointing past redline (to top-right ~35 degrees)
    for step in range(11):
        nx = 24 + int(step * 0.8)
        ny = 27 - int(step * 0.9)
        px[nx, ny] = C_HI
        if nx + 1 < 48: px[nx + 1, ny] = C_DARK
    # Pivot cap
    for y in range(25, 29):
        for x in range(22, 26):
            px[x, y] = C_DARK
    px[23, 26] = C_HI

    enforce_silhouette_ink(img)
    img.save(os.path.join(OUTPUT_DIR, "overclock.png"))

# 6. THIN AIR: A feather (Ethereal Sky White)
def craft_thin_air():
    C_DARK = (60, 110, 130, 255)
    C_MID = (120, 190, 215, 255)
    C_HI = (225, 245, 255, 255)
    img, px = create_stamp_base(C_DARK, C_MID, C_HI)

    # Quill shaft curving from bottom-left (16, 34) to top-right (31, 13)
    shaft = [
        (16, 34), (17, 33), (18, 31), (19, 29), (20, 27), (21, 25),
        (23, 22), (25, 19), (27, 16), (29, 14), (31, 13)
    ]
    for sx, sy in shaft:
        px[sx, sy] = C_HI

    # Feather vanes branching off
    vanes = [
        # Left side vanes
        (18, 28), (17, 27), (16, 28), (19, 25), (18, 24), (17, 24),
        (21, 21), (20, 20), (19, 20), (18, 21), (23, 18), (22, 17), (21, 17),
        # Right side vanes
        (22, 26), (23, 26), (24, 25), (24, 23), (25, 22), (26, 21),
        (26, 19), (27, 18), (28, 17), (28, 15), (29, 15), (30, 14)
    ]
    for vx, vy in vanes:
        px[vx, vy] = C_MID

    enforce_silhouette_ink(img)
    img.save(os.path.join(OUTPUT_DIR, "thin_air.png"))

# 7. CONTAMINATED: A vial (Toxic Necrotic Purple)
def craft_contaminated():
    C_DARK = (95, 30, 125, 255)
    C_MID = (165, 65, 205, 255)
    C_HI = (235, 145, 255, 255)
    img, px = create_stamp_base(C_DARK, C_MID, C_HI)

    # Vial neck and cap (22..25, 13..17)
    for x in range(21, 27): px[x, 13] = C_HI
    for y in range(14, 18): px[22, y] = C_MID; px[25, y] = C_DARK
    # Vial body (19..28, 18..33)
    for y in range(18, 34):
        px[19, y] = C_HI # Specular glass edge
        px[28, y] = C_DARK
    for x in range(20, 28):
        px[x, 33] = C_DARK

    # Toxic fluid level inside vial (y=24..32)
    for y in range(24, 33):
        for x in range(20, 28):
            px[x, y] = C_MID
    # Meniscus and bubbles
    for x in range(20, 28): px[x, 24] = C_HI
    px[22, 27] = C_HI; px[25, 29] = C_HI

    enforce_silhouette_ink(img)
    img.save(os.path.join(OUTPUT_DIR, "contaminated.png"))

# 8. LONG CHAIN: Long chain links (Aged Gold Brass)
def craft_long_chain():
    C_DARK = (130, 85, 22, 255)
    C_MID = (205, 145, 42, 255)
    C_HI = (255, 215, 115, 255)
    img, px = create_stamp_base(C_DARK, C_MID, C_HI)

    # Horizontal elongated links across (x=13..34, y=20..27)
    # Link 1 (left): (12..25, 20..27)
    for x in range(13, 26):
        px[x, 20] = C_HI; px[x, 27] = C_DARK
    for y in range(21, 27):
        px[13, y] = C_HI; px[25, y] = C_MID

    # Link 2 (interlocking right): (22..35, 20..27)
    for x in range(22, 36):
        px[x, 21] = C_HI; px[x, 26] = C_DARK
    for y in range(22, 26):
        px[22, y] = C_DARK; px[35, y] = C_MID

    enforce_silhouette_ink(img)
    img.save(os.path.join(OUTPUT_DIR, "long_chain.png"))

# 9. FRAGILE CHAIN: A broken link (Fractured Rose)
def craft_fragile_chain():
    C_DARK = (135, 35, 55, 255)
    C_MID = (205, 70, 95, 255)
    C_HI = (255, 155, 175, 255)
    img, px = create_stamp_base(C_DARK, C_MID, C_HI)

    # Left broken link half (13..23, 19..28)
    for x in range(14, 23):
        px[x, 19] = C_HI; px[x, 28] = C_DARK
    for y in range(20, 28): px[14, y] = C_HI
    # Jagged fracture break at right
    px[23, 19] = C_HI; px[22, 20] = C_DARK
    px[23, 28] = C_DARK; px[22, 27] = C_MID

    # Right broken link half (27..35, 19..28)
    for x in range(27, 35):
        px[x, 20] = C_HI; px[x, 27] = C_DARK
    for y in range(21, 27): px[34, y] = C_MID
    px[27, 20] = C_HI; px[28, 21] = C_DARK

    # Stress fracture sparks snapping off
    sparks = [(24, 23), (25, 25), (26, 22), (25, 24)]
    for sx, sy in sparks: px[sx, sy] = C_HI

    enforce_silhouette_ink(img)
    img.save(os.path.join(OUTPUT_DIR, "fragile_chain.png"))

# 10. NO REROLLS: Crossed-out arrow loop (Warning Crimson)
def craft_no_rerolls():
    C_DARK = (140, 25, 35, 255)
    C_MID = (215, 55, 68, 255)
    C_HI = (255, 145, 155, 255)
    img, px = create_stamp_base(C_DARK, C_MID, C_HI)

    # Curved arrows forming a circle (radius 8, center 24, 24)
    cx, cy = 24, 24
    for y in range(15, 33):
        for x in range(15, 33):
            d = ((x - cx)**2 + (y - cy)**2)**0.5
            if 6.5 <= d <= 8.5:
                px[x, y] = C_MID
    # Arrowhead 1 (top right pointing down): (30, 20..24)
    px[30, 22] = C_HI; px[31, 23] = C_HI; px[32, 24] = C_HI
    px[30, 24] = C_DARK
    # Arrowhead 2 (bottom left pointing up): (17, 24..28)
    px[17, 26] = C_HI; px[16, 25] = C_HI; px[15, 24] = C_HI
    px[17, 24] = C_DARK

    # Bold cancellation slash (15, 15) to (33, 33)
    for i in range(19):
        sx = 14 + i
        sy = 14 + i
        px[sx, sy] = C_HI
        if sx + 1 < 48: px[sx + 1, sy] = C_DARK
        if sy + 1 < 48: px[sx, sy + 1] = C_DARK

    enforce_silhouette_ink(img)
    img.save(os.path.join(OUTPUT_DIR, "no_rerolls.png"))

def main():
    print("=== Crafting Daily Rule Stamps (A8) ===")
    craft_volatile()
    craft_swarm()
    craft_heavy()
    craft_dry()
    craft_overclock()
    craft_thin_air()
    craft_contaminated()
    craft_long_chain()
    craft_fragile_chain()
    craft_no_rerolls()
    print("All 10 Daily Rule stamps crafted cleanly!")

if __name__ == "__main__":
    main()
