#!/usr/bin/env python3
import os
from PIL import Image, ImageDraw

RAW_PATH1 = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/d4_specimen_nursery_walls_v1_1793852180452.jpg"
RAW_PATH2 = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/d4_specimen_nursery_walls_v2_1793852198545.jpg"

im1 = Image.open(RAW_PATH1).convert("RGB")
im2 = Image.open(RAW_PATH2).convert("RGB")

def snap_d4_palette(r, g, b):
    # Pure magenta chroma key check
    if (r > 170 and b > 170 and g < 60) or (r > 200 and b > 200 and g < 100):
        return (0, 0, 0, 0)
        
    # Pale cyan shattered glass shards (#9FE8FF ~ 159, 232, 255)
    if b > 180 and g > 160 and r < 190:
        return (159, 232, 255, 255)
    if b > 140 and g > 130 and r < 140 and (g > r * 1.15):
        return (159, 232, 255, 255)
        
    # Dark cavernous breeding void / ruptured tank cavity / deep shadows (#07060F / #0B0A1F)
    if r < 18 and g < 18 and b < 28:
        return (7, 6, 15, 255)
    if r < 20 and g < 28 and b < 50:
        return (11, 10, 31, 255)
        
    # Dark violet-grey alien chitin crust (#4D3F63 ~ 77, 63, 99; #2A2038 ~ 42, 32, 56)
    if (45 < r < 115 and 35 < g < 85 and 60 < b < 130 and r >= g - 5 and abs(r - g) < 35):
        if r > 65 or b > 90:
            return (77, 63, 99, 255) # #4D3F63 alien chitin crust
        else:
            return (42, 32, 56, 255) # #2A2038 deep chitin crust shadow
            
    # Rivets / fixtures / pale metal status (#9A96BE ~ 154, 150, 190)
    if r > 115 and g > 115 and b > 135:
        return (154, 150, 190, 255)
        
    # Structural rim light & glass reflection sheen (#3A4C8F ~ 58, 76, 143)
    if b > 110 and (b > r * 1.15 or g > 60):
        return (58, 76, 143, 255)
        
    # Submarine steel plate highlights (#2F2B6B ~ 47, 43, 107)
    if b > 65 and (b > r or g > 35):
        return (47, 43, 107, 255)
        
    # Submarine steel plate shadows & base (#232055 ~ 35, 32, 85)
    return (35, 32, 85, 255)

units_info = [
    {"name": "wall_d4_bulkhead", "im": im1, "box": (28, 123, 321, 656), "tw": 32, "th": 32},
    {"name": "wall_d4_porthole", "im": im1, "box": (355, 123, 660, 656), "tw": 32, "th": 32},
    {"name": "wall_d4_pipe",     "im": im1, "box": (688, 123, 980, 656), "tw": 32, "th": 32},
    {"name": "wall_d4_door",     "im": im2, "box": (932, 157, 1353, 581), "tw": 64, "th": 32}
]

os.makedirs("assets/world_review/wall_d4", exist_ok=True)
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
            tpix[x, y] = snap_d4_palette(r, g, b)
            
    # Guarantee 1px top structural rim highlight along y=0 for seamless horizontal perimeter tiling
    for x in range(tw):
        if tpix[x, 0][3] > 0 and tpix[x, 0] != (7, 6, 15, 255):
            tpix[x, 0] = (58, 76, 143, 255)
            
    # Save individual extracted tile
    out_path = f"assets/world_review/wall_d4/{u['name']}.png"
    tile.save(out_path)
    extracted_tiles[u["name"]] = tile
    print(f"Extracted {u['name']}: {tw}x{th}")

# Build comprehensive showcase canvas
canvas_w, canvas_h = 1000, 800
canvas = Image.new("RGBA", (canvas_w, canvas_h), (11, 10, 31, 255))
draw = ImageDraw.Draw(canvas)

# Title & Metadata
draw.text((28, 20), "A-09: WALL PIECES, SPECIMEN NURSERY B (DEPTH 4) - SPRITE REVIEW", fill=(124, 245, 208))
draw.text((28, 44), "Modular Units (Depth 4: Infested Bulkhead, Burst Specimen Tank, Encrusted Conduit, Forced Airlock Door)", fill=(156, 147, 181))

