#!/usr/bin/env python3
"""
tools/craft_gameplay_vfx_batch2.py
Crafts Batch 2 of bespoke authentic 16-bit in-world combat VFX sprites for gameplay and movement modifying items:
1. Prism Splitter:
   - hero/shot_shard.png (16x8, 2 frames @ 14 fps, anchor [8, 4])
   - fx/fx_prism_split.png (32x32, 4 frames @ 20 fps, anchor [16, 16])
2. Volcano Burp:
   - fx/fx_volcano_burp.png (96x96, 6 frames @ 12 fps, anchor [48, 48])
3. Phase Stomp:
   - fx/fx_phase_stomp.png (112x112, 6 frames @ 12 fps, anchor [56, 56])
4. Revenge Pinata:
   - fx/fx_pinata_burst.png (64x64, 5 frames @ 15 fps, anchor [32, 32])
5. Lucky Tooth:
   - fx/fx_lucky_tooth_flare.png (32x32, 4 frames @ 16 fps, anchor [16, 16])
6. Plague Pustule (Spread):
   - fx/fx_spore_contagion.png (48x48, 5 frames @ 14 fps, anchor [24, 24])
7. Chain Gang Grin:
   - fx/fx_chain_gang_surge.png (48x48, 4 frames @ 16 fps, anchor [24, 24])
8. Cheetah Glands / Fizzy Legs:
   - fx/fx_hydro_cavitation.png (48x32, 4 frames @ 18 fps, anchor [24, 16])
9. Beefcake Gland:
   - fx/fx_shield_pop.png (48x48, 4 frames @ 16 fps, anchor [24, 24])
10. Desperado Dose / Last Gasp:
    - fx/fx_desperado_surge.png (48x48, 4 frames @ 12 fps, anchor [24, 24])
"""

import os
import math
from PIL import Image, ImageDraw

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_ASSETS = os.path.join(SCRIPT_DIR, "..", "assets")

# Palette constants strictly conforming to 24-color Cassette-Futurist palette & ART-GUARDRAILS
INK       = (7, 6, 15, 255)       # #07060F comic contour
TRANS     = (0, 0, 0, 0)
WHITE     = (255, 255, 255, 255)

# Steel & Silver
STEEL_HI   = (217, 255, 243, 255) # Mint-silver sheen #D9FFF3
STEEL_LGT  = (160, 175, 195, 255)
STEEL_MID  = (97, 110, 138, 255)
STEEL_DRK  = (47, 43, 107, 255)  # #2F2B6B
STEEL_DEEP = (18, 14, 42, 255)

# Bronze & Brass
BRASS_HI   = (255, 224, 160, 255)
BRASS_MID  = (210, 145, 60, 255)
BRASS_DRK  = (135, 80, 25, 255)

# Radiation Green
RAD_HI    = (235, 255, 190, 255)
RAD_BRT   = (168, 255, 62, 255)  # #A8FF3E
RAD_MID   = (105, 200, 35, 255)
RAD_DRK   = (45, 120, 20, 255)
RAD_DEEP  = (15, 55, 10, 255)

# Nanite Violet
VIO_HI    = (240, 215, 255, 255)
VIO_BRT   = (192, 107, 255, 255) # #C06BFF
VIO_MID   = (120, 40, 200, 255)
VIO_DRK   = (77, 24, 133, 255)

# Rupture Red & Kinetic Crimson
RUP_HI    = (255, 179, 193, 255) # #FFB3C1
RUP_BRT   = (255, 77, 109, 255)  # #FF4D6D
RUP_MID   = (194, 24, 58, 255)   # #C2183A
RUP_DRK   = (110, 12, 30, 255)

# Plasma Orange & Heat
PLA_HI    = (255, 224, 58, 255)  # #FFE03A crit/hot core
PLA_BRT   = (255, 138, 26, 255)  # #FF8A1A
PLA_MID   = (210, 80, 15, 255)
PLA_DRK   = (130, 40, 10, 255)

