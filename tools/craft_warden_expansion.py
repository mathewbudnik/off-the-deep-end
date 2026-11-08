#!/usr/bin/env python3
"""
craft_warden_expansion.py
Crafts high-detail, authentic 16-bit retro pixel art sprite sheets for The Warden Boss Moveset Expansion:
1. mutants/boss_warden_bash.png (256x64, 4 frames @ 64x64, anchor [32, 34])
2. mutants/boss_warden_toss.png (256x64, 4 frames @ 64x64, anchor [32, 34])
3. boss/warden_plate.png (32x32, 1 frame, anchor [16, 24])
4. boss/warden_plate_break.png (192x32, 6 frames @ 32x32, anchor [16, 24])

Strict Guardrails:
- Strict 32-color palette from src/render/palette.js
- 100% binary alpha (0 or 255)
- Exact dimensions and frame counts
"""

import os
import math
import json
from PIL import Image, ImageDraw

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS_DIR = os.path.join(REPO_ROOT, "assets")
MUTANTS_DIR = os.path.join(ASSETS_DIR, "mutants")
BOSS_DIR = os.path.join(ASSETS_DIR, "boss")
MANIFEST_PATH = os.path.join(ASSETS_DIR, "manifest.json")

os.makedirs(MUTANTS_DIR, exist_ok=True)
os.makedirs(BOSS_DIR, exist_ok=True)

PAL = {
    "ink": (7, 6, 15, 255),            # #07060F near-black comic outline
    "white": (255, 255, 255, 255),      # #FFFFFF pure white glint/spark
    "abyss": (11, 10, 31, 255),        # #0B0A1F
    "deep": (21, 19, 58, 255),         # #15133A
    "plate": (35, 32, 85, 255),        # #232055 dark armor plate
    "edge": (47, 43, 107, 255),        # #2F2B6B armor midtone
    "sheen": (58, 76, 143, 255),       # #3A4C8F armor highlight
    "steel_hi": (176, 184, 200, 255),  # #B0B8C8 polished steel
    "steel_mid": (138, 147, 166, 255), # #8A93A6 base metal plate
    "steel_dark": (61, 67, 82, 255),   # #3D4352 shadowed plate
    "danger": (244, 224, 77, 255),     # #F4E04D danger yellow
    "crit": (255, 224, 58, 255),       # #FFE03A kinetic spark yellow
    "siren": (255, 64, 88, 255),       # #FF4058 siren red
    "plasma": (255, 138, 26, 255),     # #FF8A1A heat glow
    "orange": (255, 179, 107, 255),    # #FFB36B visor amber
    "radiation": (168, 255, 62, 255),  # #A8FF3E acid green
    "m_grey": (94, 107, 138, 255),     # #5E6B8A chassis joint grey
    "m_dark": (77, 63, 99, 255),       # #4D3F63
    "trans": (0, 0, 0, 0)
}

def set_px(draw, x, y, col):
    draw.point((x, y), fill=col)

def draw_warden_core(draw, ox, cx, cy, stance="neutral", eye_col=None):
    if eye_col is None:
        eye_col = PAL["orange"]
        
    draw.ellipse([cx - 20, 56, cx + 20, 62], fill=PAL["ink"])
    
    leg_spread = 16 if stance == "wide" else 14
    for leg_dir in [-1, 1]:
        lx = cx + leg_dir * leg_spread
        draw.rectangle([lx - 4, cy + 10, lx + 4, cy + 22], fill=PAL["ink"])
        draw.rectangle([lx - 3, cy + 11, lx + 3, cy + 21], fill=PAL["plate"])
        draw.rectangle([lx - 6, cy + 21, lx + 6, cy + 25], fill=PAL["ink"])
        draw.rectangle([lx - 5, cy + 22, lx + 5, cy + 24], fill=PAL["m_grey"])
        set_px(draw, lx - 2, cy + 16, PAL["sheen"])

    draw.polygon([(cx - 18, cy + 12), (cx + 18, cy + 12), (cx + 22, cy - 14), (cx - 22, cy - 14)], fill=PAL["ink"])
    draw.polygon([(cx - 16, cy + 10), (cx + 16, cy + 10), (cx + 20, cy - 12), (cx - 20, cy - 12)], fill=PAL["deep"])
    draw.polygon([(cx - 14, cy + 6), (cx + 14, cy + 6), (cx + 17, cy - 8), (cx - 17, cy - 8)], fill=PAL["plate"])
    draw.rectangle([cx - 12, cy - 6, cx + 12, cy + 4], fill=PAL["edge"])
    set_px(draw, cx - 10, cy - 4, PAL["sheen"])
    set_px(draw, cx + 10, cy - 4, PAL["sheen"])
    set_px(draw, cx - 10, cy + 2, PAL["sheen"])
    set_px(draw, cx + 10, cy + 2, PAL["sheen"])

    for p_dir in [-1, 1]:
        px = cx + p_dir * 20
        draw.rectangle([px - 5, cy - 12, px + 5, cy + 2], fill=PAL["ink"])
        draw.rectangle([px - 4, cy - 11, px + 4, cy + 1], fill=PAL["steel_mid"])
        draw.rectangle([px - 2, cy - 16, px + 2, cy - 12], fill=PAL["ink"])
        draw.rectangle([px - 1, cy - 15, px + 1, cy - 13], fill=PAL["sheen"])
        set_px(draw, px, cy - 5, PAL["steel_hi"])

    draw.rectangle([cx - 8, cy - 4, cx + 8, cy], fill=PAL["ink"])
    draw.rectangle([cx - 7, cy - 3, cx + 7, cy - 1], fill=eye_col)
    set_px(draw, cx - 2, cy - 2, PAL["white"])
    set_px(draw, cx - 1, cy - 2, PAL["white"])

