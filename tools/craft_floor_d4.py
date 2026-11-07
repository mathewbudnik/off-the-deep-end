#!/usr/bin/env python3
"""
craft_floor_d4.py
Brief A-15: Floor sector tiles & landmark for Depth 4: Specimen Nursery B
- floor_d4_chitin.png     (32x32, anchor [16, 16]) [chitin-crusted deck plate]
- floor_d4_slime.png      (32x32, anchor [16, 16]) [slime-stained bio-deck plate]
- floor_d4_plate.png      (32x32, anchor [16, 16]) [darkened fractured nursery plate]
- landmark_d4_burst_tank.png (64x64, anchor [32, 32]) [burst specimen tank & shattered glass]
"""

import os
from PIL import Image

OUT_DIR = "assets/world_review/floor_d4"
os.makedirs(OUT_DIR, exist_ok=True)

# Specimen Nursery B Palette (darker desaturated teal-grey + dark violet-grey chitin crust)
TEAL_HI = (58, 84, 92, 255)       # #3A545C
TEAL_BASE = (28, 42, 46, 255)     # #1C2A2E Darker teal-grey base
TEAL_DARK = (21, 32, 35, 255)     # #152023
TEAL_DEEP = (14, 22, 24, 255)     # #0E1618
VOID = (11, 10, 31, 255)          # #0B0A1F
ABYSS = (7, 6, 15, 255)           # #07060F

# Chitin crust tones (dark violet-grey, NOT green)
CHITIN_HI = (77, 63, 99, 255)     # #4D3F63 Alien chitin crust
CHITIN_DARK = (42, 32, 56, 255)   # #2A2038 Deep chitin shadow

# Shattered specimen tank glass
GLASS_CYAN = (159, 232, 255, 255) # #9FE8FF Shattered glass edge
SLIME = (18, 30, 32, 255)         # Dark organic slime trail
BOLT = (154, 150, 190, 255)       # #9A96BE

def build_floor_plate():
    im = Image.new("RGBA", (32, 32), TEAL_BASE)
    pix = im.load()
    # Bevel
    for x in range(32):
        pix[x, 0] = TEAL_HI
        pix[x, 31] = TEAL_DARK
    for y in range(32):
        pix[0, y] = TEAL_HI
        pix[31, y] = TEAL_DARK
    # Broken drainage grooves
    for x in range(32):
        pix[x, 15] = TEAL_DEEP
        pix[x, 16] = TEAL_HI
    # Corner bolts
    for rx, ry in [(3, 3), (28, 3), (3, 28), (28, 28)]:
        pix[rx, ry] = BOLT
        pix[rx, ry + 1] = VOID
    return im

def build_floor_chitin():
    im = build_floor_plate()
    pix = im.load()
    # Chitin growth spreading over top-right corner and seams
    chitin_pts = [
        # Top-right corner cluster
        (26, 2), (27, 2), (28, 2), (29, 2), (30, 2), (31, 2),
        (25, 3), (26, 3), (27, 3), (28, 3), (29, 3), (30, 3), (31, 3),
        (26, 4), (27, 4), (28, 4), (29, 4), (30, 4),
        (27, 5), (28, 5), (29, 5),
        # Seam creep
        (12, 15), (13, 15), (14, 15), (15, 15), (16, 15),
        (13, 16), (14, 16), (15, 16),
        # Chitin nodules on bottom-left
        (4, 25), (5, 25), (4, 26), (5, 26), (6, 26)
    ]
    for cx, cy in chitin_pts:
        pix[cx, cy] = CHITIN_DARK if (cx + cy) % 2 == 0 else CHITIN_HI
    return im

def build_floor_slime():
    im = build_floor_plate()
    pix = im.load()
    # Viscous organic slime secretion trails across the deck
    for y in range(32):
        # Sinuous trail
        sx = int(16 + 5 * ((y % 8) - 4) / 4.0)
        for dx in range(-2, 3):
            if 0 <= sx + dx < 32:
                pix[sx + dx, y] = SLIME
        pix[sx, y] = TEAL_DEEP
    return im

def build_landmark_burst_tank():
    # 64x64 corner burst specimen tank with glass shattered across the floor
    im = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    pix = im.load()
    
    # Tank base collar centered at corner (16, 16)
    cx, cy = 18, 18
    for y in range(64):
        for x in range(64):
            d2 = (x - cx)**2 + (y - cy)**2
            if d2 <= 22**2:
                if d2 > 19**2:
                    pix[x, y] = TEAL_HI if y < cy else TEAL_DARK
                elif d2 > 16**2:
                    pix[x, y] = TEAL_BASE
                elif d2 > 14**2:
                    pix[x, y] = VOID # Glass groove
                else:
                    # Burst interior cavity - void of ruptured specimen breeding vat
                    pix[x, y] = ABYSS
                    if d2 <= 9:
                        pix[x, y] = VOID
                        
    # Shattered glass teeth protruding from broken tank ring
    glass_teeth = [
        (10, 31, GLASS_CYAN), (11, 30, GLASS_CYAN), (11, 29, VOID),
        (24, 33, GLASS_CYAN), (25, 32, GLASS_CYAN), (26, 31, VOID),
        (33, 22, GLASS_CYAN), (32, 21, GLASS_CYAN), (31, 20, VOID),
        (35, 12, GLASS_CYAN), (34, 11, GLASS_CYAN)
    ]
    for gx, gy, col in glass_teeth:
        pix[gx, gy] = col
        
    # Broken glass shards scattered across the floor (x=24..58, y=24..58)
    shards = [
        (28, 28), (29, 29), (34, 30), (35, 31), (36, 30),
        (42, 26), (43, 27), (48, 33), (49, 34), (49, 33),
        (31, 40), (32, 41), (38, 44), (39, 45), (44, 42),
        (52, 38), (53, 39), (48, 50), (49, 51), (43, 52),
        (36, 54), (37, 55), (30, 48), (31, 49)
    ]
    for sx, sy in shards:
        pix[sx, sy] = GLASS_CYAN
        if sx + 1 < 64:
            pix[sx + 1, sy] = VOID # Shard shadow
            
    # Spreading alien chitin crust over the broken base
    chitin_base = [
        (14, 12), (15, 12), (14, 13), (15, 13), (16, 13),
        (8, 20), (9, 20), (8, 21), (9, 21), (10, 21),
        (20, 8), (21, 8), (21, 9), (22, 9),
        (28, 16), (29, 16), (29, 17), (30, 17), (30, 18),
        (16, 28), (17, 28), (17, 29), (18, 29), (18, 30)
    ]
    for bx, by in chitin_base:
        pix[bx, by] = CHITIN_HI if (bx + by) % 2 == 0 else CHITIN_DARK
        
    return im

pl = build_floor_plate()
pl.save(os.path.join(OUT_DIR, "floor_d4_plate.png"))

ch = build_floor_chitin()
ch.save(os.path.join(OUT_DIR, "floor_d4_chitin.png"))

sl = build_floor_slime()
sl.save(os.path.join(OUT_DIR, "floor_d4_slime.png"))

bt = build_landmark_burst_tank()
bt.save(os.path.join(OUT_DIR, "landmark_d4_burst_tank.png"))

print("Created Brief A-15 assets successfully.")
