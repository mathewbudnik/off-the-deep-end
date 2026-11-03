#!/usr/bin/env python3
"""
tools/deploy_authentic_basic_enemies.py
Extracts, palettes-snaps, and deploys authentic 16-bit pixel art sprite sheets
for Runner ("the blue guy") and Swarmer ("the coral bio-mite"):
- runner_idle.png (40x48, 4 frames @ 4 fps)
- runner_move.png (40x48, 6 frames @ 10 fps)
- runner_attack.png (40x48, 4 frames @ 11 fps)
- runner_flinch.png (40x48, 2 frames @ 10 fps)
- swarmer_idle.png (32x32, 4 frames @ 4 fps)
- swarmer_move.png (32x32, 6 frames @ 10 fps)
- swarmer_attack.png (32x32, 4 frames @ 11 fps)
- swarmer_flinch.png (32x32, 2 frames @ 10 fps)
"""

import os
import json
import re
from PIL import Image

REPO_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
SRC_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074"

PALETTE_HEX = [
    "#7CF5D0", "#3FC9A4", "#D9FFF3", "#120E2A", "#E8FFFA", "#B9A4FF", "#8B76D9",
    "#0B0A1F", "#15133A", "#232055", "#2F2B6B", "#3A4C8F",
    "#6F5A86", "#4D3F63", "#5E6B8A", "#CDBFAE", "#B08F8A", "#9C93B5",
    "#FFB59A", "#FF9EC7", "#FFB36B",
    "#FFFFFF", "#F4E04D", "#FF4058", "#FF4D6D", "#3A2228", "#FFB3C1",
    "#FF8A1A", "#A8FF3E", "#C06BFF", "#7FE6FF", "#4D7BFF",
    "#07060F", "#F4F1E8", "#3EC1FF", "#B05CFF", "#FF9F1A", "#FFE03A", "#5BE38A", "#9A98B0",
    "#D9D3E6", "#2A2340", "#6B6480", "#B9B2C8"
]
PALETTE_RGB = [tuple(int(h[i:i+2], 16) for i in (1, 3, 5)) for h in PALETTE_HEX]

def is_magenta(rgb):
    r, g, b = rgb[:3]
    return r > 165 and b > 165 and g < 115 and abs(r - b) < 85

def snap_color(rgb):
    r, g, b = rgb[:3]
    best_dist = float("inf")
    best_col = PALETTE_RGB[0]
    for pr, pg, pb in PALETTE_RGB:
        dist = 0.3 * (r - pr)**2 + 0.59 * (g - pg)**2 + 0.11 * (b - pb)**2
        if dist < best_dist:
            best_dist = dist
            best_col = (pr, pg, pb)
    return best_col

def extract_and_snap(sheet_img, x0, y0, x1, y1, target_w, target_h, anchor_x, anchor_y, fit_h):
    crop = sheet_img.crop((x0, y0, x1, y1))
    cw, ch = crop.size
    
    # Trim magenta borders
    left, top, right, bottom = cw, ch, 0, 0
    for y in range(ch):
        for x in range(cw):
            if not is_magenta(crop.getpixel((x, y))):
                if x < left: left = x
                if x > right: right = x
                if y < top: top = y
                if y > bottom: bottom = y
    if right < left or bottom < top:
        return Image.new("RGBA", (target_w, target_h), (0, 0, 0, 0))
        
    trimmed = crop.crop((left, top, right + 1, bottom + 1))
    tw, th = trimmed.size
    
    scale = fit_h / th
    sw = max(1, int(round(tw * scale)))
    sh = fit_h
    scaled = trimmed.resize((sw, sh), Image.BOX)
    
    frame = Image.new("RGBA", (target_w, target_h), (0, 0, 0, 0))
    px = anchor_x - sw // 2
    py = anchor_y - sh
    
    for y in range(sh):
        for x in range(sw):
            rgb = scaled.getpixel((x, y))[:3]
            if not is_magenta(rgb):
                col = snap_color(rgb)
                fx = px + x
                fy = py + y
                if 0 <= fx < target_w and 0 <= fy < target_h:
                    frame.putpixel((fx, fy), col + (255,))
                    
    # 1px ink border for maximum contrast against arena floor
    ink = (7, 6, 15, 255)
    outlined = frame.copy()
    for y in range(target_h):
        for x in range(target_w):
            if frame.getpixel((x, y))[3] == 0:
                has_solid = False
                for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < target_w and 0 <= ny < target_h:
                        if frame.getpixel((nx, ny))[3] == 255 and frame.getpixel((nx, ny)) != ink:
                            has_solid = True
                            break
                if has_solid:
                    outlined.putpixel((x, y), ink)
                    
    return outlined

