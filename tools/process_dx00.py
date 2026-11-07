#!/usr/bin/env python3
"""
tools/process_dx00.py
Processes Brief DX-00 (Model Sheet Anchor: 225x400) and compares Open Decision A:
- Option 1: Grid-snap with majority vote cell-by-cell downscaling + locked palette snapping.
- Option 2: Direct nearest-neighbor sampling + locked palette snapping.

Produces:
- assets/dose/dx00_model_sheet.png (225x400, 1x)
- assets/dose_review/dx00_model_sheet_showcase.png (1x, 2x, 4x)
- assets/dose_review/dx00_decision_a_comparison.png (Option 1 vs Option 2 at 1x and 4x)
- assets/dose_review/dx00_silhouette_test.png (Solid black silhouette test on #15133A)
"""

import os
import sys
from PIL import Image, ImageDraw, ImageFont
from collections import Counter

# Palette definitions (§10.2)
HEX_PALETTE = {
    "outline": ["#0B0A1F", "#07060F"],
    "housing": ["#15133A", "#232055", "#2F2B6B", "#3A4C8F"],
    "steel":   ["#9A96BE", "#D6D3EA"],
    "cream":   ["#F4F1E8", "#9C93B5", "#6F5A86"],
    "peach":   ["#FFB59A", "#B5715F", "#7A4A48"],
    "brass":   ["#E8C77A", "#B8863B", "#7A5524", "#4A3018"],
    "glass":   ["#9FE8FF", "#5C8FBF"],
    "accents": ["#C2183A", "#FF9EC7", "#FFFFFF"],
    "glove":   ["#7CF5D0", "#3FC9A4", "#D9FFF3"],
}

ALL_HEX = []
for group in HEX_PALETTE.values():
    ALL_HEX.extend(group)

def h2rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))

LOCKED_PALETTE_RGB = [h2rgb(h) for h in ALL_HEX]
LOCKED_PALETTE_SET = set(LOCKED_PALETTE_RGB)

INK = h2rgb("#0B0A1F")
WALL = h2rgb("#15133A")
CREAM = h2rgb("#F4F1E8")
PEACH = h2rgb("#FFB59A")
STEEL_LT = h2rgb("#9A96BE")

def is_magenta(r, g, b):
    # Magenta background detection
    return (r > 130 and b > 100 and g < 90) or (r > 160 and b > 140 and g < 110) or (r > 120 and b > 120 and g < 60)

def snap_color(r, g, b, allow_mint=True):
    # Perceptually weighted Euclidean RGB distance
    best = None
    min_d = float('inf')
    palette = LOCKED_PALETTE_RGB if allow_mint else LOCKED_PALETTE_RGB[:-3]
    for pr, pg, pb in palette:
        dr = r - pr
        dg = g - pg
        db = b - pb
        d = 2 * dr * dr + 4 * dg * dg + 3 * db * db
        if d < min_d:
            min_d = d
            best = (pr, pg, pb)
    return best