def create_warden_bash():
    fw, fh, n = 64, 64, 4
    img = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    draw = ImageDraw.Draw(img)
    
    for f in range(n):
        ox = f * fw
        cx, cy = ox + 32, 34
        
        if f == 0:
            draw_warden_core(draw, ox, cx + 2, cy + 2, stance="wide", eye_col=PAL["siren"])
            sx, sy = cx - 14, cy - 2
            draw.polygon([(sx - 10, sy - 18), (sx + 4, sy - 14), (sx + 4, sy + 18), (sx - 10, sy + 14)], fill=PAL["ink"])
            draw.polygon([(sx - 8, sy - 16), (sx + 2, sy - 12), (sx + 2, sy + 16), (sx - 8, sy + 12)], fill=PAL["steel_dark"])
            draw.polygon([(sx - 6, sy - 12), (sx, sy - 9), (sx, sy + 12), (sx - 6, sy + 9)], fill=PAL["steel_mid"])
            for h_off in [-4, 4]:
                draw.line([(sx - 4, sy + h_off - 2), (sx - 1, sy + h_off + 2)], fill=PAL["danger"], width=1)
            draw.rectangle([cx - 8, cy + 4, cx, cy + 12], fill=PAL["plate"], outline=PAL["ink"])
            draw.rectangle([cx + 18, cy + 2, cx + 26, cy + 10], fill=PAL["plate"], outline=PAL["ink"])

        elif f == 1:
            draw_warden_core(draw, ox, cx - 2, cy - 1, stance="wide", eye_col=PAL["crit"])
            for px in [cx + 18, cx + 22]:
                set_px(draw, px, cy - 14, PAL["crit"])
                set_px(draw, px + 1, cy - 16, PAL["siren"])
            sx, sy = cx - 4, cy - 10
            draw.polygon([(sx - 8, sy - 16), (sx + 8, sy - 16), (sx + 10, sy + 16), (sx - 10, sy + 16)], fill=PAL["ink"])
            draw.polygon([(sx - 6, sy - 14), (sx + 6, sy - 14), (sx + 8, sy + 14), (sx - 8, sy + 14)], fill=PAL["steel_mid"])
            draw.polygon([(sx - 4, sy - 10), (sx + 4, sy - 10), (sx + 6, sy + 10), (sx - 6, sy + 10)], fill=PAL["steel_hi"])
            draw.rectangle([sx - 2, sy - 2, sx + 2, sy + 2], fill=PAL["plate"], outline=PAL["ink"])
            set_px(draw, sx, sy, PAL["white"])
            draw.rectangle([sx - 9, sy + 6, sx - 4, sy + 14], fill=PAL["deep"], outline=PAL["ink"])
            draw.rectangle([sx + 4, sy + 6, sx + 9, sy + 14], fill=PAL["deep"], outline=PAL["ink"])

        elif f == 2:
            draw_warden_core(draw, ox, cx - 6, cy + 3, stance="wide", eye_col=PAL["white"])
            arc_cx, arc_cy = cx + 8, cy
            for step in range(16):
                ang = -0.8 + (step / 15.0) * 1.6
                r_outer = 32 + (step % 3) * 2
                r_inner = 24
                ax_out = int(arc_cx + math.cos(ang) * r_outer)
                ay_out = int(arc_cy + math.sin(ang) * r_outer)
                ax_in  = int(arc_cx + math.cos(ang) * r_inner)
                ay_in  = int(arc_cy + math.sin(ang) * r_inner)
                trail_col = PAL["white"] if step > 10 else PAL["crit"] if step > 5 else PAL["danger"]
                draw.line([(ax_in, ay_in), (ax_out, ay_out)], fill=trail_col, width=1)
                
            sx, sy = cx + 18, cy + 2
            draw.polygon([(sx - 6, sy - 18), (sx + 8, sy - 14), (sx + 6, sy + 18), (sx - 8, sy + 14)], fill=PAL["ink"])
            draw.polygon([(sx - 4, sy - 16), (sx + 6, sy - 12), (sx + 4, sy + 16), (sx - 6, sy + 12)], fill=PAL["steel_hi"])
            draw.polygon([(sx - 2, sy - 12), (sx + 4, sy - 8), (sx + 2, sy + 12), (sx - 4, sy + 8)], fill=PAL["white"])
            draw.line([(sx + 3, sy - 6), (sx + 5, sy - 2)], fill=PAL["siren"], width=1)
            draw.line([(sx + 2, sy + 2), (sx + 4, sy + 6)], fill=PAL["siren"], width=1)
            draw.rectangle([cx + 6, cy + 2, cx + 14, cy + 10], fill=PAL["plate"], outline=PAL["ink"])

        elif f == 3:
            draw_warden_core(draw, ox, cx - 2, cy + 1, stance="wide", eye_col=PAL["orange"])
            sx, sy = cx + 12, cy + 4
            draw.polygon([(sx - 4, sy - 18), (sx + 8, sy - 18), (sx + 8, sy + 18), (sx - 4, sy + 18)], fill=PAL["ink"])
            draw.polygon([(sx - 2, sy - 16), (sx + 6, sy - 16), (sx + 6, sy + 16), (sx - 2, sy + 16)], fill=PAL["steel_mid"])
            draw.polygon([(sx, sy - 12), (sx + 4, sy - 12), (sx + 4, sy + 12), (sx, sy + 12)], fill=PAL["steel_dark"])
            draw.rectangle([sx, sy - 3, sx + 4, sy + 3], fill=PAL["plate"], outline=PAL["ink"])
            set_px(draw, sx + 2, sy, PAL["steel_hi"])
            for px in [cx - 20, cx + 16]:
                set_px(draw, px, cy - 18, PAL["sheen"])
                set_px(draw, px - 1, cy - 20, PAL["white"])
                set_px(draw, px + 1, cy - 21, PAL["sheen"])
            draw.ellipse([sx - 6, sy + 18, sx + 10, sy + 22], fill=PAL["ink"])
            set_px(draw, sx - 2, sy + 19, PAL["steel_mid"])
            set_px(draw, sx + 4, sy + 19, PAL["steel_mid"])

    return img

