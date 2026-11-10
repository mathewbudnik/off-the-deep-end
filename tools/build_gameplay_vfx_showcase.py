#!/usr/bin/env python3
"""
tools/build_gameplay_vfx_showcase.py
Generates a comprehensive pixel art review showcase of the in-world combat VFX suite.
"""

import os
from PIL import Image, ImageDraw, ImageFont

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_ASSETS = os.path.join(SCRIPT_DIR, "..", "assets")
OUT_PATH = os.path.join(ROOT_ASSETS, "item_review", "gameplay_vfx_showcase.png")

# Layout parameters
SCALE = 2  # 2x nearest-neighbor pixel scale for crisp viewing
BG_COLOR = (11, 10, 25, 255)
PANEL_BG = (18, 17, 38, 255)
PANEL_BORDER = (47, 43, 107, 255)
TEXT_COLOR = (217, 255, 243, 255)
TEXT_SUB = (160, 175, 195, 255)
ACCENT_MINT = (124, 245, 208, 255)
ACCENT_ORANGE = (255, 138, 26, 255)
ACCENT_VIOLET = (192, 107, 255, 255)

ITEMS = [
    {
        "category": "SHOT SHAPERS & IMPACTS",
        "color": ACCENT_VIOLET,
        "entries": [
            {
                "name": "Daisy Zapper - Nanite Discharge Arc",
                "sub": "Chain lightning jump strip (48x32, 4 frames @ 15 fps)",
                "file": "fx/fx_daisy_zapper.png",
                "fw": 48, "fh": 32, "n": 4
            },
            {
                "name": "Daisy Zapper - Ion Impact Pop",
                "sub": "Electric starburst pop on chained targets (32x32, 4 frames @ 18 fps)",
                "file": "fx/fx_zapper_impact.png",
                "fw": 32, "fh": 32, "n": 4
            },
            {
                "name": "Needle Nose - Sabot Penetrator Dart",
                "sub": "Armor-piercing dart with cavitation streak (28x8, 2 frames @ 16 fps)",
                "file": "hero/shot_pierce.png",
                "fw": 28, "fh": 8, "n": 2
            },
            {
                "name": "Needle Nose - Punch-Through Shockwave",
                "sub": "Exit shockwave with flying armor spalls (32x32, 4 frames @ 20 fps)",
                "file": "fx/fx_pierce_burst.png",
                "fw": 32, "fh": 32, "n": 4
            },
            {
                "name": "Boing Bullets - Wall Ricochet Burst",
                "sub": "Kinetic compression ring & rebound sparks (32x32, 4 frames @ 20 fps)",
                "file": "fx/fx_boing_bounce.png",
                "fw": 32, "fh": 32, "n": 4
            },
        ]
    },
    {
        "category": "ENEMY STATUS OVERLAYS & TRIGGER SHATTERS",
        "color": ACCENT_ORANGE,
        "entries": [
            {
                "name": "Smoldering Spit - Status Burn Plasma Flames",
                "sub": "Licking 3-tongued plasma fire & rising embers (32x32, 6 frames @ 12 fps looping)",
                "file": "fx/fx_status_burn.png",
                "fw": 32, "fh": 32, "n": 6
            },
            {
                "name": "Frostbite Fang - Status Cryo Hoarfrost",
                "sub": "Sharp geometric rime crystal encrustation (32x32, 4 frames @ 8 fps looping)",
                "file": "fx/fx_status_freeze.png",
                "fw": 32, "fh": 32, "n": 4
            },
            {
                "name": "Frostbite Fang - Cryo Frost Shatter Blowout",
                "sub": "Cataclysmic 8-shard detonation on frozen foe kill (48x48, 6 frames @ 14 fps)",
                "file": "fx/fx_frost_shatter.png",
                "fw": 48, "fh": 48, "n": 6
            },
            {
                "name": "Barnacle Boots / Rusty Hook - Status Rupture Tear",
                "sub": "Pulsating arterial fissure crack & bleed droplets (32x32, 4 frames @ 10 fps looping)",
                "file": "fx/fx_status_rupture.png",
                "fw": 32, "fh": 32, "n": 4
            },
            {
                "name": "Barnacle Boots - Metallic Scrape Slash",
                "sub": "Rupture slash trail along dash vector (48x48, 4 frames @ 15 fps)",
                "file": "fx/fx_barnacle_scrape.png",
                "fw": 48, "fh": 48, "n": 4
            },
            {
                "name": "Toxic Drool - Bubbling Radioactive Acid Pool",
                "sub": "Viscous green isotope puddle on deck (48x48, 6 frames @ 10 fps)",
                "file": "fx/fx_toxic_drool.png",
                "fw": 48, "fh": 48, "n": 6
            },
        ]
    },
    {
        "category": "EXPLOSIONS, SIPHONS & AURAS",
        "color": ACCENT_MINT,
        "entries": [
            {
                "name": "Pocket Boom - Shrapnel Detonation",
                "sub": "Roiling plasma fireball & flying iron shrapnel (64x64, 6 frames @ 12 fps)",
                "file": "fx/fx_pocket_boom.png",
                "fw": 64, "fh": 64, "n": 6
            },
            {
                "name": "Meltdown Core - Supercritical Detonation",
                "sub": "Emerald ionization wave & toxic radiation haze (64x64, 6 frames @ 12 fps)",
                "file": "fx/fx_meltdown_burst.png",
                "fw": 64, "fh": 64, "n": 6
            },
            {
                "name": "Fountain Fangs - Vitality Siphon Spirit",
                "sub": "Swirling ruby arterial spirit orb arcing to player (32x32, 6 frames @ 14 fps looping)",
                "file": "fx/fx_blood_siphon.png",
                "fw": 32, "fh": 32, "n": 6
            },
            {
                "name": "Bloodlust Meter - Berserker Pulse Aura",
                "sub": "Expanding crescent thorn corona at high kill streaks (64x64, 4 frames @ 12 fps looping)",
                "file": "fx/fx_bloodlust_aura.png",
                "fw": 64, "fh": 64, "n": 4
            },
            {
                "name": "Glass Cannon Heart - Crystal Diamond Shimmer",
                "sub": "Rotating diamond lens glints active at 100% health (48x48, 4 frames @ 8 fps looping)",
                "file": "fx/fx_glass_shimmer.png",
                "fw": 48, "fh": 48, "n": 4
            },
            {
                "name": "Quake Boots - Concussive Slam Shockwave",
                "sub": "Heavy hydraulic ground slam impact ring (96x96, 6 frames @ 12 fps)",
                "file": "fx/fx_quake_slam.png",
                "fw": 96, "fh": 96, "n": 6
            },
        ]
    }
]

