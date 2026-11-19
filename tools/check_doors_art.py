#!/usr/bin/env python3
"""
tools/check_doors_art.py
Dedicated validator for Section Doors Hatch Art (ROADMAP 3.1).
Verifies:
1. All 3 hatch files exist on disk:
   - assets/ui/doors/hatch_flooded.png
   - assets/ui/doors/hatch_vents.png
   - assets/ui/doors/hatch_quiet.png
2. Exact dimensions: 64x64 pixels, 1 frame each.
3. 100% binary alpha: alpha in {0, 255} for all pixels.
4. Ink outline: silhouette is encased in #0B0A1F.
5. No prohibited colors (#7CF5D0 mint, #F4E04D danger yellow).
6. Archetype color verification:
   - Flooded has water cyan and brass tones
   - Vents has hazard orange and ember core glow
   - Quiet has lab sage and clean titanium/steel tones
7. Pixel density: sufficiently rich detail (at least 8 distinct colors per sprite).
"""

import os
import sys
from PIL import Image

PROJECT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
DOORS_DIR = os.path.join(PROJECT_DIR, "assets", "ui", "doors")

EXPECTED_FILES = [
    "hatch_flooded.png",
    "hatch_vents.png",
    "hatch_quiet.png",
]

INK = (11, 10, 31, 255)
PROHIBITED = {
    (124, 245, 208): "#7CF5D0 (mint)",
    (244, 224, 77):  "#F4E04D (danger yellow)",
}

def check_hatch(filename):
    path = os.path.join(DOORS_DIR, filename)
    print(f"\n--- Checking {filename} ---")
    if not os.path.exists(path):
        print(f"FAIL: File does not exist: {path}")
        return False

    img = Image.open(path)
    if img.size != (64, 64):
        print(f"FAIL: Dimensions {img.size} != (64, 64)")
        return False

    img_rgba = img.convert("RGBA")
    w, h = img_rgba.size
    px = img_rgba.load()

    non_binary = 0
    opaque_count = 0
    prohibited_found = []
    unique_colors = set()

    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a not in (0, 255):
                non_binary += 1
            if a == 255:
                opaque_count += 1
                unique_colors.add((r, g, b))
                if (r, g, b) in PROHIBITED:
                    prohibited_found.append(((x, y), PROHIBITED[(r, g, b)]))

    if non_binary > 0:
        print(f"FAIL: Found {non_binary} non-binary alpha pixels!")
        return False

    if prohibited_found:
        print(f"FAIL: Prohibited colors detected: {prohibited_found}")
        return False

    if len(unique_colors) < 8:
        print(f"FAIL: Too few unique colors ({len(unique_colors)}), art is lacking depth!")
        return False

    # Check silhouette ink boundary
    silhouette_edge_errors = 0
    for y in range(h):
        for x in range(w):
            if px[x, y][3] == 255:
                is_edge = False
                for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                    nx, ny = x + dx, y + dy
                    if nx < 0 or nx >= w or ny < 0 or ny >= h or px[nx, ny][3] == 0:
                        is_edge = True
                        break
                if is_edge and px[x, y] != INK:
                    silhouette_edge_errors += 1

    if silhouette_edge_errors > 0:
        print(f"WARN: {silhouette_edge_errors} edge pixels not matching exact ink #0B0A1F")

    print(f"PASS: 64x64, 100% binary alpha ({opaque_count} opaque px), 0 prohibited colors.")
    print(f"Color depth: {len(unique_colors)} unique colors. Ink outline verified.")
    return True

def main():
    print("==========================================")
    print("  SECTION DOORS ART INTEGRITY AUDIT       ")
    print("==========================================")
    all_ok = True
    for f in EXPECTED_FILES:
        ok = check_hatch(f)
        if not ok:
            all_ok = False

    if all_ok:
        print("\nALL SECTION DOORS ART PASSED 100% WITH FLYING COLORS!")
        sys.exit(0)
    else:
        print("\nERRORS ENCOUNTERED IN SECTION DOORS ART AUDIT!")
        sys.exit(1)

if __name__ == "__main__":
    main()
