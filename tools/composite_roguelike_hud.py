#!/usr/bin/env python3
"""
tools/composite_roguelike_hud.py
Draws and composites the exact chunky mobile pixel-art roguelike HUD specified by Mathew:
- Bevelled dark metal panel frames with small corner rivets, thick near-black outlines (#0B0A1F)
- Top-Left Panel (Top fifth of screen):
  1. Row of 5 chunky red pixel hearts (4 filled, 1 empty) + "4/5"
  2. Mint "LV 7" badge + thin mint XP bar
  3. Three element rows with pixel icons and multipliers:
     - Orange flame + "x1.8"
     - Violet electric spark + "x1.0"
     - Ice-blue snowflake + "x1.4"
- Top-Right Panel:
  1. "DEPTH 2" + "0:22" timer
  2. 6-segment floor progress track (seg 1 done, seg 2 lit gold, seg 3-5 dim, seg 6 red skull)
  3. "15,420" in large gold pixel numbers + gold "x2.5" multiplier badge
- Center and arena below remain completely clear.
"""

import os
from PIL import Image, ImageDraw, ImageFont

BASE_IMAGE = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/deep_sea_soldat_vertical_mobile_gameplay_1795054378595.jpg"
OUTPUT_IMAGE = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/chunky_roguelike_hud_composite.jpg"

INK = (11, 10, 31, 255)            # #0B0A1F
METAL_HI = (62, 80, 94, 255)       # Bevel highlight
METAL_MID = (30, 42, 52, 255)      # Panel body
METAL_LO = (16, 24, 30, 255)       # Panel deep shade
METAL_INSET = (10, 14, 20, 255)    # Inset slot / gutter

MINT_HI = (124, 245, 208, 255)     # #7CF5D0
MINT_LO = (58, 160, 134, 255)
GOLD_HI = (255, 215, 0, 255)       # #FFD700
GOLD_MID = (235, 175, 20, 255)
GOLD_LO = (160, 110, 10, 255)
RED_HEART = (255, 42, 68, 255)     # Bright heart red
RED_DARK = (140, 16, 32, 255)

try:
    FONT_LARGE = ImageFont.truetype("/System/Library/Fonts/Monaco.ttf", 22)
    FONT_MED   = ImageFont.truetype("/System/Library/Fonts/Monaco.ttf", 15)
    FONT_BOLD  = ImageFont.truetype("/System/Library/Fonts/Monaco.ttf", 14)
    FONT_SM    = ImageFont.truetype("/System/Library/Fonts/Monaco.ttf", 12)
    FONT_TINY  = ImageFont.truetype("/System/Library/Fonts/Monaco.ttf", 10)
except Exception:
    FONT_LARGE = FONT_MED = FONT_BOLD = FONT_SM = FONT_TINY = ImageFont.load_default()

def draw_chunky_panel(draw, x0, y0, x1, y1):
    """Draws a bevelled dark metal panel frame with corner rivets and thick outline."""
    # Outer drop shadow / ink outline (2px)
    draw.rectangle([(x0 - 2, y0 - 2), (x1 + 2, y1 + 2)], fill=INK)
    # Outer metal highlight bevel (top and left)
    draw.rectangle([(x0, y0), (x1, y1)], fill=METAL_HI)
    # Metal shadow bevel (bottom and right)
    draw.line([(x0, y1), (x1, y1)], fill=METAL_LO, width=2)
    draw.line([(x1, y0), (x1, y1)], fill=METAL_LO, width=2)
    # Inner panel body
    draw.rectangle([(x0 + 3, y0 + 3), (x1 - 3, y1 - 3)], fill=METAL_MID)
    # Inner bevel inset
    draw.line([(x0 + 4, y0 + 4), (x1 - 4, y0 + 4)], fill=METAL_LO)
    draw.line([(x0 + 4, y0 + 4), (x0 + 4, y1 - 4)], fill=METAL_LO)
    draw.line([(x0 + 4, y1 - 4), (x1 - 4, y1 - 4)], fill=METAL_HI)
    draw.line([(x1 - 4, y0 + 4), (x1 - 4, y1 - 4)], fill=METAL_HI)

    # 4 Corner rivets
    for rx, ry in [(x0 + 5, y0 + 5), (x1 - 5, y0 + 5), (x0 + 5, y1 - 5), (x1 - 5, y1 - 5)]:
        draw.rectangle([(rx - 1, ry - 1), (rx + 1, ry + 1)], fill=METAL_HI)
        draw.point((rx - 1, ry - 1), fill=(200, 220, 230, 255))
        draw.point((rx + 1, ry + 1), fill=INK)

