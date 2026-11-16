#!/usr/bin/env python3
"""
craft_new_item_icons.py
Crafts bespoke, authentic 16-bit retro pixel art icons for the two new items:
1. icons/icon_bloodrush.png (32x32, Kinetic / Blood red accent)
2. icons/icon_rewind-rift.png (32x32, Prismatic / Amber accent)

Adheres strictly to the art guardrails:
- 32x32 RGBA canvas
- 1px ink outline (#07060F)
- Binary alpha (0 or 255)
- Stepped 3-4 tone value ramps
- Top-left 1px rim highlight
"""

import os
import json
from PIL import Image

REPO_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
MYTHICS_WORKTREE = os.path.join(REPO_ROOT, ".claude", "worktrees", "mythics")

INK = (7, 6, 15, 255)
TRANS = (0, 0, 0, 0)

def add_outline(img):
    w, h = img.size
    src = img.load()
    out = Image.new("RGBA", (w, h), TRANS)
    dst = out.load()
    
    # Copy existing
    for y in range(h):
        for x in range(w):
            if src[x, y][3] > 0:
                dst[x, y] = src[x, y]
                
    # Outline around non-ink opaque pixels
    for y in range(h):
        for x in range(w):
            if src[x, y][3] == 0:
                # check 4-connected neighbors
                has_opaque = False
                for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h:
                        if src[nx, ny][3] == 255 and src[nx, ny] != INK:
                            has_opaque = True
                            break
                if has_opaque:
                    dst[x, y] = INK
    return out

def create_bloodrush_icon():
    im = Image.new("RGBA", (32, 32), TRANS)
    pix = im.load()
    
    # Palette
    STEEL_HI = (244, 241, 232, 255)
    STEEL_MID = (148, 160, 184, 255)
    STEEL_SHADE = (94, 107, 138, 255)
    STEEL_DARK = (42, 38, 80, 255)
    
    HANDLE_CORD = (60, 48, 75, 255)
    HANDLE_SHADE = (35, 28, 45, 255)
    BRASS = (255, 194, 51, 255)
    BRASS_SHADE = (180, 120, 30, 255)
    
    BLOOD_GLINT = (255, 163, 180, 255)
    BLOOD_HI = (255, 45, 85, 255)
    BLOOD_MID = (217, 20, 56, 255)
    BLOOD_DARK = (122, 12, 34, 255)
    
    SWIPE_ARC = (255, 100, 120, 255)
    
    # 1. Handle (bottom-left to center-left)
    # Pommel
    pix[6, 26] = BRASS
    pix[7, 26] = BRASS_SHADE
    pix[6, 27] = BRASS_SHADE
    
    # Grip shaft
    grip = [(7, 25), (8, 24), (8, 25), (9, 23), (9, 24), (10, 22), (10, 23), (11, 21), (11, 22)]
    for x, y in grip:
        pix[x, y] = HANDLE_CORD if (x + y) % 2 == 0 else HANDLE_SHADE
    
    # Crossguard
    guard = [(11, 19), (12, 20), (13, 21), (10, 21), (12, 19)]
    for x, y in guard:
        pix[x, y] = BRASS
    pix[13, 21] = BRASS_SHADE
    pix[10, 21] = BRASS_SHADE
    
    # 2. Hooked Flensing Blade
    # Blade body sweeps up and curves over
    blade_spine = [
        (12, 18), (13, 17), (14, 16), (15, 15), (16, 14), (17, 13), 
        (18, 12), (19, 11), (20, 10), (21, 9), (22, 8), (23, 7), (24, 7), (25, 8)
    ]
    for x, y in blade_spine:
        pix[x, y] = STEEL_HI
        
    blade_core = [
        (13, 18), (14, 17), (15, 16), (16, 15), (17, 14), (18, 13),
        (19, 12), (20, 11), (21, 10), (22, 9), (23, 8), (24, 8)
    ]
    for x, y in blade_core:
        pix[x, y] = STEEL_MID
        
    blade_under = [
        (14, 18), (15, 17), (16, 16), (17, 15), (18, 14), (19, 13),
        (20, 12), (21, 11), (22, 10), (23, 9)
    ]
    for x, y in blade_under:
        pix[x, y] = STEEL_SHADE

    blade_edge = [
        (15, 18), (16, 17), (17, 16), (18, 15), (19, 14), (20, 13), (21, 12)
    ]
    for x, y in blade_edge:
        pix[x, y] = STEEL_DARK

    # Talon Hook (curves down and back like a vicious gut hook)
    hook = [
        (25, 9), (26, 10), (26, 11), (25, 12), (24, 13), (23, 14), (22, 14)
    ]
    for x, y in hook:
        pix[x, y] = STEEL_HI if y <= 10 else STEEL_MID
    pix[24, 12] = STEEL_MID
    pix[23, 13] = STEEL_SHADE
    pix[22, 14] = STEEL_HI # sharp barb glint!

    # 3. Blood dripping off the barb & blade edge
    pix[22, 15] = BLOOD_HI
    pix[22, 16] = BLOOD_MID
    pix[21, 16] = BLOOD_DARK
    pix[21, 17] = BLOOD_MID
    pix[21, 18] = BLOOD_DARK

    # Blood on blade edge
    pix[19, 13] = BLOOD_MID
    pix[20, 12] = BLOOD_HI
    pix[21, 11] = BLOOD_GLINT
    pix[23, 10] = BLOOD_MID

    # 4. Three Blood Droplets Trailing in the Arc
    # Droplet 1 (large, close to blade)
    pix[17, 18] = BLOOD_GLINT
    pix[18, 18] = BLOOD_HI
    pix[17, 19] = BLOOD_MID
    pix[18, 19] = BLOOD_DARK

    # Droplet 2 (medium, mid-arc)
    pix[12, 14] = BLOOD_GLINT
    pix[13, 14] = BLOOD_HI
    pix[12, 15] = BLOOD_MID
    pix[13, 15] = BLOOD_DARK

    # Droplet 3 (small, trailing far behind)
    pix[7, 15] = BLOOD_HI
    pix[8, 15] = BLOOD_MID
    pix[7, 16] = BLOOD_DARK

    # Faint kinetic speed arc whispers
    pix[15, 8] = SWIPE_ARC
    pix[16, 7] = SWIPE_ARC
    pix[18, 6] = SWIPE_ARC
    pix[20, 5] = STEEL_HI # 4-point star mythic sparkle glint!
    pix[20, 4] = BLOOD_GLINT
    pix[20, 6] = BLOOD_GLINT
    pix[19, 5] = BLOOD_GLINT
    pix[21, 5] = BLOOD_GLINT

    im = add_outline(im)
    return im

