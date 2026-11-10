#!/usr/bin/env python3
"""
tools/build_gameplay_vfx_showcase.py
Generates a comprehensive pixel art review showcase of the in-world combat VFX suite (Batches 1 & 2).
"""

import os
from PIL import Image, ImageDraw

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_ASSETS = os.path.join(SCRIPT_DIR, "..", "assets")
OUT_PATH = os.path.join(ROOT_ASSETS, "item_review", "gameplay_vfx_showcase.png")

# Layout parameters
BG_COLOR = (11, 10, 25, 255)
PANEL_BG = (18, 17, 38, 255)
PANEL_BORDER = (47, 43, 107, 255)
TEXT_COLOR = (217, 255, 243, 255)
TEXT_SUB = (160, 175, 195, 255)
ACCENT_MINT = (124, 245, 208, 255)
ACCENT_ORANGE = (255, 138, 26, 255)
ACCENT_VIOLET = (192, 107, 255, 255)
ACCENT_GOLD = (255, 224, 58, 255)

ITEMS = [
    {
        "category": "BATCH 1: SHOT SHAPERS & IMPACT BURSTS",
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
        "category": "BATCH 1: STATUS OVERLAYS, AURAS & DETONATIONS",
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
        ]
    },
    {
        "category": "BATCH 2: PRISMATIC SPLITTERS, CRITS & MOBILITY JET",
        "color": ACCENT_MINT,
        "entries": [
            {
                "name": "Prism Splitter - Crystal Child Shard",
                "sub": "High-velocity crystal shard split projectile (16x8, 2 frames @ 14 fps)",
                "file": "hero/shot_shard.png",
                "fw": 16, "fh": 8, "n": 2
            },
            {
                "name": "Prism Splitter - Fracture Detonation",
                "sub": "Prism impact fracture burst & crystal shrapnel (32x32, 4 frames @ 20 fps)",
                "file": "fx/fx_prism_split.png",
                "fw": 32, "fh": 32, "n": 4
            },
            {
                "name": "Lucky Tooth - Golden Crit Clover Flare",
                "sub": "Gleaming lucky 4-leaf clover crit starburst (32x32, 4 frames @ 16 fps)",
                "file": "fx/fx_lucky_tooth_flare.png",
                "fw": 32, "fh": 32, "n": 4
            },
            {
                "name": "Chain Gang Grin - Multi-Arc Storm Nexus",
                "sub": "Triple nanite storm discharge nexus (48x48, 4 frames @ 16 fps)",
                "file": "fx/fx_chain_gang_surge.png",
                "fw": 48, "fh": 48, "n": 4
            },
            {
                "name": "Cheetah Glands / Fizzy Legs - Hydro Cavitation Jet",
                "sub": "Dual hydro turbine bubbles & wake streak on dash (48x32, 4 frames @ 18 fps)",
                "file": "fx/fx_hydro_cavitation.png",
                "fw": 48, "fh": 32, "n": 4
            },
        ]
    },
    {
        "category": "BATCH 2: COLOSSAL BLASTS, SHOCKWAVES & BIOMETRICS",
        "color": ACCENT_GOLD,
        "entries": [
            {
                "name": "Volcano Burp - Colossal Magma Explosion",
                "sub": "Cataclysmic magma fireball & volcanic basalt bombs (96x96, 6 frames @ 12 fps)",
                "file": "fx/fx_volcano_burp.png",
                "fw": 96, "fh": 96, "n": 6
            },
            {
                "name": "Phase Stomp - Grand Warp Shockwave",
                "sub": "Titanic reality-distortion wave & spatial compression ring (112x112, 6 frames @ 12 fps)",
                "file": "fx/fx_phase_stomp.png",
                "fw": 112, "fh": 112, "n": 6
            },
            {
                "name": "Revenge Pinata - Confetti Shrapnel Blast",
                "sub": "Carnival candy shrapnel & festive shockwave (64x64, 5 frames @ 15 fps)",
                "file": "fx/fx_pinata_burst.png",
                "fw": 64, "fh": 64, "n": 5
            },
            {
                "name": "Plague Pustule - Contagion Spore Cloud",
                "sub": "Swarming toxic spore miasma on kill meter transfer (48x48, 5 frames @ 14 fps)",
                "file": "fx/fx_spore_contagion.png",
                "fw": 48, "fh": 48, "n": 5
            },
            {
                "name": "Beefcake Gland - Bubble Rupture Pop",
                "sub": "Protective biomechanical shield rupture & water droplet splash (48x48, 4 frames @ 16 fps)",
                "file": "fx/fx_shield_pop.png",
                "fw": 48, "fh": 48, "n": 4
            },
            {
                "name": "Desperado Dose / Last Gasp - Biometric Surge Corona",
                "sub": "Low-HP adrenaline overdrive biometric aura (48x48, 4 frames @ 12 fps looping)",
                "file": "fx/fx_desperado_surge.png",
                "fw": 48, "fh": 48, "n": 4
            },
        ]
    },
    {
        "category": "BATCH 3: MOVEMENT ITEM SUITE & ADVANCED COMBAT VFX",
        "color": (124, 245, 208, 255),
        "entries": [
            {
                "name": "Barnacle Orbit - Armored Crustacean Projectile",
                "sub": "Calcified 5-plate acorn barnacle spinning in orbit (24x24, 4 frames @ 10 fps)",
                "file": "fx/fx_barnacle_orbit.png",
                "fw": 24, "fh": 24, "n": 4
            },
            {
                "name": "Slip Wake - Stinging Hydrodynamic Slipstream",
                "sub": "Swirling cavitation wake with venomous stinging nematocysts (32x32, 4 frames @ 12 fps)",
                "file": "fx/fx_slip_wake.png",
                "fw": 32, "fh": 32, "n": 4
            },
            {
                "name": "Scald Aura - Superheated Hydrothermal Vent Ring",
                "sub": "Convective boiling vent ring with surging steam plumes (80x80, 6 frames @ 12 fps)",
                "file": "fx/fx_scald_aura.png",
                "fw": 80, "fh": 80, "n": 6
            },
            {
                "name": "Popped Rivets - High-Velocity Hull Shrapnel",
                "sub": "Industrial sheared bolts with incandescent friction streaks (24x24, 4 frames @ 14 fps)",
                "file": "fx/fx_popped_rivets.png",
                "fw": 24, "fh": 24, "n": 4
            },
            {
                "name": "Deadeye Stance - Cassette HUD Targeting Reticle",
                "sub": "Cassette-futurist CRT HUD brackets & lock-on crosshairs (32x32, 4 frames @ 10 fps)",
                "file": "fx/fx_deadeye_reticle.png",
                "fw": 32, "fh": 32, "n": 4
            },
            {
                "name": "Fizzy Legs - Effervescent Bubble Burst",
                "sub": "Hydrodynamic electrolyte bubble pop on dash recharge (32x32, 4 frames @ 12 fps)",
                "file": "fx/fx_fizzy_burst.png",
                "fw": 32, "fh": 32, "n": 4
            },
        ]
    },
    {
        "category": "BATCH 4: MISSING ITEMS IN-GAME COMBAT SUITE & APPLIED ASSETS",
        "color": (255, 64, 88, 255),
        "entries": [
            {
                "name": "Rusty Hook - Barbed Harpoon Dart",
                "sub": "Heavy rusted-iron harpoon dart with jagged flukes & arterial wake (24x10, 2 frames @ 16 fps)",
                "file": "hero/shot_hook.png",
                "fw": 24, "fh": 10, "n": 2
            },
            {
                "name": "Rusty Hook - Arterial Rupture Laceration Strike",
                "sub": "Twin kinetic hook gouges tearing flesh with arterial spalls (32x32, 4 frames @ 18 fps)",
                "file": "fx/fx_hook_impact.png",
                "fw": 32, "fh": 32, "n": 4
            },
            {
                "name": "Toxic Drool - Viscous Venom Globule Dart",
                "sub": "Bubbling radioactive emerald venom teardrop with viscous droplet wake (18x8, 2 frames @ 14 fps)",
                "file": "hero/shot_drool.png",
                "fw": 18, "fh": 8, "n": 2
            },
            {
                "name": "Toxic Drool - Acidic Caustic Pool",
                "sub": "Spreading boiling pool of caustic digestive acid (48x48, 6 frames @ 10 fps)",
                "file": "fx/fx_toxic_drool.png",
                "fw": 48, "fh": 48, "n": 6
            },
            {
                "name": "Smoldering Spit - Incandescent Fire Dart",
                "sub": "Blazing plasma spitfire bullet with solar corona & trailing embers (20x8, 2 frames @ 16 fps)",
                "file": "hero/shot_spit.png",
                "fw": 20, "fh": 8, "n": 2
            },
            {
                "name": "Smoldering Spit - Incendiary Plasma Splash",
                "sub": "Thermal plasma impact burst with splashing incendiary fire droplets (32x32, 4 frames @ 18 fps)",
                "file": "fx/fx_spit_impact.png",
                "fw": 32, "fh": 32, "n": 4
            },
            {
                "name": "Frostbite Fang - Razor Cryo Icicle Dart",
                "sub": "Faceted crystalline diamond-cut dart with sub-zero vapor trail (20x8, 2 frames @ 14 fps)",
                "file": "hero/shot_frost.png",
                "fw": 20, "fh": 8, "n": 2
            },
            {
                "name": "Frostbite Fang - Crystalline Hoarfrost Shatter",
                "sub": "Radiating razor cryo needle shards bursting radially on hit (32x32, 4 frames @ 18 fps)",
                "file": "fx/fx_frost_impact.png",
                "fw": 32, "fh": 32, "n": 4
            },
            {
                "name": "Boing Bullets - Kinetic Rebounding Slug",
                "sub": "Domed brass sabot projectile with cavitation rebound halo (16x8, 2 frames @ 14 fps)",
                "file": "hero/shot_bounce.png",
                "fw": 16, "fh": 8, "n": 2
            },
            {
                "name": "Barnacle Boots - Scraping Rupture Gash",
                "sub": "Calcified hull-scraping razor barnacle gash tearing through enemies (48x48, 4 frames @ 15 fps)",
                "file": "fx/fx_barnacle_scrape.png",
                "fw": 48, "fh": 48, "n": 4
            },
            {
                "name": "Plague Pustule - Contagion Spore Detonation",
                "sub": "Rupturing pustule cloud violently spreading status to nearby foes (48x48, 6 frames @ 12 fps)",
                "file": "fx/fx_plague_burst.png",
                "fw": 48, "fh": 48, "n": 6
            },
        ]
    }
]

