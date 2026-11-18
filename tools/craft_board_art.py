#!/usr/bin/env python3
"""
tools/craft_board_art.py
Crafts authentic, chunky 16-bit arcade pixel art for Slices S3 & S4:
- A5: ui/board/row.png (350x44)
      ui/board/row_you.png (350x44)
      ui/board/badge_1.png (36x36, Gold)
      ui/board/badge_2.png (36x36, Silver)
      ui/board/badge_3.png (36x36, Copper)
      ui/board/histogram.png (350x90)
      ui/board/rival_tag.png (160x24)
      ui/board/stat_tab.png (70x28)
      ui/board/stat_tab_on.png (70x28)
- A6: ui/board/run_file.png (360x600)
      ui/board/run_file_watch.png (200x56)
      ui/board/run_file_watch_on.png (200x56)

Enforces:
1. 100% Binary Alpha ({0, 255})
2. Exact pixel dimensions
3. Zero diver mint (#7CF5D0) and zero danger yellow (#F4E04D)
4. Inset boxes strictly free of detail (within +-8 of base color)
5. 1px #0B0A1F dark outline on silhouettes
6. Claude's wanted next-pass details:
   - folder as aged manila card with brass paper-clip & top tab, faint ruled lines in ledger box
   - WATCH key with engraved play-arrow on left (x < 60)
   - stat tabs with lighter top edge so 'on' tab reads raised
"""

import os
from PIL import Image

PROJECT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
ASSETS_DIR = os.path.join(PROJECT_DIR, "assets", "ui", "board")
os.makedirs(ASSETS_DIR, exist_ok=True)

INK = (11, 10, 31, 255)            # #0B0A1F
TRANS = (0, 0, 0, 0)
ROW_INSET = (16, 22, 28, 255)      # Clean dark plate inset
CRT_SCREEN = (13, 17, 24, 255)     # Clean dark CRT screen

# Aged Brass Palette
BRASS_DARK = (72, 48, 18, 255)
BRASS_MID = (130, 96, 38, 255)
BRASS_BASE = (175, 134, 52, 255)
BRASS_HI = (218, 175, 76, 255)
BRASS_PEAK = (255, 230, 135, 255)

# Rusted Teal Metal Palette
TEAL_DEEP = (18, 30, 30, 255)
TEAL_DARK = (28, 48, 46, 255)
TEAL_MID = (48, 78, 76, 255)
TEAL_HI = (72, 110, 106, 255)
TEAL_PEAK = (102, 148, 142, 255)
RUST_DARK = (52, 36, 28, 255)
RUST_MID = (84, 54, 38, 255)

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

# ==============================================================================
# 1. ROW & ROW_YOU (350x44)
# ==============================================================================
def create_board_row(is_you=False):
    w, h = 350, 44
    img = Image.new("RGBA", (w, h), TRANS)
    px = img.load()

    # Outer body fill
    for y in range(h):
        for x in range(w):
            # Chamfer 1px corners
            if (x == 0 and y == 0) or (x == w - 1 and y == 0) or \
               (x == 0 and y == h - 1) or (x == w - 1 and y == h - 1):
                continue
            px[x, y] = INK

    # Perimeter metal plate & dividing rib
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            v = TEAL_MID
            if (x * 7 + y * 13) % 29 == 0: v = TEAL_DARK
            elif (x * 11 + y * 5) % 31 == 0: v = TEAL_HI
            elif (x + y) % 47 == 0: v = RUST_MID
            px[x, y] = v

    if is_you:
        # Warm gleaming brass trim for player's row
        for x in range(1, w - 1):
            px[x, 1] = BRASS_PEAK if x % 3 != 0 else BRASS_HI
            px[x, 2] = BRASS_HI if x % 2 == 0 else BRASS_BASE
            px[x, h - 3] = BRASS_BASE
            px[x, h - 2] = BRASS_DARK
        for y in range(1, h - 1):
            px[1, y] = BRASS_HI
            px[2, y] = BRASS_BASE
            px[w - 3, y] = BRASS_BASE
            px[w - 2, y] = BRASS_DARK
        # Brass divider rib between badge and body
        for y in range(1, h - 1):
            px[40, y] = BRASS_DARK
            px[41, y] = BRASS_HI
            px[42, y] = BRASS_BASE
            px[43, y] = BRASS_DARK
    else:
        # Standard industrial teal plate
        for x in range(1, w - 1):
            px[x, 1] = TEAL_PEAK if x % 2 == 0 else TEAL_HI
            px[x, h - 2] = TEAL_DEEP
        for y in range(1, h - 1):
            px[1, y] = TEAL_HI
            px[w - 2, y] = TEAL_DEEP
        # Dividing strut
        for y in range(1, h - 1):
            px[40, y] = TEAL_DEEP
            px[41, y] = TEAL_HI
            px[42, y] = TEAL_MID
            px[43, y] = TEAL_DARK

    # Heavy round rivets on perimeter flanges
    rivet_pts = [(2, 2), (347, 2), (2, 41), (347, 41), (41, 2), (41, 41)]
    for rx, ry in rivet_pts:
        px[rx, ry] = BRASS_PEAK if is_you else BRASS_HI
        if rx + 1 < w - 1: px[rx + 1, ry] = BRASS_MID
        if ry + 1 < h - 1: px[rx, ry + 1] = BRASS_DARK

    # INSET BOXES (strictly clean, one color +-8):
    for y in range(4, 40):
        for x in range(4, 40):
            px[x, y] = ROW_INSET
    for y in range(4, 40):
        for x in range(44, 346):
            px[x, y] = ROW_INSET

    return enforce_silhouette_ink(img)

