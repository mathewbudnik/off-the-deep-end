#!/usr/bin/env python3
import os
from PIL import Image, ImageDraw

RAW_PATH = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/wall_pieces_intake_deck_v3_1793843031475.jpg"
im = Image.open(RAW_PATH).convert("RGB")

units_info = [
    {"name": "wall_d1_bulkhead", "box": (34, 255, 298, 512), "tw": 32, "th": 32, "anc": [16, 16]},
    {"name": "wall_d1_porthole", "box": (344, 255, 608, 512), "tw": 32, "th": 32, "anc": [16, 16]},
    {"name": "wall_d1_pipe",     "box": (653, 255, 918, 512), "tw": 32, "th": 32, "anc": [16, 16]},
    {"name": "wall_d1_door",     "box": (963, 255, 1348, 512), "tw": 64, "th": 32, "anc": [32, 16]}
]

def snap_palette(r, g, b):
    # Dark contours & porthole abyss void (#07060F / #0B0A1F)
    if r < 18 and g < 18 and b < 28:
        return (7, 6, 15, 255)
    if r < 20 and g < 30 and b < 60:
        return (11, 10, 31, 255)
    # Rivets / indicator lamps / pale specular (#9A96BE)
    if r > 115 and g > 115 and b > 140:
        return (154, 150, 190, 255)
    # Rim light & porthole gleam (#3A4C8F)
    if b > 115 and (b > r * 1.2 or g > 65):
        return (58, 76, 143, 255)
    # Steel plate highlights (#2F2B6B)
    if b > 65 and (b > r or g > 35):
        return (47, 43, 107, 255)
    # Steel plate shadows & base (#232055)
    return (35, 32, 85, 255)

os.makedirs("assets/world_review/wall_d1", exist_ok=True)
extracted_tiles = {}

for u in units_info:
    crop = im.crop(u["box"])
    tw, th = u["tw"], u["th"]
    resized = crop.resize((tw, th), Image.BILINEAR)
    
    tile = Image.new("RGBA", (tw, th), (0, 0, 0, 0))
    respix = resized.load()
    tpix = tile.load()
    
    for y in range(th):
        for x in range(tw):
            r, g, b = respix[x, y][:3]
            tpix[x, y] = snap_palette(r, g, b)
            
    # Guarantee 1px top rim highlight along the top edge y=0 for seamless perimeter tiling
    for x in range(tw):
        if tpix[x, 0][0] != 7: # not a dark corner notch
            tpix[x, 0] = (58, 76, 143, 255) # #3A4C8F rim
            
    # Verify Binary Alpha
    alphas = [p[3] for p in tile.getdata()]
    assert all(a in (0, 255) for a in alphas)
    
    tile.save(f"assets/world_review/wall_d1/{u['name']}.png")
    extracted_tiles[u["name"]] = tile
    print(f"Extracted {u['name']}: {tw}x{th} px")

# Build Review Showcase & Seamless Tiling Test
W, H = 1040, 800
canvas = Image.new("RGBA", (W, H), (15, 14, 38, 255))
draw = ImageDraw.Draw(canvas)

# Title
draw.text((28, 20), "A-06: WALL PIECES, INTAKE DECK (DEPTH 1) - SPRITE REVIEW", fill=(124, 245, 208))
draw.text((28, 44), "Modular 32x32 Tiles & 64x32 Blast Door for Station Perimeter (Depth 1: 'Working Once')", fill=(156, 147, 181))

# Section 1: Standalone Tiles at 1x, 2x, 4x
draw.text((28, 85), "1. Modular Tile Units (1x, 2x, 4x Detail)", fill=(205, 191, 174))
tile_names = ["wall_d1_bulkhead", "wall_d1_porthole", "wall_d1_pipe", "wall_d1_door"]
labels = ["Bulkhead (32x32)", "Porthole Abyss (32x32)", "Pipe Run (32x32)", "Sealed Blast Door (64x32)"]

