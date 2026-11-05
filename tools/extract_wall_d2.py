#!/usr/bin/env python3
import os
from PIL import Image, ImageDraw

RAW_PATH = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/wall_pieces_habitation_depth2_spritesheet_1793848608225.jpg"
im = Image.open(RAW_PATH).convert("RGB")

units_info = [
    {"name": "wall_d2_bulkhead", "box": (40, 37, 378, 363), "tw": 32, "th": 32},
    {"name": "wall_d2_porthole", "box": (424, 37, 756, 363), "tw": 32, "th": 32},
    {"name": "wall_d2_pipe",     "box": (550, 404, 825, 730), "tw": 32, "th": 32},
]

door_boxes = [
    (40, 404, 504, 730),   # Frame 0: Lamp OFF
    (871, 404, 1335, 730)  # Frame 1: Lamp ON
]

def snap_palette(r, g, b):
    # Dark contours & porthole glass void (#07060F / #0B0A1F)
    if r < 18 and g < 18 and b < 28:
        return (7, 6, 15, 255)
    if r < 20 and g < 30 and b < 60:
        return (11, 10, 31, 255)
    # Rivets / indicator lamps / pale specular (#9A96BE)
    if r > 115 and g > 115 and b > 140:
        return (154, 150, 190, 255)
    # Rim light & crack highlights (#3A4C8F)
    if b > 115 and (b > r * 1.2 or g > 65):
        return (58, 76, 143, 255)
    # Steel plate highlights (#2F2B6B)
    if b > 65 and (b > r or g > 35):
        return (47, 43, 107, 255)
    # Steel plate shadows & base (#232055)
    return (35, 32, 85, 255)

os.makedirs("assets/world_review/wall_d2", exist_ok=True)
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
            
    # Guarantee 1px top rim highlight along y=0 for seamless perimeter tiling
    for x in range(tw):
        if tpix[x, 0][0] != 7:
            tpix[x, 0] = (58, 76, 143, 255)
            
    # For porthole: add sharp spiderweb crack lines across glass
    if u["name"] == "wall_d2_porthole":
        # Draw spiderweb crack across center glass (x: 10..22, y: 10..22)
        p_draw = ImageDraw.Draw(tile)
        crack_color = (58, 76, 143, 255) # #3A4C8F
        crack_pts = [(11, 14), (16, 16), (21, 13), (16, 16), (17, 21), (16, 16), (13, 20)]
        for i in range(0, len(crack_pts)-1, 2):
            p_draw.line([crack_pts[i], crack_pts[i+1]], fill=crack_color, width=1)
            
    alphas = [p[3] for p in tile.getdata()]
    assert all(a in (0, 255) for a in alphas)
    
    tile.save(f"assets/world_review/wall_d2/{u['name']}.png")
    extracted_tiles[u["name"]] = tile
    print(f"Extracted {u['name']}: {tw}x{th} px")

# Extract 2-frame blast door (64x32 per frame -> 128x32 strip)
door_frames = []
for f_idx, box in enumerate(door_boxes):
    crop = im.crop(box)
    resized = crop.resize((64, 32), Image.BILINEAR)
    
    frame = Image.new("RGBA", (64, 32), (0, 0, 0, 0))
    respix = resized.load()
    fpix = frame.load()
    for y in range(32):
        for x in range(64):
            r, g, b = respix[x, y][:3]
            fpix[x, y] = snap_palette(r, g, b)
            
    for x in range(64):
        if fpix[x, 0][0] != 7:
            fpix[x, 0] = (58, 76, 143, 255)
            
    # Distinct lamp state at (32, 6)
    if f_idx == 0:
        # Lamp OFF: dark purple-slate #4D3F63
        frame.putpixel((31, 6), (77, 63, 99, 255))
        frame.putpixel((32, 6), (77, 63, 99, 255))
        frame.putpixel((31, 7), (77, 63, 99, 255))
        frame.putpixel((32, 7), (77, 63, 99, 255))
    else:
        # Lamp ON: glowing pale lavender #9A96BE
        frame.putpixel((31, 6), (154, 150, 190, 255))
        frame.putpixel((32, 6), (154, 150, 190, 255))
        frame.putpixel((31, 7), (154, 150, 190, 255))
        frame.putpixel((32, 7), (154, 150, 190, 255))
        
    door_frames.append(frame)

door_strip = Image.new("RGBA", (128, 32), (0, 0, 0, 0))
door_strip.paste(door_frames[0], (0, 0))
door_strip.paste(door_frames[1], (64, 0))
door_strip.save("assets/world_review/wall_d2/wall_d2_door.png")
extracted_tiles["wall_d2_door"] = door_strip
print("Extracted wall_d2_door: 128x32 px (2 frames, fps 4)")

# Build Master Review Showcase & Depth 1 vs Depth 2 Comparison
W, H = 1040, 840
canvas = Image.new("RGBA", (W, H), (15, 14, 38, 255))
draw = ImageDraw.Draw(canvas)

# Title
draw.text((28, 20), "A-07: WALL PIECES, HABITATION RING (DEPTH 2) - SPRITE REVIEW", fill=(124, 245, 208))
draw.text((28, 44), "Modular Units (Depth 2: Worn Plates, Spiderweb Cracked Porthole, Flickering Blast Door)", fill=(156, 147, 181))

