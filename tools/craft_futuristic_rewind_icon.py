#!/usr/bin/env python3
"""
craft_futuristic_rewind_icon.py
Generates the revised futuristic cyberpunk temporal stopwatch for icon_rewind-rift.png.
Matches Mathew's direction: "a little more futuristic, like a futuristic cyberpunk stopwatch or something of that sort."

Guardrails:
- 32x32 RGBA canvas
- 1px ink outline (#07060F)
- Binary alpha (0 or 255)
- Stepped value ramps, neon amber / cyan HUD accents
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

def create_cyberpunk_rewind_icon():
    im = Image.new("RGBA", (32, 32), TRANS)
    pix = im.load()
    
    # Palette
    CARBON_DARK = (15, 14, 28, 255)     # Deep chassis black
    STEEL_DARK = (42, 38, 80, 255)       # Bezel shadow
    STEEL_MID = (94, 107, 138, 255)      # Titanium midtone
    STEEL_HI = (148, 160, 184, 255)      # Titanium edge highlight
    STEEL_BRIGHT = (244, 241, 232, 255)  # Top-left specular rim
    
    HUD_VOID = (11, 10, 31, 255)         # OLED digital face
    HUD_CYAN = (127, 230, 255, 255)      # Neon holographic cyan
    HUD_CYAN_HI = (217, 255, 243, 255)
    
    AMBER_GLINT = (255, 240, 160, 255)   # Tachyon energy glint
    AMBER_NEON = (255, 179, 107, 255)    # Temporal amber HUD
    AMBER_CORE = (255, 138, 26, 255)     # Saturated chronon plasma
    AMBER_DARK = (180, 70, 10, 255)      # Deep amber shadow
    
    WHITE = (255, 255, 255, 255)
    MYTHIC_PURP = (192, 132, 252, 255)
    
    cx, cy = 15, 16
    
    # 1. Top Tactical Actuator Buttons (Chronograph Plungers)
    # Center-left main actuator crown
    pix[15, 2] = AMBER_NEON
    pix[14, 3] = STEEL_HI; pix[15, 3] = AMBER_CORE; pix[16, 3] = STEEL_MID
    pix[14, 4] = STEEL_MID; pix[15, 4] = STEEL_DARK; pix[16, 4] = STEEL_DARK
    
    # Angled right secondary tactical trigger
    pix[21, 3] = STEEL_BRIGHT; pix[22, 3] = STEEL_HI
    pix[20, 4] = STEEL_HI; pix[21, 4] = HUD_CYAN; pix[22, 4] = STEEL_MID
    pix[21, 5] = STEEL_MID; pix[22, 5] = STEEL_DARK
    
    # Angled left telemetry lanyard lug
    pix[9, 4] = STEEL_HI; pix[10, 4] = STEEL_MID
    pix[9, 5] = STEEL_MID; pix[10, 5] = STEEL_DARK
    
    # 2. Octagonal Titanium/Carbon Chassis Casing (radius ~10)
    for dy in range(-10, 11):
        for dx in range(-10, 11):
            px, py = cx + dx, cy + dy
            # Octagonal bounding test: |dx| <= 10 and |dy| <= 10 and |dx| + |dy| <= 15
            if abs(dx) <= 10 and abs(dy) <= 10 and (abs(dx) + abs(dy)) <= 15:
                # Outer bevel chamfer
                if (abs(dx) + abs(dy)) >= 13 or abs(dx) == 10 or abs(dy) == 10:
                    if dx + dy < -4:
                        pix[px, py] = STEEL_BRIGHT if (dx < -3 and dy < -3) else STEEL_HI
                    elif dx + dy < 4:
                        pix[px, py] = STEEL_MID
                    elif dx + dy < 8:
                        pix[px, py] = STEEL_DARK
                    else:
                        pix[px, py] = CARBON_DARK
                elif (abs(dx) + abs(dy)) >= 11 or abs(dx) >= 8 or abs(dy) >= 8:
                    # Inner carbon bumper ring
                    pix[px, py] = CARBON_DARK if (dx > 0 or dy > 0) else STEEL_DARK
                else:
                    # OLED Recessed HUD Screen
                    pix[px, py] = HUD_VOID

    # Corner mounting hex bolts
    for bx, by in [(-6, -6), (6, -6), (-6, 6)]:
        pix[cx + bx, cy + by] = STEEL_BRIGHT
        pix[cx + bx + 1, cy + by + 1] = CARBON_DARK

    # 3. Holographic Neon HUD Dial (Amber + Cyan)
    # Circular segmented tachymeter ring (radius ~6)
    for a in range(0, 360, 20):
        rad = a * 3.14159 / 180.0
        rx = int(cx + 6 * 1.0 * (1 if a in [0, 180] else 0.95) * math.cos(rad))
        ry = int(cy + 6 * 1.0 * (1 if a in [90, 270] else 0.95) * math.sin(rad))
        if (a // 20) % 2 == 0:
            pix[rx, ry] = AMBER_NEON
        else:
            pix[rx, ry] = AMBER_CORE

    # 4 Cardinal Digital Tick Nodes
    pix[cx, cy - 6] = HUD_CYAN; pix[cx, cy - 7] = HUD_CYAN_HI # 12 (top)
    pix[cx - 6, cy] = HUD_CYAN; pix[cx - 7, cy] = HUD_CYAN_HI # 9 (left)
    pix[cx, cy + 6] = AMBER_NEON                             # 6 (bottom)
    pix[cx + 6, cy] = AMBER_NEON                             # 3 (right)

    # 4. Central Holographic Reverse Chevron / Digital Hands
    # Reverse rotation counter-clockwise indicator arrows
    pix[cx - 1, cy - 1] = HUD_CYAN_HI
    pix[cx - 2, cy - 2] = HUD_CYAN
    pix[cx - 3, cy - 3] = HUD_CYAN
    pix[cx - 4, cy - 2] = HUD_CYAN_HI # chevron wing
    pix[cx - 2, cy - 4] = HUD_CYAN_HI # chevron wing

    # Reverse arc sweep line (amber tachyon vortex)
    pix[cx - 4, cy] = AMBER_NEON
    pix[cx - 3, cy + 2] = AMBER_NEON
    pix[cx - 1, cy + 3] = AMBER_CORE
    pix[cx + 1, cy + 3] = AMBER_CORE

    # Digital Center Glitch Counter (`< <`)
    pix[cx, cy] = WHITE
    pix[cx + 1, cy - 1] = AMBER_NEON
    pix[cx + 1, cy + 1] = AMBER_NEON

    # 5. Temporal Rupture Matrix: Diagonal Glass Fracture & Leaking Energy
    # High-impact zigzag fracture from upper-right down through center
    crack_pts = [(cx + 5, cy - 5), (cx + 3, cy - 4), (cx + 2, cy - 2), (cx + 1, cy), (cx, cy + 2), (cx - 1, cy + 4)]
    for x, y in crack_pts:
        pix[x, y] = WHITE
        pix[x + 1, y] = INK # hard shadow depth

    # Lower-Right Shattered Corner & Leaking Tachyon Sand / Particles
    # Breach gap in bottom-right bezel
    pix[cx + 5, cy + 5] = AMBER_GLINT
    pix[cx + 6, cy + 6] = WHITE
    pix[cx + 7, cy + 6] = AMBER_NEON
    pix[cx + 6, cy + 7] = AMBER_CORE
    pix[cx + 7, cy + 7] = AMBER_GLINT

    # Cascading high-energy amber particles & data bits streaming down
    cascade = [
        (cx + 6, cy + 8, AMBER_GLINT), (cx + 8, cy + 8, AMBER_NEON),
        (cx + 7, cy + 9, WHITE), (cx + 9, cy + 9, AMBER_CORE),
        (cx + 8, cy + 10, AMBER_NEON), (cx + 10, cy + 10, AMBER_GLINT),
        (cx + 7, cy + 11, AMBER_CORE), (cx + 9, cy + 11, AMBER_NEON), (cx + 11, cy + 11, WHITE),
        (cx + 8, cy + 12, AMBER_GLINT), (cx + 10, cy + 12, AMBER_CORE),
        (cx + 9, cy + 13, AMBER_NEON), (cx + 11, cy + 13, AMBER_GLINT),
        (cx + 10, cy + 14, AMBER_CORE)
    ]
    for x, y, col in cascade:
        if x < 32 and y < 32:
            pix[x, y] = col

    # Mythic 4-point star glint on the fracture point
    gx, gy = cx + 3, cy - 4
    pix[gx, gy] = WHITE
    pix[gx - 1, gy] = AMBER_GLINT; pix[gx + 1, gy] = AMBER_GLINT
    pix[gx, gy - 1] = MYTHIC_PURP; pix[gx, gy + 1] = MYTHIC_PURP

    im = add_outline(im)
    return im

def main():
    import math
    print("Crafting futuristic cyberpunk stopwatch for icon_rewind-rift...")
    icon = create_cyberpunk_rewind_icon()
    
    destinations = [
        os.path.join(REPO_ROOT, "assets", "icons", "icon_rewind-rift.png"),
        os.path.join(MYTHICS_WORKTREE, "assets", "icons", "icon_rewind-rift.png")
    ]
    for p in destinations:
        icon.save(p)
        print(f"Saved: {p} (32x32)")
        
    # Also save to artifact dir for review
    artifact_path = "/Users/mathewbudnik/.gemini/antigravity/brain/3670f79d-3c89-49fe-829b-5a7c74bcd317/mythic_key_art/icon_rewind-rift_cyberpunk.png"
    icon.save(artifact_path)
    print(f"Saved artifact preview: {artifact_path}")

if __name__ == "__main__":
    import math
    main()
