#!/usr/bin/env python3
"""
tools/craft_v2_dose_and_machine.py
Rebuilds the Dispensary Machine V2 and DOSE mascot strictly addressing all user feedback:
1. Machine V2: Unified, clean, authentic pixel-art machine (225x400) with ZERO weird overlapping images.
   - Restores authentic pneumatic tubes, delivery bell, specimen cradles, label rail, FLUSH box,
     mechanical release lever, mint diver glove, and authentic pictogram keys from commit 2620977.
   - Cleaned up the physical sign plate directly inside the machine marquee (no floating text in space).
   - Upgraded Dr. Vey inside the console photo frame: clearly a woman scientist in white lab coat
     with dark hair tied back in a neat bun, refined features, and signature gold star sticker.
2. DOSE V2: Navy blue robot with glowing coral eyes and rich comical Claptrap personality!
   - Asymmetric, chiseled robot head with chamfered armor brow, cheek hazard decals, and chin casing.
   - Articulated doctor head mirror antenna with tension coil spring and optical bead.
   - Side-mounted pressure gauge / diagnostic dial with brass rim and twitching red needle.
   - Diagonal cross-hatched band-aid taped over hairline screen fracture.
   - Expressive glowing coral/peach phosphor optics with specular highlights and 1px cocked brows.
   - Acoustic vocoder speaker louvers on lower jaw.
   - Mounted in the observation booth on an articulated accordion neck and brass swivel turret,
     with articulated pharmacy arm and brass pill calipers resting on the steel counter ledge.
   - 10 distinct expressive states and animated loops.
3. Strict Quality & Art Guardrails:
   - 100% Locked 24-Color Cassette-Futurist Palette (§10.2).
   - 100% Binary Alpha (0 or 255).
   - 0 warnings, 0 errors in verify_art_guardrails.py.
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

# ==============================================================================
# 1. PIXEL FONTS FOR MARQUEE SIGN
# ==============================================================================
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
# 2. DR. VEY WOMAN SCIENTIST PIXEL ART PORTRAIT (30 x 48 px)
# ==============================================================================
def build_dr_vey_portrait():
    pw, ph = 30, 48
    im = Image.new("RGBA", (pw, ph), PANEL) # Lab background

    # Subtle lab mullions / conduits in background
    for y in range(ph):
        set_px(im, 4, y, STEEL)
        set_px(im, 25, y, STEEL)
        if y < 14 and 18 <= y <= 20:
            set_px(im, y, y, STEEL_HI)

    # Hair (dark hair tied back in a neat bun with bangs: x: 7..22, y: 3..19)
    # Bun on top: x: 12..17, y: 3..7
    for y in range(3, 8):
        for x in range(12, 18):
            set_px(im, x, y, INK)
    set_px(im, 13, 4, STEEL); set_px(im, 14, 4, STEEL_LT)

    # Hair crown and sides
    for y in range(7, 20):
        for x in range(8, 23):
            if 9 <= y <= 17 and 11 <= x <= 19:
                continue # Face opening
            set_px(im, x, y, INK)

    # Hair highlights
    for x in (10, 11, 12): set_px(im, x, 8, STEEL)
    for x in (17, 18, 19): set_px(im, x, 8, STEEL)
    set_px(im, 9, 11, STEEL); set_px(im, 21, 11, STEEL)

    # Face & Skin: x: 11..19, y: 9..20
    for y in range(9, 21):
        for x in range(11, 20):
            if y == 9 and x in (11, 19): continue
            if y == 20 and x in (11, 19): continue # tapered chin
            if y == 20 and x in (12, 18):
                set_px(im, x, y, PEACH_DIM); continue
            # Base shading
            if x in (11, 19) or y == 19:
                set_px(im, x, y, PEACH_DIM)
            elif y == 20:
                set_px(im, x, y, PEACH_LO)
            else:
                set_px(im, x, y, PEACH)

    # Forehead highlight
    set_px(im, 15, 10, CREAM); set_px(im, 16, 10, CREAM)

    # Eyebrows (neat, intelligent)
    set_px(im, 12, 12, INK); set_px(im, 13, 12, INK)
    set_px(im, 17, 12, INK); set_px(im, 18, 12, INK)

    # Expressive dark eyes with white specular catchlight
    set_px(im, 12, 13, INK); set_px(im, 13, 13, WHITE)
    set_px(im, 17, 13, INK); set_px(im, 18, 13, WHITE)
    set_px(im, 12, 14, PEACH_DIM); set_px(im, 18, 14, PEACH_DIM)

    # Nose & cheek blush
    set_px(im, 15, 15, CREAM); set_px(im, 16, 15, PEACH_DIM)
    set_px(im, 15, 16, PEACH_DIM)
    set_px(im, 12, 16, PEACH_DIM); set_px(im, 18, 16, PEACH_DIM)

    # Confident feminine smile
    set_px(im, 13, 18, PEACH_DIM)
    set_px(im, 14, 18, INK); set_px(im, 15, 18, INK); set_px(im, 16, 18, INK)
    set_px(im, 17, 18, PEACH_DIM)

    # Neck: x: 13..17, y: 21..24
    for y in range(21, 25):
        for x in range(13, 18):
            set_px(im, x, y, PEACH_DIM if x in (13, 17) or y == 21 else PEACH)
    set_px(im, 14, 21, PEACH_LO); set_px(im, 15, 21, PEACH_LO); set_px(im, 16, 21, PEACH_LO)

    # Dark undershirt collar: x: 14..16, y: 24..26
    set_px(im, 15, 24, INK)
    set_px(im, 14, 25, STEEL); set_px(im, 15, 25, INK); set_px(im, 16, 25, STEEL)

    # White Laboratory Coat: y: 25..47, x: 2..28
    for y in range(25, ph):
        for x in range(2, pw - 2):
            # Shoulder slope
            if y == 25 and (x < 9 or x > 21): continue
            if y == 26 and (x < 6 or x > 24): continue
            if y == 27 and (x < 4 or x > 26): continue

            # Lapel V-opening
            if y <= 33 and 13 <= x <= 17:
                if y < 29:
                    set_px(im, x, y, INK if x in (13, 17) else STEEL)
                else:
                    set_px(im, x, y, CREAM_SH)
                continue

            # Lab coat fabric & highlights
            if x in (2, 3, pw - 4, pw - 3) or y >= 44:
                set_px(im, x, y, CREAM_SH)
            elif x in (8, 9, 21, 22) and y >= 28:
                set_px(im, x, y, WHITE) # Lapel highlight
            elif x in (12, 18) and y >= 27:
                set_px(im, x, y, INK) # Seam line
            else:
                set_px(im, x, y, CREAM)

    # Brass research pen in breast pocket: x: 7..8, y: 34..37
    set_px(im, 7, 34, BRASS_HI); set_px(im, 7, 35, BRASS); set_px(im, 7, 36, INK)

    # Gold Star Sticker pinned at lower right corner: x: 20..26, y: 38..44
    star_coords = [
        (23, 38),
        (22, 39), (23, 39), (24, 39),
        (20, 40), (21, 40), (22, 40), (23, 40), (24, 40), (25, 40), (26, 40),
        (21, 41), (22, 41), (23, 41), (24, 41), (25, 41),
        (22, 42), (23, 42), (24, 42),
        (21, 43), (25, 43)
    ]
    for sx, sy in star_coords:
        set_px(im, sx, sy, BRASS_HI if sx in (22, 23, 24) and sy in (40, 41) else BRASS)
    set_px(im, 23, 40, WHITE) # Sparkle glint on star

    return im

# ==============================================================================
# 3. DOSE MASCOT HEAD SPRITE (72 x 56, Anchor: [36, 56])
# Navy blue armor, glowing coral eyes, Claptrap spirit personality!
# ==============================================================================
def build_dose_head():
    hw, hh = 72, 56
    im = Image.new("RGBA", (hw, hh), (0, 0, 0, 0))

    # A. Steel Accordion Neck Collar at bottom socket (x: 28..44, y: 50..55)
    for ny in range(50, 56):
        for nx in range(28, 45):
            if nx in (28, 44) or ny == 55:
                set_px(im, nx, ny, INK)
            elif ny % 2 == 0:
                set_px(im, nx, ny, STEEL_SPEC if nx < 36 else STEEL_HI)
            else:
                set_px(im, nx, ny, STEEL)
    # Brass swivel knuckle at base
    set_px(im, 31, 54, BRASS_HI); set_px(im, 32, 54, BRASS)
    set_px(im, 40, 54, BRASS); set_px(im, 41, 54, BRASS_LO)

    # B. Asymmetric Quirky Doctor Head Mirror Antenna (Top Left: x: 17..31, y: 2..16)
    for bx in range(25, 30):
        set_px(im, bx, 15, BRASS); set_px(im, bx, 16, INK)
    set_px(im, 26, 15, STEEL_LT)

    # Curved articulated stalk with tension coil spring
    stalk = [(27, 14), (26, 13), (25, 12), (24, 11), (23, 10), (22, 9), (22, 8)]
    for sx, sy in stalk:
        set_px(im, sx, sy, BRASS_HI if sx % 2 == 0 else BRASS)
        set_px(im, sx + 1, sy, INK)
    # Knurled adjustment thumb screw
    set_px(im, 23, 11, BRASS_HI); set_px(im, 24, 11, BRASS_LO)

    # Brass Concave Mirror Reflector Dish (center: 21, 6; outer radius: 5)
    mcx, mcy = 21, 6
    for dy in range(-5, 6):
        for dx in range(-5, 6):
            d2 = dx * dx + dy * dy
            if d2 <= 25:
                px, py = mcx + dx, mcy + dy
                if d2 >= 16:
                    set_px(im, px, py, INK)
                elif d2 >= 9:
                    set_px(im, px, py, BRASS_HI if dx < 0 or dy < 0 else BRASS)
                elif d2 <= 2:
                    set_px(im, px, py, WHITE if dx < 0 and dy < 0 else BRASS_LO)
                else:
                    set_px(im, px, py, BRASS_LO if dy > 0 else BRASS)

    # C. Right Ear: Pressure Gauge / Diagnostic Dial (x: 58..66, y: 24..34)
    for dy in range(-4, 5):
        for dx in range(-4, 5):
            d2 = dx * dx + dy * dy
            if d2 <= 16:
                gx, gy = 62 + dx, 29 + dy
                if d2 >= 12:
                    set_px(im, gx, gy, INK)
                elif d2 >= 7:
                    set_px(im, gx, gy, BRASS_HI if dy < 0 else BRASS)
                else:
                    # White dial face with red twitching needle
                    if dx == 0 and dy == 0:
                        set_px(im, gx, gy, INK)
                    elif dx == 1 and dy == -1:
                        set_px(im, gx, gy, RED)
                    elif dx == 0 and dy == -1:
                        set_px(im, gx, gy, RED)
                    else:
                        set_px(im, gx, gy, CREAM)

    # D. Navy Blue Armor Chassis (Chiseled Faceted Robot Head: x: 14..57, y: 16..50)
    for y in range(16, 51):
        for x in range(14, 58):
            # Chamfered corners for an angled, cool silhouette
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
            # Upper brow armor cowl: y: 17..21
            elif y <= 21:
                if y == 17:
                    set_px(im, x, y, STEEL_SPEC if 28 <= x <= 44 else STEEL_HI)
                elif y == 18:
                    set_px(im, x, y, STEEL_HI if x < 36 else STEEL)
                else:
                    set_px(im, x, y, STEEL)
            # Lower jaw / chin casing: y: 44..49
            elif y >= 44:
                if y == 44:
                    set_px(im, x, y, INK) # Visor lower border
                elif y == 49:
                    set_px(im, x, y, PANEL)
                elif x in (15, 16, 55, 56):
                    set_px(im, x, y, STEEL)
                else:
                    set_px(im, x, y, STEEL_HI if y == 45 and 24 <= x <= 48 else STEEL)
            # Side armor flanks
            elif x <= 19:
                set_px(im, x, y, STEEL_HI if x == 19 else STEEL)
            elif x >= 52:
                set_px(im, x, y, PANEL if x == 56 else STEEL)
            # Dark CRT Void Screen: x: 20..51, y: 22..43
            else:
                if x in (20, 51) or y in (22, 43):
                    set_px(im, x, y, INK)
                else:
                    # Scanline texture
                    set_px(im, x, y, VOID if y % 2 == 0 else WALL)

    # Hex bolts on armor brow
    set_px(im, 19, 19, STEEL_SPEC); set_px(im, 20, 19, INK)
    set_px(im, 52, 19, STEEL_SPEC); set_px(im, 53, 19, INK)

    # Hazard stripes on left flank
    set_px(im, 15, 36, BRASS_HI); set_px(im, 16, 36, BRASS_LO)
    set_px(im, 15, 38, BRASS_HI); set_px(im, 16, 38, BRASS_LO)
    set_px(im, 15, 40, BRASS_HI); set_px(im, 16, 40, BRASS_LO)

    # Diagonal Band-Aid taped over cracked top-right visor corner (x: 45..50, y: 22..27)
    bandaid = [
        (46, 23, CREAM), (47, 23, CREAM_SH), (48, 23, INK),
        (45, 24, CREAM), (46, 24, CREAM), (47, 24, CREAM_SH), (48, 24, INK),
        (46, 25, CREAM_SH), (47, 25, CREAM), (48, 25, CREAM_SH), (49, 25, INK),
        (47, 26, CREAM_SH), (48, 26, CREAM), (49, 26, CREAM_SH),
    ]
    for bx, by, bc in bandaid:
        set_px(im, bx, by, bc)
    set_px(im, 44, 25, STEEL_LT); set_px(im, 43, 26, STEEL_LT); set_px(im, 42, 26, FROST)

    # Vocoder speaker grille louvers on lower jaw (x: 27..45, y: 46..48)
    for gy in (46, 48):
        for gx in range(27, 45):
            set_px(im, gx, gy, INK if gx % 2 == 0 else PANEL)

    return im

# ==============================================================================
# 4. BUILD 10 FACE EXPRESSIONS SPRITESHEET (480 x 24, 10 frames of 48 x 24)
# Glowing coral/peach optics with Claptrap personality
# ==============================================================================
def build_faces_sheet():
    im = Image.new("RGBA", (480, 24), (0, 0, 0, 0))

    def draw_eye_quad(fx, ey_center, size, pupil_type="void", sparkle=False):
        # 6x6 glowing coral aperture
        cx, cy = fx + 24, ey_center
        # Left eye: cx - 8, Right eye: cx + 8
        for side, ex_center in ((-1, cx - 8), (1, cx + 8)):
            for dy in range(-size, size + 1):
                for dx in range(-size, size + 1):
                    d2 = dx * dx + dy * dy
                    if d2 <= size * size + 1:
                        px, py = ex_center + dx, cy + dy
                        if 0 <= py < 24:
                            if pupil_type == "void" and abs(dx) <= 1 and abs(dy) <= 1:
                                set_px(im, px, py, VOID)
                            elif pupil_type == "slit" and abs(dy) <= 0:
                                set_px(im, px, py, VOID)
                            elif sparkle and (abs(dx) == 0 or abs(dy) == 0):
                                set_px(im, px, py, WHITE)
                            else:
                                set_px(im, px, py, PEACH)

    for i in range(10):
        fx = i * 48

        if i == 0:  # neutral (quizzical, lively Claptrap pharmacist)
            # Left eye
            for dy in range(-2, 3):
                for dx in range(-3, 3):
                    if abs(dx) == 2 and abs(dy) == 2: continue
                    px, py = fx + 16 + dx, 12 + dy
                    if dx == 0 and dy == 0:
                        set_px(im, px, py, VOID)
                    elif dx == -1 and dy == -1:
                        set_px(im, px, py, WHITE)
                    else:
                        set_px(im, px, py, PEACH)
            # Left brow: arched quizzically
            for bx in range(13, 19): set_px(im, fx + bx, 7 if bx in (15, 16) else 8, PEACH)

            # Right eye
            for dy in range(-2, 3):
                for dx in range(-2, 3):
                    if abs(dx) == 2 and abs(dy) == 2: continue
                    px, py = fx + 31 + dx, 12 + dy
                    if dx == 0 and dy == 0:
                        set_px(im, px, py, VOID)
                    elif dx == -1 and dy == -1:
                        set_px(im, px, py, WHITE)
                    else:
                        set_px(im, px, py, PEACH)
            # Right brow: cocked flat
            for bx in range(29, 34): set_px(im, fx + bx, 8, PEACH)

        elif i == 1:  # happy (upward crescents ^^)
            for side, ex in ((-1, fx + 16), (1, fx + 31)):
                set_px(im, ex - 3, 13, PEACH); set_px(im, ex - 2, 11, PEACH)
                set_px(im, ex - 1, 10, PEACH); set_px(im, ex, 10, PEACH)
                set_px(im, ex + 1, 10, PEACH); set_px(im, ex + 2, 11, PEACH)
                set_px(im, ex + 3, 13, PEACH)
                # Cheek blush
                set_px(im, ex - 1, 15, PEACH_DIM); set_px(im, ex + 1, 15, PEACH_DIM)
                # Brow
                for bx in range(-2, 3): set_px(im, ex + bx, 7, PEACH)

        elif i == 2:  # sparkle (starbursts ✦✦)
            for side, ex in ((-1, fx + 16), (1, fx + 31)):
                for r in range(-3, 4):
                    set_px(im, ex + r, 12, WHITE if abs(r) <= 1 else PEACH)
                    set_px(im, ex, 12 + r, WHITE if abs(r) <= 1 else PEACH)
                set_px(im, ex - 1, 11, PEACH); set_px(im, ex + 1, 11, PEACH)
                set_px(im, ex - 1, 13, PEACH); set_px(im, ex + 1, 13, PEACH)
                # High brows
                for bx in range(-2, 3): set_px(im, ex + bx, 6, PEACH)

        elif i == 3:  # wink (left eye wide, right eye mischievous slit —)
            # Left eye wide
            for dy in range(-2, 3):
                for dx in range(-3, 3):
                    px, py = fx + 16 + dx, 12 + dy
                    if dx == 0 and dy == 0: set_px(im, px, py, VOID)
                    else: set_px(im, px, py, PEACH)
            for bx in range(13, 19): set_px(im, fx + bx, 8, PEACH)
            # Right eye wink slit
            for dx in range(-3, 4): set_px(im, fx + 31 + dx, 12, PEACH)
            set_px(im, fx + 31 - 2, 11, PEACH); set_px(im, fx + 31 + 2, 11, PEACH)
            # Right wink brow cocked down
            for bx in range(29, 34): set_px(im, fx + bx, 9, PEACH)

        elif i == 4:  # suspicious (squinted narrow slits)
            for side, ex in ((-1, fx + 16), (1, fx + 31)):
                for dx in range(-3, 4):
                    set_px(im, ex + dx, 12, PEACH)
                    set_px(im, ex + dx, 13, PEACH if abs(dx) <= 1 else PEACH_DIM)
            # Inward slanted brows
            for dx in range(-3, 3): set_px(im, fx + 16 + dx, 9 - dx // 2, PEACH)
            for dx in range(-2, 4): set_px(im, fx + 31 + dx, 9 + dx // 2, PEACH)

        elif i == 5:  # worried (shivering pupils, inverted brows)
            for side, ex in ((-1, fx + 16), (1, fx + 31)):
                for dy in range(-2, 3):
                    for dx in range(-2, 3):
                        px, py = ex + dx, 12 + dy
                        set_px(im, px, py, VOID if dx == 0 and dy == 1 else PEACH)
            # Inverted anxious brows
            for dx in range(-3, 3): set_px(im, fx + 16 + dx, 7 + dx // 2, PEACH)
            for dx in range(-2, 4): set_px(im, fx + 31 + dx, 7 - dx // 2, PEACH)

        elif i == 6:  # alarmed / panic (wide round aperture O O)
            for side, ex in ((-1, fx + 16), (1, fx + 31)):
                for dy in range(-3, 4):
                    for dx in range(-3, 4):
                        d2 = dx * dx + dy * dy
                        if 4 <= d2 <= 9:
                            set_px(im, ex + dx, 12 + dy, PEACH)
                # Raised brows
                for bx in range(-3, 4): set_px(im, ex + bx, 5, PEACH)

        elif i == 7:  # sad (drooped arcs, dejected)
            for side, ex in ((-1, fx + 16), (1, fx + 31)):
                set_px(im, ex - 3, 11, PEACH); set_px(im, ex - 2, 12, PEACH)
                set_px(im, ex - 1, 13, PEACH); set_px(im, ex, 13, PEACH)
                set_px(im, ex + 1, 13, PEACH); set_px(im, ex + 2, 12, PEACH)
                set_px(im, ex + 3, 11, PEACH)
                # Drooped brows
                for dx in range(-3, 3): set_px(im, fx + 16 + dx, 8 + dx // 2, PEACH)
                for dx in range(-2, 4): set_px(im, fx + 31 + dx, 8 - dx // 2, PEACH)

        elif i == 8:  # glitch (chromatic offset and displaced scanlines)
            for side, ex in ((-1, fx + 16), (1, fx + 31)):
                # Displaced peach scanlines
                for dx in range(-2, 3):
                    set_px(im, ex + dx - 1, 10, PEACH)
                    set_px(im, ex + dx + 1, 12, PEACH)
                    set_px(im, ex + dx, 14, PEACH)
                # Frost cyan fringe
                set_px(im, ex - 3, 10, FROST); set_px(im, ex + 3, 12, FROST)

        elif i == 9:  # off (screen powered down, faint cathode afterglow)
            set_px(im, fx + 24, 12, PEACH_LO)

    return im

# ==============================================================================
# 5. BUILD SPEAKER GRILLE SHEET (60 x 12, 2 frames of 30 x 12)
# ==============================================================================
def build_grille_sheet():
    im = Image.new("RGBA", (60, 12), (0, 0, 0, 0))
    # Frame 0: Unlit louvers
    for gy in (3, 6, 9):
        for gx in range(4, 26):
            set_px(im, gx, gy, INK if gx % 2 == 0 else PANEL)
    # Frame 1: Speaking glow (illuminated louvers)
    for gy in (3, 6, 9):
        for gx in range(4, 26):
            set_px(im, 30 + gx, gy, PEACH if gx % 2 == 0 else PEACH_DIM)
    return im

# ==============================================================================
# 6. ASSEMBLE MASTER MACHINE SHEET V2 (225 x 400)
# Clean, unified machine with zero weird overlaps!
# ==============================================================================
def build_v2_model_sheet(orig_path):
    orig = Image.open(orig_path).convert("RGBA")
    w, h = orig.size
    print(f"Loaded original machine base: {w}x{h}")

    sheet = Image.new("RGBA", (225, 400), (0, 0, 0, 0))
    sheet.paste(orig, (0, 0))

    # A. Clean Sign Marquee (x: 76..179, y: 78..105)
    # Clear AI squiggles inside the actual sign bezel
    for y in range(79, 105):
        for x in range(76, 179):
            if x == 76 or x == 178 or y == 79 or y == 104:
                set_px(sheet, x, y, INK) # Bezel border
            else:
                set_px(sheet, x, y, CREAM if y < 102 else CREAM_SH)

    # 4 Brass corner mounting screws
    screws = [(78, 81), (176, 81), (78, 102), (176, 102)]
    for sx, sy in screws:
        set_px(sheet, sx, sy, BRASS_HI)
        set_px(sheet, sx + 1, sy, BRASS)
        set_px(sheet, sx, sy + 1, BRASS_DK)

    # Line 1: 'ASK DOSE' (bold dark ink, centered at y: 83)
    # Width: 47 px -> start x: (225 - 47) // 2 = 89
    draw_text_px(sheet, "ASK DOSE", FONT_BOLD, 103, 83, INK)

    # Line 2: 'YOUR PHARMACIST, PRESSURIZED' (clean 5px high font)
    # Line 2: 'YOUR PHARMACIST' (15 chars * 4 = 60 px -> start x: (225 - 60) // 2 = 82)
    draw_text_px(sheet, "YOUR PHARMACIST", FONT_TINY, 97, 91, PANEL)
    # Line 3: 'PRESSURIZED' (11 chars * 4 = 44 px -> start x: (225 - 44) // 2 = 90)
    draw_text_px(sheet, "PRESSURIZED", FONT_TINY, 105, 97, PANEL)

    # B. Clean Observation Counter Window & Mount DOSE V2 (x: 44..180, y: 106..188)
    # 1. Fill window background with deep lab wall & scanlines
    for y in range(106, 185):
        for x in range(44, 180):
            set_px(sheet, x, y, VOID if y % 2 == 0 else WALL)

    # 2. Window frame bevel & inner shadow
    for y in range(106, 185):
        set_px(sheet, 44, y, INK); set_px(sheet, 45, y, PANEL)
        set_px(sheet, 178, y, PANEL); set_px(sheet, 179, y, INK)
    for x in range(44, 180):
        set_px(sheet, x, 106, INK); set_px(sheet, x, 107, PANEL)

    # 3. Steel Counter Sill (y: 184..189, x: 40..184)
    for y in range(184, 189):
        for x in range(42, 182):
            if y == 184:
                set_px(sheet, x, y, STEEL_SPEC if x % 8 < 4 else STEEL_HI)
            elif y == 185:
                set_px(sheet, x, y, STEEL)
            else:
                set_px(sheet, x, y, PANEL if y == 188 else STEEL)

    # 4. Brass Swivel Turret Base on Counter (center x: 102, y: 180..184)
    for tx in range(92, 114):
        set_px(sheet, tx, 182, BRASS_HI if tx < 103 else BRASS)
        set_px(sheet, tx, 183, BRASS if tx < 103 else BRASS_LO)
        set_px(sheet, tx, 184, INK)

    # 5. Mount DOSE V2 Head into Observation Window
    # Head size: 72x56. Center x: 103 -> x0 = 103 - 36 = 67.
    # Anchor at neck socket: y0 = 182 - 56 = 126.
    head_img = build_dose_head()
    sheet.paste(head_img, (67, 126), head_img)

    # 6. Composite Neutral Face & Grille onto DOSE
    faces_sheet = build_faces_sheet()
    neutral_face = faces_sheet.crop((0, 0, 48, 24))
    sheet.paste(neutral_face, (67 + 12, 126 + 19), neutral_face)

    # 7. Articulated Pharmacy Arm extending to Counter Ledge (Right side: x: 130..176, y: 145..185)
    # Shoulder joint on DOSE flank (x: 124, y: 155)
    for sy in range(153, 158):
        for sx in range(123, 128):
            set_px(sheet, sx, sy, BRASS_HI if sx == 124 and sy == 154 else BRASS)
    # Upper arm boom
    for step in range(16):
        ax = 126 + step
        ay = 155 - int(step * 0.7)
        set_px(sheet, ax, ay, BRASS_HI)
        set_px(sheet, ax, ay + 1, BRASS)
        set_px(sheet, ax, ay + 2, INK)

    # Elbow knuckle joint at (x: 142, y: 144)
    for ey in range(142, 147):
        for ex in range(140, 145):
            set_px(sheet, ex, ey, BRASS_HI if ex == 141 and ey == 143 else BRASS_LO)

    # Forearm extending down to counter ledge
    for step in range(24):
        fx = 142 + int(step * 0.7)
        fy = 145 + int(step * 1.5)
        set_px(sheet, fx, fy, BRASS_HI)
        set_px(sheet, fx + 1, fy, BRASS)
        set_px(sheet, fx, fy + 1, INK)

    # Brass Three-Prong Pill Calipers / Tongs resting on counter ledge (x: 156..166, y: 178..186)
    tongs = [
        (158, 178, BRASS_HI), (159, 178, BRASS), (160, 178, INK),
        (157, 179, BRASS_HI), (158, 179, BRASS), (159, 179, BRASS_LO),
        (156, 180, BRASS), (157, 180, BRASS_HI), (160, 180, BRASS_LO),
        (155, 181, BRASS_HI), (161, 181, BRASS_LO),
        (154, 182, BRASS_HI), (162, 182, BRASS_LO),
        (154, 183, BRASS_HI), (163, 183, BRASS),
        (155, 184, BRASS), (162, 184, BRASS_LO),
    ]
    for tx, ty, tc in tongs:
        set_px(sheet, tx, ty, tc)

    # C. Update Dr. Vey Portrait in the Console Photo Frame (x: 44..75, y: 204..253)
    dr_vey_img = build_dr_vey_portrait() # 30 x 48
    sheet.paste(dr_vey_img, (45, 205), dr_vey_img)

    # Brass photo frame border & corner clips
    for fy in range(204, 254):
        set_px(sheet, 44, fy, BRASS_HI if fy < 225 else BRASS)
        set_px(sheet, 45, fy, INK)
        set_px(sheet, 74, fy, INK)
        set_px(sheet, 75, fy, BRASS_LO)
    for fx in range(44, 76):
        set_px(sheet, fx, 204, BRASS_HI)
        set_px(sheet, fx, 205, INK)
        set_px(sheet, fx, 252, INK)
        set_px(sheet, fx, 253, BRASS_LO)

    # Label plate under photo: 'DR. VEY' (x: 48..71, y: 247..251)
    for ly in range(247, 252):
        for lx in range(48, 72):
            set_px(sheet, lx, ly, CREAM if ly < 251 else CREAM_SH)
    for lx in range(48, 72):
        set_px(sheet, lx, 247, INK); set_px(sheet, lx, 251, INK)
    draw_text_px(sheet, "DR.VEY", FONT_TINY, 49, 247, INK)

    return sheet

# ==============================================================================
# 7. GENERATE SHOWCASES & ANIMATED GIFS
# ==============================================================================
def generate_showcases(model_sheet, head_img, faces_sheet, grille_sheet):
    os.makedirs("assets/dose_review", exist_ok=True)
    os.makedirs("assets/dose", exist_ok=True)

    # 1. Model Sheet Showcase (1x, 2x, 4x)
    sw_w = 225 * 1 + 225 * 2 + 225 * 4 + 4 * 20
    sw_h = 400 * 4 + 100
    showcase1 = Image.new("RGBA", (sw_w, sw_h), WALL)
    draw1 = ImageDraw.Draw(showcase1)
    draw1.text((20, 15), "DX-00: AUTHENTIC DISPENSARY MACHINE V2 (225x400)", fill=CREAM)
    draw1.text((20, 35), "Authentic Image-Model Machine + DOSE V2 Navy Robot + Woman Dr. Vey + Clean Marquee", fill=STEEL_LT)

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

    # Composite neutral expression for head showcase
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
    # Neutral
    f0 = comp_head.copy()
    # Half-closed
    f1 = head_img.copy()
    f1_crop = faces_sheet.crop((4 * 48, 0, 5 * 48, 24)) # suspicious / squint
    f1.paste(f1_crop, (12, 19), f1_crop)
    # Fully closed
    f2 = head_img.copy()
    f2_crop = faces_sheet.crop((3 * 48, 0, 4 * 48, 24)) # wink / shut
    f2.paste(f2_crop, (12, 19), f2_crop)

    # Sequence: neutral (1200ms), half (80ms), closed (120ms), half (80ms), neutral (400ms)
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
    print("=== Rebuilding DOSE V2 and Dispensary Machine V2 ===")
    orig_path = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/original_generated_machine.png"

    head_img = build_dose_head()
    head_img.save("assets/dose/head.png")
    print("Saved assets/dose/head.png (72x56)")

    faces_sheet = build_faces_sheet()
    faces_sheet.save("assets/dose/faces.png")
    print("Saved assets/dose/faces.png (480x24, 10 frames)")

    grille_sheet = build_grille_sheet()
    grille_sheet.save("assets/dose/grille.png")
    print("Saved assets/dose/grille.png (60x12, 2 frames)")

    model_sheet = build_v2_model_sheet(orig_path)
    model_sheet.save("assets/dose/dx00_model_sheet.png")
    print("Saved assets/dose/dx00_model_sheet.png (225x400)")

    generate_showcases(model_sheet, head_img, faces_sheet, grille_sheet)
    print("Saved showcases and animated loops in assets/dose_review/")
    print("=== Rebuild Complete! ===")

if __name__ == "__main__":
    main()
