#!/usr/bin/env python3
import os
from PIL import Image, ImageDraw

RAW_SHEET = "assets/world_review/raw_breach_sheet.jpg"
im = Image.open(RAW_SHEET).convert("RGB")
cols = [(25, 338), (361, 677), (699, 1015), (1037, 1351)]

def snap_palette(r, g, b):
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

# Option A: Solid Panel (retains the plate texture around the hole)
opt_a_frames = []
for x1, x2 in cols:
    crop = im.crop((x1, 150, x2, 621))
    sub = crop.crop((0, 20, crop.width, 220))
    resized = sub.resize((96, 48), Image.BILINEAR)
    snapped = Image.new("RGBA", (96, 48), (0, 0, 0, 0))
    spix = resized.load()
    dpix = snapped.load()
    for y in range(48):
        for x in range(96):
            r, g, b = spix[x, y][:3]
            dpix[x, y] = snap_palette(r, g, b)
    opt_a_frames.append(snapped)

# Option B: Contoured Jagged Breach (Transparent outside the torn petals so it sits naturally on the deck)
# In Option B, the top 8px are wall bulkhead plate, and below y=8, only the void, torn metal petals, and popped rivets are opaque; outside is transparent
opt_b_frames = []
for i, x1_x2 in enumerate(cols):
    x1, x2 = x1_x2
    crop = im.crop((x1, 150, x2, 621))
    sub = crop.crop((0, 20, crop.width, 220))
    resized = sub.resize((96, 48), Image.BILINEAR)
    snapped = Image.new("RGBA", (96, 48), (0, 0, 0, 0))
    spix = resized.load()
    dpix = snapped.load()
    for y in range(48):
        for x in range(96):
            r, g, b = spix[x, y][:3]
            col = snap_palette(r, g, b)
            # Check if this pixel is part of the wall/breach feature
            if i == 0:
                # Frame 0: top wall plate line (y < 10)
                if y < 10:
                    dpix[x, y] = col
                else:
                    dpix[x, y] = (0, 0, 0, 0)
            elif i == 1:
                # Frame 1: denting downward (bulge down to y < 20 in center)
                center_dist = abs(x - 48)
                bulge_depth = max(10, 22 - int(center_dist * 0.35))
                if y < bulge_depth:
                    dpix[x, y] = col
                else:
                    dpix[x, y] = (0, 0, 0, 0)
            elif i == 2:
                # Frame 2: cracking fissure
                center_dist = abs(x - 48)
                crack_depth = max(10, 32 - int(center_dist * 0.5))
                if y < crack_depth and (col[0] == 7 or col[2] == 143 or col[0] == 154 or y < 14):
                    dpix[x, y] = col
                else:
                    dpix[x, y] = (0, 0, 0, 0)
            else:
                # Frame 3: full jagged breach hole & curled metal petals
                # Void pixels or lip/pipe highlights or within the tear contour
                center_dist = abs(x - 48)
                petal_depth = max(10, 42 - int(center_dist * 0.65))
                if y < petal_depth and (col[0] == 7 or col[2] == 143 or col[0] == 77 or y < 12 or center_dist < 36):
                    dpix[x, y] = col
                else:
                    dpix[x, y] = (0, 0, 0, 0)
    opt_b_frames.append(snapped)

# Build Master Comparison Showcase
W, H = 1040, 840
canvas = Image.new("RGBA", (W, H), (15, 14, 38, 255))
draw = ImageDraw.Draw(canvas)

# Title
draw.text((28, 20), "A-01: POD BREACH HOLE (TOP WALL) - SPRITE REVIEW", fill=(124, 245, 208))
draw.text((28, 44), "16-Bit Pixel Art 4-Phase Progression (96x48 px, Anchor [48, 4])", fill=(156, 147, 181))

labels = ["F0: Intact Wall", "F1: Kinetic Dent", "F2: Deep Fracture", "F3: Blown Open Void"]

