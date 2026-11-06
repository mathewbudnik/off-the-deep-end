#!/usr/bin/env python3
"""
craft_wall_d5.py
Builds the 4 modular wall pieces for Depth 5 (Reactor Sump):
- wall_d5_bulkhead.png (32x32, anchor [16, 16])
- wall_d5_porthole.png (32x32, anchor [16, 16]) [dim emergency beacon lamp]
- wall_d5_pipe.png     (32x32, anchor [16, 16]) [leaking coolant conduit]
- wall_d5_door.png     (64x32, anchor [32, 16]) [corroded reactor blast door]

Adheres strictly to the world art guardrails:
- Value band #0B0A1F to #3A4C8F
- Rusted brown-violet oxide: #3A2326, #472C2B, #2A1A22
- Dim beacon lamp: #1F3166 (40% brightness, tested against gravity blue)
- Top rim highlight: 1px #3A4C8F along y=0
- Binary alpha: 100% 255
"""

import os
from PIL import Image

OUT_DIR = "assets/world_review/wall_d5"
os.makedirs(OUT_DIR, exist_ok=True)

# Palette definitions
RIM = (58, 76, 143, 255)       # #3A4C8F Structural top rim highlight
STEEL_HI = (47, 43, 107, 255)  # #2F2B6B Highlight plate
STEEL_MID = (35, 32, 85, 255)  # #232055 Base steel plate
STEEL_DARK = (20, 18, 48, 255) # Deep plate shadow
VOID = (11, 10, 31, 255)       # #0B0A1F Seams and rivets
ABYSS = (7, 6, 15, 255)        # #07060F Deepest shadow

# Reactor Sump specific tones
RUST_HI = (71, 44, 43, 255)    # #472C2B Surface rust scale
RUST_MID = (58, 35, 38, 255)   # #3A2326 Oxidation streak
RUST_DARK = (42, 26, 34, 255)  # #2A1A22 Deep pit corrosion
BEACON_GLOW = (31, 49, 102, 255) # #1F3166 Dim emergency lamp (40% brightness)
BEACON_CORE = (45, 68, 130, 255) # Dim center filament
COOLANT = (36, 47, 61, 255)    # Dark dripping coolant seep
BOLT = (154, 150, 190, 255)    # #9A96BE Recessed flange bolt

def build_bulkhead():
    im = Image.new("RGBA", (32, 32), STEEL_MID)
    pix = im.load()
    
    # 1. Top rim highlight
    for x in range(32):
        pix[x, 0] = RIM
        pix[x, 1] = STEEL_HI
        
    # 2. Plate borders & vertical rivet seams
    for y in range(2, 32):
        pix[0, y] = STEEL_DARK
        pix[31, y] = STEEL_DARK
        pix[15, y] = VOID # Center vertical seam
        pix[16, y] = STEEL_HI
        
    # Horizontal seam
    for x in range(32):
        pix[x, 16] = VOID
        pix[x, 17] = STEEL_HI
        
    # Rivets
    rivet_pts = [(4, 4), (4, 12), (4, 20), (4, 28),
                 (27, 4), (27, 12), (27, 20), (27, 28),
                 (12, 8), (19, 8), (12, 24), (19, 24)]
    for rx, ry in rivet_pts:
        pix[rx, ry] = BOLT
        pix[rx, ry + 1] = ABYSS
        
    # 3. Corroded rust patches and oxidation creep
    rust_clusters = [
        (6, 14, RUST_MID), (7, 14, RUST_HI), (8, 14, RUST_MID), (7, 15, RUST_DARK),
        (14, 17, RUST_HI), (14, 18, RUST_MID), (15, 18, RUST_DARK), (13, 19, RUST_MID),
        (22, 10, RUST_MID), (23, 10, RUST_HI), (23, 11, RUST_MID), (24, 11, RUST_DARK),
        (2, 26, RUST_MID), (3, 26, RUST_HI), (3, 27, RUST_DARK), (4, 27, RUST_MID),
        (18, 22, RUST_HI), (19, 22, RUST_MID), (18, 23, RUST_DARK),
        (26, 29, RUST_MID), (27, 29, RUST_DARK)
    ]
    for rx, ry, col in rust_clusters:
        pix[rx, ry] = col
        
    # Peeling paint flecks
    for px, py in [(8, 6), (9, 7), (21, 5), (10, 22), (25, 18)]:
        pix[px, py] = STEEL_HI
        
    return im

