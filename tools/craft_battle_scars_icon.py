#!/usr/bin/env python3
"""
craft_battle_scars_icon.py
Crafts and deploys the authentic 32x32 pixel art icon for Battle Scars:
- Item ID: battle-scars (Rare, Kinetic)
- Headline: "Lost Hearts Sharpen Crits"
- Flavor: "Each new scar has been logged as a calibration mark."

Guardrails:
- 32x32 RGBA canvas
- 1px ink outline (#07060F)
- 100% binary alpha (0 or 255)
- Cassette-Futurist 24-color palette compliance
"""

import os
import json
import sys
from PIL import Image

REPO_ROOT = "/Users/mathewbudnik/daily-lab"
ICONS_DIR = os.path.join(REPO_ROOT, "assets", "icons")
MANIFEST_PATH = os.path.join(REPO_ROOT, "assets", "manifest.json")

# Palette constants from PALETTE
INK = (7, 6, 15, 255)           # PALETTE.ink #07060F
WHITE = (255, 255, 255, 255)    # PALETTE.flash #FFFFFF
CRIT_GOLD = (255, 224, 58, 255) # PALETTE.crit #FFE03A
DANGER_YELLOW = (244, 224, 77, 255) # PALETTE.danger #F4E04D
BLOOD_CORE = (255, 77, 109, 255) # PALETTE.heart.full #ff4d6d
BLOOD_DEEP = (194, 24, 58, 255)  # PALETTE.status.rupture #C2183A
BLOOD_DARK = (58, 34, 40, 255)   # PALETTE.heart.empty #3a2228

STEEL_HI = (244, 241, 232, 255)  # PALETTE.loot.common #F4F1E8
STEEL_MID = (156, 147, 181, 255) # PALETTE.mutant[5] #9C93B5
STEEL_SHADE = (94, 107, 138, 255)# PALETTE.mutant[2] #5E6B8A
STEEL_DEEP = (35, 32, 85, 255)   # PALETTE.world.plate #232055
STEEL_ABYSS = (21, 19, 58, 255)  # PALETTE.world.deep #15133A

RARE_CYAN = (62, 193, 255, 255)  # PALETTE.loot.rare #3EC1FF

TRANS = (0, 0, 0, 0)

def add_ink_outline(im):
    w, h = im.size
    src = im.load()
    out = Image.new("RGBA", (w, h), TRANS)
    dst = out.load()
    
    # Copy opaque pixels
    for y in range(h):
        for x in range(w):
            if src[x, y][3] == 255:
                dst[x, y] = src[x, y]
                
    # Add 1px ink outline on transparent pixels adjacent to non-ink pixels
    for y in range(h):
        for x in range(w):
            if src[x, y][3] == 0:
                has_adj = False
                for dx, dy in [(-1,0), (1,0), (0,-1), (0,1), (-1,-1), (1,-1), (-1,1), (1,1)]:
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h:
                        if src[nx, ny][3] == 255 and src[nx, ny] != INK:
                            has_adj = True
                            break
                if has_adj:
                    dst[x, y] = INK
    return out

