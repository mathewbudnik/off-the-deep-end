#!/usr/bin/env python3
"""
tools/register_batch_d4.py

Registers Batch D-4 Dash (4 frames, [50, 40, 40, 90] ms) and Hit (3 frames, [60, 80, 110] ms)
for all 5 directions in assets/manifest.json.
"""

import json
import os
from PIL import Image

PROJECT_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
MANIFEST_PATH = os.path.join(PROJECT_ROOT, "assets", "manifest.json")
HERO_DIR = os.path.join(PROJECT_ROOT, "assets", "hero")

KEY_COLORS = {
    (255, 0, 0):     "helmet",
    (0, 255, 0):     "armL",
    (0, 0, 255):     "armR",
    (255, 255, 0):   "back",
    (0, 255, 255):   "legs",
    (255, 0, 255):   "aura",
    (255, 128, 0):   "grip",
}

DIRS_FULL = {
    "s": "South",
    "se": "South-East",
    "e": "East",
    "ne": "North-East",
    "n": "North",
}

def extract_slots(slots_path, frames_count, frame_w=80, frame_h=80):
    if not os.path.exists(slots_path):
        return None
    im = Image.open(slots_path).convert("RGBA")
    pix = im.load()
    slots_by_frame = []
    for f in range(frames_count):
        ox = f * frame_w
        frame_slots = {}
        for y in range(frame_h):
            for x in range(frame_w):
                r, g, b, a = pix[ox + x, y]
                if a >= 128:
                    key = (r, g, b)
                    if key in KEY_COLORS:
                        frame_slots[KEY_COLORS[key]] = [x, y]
        slots_by_frame.append(frame_slots)
    return slots_by_frame

def main():
    with open(MANIFEST_PATH, "r") as f:
        manifest = json.load(f)

    sprites = manifest.setdefault("sprites", {})
    dash_durations = [50, 40, 40, 90]
    hit_durations  = [60, 80, 110]

    for d, d_name in DIRS_FULL.items():
        # Dash
        dash_file = f"hero/diver_{d}_dash.png"
        dash_slots = extract_slots(os.path.join(HERO_DIR, f"diver_{d}_dash_slots.png"), 4, 80, 80)
        sprites[dash_file] = {
            "file": dash_file,
            "name": f"Hero Diver {d_name} Dash (Squash & Elongated Thrust, 80x80)",
            "frameW": 80,
            "frameH": 80,
            "frames": 4,
            "fps": 16,
            "loop": False,
            "durations": dash_durations,
            "anchor": [40, 72],
            "slots": dash_slots,
        }
        print(f"✓ Registered {dash_file}")

        # Hit
        hit_file = f"hero/diver_{d}_hit.png"
        hit_slots = extract_slots(os.path.join(HERO_DIR, f"diver_{d}_hit_slots.png"), 3, 80, 80)
        sprites[hit_file] = {
            "file": hit_file,
            "name": f"Hero Diver {d_name} Hit (Flinch & Snap-Back, 80x80)",
            "frameW": 80,
            "frameH": 80,
            "frames": 3,
            "fps": 12,
            "loop": False,
            "durations": hit_durations,
            "anchor": [40, 72],
            "slots": hit_slots,
        }
        print(f"✓ Registered {hit_file}")

    with open(MANIFEST_PATH, "w") as f:
        json.dump(manifest, f, indent=2)
    print("✓ manifest.json successfully updated with Batch D-4.")

if __name__ == "__main__":
    main()
