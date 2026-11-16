#!/usr/bin/env python3
"""
build_octopus_hero.py - Builds the Beloved Octopus Diver Hero Animation Suite for Daily Lab

Extracts the original, charismatic octopus sprites from Off the Deep End (octo_1..4)
and packages them into standard 64x64 animated sheets anchored at [32, 48]:
  - hero_octo_idle.png (4 frames: breath, deadpan blink, exhale)
  - hero_octo_walk.png (4 frames: left scuttle, pass, right scuttle, pass)
  - hero_octo_dash.png (3 frames: lean forward, streamlined thrust, recover)
  - hero_octo_flinch.png (2 frames: flinch recoil, recovery)
Along with exact matching *_slots.png marker sheets for the 6 body equipment slots.
"""

import os
import json
from PIL import Image

SPRITES_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "sprites"))
HERO_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "assets", "hero"))
MANIFEST_PATH = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "assets", "manifest.json"))

# Slot Marker Colors (from assets.js KEYS)
SLOT_HELMET = (255, 0, 0, 255)    # Red [255, 0, 0]
SLOT_ARML   = (0, 255, 0, 255)    # Green [0, 255, 0]
SLOT_ARMR   = (0, 0, 255, 255)    # Blue [0, 0, 255]
SLOT_BACK   = (255, 255, 0, 255)  # Yellow [255, 255, 0]
SLOT_LEGS   = (0, 255, 255, 255)  # Cyan [0, 255, 255]
SLOT_AURA   = (255, 0, 255, 255)  # Magenta [255, 0, 255]

