#!/usr/bin/env python3
"""
tools/craft_cool_dose.py
Crafts the upgraded "Cool Robot" DOSE assets based on Mathew's feedback:
1. Cool chiseled cassette-futurist chassis for DOSE Mascot Head (assets/dose/head.png, 72x56).
   - Beveled armor brow with sun hood visor casting shadow on CRT.
   - Dual-pivot articulated brass armature with hydraulic knuckles and conduit wire.
   - Recessed CRT monitor housing with corner hex bolts.
   - Machined vocoder acoustic lower jaw with glowing peach intake louvers.
   - Medical band-aid over hairline armor crack.
   - Heavy ribbed neck collar socket.
2. 10 expressive CRT face swaps (assets/dose/faces.png, 480x24) with glowing peach phosphor glyphs.
3. Updated model sheet (assets/dose/dx00_model_sheet.png, 225x400) featuring:
   - Upgraded cool robot DOSE in neutral pose.
   - Dr. Vey clearly depicted as a woman scientist in lab coat.
   - Crisp 16-bit pixel typography for 'ASK DOSE', 'PHARMACIST, PRESSURIZED', 'DR. VEY', 'FLUSH', 'REFILLS'.
   - Clean pictogram keys and thumb controls.
4. Animated review GIFs (blink, talk) and side-by-side showcases in assets/dose_review/.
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

PEACH = (255, 181, 154, 255)    # #FFB59A Warm peach phosphor glow (help/presence)
PEACH_DIM = (181, 113, 95, 255) # #B5715F Dim peach phosphor
PEACH_LO = (122, 74, 72, 255)   # #7A4A48 Scanline bloom / phosphor halo

BRASS_HI = (232, 199, 122, 255) # #E8C77A Brass bright specular highlight
BRASS = (184, 134, 59, 255)     # #B8863B Brushed brass chassis & mirror rim
BRASS_LO = (122, 85, 36, 255)   # #7A5524 Brass shadow & armature knuckle
BRASS_DK = (74, 48, 24, 255)    # #4A3018 Deep brass shadow / conduit fitting

FROST = (159, 232, 255, 255)    # #9FE8FF Glass highlight / frost / glitch fringe
GLASSC = (92, 143, 191, 255)    # #5C8FBF Thick glass reflection mid-tone

RED = (194, 24, 58, 255)        # #C2183A FLUSH safety red / alarm tell
PINK = (255, 158, 199, 255)     # #FF9EC7 Enamel pink accents
WHITE = (255, 255, 255, 255)    # #FFFFFF Specular reflection gleam

MINT = (124, 245, 208, 255)     # #7CF5D0 Hero diver glove
MINT_SH = (63, 201, 164, 255)   # #3FC9A4 Glove shadow
MINT_HI = (217, 255, 243, 255)  # #D9FFF3 Glove highlight

# ==============================================================================
# 1. UPGRADED "COOL ROBOT" DOSE HEAD SPRITE (72 x 56, anchor [36, 56])
# ==============================================================================

def build_cool_head():
    """
    Constructs the chiseled cassette-futurist DOSE mascot head:
    72x56 pixels. Anchor: [36, 56].
    - Upper brass hydraulic articulated armature (y: 0..16) with dual pivot knuckle & cable.
    - Large doctor reflector concave dish (outer dia 13px, center at x: 26, y: 7).
    - Heavy chiseled armor brow with protective visor hood (y: 16..22).
    - Recessed CRT monitor housing (y: 21..41, x: 10..61).
    - Hex mounting bolts on armor corners.
    - Medical tape across hairline fracture on upper right brow.
    - Machined vocoder acoustic lower jaw (y: 40..51) with beveled intake louvers.
    - Reinforced neck collar socket (y: 52..55).
    """
    im = Image.new("RGBA", (72, 56), (0, 0, 0, 0))
    pix = im.load()

    def set_px(x, y, c):
        if 0 <= x < 72 and 0 <= y < 56:
            pix[x, y] = c

    # --------------------------------------------------------------------------
    # A. Hydraulic Brass Armature & Doctor Reflector Dish
    # Centered slightly offset to left (x: 27, y: 7) like a surgeon's headband optic
    # --------------------------------------------------------------------------
    # Armature base plate on top chassis (x: 33..39, y: 14..16)
    for bx in range(33, 40):
        set_px(bx, 15, BRASS_LO)
        set_px(bx, 16, INK)
    set_px(34, 15, STEEL_LT) # Mounting hex bolt
    set_px(38, 15, STEEL_LT)

    # Hydraulic pivot arm angling left to the dish (x: 28..35, y: 8..14)
    arm_coords = [
        (35, 14), (36, 14), (35, 13), (34, 13), (34, 12), (33, 12),
        (32, 11), (33, 11), (31, 10), (32, 10), (30, 9), (31, 9), (29, 8), (30, 8)
    ]
    for ax, ay in arm_coords:
        set_px(ax, ay, BRASS)
        set_px(ax, ay + 1, BRASS_LO)
        set_px(ax, ay - 1, BRASS_HI)

    # Knurled brass pivot knuckle at elbow (x: 34..36, y: 12..14)
    for kx in range(33, 37):
        for ky in range(12, 15):
            set_px(kx, ky, BRASS)
    set_px(34, 12, BRASS_HI)
    set_px(35, 13, INK) # Pivot pin center

    # Flexible conduit cable looping from lamp base back into head chassis
    conduit_pts = [(28, 12), (29, 13), (30, 14), (30, 15), (31, 16)]
    for cx, cy in conduit_pts:
        set_px(cx, cy, STEEL_HI)
        set_px(cx, cy + 1, INK)

    # Doctor Reflector Dish (Center: 25, 6; Radius: 6 px)
    dcx, dcy = 25, 6
    for dy in range(-6, 7):
        for dx in range(-6, 7):
            d2 = dx * dx + dy * dy
            if d2 <= 36:
                x = dcx + dx
                y = dcy + dy
                if d2 >= 27:
                    set_px(x, y, INK) # Dark brass outer rim boundary
                elif d2 >= 18:
                    set_px(x, y, BRASS_HI if (dx < 0 or dy < 0) else BRASS) # Outer brass bezel
                elif d2 >= 9:
                    set_px(x, y, CREAM_SH if dy > 0 else CREAM) # Concave reflector surface
                elif d2 >= 3:
                    set_px(x, y, STEEL_LT if dy <= 0 else STEEL_HI) # Center emitter housing
                else:
                    set_px(x, y, WHITE) # Optical focal emitter bead
    # Specular lens gleam
    set_px(dcx - 2, dcy - 2, WHITE)
    set_px(dcx - 3, dcy - 2, BRASS_HI)

    # --------------------------------------------------------------------------
    # B. Chiseled Cassette-Futurist Head Chassis Outer Silhouette
    # Width: 70px (x: 1..70), Height: 38px (y: 17..54)
    # Beveled corners: 6px chamfers on top-left, top-right, bottom-left, bottom-right
    # --------------------------------------------------------------------------
    def in_chassis(x, y):
        if x < 2 or x > 69 or y < 17 or y > 53:
            return False
        # Top-left chamfer
        if (x - 2) + (y - 17) < 6: return False
        # Top-right chamfer
        if (69 - x) + (y - 17) < 6: return False
        # Bottom-left chamfer
        if (x - 2) + (53 - y) < 5: return False
        # Bottom-right chamfer
        if (69 - x) + (53 - y) < 5: return False
        return True

    def on_chassis_border(x, y):
        if not in_chassis(x, y): return False
        for dx, dy in ((-1,0),(1,0),(0,-1),(0,1)):
            if not in_chassis(x + dx, y + dy): return True
        return False

    for y in range(16, 55):
        for x in range(1, 71):
            if in_chassis(x, y):
                if on_chassis_border(x, y):
                    set_px(x, y, INK) # Solid 1px outer ink boundary
                elif y <= 21:
                    # Top protective visor armor plate
                    set_px(x, y, STEEL_HI if y == 18 else STEEL)
                elif y == 22:
                    # Visor shadow line over screen
                    set_px(x, y, VOID)
                elif y <= 40:
                    # Mid chassis flanks (recessed CRT is inside x: 12..59)
                    if x <= 11 or x >= 60:
                        set_px(x, y, STEEL if (x == 11 or x == 60) else STEEL_HI)
                    else:
                        # CRT Screen background scanlines
                        set_px(x, y, WALL if (y % 2 == 0) else VOID)
                elif y == 41:
                    # Heavy horizontal chassis panel seam separating monitor from vocoder jaw
                    set_px(x, y, INK)
                elif y <= 50:
                    # Lower jaw: machined cream enamel vocoder housing
                    set_px(x, y, CREAM if y < 48 else CREAM_SH)
                else:
                    # Lower chassis base plate
                    set_px(x, y, CREAM_DK)

    # --------------------------------------------------------------------------
    # C. Mechanical Armor Details, Hex Bolts & Panel Lines
    # --------------------------------------------------------------------------
    # Top Armor Visor Highlight (y: 18, x: 10..61)
    for vx in range(10, 62):
        set_px(vx, 18, STEEL_SPEC if 20 <= vx <= 45 else STEEL_HI)

    # Hex Mounting Bolts on 4 chassis corners
    bolt_locs = [(8, 20), (63, 20), (8, 49), (63, 49)]
    for bx, by in bolt_locs:
        set_px(bx, by, STEEL_LT)
        set_px(bx + 1, by, STEEL_SPEC)
        set_px(bx, by + 1, INK)
        set_px(bx + 1, by + 1, STEEL_HI)

    # Vertical armor reinforcement struts on chassis flanks (x: 5..7 and x: 64..66)
    for sy in range(23, 40):
        set_px(6, sy, STEEL)
        set_px(65, sy, STEEL)
        if sy % 4 == 0:
            set_px(6, sy, STEEL_LT)
            set_px(65, sy, STEEL_LT)

    # --------------------------------------------------------------------------
    # D. Recessed CRT Screen Housing (x: 12..59, y: 22..39)
    # Beveled inner bezel frame casting 1px shadow
    # --------------------------------------------------------------------------
    for sx in range(12, 60):
        set_px(sx, 22, INK)   # Top shadow under visor
        set_px(sx, 23, VOID)  # CRT glass top bevel
        set_px(sx, 40, INK)   # Bottom bezel seam
    for sy in range(22, 41):
        set_px(12, sy, INK)   # Left bezel shadow
        set_px(13, sy, VOID)
        set_px(59, sy, INK)   # Right bezel shadow
        set_px(58, sy, VOID)

    # --------------------------------------------------------------------------
    # E. Medical Tape over Hairline Fracture (Top Right Visor Armor)
    # Visible jagged crack with rugged fabric tape patch
    # --------------------------------------------------------------------------
    # Hairline crack running from visor edge to screen corner
    crack_pts = [(53, 19), (54, 20), (55, 20), (56, 21), (57, 21), (58, 22)]
    for cx, cy in crack_pts:
        set_px(cx, cy, INK)

    # Medical Tape Strip (12x5 angled rectangle over x: 50..61, y: 18..24)
    tape_pts = [
        (50, 19), (51, 19), (52, 20), (53, 20), (54, 21), (55, 21), (56, 22), (57, 22), (58, 23), (59, 23),
        (49, 20), (50, 20), (51, 21), (52, 21), (53, 22), (54, 22), (55, 23), (56, 23), (57, 24), (58, 24),
        (48, 21), (49, 21), (50, 22), (51, 22), (52, 23), (53, 23), (54, 24), (55, 24), (56, 25), (57, 25)
    ]
    for tx, ty in tape_pts:
        # Gauze center vs adhesive edge
        if 52 <= tx <= 55:
            set_px(tx, ty, CREAM)
        else:
            set_px(tx, ty, PEACH_DIM)
    # 1px tape border
    for bx, by in [(50, 18), (51, 18), (60, 23), (47, 21), (58, 26)]:
        set_px(bx, by, PEACH_LO)

    # --------------------------------------------------------------------------
    # F. Machined Vocoder Acoustic Intake Grille (Lower Jaw)
    # Horizontal beveled louvers with dark acoustic depth (y: 43, 46, 49; x: 22..49)
    # --------------------------------------------------------------------------
    # Flanking sensor ports at x: 16 and x: 55
    set_px(16, 45, INK); set_px(17, 45, STEEL_LT)
    set_px(16, 46, BRASS); set_px(17, 46, INK)
    set_px(54, 45, INK); set_px(55, 45, STEEL_LT)
    set_px(54, 46, BRASS); set_px(55, 46, INK)

    # 3 Vocoder Louvers
    for ly in (43, 46, 49):
        for lx in range(22, 50):
            set_px(lx, ly, INK)       # Slit recess
            set_px(lx, ly + 1, CREAM_DK) # Lower louver shelf bevel
            if lx % 2 == 0:
                set_px(lx, ly, PEACH_LO) # Deep unlit acoustic glow hint

    # --------------------------------------------------------------------------
    # G. Reinforced Gooseneck Neck Socket Ring (y: 52..55, x: 28..43)
    # --------------------------------------------------------------------------
    for nx in range(26, 46):
        set_px(nx, 52, STEEL_HI)
        set_px(nx, 53, STEEL)
        set_px(nx, 54, INK)
    set_px(28, 53, STEEL_LT); set_px(43, 53, STEEL_LT) # Collar locking lugs

    return im

# ==============================================================================
# 2. THE 10 CRT FACE EXPRESSION SCREENS (48 x 24 each, total 480 x 24)
# ==============================================================================

def draw_cool_face(f_name):
    """
    Renders one 48x24 CRT screen expression frame with authentic peach phosphor
    (#FFB59A) glowing eye glyphs and 1px brows. STRICTLY ZERO MOUTH.
    """
    im = Image.new("RGBA", (48, 24), (0, 0, 0, 0))
    pix = im.load()

    # CRT scanlines & glass vignette
    for y in range(24):
        for x in range(48):
            dx_c = min(x, 47 - x)
            dy_c = min(y, 23 - y)
            if dx_c < 3 and dy_c < 3 and (2 - dx_c) ** 2 + (2 - dy_c) ** 2 > 4:
                continue
            if dx_c == 0 or dy_c == 0:
                pix[x, y] = INK
            elif dx_c == 1 or dy_c == 1:
                pix[x, y] = VOID
            else:
                pix[x, y] = WALL if (y % 2 == 0) else VOID

    lx, rx, cy = 16, 31, 11

    def put_pixel(x, y, c):
        if 0 <= x < 48 and 0 <= y < 24 and pix[x, y][3] == 255:
            pix[x, y] = c

    def put_glyph(pts, color=PEACH, glow=True):
        if glow:
            for x, y in pts:
                for dx, dy in ((-1,0),(1,0),(0,-1),(0,1)):
                    put_pixel(x + dx, y + dy, PEACH_LO)
        for x, y in pts:
            put_pixel(x, y, color)

    def square_optic(cx, cy):
        # 6x6 robotic square aperture with 2x2 optical pupil center
        pts = []
        for dy in range(-2, 3):
            for dx in range(-2, 3):
                if abs(dx) == 2 and abs(dy) == 2: continue # chamfered corner
                pts.append((cx + dx, cy + dy))
        return pts

    def happy_optic(cx, cy):
        # Crisp inverted caret chevron (^ ^)
        return [
            (cx - 3, cy + 1), (cx - 2, cy), (cx - 1, cy - 1),
            (cx, cy - 1), (cx + 1, cy), (cx + 2, cy + 1)
        ]

    def sparkle_optic(cx, cy):
        # Precision 4-point crosshair glint star
        pts = [(cx, cy), (cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)]
        for i in range(2, 5):
            pts.extend([(cx - i, cy), (cx + i, cy), (cx, cy - i), (cx, cy + i)])
        return pts

    def shutter_line(cx, cy):
        # Closed horizontal shutter slit (-)
        return [(cx + dx, cy) for dx in range(-3, 4)]

    def half_optic(cx, cy):
        # Narrow tactical squint
        return [(cx + dx, cy + dy) for dy in (0, 1) for dx in range(-3, 4)]

    def small_optic(cx, cy):
        # Contracted 4x4 aperture
        return [(cx + dx, cy + dy) for dy in (-1, 0, 1) for dx in (-1, 0, 1)]

    def alarm_optic(cx, cy):
        # Wide angular rectangle slit
        return [(cx + dx, cy + dy) for dy in (0, 1) for dx in range(-4, 5)]

    def brow(cx, cy, slant):
        # 1px brow: slant > 0 (worried), slant < 0 (suspicious/alarmed)
        return [(cx - 2 + i, cy - 5 + (i if slant > 0 else 2 - i) // 2) for i in range(5)]

    if f_name == "neutral":
        put_glyph(square_optic(lx, cy))
        put_glyph(square_optic(rx, cy))
        # Flat 1px robotic brow antennas
        put_glyph([(lx - 2 + i, cy - 5) for i in range(5)], glow=False)
        put_glyph([(rx - 2 + i, cy - 5) for i in range(5)], glow=False)

    elif f_name == "happy":
        put_glyph(happy_optic(lx, cy))
        put_glyph(happy_optic(rx, cy))

    elif f_name == "sparkle":
        put_glyph(sparkle_optic(lx, cy))
        put_glyph(sparkle_optic(rx, cy))

    elif f_name == "wink":
        put_glyph(happy_optic(lx, cy))
        put_glyph(shutter_line(rx, cy))

    elif f_name == "suspicious":
        put_glyph(half_optic(lx, cy))
        put_glyph(half_optic(rx, cy))
        put_glyph(brow(lx, cy, slant=-1), glow=False)
        put_glyph(brow(rx, cy, slant=1), glow=False)

    elif f_name == "worried":
        put_glyph(small_optic(lx, cy))
        put_glyph(small_optic(rx, cy))
        put_glyph(brow(lx, cy, slant=1), glow=False)
        put_glyph(brow(rx, cy, slant=-1), glow=False)

    elif f_name == "alarmed":
        put_glyph(alarm_optic(lx, cy))
        put_glyph(alarm_optic(rx, cy))
        # Red warning brow status lamps
        put_glyph([(lx - 3 + i, cy - 6) for i in range(7)], color=RED, glow=False)
        put_glyph([(rx - 3 + i, cy - 6) for i in range(7)], color=RED, glow=False)

    elif f_name == "sad":
        put_glyph(half_optic(lx, cy + 1))
        put_glyph(half_optic(rx, cy + 1))
        put_glyph(brow(lx, cy + 1, slant=1), glow=False)
        put_glyph(brow(rx, cy + 1, slant=-1), glow=False)

    elif f_name == "glitch":
        # Glitched horizontal scanline tracking slip
        put_glyph(square_optic(lx - 2, cy - 1), color=FROST)
        put_glyph(square_optic(rx + 2, cy + 1), color=PEACH)
        for gx in range(6, 42):
            if gx % 3 != 0:
                put_pixel(gx, cy - 3, PEACH_LO)
                put_pixel(gx, cy + 3, FROST)

    elif f_name == "off":
        # CRT electron beam collapsed to 2x2 phosphor dot
        put_pixel(23, 11, PEACH_DIM)
        put_pixel(24, 11, PEACH)
        put_pixel(23, 12, PEACH_LO)
        put_pixel(24, 12, PEACH_DIM)

    return im

def build_faces_sheet():
    FACES = ["neutral", "happy", "sparkle", "wink", "suspicious", "worried", "alarmed", "sad", "glitch", "off"]
    sheet = Image.new("RGBA", (48 * len(FACES), 24), (0, 0, 0, 0))
    for i, name in enumerate(FACES):
        frame = draw_cool_face(name)
        sheet.paste(frame, (i * 48, 0))
    return sheet, FACES

# ==============================================================================
# 3. CLEAN 16-BIT PIXEL TYPOGRAPHY & DR. VEY PORTRAIT FOR MODEL SHEET (225 x 400)
# ==============================================================================

# 5x7 Pixel Font Matrix for clean in-universe text
FONT_5X7 = {
    'A': ["01110","10001","10001","11111","10001","10001","10001"],
    'B': ["11110","10001","10001","11110","10001","10001","11110"],
    'C': ["01111","10000","10000","10000","10000","10000","01111"],
    'D': ["11110","10001","10001","10001","10001","10001","11110"],
    'E': ["11111","10000","10000","11110","10000","10000","11111"],
    'F': ["11111","10000","10000","11110","10000","10000","10000"],
    'G': ["01111","10000","10000","10111","10001","10001","01111"],
    'H': ["10001","10001","10001","11111","10001","10001","10001"],
    'I': ["11111","00100","00100","00100","00100","00100","11111"],
    'K': ["10001","10010","10100","11000","10100","10010","10001"],
    'L': ["10000","10000","10000","10000","10000","10000","11111"],
    'M': ["10001","11011","10101","10001","10001","10001","10001"],
    'N': ["10001","11001","10101","10011","10001","10001","10001"],
    'O': ["01110","10001","10001","10001","10001","10001","01110"],
    'P': ["11110","10001","10001","11110","10000","10000","10000"],
    'R': ["11110","10001","10001","11110","10100","10010","10001"],
    'S': ["01111","10000","10000","01110","00001","00001","11110"],
    'T': ["11111","00100","00100","00100","00100","00100","00100"],
    'U': ["10001","10001","10001","10001","10001","10001","01110"],
    'V': ["10001","10001","10001","10001","01010","01010","00100"],
    'Y': ["10001","10001","01010","00100","00100","00100","00100"],
    'Z': ["11111","00001","00010","00100","01000","10000","11111"],
    ' ': ["00000","00000","00000","00000","00000","00000","00000"],
    '.': ["00000","00000","00000","00000","00000","01100","01100"],
    ',': ["00000","00000","00000","00000","00100","00100","01000"],
    '·': ["00000","00000","01100","01100","00000","00000","00000"],
}

def render_pixel_text(target_img, text, start_x, start_y, color, kerning=1):
    pix = target_img.load()
    cx = start_x
    for ch in text.upper():
        glyph = FONT_5X7.get(ch, FONT_5X7[' '])
        for row_i, row in enumerate(glyph):
            for col_i, bit in enumerate(row):
                if bit == '1':
                    px = cx + col_i
                    py = start_y + row_i
                    if 0 <= px < target_img.width and 0 <= py < target_img.height:
                        pix[px, py] = color
        cx += 5 + kerning

def draw_dr_vey_portrait():
    """
    Draws Dr. Vey's staff portrait (32 x 48 inside brass frame):
    Clearly depicts a woman scientist with dark hair, thoughtful/tired eyes,
    and white lab coat with dark collar.
    """
    im = Image.new("RGBA", (32, 48), (0, 0, 0, 0))
    pix = im.load()
    
    # Background photo sepia cream
    for y in range(48):
        for x in range(32):
            pix[x, y] = CREAM_SH if y < 35 else CREAM_DK

    # Dark hair framing face
    # Hair top & bangs
    for y in range(4, 14):
        for x in range(6, 26):
            if y < 8 or x < 9 or x > 22 or (y < 12 and (x < 11 or x > 20)):
                pix[x, y] = BRASS_DK
    # Long dark hair falling down shoulders
    for y in range(12, 30):
        for x in range(5, 9): pix[x, y] = BRASS_DK
        for x in range(23, 27): pix[x, y] = BRASS_DK

    # Face skin tones (#F4F1E8 base, #FFB59A cheek warmth, #9C93B5 shadow)
    for y in range(10, 24):
        for x in range(10, 22):
            if y <= 21:
                pix[x, y] = CREAM if (11 <= x <= 20 and y <= 19) else CREAM_SH

    # Thoughtful / tired eyes (dark ink pupils with pale eyelids)
    # Left eye x: 12..14, y: 14..15
    pix[12, 14] = INK; pix[13, 14] = INK; pix[12, 15] = PEACH_LO
    # Right eye x: 17..19, y: 14..15
    pix[18, 14] = INK; pix[19, 14] = INK; pix[18, 15] = PEACH_LO
    # Soft brows
    for bx in range(11, 15): pix[bx, 12] = BRASS_DK
    for bx in range(17, 21): pix[bx, 12] = BRASS_DK

    # Nose line & mouth
    pix[15, 17] = PEACH_DIM
    pix[15, 18] = PEACH_DIM
    pix[14, 20] = PEACH_LO; pix[15, 20] = PEACH_LO; pix[16, 20] = PEACH_LO # Calm closed mouth

    # Lab Coat & Navy Collar (y: 25..47)
    for y in range(24, 48):
        for x in range(4, 28):
            # Navy shirt collar V-neck
            if y <= 31 and abs(x - 15) < (y - 23):
                pix[x, y] = STEEL_HI if (x == 15 and y <= 28) else STEEL
            else:
                # White lab coat with crease shading
                pix[x, y] = CREAM if (x < 14 or x > 17) else CREAM_SH
    # Lab coat lapel edges
    for ly in range(26, 44):
        pix[10, ly] = STEEL_LT
        pix[21, ly] = STEEL_LT

    return im

def build_upgraded_model_sheet():
    """
    Builds the clean, upgraded 225x400 model sheet anchor with:
    - Cool DOSE Mascot Head composited on the chassis counter.
    - Clean 16-bit pixel typography on all signage.
    - Dr. Vey woman scientist portrait with gold star sticker.
    - Crisp Lamson brass tubes and inspection glass.
    - Clean FLUSH box, release handle, and mint glove.
    """
    im = Image.new("RGBA", (225, 400), INK)
    pix = im.load()

    # 1. Bulkhead Background Wall (Indigo #15133A with vertical structural seams)
    for y in range(400):
        for x in range(225):
            pix[x, y] = WALL
    for sx in (4, 78, 152, 220):
        for y in range(10, 166):
            pix[sx, y] = PANEL
    # Ceiling void strip (y: 0..10)
    for y in range(10):
        for x in range(225):
            pix[x, y] = VOID

    # 2. Heavy Brass Pneumatic Tube Network (Ceiling to Delivery Bell)
    # Main vertical tube trunk at right x: 205..215, y: 0..160
    for y in range(160):
        for x in range(205, 216):
            if x == 205 or x == 215: pix[x, y] = INK
            elif x in (206, 207): pix[x, y] = BRASS_LO
            elif x in (208, 209, 210): pix[x, y] = BRASS
            elif x in (211, 212): pix[x, y] = BRASS_HI
            else: pix[x, y] = BRASS
    # Brass flanges
    for fy in (12, 58, 110):
        for x in range(203, 218):
            pix[x, fy] = BRASS_HI; pix[x, fy + 1] = BRASS; pix[x, fy + 2] = INK

    # Glass Inspection Sections on Tube (y: 20..50 and y: 72..102)
    for gy_start, gh in ((20, 32), (72, 32)):
        for gy in range(gy_start, gy_start + gh):
            for gx in range(205, 216):
                if gx in (205, 215) or gy in (gy_start, gy_start + gh - 1):
                    pix[gx, gy] = INK
                elif gx == 206:
                    pix[gx, gy] = FROST # Specular glint
                else:
                    pix[gx, gy] = GLASSC

    # Horizontal manifold pipe across counter (y: 156..166, x: 26..210)
    for y in range(156, 166):
        for x in range(26, 210):
            if y == 156 or y == 165: pix[x, y] = INK
            elif y in (157, 158): pix[x, y] = BRASS_HI
            elif y in (159, 160, 161): pix[x, y] = BRASS
            else: pix[x, y] = BRASS_LO
    # 3 Delivery drop tubes to cradles (x: 45, 112, 180)
    for cx in (45, 112, 180):
        for y in range(165, 175):
            for x in range(cx - 7, cx + 8):
                if x in (cx - 7, cx + 7): pix[x, y] = INK
                elif x <= cx: pix[x, y] = BRASS
                else: pix[x, y] = BRASS_HI
        # Flanged drop bell rim
        for x in range(cx - 9, cx + 10):
            pix[x, 173] = BRASS_HI; pix[x, 174] = BRASS; pix[x, 175] = INK

    # 3. Cabinet Face Signs & Crisp 16-Bit Typography
    # A) Enamel Sign: "ASK DOSE · YOUR PHARMACIST, PRESSURIZED"
    # Sign Plate at x: 110..202, y: 12..36
    for y in range(12, 37):
        for x in range(110, 203):
            if x == 110 or x == 202 or y == 12 or y == 36: pix[x, y] = INK
            elif y <= 14 or x <= 112: pix[x, y] = CREAM
            elif y >= 34 or x >= 200: pix[x, y] = CREAM_DK
            else: pix[x, y] = CREAM_SH
    # Top title: ASK DOSE in bold 5x7 font
    render_pixel_text(im, "ASK DOSE", 124, 16, INK, kerning=2)
    # Bottom sub-line: PHARMACIST, PRESSURIZED in clean condensed font
    render_pixel_text(im, "PHARMACIST, PRESSURIZED", 114, 27, INK, kerning=0)

    # B) Dr. Vey Portrait with Gold Star Sticker
    # Brass frame at x: 112..148, y: 40..106
    for y in range(40, 107):
        for x in range(112, 149):
            if x in (112, 148) or y in (40, 106): pix[x, y] = INK
            elif x in (113, 147) or y in (41, 105): pix[x, y] = BRASS_HI
            elif y >= 92: pix[x, y] = BRASS # Lower nameplate section
            else: pix[x, y] = BRASS_LO
    # Paste Dr. Vey portrait photo
    vey_photo = draw_dr_vey_portrait()
    im.paste(vey_photo, (115, 43))
    # Brass Nameplate Text: "DR. VEY"
    render_pixel_text(im, "DR. VEY", 119, 96, BRASS_DK, kerning=1)
    # Gold Star Sticker stuck by DOSE (x: 140, y: 42)
    star_pts = [(140, 42), (141, 41), (141, 42), (141, 43), (142, 42)]
    for sx, sy in star_pts: pix[sx, sy] = BRASS_HI
    # Peeling lower left corner of photo
    for px, py in [(115, 88), (115, 89), (116, 89), (115, 90), (116, 90), (117, 90)]:
        pix[px, py] = CREAM

    # C) Pictogram Keys (pill, drop, snow, trefoil) at x: 10..60, y: 142..152
    for i, ptype in enumerate(["pill", "drop", "snow", "tref"]):
        kx = 10 + i * 13; ky = 142
        # Key button bezel
        for y in range(ky, ky + 10):
            for x in range(kx, kx + 11):
                if x in (kx, kx + 10) or y in (ky, ky + 9): pix[x, y] = INK
                elif y == ky + 1 or x == kx + 1: pix[x, y] = STEEL_HI
                elif y == ky + 8: pix[x, y] = STEEL
                else: pix[x, y] = PANEL
        # Pictogram icon
        if ptype == "pill":
            for px in (kx + 3, kx + 4): pix[px, ky + 4] = CREAM
            for px in (kx + 5, kx + 6): pix[px, ky + 4] = PINK
        elif ptype == "drop":
            pix[kx + 5, ky + 3] = FROST
            for px in range(kx + 4, kx + 7): pix[px, ky + 5] = FROST
        elif ptype == "snow":
            for px in range(kx + 3, kx + 8): pix[px, ky + 4] = CREAM
            for py in range(ky + 2, ky + 7): pix[kx + 5, py] = CREAM
        elif ptype == "tref":
            pix[kx + 5, ky + 3] = PEACH; pix[kx + 4, ky + 5] = PEACH; pix[kx + 6, ky + 5] = PEACH

    # 4. Composite the Upgraded Cool Robot Head onto Chassis
    # Head position: x: 30..102, y: 55..111 (centered at x: 66, y: 84)
    cool_head = build_cool_head()
    # Composite neutral face into head
    neutral_face = draw_cool_face("neutral")
    cool_head.paste(neutral_face, (12, 22), neutral_face)

    # Steel accordion boom neck connecting head to bulkhead (x: 55..75, y: 108..142)
    for ny in range(108, 142):
        nw = 14 if (ny % 6 < 3) else 10
        for nx in range(66 - nw // 2, 66 + nw // 2):
            if nx in (66 - nw // 2, 66 + nw // 2 - 1) or ny % 6 == 0: pix[nx, ny] = INK
            elif ny % 6 in (1, 2): pix[nx, ny] = STEEL_HI
            else: pix[nx, ny] = STEEL
    # Paste head onto model sheet
    im.paste(cool_head, (30, 55), cool_head)

    # Jointed Pharmacy Arm on right (x: 180..202, y: 70..130) ending in brass tongs
    for ay in range(70, 120):
        pix[194, ay] = STEEL_HI; pix[195, ay] = STEEL; pix[196, ay] = INK
    # Brass tongs
    for ty in range(60, 72):
        pix[186 + (72 - ty) // 3, ty] = BRASS_HI
        pix[188 + (72 - ty) // 3, ty] = BRASS

    # 5. Counter Observation Window & Specimen Cradles (y: 174..274, x: 14..211)
    for y in range(174, 275):
        for x in range(14, 212):
            if x in (14, 211) or y in (174, 274): pix[x, y] = INK
            elif y in (175, 176): pix[x, y] = STEEL_HI
            else: pix[x, y] = VOID
    # Thick glass highlight reflection streak
    for i in range(70):
        gx = 24 + i; gy = 260 - i * 2
        if 14 < gx < 211 and 174 < gy < 274:
            pix[gx, gy] = FROST
    # 3 Specimen Cradles (x: 45, 112, 180)
    for cx in (45, 112, 180):
        for y in range(256, 268):
            for x in range(cx - 16, cx + 17):
                if x in (cx - 16, cx + 16) or y in (256, 267): pix[x, y] = INK
                elif y == 257: pix[x, y] = STEEL_HI
                else: pix[x, y] = STEEL

    # 6. Prescription Label Rail (y: 275..320)
    for y in range(275, 321):
        for x in range(225):
            if y == 275 or y == 320: pix[x, y] = INK
            elif y in (276, 277): pix[x, y] = STEEL_HI
            else: pix[x, y] = PANEL
    # Dot-matrix printer feed slot (x: 30..195, y: 282..288)
    for y in range(282, 288):
        for x in range(30, 196):
            pix[x, y] = VOID if y < 287 else INK

    # 7. Thumb Zone Controls & Clean Typography (y: 320..400)
    # A) FLUSH Box (x: 10..74, y: 340..398)
    for y in range(340, 398):
        for x in range(10, 75):
            if x in (10, 74) or y in (340, 397): pix[x, y] = INK
            elif y == 341 or x == 11: pix[x, y] = STEEL_HI
            else: pix[x, y] = STEEL
    # Stencil text REFILLS on box top
    render_pixel_text(im, "REFILLS", 18, 344, CREAM_SH, kerning=0)
    # Red safety cover with FLUSH stencil (x: 14..70, y: 356..378)
    for y in range(356, 379):
        for x in range(14, 71):
            if x in (14, 70) or y in (356, 378): pix[x, y] = INK
            elif y == 357: pix[x, y] = PINK
            else: pix[x, y] = RED
    render_pixel_text(im, "FLUSH", 26, 364, CREAM, kerning=2)

    # Refill status lamps (3 pill lamps glowing peach)
    for i in range(3):
        lx = 20 + i * 16; ly = 384
        for y in range(ly, ly + 6):
            for x in range(lx, lx + 10):
                if x in (lx, lx + 9) or y in (ly, ly + 5): pix[x, y] = INK
                else: pix[x, y] = PEACH

    # B) Release Handle Slot & Chunky Brass T-Handle (x: 156..192, y: 340..396)
    for y in range(344, 394):
        for x in range(168, 176): pix[x, y] = VOID
    # Handle T-Bar at rest top (x: 154..190, y: 344..354)
    for y in range(344, 354):
        for x in range(154, 191):
            if x in (154, 190) or y in (344, 353): pix[x, y] = INK
            elif y in (345, 346): pix[x, y] = BRASS_HI
            else: pix[x, y] = BRASS
    # Handle label: PULL
    render_pixel_text(im, "PULL", 162, 334, PEACH, kerning=1)

    # C) Armored Diver Glove at Bottom Edge (x: 96..144, y: 372..400)
    for y in range(372, 400):
        for x in range(96, 145):
            # Diver glove in Hero Mint (#7CF5D0, #3FC9A4)
            dx = abs(x - 120)
            if dx < 18 and y > 375:
                if dx > 16 or y == 376: pix[x, y] = INK
                elif dx < 8: pix[x, y] = MINT_HI if y < 382 else MINT
                else: pix[x, y] = MINT_SH

    return im

# ==============================================================================
# MAIN RUNNER & SHOWCASE EXPORTS
# ==============================================================================

def main():
    os.makedirs("assets/dose", exist_ok=True)
    os.makedirs("assets/dose_review", exist_ok=True)

    print("--- 1. Generating Upgraded Cool DOSE Head ---")
    cool_head = build_cool_head()
    cool_head.save("assets/dose/head.png")
    print("Saved assets/dose/head.png (72x56)")

    print("--- 2. Generating 10 CRT Face Expressions ---")
    faces_sheet, faces_names = build_faces_sheet()
    faces_sheet.save("assets/dose/faces.png")
    print("Saved assets/dose/faces.png (480x24, 10 frames)")

    print("--- 3. Generating Upgraded Model Sheet Anchor with Clean Typography ---")
    model_sheet = build_upgraded_model_sheet()
    model_sheet.save("assets/dose/dx00_model_sheet.png")
    print("Saved assets/dose/dx00_model_sheet.png (225x400)")

    # --------------------------------------------------------------------------
    # Showcases & Reviews
    # --------------------------------------------------------------------------
    print("--- 4. Building Review Showcases ---")
    # A) DX-00 Model Sheet Showcase (1x, 2x, 4x)
    sw_w = 225 * 1 + 225 * 2 + 225 * 4 + 80
    sw_h = 400 * 4 + 100
    sc_dx00 = Image.new("RGBA", (sw_w, sw_h), WALL)
    d0 = ImageDraw.Draw(sc_dx00)
    d0.text((20, 15), "DX-00 REVISION: UPGRADED DOSE DISPENSARY MACHINE (1x, 2x, 4x)", fill=CREAM)
    d0.text((20, 35), "Cool Chiseled Robot Head · Clean 16-Bit Sign Typography · Dr. Vey (Woman Scientist) · Lamson Tubes", fill=STEEL_LT)

    cx = 20
    for s in (1, 2, 4):
        scaled = model_sheet.resize((225 * s, 400 * s), Image.NEAREST)
        y = 70
        d0.rectangle([cx - 1, y - 1, cx + 225 * s, y + 400 * s], outline=INK)
        sc_dx00.paste(scaled, (cx, y), scaled)
        d0.text((cx, y + 400 * s + 8), f"Scale {s}x ({225*s}x{400*s} px)", fill=PEACH)
        cx += 225 * s + 20
    sc_dx00.save("assets/dose_review/dx00_model_sheet_showcase.png")

    # B) DX-01 Head Showcase (1x, 2x, 4x)
    hw, hh = cool_head.size
    sc_head = Image.new("RGBA", (hw * 1 + hw * 2 + hw * 4 + 80, hh * 4 + 90), WALL)
    dh = ImageDraw.Draw(sc_head)
    dh.text((20, 15), "DX-01 REVISION: COOL ROBOT DOSE MASCOT HEAD (72x56 at 1x, 2x, 4x)", fill=CREAM)
    dh.text((20, 35), "Chiseled Armor Brow · Brass Hydraulic Armature & Optic Dish · CRT Bezel · Band-aid · Vocoder Jaw", fill=STEEL_LT)

    cx = 20
    for s in (1, 2, 4):
        scaled = cool_head.resize((hw * s, hh * s), Image.NEAREST)
        y = 65
        dh.rectangle([cx - 1, y - 1, cx + hw * s, y + hh * s], outline=INK)
        sc_head.paste(scaled, (cx, y), scaled)
        dh.text((cx, y + hh * s + 8), f"{s}x ({hw*s}x{hh*s} px)", fill=PEACH)
        cx += hw * s + 20
    sc_head.save("assets/dose_review/dx01_head_showcase.png")

    # C) DX-01 Composite Expressions Suite (All 10 Faces on Cool Head)
    sc_comp = Image.new("RGBA", (hw * 4 * 2 + 80, hh * 4 * 5 + 180), WALL)
    dc = ImageDraw.Draw(sc_comp)
    dc.text((20, 15), "DX-01 REVISION: COMPOSITE EXPRESSIONS ON COOL DOSE HEAD (4x Detail)", fill=CREAM)
    dc.text((20, 35), "10 Swappable CRT Screens on Upgraded Industrial Robot Chassis (Zero Body Drift)", fill=STEEL_LT)

    for i, name in enumerate(faces_names):
        comp = cool_head.copy()
        face_frame = faces_sheet.crop((i * 48, 0, (i + 1) * 48, 24))
        comp.paste(face_frame, (12, 22), face_frame)
        comp_4x = comp.resize((hw * 4, hh * 4), Image.NEAREST)

        col = i % 2
        row = i // 2
        px = 20 + col * (hw * 4 + 30)
        py = 60 + row * (hh * 4 + 24)
        dc.rectangle([px - 1, py - 1, px + hw * 4, py + hh * 4], outline=INK)
        sc_comp.paste(comp_4x, (px, py), comp_4x)
        dc.text((px, py - 14), f"{i+1}. {name.upper()}", fill=PEACH)
    sc_comp.save("assets/dose_review/dx01_composite_expressions.png")

    # D) Animated Blink Loop GIF
    comp_neutral = cool_head.copy()
    comp_neutral.paste(faces_sheet.crop((0, 0, 48, 24)), (12, 22), faces_sheet.crop((0, 0, 48, 24)))
    # Closed blink
    blink_face = draw_cool_face("neutral")
    bp = blink_face.load()
    for dy in range(-2, 3):
        for dx in range(-2, 3):
            if abs(dy) != 0:
                bp[16 + dx, 11 + dy] = WALL if (11 + dy) % 2 == 0 else VOID
                bp[31 + dx, 11 + dy] = WALL if (11 + dy) % 2 == 0 else VOID
    comp_blink = cool_head.copy()
    comp_blink.paste(blink_face, (12, 22), blink_face)

    blink_frames = []
    for _ in range(12): blink_frames.append((comp_neutral.resize((hw * 2, hh * 2), Image.NEAREST), 120))
    blink_frames.append((comp_blink.resize((hw * 2, hh * 2), Image.NEAREST), 80))
    for _ in range(8): blink_frames.append((comp_neutral.resize((hw * 2, hh * 2), Image.NEAREST), 120))

    gif_imgs = [f[0] for f in blink_frames]
    gif_durs = [f[1] for f in blink_frames]
    gif_imgs[0].save(
        "assets/dose_review/dose_blink.gif",
        save_all=True,
        append_images=gif_imgs[1:],
        duration=gif_durs,
        loop=0
    )
    print("Saved assets/dose_review/dose_blink.gif")

    # E) Animated Speech Pulse Loop GIF
    comp_talk_unlit = comp_neutral.copy()
    comp_talk_lit = comp_neutral.copy()
    tp = comp_talk_lit.load()
    # Lit vocoder louvers glowing peach in sync with formant voice
    for ly in (43, 46, 49):
        for lx in range(22, 50):
            tp[lx, ly] = PEACH
            tp[lx, ly + 1] = PEACH_LO

    talk_frames = []
    for _ in range(3):
        talk_frames.append((comp_talk_lit.resize((hw * 2, hh * 2), Image.NEAREST), 90))
        talk_frames.append((comp_talk_unlit.resize((hw * 2, hh * 2), Image.NEAREST), 70))
        talk_frames.append((comp_talk_lit.resize((hw * 2, hh * 2), Image.NEAREST), 120))
        talk_frames.append((comp_talk_unlit.resize((hw * 2, hh * 2), Image.NEAREST), 90))

    tgif_imgs = [f[0] for f in talk_frames]
    tgif_durs = [f[1] for f in talk_frames]
    tgif_imgs[0].save(
        "assets/dose_review/dose_talk.gif",
        save_all=True,
        append_images=tgif_imgs[1:],
        duration=tgif_durs,
        loop=0
    )
    print("Saved assets/dose_review/dose_talk.gif")

    print("\n--- Upgrade Crafting Complete ---")

if __name__ == "__main__":
    main()
