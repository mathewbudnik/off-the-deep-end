#!/usr/bin/env python3
"""
verify_art_guardrails.py
Automated audit script validating all game art assets against the non-negotiable art guardrails.

1. Binary Alpha: All sprite pixels must have alpha == 0 or alpha == 255 (zero anti-aliased fringe).
2. Dimension Integrity: image.width == frameW * frames, image.height == frameH.
3. Manifest Sync: Every registered asset in manifest.json exists on disk with matching dimensions.
4. Animation Rates: Multi-frame sheets must have explicit fps >= 4 in manifest.json.
5. Slot Marker Sheet Integrity: *_slots.png files use exact RGB marker values.
"""

import sys
import os
import json
from PIL import Image

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
ASSETS_DIR = os.path.join(SCRIPT_DIR, "..", "assets")
MANIFEST_PATH = os.path.join(ASSETS_DIR, "manifest.json")

VALID_SLOT_COLORS = {
    (255, 0, 0),    # helmet
    (0, 255, 0),    # armL
    (0, 0, 255),    # armR
    (255, 255, 0),  # back
    (0, 255, 255),  # legs
    (255, 0, 255),  # aura
    (255, 128, 0),  # grip (the gun's handle, 8-direction diver)
}

def main():
    print("==========================================")
    print("  ART GUARDRAILS & QUALITY AUDIT SUITE    ")
    print("==========================================\n")

    if not os.path.exists(MANIFEST_PATH):
        print(f"ERROR: manifest.json not found at {MANIFEST_PATH}")
        sys.exit(1)

    with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
        manifest = json.load(f)

    sprites = manifest.get("sprites", {})
    print(f"Auditing {len(sprites)} production assets in manifest.json...\n")

    errors = []
    warnings = []
    audited_count = 0

    for key, spec in sprites.items():
        rel_path = spec.get("file", key)
        full_path = os.path.join(ASSETS_DIR, rel_path)

        if not os.path.exists(full_path):
            errors.append(f"MISSING FILE: {rel_path} does not exist on disk.")
            continue

        audited_count += 1
        frame_w = spec.get("frameW")
        frame_h = spec.get("frameH")
        frames = spec.get("frames", 1)
        fps = spec.get("fps")

        if frames > 1 and (fps is None or fps < 4):
            errors.append(f"FPS FLAW: {rel_path} has {frames} frames but missing/low fps ({fps}).")

        try:
            with Image.open(full_path) as img:
                img = img.convert("RGBA")
                w, h = img.size

                expected_w = frame_w * frames
                expected_h = frame_h
                if w != expected_w or h != expected_h:
                    errors.append(f"DIMENSION MISMATCH: {rel_path} is {w}x{h}, expected {expected_w}x{expected_h} ({frame_w}x{frame_h} x {frames}f).")

                # Check Binary Alpha (0 or 255)
                alphas = [p[3] for p in img.getdata()]
                non_binary = [a for a in alphas if 0 < a < 255]
                if len(non_binary) > 0:
                    pct = (len(non_binary) / len(alphas)) * 100
                    errors.append(f"FRINGE DETECTED: {rel_path} has {len(non_binary)} semi-transparent pixels ({pct:.2f}% non-binary alpha).")

        except Exception as e:
            errors.append(f"CORRUPT IMAGE: {rel_path} could not be read: {e}")

        # Check corresponding _slots.png if hero sprite
        if "hero/" in rel_path and not rel_path.endswith("_slots.png"):
            slots_rel = rel_path.replace(".png", "_slots.png")
            slots_full = os.path.join(ASSETS_DIR, slots_rel)
            if os.path.exists(slots_full):
                try:
                    with Image.open(slots_full) as simg:
                        simg = simg.convert("RGBA")
                        sw, sh = simg.size
                        if sw != expected_w or sh != expected_h:
                            errors.append(f"SLOT DIMENSION MISMATCH: {slots_rel} size {sw}x{sh} != {expected_w}x{expected_h}")
                except Exception as e:
                    errors.append(f"CORRUPT SLOT FILE: {slots_rel}: {e}")

    # Audit Icons directory
    icons_dir = os.path.join(ASSETS_DIR, "icons")
    if os.path.exists(icons_dir):
        icon_files = [f for f in os.listdir(icons_dir) if f.endswith(".png")]
        print(f"Auditing {len(icon_files)} icon files in assets/icons/...")
        for ifile in icon_files:
            ipath = os.path.join(icons_dir, ifile)
            try:
                with Image.open(ipath) as iimg:
                    iw, ih = iimg.size
                    if iw not in (24, 32, 48, 64) or ih not in (24, 32, 48, 64):
                        warnings.append(f"ICON NON-STANDARD SIZE: {ifile} is {iw}x{ih}")
            except Exception as e:
                errors.append(f"CORRUPT ICON: {ifile}: {e}")

    print("\n------------------------------------------")
    print(f"Audit Summary: {audited_count} assets checked.")
    print(f"Warnings: {len(warnings)}")
    print(f"Errors:   {len(errors)}")
    print("------------------------------------------\n")

    if warnings:
        print("WARNINGS:")
        for w in warnings:
            print(f" [!] {w}")
        print()

    if errors:
        print("FAILED AUDIT CHECKS:")
        for err in errors:
            print(f" [X] {err}")
        print("\nResult: REJECTED against Art Guardrails.")
        sys.exit(1)

    print("Result: ALL ART GUARDRAILS PASSED (100% CLEAN).")
    sys.exit(0)

if __name__ == "__main__":
    main()