# Cryo Cyan
CRYO_HI   = (240, 255, 255, 255)
CRYO_BRT  = (127, 230, 255, 255) # #7FE6FF
CRYO_MID  = (45, 140, 200, 255)
CRYO_DRK  = (15, 55, 110, 255)

# Mint & Hero
MINT_HI   = (217, 255, 243, 255) # #D9FFF3
MINT_BRT  = (124, 245, 208, 255) # #7CF5D0
MINT_MID  = (63, 201, 164, 255)  # #3FC9A4

# Earth & Concussive Dust
DUST_LGT  = (205, 191, 174, 255) # #CDBFAE bone/dust
DUST_MID  = (156, 147, 181, 255) # #9C93B5
DUST_DRK  = (94, 107, 138, 255)  # #5E6B8A

def apply_ink_outline(img):
    w, h = img.size
    orig = img.copy()
    src = orig.load()
    dest = img.load()
    for y in range(h):
        for x in range(w):
            if src[x, y][3] > 0:
                continue
            has_opaque = False
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    if dx == 0 and dy == 0:
                        continue
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h and src[nx, ny][3] > 0:
                        has_opaque = True
                        break
                if has_opaque:
                    break
            if has_opaque:
                dest[x, y] = INK
    for y in range(h):
        for x in range(w):
            p = dest[x, y]
            if 0 < p[3] < 255:
                dest[x, y] = (p[0], p[1], p[2], 255)
    return img

def ensure_binary_alpha(img):
    w, h = img.size
    pix = img.load()
    for y in range(h):
        for x in range(w):
            p = pix[x, y]
            if p[3] > 0:
                pix[x, y] = (p[0], p[1], p[2], 255)
            else:
                pix[x, y] = (0, 0, 0, 0)
    return img

# -------------------------------------------------------------
# 1. SHOT SHARD: hero/shot_shard.png (16x8, 2f)
# -------------------------------------------------------------
def make_shot_shard():
    fw, fh, n = 16, 8, 2
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cy = 4
    for f in range(n):
        frame = Image.new("RGBA", (fw, fh), TRANS)
        d = ImageDraw.Draw(frame)
        ox = f * fw
        
        # Cavitation streak (x: 1 to 5)
        d.line([(1, cy), (5, cy)], fill=CRYO_MID, width=1)
        if f == 1:
            frame.putpixel((3, cy-1), MINT_MID)
            frame.putpixel((3, cy+1), MINT_MID)
            
        # Diamond crystal shard head (x: 6 to 14)
        d.polygon([(6, cy), (10, cy-3), (14, cy), (10, cy+3)], fill=CRYO_BRT)
        d.polygon([(8, cy), (10, cy-2), (13, cy), (10, cy+2)], fill=WHITE)
        frame.putpixel((10, cy), CRYO_HI)
        
        frame = apply_ink_outline(frame)
        sheet.paste(frame, (ox, 0))
    return ensure_binary_alpha(sheet)

