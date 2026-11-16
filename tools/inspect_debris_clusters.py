#!/usr/bin/env python3
import os
from PIL import Image

p1 = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/breach_debris_burst_spritesheet_1793840959489.jpg"
im = Image.open(p1).convert("RGB")

boxes = [
    # Row 0 (3 frames)
    (100, 40, 360, 360),
    (510, 40, 860, 360),
    (1000, 40, 1340, 360),
    # Row 1 (4 frames)
    (40, 410, 340, 720),
    (380, 410, 670, 720),
    (720, 410, 1000, 720),
    (1060, 410, 1340, 720)
]

def is_mag(r, g, b):
    return (r > 160 and b > 160 and g < 110) or (r > 190 and b > 190 and g < 140)

os.makedirs("assets/world_review/debris_raw", exist_ok=True)
for i, box in enumerate(boxes):
    crop = im.crop(box)
    rgba = Image.new("RGBA", crop.size, (0, 0, 0, 0))
    cpix = crop.load()
    rpix = rgba.load()
    w, h = crop.size
    for y in range(h):
        for x in range(w):
            r, g, b = cpix[x, y]
            if not is_mag(r, g, b):
                rpix[x, y] = (r, g, b, 255)
    bbox = rgba.getbbox()
    if bbox:
        cropped = rgba.crop(bbox)
        cropped.save(f"assets/world_review/debris_raw/cluster_{i}.png")
        print(f"Cluster {i}: size {cropped.size}, non-mag px: {sum(1 for p in cropped.getdata() if p[3] > 0)}")
    else:
        print(f"Cluster {i}: empty")
