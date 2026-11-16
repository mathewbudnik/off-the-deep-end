#!/usr/bin/env python3
"""
tools/build_item_revamp_stage1.py
Processes the authentic 3x3 pixel art sheet for Stage 1 Item Revamp (9 items):
- 6 new items: rusty-hook, toxic-drool, barnacle-boots, plague-pustule, popped-rivets, meltdown-core
- 3 existing items: rage-juice, pilot-light, black-hole-burps

For each item:
- Extracts cleanly from magenta (#FF00FF) background
- Formats into 32x32 RGBA canvas with binary alpha (0 or 255)
- Generates black-fill silhouette for shape validation
- Composites an interactive high-contrast review showcase poster
- Copies assets to production review folders and brain artifacts
"""

import os
import sys
import shutil
from PIL import Image, ImageDraw, ImageFont

REPO_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
ARTIFACTS_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074"
SHEET_PATH = os.path.join(ARTIFACTS_DIR, "deep_sea_item_icons_spritesheet_1793671919617.jpg")

STAGE1_DIR = os.path.join(REPO_ROOT, "assets", "item_review", "stage1")
ICONS_DIR = os.path.join(REPO_ROOT, "assets", "icons")
SHOWCASE_PATH = os.path.join(REPO_ROOT, "assets", "boss_review", "item_revamp_stage1_showcase.png")
ARTIFACT_SHOWCASE_PATH = os.path.join(ARTIFACTS_DIR, "item_revamp_stage1_showcase.png")

os.makedirs(STAGE1_DIR, exist_ok=True)
os.makedirs(os.path.dirname(SHOWCASE_PATH), exist_ok=True)

ITEMS = [
    # (id, name, tier, element, concept, row, col, is_new)
    ("rusty-hook", "Rusty Hook", "Common", "Kinetic · Rupture", "Heavy iron treble hook with oxidized rust crust & frayed wire cable.", 0, 0, True),
    ("toxic-drool", "Toxic Drool", "Common", "Radiation", "Cracked containment jar weeping radioactive emerald bile with fizzing bubbles.", 0, 1, True),
    ("rage-juice", "Rage Juice", "Common", "Kinetic", "Crushed industrial stimulant pack with pressurized boiling froth & vent tube.", 0, 2, False),
    
    ("barnacle-boots", "Barnacle Boots", "Rare", "Kinetic · Rupture", "Heavily armored trench diving boot encrusted in razor-sharp barnacle teeth.", 1, 0, True),
    ("plague-pustule", "Plague Pustule", "Rare", "Nanites · Radiation", "Pressurized biological sample vial swollen with pulsating violet pathogen.", 1, 1, True),
    ("pilot-light", "Pilot Light", "Rare", "Plasma", "Cast-iron industrial blowtorch nozzle roaring with white-hot plasma core.", 1, 2, False),
    
    ("popped-rivets", "Popped Rivets", "Rare", "Kinetic · Rupture", "Buckled hull plate sheared off under extreme pressure, spitting hot rivets.", 2, 0, True),
    ("meltdown-core", "Meltdown Core", "Prismatic", "Radiation", "Fractured reactor fuel cell radiating intense nuclear emerald glow & steam.", 2, 1, True),
    ("black-hole-burps", "Black Hole Burps", "Mythic", "Gravity", "Abyssal creature maw yawning wide, exhaling an event-horizon gravitational vortex.", 2, 2, False),
]

TIER_COLORS = {
    "Common": "#8B82B5",
    "Rare": "#3EC1FF",
    "Prismatic": "#FFC040",
    "Mythic": "#FF4070"
}

ELEMENT_COLORS = {
    "Kinetic · Rupture": "#E8A3AE",
    "Radiation": "#A8FF3E",
    "Kinetic": "#B8B0D0",
    "Nanites · Radiation": "#C06BFF",
    "Plasma": "#FF8A1A",
    "Gravity": "#4D7BFF"
}

