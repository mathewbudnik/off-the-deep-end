#!/usr/bin/env python3
"""
deploy_authentic_lens.py
Deploys the authentic 16-bit pixel art for The Lens (Prism Core) to production assets:
1. mutants/boss_lens_idle.png (160x160, 4 frames @ 6 fps)
2. mutants/boss_lens_sweep.png (160x160, 4 frames @ 8 fps)
3. mutants/boss_lens_fan.png (160x160, 4 frames @ 8 fps)
4. Updates assets/manifest.json with frameW: 160, frameH: 160, anchor: [80, 80]
"""

import os
import json
from PIL import Image

REPO_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
SRC_DIR = os.path.join(REPO_ROOT, "assets", "boss_review", "lens_authentic")
DST_DIR = os.path.join(REPO_ROOT, "assets", "mutants")
MANIFEST_PATH = os.path.join(REPO_ROOT, "assets", "manifest.json")

def make_hover_strip(base_img_path, dy_list=[0, -2, -3, -1]):
    base = Image.open(base_img_path)
    w, h = base.size
    n = len(dy_list)
    strip = Image.new("RGBA", (w * n, h), (0, 0, 0, 0))
    for i, dy in enumerate(dy_list):
        frame = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        frame.paste(base, (0, dy), base)
        strip.paste(frame, (i * w, 0))
    return strip

def main():
    print("Building authentic Lens production strips...")
    idle_strip = make_hover_strip(os.path.join(SRC_DIR, "lens_idle_clean.png"))
    idle_path = os.path.join(DST_DIR, "boss_lens_idle.png")
    idle_strip.save(idle_path)
    print("Saved:", idle_path, idle_strip.size)

    sweep_strip = make_hover_strip(os.path.join(SRC_DIR, "lens_sweep_clean.png"))
    sweep_path = os.path.join(DST_DIR, "boss_lens_sweep.png")
    sweep_strip.save(sweep_path)
    print("Saved:", sweep_path, sweep_strip.size)

    fan_strip = make_hover_strip(os.path.join(SRC_DIR, "lens_fan_clean.png"))
    fan_path = os.path.join(DST_DIR, "boss_lens_fan.png")
    fan_strip.save(fan_path)
    print("Saved:", fan_path, fan_strip.size)

    # Update manifest.json
    with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
        manifest = json.load(f)

    manifest["sprites"]["mutants/boss_lens_idle.png"] = {
        "file": "mutants/boss_lens_idle.png",
        "name": "The Lens Prismatic Octahedral Core Idle",
        "frameW": 160,
        "frameH": 160,
        "frames": 4,
        "anchor": [80, 80],
        "fps": 6,
        "loop": True
    }

    manifest["sprites"]["mutants/boss_lens_sweep.png"] = {
        "file": "mutants/boss_lens_sweep.png",
        "name": "The Lens Prismatic Beam Sweep Flare",
        "frameW": 160,
        "frameH": 160,
        "frames": 4,
        "anchor": [80, 80],
        "fps": 8,
        "loop": True
    }

    manifest["sprites"]["mutants/boss_lens_fan.png"] = {
        "file": "mutants/boss_lens_fan.png",
        "name": "The Lens Kinetic Shard Fan Discharge",
        "frameW": 160,
        "frameH": 160,
        "frames": 4,
        "anchor": [80, 80],
        "fps": 8,
        "loop": True
    }

    with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
    print("Updated manifest.json with 160x160 authentic Lens specs!")

if __name__ == "__main__":
    main()