def create_rewind_rift_icon():
    im = Image.new("RGBA", (32, 32), TRANS)
    pix = im.load()
    
    # Palette
    BRASS_HI = (255, 224, 122, 255)
    BRASS_MID = (212, 160, 52, 255)
    BRASS_SHADE = (140, 96, 24, 255)
    BRASS_DARK = (74, 48, 8, 255)
    
    FACE_HI = (255, 255, 245, 255)
    FACE_MID = (244, 235, 208, 255)
    FACE_SHADE = (210, 195, 160, 255)
    
    HAND_BLUED = (127, 230, 255, 255)
    HAND_DARK = (45, 95, 175, 255)
    
    AMBER_GLINT = (255, 240, 160, 255)
    AMBER_HI = (255, 179, 107, 255)
    AMBER_MID = (255, 138, 26, 255)
    AMBER_DARK = (180, 70, 10, 255)
    
    CRACK_WHITE = (255, 255, 255, 255)
    
    cx, cy = 15, 16
    R = 9
    
    # Top Crown & Ring
    pix[15, 3] = BRASS_HI
    pix[14, 4] = BRASS_HI; pix[16, 4] = BRASS_MID
    pix[14, 5] = BRASS_MID; pix[16, 5] = BRASS_SHADE
    pix[15, 5] = BRASS_HI # loop hole
    pix[15, 6] = BRASS_MID
    pix[14, 6] = BRASS_SHADE; pix[16, 6] = BRASS_DARK
    
    # Pocket watch body
    for dy in range(-R, R + 1):
        for dx in range(-R, R + 1):
            d2 = dx*dx + dy*dy
            px, py = cx + dx, cy + dy
            if d2 <= R*R:
                if d2 > (R - 2)*(R - 2):
                    # Bezel ring
                    if dx + dy < -4:
                        pix[px, py] = BRASS_HI
                    elif dx + dy < 4:
                        pix[px, py] = BRASS_MID
                    elif dx + dy < 8:
                        pix[px, py] = BRASS_SHADE
                    else:
                        pix[px, py] = BRASS_DARK
                else:
                    # Watch face
                    if dy < -1:
                        pix[px, py] = FACE_HI if (dx < 0) else FACE_MID
                    else:
                        pix[px, py] = FACE_MID if (dx < 0) else FACE_SHADE
                        
    # Radial tick marks at 12, 3, 6, 9
    pix[cx, cy - 6] = BRASS_DARK # 12
    pix[cx + 6, cy] = BRASS_DARK # 3
    pix[cx, cy + 6] = BRASS_DARK # 6
    pix[cx - 6, cy] = BRASS_DARK # 9
    
    # Center arbor pivot
    pix[cx, cy] = BRASS_DARK
    
    # Hands spinning backward (counter-clockwise)
    # Hour hand pointing to 10 o'clock (-3, -3)
    pix[cx - 1, cy - 1] = HAND_BLUED
    pix[cx - 2, cy - 2] = HAND_BLUED
    pix[cx - 3, cy - 3] = HAND_BLUED
    pix[cx - 4, cy - 3] = HAND_DARK
    
    # Minute hand pointing to 7 o'clock (-3, +4)
    pix[cx - 1, cy + 1] = HAND_BLUED
    pix[cx - 2, cy + 2] = HAND_BLUED
    pix[cx - 3, cy + 4] = HAND_BLUED
    pix[cx - 4, cy + 5] = HAND_DARK
    
    # Rewind motion swirl (counter-clockwise arrow arc)
    pix[cx + 2, cy - 4] = AMBER_HI
    pix[cx + 4, cy - 2] = AMBER_MID
    pix[cx + 4, cy + 1] = AMBER_DARK
    
    # Fracture Crack across crystal face (top-right across center to lower-left rim)
    cracks = [(cx + 4, cy - 5), (cx + 3, cy - 4), (cx + 2, cy - 2), (cx + 1, cy), (cx, cy + 1), (cx - 1, cy + 3), (cx - 2, cy + 5)]
    for x, y in cracks:
        pix[x, y] = CRACK_WHITE
        pix[x + 1, y] = INK # sharp shadow under crack
        
    # Broken gap at bottom rim & leaking amber sand
    # Break open the lower-right bezel
    pix[cx + 5, cy + 6] = AMBER_HI
    pix[cx + 6, cy + 7] = AMBER_GLINT
    pix[cx + 7, cy + 8] = AMBER_MID
    
    # Cascading sand grains streaming out
    sand = [
        (cx + 6, cy + 8), (cx + 7, cy + 9), (cx + 8, cy + 9), (cx + 8, cy + 10),
        (cx + 9, cy + 10), (cx + 7, cy + 11), (cx + 9, cy + 11), (cx + 10, cy + 11),
        (cx + 8, cy + 12), (cx + 10, cy + 12), (cx + 9, cy + 13), (cx + 11, cy + 13),
        (cx + 10, cy + 14)
    ]
    for i, (x, y) in enumerate(sand):
        if x < 32 and y < 32:
            pix[x, y] = AMBER_GLINT if i % 3 == 0 else (AMBER_HI if i % 2 == 0 else AMBER_MID)
            
    # Mythic 4-point star glint on the glass crack
    gx, gy = cx + 3, cy - 4
    pix[gx, gy] = CRACK_WHITE
    pix[gx - 1, gy] = AMBER_GLINT
    pix[gx + 1, gy] = AMBER_GLINT
    pix[gx, gy - 1] = AMBER_GLINT
    pix[gx, gy + 1] = AMBER_GLINT
    
    im = add_outline(im)
    return im

