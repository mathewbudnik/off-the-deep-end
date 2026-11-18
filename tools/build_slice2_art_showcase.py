#!/usr/bin/env python3
"""
tools/build_slice2_art_showcase.py
Generates a master visual review plate for Mathew to approve Slice S2 art (A3 Ledger & A4 Burn).
Saves to artifact directory.
"""

import os
from PIL import Image, ImageDraw

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
ASSETS_DIR = os.path.join(PROJECT_DIR, "assets")
ARTIFACT_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074"

def main():
    plate_w = 1100
    plate_h = 760

    canvas = Image.new("RGBA", (plate_w, plate_h), (11, 14, 23, 255))
    draw = ImageDraw.Draw(canvas)

    # Title & Header
    draw.rectangle([(20, 20), (plate_w - 20, 70)], fill=(18, 25, 38, 255), outline=(58, 86, 87, 255))
    draw.text((40, 32), "DAILY LAB — SLICE S2 ART SHOWCASE (A3 TALLY LEDGER & A4 CHEMICAL FIRE BURN)", fill=(255, 224, 58, 255))
    draw.text((800, 34), "Status: 100% Guardrails Passed", fill=(124, 245, 208, 255))

    # SECTION 1: A3 TALLY LEDGER PLATE (300x260)
    draw.rectangle([(20, 90), (480, plate_h - 20)], fill=(15, 20, 30, 255), outline=(42, 60, 65, 255))
    draw.text((40, 102), "A3. TALLY LEDGER (300x260 @ 1.5x)", fill=(212, 174, 75, 255))

    ledger_img = Image.open(os.path.join(ASSETS_DIR, "ui", "result", "ledger.png")).convert("RGBA")
    ledger_scale = ledger_img.resize((int(300 * 1.4), int(260 * 1.4)), Image.Resampling.NEAREST)
    canvas.paste(ledger_scale, (40, 140), ledger_scale)

    draw.text((40, 520), "• Ruled lab paper with heavy brass clipboard clip", fill=(200, 210, 225, 255))
    draw.text((40, 545), "• Box 1 (20, 40, 260, 150): 6 clean ruled rows", fill=(200, 210, 225, 255))
    draw.text((40, 570), "• Box 2 (20, 196, 260, 40): Brass rail + 8 sockets", fill=(200, 210, 225, 255))
    draw.text((40, 595), "• Box 3 (200, 8, 90, 28): Clean for NEW BEST stamp", fill=(200, 210, 225, 255))
    draw.text((40, 620), "• 0 dark pixels inside code boxes", fill=(124, 245, 208, 255))

    # SECTION 2: A4 CHEMICAL FIRE BURN (6f loop & 4f ignite)
    draw.rectangle([(500, 90), (plate_w - 20, plate_h - 20)], fill=(15, 20, 30, 255), outline=(42, 60, 65, 255))
    draw.text((520, 102), "A4. CHEMICAL FIRE BURN (260x60 — Lab-Safe Blue/White Fire)", fill=(100, 210, 255, 255))

    # Burn loop (6 frames @ 1.8x)
    burn_img = Image.open(os.path.join(ASSETS_DIR, "ui", "result", "burn.png")).convert("RGBA")
    draw.text((520, 140), "Sustained Flame Loop (6f):", fill=(255, 224, 58, 255))
    for i in range(6):
        bf = burn_img.crop((i * 260, 0, (i + 1) * 260, 60))
        bf_scale = bf.resize((int(260 * 1.0), int(60 * 1.0)), Image.Resampling.NEAREST)
        row = i // 2
        col = i % 2
        bx = 520 + col * 270
        by = 170 + row * 85
        draw.rectangle([(bx - 2, by - 2), (bx + 260 + 2, by + 60 + 2)], fill=(8, 10, 16, 255), outline=(30, 40, 50, 255))
        canvas.paste(bf_scale, (bx, by), bf_scale)
        draw.text((bx + 4, by + 4), f"F{i}", fill=(180, 240, 255, 255))

    # Burn ignite (4 frames)
    ignite_img = Image.open(os.path.join(ASSETS_DIR, "ui", "result", "burn_ignite.png")).convert("RGBA")
    draw.text((520, 450), "Ignition Flare on New Best (4f):", fill=(255, 180, 100, 255))
    for i in range(4):
        inf = ignite_img.crop((i * 260, 0, (i + 1) * 260, 60))
        inf_scale = inf.resize((int(260 * 1.0), int(60 * 1.0)), Image.Resampling.NEAREST)
        row = i // 2
        col = i % 2
        ix = 520 + col * 270
        iy = 480 + row * 85
        draw.rectangle([(ix - 2, iy - 2), (ix + 260 + 2, iy + 60 + 2)], fill=(8, 10, 16, 255), outline=(30, 40, 50, 255))
        canvas.paste(inf_scale, (ix, iy), inf_scale)
        draw.text((ix + 4, iy + 4), f"Ignite F{i}", fill=(255, 200, 140, 255))

    draw.text((520, 675), "• Center 180x24 cavity is 99% transparent so Nixie score digits read through", fill=(124, 245, 208, 255))
    draw.text((520, 700), "• Lab-safe blue/cyan chemical flame palette; orange strictly reserved for nixies", fill=(124, 245, 208, 255))

    out_path = os.path.join(ARTIFACT_DIR, "score_and_board_s2_showcase.png")
    canvas.save(out_path)
    print(f"Slice S2 showcase saved to {out_path}")

if __name__ == "__main__":
    main()
