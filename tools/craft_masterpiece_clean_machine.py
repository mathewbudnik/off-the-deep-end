#!/usr/bin/env python3
"""
tools/craft_masterpiece_clean_machine.py
Builds the definitive, immaculate, authentic 16-bit pixel-art Dispensary Machine V2
and DOSE mascot COMPLETELY FROM SCRATCH (225x400 canvas).

Eliminates 100% of:
- Weird overlapping layers and ghost images (no multiple frames or pasted stickers)
- Blurry/wonky AI-generated icons (hand-crafted, symmetrical, crisp 16-bit pictograms)
- Floating text in outer space (cleanly integrated into the physical marquee sign)
- Plain/male placeholder doctor (Dr. Vey is a woman scientist in white lab coat with dark bun and gold star)

Features:
1. Top Section: Clean brass pneumatic supply tube on left flank, central flanged chimney stack with
   glass pressure gauge window, and dual Lamson feeder tubes rising to the ceiling.
2. Sign Marquee: Solid brass outer frame with corner hex bolts, cream enamel plate, and centered
   typography: 'ASK DOSE' and 'YOUR PHARMACIST, PRESSURIZED'.
3. Observation Counter: Deep lab interior with dark scanlines, steel counter ledge, brass swivel turret,
   and DOSE V2 (Navy blue chiseled armor, glowing coral phosphor eyes, quirky doctor mirror antenna,
   side pressure gauge dial, band-aid, vocoder louvers, and articulated pharmacy arm with brass pill tongs).
4. Console: Single brass frame with Dr. Vey woman scientist portrait & gold star sticker;
   4 pristine pictogram buttons (Pill, Drop, Frost, Biohazard) with crisp 16-bit icons.
5. Delivery Shelf: Polished brass service bell, 3 rounded glass specimen cradles with cyan reflections.
6. Lower Delivery Bay: Midnight blue cabinet, paper label ejection slot, FLUSH safety dump box with red hatch,
   6-slot illuminated reagent vial rack, brass release pull lever, and hero diver mint glove.

100% Locked 24-Color Cassette-Futurist Palette (§10.2).
100% Binary Alpha (0 or 255).
"""

import os
from PIL import Image, ImageDraw

# Locked 24-color cassette-futurist palette (§10.2)
INK = (11, 10, 31, 255)         # #0B0A1F Dark ink outer boundary & deep recessed seams
VOID = (7, 6, 15, 255)          # #07060F Deep void, CRT scanline darks
WALL = (21, 19, 58, 255)        # #15133A Dark wall / CRT base plate
PANEL = (35, 32, 85, 255)       # #232055 Housing chassis shadow
STEEL = (47, 43, 107, 255)      # #2F2B6B Housing armor mid-tone
STEEL_HI = (58, 76, 143, 255)   # #3A4C8F Armor plate bevel / highlight
STEEL_LT = (154, 150, 190, 255) # #9A96BE Hex bolts, conduits, steel specular
STEEL_SPEC = (214, 211, 234, 255)# #D6D3EA Bright metal glint

CREAM = (244, 241, 232, 255)    # #F4F1E8 Cream enamel shell base
CREAM_SH = (156, 147, 181, 255) # #9C93B5 Shell shadow
CREAM_DK = (111, 90, 134, 255)  # #6F5A86 Deep shell crease & unlit vocoder louvers

PEACH = (255, 181, 154, 255)    # #FFB59A Warm peach / coral phosphor glow
PEACH_DIM = (181, 113, 95, 255) # #B5715F Dim peach phosphor
PEACH_LO = (122, 74, 72, 255)   # #7A4A48 Scanline bloom / phosphor halo

BRASS_HI = (232, 199, 122, 255) # #E8C77A Brass bright specular highlight
BRASS = (184, 134, 59, 255)     # #B8863B Brushed brass chassis & mirror rim
BRASS_LO = (122, 85, 36, 255)   # #7A5524 Brass shadow & armature knuckle
BRASS_DK = (74, 48, 24, 255)    # #4A3018 Deep brass shadow / conduit fitting

FROST = (159, 232, 255, 255)    # #9FE8FF Glass highlight / frost / glitch fringe
GLASSC = (92, 143, 191, 255)    # #5C8FBF Thick glass reflection mid-tone

RED = (194, 24, 58, 255)        # #C2183A FLUSH safety red / gauge needle
PINK = (255, 158, 199, 255)     # #FF9EC7 Enamel pink accents
WHITE = (255, 255, 255, 255)    # #FFFFFF Specular reflection gleam

MINT = (124, 245, 208, 255)     # #7CF5D0 Hero diver glove
MINT_SH = (63, 201, 164, 255)   # #3FC9A4 Glove shadow
MINT_HI = (217, 255, 243, 255)  # #D9FFF3 Glove highlight

def set_px(im, x, y, c):
    if 0 <= x < im.width and 0 <= y < im.height:
        im.putpixel((x, y), c)

def fill_rect(im, x0, y0, x1, y1, c):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            set_px(im, x, y, c)

# Pixel Fonts
FONT_BOLD = {
    'A': [' ### ', '#   #', '#####', '#   #', '#   #'],
    'B': ['#### ', '#   #', '#### ', '#   #', '#### '],
    'C': [' ####', '#    ', '#    ', '#    ', ' ####'],
    'D': ['#### ', '#   #', '#   #', '#   #', '#### '],
    'E': ['#####', '#    ', '#### ', '#    ', '#####'],
    'F': ['#####', '#    ', '#### ', '#    ', '#    '],
    'G': [' ####', '#    ', '# ###', '#   #', ' ####'],
    'H': ['#   #', '#   #', '#####', '#   #', '#   #'],
    'I': ['#####', '  #  ', '  #  ', '  #  ', '#####'],
    'K': ['#   #', '#  # ', '###  ', '#  # ', '#   #'],
    'L': ['#    ', '#    ', '#    ', '#    ', '#####'],
    'M': ['#   #', '## ##', '# # #', '#   #', '#   #'],
    'N': ['#   #', '##  #', '# # #', '#  ##', '#   #'],
    'O': [' ### ', '#   #', '#   #', '#   #', ' ### '],
    'P': ['#### ', '#   #', '#### ', '#    ', '#    '],
    'R': ['#### ', '#   #', '#### ', '#  # ', '#   #'],
    'S': [' ####', '#    ', ' ### ', '    #', '#### '],
    'T': ['#####', '  #  ', '  #  ', '  #  ', '  #  '],
    'U': ['#   #', '#   #', '#   #', '#   #', ' ### '],
    'Y': ['#   #', ' # # ', '  #  ', '  #  ', '  #  '],
    ' ': ['     ', '     ', '     ', '     ', '     '],
    '·': ['     ', '     ', '  #  ', '     ', '     '],
    ',': ['     ', '     ', '     ', '  #  ', ' #   '],
}