def build_porthole():
    # Emergency beacon recessed housing
    im = Image.new("RGBA", (32, 32), STEEL_MID)
    pix = im.load()
    
    # Top rim
    for x in range(32):
        pix[x, 0] = RIM
        pix[x, 1] = STEEL_HI
        
    # Wall borders
    for y in range(2, 32):
        pix[0, y] = STEEL_DARK
        pix[31, y] = STEEL_DARK
        
    # Recessed circular housing frame (center at 16, 16, radius 10)
    cx, cy, r = 16, 16, 10
    for y in range(32):
        for x in range(32):
            d2 = (x - cx)**2 + (y - cy)**2
            if d2 <= 100: # inside housing
                if d2 > 64: # Heavy outer circular flange ring
                    pix[x, y] = STEEL_DARK
                    if y < cy and d2 > 81:
                        pix[x, y] = STEEL_HI
                elif d2 > 49: # Inset ring / shadow
                    pix[x, y] = VOID
                elif d2 > 16: # Dim indigo beacon glass
                    pix[x, y] = BEACON_GLOW
                else: # Dim core
                    pix[x, y] = BEACON_CORE
                    
    # Flange bolts at 8 compass points
    flange_bolts = [(16, 7), (16, 25), (7, 16), (25, 16),
                    (10, 10), (22, 10), (10, 22), (22, 22)]
    for bx, by in flange_bolts:
        pix[bx, by] = BOLT
        pix[bx, by + 1] = ABYSS
        
    # Heavy protective metal wire cage / grille over beacon
    # Crossbars
    for x in range(9, 24):
        pix[x, 13] = STEEL_HI
        pix[x, 14] = STEEL_DARK
        pix[x, 18] = STEEL_HI
        pix[x, 19] = STEEL_DARK
    for y in range(9, 24):
        pix[13, y] = STEEL_HI
        pix[14, y] = STEEL_DARK
        pix[18, y] = STEEL_HI
        pix[19, y] = STEEL_DARK
        
    # Rust streaks dripping from housing onto lower bulkhead
    rust_drips = [
        (15, 26, RUST_HI), (15, 27, RUST_MID), (15, 28, RUST_DARK), (15, 29, RUST_DARK),
        (16, 26, RUST_MID), (16, 27, RUST_DARK), (16, 28, RUST_DARK),
        (17, 26, RUST_HI), (17, 27, RUST_MID), (17, 28, RUST_DARK),
        (8, 25, RUST_MID), (8, 26, RUST_DARK), (23, 25, RUST_MID), (23, 26, RUST_DARK),
        (6, 12, RUST_MID), (26, 12, RUST_MID)
    ]
    for rx, ry, col in rust_drips:
        pix[rx, ry] = col
        
    return im

def build_pipe():
    # Horizontal industrial coolant pipe run with corrosion and leak
    im = Image.new("RGBA", (32, 32), STEEL_MID)
    pix = im.load()
    
    # Top rim
    for x in range(32):
        pix[x, 0] = RIM
        pix[x, 1] = STEEL_HI
        
    # Wall borders
    for y in range(2, 32):
        pix[0, y] = STEEL_DARK
        pix[31, y] = STEEL_DARK
        
    # Pipe body: runs horizontally across y=11..21
    # Wall shadow behind pipe
    for x in range(32):
        pix[x, 10] = VOID
        pix[x, 11] = ABYSS
        
    for y in range(12, 22):
        for x in range(32):
            if y == 12:
                pix[x, y] = STEEL_HI # Top pipe highlight
            elif y in (13, 14):
                pix[x, y] = STEEL_HI
            elif y in (15, 16, 17):
                pix[x, y] = STEEL_MID
            elif y in (18, 19):
                pix[x, y] = STEEL_DARK
            elif y in (20, 21):
                pix[x, y] = VOID
                
    # Heavy flange couplings at x=7..9 and x=23..25
    for fx in [7, 8, 23, 24]:
        for y in range(11, 23):
            if y == 11:
                pix[fx, y] = STEEL_HI
            elif y in (12, 13):
                pix[fx, y] = STEEL_HI
            elif y in (14, 15, 16, 17):
                pix[fx, y] = STEEL_MID
            else:
                pix[fx, y] = STEEL_DARK
        # Flange bolts
        pix[fx, 11] = BOLT
        pix[fx, 22] = BOLT
        
    # Pipe leak at x=15..17 (cracked welded seam)
    pix[16, 12] = VOID
    pix[16, 13] = RUST_DARK
    pix[16, 14] = VOID
    pix[15, 14] = RUST_HI
    pix[17, 14] = RUST_MID
    
    # Rust scaling along pipe joints
    rust_pipe = [
        (6, 13, RUST_MID), (6, 14, RUST_HI), (9, 13, RUST_HI), (9, 14, RUST_MID),
        (10, 16, RUST_DARK), (11, 16, RUST_MID), (12, 17, RUST_DARK),
        (21, 14, RUST_MID), (22, 13, RUST_HI), (25, 13, RUST_HI), (25, 14, RUST_DARK),
        (26, 15, RUST_MID), (27, 16, RUST_DARK)
    ]
    for rx, ry, col in rust_pipe:
        pix[rx, ry] = col
        
    # Coolant drip & chemical stain seeping down to bottom wall
    drip_pixels = [
        (16, 15, COOLANT), (16, 16, COOLANT), (16, 17, COOLANT),
        (16, 21, COOLANT), (16, 22, COOLANT), (16, 23, COOLANT),
        (16, 24, COOLANT), (16, 25, COOLANT), (16, 26, COOLANT),
        (16, 27, COOLANT), (16, 28, COOLANT), (16, 29, COOLANT),
        (15, 25, RUST_DARK), (17, 26, RUST_DARK), (15, 28, RUST_MID), (17, 29, RUST_DARK),
        (15, 30, COOLANT), (16, 30, COOLANT), (17, 30, COOLANT),
        (15, 31, COOLANT), (16, 31, COOLANT), (17, 31, COOLANT)
    ]
    for dx, dy, col in drip_pixels:
        pix[dx, dy] = col
        
    return im

