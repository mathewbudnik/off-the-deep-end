#!/usr/bin/env python3
"""
tools/register_batch_d5.py

Registers Batch D-5 Guns Suite (4 guns, 4 flashes, 4 ejects) in assets/manifest.json.
"""

import json
import os

PROJECT_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
MANIFEST_PATH = os.path.join(PROJECT_ROOT, "assets", "manifest.json")

GUN_ENTRIES = {
    "hero/gun_pistol.png": {
        "file": "hero/gun_pistol.png",
        "name": "Weapon Plasma Pistol (5 Angles x 3 Firing Frames, 48x48)",
        "frameW": 48, "frameH": 48, "frames": 15, "fps": 10, "loop": False, "anchor": [20, 26]
    },
    "hero/gun_rifle.png": {
        "file": "hero/gun_rifle.png",
        "name": "Weapon Plasma Rifle (5 Angles x 3 Firing Frames, 48x48)",
        "frameW": 48, "frameH": 48, "frames": 15, "fps": 12, "loop": False, "anchor": [16, 26]
    },
    "hero/gun_shotgun.png": {
        "file": "hero/gun_shotgun.png",
        "name": "Weapon Trench Shotgun (5 Angles x 4 Pump Frames, 48x48)",
        "frameW": 48, "frameH": 48, "frames": 20, "fps": 10, "loop": False, "anchor": [16, 26]
    },
    "hero/gun_sniper.png": {
        "file": "hero/gun_sniper.png",
        "name": "Weapon Bolt Sniper Rifle (5 Angles x 4 Bolt-Action Frames, 48x48)",
        "frameW": 48, "frameH": 48, "frames": 20, "fps": 8, "loop": False, "anchor": [14, 27]
    },
    "hero/flash_pistol.png": {
        "file": "hero/flash_pistol.png",
        "name": "Muzzle Flash Plasma Pistol (32x32, 3 Frames)",
        "frameW": 32, "frameH": 32, "frames": 3, "fps": 16, "loop": False, "anchor": [16, 16]
    },
    "hero/flash_rifle.png": {
        "file": "hero/flash_rifle.png",
        "name": "Muzzle Flash Plasma Rifle (32x32, 3 Frames)",
        "frameW": 32, "frameH": 32, "frames": 3, "fps": 16, "loop": False, "anchor": [16, 16]
    },
    "hero/flash_shotgun.png": {
        "file": "hero/flash_shotgun.png",
        "name": "Muzzle Flash Trench Shotgun (40x40, 3 Frames)",
        "frameW": 40, "frameH": 40, "frames": 3, "fps": 16, "loop": False, "anchor": [20, 20]
    },
    "hero/flash_sniper.png": {
        "file": "hero/flash_sniper.png",
        "name": "Muzzle Flash Bolt Sniper (48x48, 3 Frames)",
        "frameW": 48, "frameH": 48, "frames": 3, "fps": 16, "loop": False, "anchor": [24, 24]
    },
    "hero/eject_pistol.png": {
        "file": "hero/eject_pistol.png",
        "name": "Casing Ejection Pistol Heat Cell (16x16, 4 Frames)",
        "frameW": 16, "frameH": 16, "frames": 4, "fps": 12, "loop": False, "anchor": [8, 8]
    },
    "hero/eject_rifle.png": {
        "file": "hero/eject_rifle.png",
        "name": "Casing Ejection Rifle Plasma Battery (16x16, 4 Frames)",
        "frameW": 16, "frameH": 16, "frames": 4, "fps": 12, "loop": False, "anchor": [8, 8]
    },
    "hero/eject_shotgun.png": {
        "file": "hero/eject_shotgun.png",
        "name": "Casing Ejection Shotgun Red Shell (16x16, 4 Frames)",
        "frameW": 16, "frameH": 16, "frames": 4, "fps": 12, "loop": False, "anchor": [8, 8]
    },
    "hero/eject_sniper.png": {
        "file": "hero/eject_sniper.png",
        "name": "Casing Ejection Sniper Brass Cartridge (16x16, 4 Frames)",
        "frameW": 16, "frameH": 16, "frames": 4, "fps": 12, "loop": False, "anchor": [8, 8]
    },
}

def main():
    with open(MANIFEST_PATH, "r") as f:
        manifest = json.load(f)

    sprites = manifest.setdefault("sprites", {})
    for path, entry in GUN_ENTRIES.items():
        sprites[path] = entry
        print(f"✓ Registered {path}")

    with open(MANIFEST_PATH, "w") as f:
        json.dump(manifest, f, indent=2)
    print("✓ manifest.json successfully updated with Batch D-5.")

if __name__ == "__main__":
    main()
