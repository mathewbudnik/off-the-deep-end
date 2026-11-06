#!/usr/bin/env python3
"""
craft_floor_d5.py
Brief A-16: Floor sector tiles & landmark for Depth 5: Reactor Sump
- floor_d5_corroded.png (32x32, anchor [16, 16]) [corroded plate with heavy rust scaling]
- floor_d5_cables.png   (32x32, anchor [16, 16]) [heavy cable bundle floor run]
- floor_d5_grate.png    (32x32, anchor [16, 16]) [rusted heavy sump drainage grate]
- landmark_d5_reactor.png (64x64, anchor [32, 32]) [dark reactor housing behind grille]
"""

import os
from PIL import Image

OUT_DIR = "assets/world_review/floor_d5"
os.makedirs(OUT_DIR, exist_ok=True)

# Reactor Sump Palette (rusted brown-violet steel)
STEEL_HI = (71, 58, 86, 255)      # Highlight
STEEL_BASE = (46, 37, 56, 255)    # #2E2538 Base steel
STEEL_DARK = (36, 28, 46, 255)    # #241C2E
STEEL_DEEP = (26, 20, 34, 255)    # #1A1422
VOID = (11, 10, 31, 255)          # #0B0A1F
ABYSS = (7, 6, 15, 255)           # #07060F

# Rust tones (brown-violet oxide)
RUST_HI = (71, 44, 43, 255)       # #472C2B
RUST_MID = (58, 35, 38, 255)      # #3A2326
RUST_DARK = (42, 26, 34, 255)     # #2A1A22

# Cables & Grille
CABLE_SHEATH = (30, 24, 38, 255)
CABLE_HI = (56, 48, 70, 255)
GRILLE_STEEL = (77, 64, 99, 255)  # #4D4063
BOLT = (154, 150, 190, 255)       # #9A96BE

def build_floor_corroded():
    im = Image.new("RGBA", (32, 32), STEEL_BASE)
    pix = im.load()
    # Bevel
    for x in range(32):
        pix[x, 0] = STEEL_HI
        pix[x, 31] = STEEL_DARK
    for y in range(32):
        pix[0, y] = STEEL_HI
        pix[31, y] = STEEL_DARK
    # Severe rust patches
    rust_patches = [
        (8, 6), (9, 6), (10, 6), (8, 7), (9, 7), (10, 7), (11, 7),
        (18, 14), (19, 14), (20, 14), (19, 15), (20, 15), (21, 15),
        (5, 22), (6, 22), (7, 22), (6, 23), (7, 23),
        (22, 24), (23, 24), (24, 24), (23, 25), (24, 25)
    ]
    for rx, ry in rust_patches:
        pix[rx, ry] = RUST_MID if (rx + ry) % 2 == 0 else RUST_HI
    # Rust pits
    for px, py in [(10, 8), (20, 16), (7, 24), (24, 26)]:
        pix[px, py] = RUST_DARK
    # Corner bolts
    for bx, by in [(3, 3), (28, 3), (3, 28), (28, 28)]:
        pix[bx, by] = BOLT
        pix[bx, by + 1] = VOID
    return im

def build_floor_cables():
    im = build_floor_corroded()
    pix = im.load()
    # High-voltage cable conduit bundle running across y=12..20
    for y in range(13, 20):
        for x in range(32):
            pix[x, y] = CABLE_SHEATH
    # Individual cable strands
    for x in range(32):
        pix[x, 12] = VOID # Shadow above
        pix[x, 13] = CABLE_HI # Cable 1 highlight
        pix[x, 15] = VOID # Seam
        pix[x, 16] = CABLE_HI # Cable 2 highlight
        pix[x, 18] = VOID # Seam
        pix[x, 19] = CABLE_HI # Cable 3 highlight
        pix[x, 20] = VOID # Shadow below
    # Cable tie clamp brackets at x=8 and x=24
    for cx in [8, 24]:
        for y in range(11, 22):
            pix[cx, y] = STEEL_HI
            pix[cx + 1, y] = STEEL_DARK
        pix[cx, 11] = BOLT
        pix[cx, 21] = BOLT
    return im

