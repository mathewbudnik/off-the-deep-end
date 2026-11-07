#!/usr/bin/env python3
"""
craft_hull_exterior.py
Brief A-18: PC side scene, exterior hull from outside
- File: assets/world/hull_exterior.png (360 x 1000 px, 1 frame, anchor [180, 500])
- Depicts:
  * Station outer pressure hull curve running vertically down
  * Heavy structural reinforcing ribs and external flange rings
  * Recessed portholes glowing with deep station interior light
  * Heavy industrial umbilical conduit cables plunging into the abyss
  * Marine snow particles drifting in the black water
  * Seamless vertical tiling / deep gradient into abyssal dark
  * NO TEXT (mirrored by code for opposite side)
"""

import os
import math
from PIL import Image

OUT_DIR = "assets/world_review/hull"
os.makedirs(OUT_DIR, exist_ok=True)

W, H = 360, 1000
im = Image.new("RGBA", (W, H), (7, 6, 15, 255))
pix = im.load()

# Palette definitions
OCEAN_VOID = (7, 6, 15, 255)     # #07060F
OCEAN_DEEP = (11, 10, 31, 255)   # #0B0A1F
OCEAN_WATER = (17, 15, 36, 255)  # #110F24

HULL_BASE = (35, 32, 85, 255)    # #232055 Station steel hull
HULL_MID = (47, 43, 107, 255)    # #2F2B6B
HULL_HI = (58, 76, 143, 255)     # #3A4C8F Outer structural rim
HULL_DARK = (24, 20, 56, 255)    # Hull shadow

CABLE_DARK = (15, 14, 28, 255)
CABLE_MID = (32, 30, 60, 255)
CABLE_HI = (52, 50, 95, 255)

PORTHOLE_FRAME = (77, 64, 99, 255)
PORTHOLE_GLOW = (38, 52, 105, 255)  # Interior amber/blue glow
PORTHOLE_CORE = (58, 76, 143, 255)

SNOW_DIM = (45, 50, 85, 255)
SNOW_BRIGHT = (90, 105, 155, 255)
BOLT = (154, 150, 190, 255)

# 1. Background oceanic depth gradient
for y in range(H):
    # Deepening water darkness from top (deck 1) to bottom (trench abyss)
    ratio = y / float(H)
    for x in range(W):
        if ratio < 0.3:
            pix[x, y] = OCEAN_WATER if (x + y * 2) % 7 == 0 else OCEAN_DEEP
        elif ratio < 0.7:
            pix[x, y] = OCEAN_DEEP if (x + y * 3) % 9 == 0 else OCEAN_VOID
        else:
            pix[x, y] = OCEAN_VOID

# 2. Main Station Hull Structure on left side (x=0..220)
# Massive cylindrical station pressure hull curving outward
for y in range(H):
    # Hull edge profile curves slightly with depth
    hull_x_edge = int(180 + 30 * math.sin(y * 0.006))
    for x in range(hull_x_edge):
        # Base hull plating
        pix[x, y] = HULL_BASE
        # Horizontal plate seams every 100 pixels
        if y % 100 in (0, 1):
            pix[x, y] = HULL_DARK if y % 100 == 0 else HULL_HI
        # Vertical riveted plate seams
        if x in (50, 110, 170):
            pix[x, y] = HULL_DARK
            pix[x + 1, y] = HULL_HI
            if y % 16 == 0:
                pix[x, y] = BOLT
    # Outer hull rim bevel
    if hull_x_edge < W:
        pix[hull_x_edge - 1, y] = HULL_HI
        pix[hull_x_edge, y] = HULL_DARK

# 3. Heavy vertical structural reinforcement girder rib at x=85..105
for y in range(H):
    for x in range(85, 105):
        if x in (85, 86):
            pix[x, y] = HULL_HI
        elif x in (103, 104):
            pix[x, y] = HULL_DARK
        else:
            pix[x, y] = HULL_MID
            if (x + y) % 12 == 0:
                pix[x, y] = HULL_BASE
    # Gusset plate bolts every 32px
    if y % 32 == 0:
        pix[90, y] = BOLT
        pix[99, y] = BOLT

# 4. External Portholes looking into illuminated decks
porthole_centers = [(45, 150), (45, 380), (45, 620), (45, 850)]
for pcx, pcy in porthole_centers:
    pr = 22
    for y in range(pcy - pr, pcy + pr + 1):
        for x in range(pcx - pr, pcx + pr + 1):
            d2 = (x - pcx)**2 + (y - pcy)**2
            if d2 <= pr**2:
                if d2 > (pr - 3)**2:
                    pix[x, y] = HULL_HI if y < pcy else HULL_DARK
                elif d2 > (pr - 5)**2:
                    pix[x, y] = PORTHOLE_FRAME
                elif d2 > (pr - 8)**2:
                    pix[x, y] = HULL_DARK
                elif d2 > 8**2:
                    pix[x, y] = PORTHOLE_GLOW
                else:
                    pix[x, y] = PORTHOLE_CORE
    # 8 bolts around porthole frame
    for i in range(8):
        ang = i * (math.pi / 4.0)
        bx = int(pcx + 19 * math.cos(ang))
        by = int(pcy + 19 * math.sin(ang))
        pix[bx, by] = BOLT

# 5. Heavy Umbilical Utility Cables plunging down into the abyss (x=190..240)
cables = [
    (195, 0.004, 8, 3),
    (210, 0.005, 12, 4),
    (230, 0.003, 10, 3)
]
for base_x, freq, amp, thick in cables:
    for y in range(H):
        cx = int(base_x + amp * math.sin(y * freq + base_x))
        for t in range(thick):
            px = cx + t
            if 0 <= px < W:
                if t == 0:
                    pix[px, y] = CABLE_HI
                elif t == thick - 1:
                    pix[px, y] = CABLE_DARK
                else:
                    pix[px, y] = CABLE_MID

# 6. Marine Snow particles drifting in the black open ocean water (x=210..360)
import random
rng = random.Random(42) # Deterministic marine snow
for _ in range(450):
    sx = rng.randint(180, W - 1)
    sy = rng.randint(0, H - 1)
    brightness = rng.random()
    if brightness > 0.8:
        pix[sx, sy] = SNOW_BRIGHT
        if sx + 1 < W and rng.random() > 0.5:
            pix[sx + 1, sy] = SNOW_DIM
    elif brightness > 0.4:
        pix[sx, sy] = SNOW_DIM
    else:
        pix[sx, sy] = (25, 24, 45, 255)

im.save(os.path.join(OUT_DIR, "hull_exterior.png"))
print("Saved hull_exterior.png successfully.")
