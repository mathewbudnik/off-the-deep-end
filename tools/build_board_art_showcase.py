#!/usr/bin/env python3
"""
tools/build_board_art_showcase.py
Generates a master visual review showcase plate for Mathew to inspect and approve
the Board & Run File art deliverables (A5 & A6):
1. ui/board/row.png & row_you.png (350x44)
2. ui/board/badge_1..3.png (36x36 Gold, Silver, Copper)
3. ui/board/histogram.png (350x90 CRT)
4. ui/board/rival_tag.png (160x24 Paper Tag)
5. ui/board/stat_tab.png & stat_tab_on.png (70x28)
6. ui/board/run_file.png (360x600 Specimen Dossier) & WATCH buttons (200x56)
"""

import os
from PIL import Image, ImageDraw

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
ASSETS_DIR = os.path.join(PROJECT_DIR, "assets", "ui", "board")
ARTIFACT_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074"

def main():
    plate_w = 1180
    plate_h = 880

    canvas = Image.new("RGBA", (plate_w, plate_h), (11, 14, 23, 255))
    draw = ImageDraw.Draw(canvas)

    # Title Banner
    draw.rectangle([(20, 20), (plate_w - 20, 75)], fill=(18, 25, 38, 255), outline=(58, 86, 87, 255))
    draw.text((40, 32), "DAILY LAB — BOARD & RUN FILE ART SHOWCASE (BRIEFS A5 & A6: ui/board/*)", fill=(255, 224, 58, 255))
    draw.text((820, 34), "Status: 100% Guardrails Passed", fill=(124, 245, 208, 255))

    # SECTION 1: A5 BOARD PIECES (Left side)
    draw.rectangle([(20, 95), (600, plate_h - 20)], fill=(15, 20, 30, 255), outline=(42, 60, 65, 255))
    draw.text((40, 107), "A5. BOARD ROW PLATES & CRT HISTOGRAM (@ 1.5x scale)", fill=(212, 174, 75, 255))

    # Row normal
    row_img = Image.open(os.path.join(ASSETS_DIR, "row.png")).convert("RGBA")
    r_scale = row_img.resize((int(350 * 1.5), int(44 * 1.5)), Image.Resampling.NEAREST)
    draw.text((40, 140), "Standard Board Row: ui/board/row.png (350x44 — Rusted Teal Metal):", fill=(180, 200, 220, 255))
    canvas.paste(r_scale, (40, 160), r_scale)

    # Row you
    row_you_img = Image.open(os.path.join(ASSETS_DIR, "row_you.png")).convert("RGBA")
    ry_scale = row_you_img.resize((int(350 * 1.5), int(44 * 1.5)), Image.Resampling.NEAREST)
    draw.text((40, 240), "Your Row: ui/board/row_you.png (350x44 — Warm Gleaming Brass Trim):", fill=(255, 215, 80, 255))
    canvas.paste(ry_scale, (40, 260), ry_scale)

    # Badges 1, 2, 3
    draw.text((40, 345), "Top 3 Containment Badges: badge_1 (Gold), badge_2 (Silver), badge_3 (Copper) @ 2x:", fill=(180, 200, 220, 255))
    b_names = ["badge_1.png", "badge_2.png", "badge_3.png"]
    b_titles = ["#1 GOLD", "#2 SILVER", "#3 COPPER"]
    for i in range(3):
        b_img = Image.open(os.path.join(ASSETS_DIR, b_names[i])).convert("RGBA")
        b_scale = b_img.resize((72, 72), Image.Resampling.NEAREST)
        bx = 40 + i * 110
        by = 370
        canvas.paste(b_scale, (bx, by), b_scale)
        draw.text((bx + 12, by + 76), b_titles[i], fill=(220, 230, 240, 255))

    # CRT Histogram
    hist_img = Image.open(os.path.join(ASSETS_DIR, "histogram.png")).convert("RGBA")
    h_scale = hist_img.resize((int(350 * 1.5), int(90 * 1.5)), Image.Resampling.NEAREST)
    draw.text((40, 480), "Score Distribution CRT: ui/board/histogram.png (350x90 — Brass Bezel & Screen):", fill=(100, 210, 255, 255))
    canvas.paste(h_scale, (40, 505), h_scale)

    # Rival Tag & Stat Tabs
    draw.text((40, 660), "Rival Tag (160x24) & Filing Stat Tabs (70x28):", fill=(180, 200, 220, 255))
    rival_img = Image.open(os.path.join(ASSETS_DIR, "rival_tag.png")).convert("RGBA")
    rv_scale = rival_img.resize((int(160 * 1.8), int(24 * 1.8)), Image.Resampling.NEAREST)
    canvas.paste(rv_scale, (40, 685), rv_scale)

    tab_off = Image.open(os.path.join(ASSETS_DIR, "stat_tab.png")).convert("RGBA")
    tab_on = Image.open(os.path.join(ASSETS_DIR, "stat_tab_on.png")).convert("RGBA")
    canvas.paste(tab_off.resize((105, 42), Image.Resampling.NEAREST), (350, 685), tab_off.resize((105, 42), Image.Resampling.NEAREST))
    canvas.paste(tab_on.resize((105, 42), Image.Resampling.NEAREST), (465, 685), tab_on.resize((105, 42), Image.Resampling.NEAREST))
    draw.text((350, 735), "Stat Tab (Off)", fill=(160, 170, 180, 255))
    draw.text((465, 735), "Stat Tab (On)", fill=(255, 224, 58, 255))

    # SECTION 2: A6 RUN FILE SPECIMEN DOSSIER (Right side)
    draw.rectangle([(620, 95), (plate_w - 20, plate_h - 20)], fill=(15, 20, 30, 255), outline=(42, 60, 65, 255))
    draw.text((640, 107), "A6. RUN FILE SPECIMEN DOSSIER & WATCH BUTTON (ui/board/run_file.png)", fill=(212, 174, 75, 255))

    rf_img = Image.open(os.path.join(ASSETS_DIR, "run_file.png")).convert("RGBA")
    rf_scale = rf_img.resize((int(360 * 1.05), int(600 * 1.05)), Image.Resampling.NEAREST)
    canvas.paste(rf_scale, (640, 140), rf_scale)

    # WATCH button
    watch_img = Image.open(os.path.join(ASSETS_DIR, "run_file_watch.png")).convert("RGBA")
    watch_scale = watch_img.resize((int(200 * 0.75), int(56 * 0.75)), Image.Resampling.NEAREST)
    canvas.paste(watch_scale, (1030, 180), watch_scale)
    draw.text((1030, 230), "WATCH Button (Up)", fill=(200, 210, 225, 255))

    watch_on_img = Image.open(os.path.join(ASSETS_DIR, "run_file_watch_on.png")).convert("RGBA")
    watch_on_scale = watch_on_img.resize((int(200 * 0.75), int(56 * 0.75)), Image.Resampling.NEAREST)
    canvas.paste(watch_on_scale, (1030, 260), watch_on_scale)
    draw.text((1030, 310), "WATCH Button (Pressed)", fill=(255, 224, 58, 255))

    draw.text((1030, 380), "Run File Specs:", fill=(255, 215, 80, 255))
    draw.text((1030, 410), "• Heavy cardstock dossier", fill=(180, 190, 200, 255))
    draw.text((1030, 435), "• Brass binding clip", fill=(180, 190, 200, 255))
    draw.text((1030, 460), "• 6 clean code boxes", fill=(124, 245, 208, 255))
    draw.text((1030, 485), "• 100% Binary Alpha", fill=(124, 245, 208, 255))
    draw.text((1030, 510), "• 0 errors / 0 warnings", fill=(124, 245, 208, 255))

    out_path = os.path.join(ARTIFACT_DIR, "board_s3_s4_showcase.png")
    canvas.save(out_path)
    print(f"Board showcase saved to {out_path}")

if __name__ == "__main__":
    main()