def create_warden_toss():
    fw, fh, n = 64, 64, 4
    img = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    draw = ImageDraw.Draw(img)
    
    for f in range(n):
        ox = f * fw
        cx, cy = ox + 32, 34
        
        if f == 0:
            draw_warden_core(draw, ox, cx, cy, stance="neutral", eye_col=PAL["siren"])
            draw.rectangle([cx - 4, cy - 2, cx + 12, cy + 6], fill=PAL["plate"], outline=PAL["ink"])
            px, py = cx - 8, cy - 6
            draw.rectangle([px - 4, py - 4, px + 8, py + 8], fill=PAL["steel_hi"], outline=PAL["ink"])
            set_px(draw, px, py, PAL["white"])
            set_px(draw, px - 6, py - 2, PAL["crit"])
            set_px(draw, px - 7, py - 3, PAL["white"])
            set_px(draw, px + 6, py + 8, PAL["siren"])

        elif f == 1:
            draw_warden_core(draw, ox, cx, cy - 1, stance="neutral", eye_col=PAL["danger"])
            draw.rectangle([cx - 8, cy - 4, cx + 2, cy + 2], fill=PAL["abyss"])
            draw.line([(cx - 7, cy - 3), (cx + 1, cy + 1)], fill=PAL["siren"], width=1)
            draw.line([(cx - 6, cy + 1), (cx, cy - 2)], fill=PAL["plasma"], width=1)
            draw.rectangle([cx - 16, cy - 12, cx - 8, cy - 2], fill=PAL["plate"], outline=PAL["ink"])
            draw.rectangle([cx + 8, cy - 12, cx + 16, cy - 2], fill=PAL["plate"], outline=PAL["ink"])
            plate_x, plate_y = cx, cy - 18
            draw.rectangle([plate_x - 14, plate_y - 6, plate_x + 14, plate_y + 4], fill=PAL["steel_mid"], outline=PAL["ink"])
            draw.rectangle([plate_x - 12, plate_y - 4, plate_x + 12, plate_y + 2], fill=PAL["steel_hi"])
            draw.rectangle([plate_x - 4, plate_y - 2, plate_x + 4, plate_y], fill=PAL["ink"])
            set_px(draw, plate_x - 10, plate_y - 2, PAL["sheen"])
            set_px(draw, plate_x + 10, plate_y - 2, PAL["sheen"])
            draw.rectangle([plate_x - 12, plate_y + 2, plate_x - 8, plate_y + 6], fill=PAL["deep"], outline=PAL["ink"])
            draw.rectangle([plate_x + 8, plate_y + 2, plate_x + 12, plate_y + 6], fill=PAL["deep"], outline=PAL["ink"])

        elif f == 2:
            draw_warden_core(draw, ox, cx - 4, cy + 2, stance="wide", eye_col=PAL["crit"])
            draw.rectangle([cx - 12, cy - 2, cx - 2, cy + 4], fill=PAL["abyss"])
            draw.line([(cx - 11, cy - 1), (cx - 3, cy + 3)], fill=PAL["siren"], width=1)
            draw.rectangle([cx + 6, cy - 6, cx + 22, cy + 4], fill=PAL["plate"], outline=PAL["ink"])
            plate_x, plate_y = cx + 24, cy - 8
            draw.polygon([(plate_x - 8, plate_y - 8), (plate_x + 8, plate_y - 2), (plate_x + 4, plate_y + 8), (plate_x - 10, plate_y + 2)], fill=PAL["ink"])
            draw.polygon([(plate_x - 6, plate_y - 6), (plate_x + 6, plate_y - 1), (plate_x + 2, plate_y + 6), (plate_x - 8, plate_y + 1)], fill=PAL["steel_hi"])
            set_px(draw, plate_x - 1, plate_y, PAL["white"])
            draw.line([(plate_x - 18, plate_y - 6), (plate_x - 10, plate_y - 4)], fill=PAL["white"], width=1)
            draw.line([(plate_x - 20, plate_y + 2), (plate_x - 12, plate_y + 3)], fill=PAL["crit"], width=1)

        elif f == 3:
            draw_warden_core(draw, ox, cx - 2, cy + 1, stance="wide", eye_col=PAL["orange"])
            draw.rectangle([cx - 10, cy - 3, cx, cy + 3], fill=PAL["abyss"])
            draw.line([(cx - 9, cy - 2), (cx - 1, cy + 2)], fill=PAL["siren"], width=1)
            draw.rectangle([cx + 12, cy, cx + 24, cy + 6], fill=PAL["plate"], outline=PAL["ink"])
            draw.polygon([(cx + 24, cy - 1), (cx + 28, cy + 3), (cx + 24, cy + 7)], fill=PAL["m_grey"], outline=PAL["ink"])
            for px in [cx - 22, cx + 18]:
                set_px(draw, px, cy - 18, PAL["plasma"])
                set_px(draw, px - 1, cy - 20, PAL["orange"])
                set_px(draw, px + 1, cy - 21, PAL["sheen"])

    return img

