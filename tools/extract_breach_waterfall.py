#!/usr/bin/env python3
import os
from PIL import Image, ImageDraw, ImageFont

RAW_SHEET = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/breach_waterfall_spritesheet_1793840605776.jpg"
im = Image.open(RAW_SHEET).convert("RGB")

runs = [
    (48, 241),
    (264, 461),
    (484, 681),
    (700, 895),
    (920, 1112),
    (1135, 1330)
]

def is_mag(r, g, b):
    return (r > 160 and b > 160 and g < 110) or (r > 190 and b > 190 and g < 140)

def snap_palette(r, g, b, a):
    if a < 128:
        return (0, 0, 0, 0)
    # Dark contour (#07060F)
    if r < 20 and g < 20 and b < 28:
        return (7, 6, 15, 255)
    # Foam highlights / spray streaks (#9FE8FF)
    if b > 185 and g > 165:
        return (159, 232, 255, 255)
    # Primary water torrent (#3A4C8F)
    if b > 115 and (b > r * 1.2 or g > 75):
        return (58, 76, 143, 255)
    # Deep water shadow (#2F3A66)
    if b > 75 and (b > r or g > 45):
        return (47, 58, 102, 255)
    # Deck puddle / splash basin (#232055)
    return (35, 32, 85, 255)

frames = []
for i, (x1, x2) in enumerate(runs):
    crop = im.crop((x1, 60, x2, 679))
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
        frames.append(Image.new("RGBA", (48, 80), (0, 0, 0, 0)))
        continue
    
    content = rgba.crop(bbox)
    # Scale content to fit 48x80 (leaving 1px margin left/right, anchor at top [24, 0])
    target_w, target_h = 44, 78
    sw, sh = content.size
    scale = min(target_w / sw, target_h / sh)
    tw = max(1, int(sw * scale))
    th = max(1, int(sh * scale))
    resized = content.resize((tw, th), Image.BILINEAR)
    
    frame = Image.new("RGBA", (48, 80), (0, 0, 0, 0))
    # Anchor top center [24, 0]
    ox = max(0, min(48 - tw, 24 - tw // 2))
    oy = 0 # Top aligned
    
    respix = resized.load()
    fpix = frame.load()
    for y in range(th):
        for x in range(tw):
            r, g, b, a = respix[x, y]
            if a > 120:
                fpix[ox + x, oy + y] = snap_palette(r, g, b, a)
                
    frames.append(frame)

# Build 6-frame strip (288 x 80 px)
strip = Image.new("RGBA", (48 * 6, 80), (0, 0, 0, 0))
for i, fr in enumerate(frames):
    strip.paste(fr, (i * 48, 0), fr)

# Verify Binary Alpha
alphas = [p[3] for p in strip.getdata()]
non_binary = [a for a in alphas if 0 < a < 255]
assert len(non_binary) == 0, f"Fringe detected: {len(non_binary)} semi-transparent pixels!"

os.makedirs("assets/world_review", exist_ok=True)
strip.save("assets/world_review/waterfall_strip_test.png")
print("Saved assets/world_review/waterfall_strip_test.png (288x80)")

# Build Review Showcase
W, H = 1040, 780
canvas = Image.new("RGBA", (W, H), (15, 14, 38, 255))
draw = ImageDraw.Draw(canvas)

# Title
draw.text((30, 20), "A-02: BREACH WATERFALL - SPRITE REVIEW", fill=(124, 245, 208))
draw.text((30, 44), "6-Frame Continuous Looping Torrent (48x80 px, Anchor [24, 0], fps 10)", fill=(156, 147, 181))

# Deck background tile simulation for realistic in-game preview
deck_1x = Image.new("RGBA", (48, 80), (35, 32, 85, 255))
d1_draw = ImageDraw.Draw(deck_1x)
d1_draw.line([(0, 32), (48, 32)], fill=(47, 43, 107), width=1)
d1_draw.line([(0, 64), (48, 64)], fill=(47, 43, 107), width=1)

# Section 1: 1x Native Scale
draw.text((30, 85), "1. Native 1x Resolution (48x80 px per frame) on Deck Floor", fill=(205, 191, 174))
labels = ["F0: Crest Inrush", "F1: Flow Surge", "F2: Mid Stream", "F3: Churn Crest", "F4: Basin Plunge", "F5: Loop Transition"]

for i, fr in enumerate(frames):
    x = 30 + i * 165
    # draw deck background
    d = deck_1x.copy()
    d.paste(fr, (0, 0), fr)
    canvas.paste(d, (x, 115))
    draw.rectangle([x-1, 115-1, x+48, 115+80], outline=(47, 43, 107))
    draw.text((x, 205), labels[i].split(":")[0], fill=(154, 150, 190))

# Section 2: 2x Scale
draw.text((30, 240), "2. Scaled 2x (96x160 px per frame) - Detail Inspection", fill=(124, 245, 208))
deck_2x = deck_1x.resize((96, 160), Image.NEAREST)
for i, fr in enumerate(frames):
    x = 30 + i * 165
    fr2 = fr.resize((96, 160), Image.NEAREST)
    d = deck_2x.copy()
    d.paste(fr2, (0, 0), fr2)
    canvas.paste(d, (x, 270))
    draw.rectangle([x-1, 270-1, x+96, 270+160], outline=(58, 76, 143))
    draw.text((x, 440), labels[i], fill=(154, 150, 190))

# Section 3: 4x Scale Side-by-Side (Frames 0, 2, 4)
draw.text((30, 480), "3. Pixel-Level 4x Detail (Foam Streaks #9FE8FF, Torrent #3A4C8F, Basin #232055)", fill=(205, 191, 174))
sample_indices = [0, 2, 4]
deck_4x = deck_1x.resize((192, 320), Image.NEAREST)
for pos_i, i in enumerate(sample_indices):
    x = 30 + pos_i * 340
    fr4 = frames[i].resize((192, 220), Image.NEAREST)
    d4 = Image.new("RGBA", (192, 220), (35, 32, 85, 255))
    d4.paste(fr4, (0, 0), fr4)
    canvas.paste(d4, (x, 510))
    draw.rectangle([x-1, 510-1, x+192, 510+220], outline=(124, 245, 208))
    draw.text((x, 740), f"{labels[i]} (4x Detail)", fill=(124, 245, 208))

canvas.save("assets/world_review/waterfall_showcase.png")
print("Saved assets/world_review/waterfall_showcase.png")