def clean_and_extract():
    if not os.path.exists(SHEET_PATH):
        raise FileNotFoundError(f"Source sheet not found: {SHEET_PATH}")
    
    sheet = Image.open(SHEET_PATH).convert("RGB")
    sw, sh = sheet.size
    cw, ch = sw // 3, sh // 3
    
    print(f"Sheet dimensions: {sw}x{sh}, cell size: {cw}x{ch}")
    
    extracted = {}
    
    for item_id, name, tier, element, concept, r, c, is_new in ITEMS:
        box = (c * cw, r * ch, (c + 1) * cw, (r + 1) * ch)
        cell = sheet.crop(box).convert("RGBA")
        pix = cell.load()
        w, h = cell.size
        
        # Chroma key magenta: R > 175, B > 175, G < 85 or (R+B)>340, G<105
        for y in range(h):
            for x in range(w):
                red, grn, blu, a = pix[x, y]
                if (red > 175 and blu > 175 and grn < 85) or ((red + blu) > 340 and grn < 105):
                    pix[x, y] = (0, 0, 0, 0)
        
        bbox = cell.getbbox()
        if not bbox:
            print(f"Warning: Cell {r},{c} ({item_id}) empty!")
            cropped = cell
        else:
            cropped = cell.crop(bbox)
        
        # Scale to max 26px to fit nicely in 32x32 canvas with comfortable 3px margin
        cw_crop, ch_crop = cropped.size
        target_dim = 26
        scale = min(target_dim / cw_crop, target_dim / ch_crop)
        tw = max(1, int(round(cw_crop * scale)))
        th = max(1, int(round(ch_crop * scale)))
        
        scaled = cropped.resize((tw, th), Image.LANCZOS)
        spix = scaled.load()
        
        # Strict binary alpha & clean border
        for y in range(th):
            for x in range(tw):
                red, grn, blu, a = spix[x, y]
                if a < 128:
                    spix[x, y] = (0, 0, 0, 0)
                else:
                    spix[x, y] = (red, grn, blu, 255)
        
        # Composite into 32x32 RGBA canvas
        canvas = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        ox = (32 - tw) // 2
        oy = (32 - th) // 2
        canvas.paste(scaled, (ox, oy), scaled)
        
        # Black-fill silhouette
        sil = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
        for y in range(32):
            for x in range(32):
                if canvas.getpixel((x, y))[3] > 0:
                    sil.putpixel((x, y), (7, 6, 15, 255))
        
        # Save individual icon and silhouette
        out_icon_path = os.path.join(STAGE1_DIR, f"icon_{item_id}.png")
        out_sil_path = os.path.join(STAGE1_DIR, f"icon_{item_id}_sil.png")
        canvas.save(out_icon_path)
        sil.save(out_sil_path)
        
        extracted[item_id] = {
            "icon": canvas,
            "sil": sil,
            "name": name,
            "tier": tier,
            "element": element,
            "concept": concept,
            "is_new": is_new
        }
        print(f"Processed [{tier:9}] {item_id:18}: bounds {tw}x{th}")
        
    return extracted

