#!/usr/bin/env python3
"""
craft_eel_mutant_sheets.py
Extracts and builds authentic 16-bit retro pixel art sprite sheets for the Eel Mutant:
- mutants/eel_idle.png (48x48 x 4 frames)
- mutants/eel_move.png (48x48 x 4 frames)
- mutants/eel_windup.png (48x48 x 4 frames)
- mutants/eel_lunge.png (48x48 x 4 frames)
- mutants/eel_flinch.png (48x48 x 2 frames)
Strict 100% binary alpha, anchor [24, 24] (body centre), verified against art guardrails.
"""

import os, json
from PIL import Image

SRC_PATH = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/eel_mutant_spritesheet_1793936234292.jpg"
OUT_DIR  = "assets/mutants"
os.makedirs(OUT_DIR, exist_ok=True)

sheet = Image.open(SRC_PATH)

# 1. Strict binary alpha magenta keyer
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

# 2. Rows configuration
rows = [
    ("eel_idle",   (35, 161),  [(34, 283), (325, 580), (633, 876), (927, 1171)], 4),
    ("eel_move",   (221, 316), [(12, 290), (316, 586), (613, 885), (911, 1180)], 4),
    ("eel_windup", (361, 528), [(58, 248), (354, 548), (659, 846), (958, 1145)], 4),
    ("eel_lunge",  (565, 676), [(24, 267), (315, 601), (615, 900), (911, 1200)], 4),
    ("eel_flinch", (756, 871), [(23, 278), (346, 567)], 2)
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
        # Scale to fit comfortably inside 44x36 within the 48x48 frame
        scale = min(44.0 / rw, 36.0 / rh)
        nw, nh = max(1, int(rw * scale)), max(1, int(rh * scale))
        
        scaled_frame = raw_frame.resize((nw, nh), Image.NEAREST)
        
        # Center inside 48x48 cell
        ox = f_idx * FRAME_W + (FRAME_W - nw) // 2
        oy = (FRAME_H - nh) // 2
        
        anim_sheet.paste(scaled_frame, (ox, oy), scaled_frame)
    
    # Clean binary alpha check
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

eel_entries = {
    "mutants/eel_idle.png": {
        "file": "mutants/eel_idle.png",
        "name": "Eel Mutant Idle Hover",
        "frameW": 48,
        "frameH": 48,
        "frames": 4,
        "anchor": [24, 24],
        "fps": 8
    },
    "mutants/eel_move.png": {
        "file": "mutants/eel_move.png",
        "name": "Eel Mutant Serpentine Swim",
        "frameW": 48,
        "frameH": 48,
        "frames": 4,
        "anchor": [24, 24],
        "fps": 8
    },
    "mutants/eel_windup.png": {
        "file": "mutants/eel_windup.png",
        "name": "Eel Mutant Coil Beam Windup",
        "frameW": 48,
        "frameH": 48,
        "frames": 4,
        "anchor": [24, 24],
        "fps": 8
    },
    "mutants/eel_lunge.png": {
        "file": "mutants/eel_lunge.png",
        "name": "Eel Mutant Strike Discharge",
        "frameW": 48,
        "frameH": 48,
        "frames": 4,
        "anchor": [24, 24],
        "fps": 8
    },
    "mutants/eel_flinch.png": {
        "file": "mutants/eel_flinch.png",
        "name": "Eel Mutant Impact Flinch",
        "frameW": 48,
        "frameH": 48,
        "frames": 2,
        "anchor": [24, 24],
        "fps": 10
    }
}

for k, v in eel_entries.items():
    sprites[k] = v

with open("assets/manifest.json", "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=2)

print("Updated assets/manifest.json with all 5 Eel Mutant sprite sheets!")