def create_warden_plate():
    fw, fh = 32, 32
    img = Image.new("RGBA", (fw, fh), PAL["trans"])
    draw = ImageDraw.Draw(img)
    
    cx, cy = 16, 22
    draw.ellipse([cx - 13, cy + 1, cx + 13, cy + 6], fill=PAL["ink"])
    draw.line([(cx - 14, cy + 3), (cx - 11, cy + 2)], fill=PAL["plate"], width=1)
    draw.line([(cx + 11, cy + 2), (cx + 15, cy + 3)], fill=PAL["plate"], width=1)
    
    pts_outer = [(cx - 12, cy - 14), (cx + 12, cy - 14), (cx + 11, cy + 3), (cx - 11, cy + 3)]
    draw.polygon(pts_outer, fill=PAL["ink"])
    
    pts_mid = [(cx - 10, cy - 12), (cx + 10, cy - 12), (cx + 9, cy + 1), (cx - 9, cy + 1)]
    draw.polygon(pts_mid, fill=PAL["steel_mid"])
    
    draw.line([(cx - 9, cy - 12), (cx + 9, cy - 12)], fill=PAL["steel_hi"], width=1)
    draw.line([(cx - 10, cy - 11), (cx - 9, cy)], fill=PAL["steel_hi"], width=1)
    draw.line([(cx + 10, cy - 11), (cx + 9, cy)], fill=PAL["steel_dark"], width=1)
    draw.line([(cx - 8, cy + 1), (cx + 8, cy + 1)], fill=PAL["steel_dark"], width=1)

    draw.rectangle([cx - 2, cy - 10, cx + 2, cy], fill=PAL["steel_dark"], outline=PAL["ink"])
    draw.rectangle([cx - 1, cy - 9, cx + 1, cy - 1], fill=PAL["steel_hi"])
    
    for rx, ry in [(cx - 8, cy - 10), (cx + 8, cy - 10), (cx - 7, cy - 2), (cx + 7, cy - 2)]:
        set_px(draw, rx, ry, PAL["ink"])
        set_px(draw, rx + 1, ry, PAL["white"])
        
    draw.rectangle([cx - 4, cy - 6, cx + 4, cy - 4], fill=PAL["ink"])
    set_px(draw, cx - 2, cy - 5, PAL["steel_hi"])
    set_px(draw, cx + 2, cy - 5, PAL["steel_hi"])
    
    draw.line([(cx + 3, cy - 8), (cx + 6, cy - 6)], fill=PAL["steel_hi"], width=1)
    draw.line([(cx - 6, cy - 5), (cx - 3, cy - 4)], fill=PAL["steel_dark"], width=1)

    return img

