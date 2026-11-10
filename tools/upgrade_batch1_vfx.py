#!/usr/bin/env python3
"""
tools/upgrade_batch1_vfx.py
Upgrades Batch 1 combat VFX sprites to master volumetric 16-bit quality:
- fx/fx_frost_shatter.png (48x48, 6 frames @ 14 fps)
- fx/fx_pocket_boom.png (64x64, 6 frames @ 12 fps)
- fx/fx_meltdown_burst.png (64x64, 6 frames @ 12 fps)
"""

import os
import math
from PIL import Image, ImageDraw

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_ASSETS = os.path.join(SCRIPT_DIR, "..", "assets")

INK       = (7, 6, 15, 255)
TRANS     = (0, 0, 0, 0)
WHITE     = (255, 255, 255, 255)

STEEL_HI   = (217, 255, 243, 255)
STEEL_LGT  = (160, 175, 195, 255)
STEEL_MID  = (97, 110, 138, 255)
STEEL_DRK  = (47, 43, 107, 255)

BRASS_HI   = (255, 224, 160, 255)
BRASS_MID  = (210, 145, 60, 255)
BRASS_DRK  = (135, 80, 25, 255)

RAD_HI    = (235, 255, 190, 255)
RAD_BRT   = (168, 255, 62, 255)
RAD_MID   = (105, 200, 35, 255)
RAD_DRK   = (45, 120, 20, 255)
RAD_DEEP  = (15, 55, 10, 255)

VIO_HI    = (240, 215, 255, 255)
VIO_BRT   = (192, 107, 255, 255)
VIO_MID   = (120, 40, 200, 255)
VIO_DRK   = (77, 24, 133, 255)

PLA_HI    = (255, 224, 58, 255)
PLA_BRT   = (255, 138, 26, 255)
PLA_MID   = (210, 80, 15, 255)
PLA_DRK   = (130, 40, 10, 255)

CRYO_HI   = (240, 255, 255, 255)
CRYO_BRT  = (127, 230, 255, 255)
CRYO_MID  = (45, 140, 200, 255)
CRYO_DRK  = (15, 55, 110, 255)

MINT_HI   = (217, 255, 243, 255)
MINT_BRT  = (124, 245, 208, 255)
MINT_MID  = (63, 201, 164, 255)

DUST_LGT  = (205, 191, 174, 255)
DUST_MID  = (156, 147, 181, 255)
DUST_DRK  = (94, 107, 138, 255)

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

def put_safe(img, x, y, col):
    if 0 <= int(x) < img.size[0] and 0 <= int(y) < img.size[1]:
        img.putpixel((int(x), int(y)), col)

def draw_blob(draw, cx, cy, r, fill, outline=None):
    draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=fill, outline=outline)

def draw_cluster(draw, cx, cy, radii, fill, outline=None):
    for dx, dy, r in radii:
        draw_blob(draw, cx + dx, cy + dy, r, fill, outline)

