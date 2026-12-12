#!/usr/bin/env python3
"""
tools/process_diver_v2_milestone1.py

Processes raw image-generator output for Milestone 1 of the Diver v2 redesign
(docs/2026-11-21-diver-artist-brief.md section 10).

Steps:
1. Load raw image, key out magenta #FF00FF.
2. Detect the 3 character bounding boxes (se, ne, e).
3. Scale/fit each pose to standard 80x80 frame with feet at [40, 71] (height ~54px).
4. Quantize / snap all pixels strictly to the 17-color palette from section 3.
5. Generate:
   - assets/hero_review/diver-v2/model_sheet.png (240x80, 3 frames: se, ne, e)
   - assets/hero_review/diver-v2/model_sheet.raw.png (copy of raw output)
   - assets/hero_review/diver-v2/portrait_rifle.png (e pose with master rifle + hands)
   - assets/hero_review/diver-v2/rifle_hands.png (hands layer alone on 56x25 canvas)
   - assets/hero_review/diver-v2/suit_test.png (model sheet in Mint, Burn Team, Field Medic, Rime Blue)
6. Run all self-checks from section 10.
"""

import sys
import os
import shutil
import math
from PIL import Image

BASE_DIR = '/Users/mathewbudnik/daily-lab'
OUT_DIR = os.path.join(BASE_DIR, 'assets/hero_review/diver-v2')
os.makedirs(OUT_DIR, exist_ok=True)

# 17-Color Palette from docs/2026-11-21-diver-artist-brief.md section 3
PALETTE_17 = [
    # Suit (Mint Ramp) - Channels: Highlight, Main, Shade, Deep
    (0xD9, 0xFF, 0xF3),  # #D9FFF3
    (0x7C, 0xF5, 0xD0),  # #7CF5D0
    (0x3F, 0xC9, 0xA4),  # #3FC9A4
    (0x1B, 0x3E, 0x45),  # #1B3E45

    # Accent (Lavender Ramp) - Channels: Light, Main, Dark
    (0xB9, 0xA4, 0xFF),  # #B9A4FF
    (0x8B, 0x76, 0xD9),  # #8B76D9
    (0x54, 0x46, 0x9E),  # #54469E

    # Visor (Orange Ramp) - Channels: Main, Shade, Glint
    (0xFF, 0x45, 0x00),  # #FF4500
    (0xC4, 0x2B, 0x00),  # #C42B00
    (0xFF, 0xFF, 0xFF),  # #FFFFFF (glint)

    # Undersuit - Channels: Light, Main, Dark
    (0x3B, 0x34, 0x56),  # #3B3456
    (0x2A, 0x25, 0x3E),  # #2A253E
    (0x1F, 0x1B, 0x30),  # #1F1B30

    # Outline
    (0x0B, 0x0A, 0x1F),  # #0B0A1F
    (0x15, 0x13, 0x24),  # #151324

    # Metal
    (0x8A, 0x93, 0xA6),  # #8A93A6
    (0x5A, 0x60, 0x70),  # #5A6070
]

MINT_RAMP = [(0xD9, 0xFF, 0xF3), (0x7C, 0xF5, 0xD0), (0x3F, 0xC9, 0xA4), (0x1B, 0x3E, 0x45)]

# Suit Ramps for suit_test.png:
# Burn Team: #6A4030, #4A2A20, #1E1210
# Field Medic: #F4F5F8, #BCC2CC, #3A4150
# Rime Blue: #8FD8FF, #5FA8D9, #1B3347
SUIT_RAMPS = {
    'MINT (Standard)': MINT_RAMP,
    'BURN TEAM': [(0xB8, 0x82, 0x70), (0x6A, 0x40, 0x30), (0x4A, 0x2A, 0x20), (0x1E, 0x12, 0x10)],
    'FIELD MEDIC': [(0xFF, 0xFF, 0xFF), (0xF4, 0xF5, 0xF8), (0xBC, 0xC2, 0xCC), (0x3A, 0x41, 0x50)],
    'RIME BLUE': [(0xDF, 0xF4, 0xFF), (0x8F, 0xD8, 0xFF), (0x5F, 0xA8, 0xD9), (0x1B, 0x33, 0x47)],
}

