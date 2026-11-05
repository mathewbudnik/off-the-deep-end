#!/usr/bin/env python3
import os
from PIL import Image, ImageDraw

RAW_PATH = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/spawn_grate_burst_isolated_spritesheet_1793842290382.jpg"
im = Image.open(RAW_PATH).convert("RGB")

runs = [
    (5, 270),
    (280, 545),
    (556, 820),
    (831, 1096),
    (1106, 1371)
]

def is_mag(r, g, b):
    return (r > 160 and b > 160 and g < 110) or (r > 190 and b > 190 and g < 140)

def snap_palette(r, g, b, a):
    if a < 128:
        return (0, 0, 0, 0)
    # Dark void / underfloor hole (#07060F)
    if r < 24 and g < 24 and b < 30:
        return (7, 6, 15, 255)
    # Water spurt foam streaks (#9FE8FF)
    if b > 185 and g > 165:
        return (159, 232, 255, 255)
    # Corner bolts & popped rivets (#9A96BE)
    if r > 110 and g > 110 and b > 140:
        return (154, 150, 190, 255)
    # Sheared metal edge / water spurt (#3A4C8F)
    if b > 115 and (b > r * 1.2 or g > 65):
        return (58, 76, 143, 255)
    # Metal bars & rim frame (#2F2B6B)
    if b > 65 and (b > r or g > 35):
        return (47, 43, 107, 255)
    # Grate shadow & base (#232055)
    return (35, 32, 85, 255)

# Find common Y-bounds: from y=30 (peak of frame 2) to y=570 (bottom of baseline)
# Height is 540 px. Width per frame is 265 px.
# Scale factor to fit 48x48:
# We want the hole to span approx 30x30 px centered on [24, 24] with baseline at y=38
# The base hole is from y=378 to y=561 (height ~183 px, width ~260 px).
# 183 * scale = ~20-22 px -> scale = 0.115
# Then total height 530 * 0.115 = ~44 px! Fits inside 48 px!
scale = 0.083
baseline_y = 565 # In raw crop coordinates

frames = []
for i, (x1, x2) in enumerate(runs):
    # Crop from y=30 to y=570
    crop = im.crop((x1, 30, x2, 570))
    cw, ch = crop.size
    rgba = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    cpix = crop.load()
    rpix = rgba.load()
    for y in range(ch):
        for x in range(cw):
            r, g, b = cpix[x, y]
            if not is_mag(r, g, b):
                rpix[x, y] = (r, g, b, 255)
                
    # Scale with uniform ratio to preserve spatial motion across frames
    tw = max(1, int(cw * scale))
    th = max(1, int(ch * scale))
    resized = rgba.resize((tw, th), Image.BILINEAR)
    
    frame = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
    # Anchor at center [24, 24]
    # Place baseline at y = 42
    ox = 24 - tw // 2
    oy = 42 - th
    
    respix = resized.load()
    fpix = frame.load()
    for y in range(th):
        for x in range(tw):
            if 0 <= ox + x < 48 and 0 <= oy + y < 48:
                r, g, b, a = respix[x, y]
                if a > 100:
                    fpix[ox + x, oy + y] = snap_palette(r, g, b, a)
                    
    frames.append(frame)

# Build 5-frame strip (240 x 48 px)
strip = Image.new("RGBA", (48 * 5, 48), (0, 0, 0, 0))
for i, fr in enumerate(frames):
    strip.paste(fr, (i * 48, 0), fr)

# Verify Binary Alpha
alphas = [p[3] for p in strip.getdata()]
non_binary = [a for a in alphas if 0 < a < 255]
assert len(non_binary) == 0, f"Fringe detected: {len(non_binary)} semi-transparent pixels!"

os.makedirs("assets/world_review", exist_ok=True)
strip.save("assets/world_review/spawn_grate_burst_test.png")
print("Saved assets/world_review/spawn_grate_burst_test.png (240x48)")

# Build Review Showcase
W, H = 1040, 780
canvas = Image.new("RGBA", (W, H), (15, 14, 38, 255))
draw = ImageDraw.Draw(canvas)

# Title
draw.text((28, 20), "A-05: SPAWN GRATE, BURST - SPRITE REVIEW", fill=(124, 245, 208))
draw.text((28, 44), "5-Frame Burst Animation (48x48 px, Anchor [24, 24], fps 14, Holds Last Frame)", fill=(156, 147, 181))

labels = [
    "F0: Violent Rupture",
    "F1: Airborne Flip",
    "F2: Peak Tumbling Arc",
    "F3: Cover Flung Clear",
    "F4: Persistent Open Hole"
]

# Section 1: 1x Native Scale on Deck Tile Background
draw.text((28, 85), "1. Native 1x Resolution (48x48 px) on Arena Deck Plate", fill=(205, 191, 174))
deck_1x = Image.new("RGBA", (64, 64), (35, 32, 85, 255))
d1_draw = ImageDraw.Draw(deck_1x)
for gx in range(0, 64, 32):
    d1_draw.line([(gx, 0), (gx, 64)], fill=(47, 43, 107), width=1)
for gy in range(0, 64, 32):
    d1_draw.line([(0, gy), (64, gy)], fill=(47, 43, 107), width=1)

for i, fr in enumerate(frames):
    x = 28 + i * 200
    d = deck_1x.copy()
    d.paste(fr, (8, 8), fr)
    canvas.paste(d, (x, 115))
    draw.rectangle([x-1, 115-1, x+64, 115+64], outline=(47, 43, 107))
    draw.text((x, 188), labels[i].split(":")[0], fill=(154, 150, 190))

# Section 2: 2x Scale
draw.text((28, 225), "2. Scaled 2x (96x96 px) - Cover Flip & Water Spurt Dynamics", fill=(124, 245, 208))
deck_2x = deck_1x.resize((128, 128), Image.NEAREST)
for i, fr in enumerate(frames):
    x = 28 + i * 200
    d2 = deck_2x.copy()
    fr2 = fr.resize((96, 96), Image.NEAREST)
    d2.paste(fr2, (16, 16), fr2)
    canvas.paste(d2, (x, 255))
    draw.rectangle([x-1, 255-1, x+128, 255+128], outline=(58, 76, 143))
    draw.text((x, 392), labels[i], fill=(154, 150, 190))

# Section 3: 4x Scale Detail of Frames 1, 2, 4
draw.text((28, 435), "3. Pixel-Level 4x Detail (Airborne Flip, Water Spurt #9FE8FF, Persistent Breach Hole #07060F)", fill=(205, 191, 174))
sample_frames = [1, 2, 4]
deck_4x = deck_1x.resize((240, 240), Image.NEAREST)
for pos_i, f_idx in enumerate(sample_frames):
    x = 28 + pos_i * 340
    d4 = deck_4x.copy()
    fr4 = frames[f_idx].resize((192, 192), Image.NEAREST)
    d4.paste(fr4, (24, 24), fr4)
    canvas.paste(d4, (x, 465))
    draw.rectangle([x-1, 465-1, x+240, 465+240], outline=(124, 245, 208))
    draw.text((x, 715), f"{labels[f_idx]} (4x Detail)", fill=(124, 245, 208))

canvas.save("assets/world_review/spawn_grate_burst_showcase.png")
print("Saved assets/world_review/spawn_grate_burst_showcase.png")