def build_door():
    # Double-wide 64x32 heavy corroded reactor blast door
    im = Image.new("RGBA", (64, 32), STEEL_MID)
    pix = im.load()
    
    # 1. Top rim highlight
    for x in range(64):
        pix[x, 0] = RIM
        pix[x, 1] = STEEL_HI
        
    # 2. Outer frame
    for y in range(2, 32):
        pix[0, y] = STEEL_DARK
        pix[1, y] = STEEL_DARK
        pix[62, y] = STEEL_DARK
        pix[63, y] = STEEL_DARK
        
    # Frame inner border
    for y in range(3, 31):
        pix[4, y] = VOID
        pix[5, y] = STEEL_HI
        pix[58, y] = STEEL_DARK
        pix[59, y] = VOID
        
    for x in range(5, 59):
        pix[x, 3] = STEEL_HI
        pix[x, 4] = VOID
        pix[x, 30] = VOID
        pix[x, 31] = STEEL_DARK
        
    # Center vertical blast door seam (between left and right door leafs)
    for y in range(5, 30):
        pix[31, y] = VOID
        pix[32, y] = ABYSS
        pix[33, y] = STEEL_HI
        
    # Heavy locking lugs (clamp brackets) at y=10 and y=22
    for ly in [10, 22]:
        for lx in [28, 29, 30, 33, 34, 35]:
            pix[lx, ly] = STEEL_HI
            pix[lx, ly + 1] = STEEL_DARK
        pix[29, ly] = BOLT
        pix[34, ly] = BOLT
        
    # Corroded hazard / caution stripe bar across middle of each door leaf
    # Faded, muted industrial tones (NOT bright yellow: #5A5478 / #3A3654)
    for dy in [15, 16, 17]:
        for dx in range(8, 28):
            if (dx + dy) % 6 < 3:
                pix[dx, dy] = (85, 78, 115, 255) # Faded caution stripe
            else:
                pix[dx, dy] = STEEL_DARK
        for dx in range(36, 56):
            if (dx + dy) % 6 < 3:
                pix[dx, dy] = (85, 78, 115, 255)
            else:
                pix[dx, dy] = STEEL_DARK
                
    # Heavy rust streaks and corrosion dripping down seams
    rust_streaks = [
        # Center seam rust
        (30, 6, RUST_HI), (30, 7, RUST_MID), (31, 7, RUST_DARK),
        (30, 13, RUST_MID), (31, 14, RUST_HI), (30, 15, RUST_DARK),
        (32, 18, RUST_DARK), (33, 18, RUST_MID), (33, 19, RUST_HI), (33, 20, RUST_DARK),
        (31, 25, RUST_MID), (31, 26, RUST_HI), (32, 26, RUST_DARK), (31, 27, RUST_DARK),
        # Left door leaf rust
        (12, 8, RUST_MID), (13, 8, RUST_HI), (13, 9, RUST_MID), (13, 10, RUST_DARK),
        (20, 20, RUST_MID), (21, 20, RUST_HI), (21, 21, RUST_DARK), (20, 22, RUST_DARK),
        (7, 24, RUST_MID), (7, 25, RUST_HI), (8, 25, RUST_DARK),
        # Right door leaf rust
        (42, 7, RUST_MID), (43, 7, RUST_HI), (43, 8, RUST_MID), (43, 9, RUST_DARK),
        (50, 19, RUST_MID), (51, 19, RUST_HI), (51, 20, RUST_DARK),
        (45, 25, RUST_MID), (46, 25, RUST_HI), (46, 26, RUST_DARK), (46, 27, RUST_DARK)
    ]
    for rx, ry, col in rust_streaks:
        pix[rx, ry] = col
        
    return im

bulkhead = build_bulkhead()
bulkhead.save(os.path.join(OUT_DIR, "wall_d5_bulkhead.png"))

porthole = build_porthole()
porthole.save(os.path.join(OUT_DIR, "wall_d5_porthole.png"))

pipe = build_pipe()
pipe.save(os.path.join(OUT_DIR, "wall_d5_pipe.png"))

door = build_door()
door.save(os.path.join(OUT_DIR, "wall_d5_door.png"))

print("Created all 4 Depth 5 wall pieces successfully.")
