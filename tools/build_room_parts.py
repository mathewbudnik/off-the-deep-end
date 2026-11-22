#!/usr/bin/env python3
"""
Process and quantize all Room Parts for the Station Visual Overhaul (V0 / V1).
Reads raw sheets in assets/world_review/room_raw/, extracts components via magenta keying,
scales to standard chunky game resolutions (1 art px = 1 arena unit), quantizes to the
locked station palette, and outputs production assets to assets/world/room/.
"""

import os
from pathlib import Path
from PIL import Image

ROOT = Path("/Users/mathewbudnik/daily-lab")
RAW_DIR = ROOT / "assets/world_review/room_raw"
OUT_DIR = ROOT / "assets/world/room"
REVIEW_DIR = ROOT / "assets/world_review"

OUT_DIR.mkdir(parents=True, exist_ok=True)
REVIEW_DIR.mkdir(parents=True, exist_ok=True)

# ---------------------------------------------------------------------------
# COLOR PALETTE SPECIFICATION
# Rusted teal bulkhead, dark steel, warm rust, amber hazard, cyan bioluminescence,
# CRT phosphor green, dark teal water, ink black outline.
# Zero mint (#7CF5D0) - mint is strictly reserved for the hero diver.
# ---------------------------------------------------------------------------
STATION_PALETTE = [
    # Near-black ink outlines & deep shadows
    (10, 9, 21), (15, 18, 28), (21, 27, 38),
    # Rusted teal bulkhead plates
    (27, 56, 62), (35, 73, 82), (46, 97, 108), (65, 126, 138), (92, 160, 172),
    # Dark industrial steel & vents
    (30, 37, 48), (43, 53, 68), (62, 75, 94), (88, 102, 122), (130, 146, 168),
    # Warm rust & oxidation
    (74, 34, 20), (108, 48, 26), (148, 70, 38), (186, 98, 54),
    # Amber hazard warning markings
    (168, 108, 20), (224, 168, 46), (248, 204, 82),
    # Cyan bioluminescent fungus & ambient flora
    (10, 80, 88), (14, 138, 138), (26, 224, 224), (160, 250, 250),
    # CRT Phosphor green displays & terminals
    (14, 64, 30), (28, 128, 56), (51, 255, 102), (180, 255, 190),
    # Submerged deck plate & water tint
    (11, 30, 40), (16, 44, 56), (22, 60, 74), (32, 84, 100),
    # Red warning beacon & hazard signs
    (112, 22, 28), (180, 36, 44), (232, 68, 76),
    # High-voltage cables & brass conduits
    (54, 42, 30), (96, 76, 50), (156, 126, 82), (212, 180, 124),
]

def is_magenta(r, g, b, a=255):
    if a < 128:
        return True
    # Magenta key: strong red and blue, low green
    return (r > 160) and (b > 160) and (g < 90) and (abs(r - b) < 70)

def extract_and_key(img, bbox):
    crop = img.crop(bbox).convert("RGBA")
    w, h = crop.size
    pix = crop.load()
    
    # Clean edges and key out magenta
    for y in range(h):
        for x in range(w):
            r, g, b, a = pix[x, y]
            if is_magenta(r, g, b, a):
                pix[x, y] = (0, 0, 0, 0)
            elif (r > 130 and b > 130 and g < r * 0.75 and g < b * 0.75):
                # Desaturate or clear magenta fringe on perimeter pixels
                pix[x, y] = (0, 0, 0, 0)

    # Tight crop to visible content
    bbox_vis = crop.getbbox()
    if bbox_vis:
        crop = crop.crop(bbox_vis)
    return crop

def quantize_palette(img, target_size=None):
    if target_size:
        # Resize using BOX (area averaging) for clean downsampling to target chunky pixel size
        img = img.resize(target_size, Image.Resampling.BOX)
    
    w, h = img.size
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    in_pix = img.load()
    out_pix = out.load()
    
    for y in range(h):
        for x in range(w):
            r, g, b, a = in_pix[x, y]
            if a < 128:
                out_pix[x, y] = (0, 0, 0, 0)
                continue
            
            # Find nearest color in station palette
            best_col = STATION_PALETTE[0]
            best_dist = float("inf")
            for pr, pg, pb in STATION_PALETTE:
                dist = (r - pr)**2 + (g - pg)**2 + (b - pb)**2
                if dist < best_dist:
                    best_dist = dist
                    best_col = (pr, pg, pb)
            
            out_pix[x, y] = (best_col[0], best_col[1], best_col[2], 255)
    
    return out

