#!/usr/bin/env python3
import os
from PIL import Image, ImageDraw, ImageFont

RAW_SHEET = "assets/world_review/raw_breach_sheet.jpg"
im = Image.open(RAW_SHEET).convert("RGB")
w, h = im.size

cols = [(25, 338), (361, 677), (699, 1015), (1037, 1351)]

def is_mag(r, g, b):
    return (r > 160 and b > 160 and g < 110) or (r > 190 and b > 190 and g < 140)

def snap_palette(r, g, b, a):
    if a < 128:
        return (0, 0, 0, 0)
    # Void inside (#07060F)
    if r < 24 and g < 24 and b < 32:
        return (7, 6, 15, 255)
    # Torn metal lips / rim highlight (#3A4C8F)
    if (b > 115 and b > r * 1.3 and b > g * 1.1) or (r < 75 and g < 100 and b > 130):
        return (58, 76, 143, 255)
    # Snapped pipe ends / conduits (#4D3F63)
    if (r > 60 and b > 75 and g < 75) or (r > 70 and g < 80 and b > 70):
        return (77, 63, 99, 255)
    # Rivet / seam highlight (#9A96BE)
    if r > 110 and g > 110 and b > 140:
        return (154, 150, 190, 255)
    # Wall plate steel (#2F2B6B and #232055)
    lum = 0.299 * r + 0.587 * g + 0.114 * b
    if lum > 60:
        return (47, 43, 107, 255)
    else:
        return (35, 32, 85, 255)

# Extract each raw panel
panels = []
for x1, x2 in cols:
    crop = im.crop((x1, 150, x2, 621))
    panels.append(crop)

# Build 96x48 extracted frames
# The top wall line is at y ~ 30 in the crop, breach goes down to ~270.
# Let us crop width 313, height 156 (2:1 aspect ratio) from y=30 to y=186 or y=50 to y=206
extracted_96x48 = []
for p in panels:
    pw, ph = p.size
    # crop upper section where the wall line and breach originate (e.g. y: 20 to 220)
    sub = p.crop((0, 20, pw, 220))
    resized = sub.resize((96, 48), Image.BILINEAR)
    # snap colors
    snapped = Image.new("RGBA", (96, 48), (0, 0, 0, 0))
    spix = resized.load()
    dpix = snapped.load()
    for y in range(48):
        for x in range(96):
            r, g, b = spix[x, y][:3]
            dpix[x, y] = snap_palette(r, g, b, 255)
    extracted_96x48.append(snapped)

# Build a review montage
# Canvas: 1100 x 750 dark background #15133A
canvas = Image.new("RGBA", (1100, 750), (21, 19, 58, 255))
draw = ImageDraw.Draw(canvas)

# Header
draw.text((30, 20), "A-01: POD BREACH HOLE (TOP WALL) - SPRITE REVIEW", fill=(124, 245, 208))
draw.text((30, 42), "Authentic 16-bit Pixel Art Sprite Sheet & Extraction (96x48 px, 4 Frames)", fill=(156, 147, 181))

# Row 1: Raw generated panels (scaled to 120x180 each)
draw.text((30, 80), "1. Raw Model Output (4-Phase Wall Progression)", fill=(205, 191, 174))
labels = ["Frame 0: Intact Bulkhead", "Frame 1: Kinetic Denting", "Frame 2: Violent Fracturing", "Frame 3: Blown Open Void"]
for i, p in enumerate(panels):
    thumb = p.resize((150, 225), Image.NEAREST)
    x = 30 + i * 170
    canvas.paste(thumb, (x, 110))
    draw.text((x, 342), labels[i], fill=(154, 150, 190))

# Row 2: Extracted 96x48 frames at 1x
draw.text((30, 390), "2. Target 96x48 Production Resolution (1x Native Scale)", fill=(205, 191, 174))
for i, fr in enumerate(extracted_96x48):
    x = 30 + i * 120
    # draw a subtle box
    draw.rectangle([x-1, 420-1, x+96, 420+48], outline=(47, 43, 107))
    canvas.paste(fr, (x, 420), fr)
    draw.text((x, 474), f"F{i} (96x48)", fill=(154, 150, 190))

# Row 3: Extracted frames at 4x (384x192 each or side by side)
draw.text((30, 510), "3. Pixel-Level Detail (4x Scale)", fill=(205, 191, 174))
for i, fr in enumerate(extracted_96x48):
    fr4 = fr.resize((192, 96), Image.NEAREST)
    x = 30 + i * 210
    draw.rectangle([x-1, 540-1, x+192, 540+96], outline=(58, 76, 143))
    canvas.paste(fr4, (x, 540), fr4)
    draw.text((x, 642), labels[i].split(":")[0], fill=(124, 245, 208))

# Save review showcase
canvas.save("assets/world_review/breach_top_showcase.png")
print("Saved assets/world_review/breach_top_showcase.png")