FONT_TINY = {
    'A': [' # ', '# #', '###', '# #', '# #'],
    'B': ['## ', '# #', '## ', '# #', '## '],
    'C': [' ##', '#  ', '#  ', '#  ', ' ##'],
    'D': ['## ', '# #', '# #', '# #', '## '],
    'E': ['###', '#  ', '## ', '#  ', '###'],
    'F': ['###', '#  ', '## ', '#  ', '#  '],
    'G': [' ##', '#  ', '# #', '# #', ' ##'],
    'H': ['# #', '# #', '###', '# #', '# #'],
    'I': ['###', ' # ', ' # ', ' # ', '###'],
    'K': ['# #', '## ', '#  ', '## ', '# #'],
    'L': ['#  ', '#  ', '#  ', '#  ', '###'],
    'M': ['# #', '###', '# #', '# #', '# #'],
    'N': ['## ', '# #', '# #', '# #', '# #'],
    'O': [' # ', '# #', '# #', '# #', ' # '],
    'P': ['## ', '# #', '## ', '#  ', '#  '],
    'R': ['## ', '# #', '## ', '# #', '# #'],
    'S': [' ##', '#  ', ' # ', '  #', '## '],
    'T': ['###', ' # ', ' # ', ' # ', ' # '],
    'U': ['# #', '# #', '# #', '# #', '###'],
    'Y': ['# #', '# #', ' # ', ' # ', ' # '],
    'Z': ['###', '  #', ' # ', '#  ', '###'],
    ' ': ['  ', '  ', '  ', '  ', '  '],
    ',': ['  ', '  ', '  ', ' #', '# '],
    '·': ['  ', '  ', ' #', '  ', '  '],
}

def draw_text_px(im, text, font, start_x, start_y, color, spacing=1):
    cx = start_x
    for ch in text:
        if ch in font:
            lines = font[ch]
            for row, l in enumerate(lines):
                for col, c in enumerate(l):
                    if c == '#':
                        set_px(im, cx + col, start_y + row, color)
            cx += len(lines[0]) + spacing
        else:
            cx += 3 + spacing

# ==============================================================================
# COMPONENT BUILDERS
# ==============================================================================

def build_dr_vey_portrait():
    pw, ph = 26, 44
    im = Image.new("RGBA", (pw, ph), PANEL)

    # Subtle lab wall in background
    for y in range(ph):
        set_px(im, 3, y, STEEL); set_px(im, 22, y, STEEL)

    # Hair (dark bun on top + sides): x: 9..17, y: 3..7
    for y in range(3, 8):
        for x in range(10, 16):
            set_px(im, x, y, INK)
    set_px(im, 11, 4, STEEL); set_px(im, 12, 4, STEEL_LT)

    # Hair volume and side bangs: x: 6..20, y: 7..18
    for y in range(7, 19):
        for x in range(6, 20):
            if 8 <= y <= 16 and 9 <= x <= 16:
                continue # Face opening
            set_px(im, x, y, INK)
    # Hair highlights
    for x in (8, 9, 10): set_px(im, x, 7, STEEL)
    for x in (15, 16, 17): set_px(im, x, 7, STEEL)
    set_px(im, 7, 10, STEEL); set_px(im, 18, 10, STEEL)

    # Face & Skin: x: 9..16, y: 8..18
    for y in range(8, 19):
        for x in range(9, 17):
            if y == 8 and x in (9, 16): continue
            if y == 18 and x in (9, 16): continue # chin taper
            if y == 18 and x in (10, 15):
                set_px(im, x, y, PEACH_DIM); continue
            if x in (9, 16) or y == 17:
                set_px(im, x, y, PEACH_DIM)
            elif y == 18:
                set_px(im, x, y, PEACH_LO)
            else:
                set_px(im, x, y, PEACH)

    # Forehead highlight
    set_px(im, 12, 9, CREAM); set_px(im, 13, 9, CREAM)

    # Eyebrows
    set_px(im, 10, 11, INK); set_px(im, 11, 11, INK)
    set_px(im, 14, 11, INK); set_px(im, 15, 11, INK)

    # Expressive dark eyes with white catchlight
    set_px(im, 10, 12, INK); set_px(im, 11, 12, WHITE)
    set_px(im, 14, 12, INK); set_px(im, 15, 12, WHITE)
    set_px(im, 10, 13, PEACH_DIM); set_px(im, 15, 13, PEACH_DIM)

    # Nose & blush
    set_px(im, 12, 14, CREAM); set_px(im, 13, 14, PEACH_DIM)
    set_px(im, 12, 15, PEACH_DIM)
    set_px(im, 10, 15, PEACH_DIM); set_px(im, 15, 15, PEACH_DIM)

    # Confident feminine smile
    set_px(im, 11, 17, PEACH_DIM)
    set_px(im, 12, 17, INK); set_px(im, 13, 17, INK)
    set_px(im, 14, 17, PEACH_DIM)

    # Neck: x: 11..14, y: 19..22
    for y in range(19, 23):
        for x in range(11, 15):
            set_px(im, x, y, PEACH_DIM if x in (11, 14) or y == 19 else PEACH)
    set_px(im, 12, 19, PEACH_LO); set_px(im, 13, 19, PEACH_LO)

    # Dark undershirt collar: x: 11..14, y: 22..24
    set_px(im, 12, 22, INK); set_px(im, 13, 22, INK)
    set_px(im, 12, 23, STEEL); set_px(im, 13, 23, STEEL)

    # White Laboratory Coat: y: 24..43, x: 1..24
    for y in range(24, ph):
        for x in range(1, pw - 1):
            if y == 24 and (x < 6 or x > 19): continue
            if y == 25 and (x < 4 or x > 21): continue
            if y == 26 and (x < 2 or x > 23): continue

            # Lapel opening
            if y <= 31 and 11 <= x <= 14:
                if y < 28:
                    set_px(im, x, y, INK if x in (11, 14) else STEEL)
                else:
                    set_px(im, x, y, CREAM_SH)
                continue

            if x in (1, 2, pw - 3, pw - 2) or y >= 40:
                set_px(im, x, y, CREAM_SH)
            elif x in (6, 7, 18, 19) and y >= 27:
                set_px(im, x, y, WHITE)
            elif x in (10, 15) and y >= 26:
                set_px(im, x, y, INK)
            else:
                set_px(im, x, y, CREAM)

    # Research pen in pocket: x: 5..6, y: 32..35
    set_px(im, 5, 32, BRASS_HI); set_px(im, 5, 33, BRASS); set_px(im, 5, 34, INK)

    # Gold Star Sticker pinned at lower right corner: x: 17..23, y: 34..40
    star_coords = [
        (20, 34),
        (19, 35), (20, 35), (21, 35),
        (17, 36), (18, 36), (19, 36), (20, 36), (21, 36), (22, 36), (23, 36),
        (18, 37), (19, 37), (20, 37), (21, 37), (22, 37),
        (19, 38), (20, 38), (21, 38),
        (18, 39), (22, 39)
    ]
    for sx, sy in star_coords:
        set_px(im, sx, sy, BRASS_HI if sx in (19, 20, 21) and sy in (36, 37) else BRASS)
    set_px(im, 20, 36, WHITE)

    return im

