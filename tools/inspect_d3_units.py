#!/usr/bin/env python3
import os
from PIL import Image

path = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/wall_pieces_nursery_a_sheet_1793851726744.jpg"
im = Image.open(path).convert("RGB")

units = [
    ("u0", (54, 226, 347, 547)),
    ("u1", (367, 226, 651, 547)),
    ("u2", (670, 226, 964, 547)),
    ("u3", (986, 226, 1353, 547))
]

os.makedirs("assets/world_review/d3_raw", exist_ok=True)
for name, box in units:
    crop = im.crop(box)
    crop.save(f"assets/world_review/d3_raw/{name}.png")
    
    # Analyze center area
    w, h = crop.size
    center_box = (w//4, h//4, 3*w//4, 3*h//4)
    center_crop = crop.crop(center_box)
    
    # Check dark void pixels in center (tank cavity)
    void_px = sum(1 for p in center_crop.getdata() if max(p) < 30)
    # Check pipe/bracket pixels (violet slate #4D3F63)
    pipe_px = sum(1 for p in crop.getdata() if p[0] > 60 and p[2] > 75 and p[1] < 70)
    # Check rivets/fixtures
    fixture_px = sum(1 for p in crop.getdata() if p[0] > 120 and p[1] > 120 and p[2] > 140)
    
    print(f"{name} ({w}x{h}): Center Void = {void_px}, Pipe px = {pipe_px}, Fixtures = {fixture_px}")
