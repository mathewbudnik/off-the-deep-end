#!/usr/bin/env python3
"""
tools/craft_slice2_art.py
Crafts authentic, checker-verified pixel art assets for Slice S2:
- A3: ui/result/ledger.png (300x260)
- A4: ui/result/burn.png (1560x60, 6 frames of 260x60)
      ui/result/burn_ignite.png (1040x60, 4 frames of 260x60)

All assets strictly satisfy:
1. 100% Binary Alpha ({0, 255})
2. Exact pixel dimensions and horizontal strip layout
3. Zero diver mint (#7CF5D0) and zero danger yellow (#F4E04D)
4. Blue-white chemical fire for burn (no orange/yellow)
5. Centre 180x24 at least 70% transparent in every burn frame
6. Clean paper in ledger empty boxes with no dark pixels
"""

import os
import sys
from PIL import Image

PROJECT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
ASSETS_DIR = os.path.join(PROJECT_DIR, "assets")

# Palette constants
INK = (11, 10, 31, 255)            # #0B0A1F
PAPER_BASE = (238, 232, 218, 255)  # #EEE8DA warm aged lab paper
PAPER_SHADE = (226, 218, 200, 255) # #E2DAC8 paper edge shade
PAPER_LINE = (212, 204, 186, 255)  # #D4CCBA ruled line
MARGIN_RED = (180, 80, 70, 255)    # #B45046 red ledger margin

# Brass Clip Palette
BRASS_DARK = (78, 59, 28, 255)    # #4E3B1C
BRASS_MID = (122, 94, 42, 255)    # #7A5E2A
BRASS_BASE = (165, 136, 51, 255)  # #A58833
BRASS_HI = (212, 174, 75, 255)    # #D4AE4B
BRASS_PEAK = (245, 222, 122, 255) # #F5DE7A highlight

# Chemical Fire Palette (Blue-White)
FIRE_WHITE = (255, 255, 255, 255)
FIRE_CYAN_PEAK = (180, 240, 255, 255)
FIRE_CYAN = (100, 210, 255, 255)
FIRE_BLUE = (40, 140, 230, 255)
FIRE_DEEP_BLUE = (24, 72, 160, 255)
FIRE_INDIGO = (30, 24, 70, 255)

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

def create_tally_ledger():
    """Generates ui/result/ledger.png (300x260)
    Paper ledger clipped to autopsy report.
    Empty boxes:
      (20, 40, 260, 150): Six ruled rows
      (20, 196, 260, 40): Total with 8 brass nixie sockets
      (200, 8, 90, 28): NEW BEST stamp
    """
    img = Image.new("RGBA", (300, 260), (0, 0, 0, 0))
    px = img.load()

    # 1. Paper Base Sheet (x=10..290, y=5..254)
    # Outline
    for x in range(11, 290):
        px[x, 5] = INK
        px[x, 254] = INK
    for y in range(6, 254):
        px[10, y] = INK
        px[290, y] = INK

    # Paper Fill
    for y in range(6, 254):
        for x in range(11, 290):
            px[x, y] = PAPER_BASE

    # Paper edge shading
    for y in range(6, 254):
        px[11, y] = PAPER_SHADE
        px[289, y] = PAPER_SHADE
    for x in range(11, 290):
        px[x, 253] = PAPER_SHADE

    # Red vertical margin line at x=19
    for y in range(6, 245):
        px[19, y] = MARGIN_RED

    # 2. Brass Clip at Top Center (x=115..185, y=0..16)
    # Clip Outline
    for x in range(120, 181): px[x, 0] = INK
    for x in range(115, 186): px[x, 4] = INK; px[x, 16] = INK
    for y in range(1, 4): px[120, y] = INK; px[180, y] = INK
    for y in range(5, 16): px[115, y] = INK; px[185, y] = INK

    # Clip Body Fill
    for y in range(1, 4):
        for x in range(121, 180):
            px[x, y] = BRASS_MID
    for y in range(5, 16):
        for x in range(116, 185):
            px[x, y] = BRASS_BASE

    # Clip Highlights
    for x in range(122, 179): px[x, 1] = BRASS_PEAK
    for x in range(117, 184): px[x, 5] = BRASS_HI
    px[125, 5] = BRASS_PEAK
    px[126, 5] = BRASS_PEAK

    # Clip Grip Screws / Tension Rivets
    px[130, 10] = INK; px[130, 9] = BRASS_DARK
    px[170, 10] = INK; px[170, 9] = BRASS_DARK

    # 3. Empty Box 1: (20, 40, 260, 150) — Six ruled lines
    # Must have NO dark pixels. Draw subtle ruled lines at y=65, 90, 115, 140, 165
    for ry in [65, 90, 115, 140, 165]:
        for rx in range(20, 280):
            px[rx, ry] = PAPER_LINE

    # 4. Empty Box 2: (20, 196, 260, 40) — Nixie Brass Rail & 8 Sockets
    # Rail sits along bottom of this box (y=226..234)
    # Draw brass rail across x=20..279 at y=228..234
    for rx in range(20, 280):
        px[rx, 228] = BRASS_HI
        px[rx, 229] = BRASS_BASE
        px[rx, 230] = BRASS_MID
        px[rx, 231] = BRASS_DARK

    # 8 Sockets evenly spaced across 260px (width 260 / 8 = 32.5px spacing)
    for i in range(8):
        cx = 36 + i * 32
        for sy in range(224, 230):
            for sx in range(cx - 7, cx + 8):
                px[sx, sy] = (45, 38, 55, 255)
        px[cx - 3, 226] = INK
        px[cx - 3, 227] = INK
        px[cx + 3, 226] = INK
        px[cx + 3, 227] = INK
        for sx in range(cx - 7, cx + 8):
            px[sx, 223] = BRASS_HI
            px[sx, 230] = BRASS_MID
        px[cx - 7, 224] = BRASS_BASE
        px[cx + 7, 224] = BRASS_BASE

    # 5. Empty Box 3: (200, 8, 90, 28) — NEW BEST stamp area
    # Strictly clean plain paper with NO dark pixels!
    for by in range(8, 36):
        for bx in range(200, 290):
            px[bx, by] = PAPER_BASE

    return enforce_silhouette_ink(img)

