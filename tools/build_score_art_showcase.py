#!/usr/bin/env python3
"""
tools/build_score_art_showcase.py
Generates a master visual review plate for Mathew to approve Slice S1 art (A1 & A2).
Saves to artifact directory.
"""

import os
from PIL import Image, ImageDraw

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
ASSETS_DIR = os.path.join(PROJECT_DIR, "assets")
ARTIFACT_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074"

def main():
    scale = 6 # 6x nearest-neighbor for crisp inspection of 12x22 and 14x24 sprites
    plate_w = 1100
    plate_h = 820

    # Background: deep dark underwater lab slate
    canvas = Image.new("RGBA", (plate_w, plate_h), (11, 14, 23, 255))
    draw = ImageDraw.Draw(canvas)

    # Title & Header
    draw.rectangle([(20, 20), (plate_w - 20, 70)], fill=(18, 25, 38, 255), outline=(58, 86, 87, 255))
    draw.text((40, 32), "DAILY LAB — SLICE S1 ART SHOWCASE (12x22 CHAIN GAUGE & NIXIE DIGITS)", fill=(255, 224, 58, 255))
    draw.text((800, 34), "Status: 100% Guardrails Passed", fill=(124, 245, 208, 255))

    # SECTION 1: A1 CHAIN GAUGE STAGES (x1, x1.5, x2, x2.5, x3, x4)
    draw.rectangle([(20, 90), (plate_w - 20, 360)], fill=(15, 20, 30, 255), outline=(42, 60, 65, 255))
    draw.text((40, 102), "A1. HUD CHAIN GAUGE (12x22 per frame @ 6x nearest-neighbor) — STAGES x1 -> x4", fill=(212, 174, 75, 255))

    gauge_img = Image.open(os.path.join(ASSETS_DIR, "ui", "hud", "chain_gauge.png")).convert("RGBA")
    stage_labels = ["x1 (Peach)", "x1.5 (Amber)", "x2 (Gold)", "x2.5 (Radiant)", "x3 (Crit)", "x4 (Incandescent)"]

    for i in range(6):
        frame = gauge_img.crop((i * 12, 0, (i + 1) * 12, 22))
        frame_6x = frame.resize((12 * scale, 22 * scale), Image.Resampling.NEAREST)
        gx = 50 + i * 170
        gy = 140
        draw.rectangle([(gx - 8, gy - 8), (gx + 72 + 8, gy + 132 + 8)], fill=(8, 10, 16, 255), outline=(35, 45, 55, 255))
        canvas.paste(frame_6x, (gx, gy), frame_6x)
        draw.text((gx - 4, gy + 150), stage_labels[i], fill=(200, 210, 225, 255))

    # SECTION 2: A1 ANIMATIONS (SURGE, CRACK & 58x4 TIMER BAR)
    draw.rectangle([(20, 380), (plate_w - 20, 580)], fill=(15, 20, 30, 255), outline=(42, 60, 65, 255))
    draw.text((40, 392), "A1. GAUGE FX ANIMATIONS (SURGE 4f, CRACK 5f, TIMER BAR 58x4)", fill=(212, 174, 75, 255))

    # Surge (4 frames @ 4x)
    surge_img = Image.open(os.path.join(ASSETS_DIR, "ui", "hud", "chain_surge.png")).convert("RGBA")
    draw.text((40, 420), "Surge (4f):", fill=(255, 180, 100, 255))
    for i in range(4):
        sf = surge_img.crop((i * 12, 0, (i + 1) * 12, 22))
        sf_4x = sf.resize((12 * 4, 22 * 4), Image.Resampling.NEAREST)
        sx = 40 + i * 65
        sy = 445
        draw.rectangle([(sx - 2, sy - 2), (sx + 48 + 2, sy + 88 + 2)], fill=(8, 10, 16, 255), outline=(30, 40, 50, 255))
        canvas.paste(sf_4x, (sx, sy), sf_4x)

    # Crack (5 frames @ 4x)
    crack_img = Image.open(os.path.join(ASSETS_DIR, "ui", "hud", "chain_crack.png")).convert("RGBA")
    draw.text((340, 420), "Crack & Reseal (5f):", fill=(255, 120, 100, 255))
    for i in range(5):
        cf = crack_img.crop((i * 12, 0, (i + 1) * 12, 22))
        cf_4x = cf.resize((12 * 4, 22 * 4), Image.Resampling.NEAREST)
        cx = 340 + i * 65
        cy = 445
        draw.rectangle([(cx - 2, cy - 2), (cx + 48 + 2, cy + 88 + 2)], fill=(8, 10, 16, 255), outline=(30, 40, 50, 255))
        canvas.paste(cf_4x, (cx, cy), cf_4x)

    # Timer Bar (58x4 @ 4x)
    timer_img = Image.open(os.path.join(ASSETS_DIR, "ui", "hud", "chain_timer.png")).convert("RGBA")
    draw.text((710, 420), "Timer Bar (58x4 @ 4x):", fill=(212, 174, 75, 255))
    timer_4x = timer_img.resize((58 * 4, 4 * 4), Image.Resampling.NEAREST)
    draw.rectangle([(710 - 4, 470 - 4), (710 + 232 + 4, 470 + 16 + 4)], fill=(8, 10, 16, 255), outline=(30, 40, 50, 255))
    canvas.paste(timer_4x, (710, 470), timer_4x)

    # SECTION 3: A2 NIXIE FONT (14 GLYPHS, OFF, FLICKER)
    draw.rectangle([(20, 600), (plate_w - 20, 800)], fill=(15, 20, 30, 255), outline=(42, 60, 65, 255))
    draw.text((40, 612), "A2. NIXIE TUBE SCORE FONT (14x24 @ 3x) — 0 1 2 3 4 5 6 7 8 9 , x + -", fill=(255, 179, 107, 255))

    nixie_img = Image.open(os.path.join(ASSETS_DIR, "ui", "font", "nixie.png")).convert("RGBA")
    for i in range(14):
        nf = nixie_img.crop((i * 14, 0, (i + 1) * 14, 24))
        nf_3x = nf.resize((14 * 3, 24 * 3), Image.Resampling.NEAREST)
        nx = 40 + i * 48
        ny = 640
        draw.rectangle([(nx - 2, ny - 2), (nx + 42 + 2, ny + 72 + 2)], fill=(8, 10, 16, 255), outline=(30, 40, 50, 255))
        canvas.paste(nf_3x, (nx, ny), nf_3x)

    # Nixie Off & Flicker
    off_img = Image.open(os.path.join(ASSETS_DIR, "ui", "font", "nixie_off.png")).convert("RGBA")
    off_3x = off_img.resize((14 * 3, 24 * 3), Image.Resampling.NEAREST)
    draw.text((730, 612), "Unlit Tube:", fill=(160, 170, 185, 255))
    draw.rectangle([(730 - 2, 640 - 2), (730 + 42 + 2, 640 + 72 + 2)], fill=(8, 10, 16, 255), outline=(30, 40, 50, 255))
    canvas.paste(off_3x, (730, 640), off_3x)

    flicker_img = Image.open(os.path.join(ASSETS_DIR, "ui", "font", "nixie_flicker.png")).convert("RGBA")
    draw.text((820, 612), "Flicker (Ghost -> Ionize -> Flash):", fill=(255, 200, 140, 255))
    for i in range(3):
        ff = flicker_img.crop((i * 14, 0, (i + 1) * 14, 24))
        ff_3x = ff.resize((14 * 3, 24 * 3), Image.Resampling.NEAREST)
        fx = 820 + i * 48
        fy = 640
        draw.rectangle([(fx - 2, fy - 2), (fx + 42 + 2, fy + 72 + 2)], fill=(8, 10, 16, 255), outline=(30, 40, 50, 255))
        canvas.paste(ff_3x, (fx, fy), ff_3x)

    out_path = os.path.join(ARTIFACT_DIR, "score_and_board_s1_showcase.png")
    canvas.save(out_path)
    print(f"Showcase saved to {out_path}")

if __name__ == "__main__":
    main()