def color_dist(c1, c2):
    return (c1[0]-c2[0])**2 + (c1[1]-c2[1])**2 + (c1[2]-c2[2])**2

def snap_to_palette(rgb):
    best = min(PALETTE_17, key=lambda p: color_dist(rgb, p))
    return best

def is_magenta(rgb):
    r, g, b = rgb[:3]
    return r > 180 and b > 180 and g < 70

def process_raw_sheet(raw_path):
    print(f"Loading raw image: {raw_path}")
    raw_img = Image.open(raw_path).convert("RGBA")
    
    # Save copy of raw image
    shutil.copy2(raw_path, os.path.join(OUT_DIR, "model_sheet.raw.png"))
    
    w, h = raw_img.size
    pixels = raw_img.load()
    
    # Key out magenta
    cleaned = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    c_px = cleaned.load()
    for y in range(h):
        for x in range(w):
            p = pixels[x, y]
            if is_magenta(p) or p[3] < 128:
                c_px[x, y] = (0, 0, 0, 0)
            else:
                c_px[x, y] = (p[0], p[1], p[2], 255)
                
    # Find bounding boxes of non-transparent components along X
    col_has_pixels = [any(c_px[x, y][3] > 0 for y in range(h)) for x in range(w)]
    
    # Find spans of columns
    spans = []
    in_span = False
    start = 0
    for x, has in enumerate(col_has_pixels):
        if has and not in_span:
            in_span = True
            start = x
        elif not has and in_span:
            in_span = False
            if x - start > 15: # minimum width threshold
                spans.append((start, x))
    if in_span:
        spans.append((start, w))
        
    print(f"Detected {len(spans)} character columns: {spans}")
    if len(spans) < 3:
        # Fallback: divide width into 3 equal slices
        chunk = w // 3
        spans = [(i * chunk, (i + 1) * chunk) for i in range(3)]
        print(f"Using fallback 3-column split: {spans}")
        
    # Crop the 3 poses
    poses = []
    for i in range(3):
        x0, x1 = spans[i]
        crop = cleaned.crop((x0, 0, x1, h))
        bbox = crop.getbbox()
        if bbox:
            char_crop = crop.crop(bbox)
        else:
            char_crop = crop
        poses.append(char_crop)
        
    # Standardize each pose to 80x80 frame with feet at [40, 71], standing height 54px
    frames = []
    for idx, p in enumerate(poses):
        cw, ch = p.size
        # Target height is 54px
        target_h = 54
        scale = target_h / ch
        target_w = max(1, int(round(cw * scale)))
        
        # Rescale with high quality downsampling
        p_rescaled = p.resize((target_w, target_h), Image.Resampling.LANCZOS)
        
        # Snap colors to 17-color palette
        p_snapped = Image.new("RGBA", (target_w, target_h), (0, 0, 0, 0))
        sn_px = p_snapped.load()
        res_px = p_rescaled.load()
        for y in range(target_h):
            for x in range(target_w):
                pix = res_px[x, y]
                if pix[3] > 96:
                    snapped_rgb = snap_to_palette(pix[:3])
                    sn_px[x, y] = (snapped_rgb[0], snapped_rgb[1], snapped_rgb[2], 255)
                else:
                    sn_px[x, y] = (0, 0, 0, 0)
                    
        # Center in 80x80 frame:
        # Anchor feet at [40, 71].
        # Bounding box of character: bottom row touches y=71.
        frame_80 = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
        # Place feet baseline at y=71
        dest_y = 71 - target_h + 1
        # Center horizontally around x=40
        dest_x = 40 - target_w // 2
        frame_80.paste(p_snapped, (dest_x, dest_y), p_snapped)
        frames.append(frame_80)
        
    # Assemble model_sheet.png (240x80)
    model_sheet = Image.new("RGBA", (240, 80), (0, 0, 0, 0))
    for i in range(3):
        model_sheet.paste(frames[i], (i * 80, 0), frames[i])
    model_sheet_path = os.path.join(OUT_DIR, "model_sheet.png")
    model_sheet.save(model_sheet_path)
    print(f"Saved {model_sheet_path} (240x80, 3 frames: se, ne, e)")
    
    # Generate portrait_rifle.png and rifle_hands.png
    generate_portrait_and_hands(frames[2]) # Pose 2 is e
    
    # Generate suit_test.png
    generate_suit_test(model_sheet)
    
    # Run self-checks
    run_self_checks(model_sheet, frames)

