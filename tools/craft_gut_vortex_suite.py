#!/usr/bin/env python3
"""
craft_gut_vortex_suite.py
Generates the complete Black Hole Burps Gut Vortex sprite suite across all three scaling sizes:
1. fx/gut_vortex_s.png (96x96 frame, 8 frames @ 12 fps, anchor [48, 48], covers r <= 60)
2. fx/gut_vortex_m.png (160x160 frame, 8 frames @ 10 fps, anchor [80, 80], covers r 60-90)
3. fx/gut_vortex_l.png (224x224 frame, 8 frames @ 8 fps, anchor [112, 112], covers r 90-110+)
4. fx/gut_vortex_open.png (80x80 frame, 5 frames @ 15 fps, anchor [40, 40], opening burst)
5. fx/gut_vortex_close.png (224x224 frame, 6 frames @ 12 fps, anchor [112, 112], collapse & puff)
6. fx/vortex_held.png (32x32 frame, 4 frames @ 12 fps, anchor [16, 16], held foe streaks)

Strict Guardrails:
- 100% Binary Alpha (0 or 255)
- Exact Palette from src/render/palette.js
- Seamless 8-frame loop for s, m, and l
"""

import os
import math
import json
from PIL import Image

REPO_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
MYTHICS_WORKTREE = os.path.join(REPO_ROOT, ".claude", "worktrees", "mythics")

INK = (7, 6, 15, 255)
TRANS = (0, 0, 0, 0)

PAL = {
    "ink": (7, 6, 15, 255),
    "white": (255, 255, 255, 255),
    "abyss": (11, 10, 31, 255),
    "deep": (21, 19, 58, 255),
    "plate": (35, 32, 85, 255),
    "sheen": (58, 76, 143, 255),
    "gravity": (77, 123, 255, 255),
    "gravity_hi": (140, 180, 255, 255),
    "mythic_purp": (192, 132, 252, 255),
    "mythic_hi": (230, 200, 255, 255),
    "flesh_dark": (45, 35, 55, 255),
    "flesh_mid": (77, 63, 99, 255),
    "flesh_hi": (111, 90, 134, 255),
    "flesh_pink": (176, 143, 138, 255),
    "smoke_dark": (58, 53, 80, 255),
    "smoke_mid": (94, 107, 138, 255),
    "smoke_hi": (148, 160, 184, 255)
}

def add_outline(img):
    w, h = img.size
    src = img.load()
    out = Image.new("RGBA", (w, h), TRANS)
    dst = out.load()
    for y in range(h):
        for x in range(w):
            if src[x, y][3] > 0:
                dst[x, y] = src[x, y]
    for y in range(h):
        for x in range(w):
            if src[x, y][3] == 0:
                for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h:
                        if src[nx, ny][3] == 255 and src[nx, ny] != INK:
                            dst[x, y] = INK
                            break
    return out

def generate_vortex_loop(frame_size, max_r, num_frames=8):
    total_w = frame_size * num_frames
    sheet = Image.new("RGBA", (total_w, frame_size), TRANS)
    cx, cy = frame_size // 2, frame_size // 2
    
    r_rim = max_r
    r_flesh = int(max_r * 0.78)
    r_grav = int(max_r * 0.44)
    r_void = int(max_r * 0.22)
    
    for f in range(num_frames):
        ox = f * frame_size
        phi = f * (2.0 * math.pi / num_frames)
        frame_img = Image.new("RGBA", (frame_size, frame_size), TRANS)
        pix = frame_img.load()
        
        for dy in range(-cx + 1, cx):
            for dx in range(-cy + 1, cy):
                d = math.hypot(dx, dy)
                if d <= r_rim:
                    angle = math.atan2(dy, dx)
                    # Logarithmic spiral that plunges inward as phi advances
                    spiral = (6.0 * angle - d * 0.35 + phi) % (math.pi * 2)
                    fold = math.sin(spiral)
                    
                    px, py = cx + dx, cy + dy
                    if d > r_flesh:
                        # Outer muscular sphincter rim
                        if fold > 0.35:
                            pix[px, py] = PAL["flesh_hi"]
                        elif fold > -0.25:
                            pix[px, py] = PAL["flesh_mid"]
                        else:
                            pix[px, py] = PAL["flesh_dark"]
                    elif d > r_grav:
                        # Inner wet ribbed throat folds plunging inward
                        if fold > 0.45:
                            pix[px, py] = PAL["flesh_pink"]
                        elif fold > -0.2:
                            pix[px, py] = PAL["flesh_mid"]
                        else:
                            pix[px, py] = PAL["flesh_dark"]
                    elif d > r_void:
                        # Gravity event horizon: vortex shear with blue accretion
                        shear = math.sin(angle * 4.0 + d * 0.4 - phi * 1.5)
                        if shear > 0.4:
                            pix[px, py] = PAL["gravity_hi"]
                        elif shear > -0.2:
                            pix[px, py] = PAL["gravity"]
                        else:
                            pix[px, py] = PAL["plate"]
                    else:
                        # Deep abyss singularity
                        pix[px, py] = PAL["abyss"]
                        
        # Mythic 4-point star glints orbiting the event horizon
        orbit_r = (r_flesh + r_grav) // 2
        for i, base_ang in enumerate([0.5, 2.6, 4.7]):
            cur_ang = base_ang + phi
            gx = int(cx + math.cos(cur_ang) * orbit_r)
            gy = int(cy + math.sin(cur_ang) * orbit_r)
            if 1 <= gx < frame_size - 1 and 1 <= gy < frame_size - 1:
                pix[gx, gy] = PAL["white"]
                for ox_s, oy_s in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                    pix[gx + ox_s, gy + oy_s] = PAL["mythic_purp"]

        frame_img = add_outline(frame_img)
        sheet.paste(frame_img, (ox, 0))
        
    return sheet

