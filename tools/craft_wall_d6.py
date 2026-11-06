#!/usr/bin/env python3
"""
craft_wall_d6.py
Builds the 4 modular wall pieces for Depth 6 (Trench Breach):
- wall_d6_bulkhead.png (32x32, anchor [16, 16]) [buckled, fractured bulkhead plating]
- wall_d6_porthole.png (32x32, anchor [16, 16]) [wall torn open to black trench rock with dim vent glow]
- wall_d6_pipe.png     (32x32, anchor [16, 16]) [severed conduit pipe torn apart by abyssal pressure]
- wall_d6_door.png     (64x32, anchor [32, 16]) [crushed/imploded final blast door breached by trench]

Adheres strictly to the world art guardrails:
- Value band #0B0A1F to #3A4C8F
- Trench rock: #10131C (16, 19, 28), #0B0A16 (11, 10, 22)
- Dim thermal vent ember: #3A1E22 (58, 30, 34), #261214 (38, 18, 20)
- Top rim highlight: 1px #3A4C8F along y=0
- Binary alpha: 100% 255
"""

import os
from PIL import Image

OUT_DIR = "assets/world_review/wall_d6"
os.makedirs(OUT_DIR, exist_ok=True)

RIM = (58, 76, 143, 255)       # #3A4C8F Top rim highlight
STEEL_HI = (47, 43, 107, 255)  # #2F2B6B
STEEL_MID = (35, 32, 85, 255)  # #232055
STEEL_DARK = (20, 18, 48, 255) # Deep shadow
VOID = (11, 10, 31, 255)       # #0B0A1F
ABYSS = (7, 6, 15, 255)        # #07060F

# Trench Breach specific tones
TRENCH_ROCK = (16, 19, 28, 255) # #10131C Abyssal trench rock
TRENCH_DARK = (11, 10, 22, 255) # #0B0A16 Deep trench shadow
VENT_EMBER = (58, 30, 34, 255)  # #3A1E22 Dim hydrothermal vent glow
VENT_DEEP = (38, 18, 20, 255)   # #261214 Subdued vent heat
BOLT = (154, 150, 190, 255)     # #9A96BE Shear bolt

def build_bulkhead():
    # Buckled, fractured bulkhead plating under abyssal crushing pressure
    im = Image.new("RGBA", (32, 32), STEEL_MID)
    pix = im.load()
    
    # 1. Top rim highlight
    for x in range(32):
        pix[x, 0] = RIM
        pix[x, 1] = STEEL_HI
        
    # Vertical borders
    for y in range(2, 32):
        pix[0, y] = STEEL_DARK
        pix[31, y] = STEEL_DARK
        
    # Severe plate buckle / diagonal tear across the plate
    # A jagged structural fracture from (8, 2) down to (24, 31)
    fracture_pts = [
        (8, 2), (9, 3), (9, 4), (10, 5), (10, 6), (11, 7), (11, 8),
        (12, 9), (13, 10), (14, 11), (14, 12), (15, 13), (16, 14),
        (16, 15), (17, 16), (17, 17), (18, 18), (19, 19), (20, 20),
        (20, 21), (21, 22), (21, 23), (22, 24), (22, 25), (23, 26),
        (23, 27), (24, 28), (24, 29), (25, 30), (25, 31)
    ]
    for fx, fy in fracture_pts:
        pix[fx, fy] = ABYSS # Void of fracture
        pix[fx + 1, fy] = STEEL_HI # Jagged torn metal edge highlight
        pix[fx - 1, fy] = STEEL_DARK # Shadow of buckle
        
    # Secondary stress fractures branching off
    for bx, by in [(14, 13), (13, 14), (12, 15), (11, 15), (10, 16),
                   (18, 17), (19, 16), (20, 16), (21, 15)]:
        pix[bx, by] = VOID
        pix[bx, by + 1] = STEEL_HI
        
    # Popped / sheared bolts hanging loose
    bolts = [(4, 5), (4, 13), (4, 27), (27, 5), (27, 21), (27, 27)]
    for bx, by in bolts:
        pix[bx, by] = BOLT
        pix[bx, by + 1] = ABYSS
    # Missing sheared bolt hole
    pix[4, 19] = ABYSS
    pix[5, 19] = STEEL_DARK
    
    # Metal plate deformation shading
    for y in range(4, 28):
        for x in range(3, 10):
            if (x + y) % 4 == 0:
                pix[x, y] = STEEL_DARK
                
    return im