# ==============================================================================
# 2. BADGES 1, 2, 3 (36x36)
# ==============================================================================
def create_badge(tier):
    w, h = 36, 36
    img = Image.new("RGBA", (w, h), TRANS)
    px = img.load()

    for y in range(h):
        for x in range(w):
            if (x <= 1 and y <= 1) or (x >= w - 2 and y <= 1) or \
               (x <= 1 and y >= h - 2) or (x >= w - 2 and y >= h - 2):
                continue
            px[x, y] = INK

    if tier == 1:
        spec = (255, 240, 160, 255)
        hi = (235, 195, 75, 255)
        base = (185, 140, 40, 255)
        dark = (115, 80, 20, 255)
        bg = (38, 28, 12, 255)
    elif tier == 2:
        spec = (255, 255, 255, 255)
        hi = (215, 228, 240, 255)
        base = (155, 170, 185, 255)
        dark = (85, 100, 115, 255)
        bg = (24, 30, 38, 255)
    else:
        spec = (255, 205, 165, 255)
        hi = (225, 135, 75, 255)
        base = (165, 85, 40, 255)
        dark = (95, 45, 20, 255)
        bg = (36, 18, 14, 255)

    for y in range(2, h - 2):
        for x in range(2, w - 2):
            px[x, y] = base

    for x in range(2, w - 2):
        px[x, 2] = spec if x % 2 == 0 else hi
        px[x, 3] = hi
        px[x, h - 3] = dark
    for y in range(2, h - 2):
        px[2, y] = hi
        px[w - 3, y] = dark

    # Corner stud rivets
    for rx, ry in [(4, 4), (31, 4), (4, 31), (31, 31)]:
        px[rx, ry] = spec
        px[rx + 1, ry] = hi
        px[rx, ry + 1] = dark
        px[rx + 1, ry + 1] = dark

    # Clean dark recessed medal well (x=6..29, y=6..29)
    for y in range(6, 30):
        for x in range(6, 30):
            px[x, y] = bg

    return enforce_silhouette_ink(img)

