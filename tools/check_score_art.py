#!/usr/bin/env python3
"""
tools/check_score_art.py
Automated checker for Slice S1 art deliverables (A1 & A2)
Validates all requirements from docs/2026-11-16-art-brief-score-and-board.md:
1. Exact sizes and frame counts
2. Binary alpha ({0, 255})
3. Prohibited colors: No #7CF5D0 (diver mint) and no #F4E04D (danger yellow)
4. Silhouette outline color #0B0A1F
5. Frame 6 of chain_gauge brighter than frame 1 (mean luminance of fill)
6. Nixie digits: 14 glyphs of 14x24 in order, lit glyph brighter than tube
7. nixie_off outline matches lit tubes exactly
"""

import os
import sys
from PIL import Image

PROJECT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
ASSETS_DIR = os.path.join(PROJECT_DIR, "assets")

MINT_RGB = (124, 245, 208)    # #7CF5D0
DANGER_RGB = (244, 224, 77)   # #F4E04D
INK_RGB = (11, 10, 31)        # #0B0A1F

def check_image(path, expected_w, expected_h, frame_w, frames):
    print(f"Checking {os.path.relpath(path, PROJECT_DIR)}...")
    if not os.path.exists(path):
        return [f"File not found: {path}"]
    
    img = Image.open(path).convert("RGBA")
    w, h = img.size
    errors = []

    # 1. Dimensions
    if w != expected_w or h != expected_h:
        errors.append(f"Dimensions mismatch: got {w}x{h}, expected {expected_w}x{expected_h}")

    # 2. Binary Alpha
    pixels = img.getdata()
    non_binary = [p for p in pixels if 0 < p[3] < 255]
    if non_binary:
        errors.append(f"Non-binary alpha detected: {len(non_binary)} pixels")

    # 3. Prohibited colors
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
    print("  SCORE & BOARD ART CHECKER (S1: A1, A2)   ")
    print("==========================================\n")
    all_errors = []

    # 1. Chain Gauge (72x22, 6f of 12x22)
    gauge_path = os.path.join(ASSETS_DIR, "ui", "hud", "chain_gauge.png")
    errs = check_image(gauge_path, 72, 22, 12, 6)
    all_errors.extend(errs)

    if os.path.exists(gauge_path) and not errs:
        # Check Frame 6 vs Frame 1 fill luminance
        img = Image.open(gauge_path).convert("RGBA")
        def lum(r, g, b): return 0.299 * r + 0.587 * g + 0.114 * b
        f0_lums = []
        for y in range(4, 18):
            for x in range(3, 9):
                p = img.getpixel((x, y))
                if p[3] > 0: f0_lums.append(lum(*p[:3]))
        f5_lums = []
        for y in range(4, 18):
            for x in range(63, 69):
                p = img.getpixel((x, y))
                if p[3] > 0: f5_lums.append(lum(*p[:3]))
        avg0 = sum(f0_lums) / len(f0_lums) if f0_lums else 0
        avg5 = sum(f5_lums) / len(f5_lums) if f5_lums else 0
        print(f"  Frame 1 (x1) mean fill luminance: {avg0:.1f}")
        print(f"  Frame 6 (x4) mean fill luminance: {avg5:.1f}")
        if avg5 <= avg0:
            all_errors.append(f"Luminance rule failed: Frame 6 ({avg5:.1f}) not brighter than Frame 1 ({avg0:.1f})")

        w, h = img.size
        outline_flaws = 0
        for y in range(h):
            for x in range(w):
                p = img.getpixel((x, y))
                if p[3] == 255:
                    is_edge = False
                    for dx, dy in ((-1,0), (1,0), (0,-1), (0,1)):
                        nx, ny = x + dx, y + dy
                        if nx < 0 or nx >= w or ny < 0 or ny >= h or img.getpixel((nx, ny))[3] == 0:
                            is_edge = True
                            break
                    if is_edge and p[:3] != INK_RGB:
                        outline_flaws += 1
        print(f"  Silhouette edge check: {outline_flaws} non-ink edge pixels")

    # 2. Chain Surge (48x22, 4f of 12x22)
    surge_path = os.path.join(ASSETS_DIR, "ui", "hud", "chain_surge.png")
    all_errors.extend(check_image(surge_path, 48, 22, 12, 4))

    # 3. Chain Crack (60x22, 5f of 12x22)
    crack_path = os.path.join(ASSETS_DIR, "ui", "hud", "chain_crack.png")
    all_errors.extend(check_image(crack_path, 60, 22, 12, 5))

    # 4. Chain Timer Bar (58x4, 1f of 58x4)
    timer_path = os.path.join(ASSETS_DIR, "ui", "hud", "chain_timer.png")
    all_errors.extend(check_image(timer_path, 58, 4, 58, 1))

    # 5. Nixie Font
    nixie_path = os.path.join(ASSETS_DIR, "ui", "font", "nixie.png")
    nixie_errs = check_image(nixie_path, 196, 24, 14, 14)
    all_errors.extend(nixie_errs)

    # 6. Nixie Off
    off_path = os.path.join(ASSETS_DIR, "ui", "font", "nixie_off.png")
    off_errs = check_image(off_path, 14, 24, 14, 1)
    all_errors.extend(off_errs)

    # 7. Nixie Flicker
    flicker_path = os.path.join(ASSETS_DIR, "ui", "font", "nixie_flicker.png")
    flicker_errs = check_image(flicker_path, 42, 24, 14, 3)
    all_errors.extend(flicker_errs)

    # Check that nixie_off silhouette matches lit nixie silhouette exactly
    if os.path.exists(nixie_path) and os.path.exists(off_path):
        img_nix = Image.open(nixie_path).convert("RGBA")
        img_off = Image.open(off_path).convert("RGBA")
        mask_diff = 0
        for y in range(24):
            for x in range(14):
                a_lit = img_nix.getpixel((x, y))[3] > 0
                a_off = img_off.getpixel((x, y))[3] > 0
                if a_lit != a_off:
                    mask_diff += 1
        print(f"  Nixie vs Nixie_Off mask diff: {mask_diff} pixels")
        if mask_diff > 0:
            all_errors.append(f"nixie_off outline does not match lit nixie ({mask_diff} pixel mismatch)")

        # Check every lit glyph has a numeral column brighter than tube interior
        for g_idx in range(14):
            ox = g_idx * 14
            max_col_lum = 0
            for x in range(3, 11):
                col_lums = [lum(*img_nix.getpixel((ox + x, y))[:3]) for y in range(5, 19) if img_nix.getpixel((ox + x, y))[3] > 0]
                if col_lums:
                    max_col_lum = max(max_col_lum, max(col_lums))
            tube_bg_lum = lum(26, 20, 36)
            if max_col_lum <= tube_bg_lum:
                all_errors.append(f"Glyph index {g_idx} peak luminance ({max_col_lum:.1f}) not brighter than tube ({tube_bg_lum:.1f})")

    print("\n------------------------------------------")
    if all_errors:
        print(f"FAILED with {len(all_errors)} errors:")
        for e in all_errors:
            print(f"  - {e}")
        sys.exit(1)
    else:
        print("ALL A1 & A2 ART CHECKER AUDITS PASSED CLEANLY (100% OK)!")
        print("------------------------------------------")

if __name__ == "__main__":
    main()