def create_warden_plate_break():
    fw, fh, n = 32, 32, 6
    img = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    draw = ImageDraw.Draw(img)
    
    for f in range(n):
        ox = f * fw
        cx, cy = ox + 16, 22
        
        if f == 0:
            draw.rectangle([cx - 10, cy - 12, cx + 10, cy + 1], fill=PAL["steel_mid"], outline=PAL["ink"])
            draw.line([(cx, cy - 12), (cx - 3, cy - 6)], fill=PAL["white"], width=1)
            draw.line([(cx - 3, cy - 6), (cx + 2, cy - 2)], fill=PAL["crit"], width=1)
            draw.line([(cx + 2, cy - 2), (cx - 1, cy + 1)], fill=PAL["white"], width=1)
            draw.line([(cx - 3, cy - 6), (cx - 8, cy - 4)], fill=PAL["danger"], width=1)
            draw.line([(cx + 2, cy - 2), (cx + 7, cy - 4)], fill=PAL["danger"], width=1)
            set_px(draw, cx - 4, cy - 7, PAL["white"])
            set_px(draw, cx + 3, cy - 3, PAL["white"])
            
        elif f == 1:
            draw.polygon([(cx - 14, cy - 18), (cx - 4, cy - 16), (cx - 7, cy - 8)], fill=PAL["steel_hi"], outline=PAL["ink"])
            draw.polygon([(cx + 6, cy - 16), (cx + 15, cy - 18), (cx + 10, cy - 8)], fill=PAL["steel_hi"], outline=PAL["ink"])
            draw.polygon([(cx - 12, cy - 4), (cx - 5, cy - 2), (cx - 8, cy + 4)], fill=PAL["steel_mid"], outline=PAL["ink"])
            draw.polygon([(cx + 4, cy - 2), (cx + 11, cy - 4), (cx + 9, cy + 4)], fill=PAL["steel_mid"], outline=PAL["ink"])
            for sx, sy in [(cx - 2, cy - 14), (cx + 2, cy - 12), (cx - 8, cy - 12), (cx + 8, cy - 10), (cx, cy - 4)]:
                set_px(draw, sx, sy, PAL["white"])
                set_px(draw, sx + 1, sy, PAL["crit"])

        elif f == 2:
            draw.polygon([(cx - 18, cy - 22), (cx - 8, cy - 19), (cx - 11, cy - 12)], fill=PAL["steel_mid"], outline=PAL["ink"])
            draw.polygon([(cx + 10, cy - 19), (cx + 19, cy - 22), (cx + 13, cy - 12)], fill=PAL["steel_mid"], outline=PAL["ink"])
            draw.polygon([(cx - 14, cy), (cx - 8, cy + 2), (cx - 11, cy + 7)], fill=PAL["steel_dark"], outline=PAL["ink"])
            draw.polygon([(cx + 7, cy + 2), (cx + 13, cy), (cx + 10, cy + 7)], fill=PAL["steel_dark"], outline=PAL["ink"])
            for sx, sy in [(cx - 4, cy - 16), (cx + 4, cy - 15), (cx - 12, cy - 8), (cx + 12, cy - 7), (cx, cy + 2)]:
                set_px(draw, sx, sy, PAL["danger"])
                set_px(draw, sx, sy - 1, PAL["white"])

        elif f == 3:
            draw.rectangle([cx - 18, cy - 22, cx - 15, cy - 19], fill=PAL["steel_dark"], outline=PAL["ink"])
            draw.rectangle([cx + 15, cy - 22, cx + 18, cy - 19], fill=PAL["steel_dark"], outline=PAL["ink"])
            draw.rectangle([cx - 13, cy + 4, cx - 11, cy + 6], fill=PAL["steel_dark"], outline=PAL["ink"])
            draw.rectangle([cx + 11, cy + 4, cx + 13, cy + 6], fill=PAL["steel_dark"], outline=PAL["ink"])
            set_px(draw, cx - 6, cy - 12, PAL["orange"])
            set_px(draw, cx + 7, cy - 10, PAL["crit"])
            set_px(draw, cx - 2, cy - 2, PAL["siren"])

        elif f == 4:
            set_px(draw, cx - 16, cy - 20, PAL["m_grey"])
            set_px(draw, cx + 16, cy - 20, PAL["m_grey"])
            set_px(draw, cx - 12, cy + 5, PAL["m_grey"])
            set_px(draw, cx + 12, cy + 5, PAL["m_grey"])
            set_px(draw, cx + 2, cy - 8, PAL["orange"])
            
        elif f == 5:
            set_px(draw, cx - 11, cy + 5, PAL["m_grey"])
            set_px(draw, cx + 11, cy + 5, PAL["m_grey"])

    return img

