#!/usr/bin/env python3
import os
from PIL import Image, ImageDraw

selected_indices = [0, 1, 2, 4, 5, 6]

def snap_palette(r, g, b, a):
    if a < 128:
        return (0, 0, 0, 0)
    # Dark contour (#07060F)
    if r < 24 and g < 24 and b < 32:
        return (7, 6, 15, 255)
    # Popped steel rivets & sharp specular highlight (#9A96BE)
    if r > 110 and g > 110 and b > 140:
        return (154, 150, 190, 255)
    # Shard body sheen highlight (#3A4C8F)
    if b > 115 and (b > r * 1.2 or g > 70):
        return (58, 76, 143, 255)
    # Dark steel shard (#2F2B6B)
    if b > 70 and (b > r or g > 40):
        return (47, 43, 107, 255)
    # Marine silt / dust cloud (#232055)
    return (35, 32, 85, 255)

frames = []
for f_i, cluster_idx in enumerate(selected_indices):
    crop_path = f"assets/world_review/debris_raw/cluster_{cluster_idx}.png"
    im = Image.open(crop_path)
    cw, ch = im.size
    
    # Scale to fit into 96x96 with top anchor at y=8
    # Max target size: w=90, h=82
    max_w = 90
    max_h = 82
    scale = min(max_w / cw, max_h / ch)
    tw = max(1, int(cw * scale))
    th = max(1, int(ch * scale))
    resized = im.resize((tw, th), Image.BILINEAR)
    
    frame = Image.new("RGBA", (96, 96), (0, 0, 0, 0))
    ox = max(1, min(96 - tw - 1, 48 - tw // 2))
    oy = 8 # Origin at anchor [48, 8]
    
    respix = resized.load()
    fpix = frame.load()
    for y in range(th):
        for x in range(tw):
            r, g, b, a = respix[x, y]
            if a > 100:
                fpix[ox + x, oy + y] = snap_palette(r, g, b, a)
                
    frames.append(frame)

# Build 6-frame strip (576 x 96 px)
strip = Image.new("RGBA", (96 * 6, 96), (0, 0, 0, 0))
for i, fr in enumerate(frames):
    strip.paste(fr, (i * 96, 0), fr)

# Verify Binary Alpha
alphas = [p[3] for p in strip.getdata()]
non_binary = [a for a in alphas if 0 < a < 255]
assert len(non_binary) == 0, f"Fringe detected: {len(non_binary)} semi-transparent pixels!"

os.makedirs("assets/world_review", exist_ok=True)
strip.save("assets/world_review/fx_breach_debris_test.png")
print("Saved assets/world_review/fx_breach_debris_test.png (576x96)")

# Build Review Showcase
W, H = 1040, 840
canvas = Image.new("RGBA", (W, H), (15, 14, 38, 255))
draw = ImageDraw.Draw(canvas)

# Title
draw.text((28, 20), "A-03: BREACH DEBRIS BURST - SPRITE REVIEW", fill=(124, 245, 208))
draw.text((28, 44), "6-Frame One-Shot Debris Burst (96x96 px, Anchor [48, 8], fps 18)", fill=(156, 147, 181))

labels = [
    "F0: Kinetic Rupture",
    "F1: Peak Expansion",
    "F2: Fan Dispersion",
    "F3: Water Drag Decel",
    "F4: Sinking Shards",
    "F5: Dissolved Flecks"
]

# Section 1: 1x Native Scale on Deck Tile Background
draw.text((28, 85), "1. Native 1x Resolution (96x96 px per frame) on Arena Deck", fill=(205, 191, 174))
deck_1x = Image.new("RGBA", (96, 96), (35, 32, 85, 255))
d1_draw = ImageDraw.Draw(deck_1x)
for gx in range(0, 96, 32):
    d1_draw.line([(gx, 0), (gx, 96)], fill=(47, 43, 107), width=1)
for gy in range(0, 96, 32):
    d1_draw.line([(0, gy), (96, gy)], fill=(47, 43, 107), width=1)

for i, fr in enumerate(frames):
    x = 28 + i * 165
    d = deck_1x.copy()
    d.paste(fr, (0, 0), fr)
    canvas.paste(d, (x, 115))
    draw.rectangle([x-1, 115-1, x+96, 115+96], outline=(47, 43, 107))
    draw.text((x, 218), labels[i].split(":")[0], fill=(154, 150, 190))

# Section 2: 2x Scale Side-by-Side
draw.text((28, 250), "2. Scaled 2x (192x192 px per frame) - Shard & Rivet Dispersion", fill=(124, 245, 208))
deck_2x = Image.new("RGBA", (140, 140), (35, 32, 85, 255))
d2_draw = ImageDraw.Draw(deck_2x)
for gx in range(0, 140, 32):
    d2_draw.line([(gx, 0), (gx, 140)], fill=(47, 43, 107), width=1)
for gy in range(0, 140, 32):
    d2_draw.line([(0, gy), (140, gy)], fill=(47, 43, 107), width=1)

for i, fr in enumerate(frames):
    x = 28 + i * 165
    fr_thumb = fr.resize((140, 140), Image.NEAREST)
    d = deck_2x.copy()
    d.paste(fr_thumb, (0, 0), fr_thumb)
    canvas.paste(d, (x, 280))
    draw.rectangle([x-1, 280-1, x+140, 280+140], outline=(58, 76, 143))
    draw.text((x, 428), labels[i], fill=(154, 150, 190))

# Section 3: Pixel-Level 4x Close-Up of Frames 0, 1, 3
draw.text((28, 470), "3. Pixel-Level 4x Detail (Steel Shards #3A4C8F, Popped Rivets #9A96BE, Silt #232055)", fill=(205, 191, 174))
sample_frames = [0, 1, 3]
for pos_i, f_idx in enumerate(sample_frames):
    x = 28 + pos_i * 340
    fr4 = frames[f_idx].resize((320, 320), Image.NEAREST)
    d4 = Image.new("RGBA", (320, 320), (35, 32, 85, 255))
    d4_draw = ImageDraw.Draw(d4)
    for gx in range(0, 320, 64):
        d4_draw.line([(gx, 0), (gx, 320)], fill=(47, 43, 107), width=2)
    for gy in range(0, 320, 64):
        d4_draw.line([(0, gy), (320, gy)], fill=(47, 43, 107), width=2)
    d4.paste(fr4, (0, 0), fr4)
    canvas.paste(d4, (x, 500))
    draw.rectangle([x-1, 500-1, x+320, 500+320], outline=(124, 245, 208))
    draw.text((x, 825), f"{labels[f_idx]} (4x Detail)", fill=(124, 245, 208))

canvas.save("assets/world_review/breach_debris_showcase.png")
print("Saved assets/world_review/breach_debris_showcase.png")
