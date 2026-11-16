#!/usr/bin/env python3
"""
tools/deploy_flavor_pass.py
Extracts and deploys the high-flavor item revamps:
- daisy-zapper (High-voltage electrical arcs & glow)
- boing-bullets (Unmistakable coiled spring with boxing glove / bouncy warhead)
- desperado-dose (Brass & crimson adrenaline revolver cylinder / vintage flask)
- skid-marks (Dynamic side-profile boot sliding with flame tread & friction sparks)
- quake-boots (Heavy industrial pneumatic pile-driver stomper with seismic shockwaves)
Generates a side-by-side Before/After comparison showcase for Mathew.
"""

import os
import sys
import json
import shutil
from PIL import Image, ImageDraw, ImageFont

REPO_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
ARTIFACTS_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074"
ICONS_DIR = os.path.join(REPO_ROOT, "assets", "icons")
MANIFEST_PATH = os.path.join(REPO_ROOT, "assets", "manifest.json")
COMPARISON_POSTER = os.path.join(REPO_ROOT, "assets", "item_review", "flavor_pass_comparison.png")
ARTIFACT_POSTER = os.path.join(ARTIFACTS_DIR, "flavor_pass_comparison.png")

FLAVOR_TARGETS = [
    # (id, name, tier, element, concept_new, r, c, note)
    ("daisy-zapper", "Daisy Zapper", "Common", "Nanites", "Tesla mechanical flower shooting vivid violet lightning arcs & crackling sparks", 0, 0, "High-voltage electricity & vivid energy"),
    ("boing-bullets", "Boing Bullets", "Common", "Kinetic", "Comical coiled cartoon spring with a red-and-white bouncing boxing glove head", 0, 1, "Unmistakable 'BOING' shape, breaks dart silhouette"),
    ("desperado-dose", "Desperado Dose", "Common", "Kinetic", "Chunky brass Western revolver cylinder injector with glowing crimson adrenaline serum", 1, 0, "Revolver cylinder shape breaks needle silhouette"),
    ("skid-marks", "Skid Marks", "Common", "Plasma", "Dynamic side-profile boot sliding fast, trailing flaming rubber tire skid & friction sparks", 1, 2, "Dynamic action slide instead of flat sole"),
    ("quake-boots", "Quake Boots", "Rare", "Kinetic", "Heavy industrial safety-orange pneumatic pile-driver stomper with golden seismic shockwaves", 2, 0, "Industrial pile-driver rig, distinct from Barnacle Boots"),
]

def clean_cell(sheet, r, c, rows=3, cols=3):
    sw, sh = sheet.size
    cw, ch = sw // cols, sh // rows
    box = (c * cw, r * ch, (c + 1) * cw, (r + 1) * ch)
    cell = sheet.crop(box).convert("RGBA")
    pix = cell.load()
    w, h = cell.size
    
    # Chroma key pure magenta (#FF00FF)
    for y in range(h):
        for x in range(w):
            red, grn, blu, a = pix[x, y]
            if (red > 175 and blu > 175 and grn < 85) or ((red + blu) > 340 and grn < 105):
                pix[x, y] = (0, 0, 0, 0)
                
    bbox = cell.getbbox()
    if not bbox:
        return Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    cropped = cell.crop(bbox)
    
    cw_crop, ch_crop = cropped.size
    target_dim = 26
    scale = min(target_dim / cw_crop, target_dim / ch_crop)
    tw = max(1, int(round(cw_crop * scale)))
    th = max(1, int(round(ch_crop * scale)))
    
    scaled = cropped.resize((tw, th), Image.LANCZOS)
    spix = scaled.load()
    
    for y in range(th):
        for x in range(tw):
            red, grn, blu, a = spix[x, y]
            if a < 128:
                spix[x, y] = (0, 0, 0, 0)
            else:
                spix[x, y] = (red, grn, blu, 255)
                
    canvas = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    ox = (32 - tw) // 2
    oy = (32 - th) // 2
    canvas.paste(scaled, (ox, oy), scaled)
    return canvas

def deploy_flavor_pass(sheet_path):
    sheet = Image.open(sheet_path).convert("RGB")
    print(f"Loaded flavor pass sheet: {sheet_path} ({sheet.size})")
    
    # Backup current icons for comparison
    old_icons = {}
    for item_id, name, tier, element, concept, r, c, note in FLAVOR_TARGETS:
        old_path = os.path.join(ICONS_DIR, f"icon_{item_id}.png")
        if os.path.exists(old_path):
            old_icons[item_id] = Image.open(old_path).convert("RGBA")
            
    # Also load barnacle boots for comparison with quake boots
    barnacle_im = Image.open(os.path.join(ICONS_DIR, "icon_barnacle-boots.png")).convert("RGBA")
    
    new_icons = {}
    with open(MANIFEST_PATH) as f:
        manifest = json.load(f)
        
    for item_id, name, tier, element, concept, r, c, note in FLAVOR_TARGETS:
        new_icon = clean_cell(sheet, r, c)
        new_icons[item_id] = new_icon
        
        # Save to production
        dst = os.path.join(ICONS_DIR, f"icon_{item_id}.png")
        new_icon.save(dst)
        
        # Ensure manifest is registered at 32x32
        key = f"icons/icon_{item_id}.png"
        manifest["sprites"][key] = {
            "file": f"icons/icon_{item_id}.png",
            "name": f"{name} Icon",
            "frameW": 32,
            "frameH": 32,
            "frames": 1,
            "anchor": [16, 16]
        }
        print(f"Updated production icon: {key}")
        
    with open(MANIFEST_PATH, "w") as f:
        json.dump(manifest, f, indent=2)
        
    # Build comparison poster
    build_comparison_poster(old_icons, new_icons, barnacle_im)
    print("Flavor pass deployment complete!")