# ==============================================================================
# 3. HISTOGRAM CRT (350x90)
# ==============================================================================
def create_histogram():
    w, h = 350, 90
    img = Image.new("RGBA", (w, h), TRANS)
    px = img.load()

    for y in range(h):
        for x in range(w):
            if (x <= 1 and y <= 1) or (x >= w - 2 and y <= 1) or \
               (x <= 1 and y >= h - 2) or (x >= w - 2 and y >= h - 2):
                continue
            px[x, y] = INK

    for y in range(1, h - 1):
        for x in range(1, w - 1):
            px[x, y] = TEAL_DARK

    for x in range(1, w - 1):
        px[x, 1] = TEAL_HI if x % 2 == 0 else TEAL_MID
        px[x, 2] = TEAL_MID
        px[x, h - 2] = TEAL_DEEP

    # Brass inner bezel border around screen (x=16..334, y=8..82)
    for x in range(14, 336):
        px[x, 6] = BRASS_HI
        px[x, 7] = BRASS_BASE
        px[x, 83] = BRASS_DARK
        px[x, 84] = BRASS_DARK
    for y in range(6, 85):
        px[14, y] = BRASS_HI
        px[15, y] = BRASS_BASE
        px[335, y] = BRASS_DARK

    # Corner mounting hex bolts
    for bx, by in [(6, 5), (343, 5), (6, 83), (343, 83)]:
        px[bx, by] = BRASS_PEAK
        px[bx + 1, by] = BRASS_HI
        px[bx, by + 1] = BRASS_MID
        px[bx + 1, by + 1] = BRASS_DARK

    # Cooling vents
    for vx in range(40, 310, 12):
        px[vx, 87] = INK
        px[vx + 1, 87] = INK

    for y in range(8, 83):
        for x in range(16, 335):
            px[x, y] = CRT_SCREEN

    return enforce_silhouette_ink(img)

# ==============================================================================
# 4. RIVAL TAG (160x24)
# ==============================================================================
def create_rival_tag():
    w, h = 160, 24
    img = Image.new("RGBA", (w, h), TRANS)
    px = img.load()

    PAPER_BASE = (236, 228, 210, 255)
    PAPER_SHADOW = (205, 196, 178, 255)
    TWINE_MID = (165, 138, 92, 255)
    TWINE_DARK = (110, 88, 52, 255)

    for y in range(2, h - 2):
        for x in range(14, w - 1):
            px[x, y] = PAPER_BASE

    for y in range(h):
        for x in range(w):
            if x >= 14:
                if y == 1 or y == h - 2:
                    px[x, y] = INK
            elif 6 <= x < 14:
                if 4 <= y <= h - 5:
                    px[x, y] = PAPER_BASE
                if y == 3 or y == h - 4 or x == 6:
                    px[x, y] = INK

    for ey in range(9, 15):
        for ex in range(8, 14):
            px[ex, ey] = BRASS_BASE
    px[9, 10] = BRASS_PEAK
    px[12, 13] = BRASS_DARK
    px[10, 11] = INK; px[11, 11] = INK
    px[10, 12] = INK; px[11, 12] = INK

    twine_pts = [(0, 11), (1, 11), (2, 10), (3, 10), (4, 11), (5, 11), (6, 12), (7, 12)]
    for tx, ty in twine_pts:
        px[tx, ty] = TWINE_MID
        if ty + 1 < h: px[tx, ty + 1] = TWINE_DARK

    for x in range(14, w - 1):
        px[x, 2] = (248, 242, 230, 255)
        px[x, h - 3] = PAPER_SHADOW

    return enforce_silhouette_ink(img)

# ==============================================================================
# 5. STAT TABS (70x28, stat_tab.png & stat_tab_on.png)
# Lighter top edge so on tab reads as raised!
# ==============================================================================
def create_stat_tab(is_on=False):
    w, h = 70, 28
    img = Image.new("RGBA", (w, h), TRANS)
    px = img.load()

    TAB_ON_HI = (128, 185, 175, 255)     # Crisp bright specular top rim
    TAB_ON_MID = (54, 90, 88, 255)
    TAB_ON_DARK = (32, 54, 52, 255)

    TAB_OFF_HI = (56, 75, 80, 255)       # Muted unlit top rim
    TAB_OFF_MID = (38, 50, 54, 255)
    TAB_OFF_DARK = (24, 32, 35, 255)

    for x in range(4, w - 4):
        px[x, 1] = INK
    for y in range(4, h):
        px[1, y] = INK; px[w - 2, y] = INK
    px[2, 3] = INK; px[3, 2] = INK
    px[w - 3, 3] = INK; px[w - 4, 2] = INK

    for y in range(2, h):
        for x in range(2, w - 2):
            if is_on:
                if y == 2:
                    px[x, y] = TAB_ON_HI         # Raised specular edge
                elif y == 3:
                    px[x, y] = BRASS_HI if 24 <= x <= 45 else TAB_ON_HI # Warm brass indicator pip
                elif y < 14:
                    px[x, y] = TAB_ON_MID
                else:
                    px[x, y] = TAB_ON_DARK
            else:
                if y == 2:
                    px[x, y] = TAB_OFF_HI
                elif y < 14:
                    px[x, y] = TAB_OFF_MID
                else:
                    px[x, y] = TAB_OFF_DARK

    return enforce_silhouette_ink(img)