def build_showcase(extracted):
    print("Building Stage 1 Showcase Review Board...")
    
    # Showcase layout:
    # 3 columns x 3 rows of large review cards
    # Overall dimensions: 1280 x 1480
    W, H = 1280, 1500
    poster = Image.new("RGBA", (W, H), (11, 10, 31, 255)) # Dark navy #0B0A1F
    draw = ImageDraw.Draw(poster)
    
    # Try loading crisp fonts, fallback to default
    try:
        font_title = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", 26)
        font_sub = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial.ttf", 15)
        font_header = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", 18)
        font_body = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial.ttf", 13)
        font_tiny = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", 11)
        font_badge = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", 12)
    except:
        font_title = font_sub = font_header = font_body = font_tiny = font_badge = ImageFont.load_default()
        
    # Header Banner
    draw.rectangle([(0, 0), (W, 90)], fill=(18, 16, 46, 255))
    draw.line([(0, 90), (W, 90)], fill=(62, 193, 255, 120), width=2)
    
    draw.text((36, 18), "STAGE 1 KEY ART REVIEW: ITEM & CARD ICON REVAMP", fill=(255, 255, 255), font=font_title)
    draw.text((36, 52), "32×32 Native Pixel Art · Authentic Deep-Sea Props · Binary Alpha · Contrast Silhouettes · 6 New + 3 Benchmark", fill=(180, 190, 220), font=font_sub)
    
    card_w = 384
    card_h = 430
    margin_x = 32
    margin_y = 110
    gap_x = 28
    gap_y = 25
    
    for idx, (item_id, name, tier, element, concept, r, c, is_new) in enumerate(ITEMS):
        data = extracted[item_id]
        icon = data["icon"]
        sil = data["sil"]
        
        col = idx % 3
        row = idx // 3
        cx = margin_x + col * (card_w + gap_x)
        cy = margin_y + row * (card_h + gap_y)
        
        tier_color = TIER_COLORS.get(tier, "#FFFFFF")
        elem_color = ELEMENT_COLORS.get(element, "#FFFFFF")
        
        # Card container
        draw.rectangle([(cx, cy), (cx + card_w, cy + card_h)], fill=(19, 17, 43, 255), outline=(42, 38, 75, 255), width=2)
        
        # Header banner inside card
        draw.rectangle([(cx, cy), (cx + card_w, cy + 44)], fill=(27, 24, 60, 255))
        draw.line([(cx, cy + 44), (cx + card_w, cy + 44)], fill=tier_color, width=2)
        
        # Item Name & ID
        draw.text((cx + 14, cy + 12), name, fill=(255, 255, 255), font=font_header)
        draw.text((cx + 14, cy + 28), f"ID: {item_id}", fill=(139, 130, 181), font=font_tiny)
        
        # Tier badge
        badge_w = 75
        bx = cx + card_w - badge_w - 14
        by = cy + 10
        draw.rectangle([(bx, by), (bx + badge_w, by + 22)], fill=(11, 10, 31, 255), outline=tier_color, width=1)
        draw.text((bx + 10, by + 4), tier.upper(), fill=tier_color, font=font_badge)
        
        # Synergy/Element tag
        draw.text((cx + 14, cy + 54), f"Synergy: {element}", fill=elem_color, font=font_tiny)
        
        # --- Previews Area ---
        # 1. 3x Card Scale Preview (96x96 inside Claude Card Tile)
        tile_x = cx + 18
        tile_y = cy + 76
        tile_size = 108
        draw.rectangle([(tile_x, tile_y), (tile_x + tile_size, tile_y + tile_size)], fill=(14, 13, 33, 255), outline=tier_color, width=2)
        
        # Subtle tier corner pips (Claude's lab.js style)
        draw.rectangle([(tile_x + 3, tile_y + 3), (tile_x + 6, tile_y + 6)], fill=tier_color)
        draw.rectangle([(tile_x + tile_size - 6, tile_y + 3), (tile_x + tile_size - 3, tile_y + 6)], fill=tier_color)
        draw.rectangle([(tile_x + 3, tile_y + tile_size - 6), (tile_x + 6, tile_y + tile_size - 3)], fill=tier_color)
        draw.rectangle([(tile_x + tile_size - 6, tile_y + tile_size - 6), (tile_x + tile_size - 3, tile_y + tile_size - 3)], fill=tier_color)
        
        scaled_card = icon.resize((96, 96), Image.NEAREST)
        poster.paste(scaled_card, (tile_x + 6, tile_y + 6), scaled_card)
        draw.text((tile_x + 12, tile_y + tile_size + 4), "3× Card Reel (96px)", fill=(160, 160, 190), font=font_tiny)
        
        # 2. 1x Native Canvas Preview (32x32)
        nat_x = cx + 154
        nat_y = cy + 86
        draw.rectangle([(nat_x - 6, nat_y - 6), (nat_x + 38, nat_y + 38)], fill=(14, 13, 33, 255), outline=(50, 46, 85, 255))
        poster.paste(icon, (nat_x, nat_y), icon)
        draw.text((nat_x + 50, nat_y + 4), "1× Native", fill=(255, 255, 255), font=font_tiny)
        draw.text((nat_x + 50, nat_y + 18), "32×32 Pixel Canvas", fill=(130, 130, 160), font=font_tiny)
        
        # 3. Silhouette Validation
        sil_x = cx + 154
        sil_y = cy + 142
        draw.rectangle([(sil_x - 6, sil_y - 6), (sil_x + 38, sil_y + 38)], fill=(235, 235, 245, 255), outline=(50, 46, 85, 255))
        poster.paste(sil, (sil_x, sil_y), sil)
        draw.text((sil_x + 50, sil_y + 4), "Silhouette Test", fill=(255, 255, 255), font=font_tiny)
        draw.text((sil_x + 50, sil_y + 18), "High-Contrast Read", fill=(130, 130, 160), font=font_tiny)
        
        # 4. Old Sprite vs New Status Comparison
        comp_y = cy + 218
        draw.line([(cx + 14, comp_y), (cx + card_w - 14, comp_y)], fill=(35, 32, 65, 255), width=1)
        
        old_icon_path = os.path.join(ICONS_DIR, f"{item_id}.png")
        if not is_new and os.path.exists(old_icon_path):
            old_im = Image.open(old_icon_path).convert("RGBA")
            old_x = cx + 18
            old_y = comp_y + 12
            draw.rectangle([(old_x - 3, old_y - 3), (old_x + 35, old_y + 35)], fill=(14, 13, 33, 255), outline=(60, 55, 90, 255))
            # Paste centered in 32x32
            if old_im.size != (32, 32):
                old_scaled = old_im.resize((32, 32), Image.NEAREST)
                poster.paste(old_scaled, (old_x, old_y), old_scaled)
            else:
                poster.paste(old_im, (old_x, old_y), old_im)
            draw.text((old_x + 44, old_y + 2), "PREVIOUS ICON (24px/flat)", fill=(220, 160, 160), font=font_tiny)
            draw.text((old_x + 44, old_y + 18), "Overhauled to tangible prop", fill=(130, 130, 160), font=font_tiny)
        else:
            old_x = cx + 18
            old_y = comp_y + 12
            draw.rectangle([(old_x - 3, old_y - 3), (old_x + 35, old_y + 35)], fill=(28, 22, 50, 255), outline=(100, 70, 160, 255))
            draw.text((old_x + 4, old_y + 8), "NEW", fill=(62, 193, 255), font=font_badge)
            draw.text((old_x + 44, old_y + 2), "NEW CLAUDE ITEM", fill=(62, 193, 255), font=font_tiny)
            draw.text((old_x + 44, old_y + 18), "Replaces 2-letter emoji placeholder", fill=(160, 180, 210), font=font_tiny)
            
        # 5. Art Concept & Description
        desc_y = comp_y + 56
        draw.rectangle([(cx + 14, desc_y), (cx + card_w - 14, cy + card_h - 14)], fill=(14, 13, 33, 255), outline=(30, 28, 55, 255))
        draw.text((cx + 22, desc_y + 8), "PROP CONCEPT & DETAILS:", fill=(180, 180, 210), font=font_tiny)
        
        # Word wrap concept text
        words = concept.split(" ")
        lines = []
        cur_line = ""
        for w in words:
            test_line = cur_line + (" " if cur_line else "") + w
            if len(test_line) > 42:
                lines.append(cur_line)
                cur_line = w
            else:
                cur_line = test_line
        if cur_line:
            lines.append(cur_line)
            
        for i, l in enumerate(lines[:4]):
            draw.text((cx + 22, desc_y + 26 + i * 16), l, fill=(230, 230, 240), font=font_body)
            
    # Save output poster
    poster.save(SHOWCASE_PATH)
    shutil.copy2(SHOWCASE_PATH, ARTIFACT_SHOWCASE_PATH)
    print(f"Showcase saved to:\n- {SHOWCASE_PATH}\n- {ARTIFACT_SHOWCASE_PATH}")

def main():
    extracted = clean_and_extract()
    build_showcase(extracted)
    print("Stage 1 build complete!")

if __name__ == "__main__":
    main()
