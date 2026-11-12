#!/usr/bin/env python3
"""
tools/craft_gameplay_vfx_batch2.py
High-Quality Master Art Pass for In-World Combat VFX Suite (Batch 2).
Elevates visual depth, volumetric clustering, kinetic impact, and authentic 16-bit arcade aesthetics:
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
# Strictly NO danger yellow #F4E04D on player/item effects
INK       = (7, 6, 15, 255)       # #07060F comic contour
TRANS     = (0, 0, 0, 0)
WHITE     = (255, 255, 255, 255)

# Steel & Cyber Blue/Silver
STEEL_HI   = (217, 255, 243, 255) # Mint-silver sheen #D9FFF3
STEEL_LGT  = (160, 175, 195, 255)
STEEL_MID  = (97, 110, 138, 255)
STEEL_DRK  = (47, 43, 107, 255)  # #2F2B6B
STEEL_DEEP = (18, 14, 42, 255)

# Bronze & Brass / Gold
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

# Plasma Orange & Basalt Fire
PLA_HI    = (255, 224, 58, 255)  # #FFE03A hot core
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

# Earth, Ash & Basalt
DUST_LGT  = (205, 191, 174, 255) # #CDBFAE bone/dust
DUST_MID  = (156, 147, 181, 255) # #9C93B5
DUST_DRK  = (94, 107, 138, 255)  # #5E6B8A
BASALT    = (28, 25, 45, 255)    # Dark igneous basalt rock

def apply_ink_outline(img):
    """Enforces crisp 1px comic ink contour around any opaque pixel, strictly binary alpha."""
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

def put_safe(img, x, y, col):
    if 0 <= int(x) < img.size[0] and 0 <= int(y) < img.size[1]:
        img.putpixel((int(x), int(y)), col)

def draw_blob(draw, cx, cy, r, fill, outline=None):
    draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=fill, outline=outline)

def draw_cluster(draw, cx, cy, radii, fill, outline=None):
    for dx, dy, r in radii:
        draw_blob(draw, cx + dx, cy + dy, r, fill, outline)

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
        
        # Dual aerodynamic cavitation trails
        d.line([(0, cy-1), (5, cy-1)], fill=CRYO_DRK, width=1)
        d.line([(1, cy), (6, cy)], fill=CRYO_MID, width=1)
        d.line([(0, cy+1), (5, cy+1)], fill=CRYO_DRK, width=1)
        if f == 1:
            put_safe(frame, 3, cy-2, MINT_MID)
            put_safe(frame, 4, cy+2, MINT_MID)
            put_safe(frame, 5, cy, WHITE)
            
        # Multi-faceted crystal shard head (hexagonal diamond with light facet & dark under-facet)
        # Main crystal body
        d.polygon([(6, cy), (9, cy-3), (14, cy-1), (15, cy), (14, cy+1), (9, cy+3)], fill=CRYO_MID)
        # Upper highlighted facet
        d.polygon([(7, cy), (9, cy-2), (13, cy-1), (11, cy)], fill=CRYO_BRT)
        d.line([(9, cy-1), (13, cy)], fill=WHITE, width=1)
        # Lower shaded facet
        d.polygon([(7, cy), (11, cy), (13, cy+1), (9, cy+2)], fill=CRYO_DRK)
        # Leading tip specular point
        put_safe(frame, 14, cy, WHITE)
        
        frame = apply_ink_outline(frame)
        sheet.paste(frame, (ox, 0))
    return ensure_binary_alpha(sheet)

# -------------------------------------------------------------
# 2. PRISM SPLIT: fx/fx_prism_split.png (32x32, 4f)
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
            # Frame 0: Blinding prismatic impact flash with 6-axis crystal refraction star
            # Hexagonal crystal core
            pts = [(cx, cy-8), (cx+7, cy-4), (cx+7, cy+4), (cx, cy+8), (cx-7, cy+4), (cx-7, cy-4)]
            d.polygon(pts, fill=CRYO_MID)
            # Inner white-hot refraction nucleus
            inner_pts = [(cx, cy-5), (cx+4, cy-2), (cx+4, cy+2), (cx, cy+5), (cx-4, cy+2), (cx-4, cy-2)]
            d.polygon(inner_pts, fill=CRYO_BRT)
            d.polygon([(cx, cy-3), (cx+2, cy), (cx, cy+3), (cx-2, cy)], fill=WHITE)
            # Refraction star rays (6 axes)
            for deg in (0, 60, 120, 180, 240, 300):
                rad = math.radians(deg)
                rx = int(cx + math.cos(rad) * 11)
                ry = int(cy + math.sin(rad) * 11)
                d.line([(cx, cy), (rx, ry)], fill=MINT_BRT if deg % 120 == 0 else VIO_BRT, width=1)
                frame.putpixel((int(cx + math.cos(rad) * 6), int(cy + math.sin(rad) * 6)), WHITE)
                
        elif f == 1:
            # Frame 1: Crystalline cleavage detonation - core splits into 2 primary flying shards + 4 spalls
            # Central geometric shock ring
            d.polygon([(cx, cy-9), (cx+8, cy-5), (cx+8, cy+5), (cx, cy+9), (cx-8, cy+5), (cx-8, cy-5)], outline=CRYO_BRT, width=1)
            # Splitting fissure down the middle
            d.line([(cx-1, cy-7), (cx+1, cy-2), (cx-1, cy+2), (cx+1, cy+7)], fill=WHITE, width=2)
            # Primary left shard (shearing left & up)
            d.polygon([(cx-12, cy-6), (cx-6, cy-9), (cx-7, cy-4)], fill=CRYO_BRT)
            d.line([(cx-11, cy-6), (cx-7, cy-8)], fill=WHITE, width=1)
            # Primary right shard (shearing right & down)
            d.polygon([(cx+12, cy+6), (cx+6, cy+9), (cx+7, cy+4)], fill=CRYO_BRT)
            d.line([(cx+11, cy+6), (cx+7, cy+8)], fill=WHITE, width=1)
            # 4 Secondary crystal spalls
            spalls = [(cx+8, cy-8), (cx-8, cy+8), (cx, cy-12), (cx, cy+12)]
            for sx, sy in spalls:
                d.polygon([(sx, sy-2), (sx+2, sy), (sx, sy+2), (sx-2, sy)], fill=MINT_BRT)
                put_safe(frame, sx, sy, WHITE)
                
        elif f == 2:
            # Frame 2: Expanding hexagonal refraction perimeter & dispersed crystal needles
            d.polygon([(cx, cy-13), (cx+12, cy-7), (cx+12, cy+7), (cx, cy+13), (cx-12, cy+7), (cx-12, cy-7)], outline=CRYO_MID, width=1)
            # Dispersing shards with refraction tails
            shards = [(-14, -8), (14, 8), (-10, 11), (10, -11), (0, -13), (0, 13)]
            for dx, dy in shards:
                sx, sy = cx + dx, cy + dy
                d.polygon([(sx, sy-1), (sx+2, sy), (sx, sy+1), (sx-2, sy)], fill=CRYO_MID)
                put_safe(frame, sx, sy, WHITE)
                # Trail pixel
                tx, ty = cx + int(dx * 0.7), cy + int(dy * 0.7)
                put_safe(frame, tx, ty, CRYO_DRK)
                
        elif f == 3:
            # Frame 3: Dissipating prismatic glints & fading diamond dust
            glints = [(-15, -10), (15, 10), (-12, 13), (12, -13), (-6, -14), (6, 14)]
            for dx, dy in glints:
                sx, sy = cx + dx, cy + dy
                put_safe(frame, sx, sy, CRYO_BRT)
                put_safe(frame, sx+1, sy, MINT_MID)
            put_safe(frame, cx, cy-6, WHITE)
            put_safe(frame, cx, cy+6, WHITE)
            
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
            # Frame 0: High-pressure geothermal rupture & vertical magma column blowout
            # Dark ground fissure ring
            draw_blob(d, cx, cy+10, 22, INK)
            draw_blob(d, cx, cy+10, 20, BASALT)
            # Fissure lava cracks
            d.line([(cx-16, cy+12), (cx-6, cy+8), (cx+4, cy+14), (cx+16, cy+9)], fill=PLA_BRT, width=2)
            d.line([(cx-10, cy+10), (cx+2, cy+12)], fill=PLA_HI, width=1)
            # Erupting magma column
            col_lobes = [(0, 0, 16), (-4, -8, 14), (4, -8, 14), (0, -18, 15), (-2, -26, 12), (2, -26, 12)]
            draw_cluster(d, cx, cy, col_lobes, INK)
            draw_cluster(d, cx, cy, [(dx, dy, r-2) for dx, dy, r in col_lobes], PLA_DRK)
            draw_cluster(d, cx, cy, [(dx, dy, r-5) for dx, dy, r in col_lobes], PLA_BRT)
            draw_cluster(d, cx, cy, [(dx, dy, r-8) for dx, dy, r in col_lobes if r > 12], PLA_HI)
            d.ellipse([cx-4, cy-22, cx+4, cy-12], fill=WHITE)
            # First flying basalt rocks
            rocks = [(-16, -24), (18, -26), (-8, -34), (10, -32)]
            for rx, ry in rocks:
                d.polygon([(cx+rx-3, cy+ry), (cx+rx, cy+ry-3), (cx+rx+3, cy+ry), (cx+rx, cy+ry+3)], fill=BASALT)
                put_safe(frame, cx+rx, cy+ry, PLA_HI)

        elif f == 1:
            # Frame 1: Titanic magma fountain bloom & volcanic bomb expulsion
            # Volumetric magma fireball clusters
            lobes_ext = [
                (0, -6, 32), (-14, -14, 22), (14, -14, 22), (-18, 4, 20), (18, 4, 20),
                (0, -26, 22), (-12, -30, 16), (12, -30, 16), (0, 14, 18)
            ]
            draw_cluster(d, cx, cy, lobes_ext, INK)
            draw_cluster(d, cx, cy, [(dx, dy, r-2) for dx, dy, r in lobes_ext], BASALT)
            draw_cluster(d, cx, cy, [(dx, dy, r-5) for dx, dy, r in lobes_ext], PLA_DRK)
            draw_cluster(d, cx, cy, [(dx, dy, r-8) for dx, dy, r in lobes_ext], PLA_BRT)
            draw_cluster(d, cx, cy, [(dx, dy, r-12) for dx, dy, r in lobes_ext if r > 18], PLA_HI)
            d.ellipse([cx-8, cy-14, cx+8, cy-2], fill=WHITE)
            # Flying basalt volcanic bombs with glowing trailing tails
            bombs = [(-28, -28), (28, -30), (-34, -10), (35, -8), (-26, 18), (28, 20), (0, -40)]
            for bx, by in bombs:
                px, py = cx + bx, cy + by
                # Basalt jagged rock
                d.polygon([(px-3, py-1), (px, py-4), (px+4, py-2), (px+3, py+3), (px-2, py+4)], fill=BASALT)
                put_safe(frame, px, py, PLA_HI)
                # Fiery smoke trail
                tx, ty = cx + int(bx * 0.75), cy + int(by * 0.75)
                d.line([(tx, ty), (px, py)], fill=PLA_BRT, width=2)
                d.line([(tx, ty), (px, py)], fill=PLA_HI, width=1)

        elif f == 2:
            # Frame 2: Peak cataclysmic 96px eruption - churning lava plumes & pyroclastic billows
            lobes_peak = [
                (0, -8, 38), (-18, -18, 26), (18, -18, 26), (-24, 6, 24), (24, 6, 24),
                (0, -32, 24), (-22, -34, 18), (22, -34, 18), (-8, 20, 20), (8, 20, 20),
                (-34, -8, 18), (34, -8, 18)
            ]
            draw_cluster(d, cx, cy, lobes_peak, INK)
            draw_cluster(d, cx, cy, [(dx, dy, r-2) for dx, dy, r in lobes_peak], BASALT)
            draw_cluster(d, cx, cy, [(dx, dy, r-5) for dx, dy, r in lobes_peak], DUST_DRK)
            draw_cluster(d, cx, cy, [(dx, dy, r-8) for dx, dy, r in lobes_peak], PLA_DRK)
            draw_cluster(d, cx, cy, [(dx, dy, r-11) for dx, dy, r in lobes_peak], PLA_BRT)
            draw_cluster(d, cx, cy, [(dx, dy, r-15) for dx, dy, r in lobes_peak if r > 22], PLA_HI)
            d.ellipse([cx-10, cy-12, cx+10, cy+4], fill=WHITE)
            # Radiating molten basalt fissures across the cloud face
            fissures = [
                [(cx-15, cy-15), (cx-26, cy-22), (cx-35, cy-25)],
                [(cx+15, cy-15), (cx+26, cy-22), (cx+35, cy-25)],
                [(cx-12, cy+4), (cx-22, cy+14), (cx-30, cy+22)],
                [(cx+12, cy+4), (cx+22, cy+14), (cx+30, cy+22)]
            ]
            for pts in fissures:
                d.line(pts, fill=PLA_BRT, width=2)
                d.line(pts, fill=PLA_HI, width=1)
            # High-velocity incandescent ejecta at perimeter
            ejecta = [(-42, -26), (42, -28), (-40, 18), (40, 16), (-16, -42), (18, -42), (0, 38)]
            for ex, ey in ejecta:
                px, py = cx + ex, cy + ey
                d.rectangle([px-2, py-2, px+2, py+2], fill=BASALT)
                put_safe(frame, px, py, PLA_HI)

        elif f == 3:
            # Frame 3: Pyroclastic cloud mushrooming & separating into dense volcanic tephra
            lobes_mush = [
                (-16, -22, 24), (16, -22, 24), (-26, 4, 22), (26, 4, 22),
                (0, -36, 22), (-28, -28, 16), (28, -28, 16), (0, 16, 20),
                (-36, -12, 16), (36, -12, 16)
            ]
            draw_cluster(d, cx, cy, lobes_mush, INK)
            draw_cluster(d, cx, cy, [(dx, dy, r-2) for dx, dy, r in lobes_mush], BASALT)
            draw_cluster(d, cx, cy, [(dx, dy, r-5) for dx, dy, r in lobes_mush], DUST_DRK)
            draw_cluster(d, cx, cy, [(dx, dy, r-9) for dx, dy, r in lobes_mush if r > 18], PLA_DRK)
            # Glowing core pockets in centers of lobes
            for dx, dy in [(-14, -20), (14, -20), (-20, 4), (20, 4), (0, -30)]:
                draw_blob(d, cx+dx, cy+dy, 7, PLA_BRT)
                draw_blob(d, cx+dx, cy+dy, 4, PLA_HI)
                put_safe(frame, cx+dx, cy+dy, WHITE)
            # Falling volcanic basalt chunks
            rocks = [(-44, -18), (44, -20), (-38, 26), (38, 24), (-12, -44), (14, -44)]
            for rx, ry in rocks:
                px, py = cx + rx, cy + ry
                d.rectangle([px-2, py-2, px+2, py+2], fill=BASALT)
                put_safe(frame, px, py, PLA_BRT)

        elif f == 4:
            # Frame 4: Rolling ash billows cooling into dark volcanic tephra with cinder sparks
            lobes_cool = [
                (-20, -24, 20), (20, -24, 20), (-28, 6, 18), (28, 6, 18),
                (0, -38, 18), (-32, -18, 14), (32, -18, 14), (0, 20, 16)
            ]
            draw_cluster(d, cx, cy, lobes_cool, INK)
            draw_cluster(d, cx, cy, [(dx, dy, r-2) for dx, dy, r in lobes_cool], BASALT)
            draw_cluster(d, cx, cy, [(dx, dy, r-5) for dx, dy, r in lobes_cool], DUST_DRK)
            draw_cluster(d, cx, cy, [(dx, dy, r-8) for dx, dy, r in lobes_cool if r > 16], DUST_MID)
            # Residual lava fissures fading to dull orange
            for dx, dy in [(-16, -22), (16, -22), (-22, 6), (22, 6)]:
                draw_blob(d, cx+dx, cy+dy, 4, PLA_DRK)
                put_safe(frame, cx+dx, cy+dy, PLA_BRT)
            # Floating cinder embers
            cinders = [(-40, -30), (40, -32), (-35, 30), (36, 28), (0, -45), (0, 36)]
            for cx_p, cy_p in cinders:
                put_safe(frame, cx+cx_p, cy+cy_p, PLA_HI)

        elif f == 5:
            # Frame 5: Dispersing volcanic ash clouds & falling cooling gravel
            wisps = [
                (-24, -26, 14), (24, -26, 14), (-30, 8, 13), (30, 8, 13),
                (0, -40, 13), (-34, -20, 10), (34, -20, 10), (0, 22, 11)
            ]
            draw_cluster(d, cx, cy, wisps, INK)
            draw_cluster(d, cx, cy, [(dx, dy, r-2) for dx, dy, r in wisps], BASALT)
            draw_cluster(d, cx, cy, [(dx, dy, r-5) for dx, dy, r in wisps if r > 11], DUST_DRK)
            # Lingering hot embers
            for deg in (30, 90, 150, 210, 270, 330):
                rad = math.radians(deg)
                px = int(cx + math.cos(rad) * 42)
                py = int(cy + math.sin(rad) * 42)
                put_safe(frame, px, py, PLA_BRT)
                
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
            # Frame 0: Gravitational phase collapse & reality implosion singularity
            # Singularity outer event horizon
            d.polygon([(cx, cy-18), (cx+16, cy-9), (cx+16, cy+9), (cx, cy+18), (cx-16, cy+9), (cx-16, cy-9)], fill=STEEL_DRK)
            # Inward curving spatial distortion spirals
            for deg in range(0, 360, 45):
                rad = math.radians(deg)
                sx = int(cx + math.cos(rad) * 24)
                sy = int(cy + math.sin(rad) * 24)
                d.line([(sx, sy), (cx + int(math.cos(rad+0.5)*12), cy + int(math.sin(rad+0.5)*12))], fill=MINT_MID, width=2)
            # Dense quantum core
            d.polygon([(cx, cy-10), (cx+9, cy-5), (cx+9, cy+5), (cx, cy+10), (cx-9, cy+5), (cx-9, cy-5)], fill=MINT_BRT)
            d.rectangle([cx-4, cy-4, cx+4, cy+4], fill=WHITE)
            # Dimensional fracture spokes
            for dx, dy in [(0, -28), (0, 28), (-28, 0), (28, 0)]:
                d.line([(cx, cy), (cx+dx, cy+dy)], fill=MINT_HI, width=1)

        elif f == 1:
            # Frame 1: Titanic reality detonation - massive expanding octagonal warp wavefront & grid shear
            # Octagonal outer distortion wavefront
            r_out = 38
            pts_out = [(cx + int(math.cos(math.radians(a))*r_out), cy + int(math.sin(math.radians(a))*r_out)) for a in range(0, 360, 45)]
            d.polygon(pts_out, fill=STEEL_DRK)
            pts_mid = [(cx + int(math.cos(math.radians(a))*(r_out-3)), cy + int(math.sin(math.radians(a))*(r_out-3))) for a in range(0, 360, 45)]
            d.polygon(pts_mid, fill=MINT_MID)
            pts_in = [(cx + int(math.cos(math.radians(a))*(r_out-7)), cy + int(math.sin(math.radians(a))*(r_out-7))) for a in range(0, 360, 45)]
            d.polygon(pts_in, fill=MINT_BRT)
            # Inner white-hot blast ring
            d.ellipse([cx-16, cy-16, cx+16, cy+16], fill=WHITE)
            # Heavy dimensional reality fracture lightning
            fractures = [
                [(cx, cy), (cx-15, cy-25), (cx-28, cy-38)],
                [(cx, cy), (cx+15, cy-25), (cx+28, cy-38)],
                [(cx, cy), (cx-20, cy+15), (cx-36, cy+28)],
                [(cx, cy), (cx+20, cy+15), (cx+36, cy+28)],
                [(cx, cy), (cx-32, cy-6), (cx-44, cy-12)],
                [(cx, cy), (cx+32, cy-6), (cx+44, cy-12)]
            ]
            for pts in fractures:
                d.line(pts, fill=STEEL_HI, width=2)
                d.line(pts, fill=WHITE, width=1)
            # Ground compression dust ring puffs
            for a in range(22, 360, 45):
                rad = math.radians(a)
                px = int(cx + math.cos(rad) * 44)
                py = int(cy + math.sin(rad) * 44)
                d.rectangle([px-2, py-2, px+2, py+2], fill=DUST_MID)

        elif f == 2:
            # Frame 2: Peak 112px reality-warp expansion - multi-layer interference rings & spatial shearing
            r_max = 52
            pts_max = [(cx + int(math.cos(math.radians(a))*r_max), cy + int(math.sin(math.radians(a))*r_max)) for a in range(0, 360, 30)]
            d.polygon(pts_max, outline=MINT_BRT, width=3)
            # Concentric secondary phase ripple at r=36
            d.ellipse([cx-36, cy-36, cx+36, cy+36], outline=MINT_MID, width=2)
            # Inner tertiary vacuum ripple at r=20
            d.ellipse([cx-20, cy-20, cx+20, cy+20], outline=STEEL_HI, width=1)
            # Reality grid distortion lines (horizontal & vertical warp bars)
            for gy in (-28, -14, 0, 14, 28):
                d.line([(cx-40, cy+gy), (cx+40, cy+gy)], fill=STEEL_DRK, width=1)
            for gx in (-28, -14, 0, 14, 28):
                d.line([(cx+gx, cy-40), (cx+gx, cy+40)], fill=STEEL_DRK, width=1)
            # Jagged phase energy spokes radiating into outer edge
            for deg in range(15, 360, 30):
                rad = math.radians(deg)
                x1 = int(cx + math.cos(rad) * 36)
                y1 = int(cy + math.sin(rad) * 36)
                x2 = int(cx + math.cos(rad) * 50)
                y2 = int(cy + math.sin(rad) * 50)
                d.line([(x1, y1), (x2, y2)], fill=WHITE, width=2)
            # Heavy kinetic spall chunks flying outwards
            chunks = [(-46, -24), (46, -26), (-44, 28), (44, 26), (0, -50), (0, 50)]
            for kx, ky in chunks:
                d.rectangle([cx+kx-2, cy+ky-2, cx+kx+2, cy+ky+2], fill=DUST_DRK)
                put_safe(frame, cx+kx, cy+ky, MINT_HI)

        elif f == 3:
            # Frame 3: Outer wavefront dissipation & secondary vacuum collapse wave
            r_fade = 54
            d.ellipse([cx-r_fade, cy-r_fade, cx+r_fade, cy+r_fade], outline=STEEL_MID, width=2)
            # Concentric collapse wave at r=40
            d.ellipse([cx-40, cy-40, cx+40, cy+40], outline=MINT_MID, width=1)
            # Fading reality fracture lines
            for deg in range(0, 360, 45):
                rad = math.radians(deg)
                x1 = int(cx + math.cos(rad) * 32)
                y1 = int(cy + math.sin(rad) * 32)
                x2 = int(cx + math.cos(rad) * 48)
                y2 = int(cy + math.sin(rad) * 48)
                d.line([(x1, y1), (x2, y2)], fill=MINT_HI, width=1)
            # Concussive dust clouds rolling out
            for deg in range(22, 360, 45):
                rad = math.radians(deg)
                px = int(cx + math.cos(rad) * 48)
                py = int(cy + math.sin(rad) * 48)
                d.rectangle([px-2, py-2, px+2, py+2], fill=DUST_MID)

        elif f == 4:
            # Frame 4: Breaking spatial fragments & settling dust ring
            for deg in range(15, 360, 30):
                rad = math.radians(deg)
                px = int(cx + math.cos(rad) * 52)
                py = int(cy + math.sin(rad) * 52)
                d.rectangle([px-1, py-1, px+1, py+1], fill=STEEL_DRK)
                put_safe(frame, px, py, MINT_MID)
            # Subtle inner ripples
            d.ellipse([cx-28, cy-28, cx+28, cy+28], outline=STEEL_DRK, width=1)

        elif f == 5:
            # Frame 5: Fading quantum residual motes & settling floor dust
            for deg in range(0, 360, 45):
                rad = math.radians(deg)
                px = int(cx + math.cos(rad) * 50)
                py = int(cy + math.sin(rad) * 50)
                put_safe(frame, px, py, MINT_MID)
            for deg in (30, 110, 190, 270):
                rad = math.radians(deg)
                px = int(cx + math.cos(rad) * 36)
                py = int(cy + math.sin(rad) * 36)
                put_safe(frame, px, py, STEEL_MID)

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
    
    # Festive carnival colors for confetti, striped streamers & wrapped candies
    FESTIVE = [RUP_BRT, PLA_HI, CRYO_BRT, MINT_BRT, VIO_BRT, BRASS_HI]
    
    def draw_wrapped_candy(draw, px, py, angle_deg, body_col, wrap_col):
        """Draws authentic wrapped hard candy with twisted cellophane ends."""
        rad = math.radians(angle_deg)
        dx, dy = math.cos(rad), math.sin(rad)
        px_i, py_i = int(px), int(py)
        # Main candy body (3x3 oval)
        draw.ellipse([px_i-2, py_i-2, px_i+2, py_i+2], fill=body_col)
        draw.point((px_i, py_i), fill=WHITE)
        # Left wrapper twist
        lx = int(px - dx * 3.5)
        ly = int(py - dy * 3.5)
        draw.polygon([(lx, ly), (lx - dy*2, ly + dx*2), (lx + dy*2, ly - dx*2)], fill=wrap_col)
        # Right wrapper twist
        rx = int(px + dx * 3.5)
        ry = int(py + dy * 3.5)
        draw.polygon([(rx, ry), (rx - dy*2, ry + dx*2), (rx + dy*2, ry - dx*2)], fill=wrap_col)

    def draw_confetti_strip(draw, px, py, w, h, col):
        """Draws fluttering rectangular paper confetti strip."""
        draw.rectangle([int(px)-w//2, int(py)-h//2, int(px)+w//2, int(py)+h//2], fill=col)

    for f in range(n):
        frame = Image.new("RGBA", (fw, fh), TRANS)
        d = ImageDraw.Draw(frame)
        ox = f * fw
        
        if f == 0:
            # Frame 0: Papier-mache pinata explosion & gunpowder ignition pop
            # Expanding striped papier-mache body tearing open
            d.ellipse([cx-12, cy-12, cx+12, cy+12], fill=RUP_MID)
            d.polygon([(cx-10, cy-4), (cx+10, cy-4), (cx+8, cy+4), (cx-8, cy+4)], fill=PLA_BRT)
            d.polygon([(cx-8, cy-8), (cx+8, cy-8), (cx+6, cy-2), (cx-6, cy-2)], fill=CRYO_BRT)
            # Fringed paper fringe tears at edges
            for a in range(0, 360, 45):
                rad = math.radians(a)
                fx_p = int(cx + math.cos(rad) * 14)
                fy_p = int(cy + math.sin(rad) * 14)
                d.polygon([(fx_p, fy_p), (fx_p-2, fy_p+2), (fx_p+2, fy_p-2)], fill=FESTIVE[a//45 % len(FESTIVE)])
            # Blinding center pop flash
            d.ellipse([cx-5, cy-5, cx+5, cy+5], fill=WHITE)
            # Initial burst sparks
            for (sx, sy) in [(-14, -10), (14, -12), (-12, 14), (12, 12)]:
                d.line([(cx, cy), (cx+sx, cy+sy)], fill=PLA_HI, width=1)

        elif f == 1:
            # Frame 1: Full celebratory explosion - flying wrapped candies, spiraling streamers & confetti
            # Kinetic blast shock ring
            d.ellipse([cx-20, cy-20, cx+20, cy+20], outline=PLA_HI, width=2)
            d.ellipse([cx-12, cy-12, cx+12, cy+12], fill=WHITE)
            # 6 Wrapped hard candies rocketing outward with motion streaks
            candy_locs = [
                (-16, -16, 45, RUP_BRT, WHITE), (16, -16, -45, CRYO_BRT, MINT_BRT),
                (-20, 2, 90, PLA_BRT, PLA_HI), (20, 2, -90, VIO_BRT, WHITE),
                (-14, 18, -30, MINT_BRT, CRYO_BRT), (14, 18, 30, RUP_BRT, PLA_HI)
            ]
            for cx_o, cy_o, ang, b_col, w_col in candy_locs:
                px, py = cx + cx_o, cy + cy_o
                # Motion trail streak
                d.line([(cx + int(cx_o*0.5), cy + int(cy_o*0.5)), (px, py)], fill=PLA_HI, width=1)
                draw_wrapped_candy(d, px, py, ang, b_col, w_col)
            # Curling paper streamers unrolling
            streamers = [
                [(cx-8, cy-8), (cx-18, cy-12), (cx-24, cy-8)],
                [(cx+8, cy-8), (cx+18, cy-12), (cx+24, cy-8)],
                [(cx-6, cy+8), (cx-16, cy+16), (cx-22, cy+22)],
                [(cx+6, cy+8), (cx+16, cy+16), (cx+22, cy+22)]
            ]
            for i, pts in enumerate(streamers):
                d.line(pts, fill=FESTIVE[i % len(FESTIVE)], width=2)
            # Dense flurry of rectangular confetti chips
            for i, deg in enumerate(range(15, 360, 30)):
                rad = math.radians(deg)
                r_c = 15 + (i % 3) * 3
                px = cx + math.cos(rad) * r_c
                py = cy + math.sin(rad) * r_c
                draw_confetti_strip(d, px, py, 3, 2, FESTIVE[(i+2) % len(FESTIVE)])

        elif f == 2:
            # Frame 2: Peak confetti dispersion & airborne candy flight
            # Dispersed candies at maximum velocity
            candy_locs = [
                (-24, -22, 50, RUP_BRT, WHITE), (25, -23, -50, CRYO_BRT, MINT_BRT),
                (-28, 4, 95, PLA_BRT, PLA_HI), (28, 4, -95, VIO_BRT, WHITE),
                (-22, 24, -35, MINT_BRT, CRYO_BRT), (22, 24, 35, RUP_BRT, PLA_HI)
            ]
            for cx_o, cy_o, ang, b_col, w_col in candy_locs:
                draw_wrapped_candy(d, cx + cx_o, cy + cy_o, ang, b_col, w_col)
            # Curly unrolled ribbons
            streamers = [
                [(cx-20, cy-14), (cx-26, cy-10), (cx-28, cy-4)],
                [(cx+20, cy-14), (cx+26, cy-10), (cx+28, cy-4)],
                [(cx-18, cy+18), (cx-24, cy+24), (cx-26, cy+26)],
                [(cx+18, cy+18), (cx+24, cy+24), (cx+26, cy+26)]
            ]
            for i, pts in enumerate(streamers):
                d.line(pts, fill=FESTIVE[(i+1) % len(FESTIVE)], width=2)
            # Widespread confetti flurry (both horizontal and vertical rectangles)
            for i, deg in enumerate(range(0, 360, 20)):
                rad = math.radians(deg)
                r_c = 22 + (i % 4) * 3
                px = cx + math.cos(rad) * r_c
                py = cy + math.sin(rad) * r_c
                w, h_c = (3, 2) if i % 2 == 0 else (2, 4)
                draw_confetti_strip(d, px, py, w, h_c, FESTIVE[i % len(FESTIVE)])

        elif f == 3:
            # Frame 3: Drifting celebration fallout - tumbling candies & fluttering paper strips
            fall_candies = [
                (-26, -18, 65, RUP_BRT, WHITE), (27, -19, -65, CRYO_BRT, MINT_BRT),
                (-29, 8, 110, PLA_BRT, PLA_HI), (29, 8, -110, VIO_BRT, WHITE),
                (-24, 26, -45, MINT_BRT, CRYO_BRT), (24, 26, 45, RUP_BRT, PLA_HI)
            ]
            for cx_o, cy_o, ang, b_col, w_col in fall_candies:
                draw_wrapped_candy(d, cx + cx_o, cy + cy_o, ang, b_col, w_col)
            # Floating curly streamer ends
            for i, (sx, sy) in enumerate([(-28, -8), (28, -8), (-26, 26), (26, 26)]):
                d.line([(cx+sx, cy+sy), (cx+sx+2, cy+sy+3), (cx+sx-1, cy+sy+6)], fill=FESTIVE[i % len(FESTIVE)], width=1)
            # Fluttering confetti flakes drifting down
            for i, deg in enumerate(range(10, 360, 30)):
                rad = math.radians(deg)
                r_c = 26 + (i % 3) * 2
                px = cx + math.cos(rad) * r_c
                py = cy + math.sin(rad) * r_c + 2  # Drifting downward
                draw_confetti_strip(d, px, py, 2, 2, FESTIVE[(i+3) % len(FESTIVE)])

        elif f == 4:
            # Frame 4: Final fading confetti specks settling
            for i, deg in enumerate(range(15, 360, 45)):
                rad = math.radians(deg)
                px = int(cx + math.cos(rad) * 28)
                py = int(cy + math.sin(rad) * 28 + 4)
                put_safe(frame, px, py, FESTIVE[i % len(FESTIVE)])
                put_safe(frame, px+1, py, FESTIVE[(i+2) % len(FESTIVE)])
                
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
            # Frame 0: Blinding golden crit impact point & diamond facet gleam
            d.polygon([(cx, cy-8), (cx+8, cy), (cx, cy+8), (cx-8, cy)], fill=BRASS_MID)
            d.polygon([(cx, cy-5), (cx+5, cy), (cx, cy+5), (cx-5, cy)], fill=BRASS_HI)
            d.polygon([(cx, cy-2), (cx+2, cy), (cx, cy+2), (cx-2, cy)], fill=WHITE)
            # Sharp 4-axis lens flare needle
            d.line([(cx-12, cy), (cx+12, cy)], fill=PLA_HI, width=1)
            d.line([(cx, cy-12), (cx, cy+12)], fill=PLA_HI, width=1)

        elif f == 1:
            # Frame 1: Glorious 4-leaf clover crit crest flare with gleaming metallic gold petals
            # 4 Clover leaf petals with brass shading and white specular highlights
            leaves = [
                (cx-5, cy-5), (cx+5, cy-5),
                (cx-5, cy+5), (cx+5, cy+5)
            ]
            for lx, ly in leaves:
                # Petal lobe
                d.ellipse([lx-4, ly-4, lx+4, ly+4], fill=BRASS_DRK)
                d.ellipse([lx-3, ly-3, lx+3, ly+3], fill=BRASS_MID)
                d.ellipse([lx-2, ly-2, lx+2, ly+2], fill=BRASS_HI)
                put_safe(frame, lx, ly, WHITE)
            # Central gold gem nexus
            d.polygon([(cx, cy-3), (cx+3, cy), (cx, cy+3), (cx-3, cy)], fill=PLA_HI)
            d.rectangle([cx-1, cy-1, cx+1, cy+1], fill=WHITE)
            # Brilliant 4-corner lens flare beams
            d.line([(cx-15, cy), (cx+15, cy)], fill=PLA_HI, width=2)
            d.line([(cx-15, cy), (cx+15, cy)], fill=WHITE, width=1)
            d.line([(cx, cy-15), (cx, cy+15)], fill=PLA_HI, width=2)
            d.line([(cx, cy-15), (cx, cy+15)], fill=WHITE, width=1)
            # Diagonal sparkle rays
            d.line([(cx-9, cy-9), (cx+9, cy+9)], fill=BRASS_HI, width=1)
            d.line([(cx-9, cy+9), (cx+9, cy-9)], fill=BRASS_HI, width=1)

        elif f == 2:
            # Frame 2: Expanding golden star halo & dispersing 4-leaf lucky sparks
            d.ellipse([cx-10, cy-10, cx+10, cy+10], outline=BRASS_HI, width=2)
            d.ellipse([cx-5, cy-5, cx+5, cy+5], fill=BRASS_MID)
            put_safe(frame, cx, cy, WHITE)
            # 4 clover leaves flying outward
            clovers = [(-11, -11), (11, -11), (-11, 11), (11, 11)]
            for kx, ky in clovers:
                px, py = cx + kx, cy + ky
                d.polygon([(px-2, py), (px, py-2), (px+2, py), (px, py+2)], fill=PLA_HI)
                put_safe(frame, px, py, WHITE)
            # Cardinal spark needles
            for (sx, sy) in [(-14, 0), (14, 0), (0, -14), (0, 14)]:
                put_safe(frame, cx+sx, cy+sy, BRASS_HI)

        elif f == 3:
            # Frame 3: Dissipating gold clover motes
            for (kx, ky) in [(-13, -13), (13, -13), (-13, 13), (13, 13)]:
                put_safe(frame, cx+kx, cy+ky, BRASS_MID)
            for (sx, sy) in [(-15, 0), (15, 0), (0, -15), (0, 15)]:
                put_safe(frame, cx+sx, cy+sy, BRASS_HI)
            put_safe(frame, cx, cy, BRASS_HI)
            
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
        
        if f == 0:
            # Frame 0: Swollen bio-toxic pustule pod rupturing open under pressure
            # Main fungal cyst body
            cyst_lobes = [(0, 0, 10), (-4, -3, 8), (4, -3, 8), (-3, 4, 7), (3, 4, 7)]
            draw_cluster(d, cx, cy, cyst_lobes, RAD_DEEP)
            draw_cluster(d, cx, cy, [(dx, dy, r-2) for dx, dy, r in cyst_lobes], RAD_DRK)
            draw_cluster(d, cx, cy, [(dx, dy, r-4) for dx, dy, r in cyst_lobes], RAD_MID)
            # Pulsing violet infection veins
            d.line([(cx-6, cy-5), (cx-2, cy-1), (cx+3, cy-4), (cx+7, cy-2)], fill=VIO_BRT, width=2)
            d.line([(cx-5, cy+3), (cx, cy+1), (cx+5, cy+4)], fill=VIO_MID, width=2)
            # Bursting fissure blowout
            d.ellipse([cx-4, cy-4, cx+4, cy+4], fill=RAD_HI)
            d.ellipse([cx-2, cy-2, cx+2, cy+2], fill=WHITE)
            # Spore droplet squirts
            for (sx, sy) in [(-8, -9), (9, -8), (-9, 8), (8, 9)]:
                d.rectangle([cx+sx-1, cy+sy-1, cx+sx+1, cy+sy+1], fill=RAD_BRT)

        elif f == 1:
            # Frame 1: Toxic fungal cloud blowout & swarm of microscopic spore pods
            # Volumetric radioactive spore mist billows
            gas_lobes = [
                (0, 0, 16), (-8, -7, 12), (8, -7, 12), (-7, 8, 11), (7, 8, 11),
                (0, -12, 11), (-12, 0, 10), (12, 0, 10), (0, 12, 10)
            ]
            draw_cluster(d, cx, cy, gas_lobes, INK)
            draw_cluster(d, cx, cy, [(dx, dy, r-2) for dx, dy, r in gas_lobes], RAD_DRK)
            draw_cluster(d, cx, cy, [(dx, dy, r-5) for dx, dy, r in gas_lobes], RAD_MID)
            draw_cluster(d, cx, cy, [(dx, dy, r-8) for dx, dy, r in gas_lobes if r > 11], RAD_BRT)
            # Swirling nanite violet toxic core
            d.ellipse([cx-6, cy-6, cx+6, cy+6], fill=VIO_BRT)
            d.ellipse([cx-3, cy-3, cx+3, cy+3], fill=RAD_HI)
            put_safe(frame, cx, cy, WHITE)
            # Airborne spore pods bursting outward with filamentous trails
            spores = [(-16, -14), (16, -14), (-15, 16), (15, 16), (0, -18), (0, 18), (-18, 0), (18, 0)]
            for sx, sy in spores:
                px, py = cx + sx, cy + sy
                # Spore cyst
                d.ellipse([px-2, py-2, px+2, py+2], fill=RAD_BRT)
                put_safe(frame, px, py, WHITE)
                # Filamentous tendril
                tx, ty = cx + int(sx * 0.65), cy + int(sy * 0.65)
                d.line([(tx, ty), (px, py)], fill=VIO_MID, width=1)

        elif f == 2:
            # Frame 2: Peak contagion swarm - swirling helical spore clouds seeking hosts
            gas_peak = [
                (-10, -10, 14), (10, -10, 14), (-10, 10, 13), (10, 10, 13),
                (-16, 0, 12), (16, 0, 12), (0, -16, 12), (0, 16, 12)
            ]
            draw_cluster(d, cx, cy, gas_peak, INK)
            draw_cluster(d, cx, cy, [(dx, dy, r-2) for dx, dy, r in gas_peak], RAD_DRK)
            draw_cluster(d, cx, cy, [(dx, dy, r-5) for dx, dy, r in gas_peak], RAD_MID)
            draw_cluster(d, cx, cy, [(dx, dy, r-8) for dx, dy, r in gas_peak if r > 12], RAD_BRT)
            # Helical violet viral tendrils
            for i, deg in enumerate(range(0, 360, 45)):
                rad = math.radians(deg + 20)
                px = int(cx + math.cos(rad) * 19)
                py = int(cy + math.sin(rad) * 19)
                d.ellipse([px-2, py-2, px+2, py+2], fill=VIO_BRT)
                put_safe(frame, px, py, VIO_HI)
            # Highly active contagion spore capsules at perimeter
            for deg in (25, 70, 115, 160, 205, 250, 295, 340):
                rad = math.radians(deg)
                px = int(cx + math.cos(rad) * 21)
                py = int(cy + math.sin(rad) * 21)
                d.rectangle([px-1, py-1, px+1, py+1], fill=RAD_BRT)
                put_safe(frame, px, py, WHITE)

        elif f == 3:
            # Frame 3: Dispersing contagion cloud transferring viral payload
            gas_disp = [
                (-14, -12, 11), (14, -12, 11), (-12, 14, 10), (12, 14, 10),
                (-18, 0, 9), (18, 0, 9), (0, -18, 9), (0, 18, 9)
            ]
            draw_cluster(d, cx, cy, gas_disp, INK)
            draw_cluster(d, cx, cy, [(dx, dy, r-2) for dx, dy, r in gas_disp], RAD_DRK)
            draw_cluster(d, cx, cy, [(dx, dy, r-5) for dx, dy, r in gas_disp if r > 9], RAD_MID)
            # Drifting bio-luminescent particulate
            for deg in range(15, 360, 30):
                rad = math.radians(deg)
                px = int(cx + math.cos(rad) * 22)
                py = int(cy + math.sin(rad) * 22)
                col = RAD_BRT if deg % 60 == 0 else VIO_MID
                put_safe(frame, px, py, col)

        elif f == 4:
            # Frame 4: Thinning radioactive spore dust & settling bio-toxin
            for deg in range(0, 360, 40):
                rad = math.radians(deg)
                px = int(cx + math.cos(rad) * 22)
                py = int(cy + math.sin(rad) * 22)
                put_safe(frame, px, py, RAD_MID)
            for deg in (20, 110, 200, 290):
                rad = math.radians(deg)
                px = int(cx + math.cos(rad) * 16)
                py = int(cy + math.sin(rad) * 16)
                put_safe(frame, px, py, VIO_DRK)
                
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
        
        # Central fluctuating nanite storm nexus
        d.ellipse([cx-7, cy-7, cx+7, cy+7], fill=VIO_DRK)
        d.ellipse([cx-5, cy-5, cx+5, cy+5], fill=VIO_BRT)
        d.ellipse([cx-2, cy-2, cx+2, cy+2], fill=WHITE)
        
        # 3 Violent multi-branching jagged nanite lightning conduits
        # Leg 1: Top / North-East
        # Leg 2: Bottom-Left / South-West
        # Leg 3: Bottom-Right / South-East
        shift = (f % 2) * 2 - 1
        legs = [
            [(cx, cy), (cx+3+shift, cy-7), (cx-2+shift, cy-14), (cx+4+shift, cy-19), (cx+1, cy-23)],
            [(cx, cy), (cx-7+shift, cy+4), (cx-13, cy+10+shift), (cx-18+shift, cy+14), (cx-22, cy+20)],
            [(cx, cy), (cx+6, cy+5+shift), (cx+14+shift, cy+9), (cx+18, cy+15+shift), (cx+22, cy+19)]
        ]
        for leg in legs:
            for j in range(len(leg)-1):
                p1, p2 = leg[j], leg[j+1]
                # High-voltage outer glow
                d.line([p1, p2], fill=VIO_BRT, width=3 if f in (1, 2) else 2)
                # Blinding white plasma core
                d.line([p1, p2], fill=WHITE, width=1)
                # Fork branching discharge
                if j == 2:
                    bx = (p1[0] + p2[0]) // 2 + (-3 if shift > 0 else 3)
                    by = (p1[1] + p2[1]) // 2 + 2
                    d.line([p1, (bx, by)], fill=VIO_HI, width=1)
                    put_safe(frame, bx, by, WHITE)
                    
        # Nanite ion spark discharges orbiting nexus
        for a in range(0, 360, 45):
            rad = math.radians(a + f * 30)
            sx = int(cx + math.cos(rad) * (11 + f * 2))
            sy = int(cy + math.sin(rad) * (11 + f * 2))
            d.rectangle([sx-1, sy-1, sx+1, sy+1], fill=VIO_HI)
            put_safe(frame, sx, sy, WHITE)
            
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
        
        # Dual high-velocity turbine hydro-jet streams behind diver (thrusting left)
        # Upper jet at cy-5, lower jet at cy+5
        for jy in (cy-5, cy+5):
            # Aerodynamic cavitation streak with gradient density
            d.line([(8, jy), (42, jy)], fill=CRYO_DRK, width=3)
            d.line([(12, jy), (40, jy)], fill=MINT_MID, width=2)
            d.line([(18, jy), (38, jy)], fill=WHITE, width=1)
            # Hydrodynamic swirl turbulence ripples
            for x_p in range(12, 42, 6):
                wob = int(math.sin(x_p * 0.5 + f * 1.5) * 2)
                put_safe(frame, x_p, jy + wob, STEEL_HI)
            # High-pressure frothing cavitation micro-bubbles
            bubbles = [
                (12 + f*3, jy-3), (22 - f*2, jy+3), (30 + f*2, jy-2),
                (36 - f, jy+2), (18 + f*2, jy+3), (26 + f*3, jy-3)
            ]
            for bx, by in bubbles:
                if 2 <= bx < fw-2 and 2 <= by < fh-2:
                    d.ellipse([bx-1, by-1, bx+1, by+1], fill=STEEL_HI)
                    put_safe(frame, bx, by, WHITE)
                    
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
            # Frame 0: Biomechanical forcefield rupture - hexagonal shield plates cracking
            d.polygon([(cx, cy-18), (cx+16, cy-9), (cx+16, cy+9), (cx, cy+18), (cx-16, cy+9), (cx-16, cy-9)], outline=MINT_BRT, width=2)
            # Violent structural stress fractures across shield surface
            d.line([(cx-14, cy-10), (cx-4, cy-2), (cx+6, cy-8), (cx+14, cy-4)], fill=WHITE, width=2)
            d.line([(cx-12, cy+10), (cx+2, cy+4), (cx+14, cy+12)], fill=WHITE, width=2)
            d.line([(cx, cy-16), (cx, cy+16)], fill=STEEL_HI, width=1)
            # Impact pop nucleus
            d.ellipse([cx-4, cy-4, cx+4, cy+4], fill=WHITE)

        elif f == 1:
            # Frame 1: Shattering blowout - flying hexagonal shield shards & high-velocity water droplets
            # Collapsing bubble meniscus ring
            d.ellipse([cx-21, cy-21, cx+21, cy+21], outline=MINT_MID, width=2)
            # Flying hexagonal armor shards
            shards = [(-16, -14), (16, -14), (-16, 14), (16, 14), (0, -20), (0, 20)]
            for sx, sy in shards:
                px, py = cx + sx, cy + sy
                d.polygon([(px-2, py-1), (px+1, py-2), (px+3, py), (px, py+2)], fill=MINT_BRT)
                d.line([(px-1, py-1), (px+2, py)], fill=WHITE, width=1)
            # High-velocity hydrodynamic splash droplets
            for deg in range(15, 360, 30):
                rad = math.radians(deg)
                dx = int(cx + math.cos(rad) * 21)
                dy = int(cy + math.sin(rad) * 21)
                d.rectangle([dx-1, dy-1, dx+1, dy+1], fill=STEEL_HI)
                put_safe(frame, dx, dy, WHITE)

        elif f == 2:
            # Frame 2: Dispersing water droplet ring & fading shield plates
            for deg in range(0, 360, 24):
                rad = math.radians(deg)
                dx = int(cx + math.cos(rad) * 23)
                dy = int(cy + math.sin(rad) * 23)
                d.rectangle([dx-1, dy-1, dx+1, dy+1], fill=MINT_MID)
                put_safe(frame, dx, dy, STEEL_HI)
            # Fading shard chips
            for (sx, sy) in [(-19, -16), (19, -16), (-18, 18), (18, 18)]:
                put_safe(frame, cx+sx, cy+sy, WHITE)

        elif f == 3:
            # Frame 3: Dissolving meniscus bubbles settling in water
            for deg in range(10, 360, 40):
                rad = math.radians(deg)
                dx = int(cx + math.cos(rad) * 24)
                dy = int(cy + math.sin(rad) * 24)
                put_safe(frame, dx, dy, MINT_MID)
                
        frame = apply_ink_outline(frame)
        sheet.paste(frame, (ox, 0))
    return ensure_binary_alpha(sheet)

# -------------------------------------------------------------
# 11. DESPERADO SURGE: fx/fx_desperado_surge.png (48x48, 4f)
# -------------------------------------------------------------
def make_desperado_surge():
    fw, fh, n = 48, 48, 4
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cx, cy = 24, 24
    
    for f in range(n):
        frame = Image.new("RGBA", (fw, fh), TRANS)
        d = ImageDraw.Draw(frame)
        ox = f * fw
        
        # Visceral biometric adrenaline overdrive corona
        # Pulse phase drives expanding arterial heartbeats and telemetry waves
        r_pulse = 17 + (f % 2) * 3
        # Outer arterial thorn corona ring
        d.ellipse([cx-r_pulse, cy-r_pulse, cx+r_pulse, cy+r_pulse], outline=RUP_DRK, width=2)
        d.ellipse([cx-(r_pulse-2), cy-(r_pulse-2), cx+(r_pulse-2), cy+(r_pulse-2)], outline=RUP_BRT, width=1)
        
        # Sharp biometric EKG rhythm spike teeth along the perimeter
        for i, a in enumerate(range(0, 360, 30)):
            rad = math.radians(a + f * 15)
            # Longer spike on cardinal axes
            spk_len = 5 if i % 3 == 0 else 3
            x1 = int(cx + math.cos(rad) * (r_pulse - 1))
            y1 = int(cy + math.sin(rad) * (r_pulse - 1))
            x2 = int(cx + math.cos(rad) * (r_pulse + spk_len))
            y2 = int(cy + math.sin(rad) * (r_pulse + spk_len))
            d.line([(x1, y1), (x2, y2)], fill=RUP_BRT, width=2)
            d.line([(x1, y1), (x2, y2)], fill=RUP_HI, width=1)
            put_safe(frame, x2, y2, WHITE)
            
        # Inner secondary adrenaline telemetry ring
        d.ellipse([cx-10, cy-10, cx+10, cy+10], outline=RUP_MID, width=1)
        # 4 Cardinal adrenaline injector telemetry blips
        for (bx, by) in [(-11, 0), (11, 0), (0, -11), (0, 11)]:
            d.rectangle([cx+bx-1, cy+by-1, cx+bx+1, cy+by+1], fill=RUP_HI)
            put_safe(frame, cx+bx, cy+by, WHITE)
            
        frame = apply_ink_outline(frame)
        sheet.paste(frame, (ox, 0))
    return ensure_binary_alpha(sheet)

def main():
    generators = [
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
    
    for rel_path, gen_fn in generators:
        out_path = os.path.join(ROOT_ASSETS, rel_path)
        os.makedirs(os.path.dirname(out_path), exist_ok=True)
        img = gen_fn()
        img.save(out_path, "PNG")
        print(f"Generated upgraded master: {rel_path} ({img.size[0]}x{img.size[1]})")

if __name__ == "__main__":
    main()