# ==============================================================================
# 6. RUN FILE & WATCH BUTTONS (A6)
# Folder: aged manila card, brass paper-clip, faint ruled line in ledger box
# WATCH: engraved play-arrow on left (x < 60)
# ==============================================================================
def create_run_file():
    w, h = 360, 600
    img = Image.new("RGBA", (w, h), TRANS)
    px = img.load()

    MANILA_BASE = (216, 202, 168, 255)
    MANILA_SHADE = (192, 176, 142, 255)
    MANILA_DARK = (168, 150, 118, 255)

    BOX_PAPER = (226, 216, 186, 255)
    BOX_RULED = (221, 211, 181, 255)     # Differs by 5 RGB units (within +-8)

    # Outer folder silhouette
    for y in range(10, 592):
        for x in range(8, 352):
            px[x, y] = MANILA_BASE

    for y in range(10, 592):
        px[8, y] = INK; px[351, y] = INK
        px[9, y] = MANILA_SHADE; px[350, y] = MANILA_SHADE
    for x in range(8, 352):
        px[x, 10] = INK; px[x, 591] = INK
        px[x, 590] = MANILA_SHADE

    # Top file folder tab (x=20..120, y=2..10)
    for y in range(2, 11):
        for x in range(20, 120):
            px[x, y] = MANILA_SHADE if y > 3 else MANILA_BASE
    for x in range(20, 120): px[x, 2] = INK
    for y in range(3, 11): px[20, y] = INK; px[120, y] = INK

    # Brass paper-clip detail at top edge (x=165..195, y=4..16)
    # Clip outer wire loop
    for x in range(168, 192):
        px[x, 4] = BRASS_PEAK
        px[x, 5] = BRASS_HI
    for y in range(5, 17):
        px[168, y] = BRASS_HI
        px[191, y] = BRASS_DARK
        px[173, y] = BRASS_PEAK
        px[186, y] = BRASS_BASE
    for x in range(173, 187):
        px[x, 16] = BRASS_BASE

    # The 6 empty boxes:
    # Box 1: (20, 20, 320, 40) Head (name, title)
    for y in range(20, 60):
        for x in range(20, 340): px[x, y] = BOX_PAPER

    # Box 2: (20, 70, 320, 120) Build (items)
    for y in range(70, 190):
        for x in range(20, 340): px[x, y] = BOX_PAPER

    # Box 3: (20, 200, 320, 60) Route (doors, doses)
    for y in range(200, 260):
        for x in range(20, 340): px[x, y] = BOX_PAPER

    # Box 4: (20, 270, 320, 150) Ledger with faint ruled lines (every 24px)
    for y in range(270, 420):
        is_rule = ((y - 270) % 24 == 0) and (y > 270)
        col = BOX_RULED if is_rule else BOX_PAPER
        for x in range(20, 340):
            px[x, y] = col

    # Box 5: (20, 430, 320, 60) Facts (killer, best chain)
    for y in range(430, 490):
        for x in range(20, 340): px[x, y] = BOX_PAPER

    # Box 6: (20, 510, 320, 70) WATCH button slot
    for y in range(510, 580):
        for x in range(20, 340): px[x, y] = BOX_PAPER

    return enforce_silhouette_ink(img)

