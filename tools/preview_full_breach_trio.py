#!/usr/bin/env python3
import os
from PIL import Image, ImageDraw

BREACH_PATH = "assets/hope/breach_top.png"
WATERFALL_PATH = "assets/hope/waterfall.png"
DEBRIS_PATH = "assets/world_review/fx_breach_debris_test.png"

breach_img = Image.open(BREACH_PATH)
waterfall_img = Image.open(WATERFALL_PATH)
debris_img = Image.open(DEBRIS_PATH)

# Arena deck backdrop: 160 x 140
deck = Image.new("RGBA", (160, 140), (35, 32, 85, 255))
d_draw = ImageDraw.Draw(deck)
for x in range(0, 160, 32):
    d_draw.line([(x, 0), (x, 140)], fill=(47, 43, 107), width=1)
for y in range(0, 140, 32):
    d_draw.line([(0, y), (160, y)], fill=(47, 43, 107), width=1)

# Sequence stages:
# t=0: Wall intact
# t=1: Wall denting
# t=2: Wall cracking + initial debris blast
# t=3: Hole wide open + peak debris blast + waterfall burst begins
# t=4: Hole open + debris settling in water + full waterfall torrent
# t=5: Hole open + debris dissolved + steady waterfall loop
stages = [
    {"b_f": 0, "d_f": None, "w_f": None, "desc": "1. Wall Intact (t=0s)"},
    {"b_f": 1, "d_f": None, "w_f": None, "desc": "2. Wall Denting (t=0.2s)"},
    {"b_f": 2, "d_f": 0,    "w_f": None, "desc": "3. Fracture Impact (t=0.3s)"},
    {"b_f": 3, "d_f": 1,    "w_f": 0,    "desc": "4. Rupture Burst (t=0.5s)"},
    {"b_f": 3, "d_f": 3,    "w_f": 2,    "desc": "5. Debris Drag & Plunge"},
    {"b_f": 3, "d_f": 5,    "w_f": 4,    "desc": "6. Steady Torrent Loop"}
]

# Origin at (80, 10)
# breach anchor [48, 4] -> paste at (80-48, 10-4) = (32, 6)
# debris anchor [48, 8] -> paste at (80-48, 10-8) = (32, 2)
# waterfall anchor [24, 0] -> paste at (80-24, 10-0) = (56, 10)

stage_images = []
for st in stages:
    frame = deck.copy()
    # Breach
    b_crop = breach_img.crop((st["b_f"] * 96, 0, (st["b_f"] + 1) * 96, 48))
    frame.paste(b_crop, (32, 6), b_crop)
    # Waterfall
    if st["w_f"] is not None:
        w_crop = waterfall_img.crop((st["w_f"] * 48, 0, (st["w_f"] + 1) * 48, 80))
        frame.paste(w_crop, (56, 10), w_crop)
    # Debris
    if st["d_f"] is not None:
        d_crop = debris_img.crop((st["d_f"] * 96, 0, (st["d_f"] + 1) * 96, 96))
        frame.paste(d_crop, (32, 2), d_crop)
    stage_images.append(frame)

# Save composite montage
montage = Image.new("RGBA", (160 * 6, 170), (15, 14, 38, 255))
m_draw = ImageDraw.Draw(montage)
for i, simg in enumerate(stage_images):
    x = i * 160
    montage.paste(simg, (x, 0))
    m_draw.text((x + 6, 146), stages[i]["desc"], fill=(124, 245, 208))

montage.save("assets/world_review/breach_trio_sequence.png")
montage_2x = montage.resize((montage.width * 2, montage.height * 2), Image.NEAREST)
montage_2x.save("assets/world_review/breach_trio_sequence_2x.png")
print("Saved breach trio full sequence montage.")
