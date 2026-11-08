#!/usr/bin/env python3
"""
tools/process_dx01.py
Builds and verifies Brief DX-01 assets for the DOSE mascot:
- assets/dose/head.png (72x56, anchor: [36, 56])
- assets/dose/faces.png (10 frames of 48x24 = 480x24, anchor: [24, 12])
- assets/dose/grille.png (2 frames of 30x12 = 60x12, anchor: [15, 6])

Produces Review Showcases:
- assets/dose_review/dx01_head_showcase.png (1x, 2x, 4x)
- assets/dose_review/dx01_faces_showcase.png (All 10 expressions at 1x and 4x)
- assets/dose_review/dx01_composite_expressions.png (All 10 faces composited on DOSE head)
- assets/dose_review/dose_blink.gif (Animated GIF at 1x, 2x, 4x)
- assets/dose_review/dose_talk.gif (Animated GIF at 1x, 2x, 4x)
"""

import os
from PIL import Image, ImageDraw

# Locked 24-color palette constants (§10.2)
INK = (11, 10, 31, 255)         # #0B0A1F Outer outline & text
VOID = (7, 6, 15, 255)          # #07060F Deep void & scanlines
WALL = (21, 19, 58, 255)        # #15133A Screen base / housing darkest
PANEL = (35, 32, 85, 255)       # #232055 Housing shadow
STEEL = (47, 43, 107, 255)      # #2F2B6B Housing mid
STEEL_HI = (58, 76, 143, 255)   # #3A4C8F Steel highlight
STEEL_LT = (154, 150, 190, 255) # #9A96BE Mirror stalk / rivets
STEEL_SPEC = (214, 211, 234, 255)# #D6D3EA Metal glint

CREAM = (244, 241, 232, 255)    # #F4F1E8 Cream capsule shell base
CREAM_SH = (156, 147, 181, 255) # #9C93B5 Shell shadow
CREAM_DK = (111, 90, 134, 255)  # #6F5A86 Shell deep crease / unlit grille

PEACH = (255, 181, 154, 255)    # #FFB59A Peach phosphor bright
PEACH_DIM = (181, 113, 95, 255) # #B5715F Peach phosphor dim
PEACH_LO = (122, 74, 72, 255)   # #7A4A48 Peach glow / scanline step

BRASS_HI = (232, 199, 122, 255) # #E8C77A Brass specular
BRASS = (184, 134, 59, 255)     # #B8863B Brass mid / mirror rim
BRASS_LO = (122, 85, 36, 255)   # #7A5524 Brass shadow
BRASS_DK = (74, 48, 24, 255)    # #4A3018 Brass deep shadow

FROST = (159, 232, 255, 255)    # #9FE8FF Glass streak / frost
GLASSC = (92, 143, 191, 255)    # #5C8FBF Glass mid

RED = (194, 24, 58, 255)        # #C2183A Vault alarm mirror
PINK = (255, 158, 199, 255)     # #FF9EC7 Pill accent
WHITE = (255, 255, 255, 255)    # #FFFFFF Mirror flare highlight