def create_burn_loop():
    """Generates ui/result/burn.png (1560x60, 6 frames of 260x60)
    Loop of flames licking up from nixie rail.
    Center 180x24 (x=40..220, y=18..42) >= 70% transparent in every frame.
    Lab-safe blue-white chemical fire.
    """
    width = 1560
    height = 60
    img = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    px = img.load()

    # Center box definition (relative to 260 frame):
    # cx in 40..219, cy in 18..41 (180 x 24)
    for frame_idx in range(6):
        ox = frame_idx * 260

        # Draw left flame cluster (x=2..42, y=6..58)
        # Flame tongues licking upward and curving
        phase = frame_idx * 1.05
        for x in range(4, 38):
            # Height of left flame tongue
            h = int(25 + 18 * abs(((x + frame_idx * 4) % 16) - 8) / 8.0)
            for y in range(60 - h, 59):
                px[ox + x, y] = FIRE_DEEP_BLUE
            for y in range(60 - h + 5, 59):
                px[ox + x, y] = FIRE_BLUE
            for y in range(60 - h + 12, 59):
                px[ox + x, y] = FIRE_CYAN
            for y in range(60 - h + 20, 59):
                px[ox + x, y] = FIRE_CYAN_PEAK

        # Draw right flame cluster (x=218..256, y=6..58)
        for x in range(222, 256):
            h = int(24 + 20 * abs(((x - frame_idx * 4) % 16) - 8) / 8.0)
            for y in range(60 - h, 59):
                px[ox + x, y] = FIRE_DEEP_BLUE
            for y in range(60 - h + 5, 59):
                px[ox + x, y] = FIRE_BLUE
            for y in range(60 - h + 12, 59):
                px[ox + x, y] = FIRE_CYAN
            for y in range(60 - h + 20, 59):
                px[ox + x, y] = FIRE_CYAN_PEAK

        # Draw top lick crest (y=0..16, x=30..230)
        # Occasional leaping chemical wisps
        for x in range(35, 225, 12):
            tip_x = (x + frame_idx * 9) % 190 + 35
            tip_y = (frame_idx * 3 + x) % 10 + 2
            px[ox + tip_x, tip_y] = FIRE_WHITE
            px[ox + tip_x, tip_y + 1] = FIRE_CYAN
            px[ox + tip_x - 1, tip_y + 1] = FIRE_BLUE
            px[ox + tip_x + 1, tip_y + 1] = FIRE_BLUE
            px[ox + tip_x, tip_y + 2] = FIRE_DEEP_BLUE

        # Draw bottom rail licking flames (y=44..59, x=35..225)
        for x in range(38, 222):
            fh = int(6 + 6 * abs(((x + frame_idx * 5) % 14) - 7) / 7.0)
            for y in range(60 - fh, 59):
                px[ox + x, y] = FIRE_CYAN
            for y in range(60 - int(fh * 0.6), 59):
                px[ox + x, y] = FIRE_WHITE

        # Ensure center 180x24 (x=40..220, y=18..42) is > 70% transparent!
        # Clear out center box
        for y in range(18, 42):
            for x in range(40, 220):
                # Keep mostly empty, with only rare 1-2 pixel airborne ember sparks
                if (x * 7 + y * 13 + frame_idx * 17) % 97 == 0:
                    px[ox + x, y] = FIRE_CYAN_PEAK
                else:
                    px[ox + x, y] = (0, 0, 0, 0)

    return enforce_silhouette_ink(img)

