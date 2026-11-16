#!/usr/bin/env python3
"""
tools/register_batch_d1.py

Registers the Batch D-1 8-direction diver idle sheets in assets/manifest.json.
Reads companion *_slots.png sheets to extract the per-frame slot coordinates.
"""

import os
import json
from PIL import Image

PROJECT_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
MANIFEST_PATH = os.path.join(PROJECT_ROOT, "assets", "manifest.json")
HERO_DIR = os.path.join(PROJECT_ROOT, "assets", "hero")

SLOT_KEYS = {
    (255, 0, 0):    "helmet",
    (0, 255, 0):    "armL",
    (0, 0, 255):    "armR",
    (255, 255, 0):  "back",
    (0, 255, 255):  "legs",
    (255, 0, 255):  "aura",
    (255, 128, 0):  "grip",
}

def extract_slots(slots_path, frames=6, frame_w=80, frame_h=80):
    im = Image.open(slots_path).convert("RGBA")
    pix = im.load()
    out = []
    for f in range(frames):
        f_slots = {}
        fx = f * frame_w
        for y in range(frame_h):
            for x in range(frame_w):
                r, g, b, a = pix[fx + x, y]
                if a > 128:
                    c = (r, g, b)
                    if c in SLOT_KEYS:
                        f_slots[SLOT_KEYS[c]] = [x, y]
        out.append(f_slots)
    return out

def main():
    with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
        manifest = json.load(f)

    sprites = manifest.get("sprites", {})
    dirs = {
        "s":  "Hero Diver South Idle (Front Breathing, 80x80)",
        "se": "Hero Diver South-East Idle (Front-3/4 Breathing, 80x80)",
        "e":  "Hero Diver East Idle (Side Profile Breathing, 80x80)",
        "n":  "Hero Diver North Idle (Back Breathing, 80x80)",
    }

    for d, title in dirs.items():
        fname = f"hero/diver_{d}_idle.png"
        slots_fname = os.path.join(HERO_DIR, f"diver_{d}_idle_slots.png")
        slots_data = extract_slots(slots_fname, frames=6, frame_w=80, frame_h=80)
        
        entry = {
            "file": fname,
            "name": title,
            "frameW": 80,
            "frameH": 80,
            "frames": 6,
            "fps": 6,
            "loop": True,
            "durations": [160, 160, 160, 160, 160, 160],
            "anchor": [40, 72],
            "slots": slots_data
        }
        sprites[fname] = entry

    manifest["sprites"] = sprites
    with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)

    print(f"✓ Registered {len(dirs)} Batch D-1 idle sheets in assets/manifest.json")

if __name__ == "__main__":
    main()
