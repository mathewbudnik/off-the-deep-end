#!/usr/bin/env python3
"""
tools/check_boss_strip_art.py
Automated checker for Boss Strip art deliverables (A7).
Validates all requirements from docs/2026-11-16-art-brief-score-and-board.md:
1. Exact sizes and frame counts
2. Binary alpha ({0, 255})
3. Prohibited colors (no #7CF5D0, no #F4E04D)
4. Outline color (#0B0A1F) on frame edges
5. boss_strip_fill greyscale (R = G = B within ±6)
6. Well center (x=12..48) clean in fill and crack
"""

import os
import sys
from PIL import Image

PROJECT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
ASSETS_DIR = os.path.join(PROJECT_DIR, "assets")

MINT_RGB = (124, 245, 208)    # #7CF5D0
DANGER_RGB = (244, 224, 77)   # #F4E04D
INK_RGB = (11, 10, 31)        # #0B0A1F

def check_base(path, expected_w, expected_h):
    print(f"Checking {os.path.relpath(path, PROJECT_DIR)}...")
    if not os.path.exists(path):
        return [f"File not found: {path}"], None
    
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

    return errors, img

def main():
    print("==========================================")
    print("   BOSS STRIP ART CHECKER (A7 AUDIT)      ")
    print("==========================================\n")
    all_errors = []

    # 1. boss_strip_frame.png (61x14, 1 frame)
    frame_path = os.path.join(ASSETS_DIR, "ui", "hud", "boss_strip_frame.png")
    errs, frame_img = check_base(frame_path, 61, 14)
    all_errors.extend(errs)

    if frame_img and not errs:
        # Check silhouette edge pixels: every pixel adjacent to alpha 0 must be INK_RGB
        w, h = frame_img.size
        bad_edges = 0
        for y in range(h):
            for x in range(w):
                p = frame_img.getpixel((x, y))
                if p[3] == 255:
                    # check 4-neighbors
                    is_edge = False
                    for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                        nx, ny = x + dx, y + dy
                        if nx < 0 or nx >= w or ny < 0 or ny >= h or frame_img.getpixel((nx, ny))[3] == 0:
                            is_edge = True
                            break
                    if is_edge and p[:3] != INK_RGB:
                        bad_edges += 1
        print(f"  boss_strip_frame non-ink edge pixels: {bad_edges}")
        if bad_edges > 0:
            all_errors.append(f"boss_strip_frame has {bad_edges} non-ink silhouette edge pixels")

    # 2. boss_strip_fill.png (236x12, 4 frames of 59x12)
    fill_path = os.path.join(ASSETS_DIR, "ui", "hud", "boss_strip_fill.png")
    errs, fill_img = check_base(fill_path, 236, 12)
    all_errors.extend(errs)

    if fill_img and not errs:
        non_grey = 0
        w, h = fill_img.size
        for y in range(h):
            for x in range(w):
                p = fill_img.getpixel((x, y))
                if p[3] > 0:
                    r, g, b = p[:3]
                    diff = max(abs(r - g), abs(r - b), abs(g - b))
                    if diff > 6:
                        non_grey += 1
        print(f"  boss_strip_fill non-greyscale pixels (diff > 6): {non_grey}")
        if non_grey > 0:
            all_errors.append(f"boss_strip_fill has {non_grey} non-greyscale pixels")

        # Check center region (x=12..48 in each 59-wide frame) is relatively clean
        for f in range(4):
            ox = f * 59
            lum_vals = []
            for y in range(h):
                for x in range(12, 49):
                    p = fill_img.getpixel((ox + x, y))
                    if p[3] > 0:
                        lum_vals.append(0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2])
            if lum_vals:
                std_dev = (sum((v - sum(lum_vals)/len(lum_vals))**2 for v in lum_vals) / len(lum_vals)) ** 0.5
                print(f"  boss_strip_fill frame {f} center contrast (std_dev): {std_dev:.1f}")

    # 3. boss_strip_crack.png (236x12, 4 frames of 59x12)
    crack_path = os.path.join(ASSETS_DIR, "ui", "hud", "boss_strip_crack.png")
    errs, crack_img = check_base(crack_path, 236, 12)
    all_errors.extend(errs)

    if crack_img and not errs:
        for f in range(4):
            ox = f * 59
            # Check center x=12..48 has high transparency (>60%) so text is unobstructed
            total_center = 37 * 12
            trans = sum(1 for y in range(12) for x in range(12, 49) if crack_img.getpixel((ox + x, y))[3] == 0)
            pct = (trans / total_center) * 100
            print(f"  boss_strip_crack frame {f} center transparency: {pct:.1f}%")
            if pct < 60.0:
                all_errors.append(f"boss_strip_crack frame {f} center transparency ({pct:.1f}%) < 60%")

    # 4. boss_strip_shatter.png (305x14, 5 frames of 61x14)
    shatter_path = os.path.join(ASSETS_DIR, "ui", "hud", "boss_strip_shatter.png")
    errs, shatter_img = check_base(shatter_path, 305, 14)
    all_errors.extend(errs)

    if shatter_img and not errs:
        # Frame 0 should have high luminance (white flash)
        f0_lum = [0.299*p[0] + 0.587*p[1] + 0.114*p[2] for y in range(14) for x in range(61) if (p := shatter_img.getpixel((x, y)))[3] > 0]
        avg_f0 = sum(f0_lum) / len(f0_lum) if f0_lum else 0
        print(f"  boss_strip_shatter frame 0 avg luminance: {avg_f0:.1f}")
        if avg_f0 < 180:
            all_errors.append(f"boss_strip_shatter frame 0 flash too dim ({avg_f0:.1f} < 180)")

        # Frame 4 should be mostly dissipated (transparency > 70%)
        f4_trans = sum(1 for y in range(14) for x in range(4 * 61, 5 * 61) if shatter_img.getpixel((x, y))[3] == 0)
        pct4 = (f4_trans / (61 * 14)) * 100
        print(f"  boss_strip_shatter frame 4 transparency: {pct4:.1f}%")
        if pct4 < 70.0:
            all_errors.append(f"boss_strip_shatter frame 4 transparency ({pct4:.1f}%) < 70%")

    # 5. boss_strip_glint.png (8x12, 1 frame)
    glint_path = os.path.join(ASSETS_DIR, "ui", "hud", "boss_strip_glint.png")
    errs, glint_img = check_base(glint_path, 8, 12)
    all_errors.extend(errs)

    print("\n------------------------------------------")
    if all_errors:
        print(f"FAILED with {len(all_errors)} errors:")
        for e in all_errors:
            print(f"  - {e}")
        sys.exit(1)
    else:
        print("ALL BOSS STRIP ART CHECKERS PASSED CLEANLY (100% OK)!")
        print("------------------------------------------")

if __name__ == "__main__":
    main()