# -------------------------------------------------------------
# 2. PRISM SPLIT BURST: fx/fx_prism_split.png (32x32, 4f)
# -------------------------------------------------------------
def make_prism_split():
    fw, fh, n = 32, 32, 4
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cx, cy = 16, 16
    for f in range(n):
        frame = Image.new("RGBA", (fw, fh), TRANS)
        d = ImageDraw.Draw(frame)
        ox = f * fw
        if f == 0:
            # Impact flash: diamond facet burst
            d.polygon([(cx, cy-6), (cx+6, cy), (cx, cy+6), (cx-6, cy)], fill=CRYO_BRT)
            d.polygon([(cx, cy-3), (cx+3, cy), (cx, cy+3), (cx-3, cy)], fill=WHITE)
        elif f == 1:
            # 3-way refraction rays & flying crystal facets
            rays = [(-30, 10), (0, 12), (30, 10)]
            for deg, dist in rays:
                rad = math.radians(deg)
                rx = int(cx + math.cos(rad) * dist)
                ry = int(cy + math.sin(rad) * dist)
                d.line([(cx, cy), (rx, ry)], fill=CRYO_BRT, width=2)
                d.line([(cx, cy), (rx, ry)], fill=WHITE, width=1)
            # Center fracture ring
            d.ellipse([cx-5, cy-5, cx+5, cy+5], outline=CRYO_MID, width=1)
        elif f == 2:
            # Flying diamond shard fragments
            for deg in (-45, 0, 45, 180):
                rad = math.radians(deg)
                sx = int(cx + math.cos(rad) * 11)
                sy = int(cy + math.sin(rad) * 11)
                d.polygon([(sx, sy-2), (sx+2, sy), (sx, sy+2), (sx-2, sy)], fill=CRYO_MID)
                frame.putpixel((sx, sy), WHITE)
        elif f == 3:
            # Fading crystalline dust motes
            for deg in (-50, -20, 20, 50):
                rad = math.radians(deg)
                sx = int(cx + math.cos(rad) * 13)
                sy = int(cy + math.sin(rad) * 13)
                frame.putpixel((sx, sy), CRYO_BRT)
        frame = apply_ink_outline(frame)
        sheet.paste(frame, (ox, 0))
    return ensure_binary_alpha(sheet)

# -------------------------------------------------------------
# 3. VOLCANO BURP: fx/fx_volcano_burp.png (96x96, 6f)
# -------------------------------------------------------------
def make_volcano_burp():
    fw, fh, n = 96, 96, 6
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cx, cy = 48, 48
    for f in range(n):
        frame = Image.new("RGBA", (fw, fh), TRANS)
        d = ImageDraw.Draw(frame)
        ox = f * fw
        if f == 0:
            # Core volcanic ignition
            d.ellipse([cx-14, cy-14, cx+14, cy+14], fill=PLA_MID)
            d.ellipse([cx-9, cy-9, cx+9, cy+9], fill=PLA_HI)
            d.ellipse([cx-4, cy-4, cx+4, cy+4], fill=WHITE)
        elif f == 1:
            # Massive magma fountain eruption & ejecta bombs
            d.ellipse([cx-26, cy-26, cx+26, cy+26], fill=PLA_DRK)
            d.ellipse([cx-18, cy-18, cx+18, cy+18], fill=PLA_MID)
            d.ellipse([cx-12, cy-12, cx+12, cy+12], fill=PLA_HI)
            d.ellipse([cx-6, cy-6, cx+6, cy+6], fill=WHITE)
            # Flying molten basalt bombs
            bombs = [(cx-28, cy-18), (cx+26, cy-20), (cx-24, cy+26), (cx+25, cy+24), (cx, cy-34), (cx, cy+32)]
            for bx, by in bombs:
                d.ellipse([bx-3, by-3, bx+3, by+3], fill=PLA_MID)
                frame.putpixel((bx, by), PLA_HI)
        elif f == 2:
            # Peak blast: billowing multi-lobe plasma fire plumes & expanding shockwave
            d.ellipse([cx-38, cy-38, cx+38, cy+38], fill=PLA_DRK)
            for ox_l, oy_l in [(-18, -14), (16, -16), (-15, 18), (17, 15), (0, -22)]:
                d.ellipse([cx+ox_l-16, cy+oy_l-16, cx+ox_l+16, cy+oy_l+16], fill=PLA_MID)
            d.ellipse([cx-18, cy-18, cx+18, cy+18], fill=PLA_HI)
            # Molten bombs with smoke streaks
            bombs = [(cx-38, cy-24), (cx+36, cy-28), (cx-34, cy+34), (cx+35, cy+32)]
            for bx, by in bombs:
                d.ellipse([bx-2, by-2, bx+2, by+2], fill=STEEL_DRK)
                frame.putpixel((bx, by), PLA_MID)
        elif f == 3:
            # Dense volcanic ash clouds rolling outward
            for ox_l, oy_l in [(-22, -18), (20, -20), (-18, 22), (22, 18), (0, -26)]:
                d.ellipse([cx+ox_l-14, cy+oy_l-14, cx+ox_l+14, cy+oy_l+14], fill=DUST_DRK)
            d.ellipse([cx-20, cy-20, cx+20, cy+20], fill=PLA_DRK)
            d.ellipse([cx-10, cy-10, cx+10, cy+10], fill=PLA_MID)
        elif f == 4:
            # Ash puffs separating & cooling embers
            for ox_l, oy_l in [(-26, -22), (24, -24), (-22, 26), (26, 22)]:
                d.ellipse([cx+ox_l-10, cy+oy_l-10, cx+ox_l+10, cy+oy_l+10], outline=DUST_MID, width=2)
            d.ellipse([cx-12, cy-12, cx+12, cy+12], fill=DUST_DRK)
        elif f == 5:
            # Dissipating ash wisps
            for deg in range(0, 360, 45):
                rad = math.radians(deg)
                px = int(cx + math.cos(rad) * 32)
                py = int(cy + math.sin(rad) * 32)
                d.rectangle([px-1, py-1, px+1, py+1], fill=DUST_MID)
        frame = apply_ink_outline(frame)
        sheet.paste(frame, (ox, 0))
    return ensure_binary_alpha(sheet)