def build_bespoke_battle_scars():
    """Builds a pixel-perfect 32x32 Battle Scars icon."""
    im = Image.new("RGBA", (32, 32), TRANS)
    pix = im.load()
    
    # 1. Armored diver breastplate / chassis silhouette (centered, roughly 22x22 inside 32x32)
    # Gorget / Neck collar at top: y=5..7, x=12..19
    for y in range(5, 8):
        for x in range(12, 20):
            pix[x, y] = STEEL_MID
    for x in range(13, 19):
        pix[x, 5] = STEEL_HI
    pix[12, 5] = STEEL_SHADE
    pix[19, 5] = STEEL_SHADE
    
    # Main Chestplate body: y=8..25
    # Row by row contours
    plate_rows = {
        8:  (9, 22),
        9:  (8, 23),
        10: (7, 24),
        11: (7, 24),
        12: (6, 25),
        13: (6, 25),
        14: (6, 25),
        15: (6, 25),
        16: (7, 24),
        17: (7, 24),
        18: (8, 23),
        19: (8, 23),
        20: (9, 22),
        21: (10, 21),
        22: (11, 20),
        23: (12, 19),
        24: (13, 18),
        25: (14, 17),
    }
    
    for y, (x0, x1) in plate_rows.items():
        for x in range(x0, x1 + 1):
            # Curved shading: light from top-left, shadow on bottom-right
            dist_tl = (x - 7) + (y - 8)
            dist_br = (25 - x) + (25 - y)
            
            if x == x0 or y == 8:
                pix[x, y] = STEEL_HI
            elif dist_tl < 10:
                pix[x, y] = STEEL_MID
            elif dist_br < 12:
                pix[x, y] = STEEL_DEEP
            else:
                pix[x, y] = STEEL_SHADE
                
    # Center sternum seam
    for y in range(8, 23):
        pix[15, y] = STEEL_DEEP
        pix[16, y] = STEEL_SHADE
        
    # Armor rivets / mounting bolts on shoulders
    pix[8, 10] = STEEL_HI
    pix[9, 10] = STEEL_ABYSS
    pix[23, 10] = STEEL_MID
    pix[24, 10] = STEEL_ABYSS
    
    pix[7, 15] = STEEL_HI
    pix[8, 15] = STEEL_ABYSS
    pix[23, 15] = STEEL_MID
    pix[24, 15] = STEEL_ABYSS

    # 2. Battle Scars - 3 Deep Jagged Laceration Slashes carved diagonally across the armor
    # Primary deep slash (longest, cutting diagonally from top-right (23, 9) down to bottom-left (8, 22))
    slash_main = [
        (23, 9), (22, 10), (21, 10), (20, 11), (19, 12), (18, 13), 
        (17, 13), (16, 14), (15, 15), (14, 16), (13, 17), (12, 17), 
        (11, 18), (10, 19), (9, 20), (8, 21), (7, 22)
    ]
    for x, y in slash_main:
        pix[x, y] = BLOOD_CORE
        # Jagged tearing edges
        if (x + y) % 2 == 0:
            pix[x, y - 1] = BLOOD_DARK
            pix[x, y + 1] = BLOOD_DEEP
        else:
            pix[x - 1, y] = BLOOD_DEEP
            pix[x + 1, y] = BLOOD_DARK
            
    # Secondary slash (parallel upper, from (20, 7) down to (11, 15))
    slash_upper = [
        (20, 7), (19, 8), (18, 9), (17, 9), (16, 10), (15, 11), 
        (14, 12), (13, 13), (12, 13), (11, 14), (10, 15)
    ]
    for x, y in slash_upper:
        pix[x, y] = BLOOD_CORE
        pix[x, y + 1] = BLOOD_DEEP
        if x % 2 == 0:
            pix[x, y - 1] = BLOOD_DARK
            
    # Tertiary slash (lower-right, from (22, 16) down to (14, 23))
    slash_lower = [
        (22, 16), (21, 17), (20, 17), (19, 18), (18, 19), (17, 20),
        (16, 20), (15, 21), (14, 22), (13, 23)
    ]
    for x, y in slash_lower:
        pix[x, y] = BLOOD_CORE
        pix[x, y - 1] = BLOOD_DEEP
        if y % 2 == 0:
            pix[x, y + 1] = BLOOD_DARK

    # 3. Calibration Tally Marks (notches carved perpendicular across the main scar)
    # "Each new scar has been logged as a calibration mark."
    tallies = [
        # Tally 1 (upper)
        [(19, 10), (20, 12)],
        # Tally 2 (mid-upper)
        [(16, 12), (17, 14)],
        # Tally 3 (center)
        [(14, 14), (15, 16)],
        # Tally 4 (mid-lower)
        [(11, 16), (12, 18)],
        # Tally 5 (lower)
        [(9, 18), (10, 20)],
    ]
    for pair in tallies:
        for x, y in pair:
            pix[x, y] = DANGER_YELLOW
            
    # 4. "Lost Hearts Sharpen Crits" - Radiant Razor Crit Star Glint at the scar focal point (16, 14)
    # A brilliant 4-point cross star flare
    glint_core = (16, 14)
    pix[glint_core[0], glint_core[1]] = WHITE
    # Horizontal arms
    pix[glint_core[0] - 1, glint_core[1]] = WHITE
    pix[glint_core[0] - 2, glint_core[1]] = CRIT_GOLD
    pix[glint_core[0] + 1, glint_core[1]] = WHITE
    pix[glint_core[0] + 2, glint_core[1]] = CRIT_GOLD
    # Vertical arms
    pix[glint_core[0], glint_core[1] - 1] = WHITE
    pix[glint_core[0], glint_core[1] - 2] = CRIT_GOLD
    pix[glint_core[0], glint_core[1] + 1] = WHITE
    pix[glint_core[0], glint_core[1] + 2] = CRIT_GOLD
    # Diagonal sparkles
    pix[glint_core[0] - 1, glint_core[1] - 1] = CRIT_GOLD
    pix[glint_core[0] + 1, glint_core[1] + 1] = CRIT_GOLD
    pix[glint_core[0] + 1, glint_core[1] - 1] = CRIT_GOLD
    pix[glint_core[0] - 1, glint_core[1] + 1] = CRIT_GOLD

    # 5. Droplet of arterial blood dripping from bottom scar
    pix[8, 23] = BLOOD_CORE
    pix[8, 24] = BLOOD_DEEP
    pix[8, 25] = BLOOD_DARK

    # 6. Apply clean 1px dark ink outline
    outlined = add_ink_outline(im)
    return outlined

