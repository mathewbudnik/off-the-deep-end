#!/usr/bin/env python3
import json
import shutil
import os
from PIL import Image

SRC = "assets/world_review/descent/descent_section.png"
DST = "assets/world/descent_section.png"
MANIFEST_PATH = "assets/manifest.json"

shutil.copy(SRC, DST)
print(f"Copied {SRC} -> {DST}")

im = Image.open(DST)
assert im.size == (180, 720)
alphas = [p[3] for p in im.convert("RGBA").getdata()]
non_binary = [a for a in alphas if 0 < a < 255]
assert len(non_binary) == 0

with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
    manifest = json.load(f)

manifest["sprites"]["world/descent_section.png"] = {
    "file": "world/descent_section.png",
    "name": "Station Deck Cross-Section Descent Strip",
    "frameW": 180,
    "frameH": 720,
    "frames": 1,
    "anchor": [90, 360]
}

with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=2)

print("Updated assets/manifest.json with Brief A-20 entry.")