# Section 1: Option A (Solid Plate Background)
draw.text((28, 85), "OPTION A: Full Wall Plate Texture (Solid 96x48 Rectangular Panel)", fill=(255, 181, 154))
for i, fr in enumerate(opt_a_frames):
    # 1x
    x1 = 28 + i * 240
    canvas.paste(fr, (x1, 115), fr)
    draw.rectangle([x1-1, 115-1, x1+96, 115+48], outline=(47, 43, 107))
    # 2x
    fr2 = fr.resize((192, 96), Image.NEAREST)
    canvas.paste(fr2, (x1, 175), fr2)
    draw.rectangle([x1-1, 175-1, x1+192, 175+96], outline=(58, 76, 143))
    draw.text((x1, 280), labels[i], fill=(154, 150, 190))

# Section 2: Option B (Contoured Petals on Deck Grid)
draw.text((28, 320), "OPTION B: Contoured Jagged Breach (Transparent Alpha Outside Petals - Blends onto Deck)", fill=(124, 245, 208))
# Simulate deck tiles under Option B to preview actual in-game look
deck_bg = Image.new("RGBA", (192, 96), (35, 32, 85, 255))
d_draw = ImageDraw.Draw(deck_bg)
for gx in range(0, 192, 32):
    d_draw.line([(gx, 0), (gx, 96)], fill=(47, 43, 107), width=1)
for gy in range(0, 96, 32):
    d_draw.line([(gy, 0), (192, gy)], fill=(47, 43, 107), width=1)

for i, fr in enumerate(opt_b_frames):
    x1 = 28 + i * 240
    # 1x on deck
    d1 = deck_bg.resize((96, 48), Image.NEAREST).copy()
    d1.paste(fr, (0, 0), fr)
    canvas.paste(d1, (x1, 350))
    draw.rectangle([x1-1, 350-1, x1+96, 350+48], outline=(47, 43, 107))
    # 2x on deck
    d2 = deck_bg.copy()
    fr2 = fr.resize((192, 96), Image.NEAREST)
    d2.paste(fr2, (0, 0), fr2)
    canvas.paste(d2, (x1, 410))
    draw.rectangle([x1-1, 410-1, x1+192, 410+96], outline=(58, 76, 143))
    draw.text((x1, 515), labels[i], fill=(124, 245, 208))

# Section 3: Large 4x Detail of Frame 3 (The Torn Breach Hole)
draw.text((28, 555), "FRAME 3 CLOSE-UP (4x Detail - Metal Petals, Snapped Conduits, Abyss Void)", fill=(205, 191, 174))

# 4x of Option A
f3_a_4x = opt_a_frames[3].resize((384, 192), Image.NEAREST)
canvas.paste(f3_a_4x, (28, 585))
draw.rectangle([27, 584, 28+384, 585+192], outline=(58, 76, 143))
draw.text((28, 785), "Option A (4x Solid Panel)", fill=(154, 150, 190))

# 4x of Option B on Deck
deck_4x = Image.new("RGBA", (384, 192), (35, 32, 85, 255))
d4_draw = ImageDraw.Draw(deck_4x)
for gx in range(0, 384, 64):
    d4_draw.line([(gx, 0), (gx, 192)], fill=(47, 43, 107), width=2)
for gy in range(0, 192, 64):
    d4_draw.line([(0, gy), (384, gy)], fill=(47, 43, 107), width=2)
f3_b_4x = opt_b_frames[3].resize((384, 192), Image.NEAREST)
deck_4x.paste(f3_b_4x, (0, 0), f3_b_4x)
canvas.paste(deck_4x, (450, 585))
draw.rectangle([449, 584, 450+384, 585+192], outline=(124, 245, 208))
draw.text((450, 785), "Option B (4x Blended onto Arena Deck)", fill=(124, 245, 208))

canvas.save("assets/world_review/breach_top_showcase.png")
print("Saved assets/world_review/breach_top_showcase.png")
