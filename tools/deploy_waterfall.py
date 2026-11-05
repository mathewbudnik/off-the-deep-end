#!/usr/bin/env python3
import json
import shutil
from PIL import Image

SRC_PATH = "assets/world_review/waterfall_strip_test.png"
OUT_PATH = "assets/hope/waterfall.png"
MANIFEST_PATH = "assets/manifest.json"

# Copy verified strip
shutil.copy(SRC_PATH, OUT_PATH)
print(f"Copied {SRC_PATH} -> {OUT_PATH}")

# Verify strip dimensions and alpha
im = Image.open(OUT_PATH)
assert im.size == (288, 80), f"Unexpected size: {im.size}"
alphas = [p[3] for p in im.getdata()]
non_binary = [a for a in alphas if 0 < a < 255]
assert len(non_binary) == 0, f"Fringe detected: {len(non_binary)} semi-transparent pixels!"

# Update manifest
with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
    manifest = json.load(f)

manifest["sprites"]["hope/waterfall.png"] = {
    "file": "hope/waterfall.png",
    "name": "Breach Torrent Waterfall",
    "frameW": 48,
    "frameH": 80,
    "frames": 6,
    "fps": 10,
    "loop": True,
    "anchor": [24, 0]
}

with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=2)

print("Updated assets/manifest.json with hope/waterfall.png entry.")