def build_porthole():
    # Wall torn completely open to black oceanic trench rock with dim vent glow
    im = Image.new("RGBA", (32, 32), STEEL_MID)
    pix = im.load()
    
    # 1. Top rim highlight
    for x in range(32):
        pix[x, 0] = RIM
        pix[x, 1] = STEEL_HI
        
    # 2. Outer bulkhead frame remnants
    for y in range(2, 32):
        pix[0, y] = STEEL_DARK
        pix[31, y] = STEEL_DARK
        
    # Jagged breach opening tearing from center into abyssal trench rock
    # Centered around (16, 17), radius ~11 with irregular jagged edges
    cx, cy = 16, 17
    for y in range(2, 32):
        for x in range(1, 31):
            d2 = (x - cx)**2 + (y - cy)**2
            # Add noise to radius based on angle
            noise = ((x * 7 + y * 13) % 7) - 3
            if d2 <= (10 + noise)**2:
                # Inside trench breach!
                pix[x, y] = TRENCH_DARK
                # Oceanic trench basalt rock strata
                if (x + y * 2) % 5 == 0:
                    pix[x, y] = TRENCH_ROCK
                # Dim hydrothermal thermal vent glow from abyssal depths
                if d2 <= 25:
                    if d2 <= 9:
                        pix[x, y] = VENT_EMBER
                    else:
                        pix[x, y] = VENT_DEEP
            elif d2 <= (12 + noise)**2:
                # Jagged torn metal lip
                if y < cy:
                    pix[x, y] = STEEL_HI
                else:
                    pix[x, y] = STEEL_DARK
                    
    # Bent structural rebar / jagged steel teeth protruding into the breach
    teeth = [
        (8, 12, STEEL_HI), (9, 13, STEEL_HI), (9, 14, STEEL_DARK),
        (23, 11, STEEL_HI), (22, 12, STEEL_HI), (22, 13, STEEL_DARK),
        (11, 23, STEEL_HI), (12, 22, STEEL_DARK),
        (20, 24, STEEL_HI), (19, 23, STEEL_DARK)
    ]
    for tx, ty, col in teeth:
        pix[tx, ty] = col
        
    return im

def build_pipe():
    # Industrial conduit line violently severed by abyssal tectonic shearing
    im = Image.new("RGBA", (32, 32), STEEL_MID)
    pix = im.load()
    
    # Top rim
    for x in range(32):
        pix[x, 0] = RIM
        pix[x, 1] = STEEL_HI
        
    for y in range(2, 32):
        pix[0, y] = STEEL_DARK
        pix[31, y] = STEEL_DARK
        
    # Wall shadow behind pipe
    for x in range(32):
        pix[x, 10] = VOID
        pix[x, 11] = ABYSS
        
    # Left intact pipe section: x=0..12, y=12..21
    for y in range(12, 22):
        for x in range(0, 13):
            if y == 12:
                pix[x, y] = STEEL_HI
            elif y in (13, 14):
                pix[x, y] = STEEL_HI
            elif y in (15, 16, 17):
                pix[x, y] = STEEL_MID
            elif y in (18, 19):
                pix[x, y] = STEEL_DARK
            elif y in (20, 21):
                pix[x, y] = VOID
                
    # Flange coupling on left pipe at x=6..7
    for fx in [6, 7]:
        for y in range(11, 23):
            pix[fx, y] = STEEL_HI if y <= 13 else STEEL_MID if y <= 17 else STEEL_DARK
        pix[fx, 11] = BOLT
        pix[fx, 22] = BOLT
        
    # Violent pipe rupture at x=13..15: severed jagged end bent upward
    severed_left = [
        (13, 11, STEEL_HI), (14, 11, STEEL_HI), (13, 12, STEEL_HI),
        (13, 13, STEEL_MID), (14, 14, STEEL_DARK), (13, 15, VOID),
        (13, 16, ABYSS), (13, 17, STEEL_DARK), (14, 18, STEEL_HI),
        (13, 19, STEEL_DARK), (14, 20, VOID)
    ]
    for sx, sy, col in severed_left:
        pix[sx, sy] = col
        
    # Abyssal gap in middle: x=14..20 has exposed wall fracture tearing to trench rock
    for y in range(9, 25):
        for x in range(14, 20):
            pix[x, y] = TRENCH_DARK
            if (x * 3 + y * 5) % 4 == 0:
                pix[x, y] = TRENCH_ROCK
                
    # Hanging severed internal cables dangling into the void from left pipe
    dangling_cables = [
        (14, 15, (85, 78, 115, 255)), (15, 16, (85, 78, 115, 255)), (15, 17, VOID),
        (14, 17, (58, 76, 143, 255)), (15, 18, (58, 76, 143, 255)), (16, 19, VOID)
    ]
    for cx, cy, col in dangling_cables:
        pix[cx, cy] = col
        
    # Right severed pipe section: x=21..31, bent downward
    for y in range(13, 23):
        for x in range(21, 32):
            if y == 13:
                pix[x, y] = STEEL_HI
            elif y in (14, 15):
                pix[x, y] = STEEL_HI
            elif y in (16, 17, 18):
                pix[x, y] = STEEL_MID
            elif y in (19, 20):
                pix[x, y] = STEEL_DARK
            elif y in (21, 22):
                pix[x, y] = VOID
                
    # Flange coupling on right pipe at x=26..27
    for fx in [26, 27]:
        for y in range(12, 24):
            pix[fx, y] = STEEL_HI if y <= 14 else STEEL_MID if y <= 18 else STEEL_DARK
        pix[fx, 12] = BOLT
        pix[fx, 23] = BOLT
        
    return im

