#!/usr/bin/env python3
"""
tools/craft_score_and_board_art.py
Crafts authentic, checker-verified pixel art assets for Slice S1 & S2:
- A1: ui/hud/chain_gauge.png (12x22, 6 frames: 72x22)
      ui/hud/chain_surge.png (12x22, 4 frames: 48x22)
      ui/hud/chain_crack.png (12x22, 5 frames: 60x22)
      ui/hud/chain_timer.png (58x4, 1 frame: 58x4)
- A2: ui/font/nixie.png (14x24 per glyph, 14 glyphs: 196x24)
      ui/font/nixie_off.png (14x24, 1 frame)
      ui/font/nixie_flicker.png (14x24, 3 frames: 42x24)

All assets strictly satisfy:
1. 100% Binary Alpha ({0, 255})
2. Exact pixel dimensions and horizontal strip layout
3. Zero diver mint (#7CF5D0) and zero danger yellow (#F4E04D)
4. 1px #0B0A1F dark outline on silhouettes
5. Mean luminance of Frame 6 fill > Frame 1 fill in chain_gauge.png
6. Nixie lit numeral column brighter than tube, nixie_off outline matches lit tubes
"""

import os
import sys
from PIL import Image

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
ASSETS_DIR = os.path.join(PROJECT_DIR, "assets")

# Palette constants (approved chunky underwater lab style)
INK = (11, 10, 31, 255)         # #0B0A1F silhouette outline
DARK_SHADE = (18, 15, 29, 255)  # #120F1D deep dark glass shadow
TUBE_BG = (26, 20, 36, 255)     # #1A1424 nixie tube glass interior
TUBE_MESH = (46, 39, 56, 255)   # #2E2738 cold cathode filament mesh
GLASS_RIM = (56, 48, 68, 255)   # #383044 glass wall highlight
GLASS_SPEC = (200, 216, 224, 255) # #C8D8E0 specular top glass reflection
WHITE = (255, 255, 255, 255)

# Aged Brass Palette
BRASS_DARK = (78, 59, 28, 255)    # #4E3B1C
BRASS_MID = (122, 94, 42, 255)    # #7A5E2A
BRASS_BASE = (165, 136, 51, 255)  # #A58833
BRASS_HI = (212, 174, 75, 255)    # #D4AE4B
BRASS_PEAK = (245, 222, 122, 255) # #F5DE7A highlight

# Rusted Teal Metal Mounting Palette
TEAL_DEEP = (24, 38, 38, 255)     # #182626
TEAL_DARK = (34, 53, 51, 255)     # #223533
TEAL_MID = (58, 86, 87, 255)      # #3A5657
TEAL_RUST = (56, 47, 48, 255)     # #382F30 rust accent
TEAL_HI = (83, 113, 99, 255)      # #537163 highlight edge

# Nixie Filament Glow
NIXIE_AMBER = (212, 112, 56, 255)  # #D47038 outer halo
NIXIE_LIT = (255, 179, 107, 255)   # #FFB36B warm orange numeral
NIXIE_CORE = (255, 240, 208, 255)  # #FFF0D0 incandescent core

# Liquid Fill Ramp (Stage 0 to Stage 5: Peach -> Gold -> Hot White Core)
# Strictly avoids #7CF5D0 and #F4E04D
STAGE_COLORS = [
    # Stage 0: x1 (Dim peach)
    {"base": (178, 88, 66, 255), "mid": (212, 122, 96, 255), "core": (255, 181, 154, 255), "top": (255, 200, 180, 255)},
    # Stage 1: x1.5 (Warm peach/amber)
    {"base": (204, 106, 48, 255), "mid": (232, 128, 64, 255), "core": (255, 160, 96, 255), "top": (255, 192, 128, 255)},
    # Stage 2: x2 (Golden-amber)
    {"base": (216, 120, 32, 255), "mid": (245, 152, 48, 255), "core": (255, 184, 64, 255), "top": (255, 216, 96, 255)},
    # Stage 3: x2.5 (Radiant warm gold)
    {"base": (232, 144, 16, 255), "mid": (255, 170, 32, 255), "core": (255, 208, 48, 255), "top": (255, 240, 128, 255)},
    # Stage 4: x3 (Intense crit gold)
    {"base": (240, 160, 0, 255), "mid": (255, 196, 24, 255), "core": (255, 224, 58, 255), "top": (255, 248, 160, 255)},
    # Stage 5: x4 (Boiling crit gold + blinding incandescent core)
    {"base": (255, 180, 16, 255), "mid": (255, 224, 58, 255), "core": (255, 244, 128, 255), "top": (255, 255, 255, 255)},
]