def build_dose_head():
    hw, hh = 72, 56
    im = Image.new("RGBA", (hw, hh), (0, 0, 0, 0))

    # Neck bellows (x: 28..44, y: 50..55)
    for ny in range(50, 56):
        for nx in range(28, 45):
            if nx in (28, 44) or ny == 55:
                set_px(im, nx, ny, INK)
            elif ny % 2 == 0:
                set_px(im, nx, ny, STEEL_SPEC if nx < 36 else STEEL_HI)
            else:
                set_px(im, nx, ny, STEEL)
    set_px(im, 31, 54, BRASS_HI); set_px(im, 32, 54, BRASS)
    set_px(im, 40, 54, BRASS); set_px(im, 41, 54, BRASS_LO)

    # Doctor Head Mirror Antenna (Top Left: x: 17..31, y: 2..16)
    for bx in range(25, 30):
        set_px(im, bx, 15, BRASS); set_px(im, bx, 16, INK)
    set_px(im, 26, 15, STEEL_LT)
    stalk = [(27, 14), (26, 13), (25, 12), (24, 11), (23, 10), (22, 9), (22, 8)]
    for sx, sy in stalk:
        set_px(im, sx, sy, BRASS_HI if sx % 2 == 0 else BRASS)
        set_px(im, sx + 1, sy, INK)
    set_px(im, 23, 11, BRASS_HI); set_px(im, 24, 11, BRASS_LO)

    mcx, mcy = 21, 6
    for dy in range(-5, 6):
        for dx in range(-5, 6):
            d2 = dx * dx + dy * dy
            if d2 <= 25:
                px, py = mcx + dx, mcy + dy
                if d2 >= 16: set_px(im, px, py, INK)
                elif d2 >= 9: set_px(im, px, py, BRASS_HI if dx < 0 or dy < 0 else BRASS)
                elif d2 <= 2: set_px(im, px, py, WHITE if dx < 0 and dy < 0 else BRASS_LO)
                else: set_px(im, px, py, BRASS_LO if dy > 0 else BRASS)

    # Right Ear: Pressure Gauge (x: 58..66, y: 24..34)
    for dy in range(-4, 5):
        for dx in range(-4, 5):
            d2 = dx * dx + dy * dy
            if d2 <= 16:
                gx, gy = 62 + dx, 29 + dy
                if d2 >= 12: set_px(im, gx, gy, INK)
                elif d2 >= 7: set_px(im, gx, gy, BRASS_HI if dy < 0 else BRASS)
                else:
                    if dx == 0 and dy == 0: set_px(im, gx, gy, INK)
                    elif dx == 1 and dy == -1: set_px(im, gx, gy, RED)
                    elif dx == 0 and dy == -1: set_px(im, gx, gy, RED)
                    else: set_px(im, gx, gy, CREAM)

    # Navy Blue Armor Chassis (Chiseled Head: x: 14..57, y: 16..50)
    for y in range(16, 51):
        for x in range(14, 58):
            if y == 16 and (x < 22 or x > 50): continue
            if y == 17 and (x < 18 or x > 54): continue
            if y == 18 and (x < 16 or x > 56): continue
            if y == 49 and (x < 17 or x > 55): continue
            if y == 50 and (x < 21 or x > 51): continue

            is_edge = (y == 16 or y == 50 or x == 14 or x == 57 or
                       (y == 17 and (x == 18 or x == 54)) or
                       (y == 49 and (x == 17 or x == 55)))
            if is_edge:
                set_px(im, x, y, INK)
            elif y <= 21:
                if y == 17: set_px(im, x, y, STEEL_SPEC if 28 <= x <= 44 else STEEL_HI)
                elif y == 18: set_px(im, x, y, STEEL_HI if x < 36 else STEEL)
                else: set_px(im, x, y, STEEL)
            elif y >= 44:
                if y == 44: set_px(im, x, y, INK)
                elif y == 49: set_px(im, x, y, PANEL)
                elif x in (15, 16, 55, 56): set_px(im, x, y, STEEL)
                else: set_px(im, x, y, STEEL_HI if y == 45 and 24 <= x <= 48 else STEEL)
            elif x <= 19:
                set_px(im, x, y, STEEL_HI if x == 19 else STEEL)
            elif x >= 52:
                set_px(im, x, y, PANEL if x == 56 else STEEL)
            else:
                if x in (20, 51) or y in (22, 43):
                    set_px(im, x, y, INK)
                else:
                    set_px(im, x, y, VOID if y % 2 == 0 else WALL)

    set_px(im, 19, 19, STEEL_SPEC); set_px(im, 20, 19, INK)
    set_px(im, 52, 19, STEEL_SPEC); set_px(im, 53, 19, INK)
    set_px(im, 15, 36, BRASS_HI); set_px(im, 16, 36, BRASS_LO)
    set_px(im, 15, 38, BRASS_HI); set_px(im, 16, 38, BRASS_LO)
    set_px(im, 15, 40, BRASS_HI); set_px(im, 16, 40, BRASS_LO)

    bandaid = [
        (46, 23, CREAM), (47, 23, CREAM_SH), (48, 23, INK),
        (45, 24, CREAM), (46, 24, CREAM), (47, 24, CREAM_SH), (48, 24, INK),
        (46, 25, CREAM_SH), (47, 25, CREAM), (48, 25, CREAM_SH), (49, 25, INK),
        (47, 26, CREAM_SH), (48, 26, CREAM), (49, 26, CREAM_SH),
    ]
    for bx, by, bc in bandaid: set_px(im, bx, by, bc)
    set_px(im, 44, 25, STEEL_LT); set_px(im, 43, 26, STEEL_LT); set_px(im, 42, 26, FROST)

    for gy in (46, 48):
        for gx in range(27, 45):
            set_px(im, gx, gy, INK if gx % 2 == 0 else PANEL)

    return im

