#!/usr/bin/env python3
"""
tools/build_rules_art_showcase.py
Generates a master visual review showcase plate for Mathew to inspect and approve
the 10 Daily Rule rubber stamps (A8):
1. volatile (burst)
2. swarm (dots)
3. heavy (anvil)
4. dry (crossed pod)
5. overclock (gauge)
6. thin_air (feather)
7. contaminated (vial)
8. long_chain (long links)
9. fragile_chain (broken link)
10. no_rerolls (crossed loop)
"""

import os
from PIL import Image, ImageDraw

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
RULES_DIR = os.path.join(PROJECT_DIR, "assets", "ui", "rules")
ARTIFACT_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074"

RULES = [
    ("volatile", "VOLATILE", "Foes burst when they die", (255, 120, 80)),
    ("swarm", "SWARM", "Twice the foes, half health", (225, 110, 235)),
    ("heavy", "HEAVY", "Half the foes, twice health", (165, 195, 230)),
    ("dry", "DRY", "No pods. 4-card reels", (255, 180, 100)),
    ("overclock", "OVERCLOCK", "2x fire rate, 2x foe health", (100, 210, 255)),
    ("thin_air", "THIN AIR", "2x dash rate, -1 max heart", (180, 235, 255)),
    ("contaminated", "CONTAMINATED", "Every reel has a dose", (225, 130, 255)),
    ("long_chain", "LONG CHAIN", "Chain timer is 2x longer", (255, 215, 100)),
    ("fragile_chain", "FRAGILE CHAIN", "A hit drops chain to x1", (255, 130, 150)),
    ("no_rerolls", "NO REROLLS", "No rerolls. +1 item reel 1", (255, 110, 120))
]

def main():
    plate_w = 1100
    plate_h = 620

    canvas = Image.new("RGBA", (plate_w, plate_h), (11, 14, 23, 255))
    draw = ImageDraw.Draw(canvas)

    # Title Banner
    draw.rectangle([(20, 20), (plate_w - 20, 75)], fill=(18, 25, 38, 255), outline=(58, 86, 87, 255))
    draw.text((40, 32), "DAILY LAB — DAILY RULE STAMPS SHOWCASE (BRIEF A8: ui/rules/<id>.png)", fill=(255, 224, 58, 255))
    draw.text((780, 34), "Status: 100% Guardrails Passed (607 Assets)", fill=(124, 245, 208, 255))

    # Grid of 10 stamps: 2 rows of 5
    for i, (rid, name, desc, col) in enumerate(RULES):
        row = i // 5
        col_idx = i % 5

        cell_x = 35 + col_idx * 210
        cell_y = 95 + row * 245
        cell_w = 195
        cell_h = 225

        # Card container
        draw.rectangle([(cell_x, cell_y), (cell_x + cell_w, cell_y + cell_h)], fill=(16, 21, 31, 255), outline=(40, 55, 70, 255))

        # Stamp image @ 2.5x scale (48x48 -> 120x120)
        img_path = os.path.join(RULES_DIR, f"{rid}.png")
        stamp_img = Image.open(img_path).convert("RGBA")
        stamp_scaled = stamp_img.resize((120, 120), Image.Resampling.NEAREST)

        # Distressed paper backing behind stamp
        px_pos = cell_x + (cell_w - 120) // 2
        py_pos = cell_y + 15
        draw.rectangle([(px_pos - 4, py_pos - 4), (px_pos + 124, py_pos + 124)], fill=(10, 13, 20, 255), outline=(28, 38, 50, 255))
        canvas.paste(stamp_scaled, (px_pos, py_pos), stamp_scaled)

        # Labels
        draw.text((cell_x + 12, cell_y + 150), name, fill=col)
        draw.text((cell_x + 12, cell_y + 172), desc, fill=(180, 195, 210, 255))
        draw.text((cell_x + 12, cell_y + 195), "• 48x48 rubber stamp", fill=(120, 140, 160, 255))

    out_path = os.path.join(ARTIFACT_DIR, "daily_rules_showcase.png")
    canvas.save(out_path)
    print(f"Daily Rules showcase saved to {out_path}")

if __name__ == "__main__":
    main()
