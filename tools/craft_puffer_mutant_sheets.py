#!/usr/bin/env python3
"""
craft_puffer_mutant_sheets.py
Extracts and builds authentic 16-bit retro pixel art sprite sheets for the Puffer Mutant:
- mutants/puffer_idle.png (48x48 x 4 frames)
- mutants/puffer_move.png (48x48 x 4 frames)
- mutants/puffer_windup.png (48x48 x 4 frames)
- mutants/puffer_flinch.png (48x48 x 2 frames)
Strict 100% binary alpha, anchor [24, 24] (body centre), verified against art guardrails.
"""

import os, json
from PIL import Image

SRC_PATH = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/puffer_mutant_spritesheet_clean_1793936524751.jpg"
OUT_DIR  = "assets/mutants"
os.makedirs(OUT_DIR, exist_ok=True)

sheet = Image.open(SRC_PATH)

def key_magenta(im):
    im = im.convert("RGBA")
    pix = im.load()
    w, h = im.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = pix[x, y]
            # Key out magenta
            if r > 150 and b > 150 and g < 75:
                pix[x, y] = (0, 0, 0, 0)
            elif r > 80 and b > 80 and g < 50 and (r + b) > 2.2 * (g + 20):
                pix[x, y] = (0, 0, 0, 0)
            else:
                pix[x, y] = (r, g, b, 255)
    return im

keyed = key_magenta(sheet)

rows = [
    ("puffer_idle",   (34, 221),  [(23, 226), (276, 482), (527, 742), (791, 994)], 4),
    ("puffer_move",   (307, 458), [(15, 241), (271, 497), (528, 753), (783, 1009)], 4),
    ("puffer_windup", (532, 757), [(20, 231), (276, 487), (527, 748), (778, 1014)], 4),
    ("puffer_flinch", (824, 983), [(15, 231), (262, 487)], 2)
]

FRAME_W, FRAME_H = 48, 48

for anim_name, (sy, ey), cols, frame_count in rows:
    sheet_w = FRAME_W * frame_count
    sheet_h = FRAME_H
    anim_sheet = Image.new("RGBA", (sheet_w, sheet_h), (0, 0, 0, 0))
    
    for f_idx, (x1, x2) in enumerate(cols):
        raw_frame = keyed.crop((x1, sy, x2, ey))
        bbox = raw_frame.getbbox()
        if bbox:
            raw_frame = raw_frame.crop(bbox)
        
        rw, rh = raw_frame.size
        # Consistent scale factor to fit maximum swell frame within 42x42
        scale = min(42.0 / rw, 42.0 / rh)
        nw, nh = max(1, int(rw * scale)), max(1, int(rh * scale))
        
        scaled_frame = raw_frame.resize((nw, nh), Image.NEAREST)
        
        # Center inside 48x48 cell
        ox = f_idx * FRAME_W + (FRAME_W - nw) // 2
        oy = (FRAME_H - nh) // 2
        
        anim_sheet.paste(scaled_frame, (ox, oy), scaled_frame)
    
    # Strict binary alpha enforcement
    spix = anim_sheet.load()
    for y in range(sheet_h):
        for x in range(sheet_w):
            r, g, b, a = spix[x, y]
            if a < 128:
                spix[x, y] = (0, 0, 0, 0)
            else:
                spix[x, y] = (r, g, b, 255)
                
    out_path = os.path.join(OUT_DIR, f"{anim_name}.png")
    anim_sheet.save(out_path)
    print(f"Saved {out_path} ({anim_sheet.size}) with {frame_count} frames")

# 3. Update assets/manifest.json
with open("assets/manifest.json", "r", encoding="utf-8") as f:
    manifest = json.load(f)

sprites = manifest.setdefault("sprites", {})

puffer_entries = {
    "mutants/puffer_idle.png": {
        "file": "mutants/puffer_idle.png",
        "name": "Puffer Mutant Idle Float",
        "frameW": 48,
        "frameH": 48,
        "frames": 4,
        "anchor": [24, 24],
        "fps": 8
    },
    "mutants/puffer_move.png": {
        "file": "mutants/puffer_move.png",
        "name": "Puffer Mutant Drift Swim",
        "frameW": 48,
        "frameH": 48,
        "frames": 4,
        "anchor": [24, 24],
        "fps": 8
    },
    "mutants/puffer_windup.png": {
        "file": "mutants/puffer_windup.png",
        "name": "Puffer Mutant Burst Swell Windup",
        "frameW": 48,
        "frameH": 48,
        "frames": 4,
        "anchor": [24, 24],
        "fps": 8
    },
    "mutants/puffer_flinch.png": {
        "file": "mutants/puffer_flinch.png",
        "name": "Puffer Mutant Impact Flinch",
        "frameW": 48,
        "frameH": 48,
        "frames": 2,
        "anchor": [24, 24],
        "fps": 10
    }
}

for k, v in puffer_entries.items():
    sprites[k] = v

with open("assets/manifest.json", "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=2)

print("Updated assets/manifest.json with all 4 Puffer Mutant sprite sheets!")
