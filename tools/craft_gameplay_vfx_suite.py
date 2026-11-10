#!/usr/bin/env python3
"""
tools/craft_gameplay_vfx_suite.py
Crafts bespoke authentic 16-bit in-world combat VFX sprites for gameplay and movement modifying items:
1. Daisy Zapper:
   - fx/fx_daisy_zapper.png (48x32, 4 frames @ 15 fps, anchor [24, 16])
   - fx/fx_zapper_impact.png (32x32, 4 frames @ 18 fps, anchor [16, 16])
2. Needle Nose:
   - hero/shot_pierce.png (28x8, 2 frames @ 16 fps, anchor [14, 4])
   - fx/fx_pierce_burst.png (32x32, 4 frames @ 20 fps, anchor [16, 16])
3. Boing Bullets:
   - fx/fx_boing_bounce.png (32x32, 4 frames @ 20 fps, anchor [16, 16])
4. Smoldering Spit & Status Burn:
   - fx/fx_status_burn.png (32x32, 6 frames @ 12 fps, anchor [16, 26])
5. Frostbite Fang & Status Cryo:
   - fx/fx_status_freeze.png (32x32, 4 frames @ 8 fps, anchor [16, 16])
   - fx/fx_frost_shatter.png (48x48, 6 frames @ 14 fps, anchor [24, 24])
6. Barnacle Boots & Status Rupture:
   - fx/fx_status_rupture.png (32x32, 4 frames @ 10 fps, anchor [16, 16])
7. Pocket Boom:
   - fx/fx_pocket_boom.png (64x64, 6 frames @ 12 fps, anchor [32, 32])
8. Fountain Fangs:
   - fx/fx_blood_siphon.png (32x32, 6 frames @ 14 fps, anchor [16, 16])
9. Meltdown Core:
   - fx/fx_meltdown_burst.png (64x64, 6 frames @ 12 fps, anchor [32, 32])
10. Bloodlust Meter & Glass Cannon Heart:
   - fx/fx_bloodlust_aura.png (64x64, 4 frames @ 12 fps, anchor [32, 32])
   - fx/fx_glass_shimmer.png (48x48, 4 frames @ 8 fps, anchor [24, 24])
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
    """Enforces 1px comic ink contour around any opaque pixel, strictly binary alpha."""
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

def draw_thick_line(draw, x0, y0, x1, y1, color, thickness=1):
    draw.line([(x0, y0), (x1, y1)], fill=color, width=thickness)

# -------------------------------------------------------------
# 1. DAISY ZAPPER: fx/fx_daisy_zapper.png (48x32, 4f)
# -------------------------------------------------------------
def make_daisy_zapper():
    fw, fh, n = 48, 32, 4
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    
    # 4 animation stages:
    # f0: Pre-charge leader path with violet ionization nodes
    # f1: Violent discharge: thick lightning bolt with branching arcs
    # f2: Secondary recoil crackle and breaking discharge
    # f3: Residual nanite ion motes
    pts_f0 = [(3, 16), (12, 13), (20, 18), (30, 14), (38, 19), (45, 16)]
    pts_f1 = [(2, 16), (9, 11), (17, 21), (25, 10), (33, 22), (41, 13), (46, 16)]
    pts_f2 = [(3, 16), (11, 14), (18, 19), (26, 12), (35, 20), (44, 16)]
    
    for f in range(n):
        frame = Image.new("RGBA", (fw, fh), TRANS)
        d = ImageDraw.Draw(frame)
        ox = f * fw
        
        if f == 0:
            # Thin leader
            for i in range(len(pts_f0)-1):
                d.line([pts_f0[i], pts_f0[i+1]], fill=VIO_MID, width=1)
            # Leader nodes
            for pt in pts_f0:
                d.rectangle([pt[0]-1, pt[1]-1, pt[0]+1, pt[1]+1], fill=VIO_BRT)
                frame.putpixel(pt, WHITE)
        elif f == 1:
            # Main thick bolt
            for i in range(len(pts_f1)-1):
                d.line([pts_f1[i], pts_f1[i+1]], fill=VIO_BRT, width=3)
            for i in range(len(pts_f1)-1):
                d.line([pts_f1[i], pts_f1[i+1]], fill=WHITE, width=1)
            # Branching secondary arcs
            branches = [
                ((17, 21), (14, 27), (10, 28)),
                ((25, 10), (28, 4), (32, 3)),
                ((33, 22), (37, 26), (41, 26)),
                ((9, 11), (7, 6), (5, 5)),
            ]
            for b in branches:
                for i in range(len(b)-1):
                    d.line([b[i], b[i+1]], fill=VIO_MID, width=1)
                    d.rectangle([b[i][0]-1, b[i][1]-1, b[i][0]+1, b[i][1]+1], fill=VIO_BRT)
                    frame.putpixel(b[-1], WHITE)
        elif f == 2:
            # Breaking discharge
            for i in range(len(pts_f2)-1):
                if i % 2 == 0:
                    d.line([pts_f2[i], pts_f2[i+1]], fill=VIO_BRT, width=2)
                    d.line([pts_f2[i], pts_f2[i+1]], fill=WHITE, width=1)
                else:
                    d.line([pts_f2[i], pts_f2[i+1]], fill=VIO_MID, width=1)
            # Detached sparks
            sparks = [(12, 8), (22, 25), (31, 7), (39, 24), (20, 11), (28, 22)]
            for sx, sy in sparks:
                d.rectangle([sx, sy, sx+1, sy+1], fill=VIO_BRT)
                frame.putpixel((sx, sy), WHITE)
        elif f == 3:
            # Residual motes
            motes = [(7, 15), (16, 12), (24, 18), (32, 13), (40, 17), (21, 23), (35, 8)]
            for mx, my in motes:
                frame.putpixel((mx, my), VIO_BRT)
                frame.putpixel((mx+1, my), VIO_MID)
                
        frame = apply_ink_outline(frame)
        sheet.paste(frame, (ox, 0))
        
    return ensure_binary_alpha(sheet)

# -------------------------------------------------------------
# 2. ZAPPER IMPACT: fx/fx_zapper_impact.png (32x32, 4f)
# -------------------------------------------------------------
def make_zapper_impact():
    fw, fh, n = 32, 32, 4
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cx, cy = 16, 16
    
    for f in range(n):
        frame = Image.new("RGBA", (fw, fh), TRANS)
        d = ImageDraw.Draw(frame)
        ox = f * fw
        
        if f == 0:
            # Intense diamond core with 4 corona needles
            d.polygon([(cx, cy-4), (cx+4, cy), (cx, cy+4), (cx-4, cy)], fill=VIO_BRT)
            d.polygon([(cx, cy-2), (cx+2, cy), (cx, cy+2), (cx-2, cy)], fill=WHITE)
            # Needles
            for dx, dy in [(0, -7), (0, 7), (-7, 0), (7, 0)]:
                d.line([(cx, cy), (cx+dx, cy+dy)], fill=VIO_BRT, width=1)
        elif f == 1:
            # 8-pointed starburst detonation
            # Outer violet spikes
            spikes = [(0, -11), (0, 11), (-11, 0), (11, 0), (-7, -7), (7, -7), (-7, 7), (7, 7)]
            for dx, dy in spikes:
                d.line([(cx, cy), (cx+dx, cy+dy)], fill=VIO_MID, width=2)
                d.line([(cx, cy), (cx+dx, cy+dy)], fill=VIO_BRT, width=1)
            # Diamond center
            d.polygon([(cx, cy-6), (cx+6, cy), (cx, cy+6), (cx-6, cy)], fill=VIO_BRT)
            d.polygon([(cx, cy-3), (cx+3, cy), (cx, cy+3), (cx-3, cy)], fill=WHITE)
        elif f == 2:
            # Expanding shock ring & 6 flying sparklets
            r = 9
            for deg in range(0, 360, 20):
                rad = math.radians(deg)
                px = int(cx + math.cos(rad) * r)
                py = int(cy + math.sin(rad) * r)
                d.rectangle([px, py, px+1, py+1], fill=VIO_MID)
            sparks = [(cx-10, cy-6), (cx+10, cy-6), (cx-11, cy+5), (cx+11, cy+5), (cx, cy-12), (cx, cy+12)]
            for sx, sy in sparks:
                d.rectangle([sx-1, sy-1, sx+1, sy+1], fill=VIO_BRT)
                frame.putpixel((sx, sy), WHITE)
        elif f == 3:
            # Dissipating motes at perimeter
            motes = [(cx-12, cy-8), (cx+12, cy-8), (cx-13, cy+6), (cx+13, cy+6), (cx, cy-14), (cx, cy+14)]
            for mx, my in motes:
                frame.putpixel((mx, my), VIO_BRT)
                frame.putpixel((mx+1, my), VIO_MID)
                
        frame = apply_ink_outline(frame)
        sheet.paste(frame, (ox, 0))
        
    return ensure_binary_alpha(sheet)

# -------------------------------------------------------------
# 3. SHOT PIERCE: hero/shot_pierce.png (28x8, 2f)
# -------------------------------------------------------------
def make_shot_pierce():
    fw, fh, n = 28, 8, 2
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    
    for f in range(n):
        frame = Image.new("RGBA", (fw, fh), TRANS)
        d = ImageDraw.Draw(frame)
        ox = f * fw
        cy = 4
        
        # Cavitation wake (x: 2 to 10)
        wake_col = MINT_MID if f == 0 else MINT_BRT
        d.line([(2, cy), (10, cy)], fill=wake_col, width=2)
        d.line([(4, cy-1), (8, cy-1)], fill=MINT_MID, width=1)
        d.line([(4, cy+1), (8, cy+1)], fill=MINT_MID, width=1)
        
        # Stabilizer fins (x: 10, y: 1 to 7)
        d.line([(10, 1), (12, 3)], fill=STEEL_MID, width=1)
        d.line([(10, 7), (12, 5)], fill=STEEL_MID, width=1)
        
        # Dart body (x: 11 to 21, y: 3 to 5)
        d.rectangle([11, cy-1, 21, cy+1], fill=STEEL_DRK)
        d.rectangle([12, cy, 20, cy], fill=STEEL_LGT)
        # Bronze ring
        d.rectangle([15, cy-1, 16, cy+1], fill=BRASS_MID)
        frame.putpixel((15, cy), BRASS_HI)
        
        # Needle point (x: 22 to 26)
        d.polygon([(22, cy-1), (26, cy), (22, cy+1)], fill=MINT_BRT)
        frame.putpixel((24, cy), WHITE)
        frame.putpixel((25, cy), WHITE)
        
        if f == 1:
            # Kinetic discharge tip spark
            d.line([(26, cy), (27, cy)], fill=WHITE, width=1)
            frame.putpixel((26, cy-1), MINT_HI)
            frame.putpixel((26, cy+1), MINT_HI)
            
        frame = apply_ink_outline(frame)
        sheet.paste(frame, (ox, 0))
        
    return ensure_binary_alpha(sheet)

# -------------------------------------------------------------
# 4. PIERCE BURST: fx/fx_pierce_burst.png (32x32, 4f)
# -------------------------------------------------------------
def make_pierce_burst():
    fw, fh, n = 32, 32, 4
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cx, cy = 16, 16
    
    for f in range(n):
        frame = Image.new("RGBA", (fw, fh), TRANS)
        d = ImageDraw.Draw(frame)
        ox = f * fw
        
        if f == 0:
            # Conical jet penetration flash along right vector
            d.polygon([(cx-4, cy-2), (cx+8, cy-5), (cx+12, cy), (cx+8, cy+5), (cx-4, cy+2)], fill=MINT_MID)
            d.polygon([(cx-2, cy-1), (cx+6, cy-2), (cx+9, cy), (cx+6, cy+2), (cx-2, cy+1)], fill=MINT_BRT)
            d.rectangle([cx-1, cy-1, cx+3, cy+1], fill=WHITE)
        elif f == 1:
            # Transverse rupture ring & 4 spalls
            d.ellipse([cx-8, cy-11, cx+8, cy+11], outline=MINT_BRT, width=2)
            d.ellipse([cx-4, cy-6, cx+4, cy+6], fill=WHITE)
            # Flying steel spalls
            spalls = [(cx+10, cy-9), (cx+11, cy+8), (cx-9, cy-8), (cx-8, cy+9)]
            for sx, sy in spalls:
                d.rectangle([sx-1, sy-1, sx+1, sy+1], fill=STEEL_MID)
                frame.putpixel((sx, sy), STEEL_HI)
        elif f == 2:
            # Expanding shock collar & cavitation bubbles
            d.ellipse([cx-12, cy-13, cx+12, cy+13], outline=MINT_MID, width=1)
            spalls = [(cx+13, cy-11), (cx+14, cy+11), (cx-12, cy-11), (cx-11, cy+12)]
            for sx, sy in spalls:
                frame.putpixel((sx, sy), STEEL_DRK)
            bubbles = [(cx-5, cy-4), (cx+6, cy-5), (cx+4, cy+6), (cx-4, cy+5)]
            for bx, by in bubbles:
                d.rectangle([bx, by, bx+1, by+1], fill=STEEL_HI)
        elif f == 3:
            # Dissipating ring fragments
            for deg in (30, 90, 150, 210, 270, 330):
                rad = math.radians(deg)
                px = int(cx + math.cos(rad) * 14)
                py = int(cy + math.sin(rad) * 14)
                d.rectangle([px, py, px+1, py+1], fill=MINT_MID)
                
        frame = apply_ink_outline(frame)
        sheet.paste(frame, (ox, 0))
        
    return ensure_binary_alpha(sheet)

# -------------------------------------------------------------
# 5. BOING BOUNCE: fx/fx_boing_bounce.png (32x32, 4f)
# -------------------------------------------------------------
def make_boing_bounce():
    fw, fh, n = 32, 32, 4
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cx, cy = 16, 16
    
    for f in range(n):
        frame = Image.new("RGBA", (fw, fh), TRANS)
        d = ImageDraw.Draw(frame)
        ox = f * fw
        
        if f == 0:
            # Kinetic flattened compression disc against surface
            d.ellipse([cx-10, cy-5, cx+10, cy+5], fill=BRASS_MID)
            d.ellipse([cx-6, cy-3, cx+6, cy+3], fill=BRASS_HI)
            d.rectangle([cx-3, cy-1, cx+3, cy+1], fill=WHITE)
        elif f == 1:
            # Rebound semicircle shockwave with 5 radial kinetic sparks
            d.arc([cx-11, cy-11, cx+11, cy+11], start=180, end=360, fill=BRASS_HI, width=2)
            d.arc([cx-6, cy-6, cx+6, cy+6], start=180, end=360, fill=WHITE, width=2)
            sparks = [(-11, -8), (-6, -12), (0, -14), (6, -12), (11, -8)]
            for dx, dy in sparks:
                d.rectangle([cx+dx-1, cy+dy-1, cx+dx+1, cy+dy+1], fill=BRASS_MID)
                frame.putpixel((cx+dx, cy+dy), WHITE)
        elif f == 2:
            # Expanding shock arc & dispersing sparks
            d.arc([cx-14, cy-14, cx+14, cy+14], start=190, end=350, fill=BRASS_MID, width=1)
            sparks = [(-13, -11), (-8, -15), (0, -16), (8, -15), (13, -11)]
            for dx, dy in sparks:
                frame.putpixel((cx+dx, cy+dy), BRASS_HI)
        elif f == 3:
            # Faint ring dots
            for dx, dy in [(-12, -12), (-5, -15), (5, -15), (12, -12)]:
                frame.putpixel((cx+dx, cy+dy), BRASS_DRK)
                
        frame = apply_ink_outline(frame)
        sheet.paste(frame, (ox, 0))
        
    return ensure_binary_alpha(sheet)

# -------------------------------------------------------------
# 6. STATUS BURN: fx/fx_status_burn.png (32x32, 6f looping)
# -------------------------------------------------------------
def make_status_burn():
    fw, fh, n = 32, 32, 6
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cx, cy = 16, 26  # Base anchor near bottom
    
    # 3 animated tongues of licking plasma flame: left, center, right
    for f in range(n):
        frame = Image.new("RGBA", (fw, fh), TRANS)
        d = ImageDraw.Draw(frame)
        ox = f * fw
        
        # Center tongue height (18 to 24px)
        h_mid = int(20 + 3 * math.sin(f * math.pi / 3))
        # Left tongue height (10 to 14px)
        h_lft = int(12 + 3 * math.sin(f * math.pi / 3 + 1.8))
        # Right tongue height (11 to 15px)
        h_rgt = int(13 + 3 * math.sin(f * math.pi / 3 + 3.6))
        
        lean_m = int(1.5 * math.cos(f * math.pi / 3))
        lean_l = int(1.5 * math.cos(f * math.pi / 3 + 1.2))
        lean_r = int(1.5 * math.cos(f * math.pi / 3 + 2.4))
        
        # Outer plasma silhouette
        # Left tongue
        d.polygon([(cx-8, cy), (cx-5+lean_l, cy-h_lft), (cx-2, cy-4)], fill=PLA_MID)
        # Right tongue
        d.polygon([(cx+2, cy-4), (cx+5+lean_r, cy-h_rgt), (cx+8, cy)], fill=PLA_MID)
        # Center tongue
        d.polygon([(cx-5, cy), (cx+lean_m, cy-h_mid), (cx+5, cy)], fill=PLA_BRT)
        
        # Inner hot core
        d.polygon([(cx-3, cy), (cx+lean_m*0.6, cy-int(h_mid*0.65)), (cx+3, cy)], fill=PLA_HI)
        d.polygon([(cx-1, cy), (cx+lean_m*0.3, cy-int(h_mid*0.35)), (cx+1, cy)], fill=WHITE)
        
        # Floating ember sparks detaching and rising
        ember_y = cy - h_mid - int((f % 3) * 3)
        ember_x = cx + int(3 * math.sin(f * 2.0))
        if 2 <= ember_y < cy:
            d.rectangle([ember_x, ember_y, ember_x+1, ember_y+1], fill=PLA_HI)
            frame.putpixel((ember_x, ember_y), WHITE)
            
        frame = apply_ink_outline(frame)
        sheet.paste(frame, (ox, 0))
        
    return ensure_binary_alpha(sheet)

# -------------------------------------------------------------
# 7. STATUS FREEZE: fx/fx_status_freeze.png (32x32, 4f looping)
# -------------------------------------------------------------
def make_status_freeze():
    fw, fh, n = 32, 32, 4
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cx, cy = 16, 16
    
    # 4 sharp cryo crystal clusters surrounding target
    # Top, bottom-left, right, bottom-right
    for f in range(n):
        frame = Image.new("RGBA", (fw, fh), TRANS)
        d = ImageDraw.Draw(frame)
        ox = f * fw
        
        # Crystal 1: Top spike
        d.polygon([(cx-4, cy-8), (cx, cy-15), (cx+4, cy-8), (cx, cy-5)], fill=CRYO_MID)
        d.polygon([(cx-2, cy-8), (cx, cy-14), (cx+1, cy-8), (cx, cy-6)], fill=CRYO_BRT)
        frame.putpixel((cx, cy-12), WHITE)
        
        # Crystal 2: Left crystal
        d.polygon([(cx-8, cy-3), (cx-15, cy), (cx-8, cy+4), (cx-6, cy)], fill=CRYO_DRK)
        d.polygon([(cx-8, cy-2), (cx-14, cy), (cx-8, cy+2)], fill=CRYO_BRT)
        frame.putpixel((cx-12, cy), WHITE)
        
        # Crystal 3: Right crystal
        d.polygon([(cx+7, cy-4), (cx+14, cy-2), (cx+8, cy+5), (cx+5, cy)], fill=CRYO_MID)
        d.polygon([(cx+7, cy-2), (cx+13, cy-2), (cx+7, cy+3)], fill=CRYO_BRT)
        frame.putpixel((cx+11, cy-2), WHITE)
        
        # Crystal 4: Bottom-left wedge
        d.polygon([(cx-6, cy+7), (cx-2, cy+14), (cx+3, cy+8), (cx, cy+5)], fill=CRYO_DRK)
        d.polygon([(cx-4, cy+8), (cx-2, cy+13), (cx+1, cy+8)], fill=CRYO_MID)
        frame.putpixel((cx-2, cy+11), CRYO_BRT)
        
        # Shifting facet glint across frames
        glints = [(cx, cy-13), (cx-13, cy), (cx+12, cy-2), (cx-2, cy+12)]
        gx, gy = glints[f % 4]
        d.rectangle([gx-1, gy-1, gx+1, gy+1], fill=CRYO_BRT)
        frame.putpixel((gx, gy), WHITE)
        
        frame = apply_ink_outline(frame)
        sheet.paste(frame, (ox, 0))
        
    return ensure_binary_alpha(sheet)

# -------------------------------------------------------------
# 8. FROST SHATTER: fx/fx_frost_shatter.png (48x48, 6f)
# -------------------------------------------------------------
def make_frost_shatter():
    fw, fh, n = 48, 48, 6
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cx, cy = 24, 24
    
    for f in range(n):
        frame = Image.new("RGBA", (fw, fh), TRANS)
        d = ImageDraw.Draw(frame)
        ox = f * fw
        
        if f == 0:
            # Flash freeze core with fracture veins
            d.ellipse([cx-10, cy-10, cx+10, cy+10], fill=CRYO_MID)
            d.ellipse([cx-6, cy-6, cx+6, cy+6], fill=CRYO_BRT)
            d.polygon([(cx, cy-5), (cx+5, cy), (cx, cy+5), (cx-5, cy)], fill=WHITE)
            # Internal cracks
            d.line([(cx-8, cy-8), (cx+8, cy+8)], fill=WHITE, width=1)
            d.line([(cx-7, cy+7), (cx+7, cy-7)], fill=WHITE, width=1)
        elif f == 1:
            # Detonation: 8 sharp ice shards bursting outward
            d.ellipse([cx-7, cy-7, cx+7, cy+7], fill=WHITE)
            shards = [
                (0, -9), (6, -7), (9, 0), (7, 6),
                (0, 9), (-7, 6), (-9, 0), (-6, -7)
            ]
            for sx, sy in shards:
                d.polygon([(cx+sx, cy+sy-2), (cx+sx+3, cy+sy), (cx+sx, cy+sy+2), (cx+sx-3, cy+sy)], fill=CRYO_BRT)
                frame.putpixel((cx+sx, cy+sy), WHITE)
        elif f == 2:
            # Shards expanding to r=15-18, spinning, frost mist
            shards = [
                (0, -16), (12, -12), (16, 0), (12, 12),
                (0, 16), (-12, 12), (-16, 0), (-12, -12)
            ]
            for sx, sy in shards:
                d.polygon([(cx+sx, cy+sy-2), (cx+sx+2, cy+sy), (cx+sx, cy+sy+2), (cx+sx-2, cy+sy)], fill=CRYO_MID)
                frame.putpixel((cx+sx, cy+sy), CRYO_BRT)
            # Center vapor cloud
            for r in (5, 9):
                d.ellipse([cx-r, cy-r, cx+r, cy+r], outline=CRYO_BRT, width=1)
        elif f == 3:
            # Shards tumbling at r=20-22
            shards = [
                (0, -21), (15, -15), (21, 0), (15, 15),
                (0, 21), (-15, 15), (-21, 0), (-15, -15)
            ]
            for sx, sy in shards:
                d.rectangle([cx+sx-1, cy+sy-1, cx+sx+1, cy+sy+1], fill=CRYO_MID)
                frame.putpixel((cx+sx, cy+sy), CRYO_HI)
        elif f == 4:
            # Shards breaking into fine ice dust
            for deg in range(15, 360, 45):
                rad = math.radians(deg)
                px = int(cx + math.cos(rad) * 22)
                py = int(cy + math.sin(rad) * 22)
                d.rectangle([px, py, px+1, py+1], fill=CRYO_DRK)
        elif f == 5:
            # Lingering cryo vapor wisps
            for deg in (45, 135, 225, 315):
                rad = math.radians(deg)
                px = int(cx + math.cos(rad) * 21)
                py = int(cy + math.sin(rad) * 21)
                frame.putpixel((px, py), CRYO_MID)
                
        frame = apply_ink_outline(frame)
        sheet.paste(frame, (ox, 0))
        
    return ensure_binary_alpha(sheet)

# -------------------------------------------------------------
# 9. STATUS RUPTURE: fx/fx_status_rupture.png (32x32, 4f looping)
# -------------------------------------------------------------
def make_status_rupture():
    fw, fh, n = 32, 32, 4
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cx, cy = 16, 16
    
    # Arterial structural fissure tear with bleeding cavitation bubbles
    pts = [(8, 8), (12, 11), (15, 17), (20, 20), (24, 25)]
    
    for f in range(n):
        frame = Image.new("RGBA", (fw, fh), TRANS)
        d = ImageDraw.Draw(frame)
        ox = f * fw
        
        # Fissure width pulses: f0=1, f1=3, f2=4, f3=2
        w_main = [1, 3, 4, 2][f]
        col_main = [RUP_DRK, RUP_MID, RUP_BRT, RUP_MID][f]
        col_core = [RUP_MID, RUP_BRT, RUP_HI, RUP_BRT][f]
        
        for i in range(len(pts)-1):
            d.line([pts[i], pts[i+1]], fill=col_main, width=w_main)
            if w_main >= 3:
                d.line([pts[i], pts[i+1]], fill=col_core, width=1)
                
        # Lateral tearing fractures
        d.line([(12, 11), (8, 14)], fill=RUP_MID, width=1)
        d.line([(20, 20), (25, 17)], fill=RUP_MID, width=1)
        
        # Cavitation bleed droplets pulsing outward
        if f == 1 or f == 2:
            droplets = [(16, 13), (19, 15), (13, 21), (22, 23)]
            for dx, dy in droplets:
                d.rectangle([dx-1, dy-1, dx+1, dy+1], fill=RUP_BRT)
                frame.putpixel((dx, dy), RUP_HI)
                
        frame = apply_ink_outline(frame)
        sheet.paste(frame, (ox, 0))
        
    return ensure_binary_alpha(sheet)

# -------------------------------------------------------------
# 10. POCKET BOOM: fx/fx_pocket_boom.png (64x64, 6f)
# -------------------------------------------------------------
def make_pocket_boom():
    fw, fh, n = 64, 64, 6
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cx, cy = 32, 32
    
    for f in range(n):
        frame = Image.new("RGBA", (fw, fh), TRANS)
        d = ImageDraw.Draw(frame)
        ox = f * fw
        
        if f == 0:
            # Ignition core fireball
            d.ellipse([cx-9, cy-9, cx+9, cy+9], fill=PLA_MID)
            d.ellipse([cx-6, cy-6, cx+6, cy+6], fill=PLA_HI)
            d.ellipse([cx-3, cy-3, cx+3, cy+3], fill=WHITE)
        elif f == 1:
            # Massive explosive blast & shock collar & 8 flying shrapnel chunks
            d.ellipse([cx-17, cy-17, cx+17, cy+17], fill=PLA_DRK)
            d.ellipse([cx-13, cy-13, cx+13, cy+13], fill=PLA_MID)
            d.ellipse([cx-9, cy-9, cx+9, cy+9], fill=PLA_HI)
            d.ellipse([cx-5, cy-5, cx+5, cy+5], fill=WHITE)
            # Shock ring
            d.ellipse([cx-22, cy-22, cx+22, cy+22], outline=BRASS_HI, width=2)
            # High-velocity iron shrapnel
            shrapnel = [(cx-23, cy-12), (cx+22, cy-14), (cx-21, cy+18), (cx+20, cy+19), (cx, cy-24), (cx, cy+24)]
            for sx, sy in shrapnel:
                d.rectangle([sx-1, sy-1, sx+1, sy+1], fill=STEEL_MID)
                frame.putpixel((sx, sy), STEEL_HI)
        elif f == 2:
            # Peak blast: billowing plasma fireball lobes
            d.ellipse([cx-23, cy-23, cx+23, cy+23], fill=PLA_DRK)
            # Lobes
            for ox_l, oy_l in [(-10, -8), (11, -7), (-8, 11), (9, 9)]:
                d.ellipse([cx+ox_l-12, cy+oy_l-12, cx+ox_l+12, cy+oy_l+12], fill=PLA_MID)
            d.ellipse([cx-11, cy-11, cx+11, cy+11], fill=PLA_HI)
            # Shock ring expands
            d.ellipse([cx-28, cy-28, cx+28, cy+28], outline=BRASS_MID, width=1)
            # Shrapnel further out
            shrapnel = [(cx-28, cy-15), (cx+27, cy-17), (cx-26, cy+22), (cx+25, cy+23)]
            for sx, sy in shrapnel:
                d.rectangle([sx-1, sy-1, sx+1, sy+1], fill=STEEL_DRK)
        elif f == 3:
            # Collapsing fire into dense smoke clouds
            for ox_l, oy_l in [(-12, -9), (12, -8), (-9, 12), (10, 10)]:
                d.ellipse([cx+ox_l-10, cy+oy_l-10, cx+ox_l+10, cy+oy_l+10], fill=DUST_DRK)
            d.ellipse([cx-14, cy-14, cx+14, cy+14], fill=PLA_DRK)
            d.ellipse([cx-7, cy-7, cx+7, cy+7], fill=PLA_MID)
        elif f == 4:
            # Dispersing smoke puffs
            for ox_l, oy_l in [(-14, -11), (14, -10), (-11, 14), (12, 12)]:
                d.ellipse([cx+ox_l-8, cy+oy_l-8, cx+ox_l+8, cy+oy_l+8], outline=DUST_MID, width=2)
            d.ellipse([cx-8, cy-8, cx+8, cy+8], fill=DUST_DRK)
        elif f == 5:
            # Residual wisps
            for deg in (0, 72, 144, 216, 288):
                rad = math.radians(deg)
                px = int(cx + math.cos(rad) * 18)
                py = int(cy + math.sin(rad) * 18)
                d.rectangle([px-1, py-1, px+1, py+1], fill=DUST_MID)
                
        frame = apply_ink_outline(frame)
        sheet.paste(frame, (ox, 0))
        
    return ensure_binary_alpha(sheet)

# -------------------------------------------------------------
# 11. BLOOD SIPHON: fx/fx_blood_siphon.png (32x32, 6f looping)
# -------------------------------------------------------------
def make_blood_siphon():
    fw, fh, n = 32, 32, 6
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cx, cy = 16, 16
    
    # Fluid teardrop vitality spirit orb with undulating tail
    for f in range(n):
        frame = Image.new("RGBA", (fw, fh), TRANS)
        d = ImageDraw.Draw(frame)
        ox = f * fw
        
        ang = f * (2 * math.pi / n)
        # Orb center wobbles slightly
        ox_c = int(cx + 2 * math.cos(ang))
        oy_c = int(cy + 2 * math.sin(ang))
        
        # Swirling spirit tail segments
        t1_x = int(ox_c - 6 * math.cos(ang - 0.5))
        t1_y = int(oy_c - 6 * math.sin(ang - 0.5))
        t2_x = int(ox_c - 11 * math.cos(ang - 1.0))
        t2_y = int(oy_c - 11 * math.sin(ang - 1.0))
        t3_x = int(ox_c - 15 * math.cos(ang - 1.5))
        t3_y = int(oy_c - 15 * math.sin(ang - 1.5))
        
        # Tail
        d.ellipse([t3_x-1, t3_y-1, t3_x+1, t3_y+1], fill=RUP_DRK)
        d.ellipse([t2_x-2, t2_y-2, t2_x+2, t2_y+2], fill=RUP_MID)
        d.ellipse([t1_x-3, t1_y-3, t1_x+3, t1_y+3], fill=RUP_BRT)
        
        # Orb head
        d.ellipse([ox_c-5, oy_c-5, ox_c+5, oy_c+5], fill=RUP_MID)
        d.ellipse([ox_c-3, oy_c-3, ox_c+3, oy_c+3], fill=RUP_BRT)
        d.polygon([(ox_c, oy_c-2), (ox_c+2, oy_c), (ox_c, oy_c+2), (ox_c-2, oy_c)], fill=RUP_HI)
        frame.putpixel((ox_c, oy_c), WHITE)
        
        frame = apply_ink_outline(frame)
        sheet.paste(frame, (ox, 0))
        
    return ensure_binary_alpha(sheet)

# -------------------------------------------------------------
# 12. MELTDOWN BURST: fx/fx_meltdown_burst.png (64x64, 6f)
# -------------------------------------------------------------
def make_meltdown_burst():
    fw, fh, n = 64, 64, 6
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cx, cy = 32, 32
    
    for f in range(n):
        frame = Image.new("RGBA", (fw, fh), TRANS)
        d = ImageDraw.Draw(frame)
        ox = f * fw
        
        if f == 0:
            # Prompt criticality flash
            d.ellipse([cx-8, cy-8, cx+8, cy+8], fill=RAD_MID)
            d.ellipse([cx-5, cy-5, cx+5, cy+5], fill=RAD_BRT)
            d.polygon([(cx, cy-4), (cx+4, cy), (cx, cy+4), (cx-4, cy)], fill=WHITE)
            for dx, dy in [(0, -11), (0, 11), (-11, 0), (11, 0)]:
                d.line([(cx, cy), (cx+dx, cy+dy)], fill=RAD_BRT, width=1)
        elif f == 1:
            # Violent supercritical emerald detonation
            d.ellipse([cx-16, cy-16, cx+16, cy+16], fill=RAD_DRK)
            d.ellipse([cx-12, cy-12, cx+12, cy+12], fill=RAD_MID)
            d.ellipse([cx-8, cy-8, cx+8, cy+8], fill=RAD_BRT)
            d.ellipse([cx-4, cy-4, cx+4, cy+4], fill=WHITE)
            # Emerald shockwave ring
            d.ellipse([cx-21, cy-21, cx+21, cy+21], outline=RAD_BRT, width=2)
            # Boiling isotope tendrils
            for deg in (30, 90, 150, 210, 270, 330):
                rad = math.radians(deg)
                px = int(cx + math.cos(rad) * 23)
                py = int(cy + math.sin(rad) * 23)
                d.rectangle([px-1, py-1, px+1, py+1], fill=RAD_HI)
        elif f == 2:
            # Giant expanding ionization ring
            d.ellipse([cx-27, cy-27, cx+27, cy+27], outline=RAD_BRT, width=2)
            for ox_l, oy_l in [(-11, -9), (11, -9), (-9, 11), (10, 10)]:
                d.ellipse([cx+ox_l-10, cy+oy_l-10, cx+ox_l+10, cy+oy_l+10], fill=RAD_DRK)
            d.ellipse([cx-10, cy-10, cx+10, cy+10], fill=RAD_MID)
        elif f == 3:
            # Ring breaking into ionizing sparks
            d.ellipse([cx-30, cy-30, cx+30, cy+30], outline=RAD_MID, width=1)
            for deg in range(0, 360, 30):
                rad = math.radians(deg)
                px = int(cx + math.cos(rad) * 29)
                py = int(cy + math.sin(rad) * 29)
                frame.putpixel((px, py), RAD_BRT)
        elif f == 4:
            # Toxic radioactive fallout clouds
            for ox_l, oy_l in [(-13, -11), (13, -11), (-11, 13), (12, 12)]:
                d.ellipse([cx+ox_l-7, cy+oy_l-7, cx+ox_l+7, cy+oy_l+7], fill=RAD_DEEP)
        elif f == 5:
            # Dissolving ionization haze
            for deg in (45, 135, 225, 315):
                rad = math.radians(deg)
                px = int(cx + math.cos(rad) * 20)
                py = int(cy + math.sin(rad) * 20)
                d.rectangle([px, py, px+1, py+1], fill=RAD_DRK)
                
        frame = apply_ink_outline(frame)
        sheet.paste(frame, (ox, 0))
        
    return ensure_binary_alpha(sheet)

# -------------------------------------------------------------
# 13. BLOODLUST AURA: fx/fx_bloodlust_aura.png (64x64, 4f looping)
# -------------------------------------------------------------
def make_bloodlust_aura():
    fw, fh, n = 64, 64, 4
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cx, cy = 32, 32
    
    # Pulsing abyssal berserker corona around player
    radii = [19, 23, 21, 18]
    
    for f in range(n):
        frame = Image.new("RGBA", (fw, fh), TRANS)
        d = ImageDraw.Draw(frame)
        ox = f * fw
        
        r = radii[f]
        spin = f * (math.pi / 8)
        
        # 4 interlocking curved crescent thorns
        for i in range(4):
            a_base = i * (math.pi / 2) + spin
            pts = []
            for step in range(8):
                t = a_base + step * (math.pi / 14)
                cr = r + int(4 * math.sin(step * math.pi / 7))
                pts.append((int(cx + math.cos(t) * cr), int(cy + math.sin(t) * cr)))
            for j in range(len(pts)-1):
                d.line([pts[j], pts[j+1]], fill=RUP_MID, width=2)
                d.line([pts[j], pts[j+1]], fill=RUP_BRT if f == 1 else RUP_MID, width=1)
                
        # Pulsing inner crimson halo
        d.ellipse([cx-r+3, cy-r+3, cx+r-3, cy+r-3], outline=RUP_DRK, width=1)
        
        # Sharp external thorns at crests
        for i in range(4):
            a = i * (math.pi / 2) + spin + (math.pi / 4)
            tx = int(cx + math.cos(a) * (r + 5))
            ty = int(cy + math.sin(a) * (r + 5))
            d.polygon([(tx-2, ty), (tx, ty-3), (tx+2, ty), (tx, ty+3)], fill=RUP_BRT)
            frame.putpixel((tx, ty), RUP_HI)
            
        frame = apply_ink_outline(frame)
        sheet.paste(frame, (ox, 0))
        
    return ensure_binary_alpha(sheet)

# -------------------------------------------------------------
# 14. GLASS SHIMMER: fx/fx_glass_shimmer.png (48x48, 4f looping)
# -------------------------------------------------------------
def make_glass_shimmer():
    fw, fh, n = 48, 48, 4
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cx, cy = 24, 24
    
    # 4 rotating crystal diamond lens glints under diver
    rotations = [0, math.pi / 8, math.pi / 4, 3 * math.pi / 8]
    
    for f in range(n):
        frame = Image.new("RGBA", (fw, fh), TRANS)
        d = ImageDraw.Draw(frame)
        ox = f * fw
        
        rot = rotations[f]
        r_orbit = 16
        
        # 4 diamond glints at cardinal/diagonal offsets
        for i in range(4):
            a = i * (math.pi / 2) + rot
            gx = int(cx + math.cos(a) * r_orbit)
            gy = int(cy + math.sin(a) * r_orbit)
            
            # Sharp 4-pointed cross star
            d.line([(gx-5, gy), (gx+5, gy)], fill=MINT_HI, width=1)
            d.line([(gx, gy-5), (gx, gy+5)], fill=MINT_HI, width=1)
            d.polygon([(gx-2, gy), (gx, gy-2), (gx+2, gy), (gx, gy+2)], fill=WHITE)
            
        # Subtle central diamond ring
        d.ellipse([cx-12, cy-12, cx+12, cy+12], outline=MINT_MID, width=1)
        
        frame = apply_ink_outline(frame)
        sheet.paste(frame, (ox, 0))
        
    return ensure_binary_alpha(sheet)

def main():
    print("Crafting authentic in-world combat VFX suite...")
    
    fx_dir = os.path.join(ROOT_ASSETS, "fx")
    hero_dir = os.path.join(ROOT_ASSETS, "hero")
    os.makedirs(fx_dir, exist_ok=True)
    os.makedirs(hero_dir, exist_ok=True)
    
    targets = [
        ("fx/fx_daisy_zapper.png", make_daisy_zapper),
        ("fx/fx_zapper_impact.png", make_zapper_impact),
        ("hero/shot_pierce.png", make_shot_pierce),
        ("fx/fx_pierce_burst.png", make_pierce_burst),
        ("fx/fx_boing_bounce.png", make_boing_bounce),
        ("fx/fx_status_burn.png", make_status_burn),
        ("fx/fx_status_freeze.png", make_status_freeze),
        ("fx/fx_frost_shatter.png", make_frost_shatter),
        ("fx/fx_status_rupture.png", make_status_rupture),
        ("fx/fx_pocket_boom.png", make_pocket_boom),
        ("fx/fx_blood_siphon.png", make_blood_siphon),
        ("fx/fx_meltdown_burst.png", make_meltdown_burst),
        ("fx/fx_bloodlust_aura.png", make_bloodlust_aura),
        ("fx/fx_glass_shimmer.png", make_glass_shimmer),
    ]
    
    for rel_path, func in targets:
        full_path = os.path.join(ROOT_ASSETS, rel_path)
        img = func()
        img.save(full_path, "PNG")
        print(f"Generated {rel_path} ({img.size[0]}x{img.size[1]})")

    print("\nAll 14 combat VFX sheets generated successfully.")

if __name__ == "__main__":
    main()