# -------------------------------------------------------------
# 4. PHASE STOMP: fx/fx_phase_stomp.png (112x112, 6f)
# -------------------------------------------------------------
def make_phase_stomp():
    fw, fh, n = 112, 112, 6
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cx, cy = 56, 56
    for f in range(n):
        frame = Image.new("RGBA", (fw, fh), TRANS)
        d = ImageDraw.Draw(frame)
        ox = f * fw
        if f == 0:
            # Kinetic phase implosion core
            d.ellipse([cx-16, cy-16, cx+16, cy+16], fill=MINT_MID)
            d.ellipse([cx-10, cy-10, cx+10, cy+10], fill=MINT_BRT)
            d.ellipse([cx-5, cy-5, cx+5, cy+5], fill=WHITE)
        elif f == 1:
            # Titanic phase expansion & reality distortion collar
            d.ellipse([cx-32, cy-32, cx+32, cy+32], outline=MINT_BRT, width=3)
            d.ellipse([cx-22, cy-22, cx+22, cy+22], fill=MINT_MID)
            d.ellipse([cx-12, cy-12, cx+12, cy+12], fill=WHITE)
            # Phase fractures
            for dx, dy in [(0, -36), (0, 36), (-36, 0), (36, 0), (-25, -25), (25, -25), (-25, 25), (25, 25)]:
                d.line([(cx, cy), (cx+dx, cy+dy)], fill=MINT_HI, width=1)
        elif f == 2:
            # Maximum shockwave radius & concentric warp ripples
            d.ellipse([cx-48, cy-48, cx+48, cy+48], outline=MINT_BRT, width=2)
            d.ellipse([cx-36, cy-36, cx+36, cy+36], outline=MINT_MID, width=2)
            d.ellipse([cx-18, cy-18, cx+18, cy+18], outline=WHITE, width=1)
            # Spoke discharges
            for deg in range(0, 360, 30):
                rad = math.radians(deg)
                px = int(cx + math.cos(rad) * 44)
                py = int(cy + math.sin(rad) * 44)
                d.rectangle([px-1, py-1, px+1, py+1], fill=MINT_HI)
        elif f == 3:
            # Dissolving primary ring at r=52, expanding secondary
            d.ellipse([cx-52, cy-52, cx+52, cy+52], outline=MINT_MID, width=1)
            d.ellipse([cx-42, cy-42, cx+42, cy+42], outline=STEEL_MID, width=1)
        elif f == 4:
            # Breaking spatial fragments
            for deg in range(15, 360, 30):
                rad = math.radians(deg)
                px = int(cx + math.cos(rad) * 50)
                py = int(cy + math.sin(rad) * 50)
                d.rectangle([px-1, py-1, px+1, py+1], fill=STEEL_DRK)
        elif f == 5:
            # Faint vacuum dust
            for deg in (0, 60, 120, 180, 240, 300):
                rad = math.radians(deg)
                px = int(cx + math.cos(rad) * 48)
                py = int(cy + math.sin(rad) * 48)
                frame.putpixel((px, py), MINT_MID)
        frame = apply_ink_outline(frame)
        sheet.paste(frame, (ox, 0))
    return ensure_binary_alpha(sheet)

