#!/usr/bin/env python3
import json
import shutil
import os
from PIL import Image

SRC_DIR = "assets/world_review/floor_d6"
DST_DIR = "assets/world"
MANIFEST_PATH = "assets/manifest.json"

tiles = [
    {"file": "floor_d6_shattered.png",  "w": 32, "h": 32, "frames": 1, "anc": [16, 16], "name": "Trench Breach Shattered Basalt Plate"},
    {"file": "floor_d6_fracture.png",   "w": 32, "h": 32, "frames": 1, "anc": [16, 16], "name": "Trench Breach Thermal Vent Fracture Plate"},
    {"file": "floor_d6_rock.png",       "w": 32, "h": 32, "frames": 1, "anc": [16, 16], "name": "Trench Breach Abyssal Basalt Shelf"},
    {"file": "landmark_d6_breach.png", "w": 64, "h": 64, "frames": 1, "anc": [32, 32], "name": "Landmark: Abyssal Trench Primary Breach"}
]

for t in tiles:
    src = os.path.join(SRC_DIR, t["file"])
    dst = os.path.join(DST_DIR, t["file"])
    shutil.copy(src, dst)
    print(f"Copied {src} -> {dst}")
    
    im = Image.open(dst)
    assert im.size == (t["w"], t["h"]), f"Size mismatch for {t['file']}: {im.size} vs ({t['w']}, {t['h']})"
    alphas = [p[3] for p in im.convert("RGBA").getdata()]
    non_binary = [a for a in alphas if 0 < a < 255]
    assert len(non_binary) == 0, f"Fringe in {t['file']}: {len(non_binary)}"

with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
    manifest = json.load(f)

for t in tiles:
    key = f"world/{t['file']}"
    manifest["sprites"][key] = {
        "file": f"world/{t['file']}",
        "name": t["name"],
        "frameW": t["w"],
        "frameH": t["h"],
        "frames": t["frames"],
        "anchor": t["anc"]
    }

with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=2)

print("Updated assets/manifest.json with Brief A-17 entries.")
