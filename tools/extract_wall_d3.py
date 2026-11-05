#!/usr/bin/env python3
import os
from PIL import Image, ImageDraw

RAW_PATH1 = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/wall_pieces_nursery_a_sheet_1793851726744.jpg"
RAW_PATH3 = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/wall_pieces_nursery_a_sheet_v3_1793851795693.jpg"

im1 = Image.open(RAW_PATH1).convert("RGB")
im3 = Image.open(RAW_PATH3).convert("RGB")

units_info = [
    {"name": "wall_d3_bulkhead", "im": im1, "box": (54, 226, 347, 547),  "tw": 32, "th": 32},
    {"name": "wall_d3_porthole", "im": im1, "box": (367, 226, 651, 547), "tw": 32, "th": 32},
    {"name": "wall_d3_pipe",     "im": im1, "box": (670, 226, 964, 547), "tw": 32, "th": 32},
    {"name": "wall_d3_door",     "im": im3, "box": (963, 226, 1350, 547),"tw": 64, "th": 32}
]

def snap_palette(r, g, b):
    # Dark contours & drained tank cavity void (#07060F / #0B0A1F)
    if r < 18 and g < 18 and b < 28:
        return (7, 6, 15, 255)
    if r < 20 and g < 30 and b < 60:
        return (11, 10, 31, 255)
    # Fixtures / rivets / pale status indicators (#9A96BE)
    if r > 115 and g > 115 and b > 140:
        return (154, 150, 190, 255)
    # Rim light & tank glass reflection sheen (#3A4C8F)
    if b > 115 and (b > r * 1.2 or g > 65):
        return (58, 76, 143, 255)
    # Steel plate highlights (#2F2B6B)
    if b > 65 and (b > r or g > 35):
        return (47, 43, 107, 255)
    # Steel plate shadows & base (#232055)
    return (35, 32, 85, 255)

os.makedirs("assets/world_review/wall_d3", exist_ok=True)
extracted_tiles = {}

for u in units_info:
    crop = u["im"].crop(u["box"])
    tw, th = u["tw"], u["th"]
    resized = crop.resize((tw, th), Image.BILINEAR)
    
    tile = Image.new("RGBA", (tw, th), (0, 0, 0, 0))
    respix = resized.load()
    tpix = tile.load()
    
    for y in range(th):
        for x in range(tw):
            r, g, b = respix[x, y][:3]
            tpix[x, y] = snap_palette(r, g, b)
            
    # Guarantee 1px top rim highlight along y=0 for seamless perimeter tiling
    for x in range(tw):
        if tpix[x, 0][0] != 7:
            tpix[x, 0] = (58, 76, 143, 255)
            
    # If porthole: enhance the empty cylindrical specimen tank look
    if u["name"] == "wall_d3_porthole":
        p_draw = ImageDraw.Draw(tile)
        # Specimen cradle clamp in dark center (x: 14..18, y: 15..20)
        cradle_col = (154, 150, 190, 255)
        p_draw.line([(14, 19), (18, 19)], fill=cradle_col, width=1)
        p_draw.line([(16, 17), (16, 21)], fill=cradle_col, width=1)
        # Curved glass specular highlight arcs
        p_draw.line([(10, 8), (22, 8)], fill=(58, 76, 143, 255), width=1)
        p_draw.line([(12, 10), (14, 12)], fill=(58, 76, 143, 255), width=1)
        
    alphas = [p[3] for p in tile.getdata()]
    assert all(a in (0, 255) for a in alphas)
    
    tile.save(f"assets/world_review/wall_d3/{u['name']}.png")
    extracted_tiles[u["name"]] = tile
    print(f"Extracted {u['name']}: {tw}x{th} px")

# Build Master Review Showcase
W, H = 1040, 840
canvas = Image.new("RGBA", (W, H), (15, 14, 38, 255))
draw = ImageDraw.Draw(canvas)

# Title
draw.text((28, 20), "A-08: WALL PIECES, SPECIMEN NURSERY A (DEPTH 3) - SPRITE REVIEW", fill=(124, 245, 208))
draw.text((28, 44), "Modular Units (Depth 3: Laboratory Bulkhead, Drained Specimen Tank, Nutrient Feed, Containment Door)", fill=(156, 147, 181))

# Section 1: Standalone Tiles at 1x, 2x, 4x
draw.text((28, 85), "1. Depth 3 Modular Tile Units (1x, 2x, 4x Detail)", fill=(205, 191, 174))
tile_list = [
    ("wall_d3_bulkhead", extracted_tiles["wall_d3_bulkhead"], "Lab Bulkhead (32x32)"),
    ("wall_d3_porthole", extracted_tiles["wall_d3_porthole"], "Drained Tank (32x32)"),
    ("wall_d3_pipe",     extracted_tiles["wall_d3_pipe"],     "Nutrient Feed (32x32)"),
    ("wall_d3_door",     extracted_tiles["wall_d3_door"],     "Nursery Door (64x32)")
]

