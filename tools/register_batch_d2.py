#!/usr/bin/env python3
"""
tools/register_batch_d2.py

Registers Batch D-2 Run Cycles in assets/manifest.json with full slot coordinates,
frame durations [70, 90, 70, 60, 70, 90, 70, 60] ms, and contact frames [0, 4].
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

RUN_ENTRIES = {
    "diver_s_run": {
        "title": "Hero Diver South Run (Front 4-Beat Stride, 80x80)",
    },
    "diver_se_run": {
        "title": "Hero Diver South-East Run (Front-3/4 4-Beat Stride, 80x80)",
    },
    "diver_e_run": {
        "title": "Hero Diver East Run (Side Profile 4-Beat Stride, 80x80)",
    },
    "diver_n_run": {
        "title": "Hero Diver North Run (Back 4-Beat Stride, 80x80)",
    },
}

def extract_slots(slots_path, frames_count=8, frame_w=80, frame_h=80):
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
    durations = [70, 90, 70, 60, 70, 90, 70, 60]

    for key_name, meta in RUN_ENTRIES.items():
        rel_file = f"hero/{key_name}.png"
        slots_file = os.path.join(HERO_DIR, f"{key_name}_slots.png")
        slots = extract_slots(slots_file, 8, 80, 80)

        entry = {
            "file": rel_file,
            "name": meta["title"],
            "frameW": 80,
            "frameH": 80,
            "frames": 8,
            "fps": 12,
            "loop": True,
            "durations": durations,
            "contact": [0, 4],
            "anchor": [40, 72],
        }
        if slots:
            entry["slots"] = slots

        sprites[rel_file] = entry
        print(f"✓ Registered {rel_file} ({len(slots)} slot frames, contact=[0, 4])")

    with open(MANIFEST_PATH, "w") as f:
        json.dump(manifest, f, indent=2)
    print("✓ manifest.json successfully updated with Batch D-2.")

if __name__ == "__main__":
    main()
