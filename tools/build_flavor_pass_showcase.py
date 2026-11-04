#!/usr/bin/env python3
"""
tools/build_flavor_pass_showcase.py
Deploys the 5 high-flavor revamps and builds a side-by-side comparison showcase:
- daisy-zapper
- boing-bullets
- desperado-dose
- skid-marks
- quake-boots (contrasted with barnacle-boots)
"""

import os
import shutil
from PIL import Image, ImageDraw, ImageFont

REPO_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
ARTIFACTS_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074"
CRAFTED_DIR = os.path.join(ARTIFACTS_DIR, "scratch", "crafted_icons")
ICONS_DIR = os.path.join(REPO_ROOT, "assets", "icons")
SHOWCASE_PATH = os.path.join(REPO_ROOT, "assets", "item_review", "flavor_pass_showcase.png")
ARTIFACT_SHOWCASE_PATH = os.path.join(ARTIFACTS_DIR, "flavor_pass_showcase.png")

TARGETS = [
    {
        "id": "daisy-zapper",
        "name": "Daisy Zapper",
        "tier": "Common",
        "element": "Nanites · Electricity",
        "feedback": "More electricity feel, lively color & fun factor",
        "concept": "Tesla coil mechanical flower with a blazing electric core, shooting jagged violet & electric cyan lightning bolts",
        "tier_color": "#8B82B5"
    },
    {
        "id": "boing-bullets",
        "name": "Boing Bullets",
        "tier": "Common",
        "element": "Kinetic",
        "feedback": "Make it obvious & fun; break away from needle/dart silhouette",
        "concept": "Cartoon coiled steel spring compressed tight, bursting with a red-and-white bouncy boxing glove head & yellow motion arcs",
        "tier_color": "#8B82B5"
    },
    {
        "id": "desperado-dose",
        "name": "Desperado Dose",
        "tier": "Common",
        "element": "Kinetic",
        "feedback": "More color, unique design distinct from Needle Nose",
        "concept": "Chunky brass Western six-shooter cylinder injector with bubbling blood-crimson adrenaline serum & brass skull gauge",
        "tier_color": "#8B82B5"
    },
    {
        "id": "skid-marks",
        "name": "Skid Marks",
        "tier": "Common",
        "element": "Plasma",
        "feedback": "Bottom of boot was confusing; make action much clearer & fun",
        "concept": "Dynamic side-profile boot sliding fast across floor, trailing blazing orange tire tread skid flames & billowing friction smoke",
        "tier_color": "#8B82B5"
    },
    {
        "id": "quake-boots",
        "name": "Quake Boots",
        "tier": "Rare",
        "element": "Kinetic",
        "feedback": "More color; clear distinction from Barnacle Boots (not just another boot)",
        "concept": "Industrial Caterpillar safety-orange hydraulic pile-driver stomper with caution stripes, chrome pistons & seismic ground shockwaves",
        "tier_color": "#3EC1FF"
    }
]