def generate_vortex_open():
    # 80x80 frame, 5 frames (total 400x80)
    fw, fh, n = 80, 80, 5
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cx, cy = fw // 2, fh // 2
    
    for f in range(n):
        ox = f * fw
        progress = (f + 1) / n
        r_current = int(8 + progress * 26)
        frame_img = Image.new("RGBA", (fw, fh), TRANS)
        pix = frame_img.load()
        
        for dy in range(-cx + 1, cx):
            for dx in range(-cy + 1, cy):
                d = math.hypot(dx, dy)
                if d <= r_current:
                    angle = math.atan2(dy, dx)
                    spiral = (5.0 * angle - d * 0.4 + f * 1.2) % (math.pi * 2)
                    fold = math.sin(spiral)
                    px, py = cx + dx, cy + dy
                    if d > r_current * 0.65:
                        pix[px, py] = PAL["flesh_hi"] if fold > 0.2 else PAL["flesh_mid"]
                    elif d > r_current * 0.3:
                        pix[px, py] = PAL["gravity_hi"] if fold > 0 else PAL["gravity"]
                    else:
                        pix[px, py] = PAL["abyss"]
                        
        # Burst particles
        if f > 0:
            for p_ang in [0.8, 2.1, 3.5, 4.9]:
                p_dist = r_current + f * 3
                px = int(cx + math.cos(p_ang) * p_dist)
                py = int(cy + math.sin(p_ang) * p_dist)
                if 1 <= px < fw - 1 and 1 <= py < fh - 1:
                    pix[px, py] = PAL["mythic_purp"]
                    pix[px, py - 1] = PAL["white"]
                    
        frame_img = add_outline(frame_img)
        sheet.paste(frame_img, (ox, 0))
        
    return sheet

def generate_vortex_close():
    # 224x224 frame, 6 frames (total 1344x224)
    fw, fh, n = 224, 224, 6
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cx, cy = fw // 2, fh // 2
    
    for f in range(n):
        ox = f * fw
        frame_img = Image.new("RGBA", (fw, fh), TRANS)
        pix = frame_img.load()
        
        if f < 4:
            # Imploding singularity: collapses from 104 down to 10
            r_cur = int(104 * (1.0 - (f / 3.5) * 0.88))
            for dy in range(-cx + 1, cx):
                for dx in range(-cy + 1, cy):
                    d = math.hypot(dx, dy)
                    if d <= r_cur:
                        angle = math.atan2(dy, dx)
                        spiral = (6.0 * angle - d * 0.3 + f * 2.0) % (math.pi * 2)
                        fold = math.sin(spiral)
                        px, py = cx + dx, cy + dy
                        if d > r_cur * 0.7:
                            pix[px, py] = PAL["flesh_dark"] if fold > 0 else PAL["plate"]
                        elif d > r_cur * 0.35:
                            pix[px, py] = PAL["gravity"]
                        else:
                            pix[px, py] = PAL["abyss"]
        else:
            # The Burp: puff of gaseous abyssal smoke & vapor bubbles
            puff_prog = (f - 3) / 2.0
            r_puff = int(20 + puff_prog * 45)
            for dy in range(-cx + 1, cx):
                for dx in range(-cy + 1, cy):
                    d = math.hypot(dx, dy)
                    if d <= r_puff:
                        noise = math.sin(dx * 0.35) * math.cos(dy * 0.35)
                        if noise > 0.2:
                            px, py = cx + dx, cy + dy
                            if d > r_puff * 0.6:
                                pix[px, py] = PAL["smoke_mid"]
                            else:
                                pix[px, py] = PAL["smoke_hi"] if noise > 0.5 else PAL["smoke_dark"]
                                
        frame_img = add_outline(frame_img)
        sheet.paste(frame_img, (ox, 0))
        
    return sheet