def build_comparison_poster(old_icons, new_icons, barnacle_im):
    W, H = 1000, 920
    poster = Image.new("RGBA", (W, H), (11, 10, 31, 255))
    draw = ImageDraw.Draw(poster)
    
    try:
        font_title = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", 24)
        font_sub = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial.ttf", 14)
        font_head = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", 16)
        font_body = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial.ttf", 12)
        font_tiny = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", 10)
    except:
        font_title = font_sub = font_head = font_body = font_tiny = ImageFont.load_default()
        
    # Header
    draw.rectangle([(0, 0), (W, 85)], fill=(18, 16, 46, 255))
    draw.line([(0, 85), (W, 85)], fill=(62, 193, 255, 120), width=2)
    draw.text((28, 16), "HIGH-FLAVOR ITEM RE-DESIGN · SIDE-BY-SIDE COMPARISON", fill=(255, 255, 255), font=font_title)
    draw.text((28, 48), "Addressing Mathew's feedback: High-voltage electricity, bouncy shapes, unique silhouettes, industrial pile-driver", fill=(180, 190, 220), font=font_sub)
    
    row_h = 150
    start_y = 100
    
    for i, (item_id, name, tier, element, concept, r, c, note) in enumerate(FLAVOR_TARGETS):
        y = start_y + i * (row_h + 10)
        
        # Row card
        draw.rectangle([(24, y), (W - 24, y + row_h)], fill=(17, 15, 38, 255), outline=(36, 32, 65, 255))
        
        # Title & Info
        draw.text((40, y + 12), name, fill=(255, 255, 255), font=font_head)
        draw.text((40, y + 32), f"Tier: {tier}  ·  Synergy: {element}", fill=(139, 130, 181), font=font_tiny)
        draw.text((40, y + 50), f"Mathew's Direction: {note}", fill=(62, 193, 255), font=font_tiny)
        draw.text((40, y + 66), f"New Prop Concept: {concept}", fill=(200, 205, 220), font=font_body)
        
        if item_id == "quake-boots":
            draw.text((40, y + 92), "vs Barnacle Boots: High-tech safety-orange pile-driver vs dark jagged organic coral", fill=(255, 180, 60), font=font_tiny)
            
        # Comparison slots:
        # Slot 1: Previous Version (1x and 3x)
        prev_x = 520
        draw.text((prev_x, y + 10), "PREVIOUS VERSION", fill=(160, 150, 180), font=font_tiny)
        draw.rectangle([(prev_x, y + 28), (prev_x + 76, y + 28 + 76)], fill=(12, 11, 28, 255), outline=(60, 50, 80, 255))
        if item_id in old_icons:
            old_im = old_icons[item_id]
            old_3x = old_im.resize((68, 68), Image.NEAREST)
            poster.paste(old_3x, (prev_x + 4, y + 32), old_3x)
            poster.paste(old_im, (prev_x + 84, y + 48), old_im)
            draw.text((prev_x + 84, y + 84), "1×", fill=(120, 120, 150), font=font_tiny)
            
        # Arrow
        arrow_x = 650
        draw.text((arrow_x, y + 54), "➔", fill=(62, 193, 255), font=font_head)
        
        # Slot 2: New High-Flavor Version (3x, 1x, Silhouette)
        new_x = 690
        draw.text((new_x, y + 10), "NEW HIGH-FLAVOR DESIGN", fill=(91, 227, 138), font=font_tiny)
        draw.rectangle([(new_x, y + 28), (new_x + 76, y + 28 + 76)], fill=(12, 11, 28, 255), outline=(91, 227, 138, 255), width=2)
        if item_id in new_icons:
            new_im = new_icons[item_id]
            new_3x = new_im.resize((68, 68), Image.NEAREST)
            poster.paste(new_3x, (new_x + 4, y + 32), new_3x)
            poster.paste(new_im, (new_x + 84, y + 34), new_im)
            draw.text((new_x + 84, y + 68), "1×", fill=(120, 120, 150), font=font_tiny)
            
            # Silhouette
            sil_x = new_x + 124
            draw.rectangle([(sil_x - 2, y + 32), (sil_x + 34, y + 68)], fill=(230, 230, 240, 255))
            sil = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
            for sy in range(32):
                for sx in range(32):
                    if new_im.getpixel((sx, sy))[3] > 0:
                        sil.putpixel((sx, sy), (7, 6, 15, 255))
            poster.paste(sil, (sil_x, y + 34), sil)
            draw.text((sil_x, y + 72), "Silhouette", fill=(150, 150, 180), font=font_tiny)
            
        # For Quake Boots, also show Barnacle Boots next to it for distinction check
        if item_id == "quake-boots" and barnacle_im:
            bar_x = new_x + 185
            draw.text((bar_x, y + 10), "BARNACLE (CONTRAST)", fill=(232, 163, 174), font=font_tiny)
            draw.rectangle([(bar_x, y + 28), (bar_x + 50, y + 28 + 50)], fill=(12, 11, 28, 255), outline=(100, 70, 90, 255))
            bar_scaled = barnacle_im.resize((44, 44), Image.NEAREST)
            poster.paste(bar_scaled, (bar_x + 3, y + 31), bar_scaled)
            draw.text((bar_x, y + 82), "Organic Razor", fill=(160, 130, 140), font=font_tiny)
            
    poster.save(COMPARISON_POSTER)
    shutil.copy2(COMPARISON_POSTER, ARTIFACT_POSTER)
    print(f"Comparison poster saved:\n- {COMPARISON_POSTER}\n- {ARTIFACT_POSTER}")

print("deploy_flavor_pass script ready.")
