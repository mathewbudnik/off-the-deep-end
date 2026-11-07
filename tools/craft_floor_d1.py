#!/usr/bin/env python3
"""
craft_floor_d1.py
Brief A-12: Floor sector tiles & landmark for Depth 1: Intake Deck
- floor_d1_clean.png   (32x32, anchor [16, 16]) [clean brushed steel plate]
- floor_d1_bayline.png (32x32, anchor [16, 16]) [painted bay demarcation line]
- floor_d1_plate.png   (32x32, anchor [16, 16]) [structural deck plate with rivet seam]
- landmark_d1_airlock.png (64x64, anchor [32, 32]) [large circular AIRLOCK 2 floor seal]
"""

import os
from PIL import Image

OUT_DIR = "assets/world_review/floor_d1"
os.makedirs(OUT_DIR, exist_ok=True)

# Intake Deck Palette (neutral steel blue)
STEEL_HI = (58, 76, 143, 255)   # #3A4C8F Rim / bevel highlight
STEEL_MID = (47, 43, 107, 255)  # #2F2B6B
STEEL_BASE = (35, 32, 85, 255)  # #232055
STEEL_DARK = (20, 18, 48, 255)  # Deep bevel
VOID = (11, 10, 31, 255)        # #0B0A1F Seam groove
ABYSS = (7, 6, 15, 255)         # #07060F
BOLT = (154, 150, 190, 255)     # #9A96BE Rivet head
PAINT_LINE = (138, 132, 163, 255) # #8A84A3 Faded painted demarcation line
PAINT_DARK = (90, 84, 115, 255)

def build_floor_clean():
    im = Image.new("RGBA", (32, 32), STEEL_BASE)
    pix = im.load()
    # 1px border bevel
    for x in range(32):
        pix[x, 0] = STEEL_MID
        pix[x, 31] = STEEL_DARK
    for y in range(32):
        pix[0, y] = STEEL_MID
        pix[31, y] = STEEL_DARK
    # Subtle interior texture
    for y in range(2, 30):
        for x in range(2, 30):
            if (x * 3 + y * 7) % 11 == 0:
                pix[x, y] = STEEL_MID
    # 4 corner rivets
    for rx, ry in [(3, 3), (28, 3), (3, 28), (28, 28)]:
        pix[rx, ry] = BOLT
        pix[rx, ry + 1] = VOID
    return im

def build_floor_bayline():
    im = build_floor_clean()
    pix = im.load()
    # Demarcation line runs vertically down x=14..17
    for y in range(32):
        pix[13, y] = VOID
        pix[14, y] = PAINT_LINE
        pix[15, y] = PAINT_LINE
        pix[16, y] = PAINT_DARK
        pix[17, y] = VOID
        # Scuffs and paint wearing
        if y in (6, 14, 22, 29):
            pix[14, y] = STEEL_BASE
        if y in (9, 18, 25):
            pix[15, y] = STEEL_BASE
    return im

def build_floor_plate():
    im = Image.new("RGBA", (32, 32), STEEL_BASE)
    pix = im.load()
    # Bevel
    for x in range(32):
        pix[x, 0] = STEEL_MID
        pix[x, 31] = STEEL_DARK
    for y in range(32):
        pix[0, y] = STEEL_MID
        pix[31, y] = STEEL_DARK
    # Center welded double rivet seam across y=15..16
    for x in range(32):
        pix[x, 15] = VOID
        pix[x, 16] = STEEL_HI
    # Double rivet run
    for x in range(2, 30, 4):
        pix[x, 13] = BOLT
        pix[x, 14] = VOID
        pix[x + 1, 17] = BOLT
        pix[x + 1, 18] = VOID
    return im

def build_landmark_airlock():
    # 64x64 AIRLOCK 2 circular floor seal
    im = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    pix = im.load()
    cx, cy = 32, 32
    
    # Draw circular hatch structure
    for y in range(64):
        for x in range(64):
            d2 = (x - cx)**2 + (y - cy)**2
            if d2 <= 28**2: # Radius 28
                if d2 > 26**2: # Outer ring edge
                    pix[x, y] = STEEL_HI if y < cy else STEEL_DARK
                elif d2 > 23**2: # Outer flange channel
                    pix[x, y] = STEEL_BASE
                elif d2 > 21**2: # Recessed bolt ring
                    pix[x, y] = VOID
                elif d2 > 19**2: # Inner flange lip
                    pix[x, y] = STEEL_HI if y < cy else STEEL_MID
                elif d2 > 16**2: # Step down channel
                    pix[x, y] = VOID
                else: # Central heavy steel hatch disk
                    pix[x, y] = STEEL_BASE
                    if (x + y) % 4 == 0:
                        pix[x, y] = STEEL_MID
                        
    # Flange bolts around perimeter (16 radial bolts)
    import math
    for i in range(16):
        angle = i * (2 * math.pi / 16)
        bx = int(cx + 24.5 * math.cos(angle))
        by = int(cy + 24.5 * math.sin(angle))
        if 0 <= bx < 64 and 0 <= by < 64:
            pix[bx, by] = BOLT
            if by + 1 < 64:
                pix[bx, by + 1] = VOID
                
    # Faded yellow-hazard / beige industrial stencil: "AIRLOCK 2"
    # Pixel text stencil in center plate
    # "AIRLOCK" across y=27..31, "2" across y=34..38
    # Letters 3x5
    def draw_letter(char, ox, oy):
        font = {
            'A': ["###", "#.#", "###", "#.#", "#.#"],
            'I': ["###", ".#.", ".#.", ".#.", "###"],
            'R': ["##.", "#.#", "##.", "#.#", "#.#"],
            'L': ["#..", "#..", "#..", "#..", "###"],
            'O': ["###", "#.#", "#.#", "#.#", "###"],
            'C': ["###", "#..", "#..", "#..", "###"],
            'K': ["#.#", "#.#", "##.", "#.#", "#.#"],
            '2': ["###", "..#", "###", "#..", "###"]
        }
        grid = font.get(char, [])
        for r, row in enumerate(grid):
            for c, val in enumerate(row):
                if val == '#':
                    pix[ox + c, oy + r] = PAINT_LINE
                    
    # Render "AIRLOCK" centered at cx=32, total width: 7 * 4 - 1 = 27px
    start_x = 19
    for ch in "AIRLOCK":
        draw_letter(ch, start_x, 26)
        start_x += 4
    # Render "2"
    draw_letter('2', 31, 33)
    
    # Outer diamond tread safety perimeter at 4 corners
    for y in range(64):
        for x in range(64):
            d2 = (x - cx)**2 + (y - cy)**2
            if 28**2 < d2 <= 31**2:
                if (x + y) % 3 == 0:
                    pix[x, y] = STEEL_DARK
                    
    return im

c = build_floor_clean()
c.save(os.path.join(OUT_DIR, "floor_d1_clean.png"))

b = build_floor_bayline()
b.save(os.path.join(OUT_DIR, "floor_d1_bayline.png"))

p = build_floor_plate()
p.save(os.path.join(OUT_DIR, "floor_d1_plate.png"))

l = build_landmark_airlock()
l.save(os.path.join(OUT_DIR, "landmark_d1_airlock.png"))

print("Created Brief A-12 assets successfully.")
