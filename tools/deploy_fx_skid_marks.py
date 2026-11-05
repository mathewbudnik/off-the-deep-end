#!/usr/bin/env python3
import json
import shutil
from PIL import Image

# Deploy new 8-frame authentic 16-bit living roaring fire animation for Skid Marks
shutil.copy("assets/world_review/test_fire_v1_48x48.png", "assets/vfx/fx_skid_marks.png")

im = Image.open("assets/vfx/fx_skid_marks.png")
assert im.size == (384, 48), f"Unexpected size: {im.size}"
alphas = [p[3] for p in im.convert("RGBA").getdata()]
non_binary = [a for a in alphas if 0 < a < 255]
assert len(non_binary) == 0, f"Found {len(non_binary)} non-binary alphas!"

with open("assets/manifest.json", "r", encoding="utf-8") as f:
    manifest = json.load(f)

manifest["sprites"]["vfx/fx_skid_marks.png"] = {
    "file": "vfx/fx_skid_marks.png",
    "name": "VFX: Skid Marks living plasma fire trail",
    "frameW": 48,
    "frameH": 48,
    "frames": 8,
    "fps": 14,
    "anchor": [24, 44]
}

with open("assets/manifest.json", "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=2)

print("Updated assets/vfx/fx_skid_marks.png and assets/manifest.json with 8-frame living fire sheet!")
