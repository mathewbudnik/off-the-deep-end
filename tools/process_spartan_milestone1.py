#!/usr/bin/env python3
"""
tools/process_spartan_milestone1.py

Processes the new Spartan / Master Chief motorcycle-helmet super-soldier
model sheet and combat-stance rifle image for Milestone 1.
"""

import os
import shutil
from PIL import Image

BASE_DIR = '/Users/mathewbudnik/daily-lab'
OUT_DIR = os.path.join(BASE_DIR, 'assets/hero_review/diver-v2')
ARTIFACT_DIR = '/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074'
FLOOR_COLOR = (21, 19, 58, 255) # #15133A

RAW_MS = '/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/super_soldier_model_sheet_1795328014182.jpg'
RAW_RIFLE = '/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/daily_lab_super_soldier_plasma_rifle_1795328031742.jpg'

# 17-Color Palette from docs/2026-11-21-diver-artist-brief.md section 3
PALETTE_17 = [
    # Suit (Mint Ramp)
    (0xD9, 0xFF, 0xF3),  # #D9FFF3
    (0x7C, 0xF5, 0xD0),  # #7CF5D0
    (0x3F, 0xC9, 0xA4),  # #3FC9A4
    (0x1B, 0x3E, 0x45),  # #1B3E45

    # Accent (Lavender Ramp)
    (0xB9, 0xA4, 0xFF),  # #B9A4FF
    (0x8B, 0x76, 0xD9),  # #8B76D9
    (0x54, 0x46, 0x9E),  # #54469E

    # Visor (Orange Ramp)
    (0xFF, 0x45, 0x00),  # #FF4500
    (0xC4, 0x2B, 0x00),  # #C42B00
    (0xFF, 0xFF, 0xFF),  # #FFFFFF

    # Undersuit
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

SUIT_RAMPS = {
    'MINT (Standard)': MINT_RAMP,
    'BURN TEAM': [(0xB8, 0x82, 0x70), (0x6A, 0x40, 0x30), (0x4A, 0x2A, 0x20), (0x1E, 0x12, 0x10)],
    'FIELD MEDIC': [(0xFF, 0xFF, 0xFF), (0xF4, 0xF5, 0xF8), (0xBC, 0xC2, 0xCC), (0x3A, 0x41, 0x50)],
    'RIME BLUE': [(0xDF, 0xF4, 0xFF), (0x8F, 0xD8, 0xFF), (0x5F, 0xA8, 0xD9), (0x1B, 0x33, 0x47)],
}

def color_dist(c1, c2):
    return (c1[0]-c2[0])**2 + (c1[1]-c2[1])**2 + (c1[2]-c2[2])**2

def snap_to_palette(rgb):
    return min(PALETTE_17, key=lambda p: color_dist(rgb, p))

def is_magenta(rgb):
    r, g, b = rgb[:3]
    return r > 175 and b > 175 and g < 75

# 1. Process Model Sheet
print("1. Processing Model Sheet...")
raw_ms_img = Image.open(RAW_MS).convert("RGBA")
shutil.copy2(RAW_MS, os.path.join(OUT_DIR, "model_sheet.raw.png"))

w, h = raw_ms_img.size
pixels = raw_ms_img.load()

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

col_has_pixels = [any(c_px[x, y][3] > 0 for y in range(h)) for x in range(w)]
spans = []
in_span = False
start = 0
for x, has in enumerate(col_has_pixels):
    if has and not in_span:
        in_span = True
        start = x
    elif not has and in_span:
        in_span = False
        if x - start > 20:
            spans.append((start, x))
if in_span:
    spans.append((start, w))

print(f"Detected {len(spans)} character columns: {spans}")
if len(spans) < 3:
    chunk = w // 3
    spans = [(i * chunk, (i + 1) * chunk) for i in range(3)]

poses = []
for i in range(3):
    x0, x1 = spans[i]
    crop = cleaned.crop((x0, 0, x1, h))
    bbox = crop.getbbox()
    poses.append(crop.crop(bbox) if bbox else crop)

frames = []
for idx, p in enumerate(poses):
    cw, ch = p.size
    target_h = 54
    scale = target_h / ch
    target_w = max(1, int(round(cw * scale)))
    
    p_rescaled = p.resize((target_w, target_h), Image.Resampling.LANCZOS)
    
    p_snapped = Image.new("RGBA", (target_w, target_h), (0, 0, 0, 0))
    sn_px = p_snapped.load()
    res_px = p_rescaled.load()
    for y in range(target_h):
        for x in range(target_w):
            pix = res_px[x, y]
            if pix[3] > 96:
                s_rgb = snap_to_palette(pix[:3])
                sn_px[x, y] = (s_rgb[0], s_rgb[1], s_rgb[2], 255)
            else:
                sn_px[x, y] = (0, 0, 0, 0)
                
    frame_80 = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
    dest_y = 71 - target_h + 1
    dest_x = 40 - target_w // 2
    frame_80.paste(p_snapped, (dest_x, dest_y), p_snapped)
    frames.append(frame_80)

model_sheet = Image.new("RGBA", (240, 80), (0, 0, 0, 0))
for i in range(3):
    model_sheet.paste(frames[i], (i * 80, 0), frames[i])
model_sheet_path = os.path.join(OUT_DIR, "model_sheet.png")
model_sheet.save(model_sheet_path)
print(f"Saved {model_sheet_path}")

# 2. Process Combat Stance with Rifle
print("2. Processing Combat Stance with Rifle...")
raw_rifle_img = Image.open(RAW_RIFLE).convert("RGBA")
rw, rh = raw_rifle_img.size
r_px = raw_rifle_img.load()

cleaned_r = Image.new("RGBA", (rw, rh), (0, 0, 0, 0))
cr_px = cleaned_r.load()
for y in range(rh):
    for x in range(rw):
        p = r_px[x, y]
        if is_magenta(p) or p[3] < 128:
            cr_px[x, y] = (0, 0, 0, 0)
        else:
            cr_px[x, y] = (p[0], p[1], p[2], 255)

r_bbox = cleaned_r.getbbox()
soldier_rifle_crop = cleaned_r.crop(r_bbox)

# Scale soldier to matching height 54px
target_h = 54
scale_r = target_h / soldier_rifle_crop.height
target_wr = int(round(soldier_rifle_crop.width * scale_r))
soldier_scaled = soldier_rifle_crop.resize((target_wr, target_h), Image.Resampling.LANCZOS)

# Snap colors
soldier_snapped = Image.new("RGBA", (target_wr, target_h), (0, 0, 0, 0))
ssn_px = soldier_snapped.load()
sres_px = soldier_scaled.load()
for y in range(target_h):
    for x in range(target_wr):
        pix = sres_px[x, y]
        if pix[3] > 96:
            s_rgb = snap_to_palette(pix[:3])
            ssn_px[x, y] = (s_rgb[0], s_rgb[1], s_rgb[2], 255)
        else:
            ssn_px[x, y] = (0, 0, 0, 0)

# Create portrait_rifle.png (140x100 on floor)
portrait = Image.new("RGBA", (140, 100), FLOOR_COLOR)
# Paste soldier with feet at y=75, centered
px_pos = (70 - target_wr // 2, 75 - target_h + 1)
portrait.paste(soldier_snapped, px_pos, soldier_snapped)

port_3x = portrait.resize((140 * 3, 100 * 3), Image.Resampling.NEAREST)
port_path = os.path.join(OUT_DIR, "portrait_rifle.png")
port_3x.save(port_path)
print(f"Saved {port_path}")

# 3. Create rifle_hands.png
# Create 56x25 hands layer matching the two-handed tactical grip
rifle_hands = Image.new("RGBA", (56, 25), (0, 0, 0, 0))
rh_px = rifle_hands.load()
# Trigger hand gripping pistol grip at x=13..16, y=12..17
for y in range(12, 18):
    for x in range(13, 17):
        rh_px[x, y] = (0x2A, 0x25, 0x3E, 255) # dark glove
rh_px[14, 13] = (0x3B, 0x34, 0x56, 255)
rh_px[14, 15] = (0x3B, 0x34, 0x56, 255)
rh_px[12, 14] = (0x7C, 0xF5, 0xD0, 255) # mint armor cuff
rh_px[12, 15] = (0x3F, 0xC9, 0xA4, 255)

# Forward support hand cradling lower handguard at x=33..38, y=14..17
for x in range(34, 38):
    rh_px[x, 15] = (0x2A, 0x25, 0x3E, 255)
    rh_px[x, 16] = (0x3B, 0x34, 0x56, 255)
    rh_px[x, 17] = (0x0B, 0x0A, 0x1F, 255)
rh_px[33, 15] = (0x7C, 0xF5, 0xD0, 255) # thumb
rh_px[33, 16] = (0x3F, 0xC9, 0xA4, 255)

rh_path = os.path.join(OUT_DIR, "rifle_hands.png")
rifle_hands.save(rh_path)
print(f"Saved {rh_path}")

# 4. Generate suit_test.png
print("3. Generating suit_test.png...")
W, H = 240, 80
canvas_st = Image.new("RGBA", (W * 2 + 40, H * 4 * 2 + 100), (14, 12, 38, 255))
y_off = 30
for suit_name, ramp_colors in SUIT_RAMPS.items():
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
    row_bg = Image.new("RGBA", (W * 2, H * 2), FLOOR_COLOR)
    row_scaled = recolored.resize((W * 2, H * 2), Image.Resampling.NEAREST)
    row_bg.paste(row_scaled, (0, 0), row_scaled)
    canvas_st.paste(row_bg, (20, y_off), row_bg)
    y_off += H * 2 + 20

st_path = os.path.join(OUT_DIR, "suit_test.png")
canvas_st.save(st_path)
print(f"Saved {st_path}")

# 5. Run Self-Checks
print("\n--- SELF-CHECKS (Brief Section 10) ---")
w, h = model_sheet.size
px = model_sheet.load()
non_palette = set()
bad_alpha = 0
total_body = 0
mint_cnt = 0
pal_set = set(PALETTE_17)
mint_set = set(MINT_RAMP)

for y in range(h):
    for x in range(w):
        p = px[x, y]
        if p[3] == 0: continue
        if p[3] != 255: bad_alpha += 1
        total_body += 1
        rgb = p[:3]
        if rgb not in pal_set: non_palette.add(rgb)
        if rgb in mint_set: mint_cnt += 1

print(f"Total body pixels across 3 poses: {total_body}")
print(f"Alpha check: {bad_alpha} semi-transparent pixels -> {'PASS' if bad_alpha == 0 else 'FAIL'}")
print(f"Palette check: {len(non_palette)} unexpected colors -> {'PASS' if len(non_palette) == 0 else 'FAIL'}")
print(f"Mint coverage: {mint_cnt / max(1, total_body):.1%} -> {'PASS' if mint_cnt / max(1, total_body) >= 0.30 else 'WARNING'}")

for i, name in enumerate(['se', 'ne', 'e']):
    crop = model_sheet.crop((i * 80, 0, (i + 1) * 80, 80))
    bbox = crop.getbbox()
    print(f"Pose {name}: bbox={bbox}, w={bbox[2]-bbox[0]}, h={bbox[3]-bbox[1]}, feet_y={bbox[3]-1}")

print("Processing complete!")