# -------------------------------------------------------------
# 1. FROST SHATTER: fx/fx_frost_shatter.png (48x48, 6f)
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
            d.polygon([(cx, cy-12), (cx+10, cy-6), (cx+10, cy+6), (cx, cy+12), (cx-10, cy+6), (cx-10, cy-6)], fill=CRYO_MID)
            d.polygon([(cx, cy-8), (cx+7, cy-4), (cx+7, cy+4), (cx, cy+8), (cx-7, cy+4), (cx-7, cy-4)], fill=CRYO_BRT)
            d.polygon([(cx, cy-4), (cx+3, cy), (cx, cy+4), (cx-3, cy)], fill=WHITE)
            d.line([(cx-10, cy-10), (cx+10, cy+10)], fill=WHITE, width=2)
            d.line([(cx-10, cy+10), (cx+10, cy-10)], fill=WHITE, width=2)
            for deg in (0, 90, 180, 270):
                rad = math.radians(deg)
                d.line([(cx, cy), (cx+int(math.cos(rad)*14), cy+int(math.sin(rad)*14))], fill=CRYO_HI, width=1)
                
        elif f == 1:
            d.ellipse([cx-8, cy-8, cx+8, cy+8], fill=WHITE)
            shards = [
                (0, -11, 0), (8, -8, 45), (11, 0, 90), (8, 8, 135),
                (0, 11, 180), (-8, 8, 225), (-11, 0, 270), (-8, -8, 315)
            ]
            for sx, sy, ang in shards:
                px, py = cx + sx, cy + sy
                d.polygon([(px-3, py-1), (px, py-4), (px+3, py-1), (px+1, py+3), (px-2, py+2)], fill=CRYO_MID)
                d.polygon([(px-2, py-1), (px, py-3), (px+2, py-1), (px, py+1)], fill=CRYO_BRT)
                d.line([(px-1, py-1), (px+1, py)], fill=WHITE, width=1)
            d.ellipse([cx-14, cy-14, cx+14, cy+14], outline=CRYO_BRT, width=1)
            
        elif f == 2:
            shards = [
                (0, -18), (13, -13), (18, 0), (13, 13),
                (0, 18), (-13, 13), (-18, 0), (-13, -13)
            ]
            for sx, sy in shards:
                px, py = cx + sx, cy + sy
                d.polygon([(px-2, py-1), (px, py-3), (px+2, py-1), (px, py+2)], fill=CRYO_MID)
                d.line([(px-1, py-1), (px+1, py)], fill=CRYO_HI, width=1)
                put_safe(frame, px, py, WHITE)
                tx, ty = cx + int(sx * 0.7), cy + int(sy * 0.7)
                put_safe(frame, tx, ty, CRYO_BRT)
            d.ellipse([cx-10, cy-10, cx+10, cy+10], outline=CRYO_MID, width=2)
            d.ellipse([cx-6, cy-6, cx+6, cy+6], fill=STEEL_HI)
            
        elif f == 3:
            shards = [
                (0, -22), (16, -16), (22, 0), (16, 16),
                (0, 22), (-16, 16), (-22, 0), (-16, -16)
            ]
            for sx, sy in shards:
                px, py = cx + sx, cy + sy
                d.rectangle([px-1, py-1, px+1, py+1], fill=CRYO_MID)
                put_safe(frame, px, py, CRYO_HI)
            for deg in range(22, 360, 45):
                rad = math.radians(deg)
                d.rectangle([cx+int(math.cos(rad)*15)-1, cy+int(math.sin(rad)*15)-1, cx+int(math.cos(rad)*15)+1, cy+int(math.sin(rad)*15)+1], fill=CRYO_BRT)
                
        elif f == 4:
            for deg in range(15, 360, 30):
                rad = math.radians(deg)
                px = int(cx + math.cos(rad) * 23)
                py = int(cy + math.sin(rad) * 23)
                d.rectangle([px-1, py-1, px+1, py+1], fill=CRYO_DRK)
                put_safe(frame, px, py, CRYO_MID)
                
        elif f == 5:
            for deg in range(0, 360, 45):
                rad = math.radians(deg)
                px = int(cx + math.cos(rad) * 22)
                py = int(cy + math.sin(rad) * 22)
                put_safe(frame, px, py, CRYO_MID)
                
        frame = apply_ink_outline(frame)
        sheet.paste(frame, (ox, 0))
        
    return ensure_binary_alpha(sheet)