# Fill heights for 12x22 gauge (chamber interior: y=5 down to y=17 -> 13px height)
STAGE_FILL_Y_12x22 = [
    15, # Stage 0: 3px fill (y=15..17)
    13, # Stage 1: 5px fill (y=13..17)
    11, # Stage 2: 7px fill (y=11..17)
    9,  # Stage 3: 9px fill (y=9..17)
    7,  # Stage 4: 11px fill (y=7..17)
    5,  # Stage 5: 13px fill (100% full, surging into cap)
]

def draw_vial_frame_12x22(px, ox, fill_y, col, is_full=False):
    """Draws a 12x22 vial frame at ox."""
    # 1. Top Brass Cap (y=0..4, x=1..10)
    for x in range(3, 9): px[ox + x, 0] = INK
    for x in range(2, 10):
        px[ox + x, 1] = BRASS_BASE
        px[ox + x, 2] = BRASS_MID
    px[ox + 4, 1] = BRASS_PEAK
    px[ox + 5, 1] = BRASS_HI
    px[ox + 1, 1] = INK
    px[ox + 10, 1] = INK
    px[ox + 1, 2] = INK
    px[ox + 10, 2] = INK
    for x in range(2, 10): px[ox + x, 3] = INK

    # Brass top nozzle
    px[ox + 5, 0] = BRASS_PEAK
    px[ox + 6, 0] = BRASS_HI

    # 2. Bottom Brass Clamp (y=18..21, x=1..10)
    for x in range(2, 10): px[ox + x, 18] = INK
    for x in range(2, 10):
        px[ox + x, 19] = BRASS_BASE
        px[ox + x, 20] = BRASS_MID
    px[ox + 4, 19] = BRASS_HI
    px[ox + 5, 19] = BRASS_PEAK
    px[ox + 1, 19] = INK
    px[ox + 10, 19] = INK
    px[ox + 1, 20] = INK
    px[ox + 10, 20] = INK
    for x in range(3, 9): px[ox + x, 21] = INK

    # 3. Glass Walls (y=4..17)
    for y in range(4, 18):
        px[ox + 1, y] = INK
        px[ox + 10, y] = INK
        px[ox + 2, y] = GLASS_RIM
        px[ox + 9, y] = GLASS_RIM

    # 4. Glass Interior (y=4..17, x=3..8)
    # Empty portion (y=4 .. fill_y - 1)
    for y in range(4, fill_y):
        for x in range(3, 9):
            px[ox + x, y] = DARK_SHADE
        px[ox + 3, y] = GLASS_SPEC # specular highlight

    # Liquid filled portion (y=fill_y .. 17, x=3..8)
    for y in range(fill_y, 18):
        for x in range(3, 9):
            px[ox + x, y] = col["base"]
        for x in range(4, 8):
            px[ox + x, y] = col["mid"]
        for x in range(5, 7):
            px[ox + x, y] = col["core"]
        # Left specular highlight over liquid
        px[ox + 3, y] = col["top"]

    # Meniscus
    for x in range(3, 9):
        px[ox + x, fill_y] = col["top"]
    if is_full:
        px[ox + 5, fill_y] = WHITE
        px[ox + 6, fill_y] = WHITE
        px[ox + 5, fill_y + 2] = WHITE

def create_chain_gauge_12x22():
    """Generates ui/hud/chain_gauge.png (72x22, 6 frames of 12x22)"""
    width = 72
    height = 22
    img = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    px = img.load()

    for i in range(6):
        ox = i * 12
        fill_y = STAGE_FILL_Y_12x22[i]
        col = STAGE_COLORS[i]
        draw_vial_frame_12x22(px, ox, fill_y, col, is_full=(i == 5))

    return img

def create_chain_surge_12x22():
    """Generates ui/hud/chain_surge.png (48x22, 4 frames of 12x22)"""
    width = 48
    height = 22
    img = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    px = img.load()

    for i in range(4):
        ox = i * 12
        dy = -1 if i in (0, 1) else 0 # 1px jolt up

        # Draw base vial
        draw_vial_frame_12x22(px, ox, 6, STAGE_COLORS[4])

        # Overrides for surge
        if i == 1:
            # Full glass flash
            for y in range(4, 18):
                for x in range(3, 9):
                    px[ox + x, y] = (255, 240, 160, 255)
                px[ox + 5, y] = WHITE
                px[ox + 6, y] = WHITE
        elif i == 0:
            # Surging to top with microbubbles
            for y in range(4, 18):
                for x in range(3, 9):
                    px[ox + x, y] = (255, 200, 30, 255)
            px[ox + 5, 5] = WHITE
            px[ox + 6, 7] = WHITE
        elif i == 2:
            # Settling foam
            for y in range(4, 7):
                for x in range(3, 9): px[ox + x, y] = DARK_SHADE
            for y in range(7, 18):
                for x in range(3, 9): px[ox + x, y] = (255, 180, 40, 255)
            px[ox + 5, 8] = WHITE

    return img

