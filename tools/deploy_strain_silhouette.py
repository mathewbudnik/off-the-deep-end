#!/usr/bin/env python3
import json
import shutil
import os
from PIL import Image

SRC = "assets/world_review/strain/strain_silhouette.png"
DST = "assets/world/strain_silhouette.png"
MANIFEST_PATH = "assets/manifest.json"

shutil.copy(SRC, DST)
print(f"Copied {SRC} -> {DST}")

im = Image.open(DST)
assert im.size == (1536, 128)
alphas = [p[3] for p in im.convert("RGBA").getdata()]
non_binary = [a for a in alphas if 0 < a < 255]
assert len(non_binary) == 0

with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
    manifest = json.load(f)

manifest["sprites"]["world/strain_silhouette.png"] = {
    "file": "world/strain_silhouette.png",
    "name": "Abyssal Strain Silhouette",
    "frameW": 192,
    "frameH": 128,
    "frames": 8,
    "anchor": [96, 64],
    "fps": 4,
    "loop": True
}

with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=2)

print("Updated assets/manifest.json with Brief A-19 entry.")