# -------------------------------------------------------------
# 2. POCKET BOOM: fx/fx_pocket_boom.png (64x64, 6f)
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
            d.ellipse([cx-12, cy-12, cx+12, cy+12], fill=PLA_DRK)
            d.ellipse([cx-8, cy-8, cx+8, cy+8], fill=PLA_MID)
            d.ellipse([cx-5, cy-5, cx+5, cy+5], fill=PLA_HI)
            d.ellipse([cx-2, cy-2, cx+2, cy+2], fill=WHITE)
            for a in range(0, 360, 45):
                rad = math.radians(a)
                sx = int(cx + math.cos(rad) * 13)
                sy = int(cy + math.sin(rad) * 13)
                d.rectangle([sx-1, sy-1, sx+1, sy+1], fill=STEEL_MID)
                put_safe(frame, sx, sy, WHITE)

        elif f == 1:
            lobes_f1 = [
                (0, 0, 20), (-8, -6, 14), (8, -6, 14), (-7, 8, 13), (7, 8, 13),
                (0, -12, 13), (-12, 0, 12), (12, 0, 12), (0, 12, 12)
            ]
            draw_cluster(d, cx, cy, lobes_f1, INK)
            draw_cluster(d, cx, cy, [(dx, dy, r-2) for dx, dy, r in lobes_f1], PLA_DRK)
            draw_cluster(d, cx, cy, [(dx, dy, r-5) for dx, dy, r in lobes_f1], PLA_MID)
            draw_cluster(d, cx, cy, [(dx, dy, r-8) for dx, dy, r in lobes_f1], PLA_HI)
            d.ellipse([cx-6, cy-6, cx+6, cy+6], fill=WHITE)
            d.ellipse([cx-24, cy-24, cx+24, cy+24], outline=BRASS_HI, width=2)
            shrapnel = [(-22, -14), (22, -15), (-20, 20), (21, 19), (0, -25), (0, 25), (-24, 4), (24, 4)]
            for sx, sy in shrapnel:
                px, py = cx + sx, cy + sy
                d.polygon([(px-2, py-1), (px, py-2), (px+2, py), (px, py+2)], fill=STEEL_DRK)
                put_safe(frame, px, py, STEEL_HI)
                tx, ty = cx + int(sx * 0.7), cy + int(sy * 0.7)
                d.line([(tx, ty), (px, py)], fill=PLA_MID, width=1)

        elif f == 2:
            lobes_peak = [
                (0, 0, 26), (-12, -9, 18), (12, -9, 18), (-10, 11, 17), (11, 10, 17),
                (0, -16, 16), (-16, 0, 15), (16, 0, 15), (0, 16, 15)
            ]
            draw_cluster(d, cx, cy, lobes_peak, INK)
            draw_cluster(d, cx, cy, [(dx, dy, r-2) for dx, dy, r in lobes_peak], PLA_DRK)
            draw_cluster(d, cx, cy, [(dx, dy, r-5) for dx, dy, r in lobes_peak], PLA_MID)
            draw_cluster(d, cx, cy, [(dx, dy, r-9) for dx, dy, r in lobes_peak], PLA_HI)
            d.ellipse([cx-8, cy-8, cx+8, cy+8], fill=WHITE)
            shrapnel = [(-28, -18), (28, -19), (-26, 25), (26, 24), (0, -29), (0, 29)]
            for sx, sy in shrapnel:
                d.rectangle([cx+sx-1, cy+sy-1, cx+sx+1, cy+sy+1], fill=STEEL_DRK)
                put_safe(frame, cx+sx, cy+sy, STEEL_MID)

        elif f == 3:
            lobes_cool = [
                (-11, -9, 15), (11, -9, 15), (-9, 11, 14), (10, 10, 14),
                (-16, 0, 13), (16, 0, 13), (0, -15, 13), (0, 15, 13)
            ]
            draw_cluster(d, cx, cy, lobes_cool, INK)
            draw_cluster(d, cx, cy, [(dx, dy, r-2) for dx, dy, r in lobes_cool], DUST_DRK)
            draw_cluster(d, cx, cy, [(dx, dy, r-5) for dx, dy, r in lobes_cool], PLA_DRK)
            for dx, dy in [(-8, -6), (8, -6), (-6, 8), (7, 7)]:
                draw_blob(d, cx+dx, cy+dy, 4, PLA_MID)
                put_safe(frame, cx+dx, cy+dy, PLA_HI)

        elif f == 4:
            smoke_puffs = [
                (-14, -11, 11), (14, -11, 11), (-11, 13, 10), (12, 12, 10),
                (-17, 2, 9), (17, 2, 9)
            ]
            draw_cluster(d, cx, cy, smoke_puffs, INK)
            draw_cluster(d, cx, cy, [(dx, dy, r-2) for dx, dy, r in smoke_puffs], DUST_DRK)
            draw_cluster(d, cx, cy, [(dx, dy, r-4) for dx, dy, r in smoke_puffs], DUST_MID)

        elif f == 5:
            for deg in range(0, 360, 45):
                rad = math.radians(deg)
                px = int(cx + math.cos(rad) * 22)
                py = int(cy + math.sin(rad) * 22)
                d.rectangle([px-1, py-1, px+1, py+1], fill=DUST_MID)
                
        frame = apply_ink_outline(frame)
        sheet.paste(frame, (ox, 0))
        
    return ensure_binary_alpha(sheet)

