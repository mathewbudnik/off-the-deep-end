#!/usr/bin/env python3
"""
Generate master Room Parts Catalog showcase canvas.
Displays all 22 processed pixel-art room components at 3x scale on the dark floor backdrop (#15133A).
"""

import os
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path("/Users/mathewbudnik/daily-lab")
ROOM_DIR = ROOT / "assets/world/room"
OUT_IMG = ROOT / "assets/world_review/room_parts_catalog.png"
BRAIN_IMG = Path("/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/room_parts_catalog.png")

W, H = 1200, 1400
canvas = Image.new("RGBA", (W, H), (21, 19, 58, 255)) # floor #15133A
draw = ImageDraw.Draw(canvas)

# Title Header
draw.rectangle([(0, 0), (W, 56)], fill=(11, 30, 40, 255))
draw.line([(0, 56), (W, 56)], fill=(35, 73, 82, 255), width=2)
draw.text((24, 18), "STATION ROOM PARTS SUITE — 22 AUTHENTIC PIXEL-ART MODULES (V0 / V1)", fill=(244, 241, 232))

SCALE = 3

def draw_card(x, y, w, h, title, subtitle, img_name):
    # Card backing
    draw.rectangle([(x, y), (x + w, y + h)], fill=(15, 18, 28, 240), outline=(43, 53, 68, 255), width=1)
    
    img_path = ROOM_DIR / f"{img_name}.png"
    if img_path.exists():
        im = Image.open(img_path).convert("RGBA")
        pw = im.width * SCALE
        ph = im.height * SCALE
        im_scaled = im.resize((pw, ph), Image.Resampling.NEAREST)
        
        # Center in top portion of card
        cx = x + (w - pw) // 2
        cy = y + 16 + (h - 50 - ph) // 2
        canvas.paste(im_scaled, (cx, cy), im_scaled)
    
    draw.text((x + w // 2, y + h - 28), title, fill=(244, 241, 232), anchor="mm")
    draw.text((x + w // 2, y + h - 12), subtitle, fill=(130, 146, 168), anchor="mm")

# -------------------------------------------------------------
# 1. BACK WALL BULKHEAD & BLAST DOOR
# -------------------------------------------------------------
sec1_y = 70
draw.rectangle([(20, sec1_y), (W - 20, sec1_y + 24)], fill=(27, 56, 62, 255))
draw.text((30, sec1_y + 5), "1. BACK WALL BULKHEAD & HEAVY BLAST DOOR (NORTH PERIMETER)", fill=(248, 204, 82))

wall_items = [
    ("Blast Door", "64x64 Bulkhead Vault", "wall_blast_door", 220, 230),
    ("Panel A", "48x64 Riveted", "wall_panel_01", 170, 230),
    ("Panel B", "48x64 Vented", "wall_panel_02", 170, 230),
    ("Panel C", "48x64 Conduit", "wall_panel_03", 170, 230),
    ("Vertical Pipe", "16x48 Pressure", "wall_pipe_vertical", 120, 230),
    ("Pipe Junction", "24x48 T-Run", "wall_pipe_junction", 130, 230),
    ("Hazard Sign", "32x18 Warning", "wall_sign_hazard", 140, 230),
]

cur_x = 24
for title, sub, file, cw, ch in wall_items:
    draw_card(cur_x, sec1_y + 34, cw, ch, title, sub, file)
    cur_x += cw + 12

# -------------------------------------------------------------
# 2. DIAGNOSTIC TERMINALS & COMPUTER CONSOLES
# -------------------------------------------------------------
sec2_y = sec1_y + 280
draw.rectangle([(20, sec2_y), (W - 20, sec2_y + 24)], fill=(27, 56, 62, 255))
draw.text((30, sec2_y + 5), "2. DIAGNOSTIC TERMINALS & CRT LAB CONSOLES", fill=(51, 255, 102))

term_items = [
    ("Terminal Console A", "32x48 CRT Phosphor", "wall_terminal_01", 190, 200),
    ("Terminal Console B", "36x48 Dual Monitor", "wall_terminal_02", 210, 200),
    ("Diagnostic Station C", "32x48 Tape & Dials", "wall_terminal_03", 190, 200),
]

cur_x = 24
for title, sub, file, cw, ch in term_items:
    draw_card(cur_x, sec2_y + 34, cw, ch, title, sub, file)
    cur_x += cw + 16

# -------------------------------------------------------------
# 3. SIDE WALL STRIPS & FRONT LIP RAIL
# -------------------------------------------------------------
sec3_y = sec2_y + 250
draw.rectangle([(20, sec3_y), (W - 20, sec3_y + 24)], fill=(27, 56, 62, 255))
draw.text((30, sec3_y + 5), "3. SIDE WALLS & FRONT CATWALK RAIL (EAST / WEST & SOUTH PERIMETER)", fill=(248, 204, 82))

side_items = [
    ("Side Wall A", "24x64 Conduit Strip", "wall_side_strip_a", 160, 230),
    ("Side Wall B", "24x64 Drain Alcove", "wall_side_strip_b", 160, 230),
    ("Front Lip Rail", "96x20 Heavy Catwalk Lip & Drop Shadow", "front_lip_rail", 360, 230),
]

cur_x = 24
for title, sub, file, cw, ch in side_items:
    draw_card(cur_x, sec3_y + 34, cw, ch, title, sub, file)
    cur_x += cw + 16

# -------------------------------------------------------------
# 4. MODULAR FLOODED FLOOR & DRAINAGE TRENCHES
# -------------------------------------------------------------
sec4_y = sec3_y + 280
draw.rectangle([(20, sec4_y), (W - 20, sec4_y + 24)], fill=(27, 56, 62, 255))
draw.text((30, sec4_y + 5), "4. MODULAR SUBMERGED DECK TILES (16x16 / 32x32 GRID)", fill=(26, 224, 224))

floor_items = [
    ("Submerged Deck Plate", "32x32 Deep Teal Slosh", "floor_submerged_plate", 180, 160),
    ("Drainage Grate Plate", "32x32 Slatted Iron Drain", "floor_drain_grate", 180, 160),
]

cur_x = 24
for title, sub, file, cw, ch in floor_items:
    draw_card(cur_x, sec4_y + 34, cw, ch, title, sub, file)
    cur_x += cw + 16

# -------------------------------------------------------------
# 5. ARENA PROPS, CABLES & BIOLUMINESCENT FUNGUS
# -------------------------------------------------------------
sec5_y = sec4_y + 210
draw.rectangle([(20, sec5_y), (W - 20, sec5_y + 24)], fill=(27, 56, 62, 255))
draw.text((30, sec5_y + 5), "5. DRESSINGS, INDUSTRIAL CABLES & BIOLUMINESCENT FLORA", fill=(26, 224, 224))

prop_items = [
    ("Cable Bundle", "32x32 Coiled Conduit", "prop_cable_bundle", 150, 150),
    ("Hazard Canister", "28x28 Dented Pressure", "prop_canister_hazard", 150, 150),
    ("Cyan Fungus A", "28x28 3-Mushroom Cluster", "prop_fungus_cluster_01", 150, 150),
    ("Cyan Fungus B", "26x26 Bio Bracket", "prop_fungus_cluster_02", 150, 150),
    ("Cyan Fungus C", "28x28 Sea Spore Colony", "prop_fungus_cluster_03", 150, 150),
    ("Broken Crate A", "28x28 Shattered Cargo", "prop_crate_broken_01", 150, 150),
    ("Broken Crate B", "28x28 Reinforced Crate", "prop_crate_broken_02", 150, 150),
]

cur_x = 24
for title, sub, file, cw, ch in prop_items:
    draw_card(cur_x, sec5_y + 34, cw, ch, title, sub, file)
    cur_x += cw + 14

# Save catalog
canvas.save(OUT_IMG)
canvas.save(BRAIN_IMG)
print(f"Catalog saved to {OUT_IMG} and {BRAIN_IMG}")