# -------------------------------------------------------------
# 5. PINATA BURST: fx/fx_pinata_burst.png (64x64, 5f)
# -------------------------------------------------------------
def make_pinata_burst():
    fw, fh, n = 64, 64, 5
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cx, cy = 32, 32
    CONF_COLORS = [RUP_BRT, PLA_HI, CRYO_BRT, MINT_BRT, VIO_BRT]
    for f in range(n):
        frame = Image.new("RGBA", (fw, fh), TRANS)
        d = ImageDraw.Draw(frame)
        ox = f * fw
        if f == 0:
            # Festive core pop
            d.ellipse([cx-8, cy-8, cx+8, cy+8], fill=RUP_BRT)
            d.ellipse([cx-4, cy-4, cx+4, cy+4], fill=PLA_HI)
            d.rectangle([cx-2, cy-2, cx+2, cy+2], fill=WHITE)
        elif f == 1:
            # Expanding shock collar & flying candy shrapnel
            d.ellipse([cx-18, cy-18, cx+18, cy+18], outline=PLA_HI, width=2)
            # Streamers & confetti chips
            for i, deg in enumerate(range(0, 360, 36)):
                rad = math.radians(deg)
                r_c = 14 + (i % 3) * 3
                px = int(cx + math.cos(rad) * r_c)
                py = int(cy + math.sin(rad) * r_c)
                col = CONF_COLORS[i % len(CONF_COLORS)]
                d.rectangle([px-1, py-1, px+1, py+1], fill=col)
                frame.putpixel((px, py), WHITE)
        elif f == 2:
            # Peak confetti dispersion
            d.ellipse([cx-25, cy-25, cx+25, cy+25], outline=RUP_MID, width=1)
            for i, deg in enumerate(range(10, 360, 30)):
                rad = math.radians(deg)
                r_c = 22 + (i % 2) * 4
                px = int(cx + math.cos(rad) * r_c)
                py = int(cy + math.sin(rad) * r_c)
                col = CONF_COLORS[(i + 1) % len(CONF_COLORS)]
                d.rectangle([px-1, py-1, px+1, py+1], fill=col)
        elif f == 3:
            # Drifting festive paper streamers
            for i, deg in enumerate(range(5, 360, 45)):
                rad = math.radians(deg)
                r_c = 27
                px = int(cx + math.cos(rad) * r_c)
                py = int(cy + math.sin(rad) * r_c)
                col = CONF_COLORS[i % len(CONF_COLORS)]
                frame.putpixel((px, py), col)
        elif f == 4:
            # Final fading specks
            for deg in (30, 90, 150, 210, 270, 330):
                rad = math.radians(deg)
                px = int(cx + math.cos(rad) * 29)
                py = int(cy + math.sin(rad) * 29)
                frame.putpixel((px, py), PLA_MID)
        frame = apply_ink_outline(frame)
        sheet.paste(frame, (ox, 0))
    return ensure_binary_alpha(sheet)