def process_image_generator_result(raw_path):
    """Processes an AI-generated image on magenta background into 32x32 clean pixel art."""
    if not os.path.exists(raw_path):
        return None
    raw = Image.open(raw_path).convert("RGBA")
    
    # Target size: 32x32
    # First crop to bounding box of non-magenta if needed, or resize
    # Magenta threshold: R>180, G<70, B>180
    w, h = raw.size
    
    # Resize directly with high-quality downsampling, then crisp up
    small = raw.resize((32, 32), Image.Resampling.LANCZOS)
    pix = small.load()
    
    out = Image.new("RGBA", (32, 32), TRANS)
    dst = out.load()
    
    for y in range(32):
        for x in range(32):
            r, g, b, a = pix[x, y]
            # Chroma key magenta
            is_magenta = (r > 160 and g < 90 and b > 160) or (r > 200 and g < 120 and b > 200)
            if is_magenta or a < 128:
                dst[x, y] = TRANS
            else:
                dst[x, y] = (r, g, b, 255)
                
    return add_ink_outline(out)

def deploy_icon(img):
    os.makedirs(ICONS_DIR, exist_ok=True)
    target_path = os.path.join(ICONS_DIR, "icon_battle-scars.png")
    img.save(target_path)
    print(f"Saved {target_path} (size: {img.size})")
    
    # Update manifest.json
    with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
        manifest = json.load(f)
        
    sprites = manifest.setdefault("sprites", {})
    entry = {
        "file": "icons/icon_battle-scars.png",
        "name": "Battle Scars Icon",
        "frameW": 32,
        "frameH": 32,
        "frames": 1,
        "anchor": [16, 16]
    }
    sprites["icons/icon_battle-scars.png"] = entry
    
    with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
    print(f"Updated {MANIFEST_PATH} with icons/icon_battle-scars.png")

if __name__ == "__main__":
    raw_file = sys.argv[1] if len(sys.argv) > 1 else None
    if raw_file and os.path.exists(raw_file):
        print(f"Processing generated image from {raw_file}...")
        icon = process_image_generator_result(raw_file)
    else:
        print("Generating bespoke handcrafted 32x32 pixel art icon for Battle Scars...")
        icon = build_bespoke_battle_scars()
        
    deploy_icon(icon)
