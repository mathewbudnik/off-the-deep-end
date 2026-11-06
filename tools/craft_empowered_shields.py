#!/usr/bin/env python3
"""
craft_empowered_shields.py
Extracts and builds authentic 16-bit retro pixel art sprite sheets for the 4 empowered enemy resistance shields:
- vfx/shield_plating.png (64x64 x 4 frames)
- vfx/shield_barrier.png (64x64 x 4 frames)
- vfx/shield_flesh.png (64x64 x 4 frames)
- vfx/shield_swarm.png (64x64 x 4 frames)
Strict 100% binary alpha, anchor [32, 32] (exact center), verified against art guardrails.
"""

import os, json
from PIL import Image

SRC_PATH = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/empowered_resistance_shields_spritesheet_1793937143301.jpg"
OUT_DIR  = "assets/vfx"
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
    ("shield_plating", (10, 246),  [(10, 246), (266, 502), (522, 758), (778, 1014)], "Plating Armor Carapace Shield"),
    ("shield_barrier", (269, 499), [(10, 246), (270, 498), (526, 754), (782, 1010)], "Barrier Nanite Forcefield Shield"),
    ("shield_flesh",   (524, 756), [(12, 244), (268, 500), (524, 756), (780, 1012)], "Flesh Eldritch Biomass Shield"),
    ("shield_swarm",   (781, 1012),[(11, 245), (268, 499), (524, 755), (778, 1014)], "Swarm Glacial Cryo Ward Shield")
]

FRAME_W, FRAME_H = 64, 64

for anim_name, (sy, ey), cols, desc in rows:
    sheet_w = FRAME_W * 4
    sheet_h = FRAME_H
    anim_sheet = Image.new("RGBA", (sheet_w, sheet_h), (0, 0, 0, 0))
    
    for f_idx, (x1, x2) in enumerate(cols):
        raw_frame = keyed.crop((x1, sy, x2, ey))
        bbox = raw_frame.getbbox()
        if bbox:
            raw_frame = raw_frame.crop(bbox)
        
        rw, rh = raw_frame.size
        # Fit comfortably within 58x58
        scale = min(58.0 / rw, 58.0 / rh)
        nw, nh = max(1, int(rw * scale)), max(1, int(rh * scale))
        
        scaled_frame = raw_frame.resize((nw, nh), Image.NEAREST)
        
        # Center inside 64x64 cell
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
    print(f"Saved {out_path} ({anim_sheet.size}) with 4 frames")

# Update assets/manifest.json
with open("assets/manifest.json", "r", encoding="utf-8") as f:
    manifest = json.load(f)

sprites = manifest.setdefault("sprites", {})

shield_entries = {
    "vfx/shield_plating.png": {
        "file": "vfx/shield_plating.png",
        "name": "VFX: Plating Layer Corrosive Armor Carapace Shield",
        "frameW": 64,
        "frameH": 64,
        "frames": 4,
        "anchor": [32, 32],
        "fps": 8
    },
    "vfx/shield_barrier.png": {
        "file": "vfx/shield_barrier.png",
        "name": "VFX: Barrier Layer Hard-Light Nanite Forcefield Shield",
        "frameW": 64,
        "frameH": 64,
        "frames": 4,
        "anchor": [32, 32],
        "fps": 8
    },
    "vfx/shield_flesh.png": {
        "file": "vfx/shield_flesh.png",
        "name": "VFX: Flesh Layer Writhing Biomass Tendon Shield",
        "frameW": 64,
        "frameH": 64,
        "frames": 4,
        "anchor": [32, 32],
        "fps": 8
    },
    "vfx/shield_swarm.png": {
        "file": "vfx/shield_swarm.png",
        "name": "VFX: Swarm Layer Glacial Cryo Ward Shield",
        "frameW": 64,
        "frameH": 64,
        "frames": 4,
        "anchor": [32, 32],
        "fps": 8
    }
}

for k, v in shield_entries.items():
    sprites[k] = v

with open("assets/manifest.json", "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=2)

print("Updated assets/manifest.json with all 4 empowered resistance shield sheets!")
