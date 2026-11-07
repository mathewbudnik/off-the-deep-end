#!/usr/bin/env python3
"""
craft_floor_d2.py
Brief A-13: Floor sector tiles & landmark for Depth 2: Habitation Ring
- floor_d2_worn.png     (32x32, anchor [16, 16]) [worn living-quarters deck plate]
- floor_d2_puddle.png   (32x32, anchor [16, 16]) [standing puddle over plate]
- floor_d2_plate.png    (32x32, anchor [16, 16]) [riveted non-skid deck tile]
- landmark_d2_lockers.png (64x64, anchor [32, 32]) [row of flooded open crew lockers]
"""

import os
from PIL import Image

OUT_DIR = "assets/world_review/floor_d2"
os.makedirs(OUT_DIR, exist_ok=True)

# Habitation Ring Palette (warmer grey-violet steel)
STEEL_HI = (77, 64, 99, 255)     # #4D4063 Subtle warm highlight
STEEL_BASE = (51, 42, 69, 255)   # #332A45 Living-quarters base steel
STEEL_DARK = (38, 30, 54, 255)   # #261E36
STEEL_DEEP = (28, 22, 40, 255)   # #1C1628
RIM = (58, 76, 143, 255)         # #3A4C8F
VOID = (11, 10, 31, 255)         # #0B0A1F
ABYSS = (7, 6, 15, 255)          # #07060F
BOLT = (154, 150, 190, 255)      # #9A96BE
PUDDLE_WATER = (16, 14, 38, 255) # Flooded standing water
PUDDLE_DEEP = (11, 10, 28, 255)
LOCKER_STEEL = (61, 53, 80, 255) # Locker doors
RUST = (58, 35, 38, 255)         # Rusted hinges

def build_floor_worn():
    im = Image.new("RGBA", (32, 32), STEEL_BASE)
    pix = im.load()
    # Bevel
    for x in range(32):
        pix[x, 0] = STEEL_HI
        pix[x, 31] = STEEL_DARK
    for y in range(32):
        pix[0, y] = STEEL_HI
        pix[31, y] = STEEL_DARK
    # Scuffs and foot traffic wear
    for y in range(2, 30):
        for x in range(2, 30):
            if (x * 7 + y * 13) % 9 == 0:
                pix[x, y] = STEEL_DARK
            elif (x * 5 + y * 11) % 17 == 0:
                pix[x, y] = STEEL_HI
    # Corner rivets
    for rx, ry in [(3, 3), (28, 3), (3, 28), (28, 28)]:
        pix[rx, ry] = BOLT
        pix[rx, ry + 1] = VOID
    return im

def build_floor_puddle():
    im = build_floor_worn()
    pix = im.load()
    # Standing puddle pool in center
    cx, cy = 16, 16
    for y in range(32):
        for x in range(32):
            # Elliptical pool with irregular contour
            d = ((x - cx) / 10.0)**2 + ((y - cy) / 7.0)**2
            noise = ((x * 3 + y * 7) % 5 - 2) * 0.08
            if d + noise <= 1.0:
                if d + noise <= 0.4:
                    pix[x, y] = PUDDLE_DEEP
                else:
                    pix[x, y] = PUDDLE_WATER
            elif d + noise <= 1.25:
                # Water wet edge ring
                pix[x, y] = STEEL_DARK
    # Water sheen highlight dot
    pix[14, 13] = STEEL_HI
    pix[15, 13] = STEEL_HI
    return im

def build_floor_plate():
    im = Image.new("RGBA", (32, 32), STEEL_BASE)
    pix = im.load()
    # Bevel
    for x in range(32):
        pix[x, 0] = STEEL_HI
        pix[x, 31] = STEEL_DARK
    for y in range(32):
        pix[0, y] = STEEL_HI
        pix[31, y] = STEEL_DARK
    # Quartered living-quarters tile with 4 panels
    for y in range(32):
        pix[15, y] = VOID
        pix[16, y] = STEEL_HI
    for x in range(32):
        pix[x, 15] = VOID
        pix[x, 16] = STEEL_HI
    # Fastener rivets at panel intersections
    for rx, ry in [(8, 8), (23, 8), (8, 23), (23, 23)]:
        pix[rx, ry] = BOLT
        pix[rx, ry + 1] = VOID
    return im

def build_landmark_lockers():
    # 64x64 row of open, flooded crew lockers against the bulkhead wall
    im = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    pix = im.load()
    
    # 3 locker bays: x=8..22, x=24..38, x=40..54, height y=8..52
    lockers = [(8, 22), (24, 38), (40, 54)]
    
    # Floor water shadow under lockers
    for y in range(48, 58):
        for x in range(6, 58):
            pix[x, y] = PUDDLE_DEEP
            
    for lx1, lx2 in lockers:
        # Locker outer casing
        for y in range(10, 52):
            for x in range(lx1, lx2 + 1):
                pix[x, y] = LOCKER_STEEL
        # Locker top rim
        for x in range(lx1, lx2 + 1):
            pix[x, 10] = RIM
            pix[x, 11] = STEEL_HI
        # Left & right outer frame
        for y in range(10, 52):
            pix[lx1, y] = STEEL_HI
            pix[lx2, y] = STEEL_DARK
        # Interior dark cavity (open locker door!)
        for y in range(13, 49):
            for x in range(lx1 + 2, lx2 - 1):
                pix[x, y] = VOID
        # Interior shelves at y=24 and y=36
        for sy in [24, 36]:
            for x in range(lx1 + 2, lx2 - 1):
                pix[x, sy] = STEEL_DARK
                pix[x, sy + 1] = ABYSS
                
    # Locker 1 (left): Door swung open to the left at angle
    for y in range(12, 50):
        pix[lx1 - 3, y] = STEEL_HI
        pix[lx1 - 2, y] = LOCKER_STEEL
    # Rusted hinge
    pix[lx1, 14] = RUST
    pix[lx1, 46] = RUST
    
    # Locker 2 (middle): Fallen open, flooded soaked flight jacket / linen hanging out
    for y in range(32, 45):
        for x in range(27, 34):
            pix[x, y] = (122, 114, 142, 255) # Soaked linen
    pix[30, 45] = (122, 114, 142, 255)
    pix[30, 46] = (90, 84, 108, 255)
    
    # Locker 3 (right): Door hanging off lower hinge
    for y in range(16, 51):
        pix[55, y] = STEEL_HI
        pix[56, y] = LOCKER_STEEL
    # Vent louvers on locker top
    for y in [15, 17, 19]:
        for x in [12, 13, 14, 15, 16, 17, 18, 28, 29, 30, 31, 32, 33, 34, 44, 45, 46, 47, 48, 49, 50]:
            pix[x, y] = ABYSS
            
    return im

w = build_floor_worn()
w.save(os.path.join(OUT_DIR, "floor_d2_worn.png"))

p = build_floor_puddle()
p.save(os.path.join(OUT_DIR, "floor_d2_puddle.png"))

pl = build_floor_plate()
pl.save(os.path.join(OUT_DIR, "floor_d2_plate.png"))

lk = build_landmark_lockers()
lk.save(os.path.join(OUT_DIR, "landmark_d2_lockers.png"))

print("Created Brief A-13 assets successfully.")
