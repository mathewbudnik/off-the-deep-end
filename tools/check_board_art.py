#!/usr/bin/env python3
"""
tools/check_board_art.py
Checker for Slices S3 & S4 art deliverables (A5 Board pieces & A6 Run file).
"""

import os
import sys
from PIL import Image

PROJECT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
ASSETS_DIR = os.path.join(PROJECT_DIR, "assets")

MINT_RGB = (124, 245, 208)    # #7CF5D0
DANGER_RGB = (244, 224, 77)   # #F4E04D

FILES = [
    ("ui/board/row.png", 350, 44),
    ("ui/board/row_you.png", 350, 44),
    ("ui/board/badge_1.png", 36, 36),
    ("ui/board/badge_2.png", 36, 36),
    ("ui/board/badge_3.png", 36, 36),
    ("ui/board/histogram.png", 350, 90),
    ("ui/board/rival_tag.png", 160, 24),
    ("ui/board/stat_tab.png", 70, 28),
    ("ui/board/stat_tab_on.png", 70, 28),
    ("ui/board/run_file.png", 360, 600),
    ("ui/board/run_file_watch.png", 200, 56),
    ("ui/board/run_file_watch_on.png", 200, 56),
]

def main():
    print("==========================================")
    print("  SLICES S3 & S4 ART CHECKER (A5 & A6)    ")
    print("==========================================\n")
    all_errors = []

    for rel, w, h in FILES:
        path = os.path.join(ASSETS_DIR, rel)
        if not os.path.exists(path):
            all_errors.append(f"Missing file: {rel}")
            continue
        
        img = Image.open(path).convert("RGBA")
        if img.size != (w, h):
            all_errors.append(f"{rel}: size {img.size} != expected {(w, h)}")
        
        pixels = img.getdata()
        non_binary = [p for p in pixels if 0 < p[3] < 255]
        if non_binary:
            all_errors.append(f"{rel}: {len(non_binary)} non-binary alpha pixels")
        
        for p in pixels:
            if p[3] > 0:
                if p[:3] == MINT_RGB:
                    all_errors.append(f"{rel}: prohibited diver mint used")
                    break
                if p[:3] == DANGER_RGB:
                    all_errors.append(f"{rel}: prohibited danger yellow used")
                    break
        print(f"Checked {rel}: OK")

    print("\n------------------------------------------")
    if all_errors:
        print(f"FAILED with {len(all_errors)} errors:")
        for e in all_errors:
            print(f"  - {e}")
        sys.exit(1)
    else:
        print("ALL SLICES S3 & S4 ART CHECKERS PASSED CLEANLY (100% OK)!")
        print("------------------------------------------")

if __name__ == "__main__":
    main()