def main():
    os.makedirs(HERO_DIR, exist_ok=True)
    print("Building Octopus Diver Hero suite...")
    
    # Load original sprites
    octo1 = Image.open(os.path.join(SPRITES_DIR, "octo_1.png")).convert("RGBA") # (36, 32) idle
    octo2 = Image.open(os.path.join(SPRITES_DIR, "octo_2.png")).convert("RGBA") # (38, 33) walk
    octo3 = Image.open(os.path.join(SPRITES_DIR, "octo_3.png")).convert("RGBA") # (38, 32) hurt
    octo4 = Image.open(os.path.join(SPRITES_DIR, "octo_4.png")).convert("RGBA") # (65, 48) evolved
    
    # -------------------------------------------------------------
    # 1. IDLE SHEET (4 frames, 64x64 each = 256x64, 4 fps)
    # -------------------------------------------------------------
    idle_sheet = Image.new("RGBA", (256, 64), (0, 0, 0, 0))
    idle_slots = Image.new("RGBA", (256, 64), (0, 0, 0, 0))
    
    # Frame 0: Standard idle (grounded at y=48)
    ox0 = 32 - octo1.width // 2
    oy0 = 48 - octo1.height
    idle_sheet.paste(octo1, (ox0, oy0), octo1)
    
    # Frame 1: Inhale / subtle 1px breath bob up
    idle_sheet.paste(octo1, (ox0, oy0 - 1), octo1)
    
    # Frame 2: Deadpan blink frame (draw shut eyelids over eyes)
    blink_octo = octo1.copy()
    # In octo_1 (36x32), eyes sit around (14..18, 14..16) and (21..25, 14..16)
    b_pix = blink_octo.load()
    # Coral eyelid line
    for ex in range(13, 18):
        b_pix[ex, 14] = (227, 81, 53, 255)
        b_pix[ex, 15] = (183, 63, 59, 255)
    for ex in range(20, 25):
        b_pix[ex, 14] = (227, 81, 53, 255)
        b_pix[ex, 15] = (183, 63, 59, 255)
    idle_sheet.paste(blink_octo, (ox0 + 64 * 2, oy0), blink_octo)
    
    # Frame 3: Settle down
    idle_sheet.paste(octo1, (ox0 + 64 * 3, oy0), octo1)
    
    # Mark slot markers for all 4 idle frames
    for f in range(4):
        bx = f * 64
        by = oy0 - (1 if f == 1 else 0)
        idle_slots.putpixel((bx + 32, by + 12), SLOT_HELMET) # Helmet top
        idle_slots.putpixel((bx + 32, by + 22), SLOT_AURA)   # Aura center
        idle_slots.putpixel((bx + 20, by + 20), SLOT_BACK)   # Tank on back
        idle_slots.putpixel((bx + 18, by + 24), SLOT_ARML)   # Left tentacle
        idle_slots.putpixel((bx + 44, by + 24), SLOT_ARMR)   # Right tentacle (held weapon)
        idle_slots.putpixel((bx + 32, 48), SLOT_LEGS)        # Feet ground anchor
        
    idle_path = os.path.join(HERO_DIR, "hero_octo_idle.png")
    idle_slots_path = os.path.join(HERO_DIR, "hero_octo_idle_slots.png")
    idle_sheet.save(idle_path, "PNG")
    idle_slots.save(idle_slots_path, "PNG")
    print("  [OK] hero_octo_idle.png (256x64, 4 frames)")

    # -------------------------------------------------------------
    # 2. WALK SHEET (4 frames, 64x64 each = 256x64, 10 fps)
    # -------------------------------------------------------------
    walk_sheet = Image.new("RGBA", (256, 64), (0, 0, 0, 0))
    walk_slots = Image.new("RGBA", (256, 64), (0, 0, 0, 0))
    
    ox2 = 32 - octo2.width // 2
    oy2 = 48 - octo2.height
    
    # Frame 0: octo2 forward stride
    walk_sheet.paste(octo2, (ox2, oy2), octo2)
    # Frame 1: octo1 passing pose
    walk_sheet.paste(octo1, (ox0 + 64, oy0 - 1), octo1)
    # Frame 2: octo2 mirrored horizontally (opposite leg scuttle)
    octo2_flip = octo2.transpose(Image.FLIP_LEFT_RIGHT)
    walk_sheet.paste(octo2_flip, (ox2 + 128, oy2), octo2_flip)
    # Frame 3: octo1 grounded
    walk_sheet.paste(octo1, (ox0 + 192, oy0), octo1)
    
    for f in range(4):
        bx = f * 64
        by = oy2 if (f % 2 == 0) else oy0
        walk_slots.putpixel((bx + 32, by + 12), SLOT_HELMET)
        walk_slots.putpixel((bx + 32, by + 22), SLOT_AURA)
        walk_slots.putpixel((bx + 20, by + 20), SLOT_BACK)
        walk_slots.putpixel((bx + 18, by + 24), SLOT_ARML)
        walk_slots.putpixel((bx + 44, by + 24), SLOT_ARMR)
        walk_slots.putpixel((bx + 32, 48), SLOT_LEGS)
        
    walk_path = os.path.join(HERO_DIR, "hero_octo_walk.png")
    walk_slots_path = os.path.join(HERO_DIR, "hero_octo_walk_slots.png")
    walk_sheet.save(walk_path, "PNG")
    walk_slots.save(walk_slots_path, "PNG")
    print("  [OK] hero_octo_walk.png (256x64, 4 frames)")

    # -------------------------------------------------------------
    # 3. DASH SHEET (3 frames, 64x64 each = 192x64, 12 fps)
    # -------------------------------------------------------------
    dash_sheet = Image.new("RGBA", (192, 64), (0, 0, 0, 0))
    dash_slots = Image.new("RGBA", (192, 64), (0, 0, 0, 0))
    
    # Frame 0: octo1 tilted/leaning forward (+3px x, +2px y)
    dash_sheet.paste(octo1, (ox0 + 3, oy0 + 2), octo1)
    # Frame 1: Streamlined burst
    dash_sheet.paste(octo2, (ox2 + 64 + 5, oy2 + 2), octo2)
    # Frame 2: Recovery glide
    dash_sheet.paste(octo1, (ox0 + 128 + 2, oy0), octo1)
    
    for f in range(3):
        bx = f * 64
        dash_slots.putpixel((bx + 34, oy0 + 12), SLOT_HELMET)
        dash_slots.putpixel((bx + 34, oy0 + 22), SLOT_AURA)
        dash_slots.putpixel((bx + 22, oy0 + 20), SLOT_BACK)
        dash_slots.putpixel((bx + 20, oy0 + 24), SLOT_ARML)
        dash_slots.putpixel((bx + 46, oy0 + 24), SLOT_ARMR)
        dash_slots.putpixel((bx + 32, 48), SLOT_LEGS)
        
    dash_path = os.path.join(HERO_DIR, "hero_octo_dash.png")
    dash_slots_path = os.path.join(HERO_DIR, "hero_octo_dash_slots.png")
    dash_sheet.save(dash_path, "PNG")
    dash_slots.save(dash_slots_path, "PNG")
    print("  [OK] hero_octo_dash.png (192x64, 3 frames)")

    # -------------------------------------------------------------
    # 4. FLINCH SHEET (2 frames, 64x64 each = 128x64, 10 fps)
    # -------------------------------------------------------------
    flinch_sheet = Image.new("RGBA", (128, 64), (0, 0, 0, 0))
    flinch_slots = Image.new("RGBA", (128, 64), (0, 0, 0, 0))
    
    ox3 = 32 - octo3.width // 2
    oy3 = 48 - octo3.height
    
    # Frame 0: octo3 recoiling back (-3px x)
    flinch_sheet.paste(octo3, (ox3 - 3, oy3), octo3)
    # Frame 1: octo3 recovering
    flinch_sheet.paste(octo3, (ox3, oy3 + 1), octo3)
    
    for f in range(2):
        bx = f * 64
        flinch_slots.putpixel((bx + 30, oy3 + 12), SLOT_HELMET)
        flinch_slots.putpixel((bx + 30, oy3 + 22), SLOT_AURA)
        flinch_slots.putpixel((bx + 18, oy3 + 20), SLOT_BACK)
        flinch_slots.putpixel((bx + 16, oy3 + 24), SLOT_ARML)
        flinch_slots.putpixel((bx + 42, oy3 + 24), SLOT_ARMR)
        flinch_slots.putpixel((bx + 32, 48), SLOT_LEGS)
        
    flinch_path = os.path.join(HERO_DIR, "hero_octo_flinch.png")
    flinch_slots_path = os.path.join(HERO_DIR, "hero_octo_flinch_slots.png")
    flinch_sheet.save(flinch_path, "PNG")
    flinch_slots.save(flinch_slots_path, "PNG")
    print("  [OK] hero_octo_flinch.png (128x64, 2 frames)")

    # -------------------------------------------------------------
    # Register in manifest.json
    # -------------------------------------------------------------
    with open(MANIFEST_PATH, "r") as f:
        manifest = json.load(f)
        
    manifest["sprites"]["hero/hero_octo_idle.png"] = {
        "file": "hero/hero_octo_idle.png",
        "name": "Octopus Diver Idle",
        "frameW": 64, "frameH": 64, "frames": 4, "fps": 4, "loop": True, "anchor": [32, 48]
    }
    manifest["sprites"]["hero/hero_octo_walk.png"] = {
        "file": "hero/hero_octo_walk.png",
        "name": "Octopus Diver Walk",
        "frameW": 64, "frameH": 64, "frames": 4, "fps": 10, "loop": True, "anchor": [32, 48]
    }
    manifest["sprites"]["hero/hero_octo_dash.png"] = {
        "file": "hero/hero_octo_dash.png",
        "name": "Octopus Diver Dash",
        "frameW": 64, "frameH": 64, "frames": 3, "fps": 12, "loop": False, "anchor": [32, 48]
    }
    manifest["sprites"]["hero/hero_octo_flinch.png"] = {
        "file": "hero/hero_octo_flinch.png",
        "name": "Octopus Diver Flinch",
        "frameW": 64, "frameH": 64, "frames": 2, "fps": 10, "loop": False, "anchor": [32, 48]
    }

    with open(MANIFEST_PATH, "w") as f:
        json.dump(manifest, f, indent=2)

    print("\nOctopus Diver Hero suite registered in manifest.json!")

if __name__ == "__main__":
    main()