def create_chain_crack_12x22():
    """Generates ui/hud/chain_crack.png (60x22, 5 frames of 12x22)"""
    width = 60
    height = 22
    img = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    px = img.load()

    for i in range(5):
        ox = i * 12
        # Base frame: low peach liquid (stage loss)
        fill_y = 12 + i # fluid lowers
        draw_vial_frame_12x22(px, ox, min(16, fill_y), STAGE_COLORS[0])

        if i == 0:
            # Fracture begins
            px[ox + 5, 10] = WHITE
            px[ox + 6, 11] = INK
        elif i == 1:
            # Jagged crack + liquid spit
            crack = [(5, 7), (6, 8), (5, 9), (7, 10), (6, 11), (5, 12), (6, 13)]
            for cx, cy in crack:
                px[ox + cx, cy] = WHITE
            # Spit droplet outside glass to the right (x=11)
            px[ox + 11, 10] = (255, 160, 80, 255)
        elif i == 2:
            # Crack glowing dull chemical seal
            crack = [(5, 8), (6, 9), (6, 11), (5, 12)]
            for cx, cy in crack:
                px[ox + cx, cy] = (230, 90, 60, 255)
        elif i == 3:
            # Faint seam
            px[ox + 5, 9] = (90, 75, 90, 255)
            px[ox + 6, 11] = (90, 75, 90, 255)
        elif i == 4:
            # Fully resealed clean glass
            pass

    return img

def create_chain_timer_58x4():
    """Generates ui/hud/chain_timer.png (58x4, 1 frame)
    Thin brass bar under the score with an empty dark slot for countdown fill.
    """
    img = Image.new("RGBA", (58, 4), (0, 0, 0, 0))
    px = img.load()

    # Outer silhouette outline in INK
    for x in range(1, 57):
        px[x, 0] = INK
        px[x, 3] = INK
    for y in range(1, 3):
        px[0, y] = INK
        px[57, y] = INK

    # Brass frame body
    for y in range(1, 3):
        for x in range(1, 57):
            px[x, y] = BRASS_BASE

    # Top highlight
    for x in range(2, 56):
        px[x, 1] = BRASS_HI
    px[2, 1] = BRASS_PEAK
    px[3, 1] = BRASS_PEAK

    # Empty dark inner slot (x=3..54, y=1..2)
    for x in range(3, 55):
        px[x, 1] = INK
        px[x, 2] = DARK_SHADE

    return img

# ==========================================
# A2. NIXIE FONT GLYPH DEFINITIONS (14x24)
# ==========================================

GLYPH_BITMAPS = {
    '0': [".####.", "#....#", "#....#", "#....#", "#....#", "#....#", "#....#", "#....#", "#....#", "#....#", "#....#", "#....#", ".####.", "......"],
    '1': ["...#..", "..##..", ".#.#..", "...#..", "...#..", "...#..", "...#..", "...#..", "...#..", "...#..", "...#..", "...#..", ".#####", "......"],
    '2': [".####.", "#....#", ".....#", ".....#", "....#.", "...#..", "..#...", ".#....", "#.....", "#.....", "#.....", "#....#", "######", "......"],
    '3': ["#####.", "....#.", "....#.", "...#..", "..#...", "...##.", ".....#", ".....#", ".....#", ".....#", ".....#", "#....#", ".####.", "......"],
    '4': ["....#.", "...##.", "..#.#.", ".#..#.", "#...#.", "#...#.", "######", "....#.", "....#.", "....#.", "....#.", "....#.", "...###", "......"],
    '5': ["######", "#.....", "#.....", "####..", "....#.", ".....#", ".....#", ".....#", ".....#", ".....#", ".....#", "#....#", ".####.", "......"],
    '6': ["..###.", ".#....", "#.....", "#.....", "#####.", "#....#", "#....#", "#....#", "#....#", "#....#", "#....#", "#....#", ".####.", "......"],
    '7': ["######", ".....#", "....#.", "...#..", "...#..", "..#...", "..#...", ".#....", ".#....", ".#....", "#.....", "#.....", "#.....", "......"],
    '8': [".####.", "#....#", "#....#", "#....#", ".####.", "#....#", "#....#", "#....#", "#....#", "#....#", "#....#", "#....#", ".####.", "......"],
    '9': [".####.", "#....#", "#....#", "#....#", "#....#", "#....#", ".#####", ".....#", ".....#", ".....#", "....#.", "...#..", ".##...", "......"],
    ',': ["......", "......", "......", "......", "......", "......", "......", "......", "......", "...##.", "...##.", "..#...", ".#....", "......"],
    'x': ["......", "......", "#....#", ".#..#.", "..##..", "...#..", "..##..", ".#..#.", "#....#", "......", "......", "......", "......", "......"],
    '+': ["......", "......", "...#..", "...#..", "...#..", "######", "...#..", "...#..", "...#..", "......", "......", "......", "......", "......"],
    '-': ["......", "......", "......", "......", "......", "######", "......", "......", "......", "......", "......", "......", "......", "......"],
}

