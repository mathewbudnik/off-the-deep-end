#!/usr/bin/env python3
import os
from PIL import Image, ImageDraw

BULGE_PATH = "assets/world/spawn_grate_bulge.png"
BURST_PATH = "assets/world_review/spawn_grate_burst_test.png"

bulge_img = Image.open(BULGE_PATH)
burst_img = Image.open(BURST_PATH)

# Deck tile background: 80x80 px
deck = Image.new("RGBA", (80, 80), (35, 32, 85, 255))
d_draw = ImageDraw.Draw(deck)
for x in range(0, 80, 32):
    d_draw.line([(x, 0), (x, 80)], fill=(47, 43, 107), width=1)
for y in range(0, 80, 32):
    d_draw.line([(0, y), (80, y)], fill=(47, 43, 107), width=1)

# Sequence:
# Bulge F0 -> Bulge F1 -> Bulge F2 -> Bulge F3 -> Burst F0 -> Burst F1 -> Burst F2 -> Burst F4 (Hole)
steps = [
    {"type": "bulge", "idx": 0, "name": "1. Flush Grate (t=0s)"},
    {"type": "bulge", "idx": 1, "name": "2. Lifting Edge (t=0.3s)"},
    {"type": "bulge", "idx": 2, "name": "3. Bolts Pop (t=0.5s)"},
    {"type": "bulge", "idx": 3, "name": "4. Buckled Peak (t=0.8s)"},
    {"type": "burst", "idx": 0, "name": "5. Rupture (t=0.85s)"},
    {"type": "burst", "idx": 1, "name": "6. Cover Flip (t=0.92s)"},
    {"type": "burst", "idx": 2, "name": "7. Peak Arc (t=1.0s)"},
    {"type": "burst", "idx": 4, "name": "8. Persistent Hole"}
]

images = []
for st in steps:
    d = deck.copy()
    if st["type"] == "bulge":
        b_crop = bulge_img.crop((st["idx"] * 40, 0, (st["idx"] + 1) * 40, 32))
        d.paste(b_crop, (20, 24), b_crop)
    else:
        bu_crop = burst_img.crop((st["idx"] * 48, 0, (st["idx"] + 1) * 48, 48))
        d.paste(bu_crop, (16, 16), bu_crop)
    images.append(d)

montage = Image.new("RGBA", (80 * len(steps), 110), (15, 14, 38, 255))
m_draw = ImageDraw.Draw(montage)
for i, img in enumerate(images):
    x = i * 80
    montage.paste(img, (x, 0))
    m_draw.text((x + 2, 86), steps[i]["name"].split(":")[0], fill=(124, 245, 208))

montage_2x = montage.resize((montage.width * 2, montage.height * 2), Image.NEAREST)
montage_2x.save("assets/world_review/spawn_grate_complete_sequence_2x.png")
print("Saved complete grate lifecycle sequence montage.")
