#!/usr/bin/env python3
"""
craft_floor_d3.py
Brief A-14: Floor sector tiles & landmark for Depth 3: Specimen Nursery A
- floor_d3_plate.png    (32x32, anchor [16, 16]) [bio-containment deck plate with drainage channels]
- floor_d3_drain.png    (32x32, anchor [16, 16]) [plate with nutrient runoff drain stain]
- floor_d3_stain.png    (32x32, anchor [16, 16]) [chemical fluid drip stain on plating]
- landmark_d3_bay04.png (64x64, anchor [32, 32]) [empty containment ring stencilled BAY 04]
"""

import os
from PIL import Image

OUT_DIR = "assets/world_review/floor_d3"
os.makedirs(OUT_DIR, exist_ok=True)

# Specimen Nursery A Palette (sickly desaturated teal-grey, NOT green)
TEAL_HI = (75, 105, 115, 255)     # #4B6973 Muted desaturated teal-grey highlight
TEAL_MID = (58, 84, 92, 255)      # #3A545C
TEAL_BASE = (38, 54, 59, 255)     # #26363B Bio-containment deck base
TEAL_DARK = (28, 40, 44, 255)     # #1C282C
TEAL_DEEP = (21, 31, 34, 255)     # #151F22 Deep drainage groove
VOID = (11, 10, 31, 255)          # #0B0A1F
ABYSS = (7, 6, 15, 255)           # #07060F
BOLT = (154, 150, 190, 255)       # #9A96BE
STENCIL = (138, 150, 158, 255)    # #8A969E Desaturated grey stencil
RESIDUE = (18, 26, 29, 255)       # Drained nutrient stain

def build_floor_plate():
    im = Image.new("RGBA", (32, 32), TEAL_BASE)
    pix = im.load()
    # Bevel
    for x in range(32):
        pix[x, 0] = TEAL_MID
        pix[x, 31] = TEAL_DARK
    for y in range(32):
        pix[0, y] = TEAL_MID
        pix[31, y] = TEAL_DARK
    # Linear drainage run across y=10 and y=22
    for x in range(32):
        pix[x, 10] = TEAL_DEEP
        pix[x, 11] = TEAL_HI
        pix[x, 21] = TEAL_DEEP
        pix[x, 22] = TEAL_HI
    # Corner fasteners
    for rx, ry in [(3, 3), (28, 3), (3, 28), (28, 28)]:
        pix[rx, ry] = BOLT
        pix[rx, ry + 1] = VOID
    return im

def build_floor_drain():
    im = build_floor_plate()
    pix = im.load()
    # Circular drainage strainer in center (x=16, y=16)
    cx, cy = 16, 16
    for y in range(32):
        for x in range(32):
            d2 = (x - cx)**2 + (y - cy)**2
            if d2 <= 64:
                if d2 > 49:
                    pix[x, y] = TEAL_DARK
                elif d2 > 36:
                    pix[x, y] = TEAL_DEEP
                else:
                    pix[x, y] = VOID
                    # Strainer perforated holes
                    if (x + y) % 2 == 0:
                        pix[x, y] = ABYSS
                    else:
                        pix[x, y] = TEAL_DARK
    # Chemical residue stain spreading outward along drainage channels
    for x in range(32):
        if 8 <= x <= 24:
            pix[x, 10] = RESIDUE
            pix[x, 21] = RESIDUE
    return im

def build_floor_stain():
    im = build_floor_plate()
    pix = im.load()
    # Chemical specimen drip puddle stain
    cx, cy = 18, 14
    for y in range(32):
        for x in range(32):
            d = ((x - cx) / 8.0)**2 + ((y - cy) / 6.0)**2
            noise = ((x * 11 + y * 17) % 7 - 3) * 0.1
            if d + noise <= 1.0:
                pix[x, y] = RESIDUE
            elif d + noise <= 1.3:
                pix[x, y] = TEAL_DARK
    return im

def build_landmark_bay04():
    # 64x64 empty containment ring embedded in floor stencilled "BAY 04"
    im = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    pix = im.load()
    cx, cy = 32, 32
    
    # Outer containment foundation pad (circular steel collar)
    for y in range(64):
        for x in range(64):
            d2 = (x - cx)**2 + (y - cy)**2
            if d2 <= 29**2:
                if d2 > 27**2:
                    pix[x, y] = TEAL_HI if y < cy else TEAL_DARK
                elif d2 > 24**2:
                    pix[x, y] = TEAL_BASE
                elif d2 > 22**2:
                    pix[x, y] = TEAL_DEEP
                elif d2 > 19**2:
                    pix[x, y] = TEAL_MID
                elif d2 > 17**2:
                    pix[x, y] = VOID # Recessed glass seating channel
                else:
                    # Inside the empty specimen tank base
                    pix[x, y] = TEAL_DARK
                    if (x + y) % 4 == 0:
                        pix[x, y] = TEAL_DEEP
                        
    # 12 heavy anchor clamp bolts around ring
    import math
    for i in range(12):
        angle = i * (2 * math.pi / 12)
        bx = int(cx + 25.5 * math.cos(angle))
        by = int(cy + 25.5 * math.sin(angle))
        if 0 <= bx < 64 and 0 <= by < 64:
            pix[bx, by] = BOLT
            if by + 1 < 64:
                pix[bx, by + 1] = VOID
                
    # Center suction drainage valve (d2 <= 7^2)
    for y in range(25, 40):
        for x in range(25, 40):
            if (x - cx)**2 + (y - cy)**2 <= 49:
                pix[x, y] = ABYSS
                if (x == cx or y == cy):
                    pix[x, y] = TEAL_DARK # Strainer cross
                    
    # Stencil "BAY 04" across bottom collar (y=50..55)
    def draw_letter(char, ox, oy):
        font = {
            'B': ["##.", "#.#", "##.", "#.#", "##."],
            'A': ["###", "#.#", "###", "#.#", "#.#"],
            'Y': ["#.#", "#.#", ".#.", ".#.", ".#."],
            '0': ["###", "#.#", "#.#", "#.#", "###"],
            '4': ["#.#", "#.#", "###", "..#", "..#"]
        }
        grid = font.get(char, [])
        for r, row in enumerate(grid):
            for c, val in enumerate(row):
                if val == '#':
                    pix[ox + c, oy + r] = STENCIL
                    
    # Render "BAY 04" centered at cx=32
    start_x = 20
    for ch in "BAY":
        draw_letter(ch, start_x, 48)
        start_x += 4
    start_x += 3 # space
    for ch in "04":
        draw_letter(ch, start_x, 48)
        start_x += 4
        
    return im

pl = build_floor_plate()
pl.save(os.path.join(OUT_DIR, "floor_d3_plate.png"))

dr = build_floor_drain()
dr.save(os.path.join(OUT_DIR, "floor_d3_drain.png"))

st = build_floor_stain()
st.save(os.path.join(OUT_DIR, "floor_d3_stain.png"))

b4 = build_landmark_bay04()
b4.save(os.path.join(OUT_DIR, "landmark_d3_bay04.png"))

print("Created Brief A-14 assets successfully.")