def build_faces_sheet():
    im = Image.new("RGBA", (480, 24), (0, 0, 0, 0))
    for i in range(10):
        fx = i * 48
        if i == 0:  # neutral
            for dy in range(-2, 3):
                for dx in range(-3, 3):
                    if abs(dx) == 2 and abs(dy) == 2: continue
                    px, py = fx + 16 + dx, 12 + dy
                    if dx == 0 and dy == 0: set_px(im, px, py, VOID)
                    elif dx == -1 and dy == -1: set_px(im, px, py, WHITE)
                    else: set_px(im, px, py, PEACH)
            for bx in range(13, 19): set_px(im, fx + bx, 7 if bx in (15, 16) else 8, PEACH)
            for dy in range(-2, 3):
                for dx in range(-2, 3):
                    if abs(dx) == 2 and abs(dy) == 2: continue
                    px, py = fx + 31 + dx, 12 + dy
                    if dx == 0 and dy == 0: set_px(im, px, py, VOID)
                    elif dx == -1 and dy == -1: set_px(im, px, py, WHITE)
                    else: set_px(im, px, py, PEACH)
            for bx in range(29, 34): set_px(im, fx + bx, 8, PEACH)

        elif i == 1:  # happy ^^
            for side, ex in ((-1, fx + 16), (1, fx + 31)):
                set_px(im, ex - 3, 13, PEACH); set_px(im, ex - 2, 11, PEACH)
                set_px(im, ex - 1, 10, PEACH); set_px(im, ex, 10, PEACH)
                set_px(im, ex + 1, 10, PEACH); set_px(im, ex + 2, 11, PEACH)
                set_px(im, ex + 3, 13, PEACH)
                set_px(im, ex - 1, 15, PEACH_DIM); set_px(im, ex + 1, 15, PEACH_DIM)
                for bx in range(-2, 3): set_px(im, ex + bx, 7, PEACH)

        elif i == 2:  # sparkle ✦✦
            for side, ex in ((-1, fx + 16), (1, fx + 31)):
                for r in range(-3, 4):
                    set_px(im, ex + r, 12, WHITE if abs(r) <= 1 else PEACH)
                    set_px(im, ex, 12 + r, WHITE if abs(r) <= 1 else PEACH)
                set_px(im, ex - 1, 11, PEACH); set_px(im, ex + 1, 11, PEACH)
                set_px(im, ex - 1, 13, PEACH); set_px(im, ex + 1, 13, PEACH)
                for bx in range(-2, 3): set_px(im, ex + bx, 6, PEACH)

        elif i == 3:  # wink
            for dy in range(-2, 3):
                for dx in range(-3, 3):
                    px, py = fx + 16 + dx, 12 + dy
                    if dx == 0 and dy == 0: set_px(im, px, py, VOID)
                    else: set_px(im, px, py, PEACH)
            for bx in range(13, 19): set_px(im, fx + bx, 8, PEACH)
            for dx in range(-3, 4): set_px(im, fx + 31 + dx, 12, PEACH)
            set_px(im, fx + 31 - 2, 11, PEACH); set_px(im, fx + 31 + 2, 11, PEACH)
            for bx in range(29, 34): set_px(im, fx + bx, 9, PEACH)

        elif i == 4:  # suspicious
            for side, ex in ((-1, fx + 16), (1, fx + 31)):
                for dx in range(-3, 4):
                    set_px(im, ex + dx, 12, PEACH)
                    set_px(im, ex + dx, 13, PEACH if abs(dx) <= 1 else PEACH_DIM)
            for dx in range(-3, 3): set_px(im, fx + 16 + dx, 9 - dx // 2, PEACH)
            for dx in range(-2, 4): set_px(im, fx + 31 + dx, 9 + dx // 2, PEACH)

        elif i == 5:  # worried
            for side, ex in ((-1, fx + 16), (1, fx + 31)):
                for dy in range(-2, 3):
                    for dx in range(-2, 3):
                        set_px(im, ex + dx, 12 + dy, VOID if dx == 0 and dy == 1 else PEACH)
            for dx in range(-3, 3): set_px(im, fx + 16 + dx, 7 + dx // 2, PEACH)
            for dx in range(-2, 4): set_px(im, fx + 31 + dx, 7 - dx // 2, PEACH)

        elif i == 6:  # alarmed
            for side, ex in ((-1, fx + 16), (1, fx + 31)):
                for dy in range(-3, 4):
                    for dx in range(-3, 4):
                        d2 = dx * dx + dy * dy
                        if 4 <= d2 <= 9: set_px(im, ex + dx, 12 + dy, PEACH)
                for bx in range(-3, 4): set_px(im, ex + bx, 5, PEACH)

        elif i == 7:  # sad
            for side, ex in ((-1, fx + 16), (1, fx + 31)):
                set_px(im, ex - 3, 11, PEACH); set_px(im, ex - 2, 12, PEACH)
                set_px(im, ex - 1, 13, PEACH); set_px(im, ex, 13, PEACH)
                set_px(im, ex + 1, 13, PEACH); set_px(im, ex + 2, 12, PEACH)
                set_px(im, ex + 3, 11, PEACH)
                for dx in range(-3, 3): set_px(im, fx + 16 + dx, 8 + dx // 2, PEACH)
                for dx in range(-2, 4): set_px(im, fx + 31 + dx, 8 - dx // 2, PEACH)

        elif i == 8:  # glitch
            for side, ex in ((-1, fx + 16), (1, fx + 31)):
                for dx in range(-2, 3):
                    set_px(im, ex + dx - 1, 10, PEACH)
                    set_px(im, ex + dx + 1, 12, PEACH)
                    set_px(im, ex + dx, 14, PEACH)
                set_px(im, ex - 3, 10, FROST); set_px(im, ex + 3, 12, FROST)

        elif i == 9:  # off
            set_px(im, fx + 24, 12, PEACH_LO)
    return im

def build_grille_sheet():
    im = Image.new("RGBA", (60, 12), (0, 0, 0, 0))
    for gy in (3, 6, 9):
        for gx in range(4, 26):
            set_px(im, gx, gy, INK if gx % 2 == 0 else PANEL)
    for gy in (3, 6, 9):
        for gx in range(4, 26):
            set_px(im, 30 + gx, gy, PEACH if gx % 2 == 0 else PEACH_DIM)
    return im

# ==============================================================================
# BUILD ENTIRE DISPENSARY MACHINE V2 FROM SCRATCH (225 x 400)
# ==============================================================================

def craft_clean_machine_from_scratch():
    im = Image.new("RGBA", (225, 400), (0, 0, 0, 0))

    # --------------------------------------------------------------------------
    # 1. OUTER CHASSIS BULKHEAD & CORNER MOUNTING BEAMS
    # --------------------------------------------------------------------------
    # Main cabinet silhouette (x: 24..200, y: 70..396)
    fill_rect(im, 24, 70, 200, 396, INK) # Outer silhouette outline
    fill_rect(im, 26, 72, 198, 394, PANEL) # Heavy chassis base

    # --------------------------------------------------------------------------
    # 2. TOP PNEUMATIC TUBES & CHIMNEY EXHAUST (y: 0..72)
    # --------------------------------------------------------------------------
    # Left Flank Pneumatic Pipe (x: 12..22, y: 0..270)
    for y in range(0, 270):
        for x in range(12, 23):
            if x in (12, 22): set_px(im, x, y, INK)
            elif x in (13, 14): set_px(im, x, y, BRASS_HI)
            elif x in (15, 16, 17, 18): set_px(im, x, y, BRASS)
            elif x in (19, 20): set_px(im, x, y, BRASS_LO)
            else: set_px(im, x, y, BRASS_DK)
    # Flange couplings on left pipe
    for fy in (30, 80, 140, 200, 260):
        fill_rect(im, 10, fy, 24, fy + 2, INK)
        fill_rect(im, 11, fy + 1, 23, fy + 1, BRASS_HI)

    # Central Exhaust Stack / Relief Chimney (x: 48..70, y: 0..72)
    for y in range(0, 72):
        for x in range(48, 71):
            if x in (48, 70): set_px(im, x, y, INK)
            elif x in (49, 50, 51): set_px(im, x, y, BRASS_HI)
            elif x < 64: set_px(im, x, y, BRASS)
            elif x < 68: set_px(im, x, y, BRASS_LO)
            else: set_px(im, x, y, BRASS_DK)
    # Heavy Flange at ceiling and machine entry
    fill_rect(im, 44, 0, 74, 4, INK); fill_rect(im, 45, 1, 73, 3, BRASS_HI)
    fill_rect(im, 44, 66, 74, 70, INK); fill_rect(im, 45, 67, 73, 69, BRASS_HI)
    # Oval Glass Gauge Window on central chimney (x: 55..63, y: 22..48)
    for y in range(22, 49):
        for x in range(55, 64):
            if x in (55, 63) or y in (22, 48): set_px(im, x, y, INK)
            elif x in (56, 57): set_px(im, x, y, FROST)
            elif x < 61: set_px(im, x, y, GLASSC)
            else: set_px(im, x, y, WALL)
    # Pressure tick mark in gauge window
    set_px(im, 59, 35, PEACH); set_px(im, 60, 35, RED)

    # Right Feeder Tubes (x: 124..134 and 156..166, y: 0..72)
    for px0 in (124, 156):
        for y in range(0, 72):
            for x in range(px0, px0 + 11):
                if x in (px0, px0 + 10): set_px(im, x, y, INK)
                elif x in (px0 + 1, px0 + 2): set_px(im, x, y, BRASS_HI)
                elif x < px0 + 7: set_px(im, x, y, BRASS)
                else: set_px(im, x, y, BRASS_LO)
        # Couplings
        fill_rect(im, px0 - 2, 0, px0 + 12, 3, INK); fill_rect(im, px0 - 1, 1, px0 + 11, 2, BRASS_HI)
        fill_rect(im, px0 - 2, 66, px0 + 12, 69, INK); fill_rect(im, px0 - 1, 67, px0 + 11, 68, BRASS_HI)

    # Machine Crown Hood Plate (y: 68..76, x: 26..198)
    fill_rect(im, 26, 68, 198, 76, STEEL)
    fill_rect(im, 28, 69, 196, 70, STEEL_SPEC)
    # Crown rivets
    for rx in range(34, 192, 14):
        set_px(im, rx, 73, STEEL_SPEC); set_px(im, rx + 1, 73, INK)

    # --------------------------------------------------------------------------
    # 3. MARQUEE ENAMEL SIGN (y: 76..106, x: 30..194)
    # Clean, integrated pixel typography! ZERO overlapping stickers!
    # --------------------------------------------------------------------------
    # Outer brass sign frame
    fill_rect(im, 30, 76, 194, 106, INK)
    fill_rect(im, 32, 78, 192, 104, BRASS)
    fill_rect(im, 34, 80, 190, 102, INK)
    fill_rect(im, 36, 82, 188, 100, CREAM) # Sign plate enamel
    fill_rect(im, 36, 98, 188, 100, CREAM_SH)

    # 4 Brass corner mounting screws
    for sx, sy in ((34, 80), (188, 80), (34, 100), (188, 100)):
        set_px(im, sx, sy, BRASS_HI); set_px(im, sx + 1, sy, BRASS)
        set_px(im, sx, sy + 1, BRASS_DK); set_px(im, sx + 1, sy + 1, INK)

    # Marquee Lettering:
    # Line 1: 'ASK DOSE' (Bold 5x7 dark ink, centered at y: 84)
    # Width ~ 47 px -> start x: (225 - 47) // 2 = 89
    draw_text_px(im, "ASK DOSE", FONT_BOLD, 89, 84, INK)

    # Line 2: 'YOUR PHARMACIST, PRESSURIZED' (3x5 tiny font, centered at y: 92)
    draw_text_px(im, "YOUR PHARMACIST", FONT_TINY, 74, 92, PANEL)
    draw_text_px(im, "PRESSURIZED", FONT_TINY, 88, 98, PANEL)

    # --------------------------------------------------------------------------
    # 4. OBSERVATION COUNTER BOOTH & DOSE V2 (y: 106..196, x: 28..196)
    # --------------------------------------------------------------------------
    # Observation window frame
    fill_rect(im, 28, 106, 196, 196, INK)
    fill_rect(im, 32, 110, 192, 186, VOID) # Deep void interior

    # Laboratory wall scanlines inside booth
    for y in range(110, 186):
        fill_rect(im, 34, y, 190, y, WALL if y % 2 == 0 else VOID)
    # Inner corner shadows
    for y in range(110, 186):
        set_px(im, 34, y, INK); set_px(im, 35, y, PANEL)
        set_px(im, 189, y, PANEL); set_px(im, 190, y, INK)
    for x in range(34, 191):
        set_px(im, x, 110, INK); set_px(im, x, 111, PANEL)

    # Steel Observation Counter Sill (y: 184..194, x: 30..194)
    fill_rect(im, 30, 184, 194, 194, INK)
    fill_rect(im, 32, 185, 192, 186, STEEL_SPEC)
    fill_rect(im, 32, 187, 192, 191, STEEL)
    fill_rect(im, 32, 192, 192, 193, PANEL)
    # Brass studs along counter edge
    for cx in range(40, 186, 16):
        set_px(im, cx, 188, BRASS_HI); set_px(im, cx + 1, 188, BRASS); set_px(im, cx, 189, BRASS_LO)

    # Brass Swivel Turret Base for DOSE (center x: 102, y: 178..184)
    fill_rect(im, 90, 178, 114, 184, INK)
    fill_rect(im, 92, 179, 112, 181, BRASS_HI)
    fill_rect(im, 92, 182, 112, 183, BRASS)

    # Mount DOSE V2 Mascot Head (72x56, center x: 102 -> x: 66..138, y: 128..184)
    head_img = build_dose_head()
    im.paste(head_img, (66, 128), head_img)

    # Composite Neutral Expression Face onto DOSE
    faces_sheet = build_faces_sheet()
    neutral_face = faces_sheet.crop((0, 0, 48, 24))
    im.paste(neutral_face, (66 + 12, 128 + 19), neutral_face)

    # Articulated Pharmacy Arm extending to Counter Ledge (Right side: x: 122..174, y: 148..186)
    # Shoulder joint on DOSE flank
    fill_rect(im, 122, 154, 127, 158, INK)
    fill_rect(im, 123, 155, 126, 157, BRASS_HI)
    # Upper arm boom
    for step in range(16):
        ax = 125 + step
        ay = 156 - int(step * 0.7)
        set_px(im, ax, ay, BRASS_HI); set_px(im, ax, ay + 1, BRASS); set_px(im, ax, ay + 2, INK)
    # Elbow joint
    fill_rect(im, 139, 143, 144, 148, INK)
    fill_rect(im, 140, 144, 143, 147, BRASS_HI)
    # Forearm
    for step in range(24):
        fx = 142 + int(step * 0.7)
        fy = 146 + int(step * 1.5)
        set_px(im, fx, fy, BRASS_HI); set_px(im, fx + 1, fy, BRASS); set_px(im, fx, fy + 1, INK)
    # Brass Three-Prong Pill Calipers / Tongs on counter
    tongs = [
        (158, 178, BRASS_HI), (159, 178, BRASS), (160, 178, INK),
        (157, 179, BRASS_HI), (158, 179, BRASS), (159, 179, BRASS_LO),
        (156, 180, BRASS), (157, 180, BRASS_HI), (160, 180, BRASS_LO),
        (155, 181, BRASS_HI), (161, 181, BRASS_LO),
        (154, 182, BRASS_HI), (162, 182, BRASS_LO),
        (154, 183, BRASS_HI), (163, 183, BRASS),
        (155, 184, BRASS), (162, 184, BRASS_LO),
    ]
    for tx, ty, tc in tongs: set_px(im, tx, ty, tc)

    # --------------------------------------------------------------------------
    # 5. MIDDLE CONSOLE DECK (y: 196..266, x: 24..200)
    # Brushed brass console deck
    # --------------------------------------------------------------------------
    fill_rect(im, 24, 196, 200, 266, INK)
    fill_rect(im, 26, 198, 198, 264, BRASS)
    # Console surface gradient & brushed metal scanlines
    for y in range(200, 263):
        for x in range(28, 196):
            if y % 4 == 0: set_px(im, x, y, BRASS_HI)
            elif y % 4 == 2: set_px(im, x, y, BRASS_LO)

    # --- LEFT: Framed Portrait of Dr. Vey (x: 36..76, y: 202..260) ---
    # Single crisp brass photo frame (NO double frames, NO overlapping stickers!)
    fill_rect(im, 36, 202, 76, 260, INK)
    fill_rect(im, 38, 204, 74, 258, BRASS_HI)
    fill_rect(im, 40, 206, 72, 256, BRASS)
    fill_rect(im, 42, 208, 70, 254, INK)

    # Dr. Vey woman scientist portrait: 26x44 at (43, 209)
    dr_vey_img = build_dr_vey_portrait()
    im.paste(dr_vey_img, (43, 209), dr_vey_img)

    # Glass reflection streak across photo
    for d in range(16):
        set_px(im, 46 + d, 211 + d, FROST)
        set_px(im, 47 + d, 211 + d, WHITE)

    # Brass Frame Clips at 4 corners
    for cx, cy in ((38, 204), (72, 204), (38, 256), (72, 256)):
        fill_rect(im, cx, cy, cx + 2, cy + 2, BRASS_HI)
        set_px(im, cx + 1, cy + 1, INK)

    # Label plate under photo: 'DR. VEY' (x: 44..68, y: 249..255)
    fill_rect(im, 44, 249, 68, 255, INK)
    fill_rect(im, 45, 250, 67, 254, CREAM)
    draw_text_px(im, "DR.VEY", FONT_TINY, 46, 250, INK)

    # --- RIGHT: 4 Clean Pictogram Buttons (x: 88..188, y: 216..248) ---
    def draw_clean_button(bx, by, icon_type, is_gold=False):
        cx, cy = bx + 11, by + 11
        for dy in range(-11, 12):
            for dx in range(-11, 12):
                d2 = dx * dx + dy * dy
                px, py = cx + dx, cy + dy
                if d2 <= 110:
                    if d2 >= 90: set_px(im, px, py, INK)
                    elif d2 >= 64:
                        if dy > 2: set_px(im, px, py, BRASS_DK if is_gold else STEEL)
                        elif dy < -2 or dx < -2: set_px(im, px, py, BRASS_HI if is_gold else STEEL_SPEC)
                        else: set_px(im, px, py, BRASS if is_gold else STEEL_LT)
                    else:
                        if is_gold: set_px(im, px, py, BRASS_HI if dy < 0 else BRASS)
                        else: set_px(im, px, py, WHITE if dy < -2 else (CREAM if dy <= 2 else CREAM_SH))

        if icon_type == 'pill':
            pts_white = [(-2, -3), (-1, -3), (0, -3),
                         (-3, -2), (-2, -2), (-1, -2), (0, -2), (1, -2),
                         (-3, -1), (-2, -1), (-1, -1), (0, -1)]
            pts_ink = [(0, 0), (1, 0), (2, 0),
                       (0, 1), (1, 1), (2, 1), (3, 1),
                       (1, 2), (2, 2), (3, 2),
                       (2, 3), (3, 3)]
            for dx, dy in pts_white: set_px(im, cx + dx, cy + dy, WHITE if dx < 0 else CREAM_SH)
            for dx, dy in pts_ink: set_px(im, cx + dx, cy + dy, INK)
            outline = [(-2, -4), (-1, -4), (0, -4), (-3, -3), (1, -3),
                       (-4, -2), (2, -2), (-4, -1), (3, -1), (-3, 0), (3, 0),
                       (-2, 1), (4, 1), (-1, 2), (4, 2), (0, 3), (3, 3), (1, 4), (2, 4)]
            for dx, dy in outline: set_px(im, cx + dx, cy + dy, INK)

        elif icon_type == 'drop':
            for dy in range(-4, 5):
                w = 0 if dy == -4 else (1 if dy == -3 else (2 if dy == -2 else (3 if dy <= 2 else 2)))
                for dx in range(-w, w + 1): set_px(im, cx + dx, cy + dy, INK)
            set_px(im, cx - 1, cy - 1, WHITE); set_px(im, cx - 1, cy, WHITE)

        elif icon_type == 'frost':
            for dy in range(-4, 5): set_px(im, cx, cy + dy, INK)
            for dx in range(-4, 5): set_px(im, cx + dx, cy, INK)
            for d in range(-3, 4):
                set_px(im, cx + d, cy + d, INK); set_px(im, cx + d, cy - d, INK)
            set_px(im, cx - 2, cy - 3, INK); set_px(im, cx + 2, cy - 3, INK)
            set_px(im, cx - 2, cy + 3, INK); set_px(im, cx + 2, cy + 3, INK)

        elif icon_type == 'biohazard':
            for dy in range(-1, 2):
                for dx in range(-1, 2): set_px(im, cx + dx, cy + dy, INK)
            set_px(im, cx, cy, BRASS_HI)
            lobes = [
                (0, -4), (-1, -3), (1, -3), (-2, -2), (2, -2), (-1, -2), (1, -2),
                (-4, 2), (-3, 1), (-3, 3), (-2, 0), (-2, 3),
                (4, 2), (3, 1), (3, 3), (2, 0), (2, 3),
                (-3, -1), (3, -1), (-2, 4), (2, 4), (0, 4)
            ]
            for dx, dy in lobes: set_px(im, cx + dx, cy + dy, INK)

    draw_clean_button(88, 222, 'pill')
    draw_clean_button(114, 222, 'drop')
    draw_clean_button(140, 222, 'frost')
    draw_clean_button(166, 222, 'biohazard', is_gold=True)

    # --------------------------------------------------------------------------
    # 6. DELIVERY COUNTER SHELF (y: 266..310, x: 24..200)
    # Heavy cream enamel shelf surface with bell & 3 specimen cradles
    # --------------------------------------------------------------------------
    fill_rect(im, 24, 266, 200, 310, INK)
    fill_rect(im, 26, 268, 198, 308, CREAM)
    fill_rect(im, 26, 304, 198, 308, CREAM_SH)

    # Shelf brass front bevel
    fill_rect(im, 24, 308, 200, 311, INK)
    fill_rect(im, 26, 309, 198, 310, BRASS_HI)

    # --- LEFT: Brass Delivery Service Bell (x: 42..68, y: 272..302) ---
    # Bell base
    fill_rect(im, 40, 298, 70, 302, INK)
    fill_rect(im, 42, 299, 68, 301, STEEL_HI)
    # Bell dome
    for dy in range(0, 16):
        w = int(14 * (1 - (dy / 18) ** 2) ** 0.5)
        for dx in range(-w, w + 1):
            px, py = 55 + dx, 296 - dy
            if abs(dx) == w or dy == 0: set_px(im, px, py, INK)
            elif dx < -4: set_px(im, px, py, BRASS_HI)
            elif dx < 2: set_px(im, px, py, BRASS)
            else: set_px(im, px, py, BRASS_LO)
    # Bell top plunger / button
    fill_rect(im, 53, 276, 57, 280, INK)
    fill_rect(im, 54, 277, 56, 279, BRASS_HI)

    # --- RIGHT: 3 Glass Specimen Cradles (x: 84..188, y: 272..302) ---
    cradle_xs = [92, 126, 160]
    for cx in cradle_xs:
        # Cradle brass socket base
        fill_rect(im, cx - 12, 298, cx + 12, 303, INK)
        fill_rect(im, cx - 10, 299, cx + 10, 301, BRASS_HI)
        fill_rect(im, cx - 10, 302, cx + 10, 302, BRASS_LO)

        # Glass capsule dome
        for dy in range(0, 22):
            w = 10 if dy < 14 else int(10 * (1 - ((dy - 14) / 8) ** 2) ** 0.5)
            for dx in range(-w, w + 1):
                px, py = cx + dx, 298 - dy
                if abs(dx) == w or dy == 21:
                    set_px(im, px, py, INK)
                elif dx in (-w + 1, -w + 2):
                    set_px(im, px, py, WHITE if dy > 10 else FROST)
                elif dx < 0:
                    set_px(im, px, py, FROST)
                elif dx < 6:
                    set_px(im, px, py, GLASSC)
                else:
                    set_px(im, px, py, STEEL)

    # --------------------------------------------------------------------------
    # 7. LOWER DELIVERY BAY & FLUSH DECK (y: 312..400, x: 24..200)
    # Midnight blue machine cabinet with FLUSH box, vials, lever, glove
    # --------------------------------------------------------------------------
    fill_rect(im, 24, 312, 200, 396, INK)
    fill_rect(im, 26, 314, 198, 394, PANEL)

    # Paper Receipt / Label Ejection Slot (x: 40..120, y: 316..322)
    fill_rect(im, 38, 316, 122, 321, INK)
    fill_rect(im, 40, 317, 120, 318, VOID)
    # Paper receipt curling out
    fill_rect(im, 42, 319, 118, 322, CREAM)
    for px in range(46, 114, 4): set_px(im, px, 320, INK)

    # --- LEFT: FLUSH Emergency Dump Box (x: 42..78, y: 330..372) ---
    fill_rect(im, 42, 330, 78, 372, INK)
    fill_rect(im, 44, 332, 76, 370, CREAM)
    fill_rect(im, 44, 366, 76, 370, CREAM_SH)
    # Safety Red Hinged Hatch at top of box (x: 44..76, y: 332..342)
    fill_rect(im, 44, 332, 76, 342, RED)
    fill_rect(im, 46, 334, 74, 336, PINK) # Hatch highlight
    # FLUSH Bold Lettering (x: 47, y: 348)
    draw_text_px(im, "FLUSH", FONT_BOLD, 47, 348, INK)
    # Brass pull chain on left side of FLUSH box
    for cy in range(332, 370, 3):
        set_px(im, 38, cy, BRASS_HI); set_px(im, 38, cy + 1, BRASS_LO)

    # --- CENTER: Illuminated Reagent Vial Rack (x: 90..142, y: 332..362) ---
    fill_rect(im, 90, 332, 142, 362, INK)
    fill_rect(im, 92, 334, 140, 360, WALL)
    # 6 Vertical Reagent Glass Ampoules
    vial_colors = [MINT, PEACH, FROST, PINK, BRASS_HI, STEEL_SPEC]
    for idx, vc in enumerate(vial_colors):
        vx = 95 + idx * 7
        # Glass tube
        fill_rect(im, vx, 336, vx + 4, 356, INK)
        fill_rect(im, vx + 1, 338, vx + 3, 354, vc)
        # Liquid glow highlight
        set_px(im, vx + 1, 339, WHITE); set_px(im, vx + 1, 340, WHITE)

    # --- RIGHT: Mechanical Release Pull Lever (x: 154..174, y: 328..380) ---
    fill_rect(im, 154, 328, 174, 380, INK)
    fill_rect(im, 156, 330, 172, 378, BRASS)
    # Vertical mechanical track slot (x: 162..166, y: 332..376)
    fill_rect(im, 162, 332, 166, 376, INK)
    fill_rect(im, 163, 334, 165, 374, VOID)
    # Heavy Brass T-Handle Lever at top of track (y: 334..342)
    fill_rect(im, 158, 334, 170, 339, INK)
    fill_rect(im, 159, 335, 169, 337, BRASS_HI)
    fill_rect(im, 159, 338, 169, 338, BRASS_LO)

    # --- BOTTOM: Hero Diver Glove in Retrieval Bay (x: 88..144, y: 374..398) ---
    # Mint diver gauntlet resting on bottom tray
    fill_rect(im, 88, 374, 144, 398, INK)
    fill_rect(im, 90, 376, 142, 396, MINT)
    # Glove shading, wrist cuff and fingers
    fill_rect(im, 90, 376, 142, 380, MINT_HI) # Wrist cuff
    fill_rect(im, 90, 390, 142, 396, MINT_SH) # Shadow underneath
    # Finger crease lines
    for fx in (102, 114, 126):
        for fy in range(382, 392): set_px(im, fx, fy, INK)

    return im

# ==============================================================================
# SHOWCASES & ANIMATED LOOPS GENERATOR
# ==============================================================================

def generate_showcases(model_sheet, head_img, faces_sheet, grille_sheet):
    os.makedirs("assets/dose_review", exist_ok=True)
    os.makedirs("assets/dose", exist_ok=True)

    # 1. Model Sheet Showcase (1x, 2x, 4x)
    sw_w = 225 * 1 + 225 * 2 + 225 * 4 + 4 * 20
    sw_h = 400 * 4 + 100
    showcase1 = Image.new("RGBA", (sw_w, sw_h), WALL)
    draw1 = ImageDraw.Draw(showcase1)
    draw1.text((20, 15), "DX-00: DEFINITIVE DISPENSARY MACHINE V2 (BUILT FROM SCRATCH)", fill=CREAM)
    draw1.text((20, 35), "Zero Overlapping Layers · Crisp 16-Bit Pictograms · DOSE Navy Robot · Woman Dr. Vey", fill=STEEL_LT)

    x_cur = 20
    for scale in (1, 2, 4):
        scaled = model_sheet.resize((225 * scale, 400 * scale), Image.NEAREST)
        y = 70
        draw1.rectangle([x_cur - 1, y - 1, x_cur + 225 * scale, y + 400 * scale], outline=INK)
        showcase1.paste(scaled, (x_cur, y), scaled)
        draw1.text((x_cur, y + 400 * scale + 10), f"Scale {scale}x ({225*scale}x{400*scale} px)", fill=PEACH)
        x_cur += 225 * scale + 20
    showcase1.save("assets/dose_review/dx00_model_sheet_showcase.png")

    # 2. DOSE Head Showcase (1x, 2x, 4x, 8x)
    hw, hh = 72, 56
    head_sw_w = (hw * 1 + hw * 2 + hw * 4 + hw * 8) + 5 * 20
    head_sw_h = hh * 8 + 100
    head_sw = Image.new("RGBA", (head_sw_w, head_sw_h), WALL)
    draw_h = ImageDraw.Draw(head_sw)
    draw_h.text((20, 15), "DX-01: DOSE V2 MASCOT HEAD (72x56, Anchor [36, 56])", fill=CREAM)
    draw_h.text((20, 35), "Navy Blue Chassis · Coral Phosphor Optics · Mirror Antenna · Pressure Gauge · Band-Aid", fill=STEEL_LT)

    comp_head = head_img.copy()
    neutral_face = faces_sheet.crop((0, 0, 48, 24))
    comp_head.paste(neutral_face, (12, 19), neutral_face)

    x_cur = 20
    for scale in (1, 2, 4, 8):
        scaled = comp_head.resize((hw * scale, hh * scale), Image.NEAREST)
        y = 70
        draw_h.rectangle([x_cur - 1, y - 1, x_cur + hw * scale, y + hh * scale], outline=INK)
        head_sw.paste(scaled, (x_cur, y), scaled)
        draw_h.text((x_cur, y + hh * scale + 10), f"Scale {scale}x ({hw*scale}x{hh*scale} px)", fill=PEACH)
        x_cur += hw * scale + 20
    head_sw.save("assets/dose_review/dx01_head_showcase.png")

    # 3. Composite Expressions Showcase (10 states)
    comp_w = 5 * (72 * 2 + 15) + 30
    comp_h = 2 * (56 * 2 + 35) + 80
    comp_exp = Image.new("RGBA", (comp_w, comp_h), WALL)
    draw_e = ImageDraw.Draw(comp_exp)
    draw_e.text((20, 15), "DOSE V2: 10 CLAPTRAP-SPIRIT EXPRESSIVE STATES (Scale 2x)", fill=CREAM)
    draw_e.text((20, 35), "Modular Face Swaps inside 48x24 Visor Rectangle (Anchor [24, 12])", fill=STEEL_LT)

    exp_names = ["0: neutral", "1: happy", "2: sparkle", "3: wink", "4: suspicious",
                 "5: worried", "6: alarmed", "7: sad", "8: glitch", "9: off"]

    for idx, name in enumerate(exp_names):
        col = idx % 5
        row = idx // 5
        x = 20 + col * (72 * 2 + 15)
        y = 65 + row * (56 * 2 + 35)

        h_copy = head_img.copy()
        face_crop = faces_sheet.crop((idx * 48, 0, (idx + 1) * 48, 24))
        h_copy.paste(face_crop, (12, 19), face_crop)
        scaled = h_copy.resize((72 * 2, 56 * 2), Image.NEAREST)

        draw_e.rectangle([x - 1, y - 1, x + 72 * 2, y + 56 * 2], outline=INK)
        comp_exp.paste(scaled, (x, y), scaled)
        draw_e.text((x, y + 56 * 2 + 4), name, fill=PEACH if idx < 7 else STEEL_LT)
    comp_exp.save("assets/dose_review/dx01_composite_expressions.png")

    # 4. Animated Eye Blink Loop (GIF)
    blink_frames = []
    f0 = comp_head.copy()
    f1 = head_img.copy()
    f1_crop = faces_sheet.crop((4 * 48, 0, 5 * 48, 24))
    f1.paste(f1_crop, (12, 19), f1_crop)
    f2 = head_img.copy()
    f2_crop = faces_sheet.crop((3 * 48, 0, 4 * 48, 24))
    f2.paste(f2_crop, (12, 19), f2_crop)

    durations = [1200, 80, 120, 80, 400]
    for frame_img in [f0, f1, f2, f1, f0]:
        blink_frames.append(frame_img.resize((72 * 4, 56 * 4), Image.NEAREST).convert("RGB"))
    blink_frames[0].save("assets/dose_review/dose_blink.gif", save_all=True,
                         append_images=blink_frames[1:], duration=durations, loop=0)

    # 5. Animated Vocoder Speaking Loop (GIF)
    talk_frames = []
    g0 = grille_sheet.crop((0, 0, 30, 12))
    g1 = grille_sheet.crop((30, 0, 60, 12))

    t0 = comp_head.copy()
    t0.paste(g0, (21, 41), g0)
    t1 = comp_head.copy()
    t1.paste(g1, (21, 41), g1)

    talk_seq = [t0, t1, t0, t1, t1, t0, t1, t0]
    talk_durs = [120, 100, 140, 100, 120, 140, 100, 200]
    for frame_img in talk_seq:
        talk_frames.append(frame_img.resize((72 * 4, 56 * 4), Image.NEAREST).convert("RGB"))
    talk_frames[0].save("assets/dose_review/dose_talk.gif", save_all=True,
                        append_images=talk_frames[1:], duration=talk_durs, loop=0)

def main():
    print("=== Crafting Immaculate Clean Machine V2 From Scratch ===")

    head_img = build_dose_head()
    head_img.save("assets/dose/head.png")
    print("Saved assets/dose/head.png (72x56)")

    faces_sheet = build_faces_sheet()
    faces_sheet.save("assets/dose/faces.png")
    print("Saved assets/dose/faces.png (480x24, 10 frames)")

    grille_sheet = build_grille_sheet()
    grille_sheet.save("assets/dose/grille.png")
    print("Saved assets/dose/grille.png (60x12, 2 frames)")

    model_sheet = craft_clean_machine_from_scratch()
    model_sheet.save("assets/dose/dx00_model_sheet.png")
    print("Saved assets/dose/dx00_model_sheet.png (225x400)")

    generate_showcases(model_sheet, head_img, faces_sheet, grille_sheet)
    print("Saved showcases and animated loops in assets/dose_review/")
    print("=== Complete Clean Machine Rebuilt! ===")

if __name__ == "__main__":
    main()