def make_flinch(frame0, target_w, target_h, anchor_x, anchor_y):
    # 2 frames: frame 0 tilted/squashed with hit flash; frame 1 recovering
    f0 = Image.new("RGBA", (target_w, target_h), (0, 0, 0, 0))
    # Slight upward/backward nudge (squash y by 2px, tilt back)
    for y in range(target_h):
        for x in range(target_w):
            p = frame0.getpixel((x, y))
            if p[3] == 255:
                # Flash highlights to white / flash yellow
                col = (255, 255, 255, 255) if (p[0] + p[1] + p[2] > 380) else p
                ny = max(0, min(target_h - 1, y - 2))
                nx = max(0, min(target_w - 1, x - 1))
                f0.putpixel((nx, ny), col)
                
    f1 = frame0.copy()
    flinch = Image.new("RGBA", (target_w * 2, target_h), (0, 0, 0, 0))
    flinch.paste(f0, (0, 0))
    flinch.paste(f1, (target_w, 0))
    return flinch

def main():
    print("=== Processing Runner (The Blue Guy) ===")
    runner_src = Image.open(os.path.join(SRC_DIR, "runner_spritesheet_1793666507640.jpg")).convert("RGB")
    
    # 1. Move (6 frames)
    move_boxes = [(22, 45, 236, 232), (244, 45, 459, 232), (481, 45, 680, 232), (690, 45, 903, 232), (926, 45, 1126, 232), (1135, 45, 1350, 232)]
    runner_move = Image.new("RGBA", (40 * 6, 48), (0, 0, 0, 0))
    for i, box in enumerate(move_boxes):
        f = extract_and_snap(runner_src, box[0], box[1], box[2], box[3], 40, 48, 20, 44, fit_h=34)
        runner_move.paste(f, (i * 40, 0))
    runner_move.save(os.path.join(REPO_ROOT, "assets/mutants/runner_move.png"))
    print("Saved assets/mutants/runner_move.png (240x48)")
    
    # 2. Attack (4 frames)
    attack_boxes = [(60, 295, 347, 490), (389, 295, 694, 490), (716, 295, 1018, 490), (1029, 295, 1299, 490)]
    runner_attack = Image.new("RGBA", (40 * 4, 48), (0, 0, 0, 0))
    for i, box in enumerate(attack_boxes):
        f = extract_and_snap(runner_src, box[0], box[1], box[2], box[3], 40, 48, 20, 44, fit_h=35)
        runner_attack.paste(f, (i * 40, 0))
    runner_attack.save(os.path.join(REPO_ROOT, "assets/mutants/runner_attack.png"))
    print("Saved assets/mutants/runner_attack.png (160x48)")
    
    # 3. Idle (4 frames)
    idle_boxes = [(71, 500, 330, 750), (395, 500, 654, 750), (719, 500, 978, 750), (1043, 500, 1302, 750)]
    runner_idle = Image.new("RGBA", (40 * 4, 48), (0, 0, 0, 0))
    idle_f0 = None
    for i, box in enumerate(idle_boxes):
        f = extract_and_snap(runner_src, box[0], box[1], box[2], box[3], 40, 48, 20, 44, fit_h=34)
        if i == 0: idle_f0 = f
        runner_idle.paste(f, (i * 40, 0))
    runner_idle.save(os.path.join(REPO_ROOT, "assets/mutants/runner_idle.png"))
    print("Saved assets/mutants/runner_idle.png (160x48)")
    
    # 4. Flinch (2 frames)
    runner_flinch = make_flinch(idle_f0, 40, 48, 20, 44)
    runner_flinch.save(os.path.join(REPO_ROOT, "assets/mutants/runner_flinch.png"))
    print("Saved assets/mutants/runner_flinch.png (80x48)")
    
    print("\n=== Processing Swarmer (The Coral Bio-Mite) ===")
    swarmer_src = Image.open(os.path.join(SRC_DIR, "swarmer_spritesheet_v3_1793666560700.jpg")).convert("RGB")
    
    # 1. Move (6 frames)
    s_move_boxes = [(46, 37, 235, 221), (264, 37, 442, 221), (470, 37, 671, 221), (694, 37, 900, 221), (934, 37, 1118, 221), (1170, 37, 1330, 221)]
    swarmer_move = Image.new("RGBA", (32 * 6, 32), (0, 0, 0, 0))
    for i, box in enumerate(s_move_boxes):
        f = extract_and_snap(swarmer_src, box[0], box[1], box[2], box[3], 32, 32, 16, 28, fit_h=23)
        swarmer_move.paste(f, (i * 32, 0))
    swarmer_move.save(os.path.join(REPO_ROOT, "assets/mutants/swarmer_move.png"))
    print("Saved assets/mutants/swarmer_move.png (192x32)")
    
    # 2. Attack (4 frames)
    s_attack_boxes = [(86, 289, 310, 485), (424, 289, 648, 485), (745, 289, 964, 485), (1078, 289, 1290, 485)]
    swarmer_attack = Image.new("RGBA", (32 * 4, 32), (0, 0, 0, 0))
    for i, box in enumerate(s_attack_boxes):
        f = extract_and_snap(swarmer_src, box[0], box[1], box[2], box[3], 32, 32, 16, 28, fit_h=25)
        swarmer_attack.paste(f, (i * 32, 0))
    swarmer_attack.save(os.path.join(REPO_ROOT, "assets/mutants/swarmer_attack.png"))
    print("Saved assets/mutants/swarmer_attack.png (128x32)")
    
    # 3. Idle (4 frames)
    s_idle_boxes = [(91, 500, 287, 750), (424, 500, 620, 750), (746, 500, 952, 750), (1080, 500, 1284, 750)]
    swarmer_idle = Image.new("RGBA", (32 * 4, 32), (0, 0, 0, 0))
    s_idle_f0 = None
    for i, box in enumerate(s_idle_boxes):
        f = extract_and_snap(swarmer_src, box[0], box[1], box[2], box[3], 32, 32, 16, 28, fit_h=22)
        if i == 0: s_idle_f0 = f
        swarmer_idle.paste(f, (i * 32, 0))
    swarmer_idle.save(os.path.join(REPO_ROOT, "assets/mutants/swarmer_idle.png"))
    print("Saved assets/mutants/swarmer_idle.png (128x32)")
    
    # 4. Flinch (2 frames)
    swarmer_flinch = make_flinch(s_idle_f0, 32, 32, 16, 28)
    swarmer_flinch.save(os.path.join(REPO_ROOT, "assets/mutants/swarmer_flinch.png"))
    print("Saved assets/mutants/swarmer_flinch.png (64x32)")
    
    # Update manifest.json
    manifest_path = os.path.join(REPO_ROOT, "assets/manifest.json")
    with open(manifest_path, "r") as mf:
        data = json.load(mf)
        
    sprites = data.get("sprites", data)
    
    # Add runner_attack
    sprites["mutants/runner_attack.png"] = {
        "file": "mutants/runner_attack.png",
        "name": "Runner Claw Strike",
        "frameW": 40,
        "frameH": 48,
        "frames": 4,
        "anchor": [20, 44],
        "fps": 11,
        "loop": False
    }
    
    # Add swarmer_attack
    sprites["mutants/swarmer_attack.png"] = {
        "file": "mutants/swarmer_attack.png",
        "name": "Swarmer Mandible Chomp",
        "frameW": 32,
        "frameH": 32,
        "frames": 4,
        "anchor": [16, 28],
        "fps": 11,
        "loop": False
    }
    
    with open(manifest_path, "w") as mf:
        json.dump(data, mf, indent=2)
    print("\nUpdated assets/manifest.json with runner_attack.png and swarmer_attack.png")

if __name__ == "__main__":
    main()