# -------------------------------------------------------------
# 3. MELTDOWN BURST: fx/fx_meltdown_burst.png (64x64, 6f)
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
            d.ellipse([cx-10, cy-10, cx+10, cy+10], fill=RAD_DRK)
            d.ellipse([cx-7, cy-7, cx+7, cy+7], fill=RAD_MID)
            d.ellipse([cx-4, cy-4, cx+4, cy+4], fill=RAD_BRT)
            d.ellipse([cx-2, cy-2, cx+2, cy+2], fill=WHITE)
            for dx, dy in [(0, -14), (0, 14), (-14, 0), (14, 0), (-9, -9), (9, -9), (-9, 9), (9, 9)]:
                d.line([(cx, cy), (cx+dx, cy+dy)], fill=RAD_HI, width=1)

        elif f == 1:
            lobes_f1 = [
                (0, 0, 22), (-9, -7, 15), (9, -7, 15), (-8, 9, 14), (8, 9, 14),
                (0, -13, 14), (-13, 0, 13), (13, 0, 13), (0, 13, 13)
            ]
            draw_cluster(d, cx, cy, lobes_f1, INK)
            draw_cluster(d, cx, cy, [(dx, dy, r-2) for dx, dy, r in lobes_f1], RAD_DEEP)
            draw_cluster(d, cx, cy, [(dx, dy, r-5) for dx, dy, r in lobes_f1], RAD_DRK)
            draw_cluster(d, cx, cy, [(dx, dy, r-8) for dx, dy, r in lobes_f1], RAD_MID)
            draw_cluster(d, cx, cy, [(dx, dy, r-11) for dx, dy, r in lobes_f1 if r > 14], RAD_BRT)
            d.ellipse([cx-6, cy-6, cx+6, cy+6], fill=WHITE)
            d.ellipse([cx-24, cy-24, cx+24, cy+24], outline=VIO_BRT, width=2)
            for deg in (30, 90, 150, 210, 270, 330):
                rad = math.radians(deg)
                px = int(cx + math.cos(rad) * 26)
                py = int(cy + math.sin(rad) * 26)
                d.rectangle([px-1, py-1, px+1, py+1], fill=RAD_HI)
                put_safe(frame, px, py, WHITE)

        elif f == 2:
            lobes_peak = [
                (0, 0, 27), (-13, -10, 19), (13, -10, 19), (-11, 12, 18), (12, 11, 18),
                (0, -17, 17), (-17, 0, 16), (17, 0, 16), (0, 17, 16)
            ]
            draw_cluster(d, cx, cy, lobes_peak, INK)
            draw_cluster(d, cx, cy, [(dx, dy, r-2) for dx, dy, r in lobes_peak], RAD_DEEP)
            draw_cluster(d, cx, cy, [(dx, dy, r-5) for dx, dy, r in lobes_peak], RAD_DRK)
            draw_cluster(d, cx, cy, [(dx, dy, r-9) for dx, dy, r in lobes_peak], RAD_MID)
            draw_cluster(d, cx, cy, [(dx, dy, r-13) for dx, dy, r in lobes_peak if r > 16], RAD_BRT)
            d.ellipse([cx-8, cy-8, cx+8, cy+8], fill=WHITE)
            for dx, dy in [(-16, -16), (16, -16), (-16, 16), (16, 16)]:
                d.line([(cx, cy), (cx+dx, cy+dy)], fill=RAD_HI, width=2)
            d.ellipse([cx-29, cy-29, cx+29, cy+29], outline=VIO_MID, width=1)

        elif f == 3:
            lobes_fall = [
                (-12, -10, 16), (12, -10, 16), (-10, 12, 15), (11, 11, 15),
                (-17, 0, 14), (17, 0, 14), (0, -16, 14), (0, 16, 14)
            ]
            draw_cluster(d, cx, cy, lobes_fall, INK)
            draw_cluster(d, cx, cy, [(dx, dy, r-2) for dx, dy, r in lobes_fall], RAD_DEEP)
            draw_cluster(d, cx, cy, [(dx, dy, r-5) for dx, dy, r in lobes_fall], RAD_DRK)
            for dx, dy in [(-9, -7), (9, -7), (-7, 9), (8, 8)]:
                draw_blob(d, cx+dx, cy+dy, 4, RAD_MID)
                put_safe(frame, cx+dx, cy+dy, RAD_BRT)

        elif f == 4:
            for ox_l, oy_l in [(-15, -12), (15, -12), (-12, 15), (13, 13)]:
                draw_blob(d, cx+ox_l, cy+oy_l, 9, INK)
                draw_blob(d, cx+ox_l, cy+oy_l, 7, RAD_DEEP)
                draw_blob(d, cx+ox_l, cy+oy_l, 4, RAD_DRK)

        elif f == 5:
            for deg in range(0, 360, 40):
                rad = math.radians(deg)
                px = int(cx + math.cos(rad) * 23)
                py = int(cy + math.sin(rad) * 23)
                d.rectangle([px-1, py-1, px+1, py+1], fill=RAD_DRK)
                put_safe(frame, px, py, RAD_MID)
                
        frame = apply_ink_outline(frame)
        sheet.paste(frame, (ox, 0))
        
    return ensure_binary_alpha(sheet)

def main():
    generators = [
        ("fx/fx_frost_shatter.png", make_frost_shatter),
        ("fx/fx_pocket_boom.png", make_pocket_boom),
        ("fx/fx_meltdown_burst.png", make_meltdown_burst),
    ]
    for rel_path, gen_fn in generators:
        out_path = os.path.join(ROOT_ASSETS, rel_path)
        os.makedirs(os.path.dirname(out_path), exist_ok=True)
        img = gen_fn()
        img.save(out_path, "PNG")
        print(f"Upgraded Batch 1 sheet: {rel_path} ({img.size[0]}x{img.size[1]})")

if __name__ == "__main__":
    main()