def main():
    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    
    # Calculate dimensions
    canvas_w = 980
    pad_x = 24
    curr_y = 30
    
    # Pre-calculate height
    total_h = 100
    for group in ITEMS:
        total_h += 44
        for item in group["entries"]:
            item_h = max(item["fh"] * SCALE + 36, 76)
            total_h += item_h + 16
        total_h += 20
        
    canvas = Image.new("RGBA", (canvas_w, total_h), BG_COLOR)
    draw = ImageDraw.Draw(canvas)
    
    # Header Banner
    draw.rectangle([pad_x, 18, canvas_w - pad_x, 74], fill=PANEL_BG, outline=PANEL_BORDER, width=2)
    draw.text((pad_x + 16, 26), "DAILY LAB // IN-WORLD COMBAT VFX SUITE", fill=ACCENT_MINT)
    draw.text((pad_x + 16, 48), "16-Bit Gameplay & Movement Modifying Visual Effects // 24-Color Cassette-Futurist Palette // 100% Binary Alpha", fill=TEXT_SUB)
    
    curr_y = 96
    
    for group in ITEMS:
        # Category header
        draw.rectangle([pad_x, curr_y, canvas_w - pad_x, curr_y + 32], fill=(28, 25, 55, 255), outline=group["color"], width=1)
        draw.text((pad_x + 14, curr_y + 8), f"▶ {group['category']}", fill=group["color"])
        curr_y += 44
        
        for item in group["entries"]:
            path = os.path.join(ROOT_ASSETS, item["file"])
            if not os.path.exists(path):
                print(f"Warning: {path} not found")
                continue
                
            sheet = Image.open(path).convert("RGBA")
            fw, fh, n = item["fw"], item["fh"], item["n"]
            
            panel_h = max(fh * SCALE + 36, 76)
            draw.rectangle([pad_x, curr_y, canvas_w - pad_x, curr_y + panel_h], fill=PANEL_BG, outline=PANEL_BORDER, width=1)
            
            # Label
            draw.text((pad_x + 14, curr_y + 10), item["name"], fill=TEXT_COLOR)
            draw.text((pad_x + 14, curr_y + 28), item["sub"], fill=TEXT_SUB)
            
            # Draw animation frames side by side
            strip_y = curr_y + 44 if panel_h > 80 else curr_y + 12
            strip_start_x = pad_x + 360
            
            for i in range(n):
                src_x = i * fw
                frame = sheet.crop((src_x, 0, src_x + fw, fh))
                scaled_frame = frame.resize((fw * SCALE, fh * SCALE), Image.NEAREST)
                
                # Checkered backdrop for alpha visibility
                fx_pos = strip_start_x + i * (fw * SCALE + 10)
                fy_pos = curr_y + (panel_h - fh * SCALE) // 2
                
                # Draw dark frame slot
                draw.rectangle([fx_pos - 2, fy_pos - 2, fx_pos + fw * SCALE + 1, fy_pos + fh * SCALE + 1], fill=(10, 9, 20, 255), outline=(40, 36, 75, 255))
                canvas.paste(scaled_frame, (fx_pos, fy_pos), scaled_frame)
                
                # Frame number tag
                draw.text((fx_pos + 2, fy_pos + fh * SCALE + 3), f"f{i+1}", fill=(97, 110, 138, 255))
                
            curr_y += panel_h + 12
            
        curr_y += 18
        
    canvas.save(OUT_PATH, "PNG")
    print(f"Showcase generated at: {OUT_PATH} ({canvas.size[0]}x{canvas.size[1]})")

if __name__ == "__main__":
    main()