def main():
    print("Loading raw sheets...")
    s1 = Image.open(RAW_DIR / "room_parts_sheet_01.png").convert("RGBA")
    s2 = Image.open(RAW_DIR / "room_parts_sheet_02.png").convert("RGBA")
    s3 = Image.open(RAW_DIR / "room_parts_sheet_03.png").convert("RGBA")

    # Catalog of all defined parts:
    # (name, sheet, bbox, target_size_w_h, category)
    parts_spec = [
        # --- BACK WALL MODULES ---
        ("wall_panel_01", s1, (16, 12, 324, 320), (48, 64), "Back Wall Bulkhead (Riveted)"),
        ("wall_panel_02", s1, (348, 12, 672, 320), (48, 64), "Back Wall Bulkhead (Vented)"),
        ("wall_panel_03", s1, (700, 12, 1008, 320), (48, 64), "Back Wall Bulkhead (Conduit)"),
        ("wall_terminal_01", s1, (32, 340, 176, 584), (32, 48), "Wall Diagnostic Terminal A"),
        ("wall_terminal_02", s1, (240, 340, 432, 576), (36, 48), "Wall Diagnostic Terminal B"),
        ("wall_terminal_03", s1, (496, 356, 652, 580), (32, 48), "Wall Diagnostic Terminal C"),
        ("wall_blast_door", s1, (32, 596, 352, 996), (64, 64), "Reinforced Bulkhead Blast Door"),
        ("wall_sign_hazard", s1, (744, 388, 968, 520), (32, 18), "Hazard Warning Sign"),
        ("wall_pipe_vertical", s1, (436, 596, 516, 804), (16, 48), "Vertical Conduit / Pipe Run"),
        ("wall_pipe_junction", s1, (836, 596, 960, 788), (24, 48), "Conduit T-Junction Run"),

        # --- SIDE WALLS & FRONT LIP ---
        ("wall_side_strip_a", s3, (32, 32, 288, 484), (24, 64), "Side Wall Strip A (Conduit)"),
        ("wall_side_strip_b", s3, (360, 32, 608, 468), (24, 64), "Side Wall Strip B (Drain Alcove)"),
        ("front_lip_rail", s3, (12, 528, 632, 704), (96, 20), "Front Catwalk Rail & Drop Shadow"),

        # --- FLOODED DECK TILES ---
        ("floor_submerged_plate", s3, (688, 32, 992, 324), (32, 32), "Submerged Deck Plate Tile"),
        ("floor_drain_grate", s3, (688, 360, 992, 672), (32, 32), "Industrial Drainage Grate Tile"),

        # --- PROPS & BIOLUMINESCENT FLORA ---
        ("prop_cable_bundle", s3, (12, 740, 264, 992), (32, 32), "Coiled Heavy Power Cable Pile"),
        ("prop_canister_hazard", s3, (320, 760, 568, 976), (28, 28), "Dented Hazard Pressure Canister"),
        ("prop_fungus_cluster_01", s1, (600, 608, 760, 772), (28, 28), "Bioluminescent Cyan Fungus A"),
        ("prop_fungus_cluster_02", s1, (400, 828, 552, 992), (26, 26), "Bioluminescent Cyan Fungus B"),
        ("prop_fungus_cluster_03", s3, (816, 752, 1000, 992), (28, 28), "Bioluminescent Cyan Fungus C"),
        ("prop_crate_broken_01", s1, (608, 816, 772, 992), (28, 28), "Submerged Broken Crate A"),
        ("prop_crate_broken_02", s1, (820, 816, 988, 992), (28, 28), "Submerged Broken Crate B"),
    ]

    processed_parts = []

    print(f"Processing {len(parts_spec)} distinct room components...")
    for name, sheet, bbox, target_size, desc in parts_spec:
        raw_crop = extract_and_key(sheet, bbox)
        quantized = quantize_palette(raw_crop, target_size)
        
        # Save to assets/world/room/<name>.png
        out_path = OUT_DIR / f"{name}.png"
        quantized.save(out_path)
        print(f"  [OK] {name}.png ({quantized.width}x{quantized.height}) -> {desc}")
        processed_parts.append((name, quantized, desc))

    print(f"\nAll {len(processed_parts)} room parts saved to {OUT_DIR}.")

if __name__ == "__main__":
    main()