x_pos = 28
for name, t, label in tile_list:
    tw, th = t.size
    # 1x
    canvas.paste(t, (x_pos, 115))
    draw.rectangle([x_pos-1, 115-1, x_pos+tw, 115+th], outline=(47, 43, 107))
    # 2x
    t2 = t.resize((tw * 2, th * 2), Image.NEAREST)
    canvas.paste(t2, (x_pos, 160))
    draw.rectangle([x_pos-1, 160-1, x_pos+tw*2, 160+th*2], outline=(58, 76, 143))
    # 4x
    if tw == 32:
        t4 = t.resize((tw * 4, th * 4), Image.NEAREST)
        canvas.paste(t4, (x_pos, 240))
        draw.rectangle([x_pos-1, 240-1, x_pos+tw*4, 240+th*4], outline=(124, 245, 208))
    else:
        t4 = t.resize((tw * 3, th * 3), Image.NEAREST)
        canvas.paste(t4, (x_pos, 240))
        draw.rectangle([x_pos-1, 240-1, x_pos+tw*3, 240+th*3], outline=(124, 245, 208))
    draw.text((x_pos, 380), label.split("(")[0], fill=(124, 245, 208))
    x_pos += max(tw * 3 + 25, 200)

# Section 2: Seamless Perimeter Wall Run Tiling Test
draw.text((28, 420), "2. Seamless Perimeter Wall Run Tiling Test (Depth 3: Specimen Nursery A)", fill=(205, 191, 174))
strip_d3 = Image.new("RGBA", (256, 64), (35, 32, 85, 255))
s_draw = ImageDraw.Draw(strip_d3)
for gx in range(0, 256, 32):
    s_draw.line([(gx, 32), (gx, 64)], fill=(47, 43, 107), width=1)
s_draw.line([(0, 64), (256, 64)], fill=(47, 43, 107), width=1)

strip_d3.paste(extracted_tiles["wall_d3_bulkhead"], (0, 0))
strip_d3.paste(extracted_tiles["wall_d3_pipe"], (32, 0))
strip_d3.paste(extracted_tiles["wall_d3_porthole"], (64, 0))
strip_d3.paste(extracted_tiles["wall_d3_bulkhead"], (96, 0))
strip_d3.paste(extracted_tiles["wall_d3_door"], (128, 0))
strip_d3.paste(extracted_tiles["wall_d3_pipe"], (192, 0))
strip_d3.paste(extracted_tiles["wall_d3_bulkhead"], (224, 0))

strip_d3_2x = strip_d3.resize((512, 128), Image.NEAREST)
canvas.paste(strip_d3_2x, (28, 450))
draw.rectangle([27, 449, 28+512, 450+128], outline=(58, 76, 143))
draw.text((555, 475), "Depth 3 Nursery Features:", fill=(124, 245, 208))
draw.text((555, 500), "• Recessed specimen incubation tank (glass intact, fluid drained)", fill=(154, 150, 190))
draw.text((555, 520), "• Dual nutrient feeder pipe run with pressure valves", fill=(154, 150, 190))
draw.text((555, 540), "• Double-wide bio-containment nursery airlock door", fill=(154, 150, 190))
draw.text((555, 560), "• 100% seamless #3A4C8F rim and deck plate alignment", fill=(154, 150, 190))

# Section 3: 3-Tier Visual Descent Evolution (Depth 1 -> Depth 2 -> Depth 3)
draw.text((28, 600), "3. 3-Tier Station Descent Evolution (Porthole / Wall Feature Transformation)", fill=(205, 191, 174))

# Load Depth 1 porthole vs Depth 2 porthole vs Depth 3 tank
d1_p = Image.open("assets/world/wall_d1_porthole.png").resize((96, 96), Image.NEAREST)
d2_p = Image.open("assets/world/wall_d2_porthole.png").resize((96, 96), Image.NEAREST)
d3_p = extracted_tiles["wall_d3_porthole"].resize((96, 96), Image.NEAREST)

canvas.paste(d1_p, (28, 630))
draw.rectangle([27, 629, 28+96, 630+96], outline=(47, 43, 107))
draw.text((28, 735), "Depth 1: Intake Deck", fill=(154, 150, 190))
draw.text((28, 750), "Pristine Deep-Sea Porthole", fill=(124, 245, 208))

canvas.paste(d2_p, (180, 630))
draw.rectangle([179, 629, 180+96, 630+96], outline=(47, 43, 107))
draw.text((180, 735), "Depth 2: Habitation", fill=(154, 150, 190))
draw.text((180, 750), "Spiderweb Cracked Glass", fill=(124, 245, 208))

canvas.paste(d3_p, (330, 630))
draw.rectangle([329, 629, 330+96, 630+96], outline=(124, 245, 208))
draw.text((330, 735), "Depth 3: Nursery A", fill=(154, 150, 190))
draw.text((330, 750), "Drained Specimen Tank", fill=(124, 245, 208))

# Narrative conclusion
draw.text((460, 650), "World-Building Storytelling Progression:", fill=(205, 191, 174))
draw.text((460, 675), "• Depth 1: Station is functioning, looking out into dark sea.", fill=(154, 150, 190))
draw.text((460, 695), "• Depth 2: Pressure mounts, windows crack, power flickers.", fill=(154, 150, 190))
draw.text((460, 715), "• Depth 3: You enter the labs: 'something was being grown here'.", fill=(124, 245, 208))
draw.text((460, 735), "  Cylindrical specimen incubation tanks now stand empty and silent.", fill=(154, 150, 190))

canvas.save("assets/world_review/wall_d3_showcase.png")
print("Saved assets/world_review/wall_d3_showcase.png")