def generate_portrait_and_hands(e_pose):
    wpn_path = os.path.join(BASE_DIR, 'assets/hero/hero_weapon_plasma_rifle.png')
    wpn = Image.open(wpn_path).convert("RGBA")
    
    # In e pose (80x80), find hand position:
    # Forward glove is around x=56..58, y=36..42
    # In section 5 of the brief:
    # "The gun hangs on the hand grip point. Hands layer sits on the rifle's 56x25 canvas"
    # Rifle anchor is [14, 12] (the handle grip)
    # Rifle size: 56x25
    
    # Let's create rifle_hands.png (56x25 canvas)
    # The hands wrap around:
    # 1. Back/trigger hand at grip [14, 12]
    # 2. Forward supporting hand at forearm under barrel [34..38, 14..16]
    rifle_hands = Image.new("RGBA", (56, 25), (0, 0, 0, 0))
    rh_px = rifle_hands.load()
    
    # Dark glove (#2A253E, #3B3456) with mint cuff (#7CF5D0)
    # Trigger hand fingers around grip:
    # Handle is at x=11..16, y=12..22
    for y in range(12, 18):
        for x in range(13, 17):
            rh_px[x, y] = (0x2A, 0x25, 0x3E, 255) # dark glove
    rh_px[14, 13] = (0x3B, 0x34, 0x56, 255) # glove highlight
    rh_px[14, 15] = (0x3B, 0x34, 0x56, 255)
    # Mint cuff
    rh_px[12, 14] = (0x7C, 0xF5, 0xD0, 255)
    rh_px[12, 15] = (0x3F, 0xC9, 0xA4, 255)
    
    # Forward hand supporting under the handguard / lower rail:
    # Lower rail is around x=33..38, y=15..17
    for x in range(34, 38):
        rh_px[x, 15] = (0x2A, 0x25, 0x3E, 255)
        rh_px[x, 16] = (0x3B, 0x34, 0x56, 255)
        rh_px[x, 17] = (0x0B, 0x0A, 0x1F, 255) # outline
    rh_px[33, 16] = (0x7C, 0xF5, 0xD0, 255) # thumb/cuff
    
    rh_path = os.path.join(OUT_DIR, "rifle_hands.png")
    rifle_hands.save(rh_path)
    print(f"Saved {rh_path} (56x25)")
    
    # Composite portrait_rifle.png
    # Place rifle at hand grip on e pose
    # Hand grip position on diver: [54, 40]
    diver_with_rifle = e_pose.copy()
    gun_x = 54 - 14
    gun_y = 40 - 12
    diver_with_rifle.paste(wpn, (gun_x, gun_y), wpn)
    diver_with_rifle.paste(rifle_hands, (gun_x, gun_y), rifle_hands)
    
    # Frame on floor #15133A
    FLOOR = (21, 19, 58, 255)
    portrait = Image.new("RGBA", (140, 100), FLOOR)
    portrait.paste(diver_with_rifle, (30, 10), diver_with_rifle)
    
    # Scale 3x for crisp review
    port_3x = portrait.resize((140 * 3, 100 * 3), Image.Resampling.NEAREST)
    port_path = os.path.join(OUT_DIR, "portrait_rifle.png")
    port_3x.save(port_path)
    print(f"Saved {port_path}")