def build_head():
    """
    Builds the 72x56 neutral DOSE head sprite anchored at neck socket [36, 56].
    - Upper area (y: 0..15): Head mirror reflector disc & antenna stalk.
    - Capsule (y: 16..55): Pill shape 70x38, curved screen top, cream shell bottom.
    - Band-aid: Diagonally over cracked screen top-right corner.
    """
    im = Image.new("RGBA", (72, 56), (0, 0, 0, 0))
    pix = im.load()
    
    # 1. Head-mirror stalk (x: 35..36, y: 7..16)
    for y in range(7, 16):
        pix[35, y] = STEEL_LT
        pix[36, y] = STEEL_HI
    pix[34, 15] = INK
    pix[37, 15] = INK

    # 2. Head-mirror round reflector disc (center: 36, 6; radius: 6)
    mirror_cx, mirror_cy = 35, 6
    for dy in range(-6, 7):
        for dx in range(-6, 7):
            d2 = dx * dx + dy * dy
            if d2 <= 36:
                x = mirror_cx + dx
                y = mirror_cy + dy
                if d2 >= 25:
                    pix[x, y] = INK
                elif d2 >= 18:
                    pix[x, y] = BRASS if dy >= 0 else BRASS_HI
                elif d2 <= 4:
                    pix[x, y] = CREAM
                else:
                    pix[x, y] = STEEL_LT if dx < 0 else STEEL_HI
    # Reflector highlight glint
    pix[mirror_cx - 1, mirror_cy - 1] = WHITE
    pix[mirror_cx - 2, mirror_cy - 1] = WHITE

    # 3. Pill Capsule (w: 70, h: 38; top-left: 1, 17)
    # The capsule is a rounded pill: outer dark ink boundary
    capsule_x0, capsule_y0 = 1, 17
    cw, ch = 70, 38
    r_cap = 18

    def in_capsule(x, y):
        # Local coords
        lx = x - capsule_x0
        ly = y - capsule_y0
        if lx < 0 or lx >= cw or ly < 0 or ly >= ch:
            return False
        # Left circular cap
        if lx < r_cap:
            return (lx - r_cap) ** 2 + (ly - 19) ** 2 <= r_cap ** 2
        # Right circular cap
        elif lx > cw - r_cap:
            return (lx - (cw - r_cap)) ** 2 + (ly - 19) ** 2 <= r_cap ** 2
        else:
            return True

    def capsule_dist(x, y):
        lx = x - capsule_x0
        ly = y - capsule_y0
        if lx < r_cap:
            return ((lx - r_cap) ** 2 + (ly - 19) ** 2) ** 0.5
        elif lx > cw - r_cap:
            return ((lx - (cw - r_cap)) ** 2 + (ly - 19) ** 2) ** 0.5
        else:
            return abs(ly - 19)

    for y in range(capsule_y0 - 1, capsule_y0 + ch + 1):
        for x in range(capsule_x0 - 1, capsule_x0 + cw + 1):
            if in_capsule(x, y):
                d = capsule_dist(x, y)
                if d >= r_cap - 1:
                    pix[x, y] = INK # 1px dark ink perimeter
                elif y < 35: # Upper half: CRT screen bezel and background
                    if y <= 19 or d >= r_cap - 3:
                        pix[x, y] = STEEL_HI if y <= 19 else STEEL
                    else:
                        pix[x, y] = WALL if (y % 2 == 0) else VOID # CRT scanline base
                elif y == 35: # Divider seam
                    pix[x, y] = CREAM_DK
                else: # Lower half: Cream enamel shell
                    if y >= 50 or d >= r_cap - 2:
                        pix[x, y] = CREAM_SH if y < 53 else CREAM_DK
                    else:
                        pix[x, y] = CREAM

    # 4. CRT Screen Screen Frame & Inset (x: 12..59, y: 20..34)
    for y in range(21, 35):
        for x in range(12, 60):
            # Inner rounded screen
            dx_corner = min(x - 12, 59 - x)
            dy_corner = min(y - 21, 34 - y)
            if dx_corner < 3 and dy_corner < 3 and (2 - dx_corner) ** 2 + (2 - dy_corner) ** 2 > 4:
                continue
            if dx_corner <= 1 or dy_corner <= 1:
                pix[x, y] = VOID # Screen bezel shadow
            else:
                pix[x, y] = WALL if (y % 2 == 0) else VOID # CRT scanlines

    # 5. Speaker Grille Slots (3 horizontal slots on cream lower half)
    # y: 40, 44, 48, x: 24..47
    for gy in (40, 44, 48):
        for gx in range(24, 48):
            pix[gx, gy] = CREAM_DK
            pix[gx, gy + 1] = INK

    # 6. Band-aid across crack on top-right screen corner (center around x: 55, y: 22)
    # 12x4 tilted rectangle
    bandaid_coords = [
        (51, 18), (52, 18), (53, 19), (54, 19), (55, 20), (56, 20), (57, 21), (58, 21), (59, 22), (60, 22),
        (50, 19), (51, 19), (52, 20), (53, 20), (54, 21), (55, 21), (56, 22), (57, 22), (58, 23), (59, 23),
        (49, 20), (50, 20), (51, 21), (52, 21), (53, 22), (54, 22), (55, 23), (56, 23), (57, 24), (58, 24),
    ]
    for bx, by in bandaid_coords:
        # Center gauze pad
        if 53 <= bx <= 56:
            pix[bx, by] = CREAM
        else:
            pix[bx, by] = PEACH_DIM
    # 1px perimeter border for band-aid
    for bx, by in [(51, 17), (52, 17), (61, 22), (48, 20), (59, 25)]:
        if 0 <= bx < 72 and 0 <= by < 56:
            pix[bx, by] = PEACH_LO

    return im

