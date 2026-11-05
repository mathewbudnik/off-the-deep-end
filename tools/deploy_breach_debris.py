#!/usr/bin/env python3
import json
import shutil
from PIL import Image

SRC_PATH = "assets/world_review/fx_breach_debris_test.png"
OUT_PATH = "assets/world/fx_breach_debris.png"
MANIFEST_PATH = "assets/manifest.json"

shutil.copy(SRC_PATH, OUT_PATH)
print(f"Copied {SRC_PATH} -> {OUT_PATH}")

im = Image.open(OUT_PATH)
assert im.size == (576, 96), f"Unexpected size: {im.size}"
alphas = [p[3] for p in im.getdata()]
non_binary = [a for a in alphas if 0 < a < 255]
assert len(non_binary) == 0, f"Fringe detected: {len(non_binary)} semi-transparent pixels!"

with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
    manifest = json.load(f)

manifest["sprites"]["world/fx_breach_debris.png"] = {
    "file": "world/fx_breach_debris.png",
    "name": "Pod Breach Metal Debris Burst",
    "frameW": 96,
    "frameH": 96,
    "frames": 6,
    "fps": 18,
    "loop": False,
    "anchor": [48, 8]
}

with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=2)

print("Updated assets/manifest.json with world/fx_breach_debris.png entry.")