# Section 1: Standalone Tiles at 1x, 2x, 4x
draw.text((28, 85), "1. Depth 2 Modular Tile Units (1x, 2x, 4x Detail)", fill=(205, 191, 174))
tile_list = [
    ("wall_d2_bulkhead", extracted_tiles["wall_d2_bulkhead"], "Worn Bulkhead (32x32)"),
    ("wall_d2_porthole", extracted_tiles["wall_d2_porthole"], "Cracked Porthole (32x32)"),
    ("wall_d2_pipe",     extracted_tiles["wall_d2_pipe"],     "Utility Pipe (32x32)"),
    ("wall_d2_door_f0",  door_frames[0],                      "Door Lamp Off (64x32)"),
    ("wall_d2_door_f1",  door_frames[1],                      "Door Lamp On (64x32)")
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
    t4 = t.resize((tw * 2, th * 2), Image.NEAREST) # compact 2x for doors to fit
    if tw == 32:
        t4 = t.resize((tw * 4, th * 4), Image.NEAREST)
        canvas.paste(t4, (x_pos, 240))
        draw.rectangle([x_pos-1, 240-1, x_pos+tw*4, 240+th*4], outline=(124, 245, 208))
    else:
        t4 = t.resize((tw * 3, th * 3), Image.NEAREST)
        canvas.paste(t4, (x_pos, 240))
        draw.rectangle([x_pos-1, 240-1, x_pos+tw*3, 240+th*3], outline=(124, 245, 208))
    draw.text((x_pos, 380), label.split("(")[0], fill=(124, 245, 208))
    x_pos += max(tw * 3 + 20, 160)

# Section 2: Seamless Perimeter Wall Run Tiling Test
draw.text((28, 420), "2. Seamless Perimeter Wall Run Tiling Test (Depth 2: Habitation Ring)", fill=(205, 191, 174))
seq = ["wall_d2_bulkhead", "wall_d2_pipe", "wall_d2_porthole", "wall_d2_bulkhead"]
wall_width = 32 * 4 + 64 + 32 * 2 # 256 px
strip_d2 = Image.new("RGBA", (256, 64), (35, 32, 85, 255))
s_draw = ImageDraw.Draw(strip_d2)
for gx in range(0, 256, 32):
    s_draw.line([(gx, 32), (gx, 64)], fill=(47, 43, 107), width=1)
s_draw.line([(0, 64), (256, 64)], fill=(47, 43, 107), width=1)

strip_d2.paste(extracted_tiles["wall_d2_bulkhead"], (0, 0))
strip_d2.paste(extracted_tiles["wall_d2_pipe"], (32, 0))
strip_d2.paste(extracted_tiles["wall_d2_porthole"], (64, 0))
strip_d2.paste(extracted_tiles["wall_d2_bulkhead"], (96, 0))
strip_d2.paste(door_frames[1], (128, 0))
strip_d2.paste(extracted_tiles["wall_d2_pipe"], (192, 0))
strip_d2.paste(extracted_tiles["wall_d2_bulkhead"], (224, 0))

strip_d2_2x = strip_d2.resize((512, 128), Image.NEAREST)
canvas.paste(strip_d2_2x, (28, 450))
draw.rectangle([27, 449, 28+512, 450+128], outline=(58, 76, 143))
draw.text((555, 475), "Depth 2 Tiled Perimeter Features:", fill=(124, 245, 208))
draw.text((555, 500), "• Spiderweb cracked porthole holding ocean pressure", fill=(154, 150, 190))
draw.text((555, 520), "• Flickering emergency airlock status lamp (#9A96BE)", fill=(154, 150, 190))
draw.text((555, 540), "• Scuffed grey-violet bulkhead plate seams", fill=(154, 150, 190))
draw.text((555, 560), "• 100% seamless #3A4C8F rim and deck plate alignment", fill=(154, 150, 190))

# Section 3: Depth 1 vs Depth 2 Visual Evolution Comparison
draw.text((28, 600), "3. World-Building Evolution: Depth 1 (Intake Deck) vs Depth 2 (Habitation Ring)", fill=(205, 191, 174))
# Load Depth 1 porthole vs Depth 2 porthole
d1_porthole = Image.open("assets/world/wall_d1_porthole.png").resize((96, 96), Image.NEAREST)
d2_porthole = extracted_tiles["wall_d2_porthole"].resize((96, 96), Image.NEAREST)

canvas.paste(d1_porthole, (28, 630))
draw.rectangle([27, 629, 28+96, 630+96], outline=(47, 43, 107))
draw.text((28, 735), "Depth 1: Pristine Porthole", fill=(154, 150, 190))

canvas.paste(d2_porthole, (160, 630))
draw.rectangle([159, 629, 160+96, 630+96], outline=(124, 245, 208))
draw.text((160, 735), "Depth 2: Cracked Porthole", fill=(124, 245, 208))

# Load Depth 1 door vs Depth 2 door (flicker)
d1_door = Image.open("assets/world/wall_d1_door.png").resize((192, 96), Image.NEAREST)
d2_door = door_frames[1].resize((192, 96), Image.NEAREST)

canvas.paste(d1_door, (340, 630))
draw.rectangle([339, 629, 340+192, 630+96], outline=(47, 43, 107))
draw.text((340, 735), "Depth 1: Steady Lamp Door", fill=(154, 150, 190))

canvas.paste(d2_door, (560, 630))
draw.rectangle([559, 629, 560+192, 630+96], outline=(124, 245, 208))
draw.text((560, 735), "Depth 2: Flickering Lamp Door", fill=(124, 245, 208))

# Narrative conclusion
draw.text((28, 775), "Storytelling without words: As you descend from Depth 1 to Depth 2, structural failures begin to emerge.", fill=(205, 191, 174))
draw.text((28, 795), "Glass begins cracking under trench pressure, lights flicker, and the station transitions toward abandonment.", fill=(154, 150, 190))

canvas.save("assets/world_review/wall_d2_showcase.png")
print("Saved assets/world_review/wall_d2_showcase.png")
