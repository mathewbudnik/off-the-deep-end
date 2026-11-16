#!/usr/bin/env python3
import os
from PIL import Image

path = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/wall_pieces_habitation_depth2_spritesheet_1793848608225.jpg"
im = Image.open(path).convert("RGB")

units = [
    ("row0_u0", (40, 37, 378, 363)),
    ("row0_u1", (424, 37, 756, 363)),
    ("row0_u2", (820, 37, 1335, 363)),
    ("row1_u0", (40, 404, 504, 730)),
    ("row1_u1", (550, 404, 825, 730)),
    ("row1_u2", (871, 404, 1335, 730))
]

os.makedirs("assets/world_review/d2_raw", exist_ok=True)
for name, box in units:
    crop = im.crop(box)
    crop.save(f"assets/world_review/d2_raw/{name}.png")
    
    # Analyze features: porthole crack, pipes, door lamps
    # Check for lamp/indicator pixels: bright pale/lavender/white pixels
    lamp_px = sum(1 for p in crop.getdata() if p[0] > 140 and p[1] > 140 and p[2] > 170)
    # Check for dark abyss void pixels
    void_px = sum(1 for p in crop.getdata() if max(p) < 20)
    print(f"{name} ({box[2]-box[0]}x{box[3]-box[1]}): Void px = {void_px}, Lamp px = {lamp_px}")
