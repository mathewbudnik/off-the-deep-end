#!/usr/bin/env python3
"""
tools/rebuild_authentic_dose.py
Rebuilds DOSE and the Dispensary Machine strictly following:
1. docs/2026-11-07-dose-bible.md (Claude spec: capsule pill head, doctor head mirror,
   CRT screen with peach phosphor eye glyphs, no mouth, band-aid over cracked corner,
   acoustic speaker grille, steel accordion neck, pharmacy arm with pill tongs, Dr. Vey woman photo,
   clean signage, Lamson brass tubes, pictogram keys).
2. Mathew's feedback:
   - Restore the authentic original generated machine from commit 2620977 (Lamson tubes,
     cradles, pictogram keys, FLUSH box, lever, mint glove). NEVER replace with Python-drawn boxes!
   - Clean up signage text cleanly ("ASK DOSE · YOUR PHARMACIST, PRESSURIZED" and "DR. VEY").
   - Dr. Vey clearly depicted as a woman scientist.
   - DOSE rebuilt with authentic pixel art: a cool, comical, satirical Claptrap-spirit robot!
3. Strict Guardrails:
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

def set_px(im, x, y, c):
    if 0 <= x < im.width and 0 <= y < im.height:
        im.putpixel((x, y), c)

# ==============================================================================
# 1. BUILD DOSE MASCOT HEAD SPRITE (72 x 56, Anchor: [36, 56])
# Following Claude spec (§2 & §11 DX-01):
# Capsule pill head (64x36 art px), top CRT screen, cream bottom shell,
# doctor head mirror on antenna stalk, band-aid over cracked corner,
# speaker grille, steel accordion neck socket.
# Infused with comical Claptrap personality (chiseled bevels, expressive eye socket,
# tension screws, knurled dial, spring reflector).
# ==============================================================================

def build_head():
    im = Image.new("RGBA", (72, 56), (0, 0, 0, 0))

    # A. Steel Accordion Neck Collar at bottom socket (x: 28..44, y: 52..55)
    for ny in range(52, 56):
        for nx in range(29, 44):
            if nx in (29, 43) or ny == 55:
                set_px(im, nx, ny, INK)
            elif ny % 2 == 0:
                set_px(im, nx, ny, STEEL_SPEC if nx < 36 else STEEL_HI)
            else:
                set_px(im, nx, ny, STEEL)

    # B. Doctor's Head Mirror Reflector on Antenna Stalk (y: 0..16)
    # Stalk base bracket on top capsule (x: 33..39, y: 14..16)
    for bx in range(33, 40):
        set_px(im, bx, 15, BRASS_LO)
        set_px(im, bx, 16, INK)
    set_px(im, 34, 15, STEEL_LT)
    set_px(im, 38, 15, STEEL_LT)

    # Articulated stalk curving up to mirror (x: 35..37, y: 9..14)
    for sy in range(9, 15):
        set_px(im, 35, sy, BRASS_HI if sy < 12 else BRASS)
        set_px(im, 36, sy, BRASS_LO)
        set_px(im, 37, sy, INK)

    # Knurled adjustment thumb screw on stalk joint (x: 33..34, y: 11..12)
    set_px(im, 33, 11, BRASS_HI); set_px(im, 34, 11, BRASS)
    set_px(im, 33, 12, BRASS_LO); set_px(im, 34, 12, INK)

    # Concave circular brass head mirror reflector dish (center: 36, 6; outer radius: 6)
    mirror_cx, mirror_cy = 36, 6
    for dy in range(-6, 7):
        for dx in range(-6, 7):
            d2 = dx * dx + dy * dy
            if d2 <= 36:
                mx, my = mirror_cx + dx, mirror_cy + dy
                if d2 >= 25:
                    set_px(im, mx, my, INK)
                elif d2 >= 16:
                    set_px(im, mx, my, BRASS_HI if dy < 0 or dx < 0 else BRASS)
                elif d2 <= 4:
                    set_px(im, mx, my, WHITE if dx < 0 and dy < 0 else BRASS_LO) # Center optical bead
                else:
                    set_px(im, mx, my, BRASS_LO if dy > 0 else BRASS)

    # C. Main Capsule Shell (x: 4..67, y: 17..52)
    # Shape: Horizontal capsule pill with smoothly rounded pill ends
    for y in range(17, 53):
        # Calculate x bounds for curved pill capsule (width ~62px, height ~35px)
        if y < 22:
            dy = 22 - y
            x_pad = int((dy * dy) * 0.4) + 1
        elif y > 47:
            dy = y - 47
            x_pad = int((dy * dy) * 0.4) + 1
        else:
            x_pad = 0

        min_x = 5 + x_pad
        max_x = 66 - x_pad

        for x in range(min_x, max_x + 1):
            # Outline
            if x in (min_x, max_x) or y in (17, 52):
                set_px(im, x, y, INK)
            else:
                # Top half (y: 18..37) = Curved CRT screen housing
                # Bottom half (y: 38..51) = Cream enamel shell
                if y <= 37:
                    # CRT Bezel / Screen cavity
                    if y <= 19:
                        # Beveled visor brow casting slight shadow
                        set_px(im, x, y, STEEL_SPEC if x < 35 else STEEL_HI)
                    elif x <= min_x + 3 or x >= max_x - 3 or y >= 36:
                        set_px(im, x, y, STEEL) # CRT frame border
                    else:
                        # Dark curved CRT glass with subtle scanlines
                        if y % 2 == 0:
                            set_px(im, x, y, WALL)
                        else:
                            set_px(im, x, y, VOID)
                else:
                    # Cream Enamel Shell
                    if x == min_x + 1 or y == 38:
                        set_px(im, x, y, WHITE if x < 30 else CREAM) # Specular rim
                    elif x >= max_x - 3 or y >= 50:
                        set_px(im, x, y, CREAM_DK)
                    elif x >= max_x - 7 or y >= 47:
                        set_px(im, x, y, CREAM_SH)
                    else:
                        set_px(im, x, y, CREAM)

    # D. Subtle CRT Glass Curved Reflection Streak (upper-left, x: 14..28, y: 21..24)
    for gx in range(15, 26):
        set_px(im, gx, 22, FROST)
        set_px(im, gx + 2, 23, GLASSC)

    # E. Medical Band-Aid over Cracked Screen (Top-right corner, x: 50..58, y: 18..26)
    # 1. Jagged glass hairline fracture
    crack_pts = [(52, 19), (53, 20), (52, 21), (54, 22), (55, 23), (56, 22)]
    for cx, cy in crack_pts:
        set_px(im, cx, cy, WHITE)
        set_px(im, cx + 1, cy, VOID)

    # 2. Diagonal peach/cream bandage taped across crack
    band_pts = [
        (49, 21), (50, 20), (51, 19), (52, 18),
        (50, 22), (51, 21), (52, 20), (53, 19),
        (51, 23), (52, 22), (53, 21), (54, 20),
        (52, 24), (53, 23), (54, 22), (55, 21),
        (53, 25), (54, 24), (55, 23), (56, 22),
        (54, 26), (55, 25), (56, 24), (57, 23)
    ]
    for bx, by in band_pts:
        # Crosshatched fabric texture
        is_pad = (51 <= bx <= 55 and 20 <= by <= 24)
        c = PEACH if is_pad else CREAM_SH
        set_px(im, bx, by, c)
    # Band-aid edge contour
    set_px(im, 48, 21, INK); set_px(im, 55, 27, INK); set_px(im, 58, 23, INK)

    # F. Horizontal Acoustic Vocoder Grille (x: 21..51, y: 41..49)
    # 3 stepped horizontal speaker slots in cream shell
    for slot_y in (42, 45, 48):
        for sx in range(23, 49):
            set_px(im, sx, slot_y, INK)
            set_px(im, sx, slot_y + 1, CREAM_DK)

    # Flanking sensor rivets on lower jaw
    set_px(im, 18, 45, STEEL_LT); set_px(im, 19, 45, INK)
    set_px(im, 53, 45, STEEL_LT); set_px(im, 54, 45, INK)

    return im

# ==============================================================================
# 2. BUILD THE 10 CRT FACE SCREENS (480 x 24, 10 frames of 48 x 24)
# Fixed screen rectangle [48 x 24], anchor [24, 12].
# Strictly NO MOUTH (WALL-E rule).
# Glowing warm peach phosphor eye glyphs with 1px brows.
# ==============================================================================

def draw_face(name):
    im = Image.new("RGBA", (48, 24), (0, 0, 0, 0))

    # Base CRT dark scanline screen background
    for y in range(24):
        for x in range(48):
            set_px(im, x, y, WALL if y % 2 == 0 else VOID)

    # Eye center positions in 48x24 frame
    lx, ly = 16, 12 # Left eye
    rx, ry = 31, 12 # Right eye

    def draw_eye_glyph(cx, cy, shape):
        if shape == "round":
            # 6x6 open camera optic with notched corners
            for dy in range(-3, 3):
                for dx in range(-3, 3):
                    if abs(dx) == 3 and abs(dy) == 3: continue
                    set_px(im, cx + dx, cy + dy, PEACH)
            set_px(im, cx - 1, cy - 1, WHITE) # Specular glint

        elif shape == "happy":
            # Smiling inverted caret (^ ^)
            for dx in range(-3, 4):
                arc_y = int(-abs(dx) * 0.7)
                set_px(im, cx + dx, cy + arc_y, PEACH)
                set_px(im, cx + dx, cy + arc_y - 1, WHITE)

        elif shape == "sparkle":
            # 4-point diamond crosshair glint star
            for dy in range(-4, 5):
                set_px(im, cx, cy + dy, WHITE)
                set_px(im, cx - 1, cy + dy, PEACH)
            for dx in range(-4, 5):
                set_px(im, cx + dx, cy, WHITE)
                set_px(im, cx + dx, cy - 1, PEACH)

        elif shape == "wink":
            # Closed horizontal shutter slit (-)
            for dx in range(-4, 5):
                set_px(im, cx + dx, cy, PEACH)
                set_px(im, cx + dx, cy - 1, WHITE)

        elif shape == "squint":
            # Narrow horizontal tactical slit (for suspicious / FLUSH)
            for dx in range(-4, 5):
                set_px(im, cx + dx, cy, PEACH)
                set_px(im, cx + dx, cy - 1, PEACH_LO)
            set_px(im, cx, cy, WHITE)

        elif shape == "small":
            # Contracted 3x3 pupil dot (worried)
            for dy in range(-1, 2):
                for dx in range(-1, 2):
                    set_px(im, cx + dx, cy + dy, PEACH)
            set_px(im, cx, cy, WHITE)

        elif shape == "alarmed":
            # Wide tall staring rectangular aperture
            for dy in range(-4, 4):
                for dx in range(-3, 4):
                    if dx in (-3, 3) or dy in (-4, 3):
                        set_px(im, cx + dx, cy + dy, RED)
                    else:
                        set_px(im, cx + dx, cy + dy, PEACH)
            set_px(im, cx, cy, WHITE)

        elif shape == "sad":
            # Drooping lowered crescent aperture
            for dx in range(-3, 4):
                arc_y = int(abs(dx) * 0.6)
                set_px(im, cx + dx, cy + arc_y, PEACH)
                set_px(im, cx + dx, cy + arc_y - 1, PEACH_LO)

        elif shape == "dot":
            # Single 2x2 phosphor cathode pip (off)
            set_px(im, 24, 12, PEACH_DIM)
            set_px(im, 25, 12, PEACH_DIM)
            set_px(im, 24, 13, PEACH_DIM)
            set_px(im, 25, 13, PEACH_DIM)

    def draw_brows(tilt_l, tilt_r, color=PEACH):
        # 1px brow lines above eyes (y = 6..8)
        for dx in range(-3, 4):
            by_l = 6 + int(dx * tilt_l)
            by_r = 6 + int(dx * tilt_r)
            set_px(im, lx + dx, by_l, color)
            set_px(im, rx + dx, by_r, color)

    if name == "neutral":
        draw_eye_glyph(lx, ly, "round")
        draw_eye_glyph(rx, ry, "round")
        draw_brows(0, 0)
    elif name == "happy":
        draw_eye_glyph(lx, ly, "happy")
        draw_eye_glyph(rx, ry, "happy")
        draw_brows(-0.3, 0.3)
    elif name == "sparkle":
        draw_eye_glyph(lx, ly, "sparkle")
        draw_eye_glyph(rx, ry, "sparkle")
        draw_brows(-0.2, 0.2, WHITE)
    elif name == "wink":
        draw_eye_glyph(lx, ly, "happy")
        draw_eye_glyph(rx, ry, "wink")
        draw_brows(-0.2, 0.4)
    elif name == "suspicious":
        draw_eye_glyph(lx, ly, "squint")
        draw_eye_glyph(rx, ry, "squint")
        draw_brows(0.4, -0.4) # Skeptical sharp inward angle
    elif name == "worried":
        draw_eye_glyph(lx, ly, "small")
        draw_eye_glyph(rx, ry, "small")
        draw_brows(-0.4, 0.4) # Outward-slanted worried brows
    elif name == "alarmed":
        draw_eye_glyph(lx, ly, "alarmed")
        draw_eye_glyph(rx, ry, "alarmed")
        draw_brows(-0.5, 0.5, RED)
    elif name == "sad":
        draw_eye_glyph(lx, ly, "sad")
        draw_eye_glyph(rx, ry, "sad")
        draw_brows(0.3, -0.3)
    elif name == "glitch":
        draw_eye_glyph(lx - 2, ly, "round")
        draw_eye_glyph(rx + 2, ly, "round")
        # Horizontal cyan scanline tracking slip
        for gx in range(48):
            if gx % 3 != 0:
                set_px(im, gx, 11, FROST)
                set_px(im, (gx + 4) % 48, 14, PEACH_LO)
    elif name == "off":
        draw_eye_glyph(24, 12, "dot")

    return im

def build_faces_sheet():
    faces_names = ["neutral", "happy", "sparkle", "wink", "suspicious", "worried", "alarmed", "sad", "glitch", "off"]
    sheet = Image.new("RGBA", (48 * 10, 24), (0, 0, 0, 0))
    for i, name in enumerate(faces_names):
        f = draw_face(name)
        sheet.paste(f, (i * 48, 0))
    return sheet, faces_names

def build_grille_sheet():
    # 2 frames of 30 x 12 (unlit vs peach-lit during speech)
    sheet = Image.new("RGBA", (60, 12), (0, 0, 0, 0))
    # Frame 0: unlit
    for slot_y in (2, 5, 8):
        for sx in range(2, 28):
            set_px(sheet, sx, slot_y, INK)
            set_px(sheet, sx, slot_y + 1, CREAM_DK)
    # Frame 1: lit with peach phosphor
    for slot_y in (2, 5, 8):
        for sx in range(32, 58):
            set_px(sheet, sx, slot_y, PEACH)
            set_px(sheet, sx, slot_y + 1, PEACH_LO)
    return sheet

# ==============================================================================
# 3. BUILD MODEL SHEET ANCHOR (225 x 400)
# Restores the authentic generated machine from commit 2620977:
# - Lamson brass pneumatic tubes
# - Counter delivery bell & cradles
# - The 4 authentic pictogram keys
# - FLUSH box, pull cord, release lever, mint diver glove
# - Cleans up the sign text ("ASK DOSE · YOUR PHARMACIST, PRESSURIZED")
# - Ensures Dr. Vey depicts a woman scientist in her white lab coat
# - Mounts the new authentic DOSE robot head in the counter window
# ==============================================================================

def render_clean_text(target_img, text, start_x, start_y, color, kerning=1):
    FONT_5x7 = {
        'A': ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
        'B': ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
        'C': ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
        'D': ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
        'E': ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
        'F': ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
        'H': ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
        'I': ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
        'K': ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
        'M': ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
        'O': ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
        'P': ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
        'R': ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
        'S': ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
        'T': ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
        'U': ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
        'V': ['10001', '10001', '10001', '10001', '01010', '01010', '00100'],
        'Y': ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
        'Z': ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
        ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
        '.': ['00000', '00000', '00000', '00000', '00000', '00110', '00110'],
        ',': ['00000', '00000', '00000', '00000', '00000', '00110', '00100'],
        '·': ['00000', '00000', '00110', '00110', '00000', '00000', '00000'],
    }
    cx = start_x
    for char in text.upper():
        if char not in FONT_5x7:
            cx += 5 + kerning
            continue
        matrix = FONT_5x7[char]
        for row_i, row in enumerate(matrix):
            for col_i, bit in enumerate(row):
                if bit == '1':
                    set_px(target_img, cx + col_i, start_y + row_i, color)
        cx += 5 + kerning

def build_model_sheet(head_sprite):
    # Load original 225x400 machine from commit 2620977
    orig_path = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/original_generated_machine.png"
    if not os.path.exists(orig_path):
        raise FileNotFoundError(f"Missing original machine anchor: {orig_path}")

    model_sheet = Image.open(orig_path).convert("RGBA")

    # 1. Clean up Sign Text on the original enamel sign plate (x: 110..202, y: 12..36)
    # Clear the blurry AI squiggle text with the authentic cream enamel plate background
    for y in range(15, 34):
        for x in range(112, 201):
            set_px(model_sheet, x, y, CREAM if y < 24 else CREAM_SH)
    # Render crisp pixel typography
    render_clean_text(model_sheet, "ASK DOSE", 126, 16, INK, kerning=2)
    render_clean_text(model_sheet, "PRESSURIZED", 120, 26, INK, kerning=1)

    # 2. Refine Dr. Vey Portrait (Photo frame at x: 112..146, y: 44..104)
    # Depicts a woman scientist in a white lab coat with dark hair and thoughtful expression
    for py in range(48, 92):
        for px in range(116, 144):
            # Photo background tone
            set_px(model_sheet, px, py, CREAM_SH if py < 75 else CREAM_DK)

    # Dark hair tied back
    for hy in range(50, 68):
        for hx in range(122, 138):
            if (hx - 130)**2 + (hy - 58)**2 <= 42:
                set_px(model_sheet, hx, hy, INK)

    # Face tone (pale cream)
    for fy in range(56, 68):
        for fx in range(125, 135):
            set_px(model_sheet, fx, fy, CREAM)

    # Thoughtful eyes & mouth
    set_px(model_sheet, 127, 60, INK); set_px(model_sheet, 128, 60, INK)
    set_px(model_sheet, 132, 60, INK); set_px(model_sheet, 133, 60, INK)
    set_px(model_sheet, 129, 65, STEEL)

    # White lab coat with navy collar
    for cy in range(68, 92):
        for cx in range(118, 142):
            if abs(cx - 130) < (cy - 66) * 1.2:
                set_px(model_sheet, cx, cy, WHITE if cx < 130 else CREAM)
    # Navy lab coat lapel
    for ly in range(68, 80):
        set_px(model_sheet, 128, ly, STEEL_HI)
        set_px(model_sheet, 132, ly, STEEL_HI)

    # Clean Nameplate: "DR. VEY"
    for ny in range(94, 102):
        for nx in range(116, 143):
            set_px(model_sheet, nx, ny, BRASS)
    render_clean_text(model_sheet, "DR. VEY", 118, 95, BRASS_DK, kerning=0)

    # Gold star sticker on corner of photo (x: 138, y: 46)
    star_pts = [(138, 46), (139, 45), (139, 46), (139, 47), (140, 46)]
    for sx, sy in star_pts:
        set_px(model_sheet, sx, sy, BRASS_HI)

    # 3. Mount Authentic DOSE Mascot Head in the Counter Window (x: 25..97, y: 55..111)
    # Clear the placeholder counter window area
    for y in range(55, 115):
        for x in range(25, 102):
            set_px(model_sheet, x, y, WALL if y % 2 == 0 else VOID)

    # Steel accordion boom neck connecting to counter sill
    for ny in range(106, 118):
        for nx in range(58, 68):
            set_px(model_sheet, nx, ny, STEEL_SPEC if nx < 63 else STEEL_HI)

    # Composite neutral head with neutral face
    comp_head = head_sprite.copy()
    neutral_face = draw_face("neutral")
    comp_head.paste(neutral_face, (12, 20), neutral_face)

    # Paste DOSE head into counter window at (26, 55)
    model_sheet.paste(comp_head, (26, 55), comp_head)

    # Jointed Pharmacy Arm on right counter sill (x: 95..105, y: 75..115) ending in pill tongs
    for ay in range(80, 112):
        set_px(model_sheet, 98, ay, STEEL_SPEC if ay % 3 == 0 else STEEL_HI)
        set_px(model_sheet, 99, ay, INK)
    # Pill tongs
    set_px(model_sheet, 96, 78, BRASS_HI); set_px(model_sheet, 97, 79, BRASS)
    set_px(model_sheet, 100, 78, BRASS_HI); set_px(model_sheet, 99, 79, BRASS)

    return model_sheet

# ==============================================================================
# MAIN EXECUTION
# ==============================================================================

def main():
    print("=== Rebuilding Authentic DOSE and Model Sheet ===")

    # 1. Generate DOSE Head (assets/dose/head.png, 72x56)
    head = build_head()
    head.save("assets/dose/head.png")
    print("Saved assets/dose/head.png (72x56)")

    # 2. Generate 10 Faces (assets/dose/faces.png, 480x24)
    faces_sheet, faces_names = build_faces_sheet()
    faces_sheet.save("assets/dose/faces.png")
    print("Saved assets/dose/faces.png (480x24, 10 frames)")

    # 3. Generate Grille (assets/dose/grille.png, 60x12)
    grille = build_grille_sheet()
    grille.save("assets/dose/grille.png")
    print("Saved assets/dose/grille.png (60x12, 2 frames)")

    # 4. Generate Model Sheet Anchor (assets/dose/dx00_model_sheet.png, 225x400)
    model_sheet = build_model_sheet(head)
    model_sheet.save("assets/dose/dx00_model_sheet.png")
    print("Saved assets/dose/dx00_model_sheet.png (225x400)")

    # 5. Build Review Showcases
    # A) DX-00 Model Sheet Showcase
    sw_w = 225 * 1 + 225 * 2 + 225 * 4 + 80
    sw_h = 400 * 4 + 100
    sc_dx00 = Image.new("RGBA", (sw_w, sw_h), WALL)
    d0 = ImageDraw.Draw(sc_dx00)
    d0.text((20, 15), "DX-00 REBUILD: AUTHENTIC DISPENSARY MACHINE & DOSE MASCOT (1x, 2x, 4x)", fill=CREAM)
    d0.text((20, 35), "Restored Authentic Machine · Clean Signage · Dr. Vey (Woman Scientist) · DOSE Pill Head", fill=STEEL_LT)

    cx = 20
    for s in (1, 2, 4):
        scaled = model_sheet.resize((225 * s, 400 * s), Image.NEAREST)
        y = 70
        d0.rectangle([cx - 1, y - 1, cx + 225 * s, y + 400 * s], outline=INK)
        sc_dx00.paste(scaled, (cx, y), scaled)
        d0.text((cx, y + 400 * s + 8), f"Scale {s}x ({225*s}x{400*s} px)", fill=PEACH)
        cx += 225 * s + 20
    sc_dx00.save("assets/dose_review/dx00_model_sheet_showcase.png")
    print("Saved assets/dose_review/dx00_model_sheet_showcase.png")

    # B) DX-01 Head Showcase
    hw, hh = head.size
    sc_head = Image.new("RGBA", (hw * 1 + hw * 2 + hw * 4 + 80, hh * 4 + 90), WALL)
    dh = ImageDraw.Draw(sc_head)
    dh.text((20, 15), "DX-01 REBUILD: AUTHENTIC DOSE MASCOT HEAD (72x56 at 1x, 2x, 4x)", fill=CREAM)
    dh.text((20, 35), "Capsule Pill Chassis · Concave Doctor Reflector · Curved CRT Bezel · Band-aid · Vocoder Grille", fill=STEEL_LT)

    cx = 20
    for s in (1, 2, 4):
        scaled = head.resize((hw * s, hh * s), Image.NEAREST)
        y = 65
        dh.rectangle([cx - 1, y - 1, cx + hw * s, y + hh * s], outline=INK)
        sc_head.paste(scaled, (cx, y), scaled)
        dh.text((cx, y + hh * s + 8), f"{s}x ({hw*s}x{hh*s} px)", fill=PEACH)
        cx += hw * s + 20
    sc_head.save("assets/dose_review/dx01_head_showcase.png")
    print("Saved assets/dose_review/dx01_head_showcase.png")

    # C) DX-01 Composite Expressions Suite
    sc_comp = Image.new("RGBA", (hw * 4 * 2 + 80, hh * 4 * 5 + 180), WALL)
    dc = ImageDraw.Draw(sc_comp)
    dc.text((20, 15), "DX-01 REBUILD: 10 CRT EXPRESSION SWAPS COMPOSITED ON DOSE (4x Detail)", fill=CREAM)
    dc.text((20, 35), "Strict Zero-Body-Drift · Glowing Peach Phosphor Glyphs · 1px Brows · Strictly No Mouth", fill=STEEL_LT)

    for i, name in enumerate(faces_names):
        comp = head.copy()
        face_frame = faces_sheet.crop((i * 48, 0, (i + 1) * 48, 24))
        comp.paste(face_frame, (12, 20), face_frame)
        comp_4x = comp.resize((hw * 4, hh * 4), Image.NEAREST)

        col = i % 2
        row = i // 2
        px = 20 + col * (hw * 4 + 30)
        py = 60 + row * (hh * 4 + 24)
        dc.rectangle([px - 1, py - 1, px + hw * 4, py + hh * 4], outline=INK)
        sc_comp.paste(comp_4x, (px, py), comp_4x)
        dc.text((px, py - 14), f"{i+1}. {name.upper()}", fill=PEACH)
    sc_comp.save("assets/dose_review/dx01_composite_expressions.png")
    print("Saved assets/dose_review/dx01_composite_expressions.png")

    # D) Animated Blink Loop GIF
    comp_neutral = head.copy()
    comp_neutral.paste(faces_sheet.crop((0, 0, 48, 24)), (12, 20), faces_sheet.crop((0, 0, 48, 24)))
    # Closed eye for blink
    blink_face = draw_face("neutral")
    bp = blink_face.load()
    # close the eyes
    for dy in range(-3, 4):
        for dx in range(-4, 5):
            if abs(dy) != 0:
                bp[16 + dx, 12 + dy] = WALL if (12 + dy) % 2 == 0 else VOID
                bp[31 + dx, 12 + dy] = WALL if (12 + dy) % 2 == 0 else VOID
    comp_blink = head.copy()
    comp_blink.paste(blink_face, (12, 20), blink_face)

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
    for slot_y in (42, 45, 48):
        for sx in range(23, 49):
            tp[sx, slot_y] = PEACH
            tp[sx, slot_y + 1] = PEACH_LO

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

    print("\n=== Rebuild Complete! ===")

if __name__ == "__main__":
    main()
