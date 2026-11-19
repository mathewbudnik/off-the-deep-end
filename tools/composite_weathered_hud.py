#!/usr/bin/env python3
"""
tools/composite_weathered_hud.py
Draws authentic Daily Lab aged rusted-teal metal HUD panels:
- True palette from row.png, hatch_flooded.png, and autopsy.png
- Weathered teal steel (#1C2E3D, #2D485E, #4B6E8A)
- Genuine rust streaks and iron oxidation (#543626, #826026, #DAAF4C)
- Chunky industrial brass/iron hex bolts and recessed dark meter slots
- Nixie tube amber readouts and glass heart canisters
- Overlaid onto the dark visceral combat arena
"""

import os
import random
from PIL import Image, ImageDraw, ImageFont

BASE_IMAGE = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/deep_sea_soldat_vertical_mobile_gameplay_1795054378595.jpg"
OUTPUT_IMAGE = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/aged_metal_hud_composite.jpg"

# Daily Lab Core Palette
INK = (11, 10, 31, 255)            # #0B0A1F
TEAL_DEEP = (16, 22, 28, 255)      # #10161C Dark navy-black base plate
TEAL_DARK = (28, 46, 61, 255)      # #1C2E3D Dark teal steel
TEAL_MID  = (45, 72, 94, 255)      # #2D485E Mid teal steel
TEAL_HI   = (75, 110, 138, 255)    # #4B6E8A Highlight teal steel
TEAL_SPEC = (110, 155, 185, 255)   # Specular rim

RUST_DRK  = (68, 36, 22, 255)      # Dark rust pit
RUST_MID  = (108, 62, 34, 255)     # #543626 Mid rust
RUST_LO   = (148, 92, 42, 255)     # #826026 Surface rust
BRASS_HI  = (218, 175, 76, 255)    # #DAAF4C Aged brass bolt glint
BRASS_MID = (168, 118, 42, 255)    # Brass bolt body
BRASS_DRK = (98, 62, 20, 255)

MINT_HI   = (124, 245, 208, 255)   # #7CF5D0
MINT_MID  = (62, 172, 144, 255)
MINT_LO   = (24, 78, 66, 255)

NIXIE_AMBER = (255, 164, 40, 255)  # Glowing nixie phosphor
NIXIE_DIM   = (140, 72, 16, 255)
NIXIE_BG    = (24, 14, 8, 255)

RED_HEART   = (255, 36, 60, 255)
RED_DEEP    = (130, 14, 28, 255)

try:
    FONT_LARGE = ImageFont.truetype("/System/Library/Fonts/Monaco.ttf", 22)
    FONT_MED   = ImageFont.truetype("/System/Library/Fonts/Monaco.ttf", 15)
    FONT_BOLD  = ImageFont.truetype("/System/Library/Fonts/Monaco.ttf", 14)
    FONT_SM    = ImageFont.truetype("/System/Library/Fonts/Monaco.ttf", 12)
    FONT_TINY  = ImageFont.truetype("/System/Library/Fonts/Monaco.ttf", 10)
except Exception:
    FONT_LARGE = FONT_MED = FONT_BOLD = FONT_SM = FONT_TINY = ImageFont.load_default()

