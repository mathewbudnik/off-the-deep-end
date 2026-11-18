#!/usr/bin/env python3
"""
tools/check_slice2_art.py
Automated checker for Slice S2 art deliverables (A3 Ledger & A4 Burn)
Validates all requirements from docs/2026-11-16-art-brief-score-and-board.md:
1. Exact sizes and frame counts
2. Binary alpha ({0, 255})
3. Prohibited colors (no #7CF5D0, no #F4E04D)
4. No dark pixels inside ledger empty boxes (except rail sockets)
5. Burn center 180x24 at least 70% transparent in every frame
"""

import os
import sys
from PIL import Image

PROJECT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
ASSETS_DIR = os.path.join(PROJECT_DIR, "assets")

MINT_RGB = (124, 245, 208)    # #7CF5D0
DANGER_RGB = (244, 224, 77)   # #F4E04D

def check_image(path, expected_w, expected_h):
    print(f"Checking {os.path.relpath(path, PROJECT_DIR)}...")
    if not os.path.exists(path):
        return [f"File not found: {path}"]
    
    img = Image.open(path).convert("RGBA")
    w, h = img.size
    errors = []

    if w != expected_w or h != expected_h:
        errors.append(f"Dimensions mismatch: got {w}x{h}, expected {expected_w}x{expected_h}")

    pixels = img.getdata()
    non_binary = [p for p in pixels if 0 < p[3] < 255]
    if non_binary:
        errors.append(f"Non-binary alpha detected: {len(non_binary)} pixels")

    for p in pixels:
        if p[3] > 0:
            rgb = p[:3]
            if rgb == MINT_RGB:
                errors.append("Prohibited color used: #7CF5D0 (diver mint)")
                break
            if rgb == DANGER_RGB:
                errors.append("Prohibited color used: #F4E04D (danger yellow)")
                break

    return errors

def main():
    print("==========================================")
    print("  SLICE S2 ART CHECKER (A3 & A4 AUDIT)    ")
    print("==========================================\n")
    all_errors = []

    # 1. Tally Ledger
    ledger_path = os.path.join(ASSETS_DIR, "ui", "result", "ledger.png")
    errs = check_image(ledger_path, 300, 260)
    all_errors.extend(errs)

    if os.path.exists(ledger_path) and not errs:
        img = Image.open(ledger_path).convert("RGBA")
        # Check Box 1 (20, 40, 260, 150) — No dark pixels (lum < 100)
        def lum(r, g, b): return 0.299 * r + 0.587 * g + 0.114 * b
        box1_dark = 0
        for y in range(40, 190):
            for x in range(20, 280):
                p = img.getpixel((x, y))
                if p[3] > 0 and lum(*p[:3]) < 100:
                    box1_dark += 1
        print(f"  Ledger Box 1 (ruled rows): {box1_dark} dark pixels")
        if box1_dark > 0:
            all_errors.append(f"Ledger box 1 has {box1_dark} dark pixels")

        # Check Box 3 (200, 8, 90, 28) — No dark pixels
        box3_dark = 0
        for y in range(8, 36):
            for x in range(200, 290):
                p = img.getpixel((x, y))
                if p[3] > 0 and lum(*p[:3]) < 100:
                    box3_dark += 1
        print(f"  Ledger Box 3 (NEW BEST stamp): {box3_dark} dark pixels")
        if box3_dark > 0:
            all_errors.append(f"Ledger box 3 has {box3_dark} dark pixels")

    # 2. Chemical Fire Burn Loop (1560x60, 6 frames)
    burn_path = os.path.join(ASSETS_DIR, "ui", "result", "burn.png")
    errs = check_image(burn_path, 1560, 60)
    all_errors.extend(errs)

    if os.path.exists(burn_path) and not errs:
        img = Image.open(burn_path).convert("RGBA")
        # Center 180x24 (x=40..220, y=18..42) >= 70% transparent in every frame
        for f in range(6):
            ox = f * 260
            total_center = 180 * 24
            transparent_count = 0
            for y in range(18, 42):
                for x in range(40, 220):
                    if img.getpixel((ox + x, y))[3] == 0:
                        transparent_count += 1
            pct_trans = (transparent_count / total_center) * 100
            print(f"  Burn Frame {f} center transparency: {pct_trans:.1f}%")
            if pct_trans < 70.0:
                all_errors.append(f"Burn frame {f} center transparency ({pct_trans:.1f}%) < 70%")

    # 3. Chemical Fire Burn Ignite (1040x60, 4 frames)
    ignite_path = os.path.join(ASSETS_DIR, "ui", "result", "burn_ignite.png")
    errs = check_image(ignite_path, 1040, 60)
    all_errors.extend(errs)

    if os.path.exists(ignite_path) and not errs:
        img = Image.open(ignite_path).convert("RGBA")
        for f in range(4):
            ox = f * 260
            total_center = 180 * 24
            transparent_count = 0
            for y in range(18, 42):
                for x in range(40, 220):
                    if img.getpixel((ox + x, y))[3] == 0:
                        transparent_count += 1
            pct_trans = (transparent_count / total_center) * 100
            print(f"  Burn Ignite Frame {f} center transparency: {pct_trans:.1f}%")
            if pct_trans < 70.0:
                all_errors.append(f"Burn ignite frame {f} center transparency ({pct_trans:.1f}%) < 70%")

    print("\n------------------------------------------")
    if all_errors:
        print(f"FAILED with {len(all_errors)} errors:")
        for e in all_errors:
            print(f"  - {e}")
        sys.exit(1)
    else:
        print("ALL SLICE S2 ART CHECKERS PASSED CLEANLY (100% OK)!")
        print("------------------------------------------")

if __name__ == "__main__":
    main()