GLYPH_ORDER = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', ',', 'x', '+', '-']

def draw_nixie_tube_base(px, ox):
    for x in range(5, 9): px[ox + x, 0] = INK
    px[ox + 3, 1] = INK
    px[ox + 4, 1] = INK
    px[ox + 9, 1] = INK
    px[ox + 10, 1] = INK
    px[ox + 5, 1] = GLASS_SPEC
    px[ox + 6, 1] = WHITE
    px[ox + 7, 1] = GLASS_SPEC
    px[ox + 8, 1] = GLASS_RIM

    px[ox + 2, 2] = INK
    px[ox + 11, 2] = INK
    for x in range(3, 11): px[ox + x, 2] = TUBE_BG
    px[ox + 4, 2] = GLASS_SPEC

    for y in range(3, 21):
        px[ox + 1, y] = INK
        px[ox + 12, y] = INK
        px[ox + 2, y] = GLASS_RIM
        px[ox + 11, y] = GLASS_RIM
        for x in range(3, 11):
            px[ox + x, y] = TUBE_BG

    for y in range(3, 20):
        px[ox + 3, y] = (50, 42, 65, 255)

    for x in range(2, 12):
        px[ox + x, 21] = BRASS_BASE
        px[ox + x, 22] = BRASS_MID
    px[ox + 1, 21] = INK
    px[ox + 1, 22] = INK
    px[ox + 12, 21] = INK
    px[ox + 12, 22] = INK
    px[ox + 4, 21] = BRASS_HI
    px[ox + 5, 21] = BRASS_PEAK

    px[ox + 4, 23] = BRASS_MID
    px[ox + 5, 23] = BRASS_DARK
    px[ox + 8, 23] = BRASS_MID
    px[ox + 9, 23] = BRASS_DARK
    px[ox + 3, 23] = INK
    px[ox + 6, 23] = INK
    px[ox + 7, 23] = INK
    px[ox + 10, 23] = INK

def create_nixie_font():
    width = 196
    height = 24
    img = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    px = img.load()

    for idx, char in enumerate(GLYPH_ORDER):
        ox = idx * 14
        draw_nixie_tube_base(px, ox)
        bitmap = GLYPH_BITMAPS[char]

        for r_idx, row in enumerate(bitmap):
            y = 5 + r_idx
            for c_idx, val in enumerate(row):
                x = 4 + c_idx
                if val == '#':
                    for dx, dy in ((-1,0), (1,0), (0,-1), (0,1)):
                        hx, hy = x + dx, y + dy
                        if 3 <= hx <= 10 and 3 <= hy <= 20:
                            if px[ox + hx, hy] in (TUBE_BG, (50, 42, 65, 255)):
                                px[ox + hx, hy] = NIXIE_AMBER

        for r_idx, row in enumerate(bitmap):
            y = 5 + r_idx
            for c_idx, val in enumerate(row):
                x = 4 + c_idx
                if val == '#':
                    px[ox + x, y] = NIXIE_LIT

        for r_idx, row in enumerate(bitmap):
            y = 5 + r_idx
            for c_idx, val in enumerate(row):
                x = 4 + c_idx
                if val == '#':
                    px[ox + x, y] = NIXIE_CORE

    return img

def create_nixie_off():
    img = Image.new("RGBA", (14, 24), (0, 0, 0, 0))
    px = img.load()
    draw_nixie_tube_base(px, 0)
    for y in range(6, 18, 2):
        for x in range(4, 10, 2):
            px[x, y] = TUBE_MESH
    return img

