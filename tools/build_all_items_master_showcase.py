#!/usr/bin/env python3
"""
tools/build_all_items_master_showcase.py
Generates the comprehensive visual review poster for all 45 collectible items in Daily Lab:
- 13 Commons (purple/grey)
- 16 Rares (cyan)
- 11 Prismatics (gold)
- 5 Mythics (magenta/rose)
Shows 3x card reel scale, 1x native scale, silhouette validation, name, synergy element.
"""

import os
import json
import shutil
from PIL import Image, ImageDraw, ImageFont

REPO_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
ARTIFACTS_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074"
ICONS_DIR = os.path.join(REPO_ROOT, "assets", "icons")
OUTPUT_POSTER = os.path.join(REPO_ROOT, "assets", "item_review", "all_items_master_showcase.png")
ARTIFACT_POSTER = os.path.join(ARTIFACTS_DIR, "all_items_master_showcase.png")

TIER_SECTIONS = [
    {
        "title": "COMMON TIER AUGMENTS (13 ITEMS)",
        "color": "#8B82B5",
        "bg_strip": (28, 25, 60, 255),
        "items": [
            ("rusty-hook", "Rusty Hook", "Kinetic · Rupture"),
            ("toxic-drool", "Toxic Drool", "Radiation"),
            ("rage-juice", "Rage Juice", "Kinetic"),
            ("beefcake-gland", "Beefcake Gland", "Shield"),
            ("fizzy-legs", "Fizzy Legs", "Kinetic"),
            ("daisy-zapper", "Daisy Zapper", "Nanites"),
            ("needle-nose", "Needle Nose", "Kinetic"),
            ("boing-bullets", "Boing Bullets", "Kinetic"),
            ("smoldering-spit", "Smoldering Spit", "Plasma"),
            ("pocket-boom", "Pocket Boom", "Kinetic"),
            ("skid-marks", "Skid Marks", "Plasma"),
            ("bloodlust-meter", "Bloodlust Meter", "Kinetic"),
            ("desperado-dose", "Desperado Dose", "Kinetic"),
        ]
    },
    {
        "title": "RARE TIER AUGMENTS (16 ITEMS)",
        "color": "#3EC1FF",
        "bg_strip": (20, 36, 68, 255),
        "items": [
            ("barnacle-boots", "Barnacle Boots", "Kinetic · Rupture"),
            ("plague-pustule", "Plague Pustule", "Nanites · Radiation"),
            ("pilot-light", "Pilot Light", "Plasma"),
            ("popped-rivets", "Popped Rivets", "Kinetic · Rupture"),
            ("prism-splitter", "Prism Splitter", "Cryo"),
            ("frostbite-fang", "Frostbite Fang", "Cryo"),
            ("chain-gang-grin", "Chain Gang Grin", "Nanites"),
            ("overcharged-spleen", "Overcharged Spleen", "Kinetic"),
            ("cheetah-glands", "Cheetah Glands", "Kinetic"),
            ("lucky-tooth", "Lucky Tooth", "Kinetic"),
            ("revenge-pinata", "Revenge Pinata", "Kinetic"),
            ("fountain-fangs", "Fountain Fangs", "Kinetic"),
            ("mini-me-maker", "Mini-Me Maker", "Kinetic"),
            ("quake-boots", "Quake Boots", "Kinetic"),
            ("veterans-itch", "Veteran's Itch", "Kinetic"),
            ("glass-cannon-heart", "Glass Cannon Heart", "Kinetic"),
        ]
    },
    {
        "title": "PRISMATIC TIER AUGMENTS (11 ITEMS)",
        "color": "#FFC040",
        "bg_strip": (55, 42, 22, 255),
        "items": [
            ("meltdown-core", "Meltdown Core", "Radiation"),
            ("bullet-hose-gland", "Bullet Hose Gland", "Kinetic"),
            ("crit-cathedral", "Crit Cathedral", "Kinetic"),
            ("wrecking-skull", "Wrecking Skull", "Kinetic"),
            ("ricochet-rapture", "Ricochet Rapture", "Kinetic"),
            ("skewer-storm", "Skewer Storm", "Kinetic"),
            ("volcano-burp", "Volcano Burp", "Plasma"),
            ("phase-stomp", "Phase Stomp", "Gravity"),
            ("level-up-lunacy", "Level-Up Lunacy", "Kinetic"),
            ("kill-spree-fever", "Kill Spree Fever", "Kinetic"),
            ("last-gasp-glory", "Last Gasp Glory", "Kinetic"),
        ]
    },
    {
        "title": "MYTHIC TIER AUGMENTS (5 ITEMS)",
        "color": "#FF4070",
        "bg_strip": (55, 20, 36, 255),
        "items": [
            ("black-hole-burps", "Black Hole Burps", "Gravity"),
            ("echo-of-violence", "Echo of Violence", "Kinetic"),
            ("midas-apocalypse", "Midas Apocalypse", "Kinetic"),
            ("shadow-legion", "Shadow Legion", "Gravity"),
            ("immortal-meat-pact", "Immortal Meat Pact", "Kinetic"),
        ]
    }
]