def process():
    raw_path = "assets/dose_review/raw_model_sheet.png"
    if not os.path.exists(raw_path):
        raw_path = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/raw_generated_dose_v3.png"
    raw_img = Image.open(raw_path).convert("RGB")
    rw, rh = raw_img.size
    print(f"Loaded raw image: {rw}x{rh}")

    # Find bounding box of machine content (non-magenta)
    rpix = raw_img.load()
    min_x, max_x = rw, 0
    min_y, max_y = rh, 0
    for y in range(rh):
        for x in range(rw):
            r, g, b = rpix[x, y]
            if not is_magenta(r, g, b):
                if x < min_x: min_x = x
                if x > max_x: max_x = x
                if y < min_y: min_y = y
                if y > max_y: max_y = y

    print(f"Machine bounding box: ({min_x}, {min_y}) to ({max_x}, {max_y}), w={max_x-min_x+1}, h={max_y-min_y+1}")

    # Fit into target aspect ratio 225 x 400
    target_aspect = 225 / 400
    bw = max_x - min_x + 1
    bh = max_y - min_y + 1
    curr_aspect = bw / bh

    # Adjust box to match 225:400 aspect ratio exactly
    if curr_aspect < target_aspect:
        # Too tall / narrow, expand width centered
        needed_w = int(bh * target_aspect)
        diff = needed_w - bw
        crop_x0 = max(0, min_x - diff // 2)
        crop_x1 = min(rw, crop_x0 + needed_w)
        crop_y0 = min_y
        crop_y1 = max_y + 1
    else:
        # Too wide, expand height
        needed_h = int(bw / target_aspect)
        diff = needed_h - bh
        crop_y0 = max(0, min_y - diff // 2)
        crop_y1 = min(rh, crop_y0 + needed_h)
        crop_x0 = min_x
        crop_x1 = max_x + 1

    crop_region = raw_img.crop((crop_x0, crop_y0, crop_x1, crop_y1))
    print(f"Crop region: {crop_region.size}, aspect={crop_region.size[0]/crop_region.size[1]:.4f}")

    target_w, target_h = 225, 400

    # -------------------------------------------------------------
    # OPTION 1: Grid-Snap with Majority Vote
    # -------------------------------------------------------------
    opt1 = Image.new("RGBA", (target_w, target_h), (0, 0, 0, 0))
    opt1_pix = opt1.load()
    cw, ch = crop_region.size
    cell_w = cw / target_w
    cell_h = ch / target_h
    cpix = crop_region.load()

    for ty in range(target_h):
        y0 = int(ty * cell_h)
        y1 = max(y0 + 1, int((ty + 1) * cell_h))
        # Allow mint only in thumb/glove region (y >= 320)
        allow_mint = (ty >= 320)
        for tx in range(target_w):
            x0 = int(tx * cell_w)
            x1 = max(x0 + 1, int((tx + 1) * cell_w))
            
            votes = Counter()
            magenta_samples = 0
            total_samples = 0
            for sy in range(y0, min(ch, y1)):
                for sx in range(x0, min(cw, x1)):
                    total_samples += 1
                    r, g, b = cpix[sx, sy]
                    if is_magenta(r, g, b):
                        magenta_samples += 1
                    else:
                        snapped = snap_color(r, g, b, allow_mint=allow_mint)
                        votes[snapped] += 1

            if magenta_samples > (total_samples * 0.55) or not votes:
                opt1_pix[tx, ty] = (0, 0, 0, 0)
            else:
                dom_col, _ = votes.most_common(1)[0]
                opt1_pix[tx, ty] = (*dom_col, 255)

    # -------------------------------------------------------------
    # OPTION 2: Direct Nearest-Neighbor Downscale
    # -------------------------------------------------------------
    opt2_resized = crop_region.resize((target_w, target_h), Image.NEAREST)
    opt2 = Image.new("RGBA", (target_w, target_h), (0, 0, 0, 0))
    opt2_pix = opt2.load()
    o2_src = opt2_resized.load()

    for ty in range(target_h):
        allow_mint = (ty >= 320)
        for tx in range(target_w):
            r, g, b = o2_src[tx, ty]
            if is_magenta(r, g, b):
                opt2_pix[tx, ty] = (0, 0, 0, 0)
            else:
                snapped = snap_color(r, g, b, allow_mint=allow_mint)
                opt2_pix[tx, ty] = (*snapped, 255)

    # Save final model sheet (using Option 1)
    os.makedirs("assets/dose", exist_ok=True)
    os.makedirs("assets/dose_review", exist_ok=True)

    sheet_path = "assets/dose/dx00_model_sheet.png"
    opt1.save(sheet_path)
    print(f"Saved model sheet anchor: {sheet_path}")

    # Build Showcase 1: Standalone Model Sheet at 1x, 2x, 4x
    sw_w = 225 * 1 + 225 * 2 + 225 * 4 + 4 * 20
    sw_h = 400 * 4 + 100
    showcase1 = Image.new("RGBA", (sw_w, sw_h), (*WALL, 255))
    draw1 = ImageDraw.Draw(showcase1)

    draw1.text((20, 15), "DX-00: MODEL SHEET ANCHOR (225x400 at 1x, 2x, 4x)", fill=CREAM)
    draw1.text((20, 35), "Full DOSE Dispensary Machine Front View · 100% Locked Palette · 100% Binary Alpha", fill=STEEL_LT)

    x_cur = 20
    for scale in (1, 2, 4):
        scaled = opt1.resize((225 * scale, 400 * scale), Image.NEAREST)
        y = 70
        draw1.rectangle([x_cur - 1, y - 1, x_cur + 225 * scale, y + 400 * scale], outline=INK)
        showcase1.paste(scaled, (x_cur, y), scaled)
        draw1.text((x_cur, y + 400 * scale + 10), f"Scale {scale}x ({225*scale}x{400*scale} px)", fill=PEACH)
        x_cur += 225 * scale + 20

    showcase1.save("assets/dose_review/dx00_model_sheet_showcase.png")
    print("Saved assets/dose_review/dx00_model_sheet_showcase.png")

    # Build Showcase 2: Open Decision A Comparison (Option 1 vs Option 2 at 1x and 4x)
    comp_w = (225 + 225 * 4) * 2 + 60
    comp_h = 400 * 4 + 140
    comp = Image.new("RGBA", (comp_w, comp_h), (*WALL, 255))
    draw_c = ImageDraw.Draw(comp)

    draw_c.text((20, 15), "OPEN DECISION A: GRID-SNAP MAJORITY VOTE vs DIRECT NEAREST-NEIGHBOR", fill=CREAM)
    draw_c.text((20, 35), "Left: Option 1 (Cell Majority Vote + Palette Snap)  |  Right: Option 2 (Nearest-Neighbor + Palette Snap)", fill=STEEL_LT)

    # Column 1: Option 1 (Majority Vote)
    draw_c.text((20, 65), "OPTION 1: Majority-Vote Grid Snap (Clean, Coherent Clusters)", fill=PEACH)
    # 1x
    draw_c.rectangle([19, 94, 19 + 226, 94 + 401], outline=INK)
    comp.paste(opt1, (20, 95), opt1)
    draw_c.text((20, 505), "1x (225x400)", fill=STEEL_LT)
    # 4x
    opt1_4x = opt1.resize((225 * 4, 400 * 4), Image.NEAREST)
    draw_c.rectangle([264, 94, 264 + 901, 94 + 1601], outline=INK)
    comp.paste(opt1_4x, (265, 95), opt1_4x)
    draw_c.text((265, 1705), "4x Detail (Option 1 Majority Vote)", fill=PEACH)

    # Column 2: Option 2 (Direct Nearest Neighbor)
    x_col2 = 265 + 900 + 40
    draw_c.text((x_col2, 65), "OPTION 2: Direct Nearest Neighbor (More Pixel Jitter)", fill=CREAM)
    # 1x
    draw_c.rectangle([x_col2 - 1, 94, x_col2 + 226, 94 + 401], outline=INK)
    comp.paste(opt2, (x_col2, 95), opt2)
    draw_c.text((x_col2, 505), "1x (225x400)", fill=STEEL_LT)
    # 4x
    opt2_4x = opt2.resize((225 * 4, 400 * 4), Image.NEAREST)
    draw_c.rectangle([x_col2 + 244, 94, x_col2 + 244 + 901, 94 + 1601], outline=INK)
    comp.paste(opt2_4x, (x_col2 + 245, 95), opt2_4x)
    draw_c.text((x_col2 + 245, 1705), "4x Detail (Option 2 Nearest Neighbor)", fill=CREAM)

    comp.save("assets/dose_review/dx00_decision_a_comparison.png")
    print("Saved assets/dose_review/dx00_decision_a_comparison.png")

    # Build Showcase 3: Silhouette Readability Test
    # Solid black at 1x and 4x on #15133A
    sil = Image.new("RGBA", (225, 400), (0, 0, 0, 0))
    spix = sil.load()
    for y in range(400):
        for x in range(225):
            if opt1_pix[x, y][3] == 255:
                spix[x, y] = (11, 10, 31, 255) # solid black/dark ink silhouette

    sil_showcase = Image.new("RGBA", (225 * 1 + 225 * 4 + 60, 400 * 4 + 100), (*WALL, 255))
    draw_s = ImageDraw.Draw(sil_showcase)
    draw_s.text((20, 15), "DX-00 SILHOUETTE READABILITY TEST (Solid Black on #15133A)", fill=CREAM)
    draw_s.text((20, 35), "Testing iconic readability of capsule head, mirror antenna, and machine geometry", fill=STEEL_LT)

    draw_s.rectangle([19, 69, 19 + 226, 69 + 401], outline=INK)
    sil_showcase.paste(sil, (20, 70), sil)
    draw_s.text((20, 480), "1x Silhouette", fill=PEACH)

    sil_4x = sil.resize((225 * 4, 400 * 4), Image.NEAREST)
    draw_s.rectangle([259, 69, 259 + 901, 69 + 1601], outline=INK)
    sil_showcase.paste(sil_4x, (260, 70), sil_4x)
    draw_s.text((260, 1680), "4x Silhouette Detail", fill=PEACH)

    sil_showcase.save("assets/dose_review/dx00_silhouette_test.png")
    print("Saved assets/dose_review/dx00_silhouette_test.png")

    # Audit option 1
    non_bin = 0
    illegal = 0
    used = set()
    for y in range(400):
        for x in range(225):
            a = opt1_pix[x, y][3]
            if a != 0 and a != 255:
                non_bin += 1
            if a == 255:
                rgb = opt1_pix[x, y][:3]
                used.add(rgb)
                if rgb not in LOCKED_PALETTE_SET:
                    illegal += 1

    print("\n--- DX-00 Audit Results ---")
    print(f"Non-binary alpha pixels: {non_bin}")
    print(f"Illegal palette colors: {illegal}")
    print(f"Distinct palette colors used: {len(used)} / {len(LOCKED_PALETTE_RGB)}")
    print("DX-00 Processing complete.")

if __name__ == "__main__":
    process()