def main():
    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    
    # Calculate dimensions
    canvas_w = 1280
    pad_x = 24
    
    # Pre-calculate height
    total_h = 100
    for group in ITEMS:
        total_h += 48
        for item in group["entries"]:
            scale = 1 if item["fw"] >= 96 else 2
            item_h = max(item["fh"] * scale + 36, 76)
            total_h += item_h + 14
        total_h += 20
        
    canvas = Image.new("RGBA", (canvas_w, total_h), BG_COLOR)
    draw = ImageDraw.Draw(canvas)
    
    # Header Banner
    draw.rectangle([pad_x, 18, canvas_w - pad_x, 74], fill=PANEL_BG, outline=PANEL_BORDER, width=2)
    draw.text((pad_x + 16, 26), "DAILY LAB // IN-WORLD COMBAT VFX MASTER SUITE (BATCHES 1, 2, 3 & 4 COMPLETE)", fill=ACCENT_MINT)
    draw.text((pad_x + 16, 48), "Authentic 16-Bit Gameplay & Movement Combat VFX // 24-Color Cassette-Futurist Palette // 100% Binary Alpha", fill=TEXT_SUB)
    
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
            scale = 1 if fw >= 96 else 2
            
            panel_h = max(fh * scale + 36, 76)
            draw.rectangle([pad_x, curr_y, canvas_w - pad_x, curr_y + panel_h], fill=PANEL_BG, outline=PANEL_BORDER, width=1)
            
            # Label
            draw.text((pad_x + 14, curr_y + 12), item["name"], fill=TEXT_COLOR)
            draw.text((pad_x + 14, curr_y + 32), item["sub"], fill=TEXT_SUB)
            if scale == 1:
                draw.text((pad_x + 14, curr_y + 50), "[Shown at 1x native scale due to large dimensions]", fill=group["color"])
            
            # Draw animation frames side by side
            strip_start_x = pad_x + 400
            
            for i in range(n):
                src_x = i * fw
                frame = sheet.crop((src_x, 0, src_x + fw, fh))
                scaled_frame = frame.resize((fw * scale, fh * scale), Image.NEAREST)
                
                # Checkered backdrop for alpha visibility
                fx_pos = strip_start_x + i * (fw * scale + 12)
                fy_pos = curr_y + (panel_h - fh * scale) // 2
                
                # Draw dark frame slot
                draw.rectangle([fx_pos - 2, fy_pos - 2, fx_pos + fw * scale + 1, fy_pos + fh * scale + 1], fill=(10, 9, 20, 255), outline=(40, 36, 75, 255))
                canvas.paste(scaled_frame, (fx_pos, fy_pos), scaled_frame)
                
                # Frame number tag
                draw.text((fx_pos + 2, fy_pos + fh * scale + 3), f"f{i+1}", fill=(97, 110, 138, 255))
                
            curr_y += panel_h + 12
            
        curr_y += 18
        
    canvas.save(OUT_PATH, "PNG")
    print(f"Master Showcase generated at: {OUT_PATH} ({canvas.size[0]}x{canvas.size[1]})")

if __name__ == "__main__":
    main()