# -------------------------------------------------------------
# 6. LUCKY TOOTH FLARE: fx/fx_lucky_tooth_flare.png (32x32, 4f)
# -------------------------------------------------------------
def make_lucky_tooth_flare():
    fw, fh, n = 32, 32, 4
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cx, cy = 16, 16
    for f in range(n):
        frame = Image.new("RGBA", (fw, fh), TRANS)
        d = ImageDraw.Draw(frame)
        ox = f * fw
        if f == 0:
            # Initial 4-point gold glint
            d.line([(cx-6, cy), (cx+6, cy)], fill=PLA_HI, width=1)
            d.line([(cx, cy-6), (cx, cy+6)], fill=PLA_HI, width=1)
            d.rectangle([cx-1, cy-1, cx+1, cy+1], fill=WHITE)
        elif f == 1:
            # Massive 4-leaf gold clover flare
            d.line([(cx-12, cy), (cx+12, cy)], fill=PLA_HI, width=2)
            d.line([(cx, cy-12), (cx, cy+12)], fill=PLA_HI, width=2)
            d.line([(cx-7, cy-7), (cx+7, cy+7)], fill=BRASS_MID, width=1)
            d.line([(cx-7, cy+7), (cx+7, cy-7)], fill=BRASS_MID, width=1)
            d.rectangle([cx-3, cy-3, cx+3, cy+3], fill=PLA_HI)
            d.rectangle([cx-1, cy-1, cx+1, cy+1], fill=WHITE)
        elif f == 2:
            # Expanding gold star halo & 4 corner sparks
            d.ellipse([cx-8, cy-8, cx+8, cy+8], outline=PLA_HI, width=1)
            sparks = [(cx-9, cy-9), (cx+9, cy-9), (cx-9, cy+9), (cx+9, cy+9)]
            for sx, sy in sparks:
                d.rectangle([sx-1, sy-1, sx+1, sy+1], fill=BRASS_HI)
                frame.putpixel((sx, sy), WHITE)
        elif f == 3:
            # Fading gold specks
            sparks = [(cx-11, cy-11), (cx+11, cy-11), (cx-11, cy+11), (cx+11, cy+11)]
            for sx, sy in sparks:
                frame.putpixel((sx, sy), BRASS_MID)
        frame = apply_ink_outline(frame)
        sheet.paste(frame, (ox, 0))
    return ensure_binary_alpha(sheet)

# -------------------------------------------------------------
# 7. SPORE CONTAGION: fx/fx_spore_contagion.png (48x48, 5f)
# -------------------------------------------------------------
def make_spore_contagion():
    fw, fh, n = 48, 48, 5
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cx, cy = 24, 24
    for f in range(n):
        frame = Image.new("RGBA", (fw, fh), TRANS)
        d = ImageDraw.Draw(frame)
        ox = f * fw
        # Swirling viral spore cloud with emerald & nanite violet nuclei
        ang_off = f * (math.pi / 3)
        spore_coords = [
            (0, 0, RAD_BRT), (-6, -5, VIO_BRT), (6, -4, RAD_BRT),
            (-5, 6, RAD_MID), (5, 5, VIO_MID), (-10, 0, RAD_BRT),
            (10, 2, VIO_BRT), (0, -10, RAD_MID), (2, 10, RAD_BRT)
        ]
        r_mult = 1.0 + f * 0.4
        for sx, sy, col in spore_coords:
            rad = math.atan2(sy, sx) + ang_off if (sx or sy) else 0
            dist = math.hypot(sx, sy) * r_mult
            px = int(cx + math.cos(rad) * dist)
            py = int(cy + math.sin(rad) * dist)
            if 2 <= px < fw-2 and 2 <= py < fh-2:
                if f < 3:
                    d.rectangle([px-1, py-1, px+1, py+1], fill=col)
                    frame.putpixel((px, py), WHITE if col == RAD_BRT else VIO_HI)
                else:
                    frame.putpixel((px, py), col)
        frame = apply_ink_outline(frame)
        sheet.paste(frame, (ox, 0))
    return ensure_binary_alpha(sheet)