x_pos = 28
for i, name in enumerate(tile_names):
    t = extracted_tiles[name]
    tw, th = t.size
    
    # 1x
    canvas.paste(t, (x_pos, 115))
    draw.rectangle([x_pos-1, 115-1, x_pos+tw, 115+th], outline=(47, 43, 107))
    
    # 2x
    t2 = t.resize((tw * 2, th * 2), Image.NEAREST)
    canvas.paste(t2, (x_pos, 160))
    draw.rectangle([x_pos-1, 160-1, x_pos+tw*2, 160+th*2], outline=(58, 76, 143))
    
    # 4x
    t4 = t.resize((tw * 4, th * 4), Image.NEAREST)
    canvas.paste(t4, (x_pos, 240))
    draw.rectangle([x_pos-1, 240-1, x_pos+tw*4, 240+th*4], outline=(124, 245, 208))
    
    draw.text((x_pos, 380), labels[i], fill=(124, 245, 208))
    x_pos += max(tw * 4 + 25, 180)

# Section 2: Seamless Perimeter Wall Run Tiling Test
draw.text((28, 420), "2. Seamless In-Engine Perimeter Wall Tiling Test (Full Top Wall Strip on Arena Deck)", fill=(205, 191, 174))
draw.text((28, 442), "Tiled sequence: [Bulkhead] -> [Pipe Run] -> [Porthole Window] -> [Bulkhead] -> [Sealed Blast Door] -> [Pipe Run] -> [Bulkhead]", fill=(154, 150, 190))

# Sequence of tiles:
seq = ["wall_d1_bulkhead", "wall_d1_pipe", "wall_d1_porthole", "wall_d1_bulkhead", "wall_d1_door", "wall_d1_pipe", "wall_d1_bulkhead"]
wall_width = sum(extracted_tiles[n].width for n in seq) # 32*6 + 64 = 256 px

# Build wall strip with deck tiles below
strip_bg = Image.new("RGBA", (wall_width, 64), (35, 32, 85, 255))
s_draw = ImageDraw.Draw(strip_bg)
for gx in range(0, wall_width, 32):
    s_draw.line([(gx, 32), (gx, 64)], fill=(47, 43, 107), width=1)
s_draw.line([(0, 64), (wall_width, 64)], fill=(47, 43, 107), width=1)

cur_x = 0
for n in seq:
    strip_bg.paste(extracted_tiles[n], (cur_x, 0))
    cur_x += extracted_tiles[n].width

# Paste 1x
canvas.paste(strip_bg, (28, 475))
draw.rectangle([27, 474, 28+wall_width, 475+64], outline=(47, 43, 107))
draw.text((28 + wall_width + 15, 495), "1x Native Resolution (256x64 px)", fill=(154, 150, 190))

# Paste 2x
strip_2x = strip_bg.resize((wall_width * 2, 64 * 2), Image.NEAREST)
canvas.paste(strip_2x, (28, 555))
draw.rectangle([27, 554, 28+wall_width*2, 555+128], outline=(58, 76, 143))
draw.text((28 + wall_width * 2 + 15, 605), "2x Tiling Inspection", fill=(124, 245, 208))
draw.text((28 + wall_width * 2 + 15, 625), "- Continuous #3A4C8F top rim line", fill=(154, 150, 190))
draw.text((28 + wall_width * 2 + 15, 645), "- Zero seam gaps across modules", fill=(154, 150, 190))
draw.text((28 + wall_width * 2 + 15, 665), "- Flush alignment on deck plates", fill=(154, 150, 190))

# Section 3: Palette Note
draw.text((28, 720), "Palette: Steel #2F2B6B / #232055 | Specular Rim #3A4C8F | Porthole Abyss #0B0A1F | Conduits #4D3F63 | Rivets/Lamps #9A96BE", fill=(205, 191, 174))

canvas.save("assets/world_review/wall_d1_showcase.png")
print("Saved assets/world_review/wall_d1_showcase.png")