def main():
    print("Capturing previous versions...")
    prev_icons = {}
    for t in TARGETS:
        p = os.path.join(ICONS_DIR, f"icon_{t['id']}.png")
        if os.path.exists(p):
            prev_icons[t['id']] = Image.open(p).convert("RGBA")
            
    barnacle_icon = Image.open(os.path.join(ICONS_DIR, "icon_barnacle-boots.png")).convert("RGBA")
    
    print("Deploying newly crafted centered icons to production...")
    new_icons = {}
    for t in TARGETS:
        src = os.path.join(CRAFTED_DIR, f"icon_{t['id']}_centered.png")
        dst = os.path.join(ICONS_DIR, f"icon_{t['id']}.png")
        shutil.copy2(src, dst)
        new_icons[t['id']] = Image.open(dst).convert("RGBA")
        print(f"Deployed -> {dst}")
        
    print("Building Side-by-Side Comparison Showcase Poster...")
    W, H = 1180, 1020
    poster = Image.new("RGBA", (W, H), (11, 10, 31, 255))
    draw = ImageDraw.Draw(poster)
    
    try:
        font_title = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", 24)
        font_sub = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial.ttf", 14)
        font_head = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", 16)
        font_label = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", 12)
        font_body = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial.ttf", 12)
        font_tiny = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", 10)
    except:
        font_title = font_sub = font_head = font_label = font_body = font_tiny = ImageFont.load_default()
        
    # Header Banner
    draw.rectangle([(0, 0), (W, 88)], fill=(18, 16, 46, 255))
    draw.line([(0, 88), (W, 88)], fill=(62, 193, 255, 120), width=2)
    draw.text((28, 16), "HIGH-FLAVOR COLLECTIBLE REVAMP · SIDE-BY-SIDE REVIEW", fill=(255, 255, 255), font=font_title)
    draw.text((28, 50), "Direct response to Mathew's review: High-voltage electricity, bouncy cartoon spring, revolver adrenaline cylinder, blazing drift skid, and industrial pile-driver stomper", fill=(180, 190, 220), font=font_sub)
    
    row_h = 168
    start_y = 106
    gap_y = 12
    
    for i, t in enumerate(TARGETS):
        y = start_y + i * (row_h + gap_y)
        item_id = t["id"]
        tier_col = t["tier_color"]
        
        # Row box
        draw.rectangle([(24, y), (W - 24, y + row_h)], fill=(17, 15, 38, 255), outline=(36, 32, 65, 255), width=1)
        draw.line([(24, y), (28, y + row_h)], fill=tier_col, width=4)
        
        # Text details (Left column, width ~420px)
        draw.text((42, y + 14), t["name"], fill=(255, 255, 255), font=font_head)
        draw.text((42, y + 36), f"Tier: {t['tier']}  ·  Element: {t['element']}", fill=(139, 130, 181), font=font_label)
        draw.text((42, y + 58), f"Direction: \"{t['feedback']}\"", fill=(62, 193, 255), font=font_label)
        
        # Concept description word-wrapped
        concept_words = t["concept"].split(" ")
        lines = []
        cur = ""
        for w in concept_words:
            if len(cur + " " + w) > 48:
                lines.append(cur)
                cur = w
            else:
                cur = cur + (" " if cur else "") + w
        if cur: lines.append(cur)
        
        draw.text((42, y + 80), "New Prop Concept:", fill=(180, 180, 210), font=font_tiny)
        for li, l in enumerate(lines[:3]):
            draw.text((42, y + 96 + li * 16), l, fill=(230, 230, 240), font=font_body)
            
        # Comparison Area:
        # 1. PREVIOUS VERSION
        prev_x = 480
        draw.text((prev_x, y + 12), "PREVIOUS VERSION", fill=(160, 150, 180), font=font_tiny)
        tile_size = 80
        draw.rectangle([(prev_x, y + 30), (prev_x + tile_size, y + 30 + tile_size)], fill=(12, 11, 28, 255), outline=(60, 50, 80, 255))
        if item_id in prev_icons:
            p_im = prev_icons[item_id]
            p_3x = p_im.resize((72, 72), Image.NEAREST)
            poster.paste(p_3x, (prev_x + 4, y + 34), p_3x)
            poster.paste(p_im, (prev_x + 90, y + 42), p_im)
            draw.text((prev_x + 90, y + 78), "1×", fill=(130, 130, 160), font=font_tiny)
            draw.text((prev_x + 8, y + 114), "3× Card Reel", fill=(130, 130, 160), font=font_tiny)
            
        # Arrow
        arrow_x = 620
        draw.text((arrow_x, y + 60), "➔", fill=(62, 193, 255), font=font_head)
        
        # 2. NEW HIGH-FLAVOR VERSION
        new_x = 665
        draw.text((new_x, y + 12), "NEW HIGH-FLAVOR RE-DESIGN", fill=(91, 227, 138), font=font_tiny)
        draw.rectangle([(new_x, y + 30), (new_x + tile_size, y + 30 + tile_size)], fill=(12, 11, 28, 255), outline=(91, 227, 138, 255), width=2)
        if item_id in new_icons:
            n_im = new_icons[item_id]
            n_3x = n_im.resize((72, 72), Image.NEAREST)
            poster.paste(n_3x, (new_x + 4, y + 34), n_3x)
            poster.paste(n_im, (new_x + 90, y + 34), n_im)
            draw.text((new_x + 90, y + 70), "1× Native", fill=(255, 255, 255), font=font_tiny)
            draw.text((new_x + 8, y + 114), "3× Card Reel", fill=(91, 227, 138), font=font_tiny)
            
            # Silhouette
            sil_x = new_x + 138
            draw.rectangle([(sil_x - 3, y + 31), (sil_x + 35, y + 69)], fill=(230, 230, 240, 255), outline=(60, 50, 80, 255))
            sil = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
            for sy in range(32):
                for sx in range(32):
                    if n_im.getpixel((sx, sy))[3] > 0:
                        sil.putpixel((sx, sy), (7, 6, 15, 255))
            poster.paste(sil, (sil_x, y + 34), sil)
            draw.text((sil_x, y + 74), "Silhouette", fill=(160, 160, 190), font=font_tiny)
            
        # Special distinction box for Quake Boots vs Barnacle Boots
        if item_id == "quake-boots" and barnacle_icon:
            bar_x = new_x + 205
            draw.text((bar_x, y + 12), "BARNACLE BOOTS (CONTRAST)", fill=(232, 163, 174), font=font_tiny)
            draw.rectangle([(bar_x, y + 30), (bar_x + 70, y + 30 + 70)], fill=(12, 11, 28, 255), outline=(130, 60, 80, 255))
            bar_scaled = barnacle_icon.resize((62, 62), Image.NEAREST)
            poster.paste(bar_scaled, (bar_x + 4, y + 34), bar_scaled)
            draw.text((bar_x, y + 104), "Organic Jagged Razor", fill=(232, 163, 174), font=font_tiny)
            draw.text((bar_x, y + 118), "vs High-Tech Pneumatic", fill=(255, 170, 70), font=font_tiny)
            
    poster.save(SHOWCASE_PATH)
    shutil.copy2(SHOWCASE_PATH, ARTIFACT_SHOWCASE_PATH)
    print(f"Showcase saved:\n- {SHOWCASE_PATH}\n- {ARTIFACT_SHOWCASE_PATH}")

if __name__ == "__main__":
    main()