# -------------------------------------------------------------
# 8. CHAIN GANG SURGE: fx/fx_chain_gang_surge.png (48x48, 4f)
# -------------------------------------------------------------
def make_chain_gang_surge():
    fw, fh, n = 48, 48, 4
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cx, cy = 24, 24
    for f in range(n):
        frame = Image.new("RGBA", (fw, fh), TRANS)
        d = ImageDraw.Draw(frame)
        ox = f * fw
        # Central nanite nexus
        d.ellipse([cx-4, cy-4, cx+4, cy+4], fill=VIO_BRT)
        frame.putpixel((cx, cy), WHITE)
        # 3 branching heavy lightning legs (top, bottom-left, bottom-right)
        legs = [
            [(cx, cy), (cx+2, cy-8), (cx-3, cy-15), (cx+1, cy-21)],
            [(cx, cy), (cx-7, cy+5), (cx-14, cy+11), (cx-20, cy+18)],
            [(cx, cy), (cx+6, cy+6), (cx+13, cy+10), (cx+19, cy+17)],
        ]
        for leg in legs:
            for j in range(len(leg)-1):
                w_arc = 2 if f in (1, 2) else 1
                d.line([leg[j], leg[j+1]], fill=VIO_BRT, width=w_arc)
                if w_arc == 2:
                    d.line([leg[j], leg[j+1]], fill=WHITE, width=1)
                frame.putpixel(leg[j+1], VIO_HI)
        frame = apply_ink_outline(frame)
        sheet.paste(frame, (ox, 0))
    return ensure_binary_alpha(sheet)

# -------------------------------------------------------------
# 9. HYDRO CAVITATION: fx/fx_hydro_cavitation.png (48x32, 4f)
# -------------------------------------------------------------
def make_hydro_cavitation():
    fw, fh, n = 48, 32, 4
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cy = 16
    for f in range(n):
        frame = Image.new("RGBA", (fw, fh), TRANS)
        d = ImageDraw.Draw(frame)
        ox = f * fw
        # Dual thrust streams behind diver (pointing left)
        # Upper jet at cy-5, lower jet at cy+5
        for jy in (cy-5, cy+5):
            d.line([(10, jy), (40, jy)], fill=MINT_MID, width=2)
            d.line([(20, jy), (38, jy)], fill=WHITE, width=1)
            # Cavitation bubbles
            bubbles = [(14 + f*3, jy-2), (24 - f*2, jy+2), (32 + f*2, jy-1)]
            for bx, by in bubbles:
                if 2 <= bx < fw-2 and 2 <= by < fh-2:
                    d.rectangle([bx-1, by-1, bx+1, by+1], fill=STEEL_HI)
                    frame.putpixel((bx, by), WHITE)
        frame = apply_ink_outline(frame)
        sheet.paste(frame, (ox, 0))
    return ensure_binary_alpha(sheet)

