#!/usr/bin/env python3
"""
build_rework_comparison.py
Builds an annotated side-by-side comparison showcase image showing:
1. Maw Gulp (The Bite): Authentic right-facing mouth articulation
2. Deck Eruption & Punish Window: Elevated floor breach, apex roar, impact slam, and retro stun stars
"""

import os
from PIL import Image, ImageDraw, ImageFont

ARTIFACT_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/3670f79d-3c89-49fe-829b-5a7c74bcd317"
gulp_path = os.path.join(ARTIFACT_DIR, "masterpiece_gulp_2x.png")
surf_path = os.path.join(ARTIFACT_DIR, "masterpiece_surface_v2_2x.png")

gulp = Image.open(gulp_path).convert("RGBA")
surf = Image.open(surf_path).convert("RGBA")

# Dimensions: 1280 wide (640 * 2), 320 for gulp, 320 for surf + headers
W = 1280 + 80
H = 320 * 2 + 140

canvas = Image.new("RGBA", (W, H), (11, 10, 31, 255))
draw = ImageDraw.Draw(canvas)

# Background grid
for y in range(0, H, 32):
    draw.line([(0, y), (W, y)], fill=(21, 19, 58, 120), width=1)
for x in range(0, W, 32):
    draw.line([(x, 0), (x, H)], fill=(21, 19, 58, 120), width=1)

# Header
draw.rectangle([0, 0, W, 50], fill=(7, 6, 15, 255))
draw.line([(0, 50), (W, 50)], fill=(133, 38, 254, 255), width=2)

# Row 1: Gulp
y_gulp = 70
canvas.paste(gulp, (40, y_gulp), gulp)

# Row 2: Surface
y_surf = y_gulp + 320 + 30
canvas.paste(surf, (40, y_surf), surf)

out_path = os.path.join(ARTIFACT_DIR, "amalgam_rework_comparison_showcase.png")
canvas.save(out_path)
print("Saved comparison showcase:", out_path)
