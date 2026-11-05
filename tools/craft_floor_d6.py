#!/usr/bin/env python3
"""
craft_floor_d6.py
Brief A-17: Floor sector tiles & landmark for Depth 6: Trench Breach
- floor_d6_shattered.png (32x32, anchor [16, 16]) [shattered plate over rock]
- floor_d6_fracture.png  (32x32, anchor [16, 16]) [vent fracture plate with thermal seep]
- floor_d6_rock.png      (32x32, anchor [16, 16]) [abyssal trench rock shelf]
- landmark_d6_breach.png (64x64, anchor [32, 32]) [the abyssal breach where the strain entered]
"""

import os
from PIL import Image

OUT_DIR = "assets/world_review/floor_d6"
os.makedirs(OUT_DIR, exist_ok=True)

# Trench Breach Palette (near-black blue-grey + basalt trench rock + dim vent glow)
STEEL_HI = (58, 76, 143, 255)     # #3A4C8F
STEEL_MID = (47, 43, 107, 255)    # #2F2B6B
STEEL_BASE = (28, 29, 46, 255)    # #1C1D2E Near-black blue-grey base
STEEL_DARK = (21, 22, 36, 255)    # #151624
STEEL_DEEP = (15, 16, 26, 255)    # #0F101A

# Abyssal Trench Rock & Vent
TRENCH_ROCK = (16, 19, 28, 255)   # #10131C Trench basalt rock
TRENCH_DARK = (11, 10, 22, 255)   # #0B0A16
VENT_EMBER = (58, 30, 34, 255)    # #3A1E22 Dim hydrothermal vent glow
VENT_DEEP = (38, 18, 20, 255)     # #261214
VOID = (11, 10, 31, 255)          # #0B0A1F
ABYSS = (7, 6, 15, 255)           # #07060F
BOLT = (154, 150, 190, 255)       # #9A96BE

def build_floor_shattered():
    im = Image.new("RGBA", (32, 32), STEEL_BASE)
    pix = im.load()
    # Bevel
    for x in range(32):
        pix[x, 0] = STEEL_MID
        pix[x, 31] = STEEL_DARK
    for y in range(32):
        pix[0, y] = STEEL_MID
        pix[31, y] = STEEL_DARK
    # Diagonal fracture tear ripping across plate
    # Exposed trench rock cavity from (12, 8) to (24, 24)
    for y in range(8, 25):
        for x in range(y - 2, y + 4):
            if 0 <= x < 32:
                pix[x, y] = TRENCH_DARK
                if (x + y * 2) % 3 == 0:
                    pix[x, y] = TRENCH_ROCK
    # Jagged metal plate fracture edges
    for y in range(8, 25):
        lx = y - 3
        rx = y + 4
        if 0 <= lx < 32:
            pix[lx, y] = STEEL_HI
        if 0 <= rx < 32:
            pix[rx, y] = STEEL_DARK
    # Bolts
    pix[3, 3] = BOLT
    pix[28, 28] = BOLT
    return im

def build_floor_fracture():
    im = Image.new("RGBA", (32, 32), STEEL_BASE)
    pix = im.load()
    # Bevel
    for x in range(32):
        pix[x, 0] = STEEL_MID
        pix[x, 31] = STEEL_DARK
    for y in range(32):
        pix[0, y] = STEEL_MID
        pix[31, y] = STEEL_DARK
    # Tectonic vent fracture line running vertically down x=16 with heat seepage
    for y in range(32):
        fx = int(16 + 2 * ((y % 6) - 3) / 3.0)
        pix[fx - 1, y] = TRENCH_DARK
        pix[fx, y] = VENT_DEEP
        if 10 <= y <= 22:
            pix[fx, y] = VENT_EMBER
        pix[fx + 1, y] = TRENCH_DARK
        # Torn plate lips
        pix[fx - 2, y] = STEEL_HI
        pix[fx + 2, y] = STEEL_DARK
    return im

def build_floor_rock():
    # Abyssal trench rock shelf where deck plating was torn away
    im = Image.new("RGBA", (32, 32), TRENCH_DARK)
    pix = im.load()
    # Basalt rock strata & texture
    for y in range(32):
        for x in range(32):
            if (x * 7 + y * 13) % 5 in (0, 1):
                pix[x, y] = TRENCH_ROCK
            elif (x * 3 + y * 11) % 17 == 0:
                pix[x, y] = VOID
    # Metal rebar / torn deck plate remnant along top edge
    for x in range(12, 26):
        pix[x, 0] = STEEL_HI
        pix[x, 1] = STEEL_BASE
        pix[x, 2] = STEEL_DARK
    return im

def build_landmark_breach():
    # 64x64 the primary abyssal breach where the strain entered
    im = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    pix = im.load()
    cx, cy = 32, 32
    
    # Outer crumpled floor plating frame
    for y in range(4, 60):
        for x in range(4, 60):
            pix[x, y] = STEEL_BASE
            if (x + y) % 6 == 0:
                pix[x, y] = STEEL_DARK
                
    # Massive gaping abyssal trench breach cavity (radius ~22)
    for y in range(64):
        for x in range(64):
            d2 = (x - cx)**2 + (y - cy)**2
            noise = ((x * 13 + y * 17) % 9 - 4)
            if d2 <= (20 + noise)**2:
                # Inside the abyssal trench void!
                pix[x, y] = TRENCH_DARK
                if (x + y * 3) % 4 == 0:
                    pix[x, y] = TRENCH_ROCK
                # Deep hydrothermal thermal vent heat glow at center
                if d2 <= 14**2:
                    pix[x, y] = VENT_DEEP
                if d2 <= 7**2:
                    pix[x, y] = VENT_EMBER
            elif d2 <= (23 + noise)**2:
                # Jagged crumpled torn metal plating curled back
                pix[x, y] = STEEL_HI if y < cy else STEEL_DARK
                
    # Heavy structural rebar & bent metal teeth jutting into breach
    teeth = [
        (16, 20, STEEL_HI), (17, 21, STEEL_HI), (17, 22, STEEL_DARK),
        (48, 18, STEEL_HI), (47, 19, STEEL_HI), (47, 20, STEEL_DARK),
        (22, 46, STEEL_HI), (23, 45, STEEL_DARK),
        (42, 48, STEEL_HI), (41, 47, STEEL_DARK)
    ]
    for tx, ty, col in teeth:
        pix[tx, ty] = col
        
    return im

sh = build_floor_shattered()
sh.save(os.path.join(OUT_DIR, "floor_d6_shattered.png"))

fr = build_floor_fracture()
fr.save(os.path.join(OUT_DIR, "floor_d6_fracture.png"))

ro = build_floor_rock()
ro.save(os.path.join(OUT_DIR, "floor_d6_rock.png"))

br = build_landmark_breach()
br.save(os.path.join(OUT_DIR, "landmark_d6_breach.png"))

print("Created Brief A-17 assets successfully.")