def draw_aged_bulkhead(draw, x0, y0, x1, y1, seed=42):
    """Draws heavily aged, rusted naval bulkhead plate with rivets and rust pitting."""
    rng = random.Random(seed)
    
    # 1. Thick Ink Silhouette
    draw.rectangle([(x0 - 2, y0 - 2), (x1 + 2, y1 + 2)], fill=INK)

    # 2. Outer Bevel Frame (Rusted Teal Steel)
    draw.rectangle([(x0, y0), (x1, y1)], fill=TEAL_DARK)
    # Highlight on top/left
    draw.line([(x0, y0), (x1, y0)], fill=TEAL_HI, width=2)
    draw.line([(x0, y0), (x0, y1)], fill=TEAL_HI, width=2)
    draw.line([(x0 + 1, y0 + 1), (x1 - 1, y0 + 1)], fill=TEAL_SPEC)
    # Shadow on bottom/right
    draw.line([(x0, y1), (x1, y1)], fill=INK, width=2)
    draw.line([(x1, y0), (x1, y1)], fill=INK, width=2)

    # 3. Inner Plate Recess (Deep Navy/Teal)
    draw.rectangle([(x0 + 4, y0 + 4), (x1 - 4, y1 - 4)], fill=TEAL_DEEP)
    draw.line([(x0 + 4, y0 + 4), (x1 - 4, y0 + 4)], fill=INK)
    draw.line([(x0 + 4, y0 + 4), (x0 + 4, y1 - 4)], fill=INK)
    draw.line([(x0 + 4, y1 - 4), (x1 - 4, y1 - 4)], fill=TEAL_DARK)
    draw.line([(x1 - 4, y0 + 4), (x1 - 4, y1 - 4)], fill=TEAL_DARK)

    # 4. Authentic Rust Streaks & Oxidation Pitting
    for _ in range(16):
        rx = rng.randint(x0 + 6, x1 - 12)
        ry = rng.randint(y0 + 6, y1 - 12)
        rw = rng.randint(4, 14)
        rh = rng.randint(2, 6)
        draw.rectangle([(rx, ry), (rx + rw, ry + rh)], fill=RUST_MID)
        draw.point((rx + 1, ry + 1), fill=RUST_LO)
        draw.point((rx + rw - 1, ry + rh - 1), fill=RUST_DRK)

    # 5. Heavy Industrial Brass Hex Bolts along perimeter
    # 4 Corners + 2 Midpoints
    bolt_coords = [
        (x0 + 6, y0 + 6), (x1 - 6, y0 + 6),
        (x0 + 6, y1 - 6), (x1 - 6, y1 - 6),
        ((x0 + x1) // 2, y0 + 6), ((x0 + x1) // 2, y1 - 6)
    ]
    for bx, by in bolt_coords:
        draw.rectangle([(bx - 2, by - 2), (bx + 2, by + 2)], fill=INK)
        draw.rectangle([(bx - 1, by - 1), (bx + 1, by + 1)], fill=BRASS_MID)
        draw.point((bx - 1, by - 1), fill=BRASS_HI)
        draw.point((bx + 1, by + 1), fill=BRASS_DRK)

def draw_chunky_heart(draw, hx, hy, filled=True):
    """Draws a 16x16 industrial glass heart canister."""
    # Glass vessel frame
    draw.rectangle([(hx - 1, hy - 1), (hx + 14, hy + 14)], fill=INK)
    draw.rectangle([(hx, hy), (hx + 13, hy + 13)], fill=(20, 10, 14, 255))
    if filled:
        # Molten crimson serum
        draw.polygon([(hx+3, hy+2), (hx+6, hy+2), (hx+7, hy+4), (hx+8, hy+2), (hx+11, hy+2),
                      (hx+13, hy+5), (hx+7, hy+12), (hx+1, hy+5)], fill=RED_HEART)
        # Deep shade
        draw.polygon([(hx+7, hy+5), (hx+12, hy+5), (hx+7, hy+11)], fill=RED_DEEP)
        # Specular glint
        draw.point((hx+3, hy+4), fill=(255, 230, 240, 255))
        draw.point((hx+4, hy+4), fill=(255, 255, 255, 255))
    else:
        # Empty shattered/drained canister
        draw.polygon([(hx+3, hy+2), (hx+6, hy+2), (hx+7, hy+4), (hx+8, hy+2), (hx+11, hy+2),
                      (hx+13, hy+5), (hx+7, hy+12), (hx+1, hy+5)], outline=(60, 24, 30, 255))
        draw.point((hx+3, hy+3), fill=(80, 40, 45, 255))

def draw_flame(draw, x, y):
    draw.polygon([(x+6, y+1), (x+10, y+4), (x+9, y+11), (x+3, y+11), (x+2, y+5)], fill=(235, 90, 16, 255), outline=INK)
    draw.polygon([(x+6, y+4), (x+8, y+7), (x+7, y+10), (x+5, y+10)], fill=(255, 200, 36, 255))

def draw_spark(draw, x, y):
    draw.polygon([(x+7, y+1), (x+2, y+7), (x+6, y+7), (x+5, y+12), (x+11, y+5), (x+7, y+5)], fill=(175, 80, 255, 255), outline=INK)
    draw.point((x+6, y+6), fill=(245, 220, 255, 255))

def draw_snowflake(draw, x, y):
    draw.line([(x+6, y+2), (x+6, y+10)], fill=(75, 200, 245, 255), width=2)
    draw.line([(x+2, y+6), (x+10, y+6)], fill=(75, 200, 245, 255), width=2)
    draw.line([(x+3, y+3), (x+9, y+9)], fill=(170, 235, 255, 255), width=1)
    draw.line([(x+9, y+3), (x+3, y+9)], fill=(170, 235, 255, 255), width=1)

def draw_skull(draw, x, y):
    draw.ellipse([(x+1, y+1), (x+9, y+7)], fill=RED_HEART, outline=INK)
    draw.rectangle([(x+3, y+6), (x+7, y+9)], fill=RED_HEART, outline=INK)
    draw.point((x+3, y+4), fill=INK)
    draw.point((x+7, y+4), fill=INK)

def main():
    img = Image.open(BASE_IMAGE).convert("RGBA")
    draw = ImageDraw.Draw(img)

    # -------------------------------------------------------------
    # 1. TOP-LEFT BULKHEAD PANEL (Hearts, LV 7, Elements)
    # -------------------------------------------------------------
    tl_x0, tl_y0 = 16, 16
    tl_x1, tl_y1 = 336, 218
    draw_aged_bulkhead(draw, tl_x0, tl_y0, tl_x1, tl_y1, seed=101)

    # Row 1: Hearts (5 chunky canisters, 4 filled, 1 empty, + "4/5")
    heart_y = tl_y0 + 14
    for i in range(5):
        draw_chunky_heart(draw, tl_x0 + 14 + i * 22, heart_y, filled=(i < 4))
    draw.text((tl_x0 + 132, heart_y - 2), "4/5", fill=(244, 241, 232, 255), font=FONT_LARGE)

    # Row 2: Weathered Stamped Mint "LV 7" Plate + Conduit XP Bar
    lv_y = heart_y + 32
    # Stamped Mint Plate
    draw.rectangle([(tl_x0 + 14, lv_y), (tl_x0 + 64, lv_y + 22)], fill=INK)
    draw.rectangle([(tl_x0 + 15, lv_y + 1), (tl_x0 + 63, lv_y + 21)], fill=TEAL_DARK)
    draw.rectangle([(tl_x0 + 16, lv_y + 2), (tl_x0 + 62, lv_y + 20)], fill=MINT_LO)
    draw.text((tl_x0 + 20, lv_y + 4), "LV 7", fill=MINT_HI, font=FONT_BOLD)

    # Conduit XP Bar (recessed slot with glowing mint fluid)
    xp_x = tl_x0 + 72
    xp_w = 236
    draw.rectangle([(xp_x, lv_y + 7), (xp_x + xp_w, lv_y + 16)], fill=INK)
    draw.rectangle([(xp_x + 1, lv_y + 8), (xp_x + xp_w - 1, lv_y + 15)], fill=(12, 18, 22, 255))
    fill_w = int((xp_w - 2) * 0.65)
    draw.rectangle([(xp_x + 1, lv_y + 8), (xp_x + 1 + fill_w, lv_y + 15)], fill=MINT_MID)
    draw.line([(xp_x + 1, lv_y + 8), (xp_x + 1 + fill_w, lv_y + 8)], fill=MINT_HI)

    # Row 3: Stamped Gauge Slots for the 3 Elements
    elem_y = lv_y + 32
    # Slot 1: Flame x1.8
    draw.rectangle([(tl_x0 + 14, elem_y), (tl_x0 + 104, elem_y + 26)], fill=INK)
    draw.rectangle([(tl_x0 + 15, elem_y + 1), (tl_x0 + 103, elem_y + 25)], fill=(14, 20, 24, 255))
    draw_flame(draw, tl_x0 + 20, elem_y + 6)
    draw.text((tl_x0 + 42, elem_y + 5), "x1.8", fill=(255, 140, 36, 255), font=FONT_MED)

    # Slot 2: Violet Spark x1.0
    draw.rectangle([(tl_x0 + 112, elem_y), (tl_x0 + 202, elem_y + 26)], fill=INK)
    draw.rectangle([(tl_x0 + 113, elem_y + 1), (tl_x0 + 201, elem_y + 25)], fill=(14, 20, 24, 255))
    draw_spark(draw, tl_x0 + 118, elem_y + 6)
    draw.text((tl_x0 + 140, elem_y + 5), "x1.0", fill=(210, 130, 255, 255), font=FONT_MED)

    # Slot 3: Ice-Blue Snowflake x1.4
    draw.rectangle([(tl_x0 + 210, elem_y), (tl_x0 + 300, elem_y + 26)], fill=INK)
    draw.rectangle([(tl_x0 + 211, elem_y + 1), (tl_x0 + 299, elem_y + 25)], fill=(14, 20, 24, 255))
    draw_snowflake(draw, tl_x0 + 216, elem_y + 6)
    draw.text((tl_x0 + 238, elem_y + 5), "x1.4", fill=(95, 215, 255, 255), font=FONT_MED)

    # Stamped steel serial marking
    draw.text((tl_x0 + 16, elem_y + 34), "CONTAINMENT DECK // SUB-STATION 04", fill=(88, 116, 128, 255), font=FONT_TINY)

    # -------------------------------------------------------------
    # 2. TOP-RIGHT BULKHEAD PANEL (Depth, Segments, Gold Score)
    # -------------------------------------------------------------
    tr_x0, tr_y0 = 432, 16
    tr_x1, tr_y1 = 752, 218
    draw_aged_bulkhead(draw, tr_x0, tr_y0, tr_x1, tr_y1, seed=202)

    # Row 1: Stamped "DEPTH 2" + Glowing Nixie Tube "0:22"
    d_y = tr_y0 + 14
    draw.text((tr_x0 + 16, d_y), "DEPTH 2", fill=(244, 241, 232, 255), font=FONT_LARGE)
    # Nixie Tube Timer Housing (Dark amber glass)
    draw.rectangle([(tr_x1 - 92, d_y + 1), (tr_x1 - 16, d_y + 24)], fill=INK)
    draw.rectangle([(tr_x1 - 91, d_y + 2), (tr_x1 - 17, d_y + 23)], fill=NIXIE_BG)
    draw.text((tr_x1 - 80, d_y + 3), "0:22", fill=NIXIE_AMBER, font=FONT_LARGE)

    # Row 2: Heavy 6-Segment Relay Fuse Strip
    seg_y = d_y + 34
    draw.text((tr_x0 + 16, seg_y + 2), "FLOOR:", fill=(120, 145, 155, 255), font=FONT_TINY)
    seg_start_x = tr_x0 + 64
    seg_w = 34
    seg_h = 14
    for s_idx in range(6):
        sx = seg_start_x + s_idx * (seg_w + 5)
        draw.rectangle([(sx, seg_y), (sx + seg_w, seg_y + seg_h)], fill=INK)
        if s_idx == 0:
            # Done / Spent Fuse
            draw.rectangle([(sx + 1, seg_y + 1), (sx + seg_w - 1, seg_y + seg_h - 1)], fill=(48, 62, 70, 255))
            draw.line([(sx + 1, seg_y + 1), (sx + seg_w - 1, seg_y + 1)], fill=(80, 100, 110, 255))
        elif s_idx == 1:
            # Active Floor: Burning Gold/Amber Relay
            draw.rectangle([(sx + 1, seg_y + 1), (sx + seg_w - 1, seg_y + seg_h - 1)], fill=NIXIE_DIM)
            draw.rectangle([(sx + 3, seg_y + 3), (sx + seg_w - 3, seg_y + seg_h - 3)], fill=NIXIE_AMBER)
            draw.line([(sx + 1, seg_y + 1), (sx + seg_w - 1, seg_y + 1)], fill=(255, 230, 140, 255))
        elif s_idx == 5:
            # Boss Floor: Warning Red Skull
            draw.rectangle([(sx + 1, seg_y + 1), (sx + seg_w - 1, seg_y + seg_h - 1)], fill=(50, 16, 22, 255))
            draw_skull(draw, sx + (seg_w - 10) // 2, seg_y + 2)
        else:
            # Dim upcoming slots
            draw.rectangle([(sx + 1, seg_y + 1), (sx + seg_w - 1, seg_y + seg_h - 1)], fill=(14, 20, 24, 255))

    # Row 3: Glowing Gold Nixie Score "15,420" + Stamped Brass "x2.5" Plate
    score_y = seg_y + 30
    draw.text((tr_x0 + 16, score_y + 8), "SCORE", fill=(120, 145, 155, 255), font=FONT_TINY)
    draw.text((tr_x0 + 16, score_y + 20), "15,420", fill=(255, 205, 50, 255), font=FONT_LARGE)

    # Aged Brass Multiplier Plate
    badge_x = tr_x1 - 92
    badge_y = score_y + 16
    draw.rectangle([(badge_x, badge_y), (tr_x1 - 16, badge_y + 28)], fill=INK)
    draw.rectangle([(badge_x + 1, badge_y + 1), (tr_x1 - 17, badge_y + 27)], fill=RUST_MID)
    draw.rectangle([(badge_x + 2, badge_y + 2), (tr_x1 - 18, badge_y + 26)], fill=BRASS_MID)
    draw.line([(badge_x + 2, badge_y + 2), (tr_x1 - 18, badge_y + 2)], fill=BRASS_HI)
    draw.text((badge_x + 10, badge_y + 4), "x2.5", fill=(255, 245, 210, 255), font=FONT_LARGE)

    img.convert("RGB").save(OUTPUT_IMAGE, "JPEG", quality=95)
    print(f"Saved: {OUTPUT_IMAGE}")

if __name__ == "__main__":
    main()
