#!/usr/bin/env python3
import os
import json
from PIL import Image

RAW_SHEET = "assets/world_review/raw_breach_sheet.jpg"
OUT_PATH = "assets/hope/breach_top.png"
MANIFEST_PATH = "assets/manifest.json"

os.makedirs("assets/hope", exist_ok=True)

im = Image.open(RAW_SHEET).convert("RGB")
cols = [(25, 338), (361, 677), (699, 1015), (1037, 1351)]

def snap_palette(r, g, b):
    # Void inside (#07060F)
    if r < 24 and g < 24 and b < 32:
        return (7, 6, 15, 255)
    # Torn metal lips / rim highlight (#3A4C8F)
    if (b > 115 and b > r * 1.3 and b > g * 1.1) or (r < 75 and g < 100 and b > 130):
        return (58, 76, 143, 255)
    # Snapped pipe ends / conduits (#4D3F63)
    if (r > 60 and b > 75 and g < 75) or (r > 70 and g < 80 and b > 70):
        return (77, 63, 99, 255)
    # Rivet / seam highlight (#9A96BE)
    if r > 110 and g > 110 and b > 140:
        return (154, 150, 190, 255)
    # Wall plate steel (#2F2B6B and #232055)
    lum = 0.299 * r + 0.587 * g + 0.114 * b
    if lum > 60:
        return (47, 43, 107, 255)
    else:
        return (35, 32, 85, 255)

frames = []
for i, (x1, x2) in enumerate(cols):
    crop = im.crop((x1, 150, x2, 621))
    sub = crop.crop((0, 20, crop.width, 220))
    resized = sub.resize((96, 48), Image.BILINEAR)
    snapped = Image.new("RGBA", (96, 48), (0, 0, 0, 0))
    spix = resized.load()
    dpix = snapped.load()
    
    for y in range(48):
        for x in range(96):
            r, g, b = spix[x, y][:3]
            col = snap_palette(r, g, b)
            if i == 0:
                if y < 10:
                    dpix[x, y] = col
                else:
                    dpix[x, y] = (0, 0, 0, 0)
            elif i == 1:
                center_dist = abs(x - 48)
                bulge_depth = max(10, 22 - int(center_dist * 0.35))
                if y < bulge_depth:
                    dpix[x, y] = col
                else:
                    dpix[x, y] = (0, 0, 0, 0)
            elif i == 2:
                center_dist = abs(x - 48)
                crack_depth = max(10, 32 - int(center_dist * 0.5))
                if y < crack_depth and (col[0] == 7 or col[2] == 143 or col[0] == 154 or y < 14):
                    dpix[x, y] = col
                else:
                    dpix[x, y] = (0, 0, 0, 0)
            else:
                center_dist = abs(x - 48)
                petal_depth = max(10, 42 - int(center_dist * 0.65))
                if y < petal_depth and (col[0] == 7 or col[2] == 143 or col[0] == 77 or y < 12 or center_dist < 36):
                    dpix[x, y] = col
                else:
                    dpix[x, y] = (0, 0, 0, 0)
    frames.append(snapped)

# Build 4-frame strip (384 x 48 px)
strip = Image.new("RGBA", (96 * 4, 48), (0, 0, 0, 0))
for i, fr in enumerate(frames):
    strip.paste(fr, (i * 96, 0), fr)

# Verify Binary Alpha
alphas = [p[3] for p in strip.getdata()]
non_binary = [a for a in alphas if 0 < a < 255]
assert len(non_binary) == 0, f"Fringe detected: {len(non_binary)} semi-transparent pixels!"

strip.save(OUT_PATH)
print(f"Successfully deployed: {OUT_PATH} (size: {strip.size}, 100% binary alpha)")

# Update manifest.json
with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
    manifest = json.load(f)

manifest["sprites"]["hope/breach_top.png"] = {
    "file": "hope/breach_top.png",
    "name": "Pod Wall Breach (Top)",
    "frameW": 96,
    "frameH": 48,
    "frames": 4,
    "fps": 4,
    "loop": False,
    "anchor": [48, 4]
}

with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=2)

print("Updated assets/manifest.json with hope/breach_top.png entry.")