def create_watch_button(is_pressed=False):
    w, h = 200, 56
    img = Image.new("RGBA", (w, h), TRANS)
    px = img.load()

    base = TEAL_DARK if is_pressed else TEAL_MID
    hi = TEAL_MID if is_pressed else TEAL_HI
    deep = TEAL_DEEP

    for y in range(2, h - 2):
        for x in range(2, w - 2):
            px[x, y] = base

    # Bezel borders
    for x in range(3, w - 3):
        px[x, 2] = deep if is_pressed else hi
        px[x, h - 3] = hi if is_pressed else deep
    for y in range(3, h - 3):
        px[2, y] = deep if is_pressed else hi
        px[w - 3, y] = hi if is_pressed else deep

    # Brass corner bolts
    for bx, by in [(6, 6), (193, 6), (6, 49), (193, 49)]:
        px[bx, by] = BRASS_BASE
        px[bx + 1, by] = BRASS_HI if not is_pressed else BRASS_DARK

    # Engraved play-arrow on left (code writes WATCH right of x=60):
    # Triangle pointing right with apex at x=44, base at x=28, y from 18 to 38
    py_off = 1 if is_pressed else 0
    arrow_pts = [
        # x=28
        (28, 18), (28, 19), (28, 20), (28, 21), (28, 22), (28, 23), (28, 24), (28, 25), (28, 26), (28, 27), (28, 28), (28, 29), (28, 30), (28, 31), (28, 32), (28, 33), (28, 34), (28, 35), (28, 36), (28, 37), (28, 38),
        # fill & slope
        (30, 20), (30, 36), (32, 22), (32, 34), (34, 23), (34, 33), (36, 25), (36, 31), (38, 26), (38, 30), (40, 27), (40, 29), (42, 28)
    ]
    # Solid triangle fill
    for ax in range(28, 44):
        span = int(10 * (43 - ax) / 15)
        for ay in range(28 - span, 28 + span + 1):
            px[ax, ay + py_off] = BRASS_BASE if not is_pressed else BRASS_MID

    # Play arrow bevels
    for ax in range(28, 44):
        span = int(10 * (43 - ax) / 15)
        top_y = 28 - span + py_off
        bot_y = 28 + span + py_off
        px[ax, top_y] = BRASS_PEAK if not is_pressed else BRASS_BASE
        px[ax, bot_y] = BRASS_DARK

    return enforce_silhouette_ink(img)

def main():
    print("=== Crafting Refined 16-Bit Board & Run File Art (A5 & A6) ===")
    
    # A5 Board pieces
    row = create_board_row(is_you=False)
    row.save(os.path.join(ASSETS_DIR, "row.png"))
    row_you = create_board_row(is_you=True)
    row_you.save(os.path.join(ASSETS_DIR, "row_you.png"))
    print("Crafted row.png & row_you.png (350x44)")

    b1 = create_badge(1)
    b1.save(os.path.join(ASSETS_DIR, "badge_1.png"))
    b2 = create_badge(2)
    b2.save(os.path.join(ASSETS_DIR, "badge_2.png"))
    b3 = create_badge(3)
    b3.save(os.path.join(ASSETS_DIR, "badge_3.png"))
    print("Crafted badges 1, 2, 3 (36x36)")

    hist = create_histogram()
    hist.save(os.path.join(ASSETS_DIR, "histogram.png"))
    print("Crafted histogram.png (350x90)")

    rival = create_rival_tag()
    rival.save(os.path.join(ASSETS_DIR, "rival_tag.png"))
    print("Crafted rival_tag.png (160x24)")

    tab = create_stat_tab(is_on=False)
    tab.save(os.path.join(ASSETS_DIR, "stat_tab.png"))
    tab_on = create_stat_tab(is_on=True)
    tab_on.save(os.path.join(ASSETS_DIR, "stat_tab_on.png"))
    print("Crafted stat_tab.png & stat_tab_on.png (70x28)")

    # A6 Run file
    rf = create_run_file()
    rf.save(os.path.join(ASSETS_DIR, "run_file.png"))
    print("Crafted run_file.png (360x600)")

    wb = create_watch_button(is_pressed=False)
    wb.save(os.path.join(ASSETS_DIR, "run_file_watch.png"))
    wb_on = create_watch_button(is_pressed=True)
    wb_on.save(os.path.join(ASSETS_DIR, "run_file_watch_on.png"))
    print("Crafted run_file_watch.png & run_file_watch_on.png (200x56)")

    print("\nAll refined assets crafted cleanly!")

if __name__ == "__main__":
    main()
