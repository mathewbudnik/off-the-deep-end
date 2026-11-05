#!/usr/bin/env python3
import os
from PIL import Image, ImageDraw

RAW_PATH = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/spawn_grate_bulging_spritesheet_1793841774004.jpg"
im = Image.open(RAW_PATH).convert("RGB")

runs = [
    (28, 321),
    (370, 665),
    (700, 1015),
    (1055, 1348)
]

def is_mag(r, g, b):
    return (r > 160 and b > 160 and g < 110) or (r > 190 and b > 190 and g < 140)

def snap_palette(r, g, b, a):
    if a < 128:
        return (0, 0, 0, 0)
    # Dark void / underfloor crawlspace (#07060F)
    if r < 24 and g < 24 and b < 30:
        return (7, 6, 15, 255)
    # Corner bolts & popped rivets (#9A96BE)
    if r > 110 and g > 110 and b > 140:
        return (154, 150, 190, 255)
    # Edge rim & lifted sheen highlight (#3A4C8F)
    if b > 115 and (b > r * 1.2 or g > 65):
        return (58, 76, 143, 255)
    # Metal bars & plate border (#2F2B6B)
    if b > 65 and (b > r or g > 35):
        return (47, 43, 107, 255)
    # Grate frame & deep shadow (#232055)
    return (35, 32, 85, 255)

frames = []
for i, (x1, x2) in enumerate(runs):
    crop = im.crop((x1, 100, x2, 620))
    cw, ch = crop.size
    rgba = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    cpix = crop.load()
    rpix = rgba.load()
    for y in range(ch):
        for x in range(cw):
            r, g, b = cpix[x, y]
            if not is_mag(r, g, b):
                rpix[x, y] = (r, g, b, 255)
    
    bbox = rgba.getbbox()
    if not bbox:
        frames.append(Image.new("RGBA", (40, 32), (0, 0, 0, 0)))
        continue
    
    content = rgba.crop(bbox)
    # Scale to fit 40x32 with baseline at y=30, center at x=20
    # For frame 0, size is flush (32x28). For frame 3, it bows up to 36x30
    sw, sh = content.size
    scale = min(36 / sw, 30 / sh)
    tw = max(1, int(sw * scale))
    th = max(1, int(sh * scale))
    resized = content.resize((tw, th), Image.BILINEAR)
    
    frame = Image.new("RGBA", (40, 32), (0, 0, 0, 0))
    ox = max(1, min(40 - tw - 1, 20 - tw // 2))
    oy = max(1, min(32 - th - 1, 31 - th)) # Baseline near bottom
    
    respix = resized.load()
    fpix = frame.load()
    for y in range(th):
        for x in range(tw):
            r, g, b, a = respix[x, y]
            if a > 100:
                fpix[ox + x, oy + y] = snap_palette(r, g, b, a)
                
    frames.append(frame)

# Build 4-frame strip (160 x 32 px)
strip = Image.new("RGBA", (40 * 4, 32), (0, 0, 0, 0))
for i, fr in enumerate(frames):
    strip.paste(fr, (i * 40, 0), fr)

# Verify Binary Alpha
alphas = [p[3] for p in strip.getdata()]
non_binary = [a for a in alphas if 0 < a < 255]
assert len(non_binary) == 0, f"Fringe detected: {len(non_binary)} semi-transparent pixels!"

os.makedirs("assets/world_review", exist_ok=True)
strip.save("assets/world_review/spawn_grate_bulge_test.png")
print("Saved assets/world_review/spawn_grate_bulge_test.png (160x32)")

# Build Review Showcase
W, H = 1040, 780
canvas = Image.new("RGBA", (W, H), (15, 14, 38, 255))
draw = ImageDraw.Draw(canvas)

# Title
draw.text((28, 20), "A-04: SPAWN GRATE, BULGING - SPRITE REVIEW", fill=(124, 245, 208))
draw.text((28, 44), "4-Frame Pre-Spawn Alert Animation (40x32 px, Anchor [20, 16], fps 6)", fill=(156, 147, 181))

labels = [
    "F0: Flush Grate (t=0s)",
    "F1: Lifting Edge (t=0.3s)",
    "F2: Bolts Pop / Bow (t=0.5s)",
    "F3: Buckled Critical (t=0.8s)"
]

# Section 1: 1x Native Scale on Deck Tile Background
draw.text((28, 85), "1. Native 1x Resolution (40x32 px) on Arena Deck Plate", fill=(205, 191, 174))
deck_1x = Image.new("RGBA", (64, 48), (35, 32, 85, 255))
d1_draw = ImageDraw.Draw(deck_1x)
for gx in range(0, 64, 32):
    d1_draw.line([(gx, 0), (gx, 48)], fill=(47, 43, 107), width=1)
for gy in range(0, 48, 32):
    d1_draw.line([(0, gy), (64, gy)], fill=(47, 43, 107), width=1)

for i, fr in enumerate(frames):
    x = 28 + i * 240
    d = deck_1x.copy()
    d.paste(fr, (12, 8), fr) # Centered on tile
    canvas.paste(d, (x, 115))
    draw.rectangle([x-1, 115-1, x+64, 115+48], outline=(47, 43, 107))
    draw.text((x, 175), labels[i], fill=(154, 150, 190))

# Section 2: 2x Scale
draw.text((28, 215), "2. Scaled 2x (80x64 px) - Physical Bulging & Gap Expansion", fill=(124, 245, 208))
deck_2x = deck_1x.resize((128, 96), Image.NEAREST)
for i, fr in enumerate(frames):
    x = 28 + i * 240
    d2 = deck_2x.copy()
    fr2 = fr.resize((80, 64), Image.NEAREST)
    d2.paste(fr2, (24, 16), fr2)
    canvas.paste(d2, (x, 245))
    draw.rectangle([x-1, 245-1, x+128, 245+96], outline=(58, 76, 143))
    draw.text((x, 350), labels[i], fill=(154, 150, 190))

# Section 3: 4x Scale Detail
draw.text((28, 395), "3. Pixel-Level 4x Detail (Slotted Bars #2F2B6B, Void Gap #07060F, Bolts #9A96BE)", fill=(205, 191, 174))
deck_4x = deck_1x.resize((220, 160), Image.NEAREST)
for i, fr in enumerate(frames):
    x = 28 + i * 240
    d4 = deck_4x.copy()
    fr4 = fr.resize((160, 128), Image.NEAREST)
    d4.paste(fr4, (30, 16), fr4)
    canvas.paste(d4, (x, 425))
    draw.rectangle([x-1, 425-1, x+220, 425+160], outline=(124, 245, 208))
    draw.text((x, 595), labels[i], fill=(124, 245, 208))

# Section 4: Live Spawn Alert Note
draw.text((28, 640), "In-Engine Spawn Alert (Brotato-style):", fill=(255, 181, 154))
draw.text((28, 665), "Plays for 0.8s at enemy spawn positions before a pack bursts through. Shows physical pressure from beneath.", fill=(154, 150, 190))
draw.text((28, 685), "No yellow markers or exclamation icons needed: the physical deformation & opening void gap tell the story.", fill=(154, 150, 190))

canvas.save("assets/world_review/spawn_grate_bulge_showcase.png")
print("Saved assets/world_review/spawn_grate_bulge_showcase.png")