def main():
    print("Crafting The Warden Boss Moveset Expansion sheets...")
    
    bash_im = create_warden_bash()
    toss_im = create_warden_toss()
    plate_im = create_warden_plate()
    break_im = create_warden_plate_break()
    
    bash_path = os.path.join(MUTANTS_DIR, "boss_warden_bash.png")
    toss_path = os.path.join(MUTANTS_DIR, "boss_warden_toss.png")
    plate_path = os.path.join(BOSS_DIR, "warden_plate.png")
    break_path = os.path.join(BOSS_DIR, "warden_plate_break.png")
    
    bash_im.save(bash_path)
    toss_im.save(toss_path)
    plate_im.save(plate_path)
    break_im.save(break_path)
    
    print(f"Saved: {bash_path} ({bash_im.size})")
    print(f"Saved: {toss_path} ({toss_im.size})")
    print(f"Saved: {plate_path} ({plate_im.size})")
    print(f"Saved: {break_path} ({break_im.size})")
    
    with open(MANIFEST_PATH, "r") as f:
        manifest = json.load(f)
        
    sprites = manifest["sprites"]
    
    sprites["mutants/boss_warden_bash.png"] = {
        "file": "mutants/boss_warden_bash.png",
        "name": "The Warden Close Shield Bash Swipe",
        "frameW": 64,
        "frameH": 64,
        "frames": 4,
        "anchor": [32, 34],
        "fps": 8,
        "loop": False
    }
    
    sprites["mutants/boss_warden_toss.png"] = {
        "file": "mutants/boss_warden_toss.png",
        "name": "The Warden Far Plate Toss",
        "frameW": 64,
        "frameH": 64,
        "frames": 4,
        "anchor": [32, 34],
        "fps": 8,
        "loop": False
    }
    
    sprites["boss/warden_plate.png"] = {
        "file": "boss/warden_plate.png",
        "name": "The Warden Armor Plate Cover Prop",
        "frameW": 32,
        "frameH": 32,
        "frames": 1,
        "anchor": [16, 24],
        "fps": 1
    }
    
    sprites["boss/warden_plate_break.png"] = {
        "file": "boss/warden_plate_break.png",
        "name": "The Warden Armor Plate Shatter Debris",
        "frameW": 32,
        "frameH": 32,
        "frames": 6,
        "anchor": [16, 24],
        "fps": 12,
        "loop": False
    }
    
    with open(MANIFEST_PATH, "w") as f:
        json.dump(manifest, f, indent=2)
        
    print("Registered 4 new Warden sprite entries in manifest.json successfully!")

if __name__ == "__main__":
    main()
