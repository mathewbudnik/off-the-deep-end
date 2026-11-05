#!/usr/bin/env python3
import json
import shutil
import os
from PIL import Image

SRC = "assets/world_review/hull/hull_exterior.png"
DST = "assets/world/hull_exterior.png"
MANIFEST_PATH = "assets/manifest.json"

shutil.copy(SRC, DST)
print(f"Copied {SRC} -> {DST}")

im = Image.open(DST)
assert im.size == (360, 1000)
alphas = [p[3] for p in im.convert("RGBA").getdata()]
non_binary = [a for a in alphas if 0 < a < 255]
assert len(non_binary) == 0

with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
    manifest = json.load(f)

manifest["sprites"]["world/hull_exterior.png"] = {
    "file": "world/hull_exterior.png",
    "name": "PC Side Scene Outer Hull Backdrop",
    "frameW": 360,
    "frameH": 1000,
    "frames": 1,
    "anchor": [180, 500]
}

with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=2)

print("Updated assets/manifest.json with Brief A-18 entry.")
