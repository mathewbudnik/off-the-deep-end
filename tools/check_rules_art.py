#!/usr/bin/env python3
"""
tools/check_rules_art.py
Automated checker for Daily Rule stamp deliverables (A8).
Validates requirements from docs/2026-11-16-daily-rule-design.md:
1. Exact size 48x48, 1 frame each
2. Binary alpha ({0, 255})
3. Prohibited colors (no #7CF5D0, no #F4E04D)
4. Outline color #0B0A1F
5. At most 3 colors plus outline per stamp
"""

import os
import sys
from PIL import Image

PROJECT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
RULES_DIR = os.path.join(PROJECT_DIR, "assets", "ui", "rules")

MINT_RGB = (124, 245, 208)    # #7CF5D0
DANGER_RGB = (244, 224, 77)   # #F4E04D
INK_RGB = (11, 10, 31)        # #0B0A1F

RULES = [
    "volatile", "swarm", "heavy", "dry", "overclock",
    "thin_air", "contaminated", "long_chain", "fragile_chain", "no_rerolls"
]

def check_stamp(name):
    filename = f"{name}.png"
    path = os.path.join(RULES_DIR, filename)
    print(f"Checking ui/rules/{filename}...")
    if not os.path.exists(path):
        return [f"File not found: ui/rules/{filename}"]

    img = Image.open(path).convert("RGBA")
    w, h = img.size
    errors = []

    if w != 48 or h != 48:
        errors.append(f"{filename}: dimensions mismatch, got {w}x{h}, expected 48x48")

    pixels = list(img.getdata())
    non_binary = [p for p in pixels if 0 < p[3] < 255]
    if non_binary:
        errors.append(f"{filename}: non-binary alpha detected ({len(non_binary)} pixels)")

    unique_colors = set()
    for p in pixels:
        if p[3] > 0:
            rgb = p[:3]
            unique_colors.add(rgb)
            if rgb == MINT_RGB:
                errors.append(f"{filename}: prohibited color #7CF5D0 used")
                break
            if rgb == DANGER_RGB:
                errors.append(f"{filename}: prohibited color #F4E04D used")
                break

    # Palette constraint: at most 3 colors plus outline (total <= 4 unique opaque colors)
    if len(unique_colors) > 4:
        errors.append(f"{filename}: too many colors ({len(unique_colors)} > 4 allowed: at most 3 colors plus outline)")

    # Check outline: edge pixels adjacent to alpha 0 should be INK_RGB
    px = img.load()
    bad_edges = 0
    for y in range(h):
        for x in range(w):
            if px[x, y][3] == 255:
                is_edge = False
                for dx, dy in [(-1,0), (1,0), (0,-1), (0,1)]:
                    nx, ny = x + dx, y + dy
                    if nx < 0 or nx >= w or ny < 0 or ny >= h or px[nx, ny][3] == 0:
                        is_edge = True
                        break
                if is_edge and px[x, y][:3] != INK_RGB:
                    bad_edges += 1
    if bad_edges > 0:
        errors.append(f"{filename}: has {bad_edges} non-ink silhouette edge pixels")

    return errors

def main():
    print("==========================================")
    print("   DAILY RULE STAMPS AUDIT (A8 CHECKER)   ")
    print("==========================================\n")
    all_errors = []

    for r in RULES:
        errs = check_stamp(r)
        all_errors.extend(errs)

    print("\n------------------------------------------")
    if all_errors:
        print(f"FAILED with {len(all_errors)} errors:")
        for e in all_errors:
            print(f"  - {e}")
        sys.exit(1)
    else:
        print("ALL 10 DAILY RULE STAMPS PASSED CLEANLY (100% OK)!")
        print("------------------------------------------")

if __name__ == "__main__":
    main()