def build_door():
    # Crushed / imploded final double-wide 64x32 blast door breached by trench
    im = Image.new("RGBA", (64, 32), STEEL_MID)
    pix = im.load()
    
    # 1. Top rim highlight
    for x in range(64):
        pix[x, 0] = RIM
        pix[x, 1] = STEEL_HI
        
    # Outer frame
    for y in range(2, 32):
        pix[0, y] = STEEL_DARK
        pix[1, y] = STEEL_DARK
        pix[62, y] = STEEL_DARK
        pix[63, y] = STEEL_DARK
        
    for x in range(2, 62):
        pix[x, 2] = STEEL_HI
        pix[x, 3] = VOID
        pix[x, 30] = VOID
        pix[x, 31] = STEEL_DARK
        
    # Left door leaf (buckled inward toward center)
    for y in range(4, 30):
        for x in range(4, 30):
            pix[x, y] = STEEL_MID
            if (x + y) % 6 == 0:
                pix[x, y] = STEEL_DARK
    # Right door leaf (buckled and crumpled)
    for y in range(4, 30):
        for x in range(35, 60):
            pix[x, y] = STEEL_MID
            if (x + y) % 6 == 0:
                pix[x, y] = STEEL_DARK
                
    # Massive inward implosion breach down center seam: x=28..36
    # Crushed inward by ocean trench pressure, showing black abyssal trench rock and vent heat
    for y in range(4, 30):
        # The breach widens in the middle
        w_breach = 3 + int(4 * (1 - abs(y - 17) / 14))
        for x in range(32 - w_breach, 33 + w_breach):
            pix[x, y] = TRENCH_DARK
            if (x + y) % 4 == 0:
                pix[x, y] = TRENCH_ROCK
            # Thermal vent glow deep within ruptured door breach
            if abs(x - 32) <= 1 and 12 <= y <= 21:
                pix[x, y] = VENT_EMBER
            elif abs(x - 32) <= 2 and 10 <= y <= 23:
                pix[x, y] = VENT_DEEP
                
    # Jagged crumpled door edges bending inward
    for y in range(4, 30):
        w_breach = 3 + int(4 * (1 - abs(y - 17) / 14))
        lx = 32 - w_breach
        rx = 33 + w_breach
        if lx >= 4:
            pix[lx, y] = STEEL_HI
            pix[lx - 1, y] = STEEL_DARK
        if rx <= 59:
            pix[rx, y] = STEEL_HI
            pix[rx + 1, y] = STEEL_DARK
            
    # Shattered heavy locking lugs
    for ly in [8, 24]:
        for lx in [24, 25, 26, 38, 39, 40]:
            pix[lx, ly] = STEEL_HI
            pix[lx, ly + 1] = ABYSS
        pix[25, ly] = BOLT
        pix[39, ly] = BOLT
        
    return im

bulkhead = build_bulkhead()
bulkhead.save(os.path.join(OUT_DIR, "wall_d6_bulkhead.png"))

porthole = build_porthole()
porthole.save(os.path.join(OUT_DIR, "wall_d6_porthole.png"))

pipe = build_pipe()
pipe.save(os.path.join(OUT_DIR, "wall_d6_pipe.png"))

door = build_door()
door.save(os.path.join(OUT_DIR, "wall_d6_door.png"))

print("Created all 4 Depth 6 wall pieces successfully.")