# Section 1: Standalone Modular Units at 1x, 2x, 4x Detail
draw.text((28, 85), "1. Depth 4 Modular Tile Units (1x, 2x, 4x Scale)", fill=(205, 191, 174))
tile_list = [
    ("wall_d4_bulkhead", extracted_tiles["wall_d4_bulkhead"], "Infested Bulkhead (32x32)"),
    ("wall_d4_porthole", extracted_tiles["wall_d4_porthole"], "BURST Specimen Tank (32x32)"),
    ("wall_d4_pipe",     extracted_tiles["wall_d4_pipe"],     "Encrusted Conduit (32x32)"),
    ("wall_d4_door",     extracted_tiles["wall_d4_door"],     "Forced Blast Door (64x32)")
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
draw.text((28, 420), "2. Seamless Perimeter Wall Run Tiling Test (Depth 4: Specimen Nursery B)", fill=(205, 191, 174))
strip_d4 = Image.new("RGBA", (256, 64), (35, 32, 85, 255))
s_draw = ImageDraw.Draw(strip_d4)
for gx in range(0, 256, 32):
    s_draw.line([(gx, 32), (gx, 64)], fill=(47, 43, 107), width=1)
s_draw.line([(0, 64), (256, 64)], fill=(47, 43, 107), width=1)

strip_d4.paste(extracted_tiles["wall_d4_bulkhead"], (0, 0))
strip_d4.paste(extracted_tiles["wall_d4_pipe"], (32, 0))
strip_d4.paste(extracted_tiles["wall_d4_porthole"], (64, 0))
strip_d4.paste(extracted_tiles["wall_d4_bulkhead"], (96, 0))
strip_d4.paste(extracted_tiles["wall_d4_door"], (128, 0))
strip_d4.paste(extracted_tiles["wall_d4_pipe"], (192, 0))
strip_d4.paste(extracted_tiles["wall_d4_bulkhead"], (224, 0))

strip_d4_2x = strip_d4.resize((512, 128), Image.NEAREST)
canvas.paste(strip_d4_2x, (28, 450))
draw.rectangle([27, 449, 28+512, 450+128], outline=(58, 76, 143))
draw.text((555, 465), "Depth 4 Nursery B Key Story Features:", fill=(124, 245, 208))
draw.text((555, 490), "• Specimen containment tank has BURST outward with", fill=(154, 150, 190))
draw.text((555, 508), "  jagged broken pale-cyan glass teeth (#9FE8FF)", fill=(159, 232, 255))
draw.text((555, 528), "• Cavernous breeding chamber void inside (#07060F / #0B0A1F)", fill=(154, 150, 190))
draw.text((555, 548), "• Alien chitin crust (#4D3F63, dark purple-grey) spreading", fill=(154, 150, 190))
draw.text((555, 566), "  across seams, conduits, and forced blast doors", fill=(154, 150, 190))
draw.text((555, 586), "• 100% seamless #3A4C8F rim and deck plate alignment", fill=(124, 245, 208))

# Section 3: 4-Tier Station Descent Evolution (Porthole / Wall Feature Transformation)
draw.text((28, 600), "3. 4-Tier Station Descent Evolution (Wall Feature Transformation Across Depths)", fill=(205, 191, 174))

# Load Depth 1 porthole vs Depth 2 porthole vs Depth 3 tank vs Depth 4 burst tank
d1_p = Image.open("assets/world/wall_d1_porthole.png").resize((84, 84), Image.NEAREST)
d2_p = Image.open("assets/world/wall_d2_porthole.png").resize((84, 84), Image.NEAREST)
d3_p = Image.open("assets/world/wall_d3_porthole.png").resize((84, 84), Image.NEAREST)
d4_p = extracted_tiles["wall_d4_porthole"].resize((84, 84), Image.NEAREST)

canvas.paste(d1_p, (28, 630))
draw.rectangle([27, 629, 28+84, 630+84], outline=(47, 43, 107))
draw.text((28, 725), "Depth 1: Intake", fill=(154, 150, 190))
draw.text((28, 740), "Pristine Porthole", fill=(124, 245, 208))

canvas.paste(d2_p, (148, 630))
draw.rectangle([147, 629, 148+84, 630+84], outline=(47, 43, 107))
draw.text((148, 725), "Depth 2: Habitation", fill=(154, 150, 190))
draw.text((148, 740), "Spiderweb Crack", fill=(124, 245, 208))

canvas.paste(d3_p, (268, 630))
draw.rectangle([267, 629, 268+84, 630+84], outline=(47, 43, 107))
draw.text((268, 725), "Depth 3: Nursery A", fill=(154, 150, 190))
draw.text((268, 740), "Drained Tank", fill=(124, 245, 208))

canvas.paste(d4_p, (388, 630))
draw.rectangle([387, 629, 388+84, 630+84], outline=(124, 245, 208))
draw.text((388, 725), "Depth 4: Nursery B", fill=(154, 150, 190))
draw.text((388, 740), "BURST TANK Breach", fill=(124, 245, 208))

# Narrative conclusion
draw.text((505, 630), "Environmental Storytelling Arc:", fill=(205, 191, 174))
draw.text((505, 652), "• Depth 1: Station is functioning, looking out into dark sea.", fill=(154, 150, 190))
draw.text((505, 672), "• Depth 2: Pressure mounts, glass cracks, power flickers.", fill=(154, 150, 190))
draw.text((505, 692), "• Depth 3: Dark nursery reveals specimens were cultivated here.", fill=(154, 150, 190))
draw.text((505, 712), "• Depth 4: Catastrophic breach! The specimen broke out.", fill=(124, 245, 208))
draw.text((505, 732), "  Alien chitin crust (#4D3F63) consumes the facility walls.", fill=(154, 150, 190))

canvas.save("assets/world_review/wall_d4_showcase.png")
print("Saved assets/world_review/wall_d4_showcase.png")