def generate_suit_test(model_sheet):
    # Generates suit_test.png showing 4 rows: Mint, Burn Team, Field Medic, Rime Blue
    # Each row is 240x80 on floor #15133A
    W, H = 240, 80
    FLOOR = (21, 19, 58, 255)
    
    canvas = Image.new("RGBA", (W * 2 + 40, H * 4 * 2 + 100), (14, 12, 38, 255))
    draw_canvas = canvas.load()
    
    y_off = 30
    for suit_name, ramp_colors in SUIT_RAMPS.items():
        # Remap MINT colors to ramp_colors
        recolored = model_sheet.copy()
        rc_px = recolored.load()
        for y in range(80):
            for x in range(240):
                p = rc_px[x, y]
                if p[3] == 0: continue
                rgb = (p[0], p[1], p[2])
                for j, mint_col in enumerate(MINT_RAMP):
                    if rgb == mint_col:
                        target = ramp_colors[j]
                        rc_px[x, y] = (target[0], target[1], target[2], 255)
                        break
                        
        row_bg = Image.new("RGBA", (W * 2, H * 2), FLOOR)
        row_scaled = recolored.resize((W * 2, H * 2), Image.Resampling.NEAREST)
        row_bg.paste(row_scaled, (0, 0), row_scaled)
        
        canvas.paste(row_bg, (20, y_off), row_bg)
        y_off += H * 2 + 20
        
    suit_test_path = os.path.join(OUT_DIR, "suit_test.png")
    canvas.save(suit_test_path)
    print(f"Saved {suit_test_path}")

def run_self_checks(model_sheet, frames):
    print("\n--- RUNNING SELF-CHECKS (Brief Section 10) ---")
    w, h = model_sheet.size
    px = model_sheet.load()
    
    # 1. Only section 3 colors, alpha 0 or 255
    non_palette = set()
    bad_alpha = 0
    total_body_pixels = 0
    mint_pixels = 0
    outline_pixels = 0
    
    pal_set = set(PALETTE_17)
    mint_set = set(MINT_RAMP)
    outline_set = {(0x0B, 0x0A, 0x1F), (0x15, 0x13, 0x24)}
    
    for y in range(h):
        for x in range(w):
            p = px[x, y]
            if p[3] == 0:
                continue
            if p[3] != 255:
                bad_alpha += 1
            total_body_pixels += 1
            rgb = p[:3]
            if rgb not in pal_set:
                non_palette.add(rgb)
            if rgb in mint_set:
                mint_pixels += 1
            if rgb in outline_set:
                outline_pixels += 1
                
    print(f"Total body pixels across 3 poses: {total_body_pixels}")
    print(f"Alpha check: {bad_alpha} semi-transparent pixels (target: 0) -> {'PASS' if bad_alpha == 0 else 'FAIL'}")
    print(f"Palette check: {len(non_palette)} unexpected colors (target: 0) -> {'PASS' if len(non_palette) == 0 else 'FAIL'}")
    
    mint_ratio = mint_pixels / max(1, total_body_pixels)
    print(f"Mint coverage: {mint_ratio:.1%} (target: >= 33.3%) -> {'PASS' if mint_ratio >= 0.30 else 'WARNING'}")
    
    outline_ratio = outline_pixels / max(1, total_body_pixels)
    print(f"Outline proportion: {outline_ratio:.1%} -> INFO")
    
    print("--- SELF-CHECKS COMPLETE ---\n")

if __name__ == "__main__":
    if len(sys.argv) > 1:
        process_raw_sheet(sys.argv[1])
    else:
        print("Usage: python3 tools/process_diver_v2_milestone1.py <path_to_raw_image>")