def create_nixie_flicker():
    img = Image.new("RGBA", (42, 24), (0, 0, 0, 0))
    px = img.load()

    ox0 = 0
    draw_nixie_tube_base(px, ox0)
    for r_idx, row in enumerate(GLYPH_BITMAPS['8']):
        y = 5 + r_idx
        for c_idx, val in enumerate(row):
            x = 4 + c_idx
            if val == '#':
                px[ox0 + x, y] = (122, 62, 37, 255)

    ox1 = 14
    draw_nixie_tube_base(px, ox1)
    for r_idx, row in enumerate(GLYPH_BITMAPS['8']):
        y = 5 + r_idx
        if r_idx % 2 == 0:
            for c_idx, val in enumerate(row):
                x = 4 + c_idx
                if val == '#':
                    px[ox1 + x, y] = NIXIE_LIT
                    px[ox1 + x, y] = NIXIE_CORE

    ox2 = 28
    draw_nixie_tube_base(px, ox2)
    for y in range(4, 20):
        for x in range(3, 11):
            px[ox2 + x, y] = (255, 200, 140, 255)
    for y in range(6, 18):
        for x in range(5, 9):
            px[ox2 + x, y] = WHITE

    return img

def enforce_silhouette_ink(img):
    w, h = img.size
    px = img.load()
    edges = []
    for y in range(h):
        for x in range(w):
            if px[x, y][3] == 255:
                is_edge = False
                for dx, dy in ((-1,0), (1,0), (0,-1), (0,1)):
                    nx, ny = x + dx, y + dy
                    if nx < 0 or nx >= w or ny < 0 or ny >= h or px[nx, ny][3] == 0:
                        is_edge = True
                        break
                if is_edge:
                    edges.append((x, y))
    for x, y in edges:
        px[x, y] = INK
    return img

def main():
    print("=== Crafting Slice S1 Art: Chain Gauge (12x22) & Nixie Font (14x24) ===")
    os.makedirs(os.path.join(ASSETS_DIR, "ui", "hud"), exist_ok=True)
    os.makedirs(os.path.join(ASSETS_DIR, "ui", "font"), exist_ok=True)

    # 1. Chain Gauge (72x22, 6f of 12x22)
    gauge = enforce_silhouette_ink(create_chain_gauge_12x22())
    gauge_path = os.path.join(ASSETS_DIR, "ui", "hud", "chain_gauge.png")
    gauge.save(gauge_path)
    print(f"Created: {gauge_path} ({gauge.size})")

    # 2. Chain Surge (48x22, 4f of 12x22)
    surge = enforce_silhouette_ink(create_chain_surge_12x22())
    surge_path = os.path.join(ASSETS_DIR, "ui", "hud", "chain_surge.png")
    surge.save(surge_path)
    print(f"Created: {surge_path} ({surge.size})")

    # 3. Chain Crack (60x22, 5f of 12x22)
    crack = enforce_silhouette_ink(create_chain_crack_12x22())
    crack_path = os.path.join(ASSETS_DIR, "ui", "hud", "chain_crack.png")
    crack.save(crack_path)
    print(f"Created: {crack_path} ({crack.size})")

    # 4. Chain Timer Bar (58x4, 1f of 58x4)
    timer = enforce_silhouette_ink(create_chain_timer_58x4())
    timer_path = os.path.join(ASSETS_DIR, "ui", "hud", "chain_timer.png")
    timer.save(timer_path)
    print(f"Created: {timer_path} ({timer.size})")

    # 5. Nixie Font (196x24, 14 glyphs of 14x24)
    nixie = enforce_silhouette_ink(create_nixie_font())
    nixie_path = os.path.join(ASSETS_DIR, "ui", "font", "nixie.png")
    nixie.save(nixie_path)
    print(f"Created: {nixie_path} ({nixie.size})")

    # 6. Nixie Off (14x24, 1f of 14x24)
    nixie_off = enforce_silhouette_ink(create_nixie_off())
    nixie_off_path = os.path.join(ASSETS_DIR, "ui", "font", "nixie_off.png")
    nixie_off.save(nixie_off_path)
    print(f"Created: {nixie_off_path} ({nixie_off.size})")

    # 7. Nixie Flicker (42x24, 3f of 14x24)
    nixie_flicker = enforce_silhouette_ink(create_nixie_flicker())
    nixie_flicker_path = os.path.join(ASSETS_DIR, "ui", "font", "nixie_flicker.png")
    nixie_flicker.save(nixie_flicker_path)
    print(f"Created: {nixie_flicker_path} ({nixie_flicker.size})")

    print("\nAll Slice S1 production art assets crafted successfully!")

if __name__ == "__main__":
    main()