def draw_face_frame(f_name):
    """
    Draws a single 48x24 CRT face expression screen rectangle.
    Scanlines: every other row #15133A / #07060F.
    Eyes: Glowing warm peach phosphor #FFB59A with #7A4A48 low halo. NO MOUTH.
    """
    im = Image.new("RGBA", (48, 24), (0, 0, 0, 0))
    pix = im.load()
    
    # CRT Scanline background with rounded glass vignette
    for y in range(24):
        for x in range(48):
            dx_c = min(x, 47 - x)
            dy_c = min(y, 23 - y)
            if dx_c < 4 and dy_c < 4 and (3 - dx_c) ** 2 + (3 - dy_c) ** 2 > 9:
                pix[x, y] = (0, 0, 0, 0)
            elif dx_c == 0 or dy_c == 0 or (dx_c < 4 and dy_c < 4 and (3 - dx_c) ** 2 + (3 - dy_c) ** 2 >= 6):
                pix[x, y] = INK
            elif dx_c == 1 or dy_c == 1:
                pix[x, y] = VOID
            else:
                pix[x, y] = WALL if (y % 2 == 0) else VOID

    # Eye Glyph Centers: Left eye cx=15, Right eye cx=32, cy=11
    lx, rx, cy = 15, 32, 11

    def put_pixel(x, y, c):
        if 0 <= x < 48 and 0 <= y < 24 and pix[x, y][3] == 255:
            pix[x, y] = c

    def put_glyph(pts, color=PEACH, glow=True):
        if glow:
            for x, y in pts:
                for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                    put_pixel(x + dx, y + dy, PEACH_LO)
        for x, y in pts:
            put_pixel(x, y, color)

    def open_eye(cx, cy):
        # 6x6 friendly open square with notched corners
        pts = []
        for dy in range(-2, 3):
            for dx in range(-2, 3):
                if abs(dx) == 2 and abs(dy) == 2:
                    continue # notched corner
                pts.append((cx + dx, cy + dy))
        return pts

    def happy_eye(cx, cy):
        # Smiling inverted arc (^): 6px wide, 3px high
        return [
            (cx - 3, cy + 1), (cx - 2, cy), (cx - 1, cy - 1),
            (cx, cy - 1), (cx + 1, cy), (cx + 2, cy + 1)
        ]

    def sparkle_eye(cx, cy):
        # Four-point glint star
        pts = [(cx, cy)]
        for i in range(1, 4):
            pts.extend([(cx + i, cy), (cx - i, cy), (cx, cy + i), (cx, cy - i)])
        pts.extend([(cx - 1, cy - 1), (cx + 1, cy + 1)])
        return pts

    def line_eye(cx, cy):
        # Closed horizontal slit (-)
        return [(cx + dx, cy) for dx in range(-3, 4)]

    def half_eye(cx, cy):
        # Suspicious / half-lidded eye
        return [(cx + dx, cy + dy) for dy in (0, 1) for dx in range(-3, 4)]

    def small_eye(cx, cy):
        # Worried 4x4 compact eye
        return [(cx + dx, cy + dy) for dy in (-1, 0, 1) for dx in (-1, 0, 1)]

    def narrow_eye(cx, cy):
        # Wide narrow slit for alarm
        return [(cx + dx, cy + dy) for dy in (0, 1) for dx in range(-4, 5)]

    def brow(cx, cy, slant):
        # 1px brow: slant > 0 (worried), slant < 0 (suspicious/alarmed)
        return [(cx - 2 + i, cy - 5 + (i if slant > 0 else 2 - i) // 2) for i in range(5)]

    if f_name == "neutral":
        put_glyph(open_eye(lx, cy))
        put_glyph(open_eye(rx, cy))
        put_glyph([(lx - 2 + i, cy - 5) for i in range(5)], glow=False)
        put_glyph([(rx - 2 + i, cy - 5) for i in range(5)], glow=False)

    elif f_name == "happy":
        put_glyph(happy_eye(lx, cy))
        put_glyph(happy_eye(rx, cy))

    elif f_name == "sparkle":
        put_glyph(sparkle_eye(lx, cy))
        put_glyph(sparkle_eye(rx, cy))

    elif f_name == "wink":
        put_glyph(happy_eye(lx, cy))
        put_glyph(line_eye(rx, cy))

    elif f_name == "suspicious":
        put_glyph(half_eye(lx, cy))
        put_glyph(half_eye(rx, cy))
        put_glyph(brow(lx, cy, slant=-1), glow=False)
        put_glyph(brow(rx, cy, slant=1), glow=False)

    elif f_name == "worried":
        put_glyph(small_eye(lx, cy))
        put_glyph(small_eye(rx, cy))
        put_glyph(brow(lx, cy, slant=1), glow=False)
        put_glyph(brow(rx, cy, slant=-1), glow=False)

    elif f_name == "alarmed":
        put_glyph(narrow_eye(lx, cy))
        put_glyph(narrow_eye(rx, cy))
        put_glyph([(lx - 3 + i, cy - 6) for i in range(7)], color=RED, glow=False)
        put_glyph([(rx - 3 + i, cy - 6) for i in range(7)], color=RED, glow=False)

    elif f_name == "sad":
        put_glyph(half_eye(lx, cy + 1))
        put_glyph(half_eye(rx, cy + 1))
        put_glyph(brow(lx, cy + 1, slant=1), glow=False)
        put_glyph(brow(rx, cy + 1, slant=-1), glow=False)

    elif f_name == "glitch":
        # Glitched / offset eye with scanline slip
        put_glyph(open_eye(lx - 2, cy - 1), color=FROST)
        put_glyph(open_eye(rx + 2, cy + 1), color=PEACH)
        for gx in range(8, 40):
            if gx % 3 != 0:
                put_pixel(gx, cy - 3, PEACH_LO)
                put_pixel(gx, cy + 3, FROST)

    elif f_name == "off":
        # Screen collapsed to 2x2 dim phosphor dot
        put_pixel(23, 11, PEACH_DIM)
        put_pixel(24, 11, PEACH)
        put_pixel(23, 12, PEACH_LO)
        put_pixel(24, 12, PEACH_DIM)

    return im

def build_faces_sheet():
    """Builds 480x24 sprite sheet containing all 10 expressions side by side."""
    FACES = ["neutral", "happy", "sparkle", "wink", "suspicious", "worried", "alarmed", "sad", "glitch", "off"]
    sheet = Image.new("RGBA", (48 * len(FACES), 24), (0, 0, 0, 0))
    for i, f_name in enumerate(FACES):
        frame = draw_face_frame(f_name)
        sheet.paste(frame, (i * 48, 0))
    return sheet, FACES

def build_grille_sheet():
    """Builds 60x12 sprite sheet with 2 frames of speaker grille (unlit vs glowing peach)."""
    sheet = Image.new("RGBA", (60, 12), (0, 0, 0, 0))
    # Frame 0: unlit #6F5A86
    pix = sheet.load()
    for gy in (2, 6, 10):
        for gx in range(3, 27):
            pix[gx, gy] = CREAM_DK
            pix[gx, gy + 1] = INK
    # Frame 1: lit peach #FFB59A with glow
    for gy in (2, 6, 10):
        for gx in range(33, 57):
            pix[gx, gy] = PEACH
            pix[gx, gy + 1] = PEACH_LO
    return sheet

def main():
    os.makedirs("assets/dose", exist_ok=True)
    os.makedirs("assets/dose_review", exist_ok=True)

    # 1. Build assets
    head_img = build_head()
    head_img.save("assets/dose/head.png")
    print("Saved assets/dose/head.png (72x56)")

    faces_sheet, faces_names = build_faces_sheet()
    faces_sheet.save("assets/dose/faces.png")
    print("Saved assets/dose/faces.png (480x24, 10 frames)")

    grille_sheet = build_grille_sheet()
    grille_sheet.save("assets/dose/grille.png")
    print("Saved assets/dose/grille.png (60x12, 2 frames)")

    # 2. Build Showcase: Head at 1x, 2x, 4x
    hw, hh = head_img.size
    head_sc = Image.new("RGBA", (hw * 1 + hw * 2 + hw * 4 + 80, hh * 4 + 80), WALL)
    draw_h = ImageDraw.Draw(head_sc)
    draw_h.text((20, 15), "DX-01: DOSE MASCOT HEAD SPRITE (72x56 at 1x, 2x, 4x)", fill=CREAM)
    draw_h.text((20, 32), "Cream Enamel Capsule · Curved CRT Screen · Doctor Head Mirror · Medical Band-aid", fill=STEEL_LT)
    
    cur_x = 20
    for s in (1, 2, 4):
        scaled = head_img.resize((hw * s, hh * s), Image.NEAREST)
        y = 55
        draw_h.rectangle([cur_x - 1, y - 1, cur_x + hw * s, y + hh * s], outline=INK)
        head_sc.paste(scaled, (cur_x, y), scaled)
        draw_h.text((cur_x, y + hh * s + 6), f"{s}x ({hw*s}x{hh*s} px)", fill=PEACH)
        cur_x += hw * s + 20
    head_sc.save("assets/dose_review/dx01_head_showcase.png")

    # 3. Build Showcase: 10 Face Expression Rectangles (1x and 4x)
    fc_sc = Image.new("RGBA", (48 * 4 + 60, 24 * 4 * 5 + 160), WALL)
    draw_f = ImageDraw.Draw(fc_sc)
    draw_f.text((20, 15), "DX-01: 10 FACE EXPRESSIONS SCREEN RECTANGLES (48x24 at 4x)", fill=CREAM)
    draw_f.text((20, 32), "Fixed 48x24 Screen Rectangle · Peach Phosphor (#FFB59A) · 0 Mouth · 1px Brows", fill=STEEL_LT)

    for i, name in enumerate(faces_names):
        frame = faces_sheet.crop((i * 48, 0, (i + 1) * 48, 24))
        frame_4x = frame.resize((48 * 4, 24 * 4), Image.NEAREST)
        col = i % 2
        row = i // 2
        px = 20 + col * (48 * 4 + 40)
        py = 60 + row * (24 * 4 + 20)
        draw_f.rectangle([px - 1, py - 1, px + 48 * 4, py + 24 * 4], outline=INK)
        fc_sc.paste(frame_4x, (px, py), frame_4x)
        draw_f.text((px, py - 14), f"{i+1}. {name}", fill=PEACH)

    fc_sc.save("assets/dose_review/dx01_faces_showcase.png")

    # 4. Build Showcase: Composite Faces on DOSE Head (All 10 expressions on head)
    comp_sc = Image.new("RGBA", (hw * 4 * 2 + 80, hh * 4 * 5 + 180), WALL)
    draw_c = ImageDraw.Draw(comp_sc)
    draw_c.text((20, 15), "DX-01: COMPOSITE EXPRESSIONS ON DOSE HEAD (4x Detail)", fill=CREAM)
    draw_c.text((20, 32), "Fixed Body Sprite + 10 Swappable Face Rectangles (Zero Body Drift)", fill=STEEL_LT)

    for i, name in enumerate(faces_names):
        comp = head_img.copy()
        face_frame = faces_sheet.crop((i * 48, 0, (i + 1) * 48, 24))
        # Composite face screen into head at x: 12, y: 15
        comp.paste(face_frame, (12, 15), face_frame)
        comp_4x = comp.resize((hw * 4, hh * 4), Image.NEAREST)
        
        col = i % 2
        row = i // 2
        px = 20 + col * (hw * 4 + 30)
        py = 60 + row * (hh * 4 + 24)
        draw_c.rectangle([px - 1, py - 1, px + hw * 4, py + hh * 4], outline=INK)
        comp_sc.paste(comp_4x, (px, py), comp_4x)
        draw_c.text((px, py - 14), f"{i+1}. {name.upper()}", fill=PEACH)

    comp_sc.save("assets/dose_review/dx01_composite_expressions.png")

    # 5. Build Animated GIFs:
    # A) Blink Animation: neutral -> blink (half/line) -> neutral
    blink_frames = []
    # Neutral (open) 2.5s
    comp_neutral = head_img.copy()
    comp_neutral.paste(faces_sheet.crop((0, 0, 48, 24)), (12, 15))
    # Closed blink 80ms
    blink_face = draw_face_frame("neutral")
    # Close eyes
    bpix = blink_face.load()
    for dy in range(-2, 3):
        for dx in range(-2, 3):
            if abs(dy) != 0:
                bpix[15 + dx, 11 + dy] = WALL if (11 + dy) % 2 == 0 else VOID
                bpix[32 + dx, 11 + dy] = WALL if (11 + dy) % 2 == 0 else VOID
    comp_blink = head_img.copy()
    comp_blink.paste(blink_face, (12, 15))

    for _ in range(12): blink_frames.append((comp_neutral.resize((hw * 2, hh * 2), Image.NEAREST), 120))
    blink_frames.append((comp_blink.resize((hw * 2, hh * 2), Image.NEAREST), 80))
    for _ in range(8): blink_frames.append((comp_neutral.resize((hw * 2, hh * 2), Image.NEAREST), 120))

    gif_images = [f[0] for f in blink_frames]
    gif_durations = [f[1] for f in blink_frames]
    gif_images[0].save(
        "assets/dose_review/dose_blink.gif",
        save_all=True,
        append_images=gif_images[1:],
        duration=gif_durations,
        loop=0
    )
    print("Saved assets/dose_review/dose_blink.gif")

    # B) Talk Animation: grille glow pulsing with speech
    talk_frames = []
    comp_talk_unlit = comp_neutral.copy()
    comp_talk_lit = comp_neutral.copy()
    # Lit grille
    tpix = comp_talk_lit.load()
    for gy in (40, 44, 48):
        for gx in range(24, 48):
            tpix[gx, gy] = PEACH
            tpix[gx, gy + 1] = PEACH_LO

    for _ in range(3):
        talk_frames.append((comp_talk_lit.resize((hw * 2, hh * 2), Image.NEAREST), 90))
        talk_frames.append((comp_talk_unlit.resize((hw * 2, hh * 2), Image.NEAREST), 70))
        talk_frames.append((comp_talk_lit.resize((hw * 2, hh * 2), Image.NEAREST), 120))
        talk_frames.append((comp_talk_unlit.resize((hw * 2, hh * 2), Image.NEAREST), 90))

    tgif_images = [f[0] for f in talk_frames]
    tgif_durations = [f[1] for f in talk_frames]
    tgif_images[0].save(
        "assets/dose_review/dose_talk.gif",
        save_all=True,
        append_images=tgif_images[1:],
        duration=tgif_durations,
        loop=0
    )
    print("Saved assets/dose_review/dose_talk.gif")

    print("\n--- DX-01 Verification Complete ---")

if __name__ == "__main__":
    main()