def build_floor_grate():
    im = Image.new("RGBA", (32, 32), STEEL_BASE)
    pix = im.load()
    # Outer frame
    for x in range(32):
        pix[x, 0] = STEEL_HI
        pix[x, 31] = STEEL_DARK
    for y in range(32):
        pix[0, y] = STEEL_HI
        pix[31, y] = STEEL_DARK
    # Deep drainage cavity (y=4..27, x=4..27)
    for y in range(4, 28):
        for x in range(4, 28):
            pix[x, y] = ABYSS
    # Heavy rectangular iron grate bars
    for x in range(5, 27, 3):
        for y in range(4, 28):
            pix[x, y] = STEEL_HI
            pix[x + 1, y] = STEEL_DARK
    # Rust encrustation along grate bars
    for y in [8, 16, 22]:
        for x in range(5, 27):
            if (x + y) % 3 == 0:
                pix[x, y] = RUST_MID
    return im

def build_landmark_reactor():
    # 64x64 dark reactor housing behind heavy security wire grille
    im = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    pix = im.load()
    
    # Outer containment bunker housing frame (x=6..58, y=6..58)
    for y in range(6, 58):
        for x in range(6, 58):
            pix[x, y] = STEEL_BASE
    # Top rim & outer bevel
    for x in range(6, 58):
        pix[x, 6] = STEEL_HI
        pix[x, 57] = STEEL_DARK
    for y in range(6, 58):
        pix[6, y] = STEEL_HI
        pix[57, y] = STEEL_DARK
        
    # Dark recessed reactor cavity (x=12..52, y=12..52)
    for y in range(12, 52):
        for x in range(12, 52):
            pix[x, y] = ABYSS
            # Subdued reactor core radiation silhouette (deep indigo/violet shadow)
            if (x - 32)**2 + (y - 32)**2 <= 14**2:
                pix[x, y] = (18, 16, 36, 255)
            if (x - 32)**2 + (y - 32)**2 <= 8**2:
                pix[x, y] = (25, 20, 50, 255)
                
    # Heavy wire grille mesh over the cavity (criss-cross steel mesh)
    for y in range(12, 52):
        for x in range(12, 52):
            if (x + y) % 6 == 0 or (x - y) % 6 == 0:
                pix[x, y] = GRILLE_STEEL
            elif (x + y) % 6 == 1 or (x - y) % 6 == 1:
                pix[x, y] = STEEL_DARK
                
    # Heavy reactor frame locking clamp lugs at corners
    clamp_coords = [(8, 8), (52, 8), (8, 52), (52, 52)]
    for cx, cy in clamp_coords:
        for dy in range(4):
            for dx in range(4):
                pix[cx + dx, cy + dy] = STEEL_HI if dy == 0 else STEEL_DARK
        pix[cx + 1, cy + 1] = BOLT
        
    # Rust streaks running down housing
    rust_streaks = [
        (20, 54), (20, 55), (20, 56), (21, 56),
        (38, 53), (38, 54), (39, 55), (39, 56),
        (10, 30), (10, 31), (11, 32)
    ]
    for rx, ry in rust_streaks:
        pix[rx, ry] = RUST_MID
        
    return im

co = build_floor_corroded()
co.save(os.path.join(OUT_DIR, "floor_d5_corroded.png"))

ca = build_floor_cables()
ca.save(os.path.join(OUT_DIR, "floor_d5_cables.png"))

gr = build_floor_grate()
gr.save(os.path.join(OUT_DIR, "floor_d5_grate.png"))

re = build_landmark_reactor()
re.save(os.path.join(OUT_DIR, "landmark_d5_reactor.png"))

print("Created Brief A-16 assets successfully.")
