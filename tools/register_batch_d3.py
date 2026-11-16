#!/usr/bin/env python3
"""
tools/register_batch_d3.py

Registers Batch D-3 (diver_ne_idle and diver_ne_run) in assets/manifest.json.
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

    # 1. diver_ne_idle
    idle_file = "hero/diver_ne_idle.png"
    idle_slots = extract_slots(os.path.join(HERO_DIR, "diver_ne_idle_slots.png"), 6, 80, 80)
    sprites[idle_file] = {
        "file": idle_file,
        "name": "Hero Diver North-East Idle (Back-3/4 Breathing, 80x80)",
        "frameW": 80,
        "frameH": 80,
        "frames": 6,
        "fps": 6,
        "loop": True,
        "durations": [160, 160, 160, 160, 160, 160],
        "anchor": [40, 72],
        "slots": idle_slots,
    }
    print(f"✓ Registered {idle_file}")

    # 2. diver_ne_run
    run_file = "hero/diver_ne_run.png"
    run_slots = extract_slots(os.path.join(HERO_DIR, "diver_ne_run_slots.png"), 8, 80, 80)
    sprites[run_file] = {
        "file": run_file,
        "name": "Hero Diver North-East Run (Back-3/4 4-Beat Stride, 80x80)",
        "frameW": 80,
        "frameH": 80,
        "frames": 8,
        "fps": 12,
        "loop": True,
        "durations": [70, 90, 70, 60, 70, 90, 70, 60],
        "contact": [0, 4],
        "anchor": [40, 72],
        "slots": run_slots,
    }
    print(f"✓ Registered {run_file}")

    with open(MANIFEST_PATH, "w") as f:
        json.dump(manifest, f, indent=2)
    print("✓ manifest.json successfully updated with Batch D-3.")

if __name__ == "__main__":
    main()