# -------------------------------------------------------------
# 10. SHIELD POP: fx/fx_shield_pop.png (48x48, 4f)
# -------------------------------------------------------------
def make_shield_pop():
    fw, fh, n = 48, 48, 4
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cx, cy = 24, 24
    for f in range(n):
        frame = Image.new("RGBA", (fw, fh), TRANS)
        d = ImageDraw.Draw(frame)
        ox = f * fw
        if f == 0:
            # Shield sphere rupture fracture
            d.ellipse([cx-16, cy-16, cx+16, cy+16], outline=MINT_BRT, width=2)
            d.line([(cx-12, cy-12), (cx+12, cy+12)], fill=WHITE, width=1)
            d.line([(cx+12, cy-12), (cx-12, cy+12)], fill=WHITE, width=1)
        elif f == 1:
            # Violent bubble blowout & droplet meniscus
            d.ellipse([cx-20, cy-20, cx+20, cy+20], outline=MINT_MID, width=1)
            for deg in range(0, 360, 45):
                rad = math.radians(deg)
                dx = int(cx + math.cos(rad) * 19)
                dy = int(cy + math.sin(rad) * 19)
                d.rectangle([dx-1, dy-1, dx+1, dy+1], fill=STEEL_HI)
                frame.putpixel((dx, dy), WHITE)
        elif f == 2:
            # Droplets flying into water
            for deg in range(22, 360, 45):
                rad = math.radians(deg)
                dx = int(cx + math.cos(rad) * 22)
                dy = int(cy + math.sin(rad) * 22)
                d.rectangle([dx, dy, dx+1, dy+1], fill=MINT_MID)
        elif f == 3:
            # Faint dissolving meniscus bubbles
            for deg in (0, 90, 180, 270):
                rad = math.radians(deg)
                dx = int(cx + math.cos(rad) * 23)
                dy = int(cy + math.sin(rad) * 23)
                frame.putpixel((dx, dy), STEEL_MID)
        frame = apply_ink_outline(frame)
        sheet.paste(frame, (ox, 0))
    return ensure_binary_alpha(sheet)

# -------------------------------------------------------------
# 11. DESPERADO SURGE: fx/fx_desperado_surge.png (48x48, 4f looping)
# -------------------------------------------------------------
def make_desperado_surge():
    fw, fh, n = 48, 48, 4
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cx, cy = 24, 24
    radii = [15, 18, 17, 14]
    for f in range(n):
        frame = Image.new("RGBA", (fw, fh), TRANS)
        d = ImageDraw.Draw(frame)
        ox = f * fw
        r = radii[f]
        # Pulsing crimson biometric heartbeat ring
        d.ellipse([cx-r, cy-r, cx+r, cy+r], outline=RUP_BRT if f == 1 else RUP_MID, width=2)
        # Tactical crosshairs at 4 cardinals
        for dx, dy in [(0, -r-4), (0, r+4), (-r-4, 0), (r+4, 0)]:
            d.line([(cx+dx-2, cy+dy), (cx+dx+2, cy+dy)], fill=RUP_HI, width=1)
            d.line([(cx+dx, cy+dy-2), (cx+dx, cy+dy+2)], fill=RUP_HI, width=1)
            frame.putpixel((cx+dx, cy+dy), WHITE)
        frame = apply_ink_outline(frame)
        sheet.paste(frame, (ox, 0))
    return ensure_binary_alpha(sheet)

def main():
    print("Crafting Batch 2 in-world combat VFX suite...")
    
    fx_dir = os.path.join(ROOT_ASSETS, "fx")
    hero_dir = os.path.join(ROOT_ASSETS, "hero")
    
    targets = [
        ("hero/shot_shard.png", make_shot_shard),
        ("fx/fx_prism_split.png", make_prism_split),
        ("fx/fx_volcano_burp.png", make_volcano_burp),
        ("fx/fx_phase_stomp.png", make_phase_stomp),
        ("fx/fx_pinata_burst.png", make_pinata_burst),
        ("fx/fx_lucky_tooth_flare.png", make_lucky_tooth_flare),
        ("fx/fx_spore_contagion.png", make_spore_contagion),
        ("fx/fx_chain_gang_surge.png", make_chain_gang_surge),
        ("fx/fx_hydro_cavitation.png", make_hydro_cavitation),
        ("fx/fx_shield_pop.png", make_shield_pop),
        ("fx/fx_desperado_surge.png", make_desperado_surge),
    ]
    
    for rel_path, func in targets:
        full_path = os.path.join(ROOT_ASSETS, rel_path)
        img = func()
        img.save(full_path, "PNG")
        print(f"Generated {rel_path} ({img.size[0]}x{img.size[1]})")

    print("\nAll 11 Batch 2 combat VFX sheets generated successfully.")

if __name__ == "__main__":
    main()