def generate_vortex_held():
    # 32x32 frame, 4 frames (total 128x32)
    fw, fh, n = 32, 32, 4
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cx, cy = fw // 2, fh // 2
    
    for f in range(n):
        ox = f * fw
        frame_img = Image.new("RGBA", (fw, fh), TRANS)
        pix = frame_img.load()
        
        # 3 spaghettification gravity streak filaments being pulled inward
        for s_idx, (start_x, start_y) in enumerate([(4, 6), (6, 16), (4, 24)]):
            wave = math.sin(f * 1.5 + s_idx) * 2.5
            for step in range(18):
                sx = int(start_x + step)
                sy = int(start_y + (cy - start_y) * (step / 18.0) + wave * (1 - step / 18.0))
                if 0 <= sx < fw and 0 <= sy < fh:
                    if step < 6:
                        pix[sx, sy] = PAL["gravity"]
                    elif step < 14:
                        pix[sx, sy] = PAL["gravity_hi"]
                    else:
                        pix[sx, sy] = PAL["white"]
                        
        frame_img = add_outline(frame_img)
        sheet.paste(frame_img, (ox, 0))
        
    return sheet

def main():
    print("Crafting Black Hole Burps Gut Vortex sprite sheets across all 3 scales...")
    
    # 1. Small (covers r <= 60, frame 96x96, radius 44)
    vortex_s = generate_vortex_loop(96, 44, 8)
    # 2. Medium (covers r 60-90, frame 160x160, radius 74)
    vortex_m = generate_vortex_loop(160, 74, 8)
    # 3. Large (covers r 90-110+, frame 224x224, radius 104)
    vortex_l = generate_vortex_loop(224, 104, 8)
    
    # 4. Open burst
    vortex_open = generate_vortex_open()
    # 5. Collapse & puff
    vortex_close = generate_vortex_close()
    # 6. Held streaks
    vortex_held = generate_vortex_held()
    
    targets = [
        os.path.join(REPO_ROOT, "assets", "fx"),
        os.path.join(MYTHICS_WORKTREE, "assets", "fx")
    ]
    
    sheets = [
        ("gut_vortex_s.png", vortex_s, 96, 96, 8, [48, 48], 12, True, "Black Hole Burps Gut Vortex Small"),
        ("gut_vortex_m.png", vortex_m, 160, 160, 8, [80, 80], 10, True, "Black Hole Burps Gut Vortex Medium"),
        ("gut_vortex_l.png", vortex_l, 224, 224, 8, [112, 112], 8, True, "Black Hole Burps Gut Vortex Large"),
        ("gut_vortex_open.png", vortex_open, 80, 80, 5, [40, 40], 15, False, "Black Hole Burps Opening Burst"),
        ("gut_vortex_close.png", vortex_close, 224, 224, 6, [112, 112], 12, False, "Black Hole Burps Collapse & Puff"),
        ("vortex_held.png", vortex_held, 32, 32, 4, [16, 16], 12, True, "Black Hole Burps Held Spaghettification Streaks")
    ]
    
    for tdir in targets:
        os.makedirs(tdir, exist_ok=True)
        for fname, img, fw, fh, frames, anchor, fps, loop, desc in sheets:
            fpath = os.path.join(tdir, fname)
            img.save(fpath)
            print(f"Saved: {fpath} ({img.size})")
            
    # Register in manifest.json for both trees
    manifest_targets = [
        os.path.join(REPO_ROOT, "assets", "manifest.json"),
        os.path.join(MYTHICS_WORKTREE, "assets", "manifest.json")
    ]
    
    new_entries = {}
    for fname, img, fw, fh, frames, anchor, fps, loop, desc in sheets:
        rel_key = f"fx/{fname}"
        new_entries[rel_key] = {
            "file": rel_key,
            "name": desc,
            "frameW": fw,
            "frameH": fh,
            "frames": frames,
            "anchor": anchor,
            "fps": fps,
            "loop": loop
        }
        
    for mpath in manifest_targets:
        if os.path.exists(mpath):
            with open(mpath, "r", encoding="utf-8") as f:
                manifest = json.load(f)
            manifest["sprites"].update(new_entries)
            with open(mpath, "w", encoding="utf-8") as f:
                json.dump(manifest, f, indent=2)
            print(f"Updated {mpath} with {len(new_entries)} vortex sheet entries!")

if __name__ == "__main__":
    main()