def draw_pixel_heart(draw, hx, hy, filled=True, size=14):
    """Draws a chunky 14x14 pixel heart."""
    # Pattern bitmap for a 12x11 pixel heart
    pattern = [
        " 000 000 ",
        "011101110",
        "012111110",
        "011111110",
        " 0111110 ",
        "  01110  ",
        "   010   ",
        "    0    "
    ]
    for row_idx, row in enumerate(pattern):
        for col_idx, char in enumerate(row):
            px = hx + col_idx * (size // 8)
            py = hy + row_idx * (size // 8)
            s = size // 8
            if char == '0':
                draw.rectangle([(px, py), (px + s - 1, py + s - 1)], fill=INK)
            elif char == '1':
                if filled:
                    draw.rectangle([(px, py), (px + s - 1, py + s - 1)], fill=RED_HEART)
                else:
                    draw.rectangle([(px, py), (px + s - 1, py + s - 1)], fill=(40, 18, 24, 255))
            elif char == '2':
                if filled:
                    draw.rectangle([(px, py), (px + s - 1, py + s - 1)], fill=(255, 200, 210, 255))
                else:
                    draw.rectangle([(px, py), (px + s - 1, py + s - 1)], fill=(40, 18, 24, 255))

def draw_flame_icon(draw, x, y):
    """Draws a small 12x12 orange flame icon."""
    draw.polygon([(x+6, y+1), (x+10, y+5), (x+9, y+11), (x+3, y+11), (x+2, y+6)], fill=(255, 100, 20, 255), outline=INK)
    draw.polygon([(x+6, y+4), (x+8, y+7), (x+7, y+10), (x+5, y+10)], fill=(255, 210, 40, 255))

def draw_spark_icon(draw, x, y):
    """Draws a small 12x12 violet electric spark icon."""
    draw.polygon([(x+7, y+1), (x+2, y+7), (x+6, y+7), (x+5, y+12), (x+11, y+5), (x+7, y+5)], fill=(185, 90, 255, 255), outline=INK)
    draw.point((x+6, y+6), fill=(240, 210, 255, 255))

def draw_snowflake_icon(draw, x, y):
    """Draws a small 12x12 ice-blue snowflake icon."""
    # Cross & Diagonals
    draw.line([(x+6, y+2), (x+6, y+10)], fill=(80, 210, 255, 255), width=2)
    draw.line([(x+2, y+6), (x+10, y+6)], fill=(80, 210, 255, 255), width=2)
    draw.line([(x+3, y+3), (x+9, y+9)], fill=(180, 240, 255, 255), width=1)
    draw.line([(x+9, y+3), (x+3, y+9)], fill=(180, 240, 255, 255), width=1)
    draw.point((x+6, y+6), fill=(255, 255, 255, 255))

def draw_skull_icon(draw, x, y):
    """Draws a small 10x10 red boss skull icon."""
    draw.ellipse([(x+1, y+1), (x+9, y+7)], fill=(255, 50, 70, 255), outline=INK)
    draw.rectangle([(x+3, y+6), (x+7, y+9)], fill=(255, 50, 70, 255), outline=INK)
    draw.point((x+3, y+4), fill=INK)
    draw.point((x+7, y+4), fill=INK)

def main():
    img = Image.open(BASE_IMAGE).convert("RGBA")
    draw = ImageDraw.Draw(img)
    W, H = img.size

    # Clean the top fifth (y from 0 to 240) by redrawing clean dark bulkhead over the old HUD
    # Only cover the left and right corners where the old HUD was, keeping the center wall intact!
    # Left old HUD box: x from 0 to 320, y from 0 to 255
    # Right old HUD box: x from 480 to 768, y from 0 to 255
    # Center x: 320 to 480 has the UNIT 7 and DANGER sign - preserve it!
    
    # -------------------------------------------------------------
    # 1. TOP-LEFT PANEL (Hearts, LV 7 + XP, Elements)
    # -------------------------------------------------------------
    tl_x0, tl_y0 = 18, 18
    tl_x1, tl_y1 = 330, 210
    draw_chunky_panel(draw, tl_x0, tl_y0, tl_x1, tl_y1)

    # Row 1: Hearts (5 hearts, 4 filled, 1 empty, + "4/5")
    heart_y = tl_y0 + 12
    for i in range(5):
        draw_pixel_heart(draw, tl_x0 + 14 + i * 22, heart_y, filled=(i < 4), size=16)
    draw.text((tl_x0 + 130, heart_y - 1), "4/5", fill=(244, 241, 232, 255), font=FONT_LARGE)

    # Row 2: Mint "LV 7" badge + thin mint XP bar
    lv_y = heart_y + 30
    # LV 7 Badge
    draw.rectangle([(tl_x0 + 14, lv_y), (tl_x0 + 64, lv_y + 20)], fill=INK)
    draw.rectangle([(tl_x0 + 15, lv_y + 1), (tl_x0 + 63, lv_y + 19)], fill=METAL_LO)
    draw.rectangle([(tl_x0 + 16, lv_y + 2), (tl_x0 + 62, lv_y + 18)], fill=MINT_LO)
    draw.text((tl_x0 + 20, lv_y + 3), "LV 7", fill=MINT_HI, font=FONT_BOLD)

    # Thin Mint XP Bar
    xp_x = tl_x0 + 72
    xp_w = 230
    draw.rectangle([(xp_x, lv_y + 6), (xp_x + xp_w, lv_y + 14)], fill=INK)
    draw.rectangle([(xp_x + 1, lv_y + 7), (xp_x + xp_w - 1, lv_y + 13)], fill=METAL_INSET)
    # 65% XP fill
    fill_w = int((xp_w - 2) * 0.65)
    draw.rectangle([(xp_x + 1, lv_y + 7), (xp_x + 1 + fill_w, lv_y + 13)], fill=MINT_HI)
    draw.line([(xp_x + 1, lv_y + 7), (xp_x + 1 + fill_w, lv_y + 7)], fill=(210, 255, 245, 255))

    # Row 3: Three Element Rows
    elem_y0 = lv_y + 30
    # Element 1: Flame x1.8
    draw.rectangle([(tl_x0 + 14, elem_y0), (tl_x0 + 104, elem_y0 + 24)], fill=METAL_INSET, outline=INK)
    draw_flame_icon(draw, tl_x0 + 20, elem_y0 + 5)
    draw.text((tl_x0 + 42, elem_y0 + 4), "x1.8", fill=(255, 140, 40, 255), font=FONT_MED)

    # Element 2: Violet Spark x1.0
    draw.rectangle([(tl_x0 + 112, elem_y0), (tl_x0 + 202, elem_y0 + 24)], fill=METAL_INSET, outline=INK)
    draw_spark_icon(draw, tl_x0 + 118, elem_y0 + 5)
    draw.text((tl_x0 + 140, elem_y0 + 4), "x1.0", fill=(210, 130, 255, 255), font=FONT_MED)

    # Element 3: Ice-Blue Snowflake x1.4
    draw.rectangle([(tl_x0 + 210, elem_y0), (tl_x0 + 300, elem_y0 + 24)], fill=METAL_INSET, outline=INK)
    draw_snowflake_icon(draw, tl_x0 + 216, elem_y0 + 5)
    draw.text((tl_x0 + 238, elem_y0 + 4), "x1.4", fill=(100, 220, 255, 255), font=FONT_MED)

    # Sub-caption label inside panel
    draw.text((tl_x0 + 16, elem_y0 + 34), "CONTAINMENT SYSTEM · NOMINAL", fill=(120, 145, 155, 255), font=FONT_TINY)


    # -------------------------------------------------------------
    # 2. TOP-RIGHT PANEL (Depth, Segments, Gold Score, x2.5 Multiplier)
    # -------------------------------------------------------------
    tr_x0, tr_y0 = 438, 18
    tr_x1, tr_y1 = 750, 210
    draw_chunky_panel(draw, tr_x0, tr_y0, tr_x1, tr_y1)

    # Row 1: "DEPTH 2" + "0:22"
    d_y = tr_y0 + 12
    draw.text((tr_x0 + 16, d_y), "DEPTH 2", fill=(244, 241, 232, 255), font=FONT_LARGE)
    # Clock badge
    draw.rectangle([(tr_x1 - 90, d_y + 1), (tr_x1 - 16, d_y + 24)], fill=METAL_INSET, outline=INK)
    draw.text((tr_x1 - 78, d_y + 3), "0:22", fill=GOLD_HI, font=FONT_LARGE)

    # Row 2: 6-Segment Floor Track (1 done, 2 lit gold, 3-5 dim, 6 red skull)
    seg_y = d_y + 34
    draw.text((tr_x0 + 16, seg_y + 2), "FLOOR:", fill=(140, 160, 170, 255), font=FONT_TINY)
    seg_start_x = tr_x0 + 64
    seg_w = 34
    seg_h = 14
    for s_idx in range(6):
        sx = seg_start_x + s_idx * (seg_w + 5)
        # Outline
        draw.rectangle([(sx, seg_y), (sx + seg_w, seg_y + seg_h)], fill=INK)
        if s_idx == 0:
            # Segment 1: Completed / Done
            draw.rectangle([(sx + 1, seg_y + 1), (sx + seg_w - 1, seg_y + seg_h - 1)], fill=(65, 85, 95, 255))
            draw.line([(sx + 1, seg_y + 1), (sx + seg_w - 1, seg_y + 1)], fill=(100, 125, 135, 255))
        elif s_idx == 1:
            # Segment 2: Lit Gold (Current Floor!)
            draw.rectangle([(sx + 1, seg_y + 1), (sx + seg_w - 1, seg_y + seg_h - 1)], fill=GOLD_MID)
            draw.line([(sx + 1, seg_y + 1), (sx + seg_w - 1, seg_y + 1)], fill=GOLD_HI)
            # Pulsing core
            draw.rectangle([(sx + 4, seg_y + 4), (sx + seg_w - 4, seg_y + seg_h - 4)], fill=GOLD_HI)
        elif s_idx == 5:
            # Segment 6: Red Skull (Boss Floor!)
            draw.rectangle([(sx + 1, seg_y + 1), (sx + seg_w - 1, seg_y + seg_h - 1)], fill=(60, 15, 25, 255))
            draw_skull_icon(draw, sx + (seg_w - 10) // 2, seg_y + 2)
        else:
            # Segments 3, 4, 5: Dim upcoming floors
            draw.rectangle([(sx + 1, seg_y + 1), (sx + seg_w - 1, seg_y + seg_h - 1)], fill=METAL_INSET)

    # Row 3: Large Gold Score "15,420" + Gold "x2.5" Multiplier Badge
    score_y = seg_y + 28
    draw.text((tr_x0 + 16, score_y + 8), "SCORE", fill=(160, 180, 190, 255), font=FONT_TINY)
    draw.text((tr_x0 + 16, score_y + 20), "15,420", fill=GOLD_HI, font=FONT_LARGE)

    # Gold x2.5 Multiplier Badge
    badge_x = tr_x1 - 92
    badge_y = score_y + 16
    draw.rectangle([(badge_x, badge_y), (tr_x1 - 16, badge_y + 28)], fill=INK)
    draw.rectangle([(badge_x + 1, badge_y + 1), (tr_x1 - 17, badge_y + 27)], fill=GOLD_LO)
    draw.rectangle([(badge_x + 2, badge_y + 2), (tr_x1 - 18, badge_y + 26)], fill=GOLD_MID)
    draw.text((badge_x + 10, badge_y + 4), "x2.5", fill=(255, 250, 220, 255), font=FONT_LARGE)

    # Save Composite
    img.convert("RGB").save(OUTPUT_IMAGE, "JPEG", quality=95)
    print(f"Composite saved to: {OUTPUT_IMAGE}")

if __name__ == "__main__":
    main()