def main():
    print("Crafting bespoke pixel art icons for Bloodrush and Rewind Rift...")
    bloodrush = create_bloodrush_icon()
    rewind = create_rewind_rift_icon()
    
    # Save targets
    destinations = [
        os.path.join(REPO_ROOT, "assets", "icons"),
        os.path.join(MYTHICS_WORKTREE, "assets", "icons")
    ]
    
    for dest in destinations:
        if os.path.exists(dest):
            b_path = os.path.join(dest, "icon_bloodrush.png")
            r_path = os.path.join(dest, "icon_rewind-rift.png")
            bloodrush.save(b_path)
            rewind.save(r_path)
            print(f"Saved: {b_path} (32x32)")
            print(f"Saved: {r_path} (32x32)")
            
    # Register in manifest.json for both trees
    manifest_targets = [
        os.path.join(REPO_ROOT, "assets", "manifest.json"),
        os.path.join(MYTHICS_WORKTREE, "assets", "manifest.json")
    ]
    
    new_entries = {
        "icons/icon_bloodrush.png": {
            "file": "icons/icon_bloodrush.png",
            "name": "Bloodrush Flensing Blade",
            "frameW": 32,
            "frameH": 32,
            "frames": 1,
            "anchor": [16, 16],
            "fps": 1
        },
        "icons/icon_rewind-rift.png": {
            "file": "icons/icon_rewind-rift.png",
            "name": "Rewind Rift Chrono Dial",
            "frameW": 32,
            "frameH": 32,
            "frames": 1,
            "anchor": [16, 16],
            "fps": 1
        }
    }
    
    for mpath in manifest_targets:
        if os.path.exists(mpath):
            with open(mpath, "r", encoding="utf-8") as f:
                manifest = json.load(f)
            manifest["sprites"].update(new_entries)
            with open(mpath, "w", encoding="utf-8") as f:
                json.dump(manifest, f, indent=2)
            print(f"Updated {mpath} with 2 new icon entries!")

if __name__ == "__main__":
    main()