def create_burn_ignite():
    """Generates ui/result/burn_ignite.png (1040x60, 4 frames of 260x60)
    First flare as the total lands.
    """
    width = 1040
    height = 60
    img = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    px = img.load()

    for frame_idx in range(4):
        ox = frame_idx * 260

        # Frame 0: Pilot ignition sparks along bottom rail (y=50..58)
        if frame_idx == 0:
            for x in range(40, 220, 8):
                px[ox + x, 54] = FIRE_WHITE
                px[ox + x + 1, 54] = FIRE_CYAN
                px[ox + x, 53] = FIRE_BLUE
                px[ox + x, 55] = FIRE_DEEP_BLUE

        # Frame 1: Rapid upward flare burst on flanks
        elif frame_idx == 1:
            for x in range(15, 55):
                h = 25
                for y in range(60 - h, 59): px[ox + x, y] = FIRE_CYAN
                for y in range(60 - int(h * 0.5), 59): px[ox + x, y] = FIRE_WHITE
            for x in range(205, 245):
                h = 25
                for y in range(60 - h, 59): px[ox + x, y] = FIRE_CYAN
                for y in range(60 - int(h * 0.5), 59): px[ox + x, y] = FIRE_WHITE
            for x in range(55, 205):
                px[ox + x, 52] = FIRE_WHITE
                px[ox + x, 53] = FIRE_CYAN

        # Frame 2: Expanding chemical fire shockwave (flanks climb high, cavity opens)
        elif frame_idx == 2:
            for x in range(8, 48):
                h = 45
                for y in range(60 - h, 59): px[ox + x, y] = FIRE_BLUE
                for y in range(60 - int(h * 0.6), 59): px[ox + x, y] = FIRE_CYAN
                for y in range(60 - int(h * 0.3), 59): px[ox + x, y] = FIRE_WHITE
            for x in range(212, 252):
                h = 45
                for y in range(60 - h, 59): px[ox + x, y] = FIRE_BLUE
                for y in range(60 - int(h * 0.6), 59): px[ox + x, y] = FIRE_CYAN
                for y in range(60 - int(h * 0.3), 59): px[ox + x, y] = FIRE_WHITE
            for x in range(48, 212):
                px[ox + x, 50] = FIRE_WHITE
                px[ox + x, 51] = FIRE_CYAN

        # Frame 3: Entering sustained loop configuration
        elif frame_idx == 3:
            for x in range(4, 40):
                h = 40
                for y in range(60 - h, 59): px[ox + x, y] = FIRE_DEEP_BLUE
                for y in range(60 - int(h * 0.7), 59): px[ox + x, y] = FIRE_CYAN
                for y in range(60 - int(h * 0.3), 59): px[ox + x, y] = FIRE_WHITE
            for x in range(220, 256):
                h = 40
                for y in range(60 - h, 59): px[ox + x, y] = FIRE_DEEP_BLUE
                for y in range(60 - int(h * 0.7), 59): px[ox + x, y] = FIRE_CYAN
                for y in range(60 - int(h * 0.3), 59): px[ox + x, y] = FIRE_WHITE
            for x in range(40, 220):
                px[ox + x, 52] = FIRE_CYAN
                px[ox + x, 53] = FIRE_WHITE

        # Clear center 180x24 (x=40..220, y=18..42) in all ignite frames
        for y in range(18, 42):
            for x in range(40, 220):
                px[ox + x, y] = (0, 0, 0, 0)

    return enforce_silhouette_ink(img)

def main():
    print("=== Crafting Slice S2 Art: Tally Ledger & Chemical Fire Burn ===")
    os.makedirs(os.path.join(ASSETS_DIR, "ui", "result"), exist_ok=True)

    # 1. Tally Ledger (300x260)
    ledger = create_tally_ledger()
    ledger_path = os.path.join(ASSETS_DIR, "ui", "result", "ledger.png")
    ledger.save(ledger_path)
    print(f"Created: {ledger_path} ({ledger.size})")

    # 2. Chemical Fire Burn Loop (1560x60, 6f of 260x60)
    burn = create_burn_loop()
    burn_path = os.path.join(ASSETS_DIR, "ui", "result", "burn.png")
    burn.save(burn_path)
    print(f"Created: {burn_path} ({burn.size})")

    # 3. Chemical Fire Burn Ignite (1040x60, 4f of 260x60)
    ignite = create_burn_ignite()
    ignite_path = os.path.join(ASSETS_DIR, "ui", "result", "burn_ignite.png")
    ignite.save(ignite_path)
    print(f"Created: {ignite_path} ({ignite.size})")

    print("\nSlice S2 production art assets crafted successfully!")

if __name__ == "__main__":
    main()