def build_master_showcase():
    print("Building All-Items Master Showcase Review Board...")
    
    # 5 columns of items
    cols = 5
    card_w = 230
    card_h = 175
    margin_x = 30
    margin_y = 120
    gap_x = 18
    gap_y = 16
    
    # Compute total height needed
    total_rows = 0
    for section in TIER_SECTIONS:
        num_items = len(section["items"])
        section_rows = (num_items + cols - 1) // cols
        total_rows += section_rows
        
    # Width: margin_x*2 + cols*card_w + (cols-1)*gap_x
    # 60 + 5*230 + 4*18 = 60 + 1150 + 72 = 1282
    W = margin_x * 2 + cols * card_w + (cols - 1) * gap_x
    
    # Height: header(110) + 4 section headers (50 each) + total_rows*(card_h + gap_y) + bottom margin(60)
    H = 120 + len(TIER_SECTIONS) * 56 + total_rows * (card_h + gap_y) + 40
    
    poster = Image.new("RGBA", (W, H), (11, 10, 31, 255))
    draw = ImageDraw.Draw(poster)
    
    try:
        font_title = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", 26)
        font_sub = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial.ttf", 14)
        font_sec = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", 16)
        font_name = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", 13)
        font_tiny = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial.ttf", 10)
        font_mono = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial.ttf", 9)
    except:
        font_title = font_sub = font_sec = font_name = font_tiny = font_mono = ImageFont.load_default()
        
    # Main Header
    draw.rectangle([(0, 0), (W, 95)], fill=(18, 16, 46, 255))
    draw.line([(0, 95), (W, 95)], fill=(62, 193, 255, 120), width=2)
    draw.text((margin_x, 20), "DAILY LAB · ALL 45 COLLECTIBLE ITEMS COMPLETE OVERHAUL", fill=(255, 255, 255), font=font_title)
    draw.text((margin_x, 56), "32×32 Native Pixel Art · Binary Alpha (0/255) · 1px Ink Outline #07060F · 3× Card Scale + 1× Native + Silhouettes", fill=(180, 190, 220), font=font_sub)
    
    cur_y = margin_y
    
    for section in TIER_SECTIONS:
        sec_title = section["title"]
        sec_color = section["color"]
        sec_bg = section["bg_strip"]
        items = section["items"]
        
        # Section Header Banner
        draw.rectangle([(margin_x, cur_y), (W - margin_x, cur_y + 36)], fill=sec_bg, outline=(40, 35, 75, 255))
        draw.line([(margin_x, cur_y + 36), (W - margin_x, cur_y + 36)], fill=sec_color, width=2)
        draw.text((margin_x + 14, cur_y + 8), sec_title, fill=sec_color, font=font_sec)
        cur_y += 48
        
        for idx, (item_id, name, elem) in enumerate(items):
            c_idx = idx % cols
            r_idx = idx // cols
            
            x = margin_x + c_idx * (card_w + gap_x)
            y = cur_y + r_idx * (card_h + gap_y)
            
            # Item card background
            draw.rectangle([(x, y), (x + card_w, y + card_h)], fill=(17, 15, 38, 255), outline=(36, 32, 65, 255), width=1)
            draw.line([(x, y + 26), (x + card_w, y + 26)], fill=(32, 28, 58, 255), width=1)
            
            # Item Name
            draw.text((x + 8, y + 6), name, fill=(255, 255, 255), font=font_name)
            
            # Synergy/Element tag
            draw.text((x + 8, y + card_h - 16), elem, fill=(160, 175, 210), font=font_mono)
            draw.text((x + card_w - 75, y + card_h - 16), item_id[:13], fill=(110, 105, 140), font=font_mono)
            
            # Load icon
            icon_path = os.path.join(ICONS_DIR, f"icon_{item_id}.png")
            if os.path.exists(icon_path):
                icon = Image.open(icon_path).convert("RGBA")
                
                # 1. 3x Card Reel Preview (72x72)
                tile_size = 80
                tile_x = x + 8
                tile_y = y + 36
                draw.rectangle([(tile_x, tile_y), (tile_x + tile_size, tile_y + tile_size)], fill=(12, 11, 28, 255), outline=sec_color, width=1)
                
                # Pips
                draw.rectangle([(tile_x + 2, tile_y + 2), (tile_x + 4, tile_y + 4)], fill=sec_color)
                draw.rectangle([(tile_x + tile_size - 4, tile_y + 2), (tile_x + tile_size - 2, tile_y + 4)], fill=sec_color)
                draw.rectangle([(tile_x + 2, tile_y + tile_size - 4), (tile_x + 4, tile_y + tile_size - 2)], fill=sec_color)
                draw.rectangle([(tile_x + tile_size - 4, tile_y + tile_size - 4), (tile_x + tile_size - 2, tile_y + tile_size - 2)], fill=sec_color)
                
                scaled_3x = icon.resize((72, 72), Image.NEAREST)
                poster.paste(scaled_3x, (tile_x + 4, tile_y + 4), scaled_3x)
                draw.text((tile_x + 6, tile_y + tile_size + 4), "3× Card Reel", fill=(140, 140, 170), font=font_tiny)
                
                # 2. 1x Native Preview (32x32)
                nat_x = x + 104
                nat_y = y + 38
                draw.rectangle([(nat_x - 3, nat_y - 3), (nat_x + 35, nat_y + 35)], fill=(12, 11, 28, 255), outline=(45, 40, 75, 255))
                poster.paste(icon, (nat_x, nat_y), icon)
                draw.text((nat_x + 42, nat_y + 4), "1× Native", fill=(255, 255, 255), font=font_tiny)
                draw.text((nat_x + 42, nat_y + 16), "32×32 px", fill=(130, 130, 160), font=font_tiny)
                
                # 3. Silhouette Preview (32x32)
                sil_x = x + 104
                sil_y = y + 84
                draw.rectangle([(sil_x - 3, sil_y - 3), (sil_x + 35, sil_y + 35)], fill=(225, 225, 235, 255), outline=(45, 40, 75, 255))
                sil = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
                for sy in range(32):
                    for sx in range(32):
                        if icon.getpixel((sx, sy))[3] > 0:
                            sil.putpixel((sx, sy), (7, 6, 15, 255))
                poster.paste(sil, (sil_x, sil_y), sil)
                draw.text((sil_x + 42, sil_y + 4), "Silhouette", fill=(255, 255, 255), font=font_tiny)
                draw.text((sil_x + 42, sil_y + 16), "Contrast", fill=(130, 130, 160), font=font_tiny)
                
        num_items = len(items)
        sec_rows = (num_items + cols - 1) // cols
        cur_y += sec_rows * (card_h + gap_y) + 16
        
    poster.save(OUTPUT_POSTER)
    shutil.copy2(OUTPUT_POSTER, ARTIFACT_POSTER)
    print(f"Master Showcase saved:\n- {OUTPUT_POSTER}\n- {ARTIFACT_POSTER}")

if __name__ == "__main__":
    build_master_showcase()
