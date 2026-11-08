#!/usr/bin/env python3
"""
craft_mythic_hero_pieces.py
Builds the definitive hero character visual pieces for the two new mythic items:
1. hero/piece_bloodrush.png (Slot: aura, Anchor: [32, 33], 2 frames @ 6 fps)
2. hero/piece_rewind-rift.png (Slot: legs, Anchor: [32, 53], 2 frames @ 4 fps)

Strictly adheres to:
- 100% binary alpha (alpha === 0 or 255)
- Authentic palette tokens & comic ink outline (#07060F)
- Perfect anatomical alignment with hero_s0 diver sprite
"""

import os
from PIL import Image, ImageDraw

REPO_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
HERO_DIR = os.path.join(REPO_ROOT, "assets", "hero")
ARTIFACT_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/3670f79d-3c89-49fe-829b-5a7c74bcd317"

# Color Palette
INK = (7, 6, 15, 255)            # #07060F near-black comic ink outline
WHITE = (255, 255, 255, 255)      # #FFFFFF pure specular glint / spark
TRANS = (0, 0, 0, 0)

# Bloodrush Palette (Predator Crimson & Kinetic Red)
BLOOD_GLINT = (255, 163, 180, 255) # #FFA3B4 pink-red edge highlight
BLOOD_HI    = (255, 45, 85, 255)   # #FF2D55 bright kinetic scarlet
BLOOD_MID   = (217, 20, 56, 255)   # #D91438 deep crimson
BLOOD_DARK  = (122, 12, 34, 255)   # #7A0C22 shadow wine / visceral dark
STEEL_HI    = (244, 241, 232, 255) # #F4F1E8 titanium glint
STEEL_MID   = (148, 160, 184, 255) # #94A0B8 carapace metal
STEEL_DARK  = (42, 38, 80, 255)    # #2A2650 dark armor base
CRIT_YELLOW = (255, 224, 58, 255)  # #FFE03A kinetic spark yellow
BLOOD_VAPOR = (255, 100, 120, 255) # #FF6478 wake streamline

# Rewind Rift Palette (Chrono Amber, Brass & Temporal Plasma)
BRASS_HI    = (255, 179, 107, 255) # #FFB36B hope orange / polished brass
BRASS_MID   = (224, 138, 56, 255)  # #E08A38 gear bronze
BRASS_SHADE = (180, 120, 30, 255)  # #B4781E aged brass shadow
BRASS_DARK  = (90, 50, 15, 255)    # #5A320F deep bracket iron
GLASS_FACE  = (25, 20, 48, 255)    # #191430 abyssal crystal dial
CRACK_LIGHT = (255, 245, 180, 255) # #FFF5B4 tachyon fissure glow
AMBER_SAND  = (255, 158, 199, 255) # #FF9EC7 hope pink / tachyon drift
STRAP_DARK  = (42, 37, 62, 255)    # #2A253E reinforced leather strap
COPPER_COIL = (200, 90, 40, 255)   # #C85A28 vacuum coil core

def clean_binary(img):
    pix = img.load()
    w, h = img.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = pix[x, y]
            if a < 128:
                pix[x, y] = (0, 0, 0, 0)
            else:
                pix[x, y] = (r, g, b, 255)
    return img

def build_piece_bloodrush():
    """
    Slot: aura (drawn over base and armL, under armR and helmet)
    Anchor: [32, 33] (matching aura slot coordinate)
    Size: 64x64, 2 frames
    """
    fw, fh = 64, 64
    sheet = Image.new("RGBA", (fw * 2, fh), TRANS)
    
    # -------------------------------------------------------------
    # FRAME 0: Coiled tension, razor edge glints, focused streaks
    # -------------------------------------------------------------
    f0 = Image.new("RGBA", (fw, fh), TRANS)
    p0 = f0.load()
    
    # 1. Left Shoulder Flensing Blade (X 13-22, Y 12-25)
    # Curved predatory harvester blade erupting from left pauldron
    blade_left = [
        # spine (ink outline & dark titanium)
        (20, 25, INK), (19, 24, INK), (18, 23, INK), (17, 22, INK), (16, 21, INK),
        (15, 20, INK), (14, 18, INK), (13, 16, INK), (12, 14, INK), (12, 12, INK),
        (13, 11, INK), (14, 11, INK), (15, 12, INK), (16, 13, INK),
        # inner blade core (steel & dark wine)
        (19, 23, STEEL_DARK), (18, 22, STEEL_DARK), (17, 21, STEEL_DARK), (16, 20, STEEL_MID),
        (15, 19, STEEL_MID), (14, 17, STEEL_MID), (13, 15, STEEL_HI), (13, 13, STEEL_HI),
        (14, 12, WHITE), (15, 13, STEEL_HI),
        # serrated razor cutting edge (crimson glow)
        (20, 24, BLOOD_DARK), (19, 22, BLOOD_MID), (18, 21, BLOOD_MID), (17, 20, BLOOD_HI),
        (16, 19, BLOOD_HI), (15, 18, BLOOD_GLINT), (14, 16, BLOOD_HI), (14, 14, BLOOD_GLINT),
        (14, 13, WHITE), (15, 14, BLOOD_HI), (16, 15, BLOOD_MID), (17, 16, BLOOD_DARK),
        # serration barb 1 (mid blade)
        (13, 19, INK), (12, 19, BLOOD_HI), (12, 18, BLOOD_GLINT),
        # serration barb 2 (upper blade)
        (11, 15, INK), (10, 15, BLOOD_HI), (10, 14, WHITE)
    ]
    for x, y, c in blade_left:
        p0[x, y] = c

    # 2. Right Shoulder Flensing Blade (X 42-53, Y 12-25)
    # Symmetrical predator blade curving up and outward to the right
    blade_right = [
        # spine
        (43, 25, INK), (44, 24, INK), (45, 23, INK), (46, 22, INK), (47, 21, INK),
        (48, 20, INK), (49, 18, INK), (50, 16, INK), (51, 14, INK), (51, 12, INK),
        (50, 11, INK), (49, 11, INK), (48, 12, INK), (47, 13, INK),
        # inner blade core
        (44, 23, STEEL_DARK), (45, 22, STEEL_DARK), (46, 21, STEEL_DARK), (47, 20, STEEL_MID),
        (48, 19, STEEL_MID), (49, 17, STEEL_MID), (50, 15, STEEL_HI), (50, 13, STEEL_HI),
        (49, 12, WHITE), (48, 13, STEEL_HI),
        # razor cutting edge
        (43, 24, BLOOD_DARK), (44, 22, BLOOD_MID), (45, 21, BLOOD_MID), (46, 20, BLOOD_HI),
        (47, 19, BLOOD_HI), (48, 18, BLOOD_GLINT), (49, 16, BLOOD_HI), (49, 14, BLOOD_GLINT),
        (49, 13, WHITE), (48, 14, BLOOD_HI), (47, 15, BLOOD_MID), (46, 16, BLOOD_DARK),
        # barb 1
        (50, 19, INK), (51, 19, BLOOD_HI), (51, 18, BLOOD_GLINT),
        # barb 2
        (52, 15, INK), (53, 15, BLOOD_HI), (53, 14, WHITE)
    ]
    for x, y, c in blade_right:
        p0[x, y] = c

    # 3. Shoulder Speed Streaks & Blood Wisps (Frame 0)
    # Fine hydrodynamic speed trails curling upward into the water
    streaks_f0 = [
        # left trailing wisps
        (11, 11, BLOOD_HI), (10, 10, BLOOD_MID), (9, 9, BLOOD_DARK), (9, 8, BLOOD_VAPOR),
        (13, 9, BLOOD_MID), (12, 8, BLOOD_DARK),
        (15, 10, BLOOD_VAPOR), (16, 9, BLOOD_MID), (16, 8, BLOOD_DARK),
        # right trailing wisps
        (52, 11, BLOOD_HI), (53, 10, BLOOD_MID), (54, 9, BLOOD_DARK), (54, 8, BLOOD_VAPOR),
        (50, 9, BLOOD_MID), (51, 8, BLOOD_DARK),
        (47, 10, BLOOD_VAPOR), (46, 9, BLOOD_MID), (46, 8, BLOOD_DARK),
        # suspended blood droplets
        (8, 14, BLOOD_HI), (7, 15, BLOOD_MID), (55, 14, BLOOD_HI), (56, 15, BLOOD_MID)
    ]
    for x, y, c in streaks_f0:
        p0[x, y] = c

    # 4. Chest Collar & Sternum Biometric Flensing Crest (X 27-37, Y 28-36)
    # An aggressive predator chest piece overlaying the suit's sternum
    chest_f0 = [
        # outline
        (29, 29, INK), (30, 29, INK), (31, 29, INK), (32, 29, INK), (33, 29, INK), (34, 29, INK), (35, 29, INK),
        (28, 30, INK), (36, 30, INK),
        (27, 31, INK), (37, 31, INK),
        (28, 32, INK), (36, 32, INK),
        (29, 33, INK), (35, 33, INK),
        (30, 34, INK), (34, 34, INK),
        (31, 35, INK), (33, 35, INK),
        (32, 36, INK),
        # armor plate body
        (29, 30, STEEL_DARK), (30, 30, STEEL_MID), (31, 30, STEEL_HI), (32, 30, WHITE), (33, 30, STEEL_HI), (34, 30, STEEL_MID), (35, 30, STEEL_DARK),
        (28, 31, STEEL_DARK), (29, 31, BLOOD_DARK), (30, 31, BLOOD_MID), (31, 31, BLOOD_HI), (32, 31, BLOOD_HI), (33, 31, BLOOD_HI), (34, 31, BLOOD_MID), (35, 31, BLOOD_DARK), (36, 31, STEEL_DARK),
        (29, 32, BLOOD_DARK), (30, 32, BLOOD_MID), (31, 32, CRIT_YELLOW), (32, 32, WHITE), (33, 32, CRIT_YELLOW), (34, 32, BLOOD_MID), (35, 32, BLOOD_DARK),
        (30, 33, BLOOD_MID), (31, 33, BLOOD_HI), (32, 33, CRIT_YELLOW), (33, 33, BLOOD_HI), (34, 33, BLOOD_MID),
        (31, 34, BLOOD_MID), (32, 34, BLOOD_HI), (33, 34, BLOOD_MID),
        (32, 35, BLOOD_DARK)
    ]
    for x, y, c in chest_f0:
        p0[x, y] = c

    sheet.paste(f0, (0, 0))

    # -------------------------------------------------------------
    # FRAME 1: Kinetic surge flare, extended streaks, kinetic flash
    # -------------------------------------------------------------
    f1 = Image.new("RGBA", (fw, fh), TRANS)
    p1 = f1.load()

    # Left Blade (pulsing edge & traveling glint)
    for x, y, c in blade_left:
        p1[x, y] = c
    # Travelling white glint along left razor edge
    p1[14, 16] = WHITE
    p1[13, 15] = WHITE
    p1[15, 18] = CRIT_YELLOW

    # Right Blade (pulsing edge & traveling glint)
    for x, y, c in blade_right:
        p1[x, y] = c
    p1[49, 16] = WHITE
    p1[50, 15] = WHITE
    p1[48, 18] = CRIT_YELLOW

    # Extended Flare Wisps & Speed Streaks (Frame 1 surges 2px higher!)
    streaks_f1 = [
        # left billowing trails
        (11, 10, BLOOD_GLINT), (10, 9, BLOOD_HI), (9, 7, BLOOD_MID), (8, 6, BLOOD_DARK), (8, 5, BLOOD_VAPOR),
        (12, 7, BLOOD_HI), (11, 6, BLOOD_MID), (11, 5, BLOOD_DARK),
        (14, 8, BLOOD_GLINT), (14, 7, BLOOD_HI), (15, 6, BLOOD_MID), (16, 5, BLOOD_DARK),
        # right billowing trails
        (52, 10, BLOOD_GLINT), (53, 9, BLOOD_HI), (54, 7, BLOOD_MID), (55, 6, BLOOD_DARK), (55, 5, BLOOD_VAPOR),
        (51, 7, BLOOD_HI), (52, 6, BLOOD_MID), (52, 5, BLOOD_DARK),
        (49, 8, BLOOD_GLINT), (49, 7, BLOOD_HI), (48, 6, BLOOD_MID), (47, 5, BLOOD_DARK),
        # dispersed droplets
        (7, 13, BLOOD_MID), (6, 14, BLOOD_DARK), (56, 13, BLOOD_MID), (57, 14, BLOOD_DARK),
        (10, 12, WHITE), (53, 12, WHITE)
    ]
    for x, y, c in streaks_f1:
        p1[x, y] = c

    # Chest Core Kinetic Pulse
    for x, y, c in chest_f0:
        p1[x, y] = c
    # Center kinetic pip expands into intense solar kinetic flash
    p1[31, 32] = WHITE
    p1[32, 32] = WHITE
    p1[33, 32] = WHITE
    p1[32, 31] = CRIT_YELLOW
    p1[32, 33] = CRIT_YELLOW
    p1[31, 31] = BLOOD_GLINT
    p1[33, 31] = BLOOD_GLINT
    p1[30, 32] = BLOOD_HI
    p1[34, 32] = BLOOD_HI

    sheet.paste(f1, (fw, 0))

    clean_binary(sheet)
    return sheet


def build_piece_rewind_rift():
    """
    Slot: legs (drawn on top of base suit legs/boots)
    Anchor: [32, 53] (matching legs slot coordinate)
    Size: 64x64, 2 frames
    """
    fw, fh = 64, 64
    sheet = Image.new("RGBA", (fw * 2, fh), TRANS)

    # -------------------------------------------------------------
    # FRAME 0: Hand at 10 o'clock, temporal crack glowing, sand trickling
    # -------------------------------------------------------------
    f0 = Image.new("RGBA", (fw, fh), TRANS)
    p0 = f0.load()

    # 1. Left Boot Pocket Watch Chronometer (Mounted on outer shin X 19-29, Y 48-58)
    # Reinforced dark leather mounting harness & brass buckle
    straps_left = [
        # upper strap (Y 49)
        (19, 49, INK), (20, 49, STRAP_DARK), (21, 49, STRAP_DARK), (22, 49, BRASS_SHADE),
        (23, 49, BRASS_HI), (24, 49, BRASS_MID), (25, 49, BRASS_SHADE), (26, 49, STRAP_DARK), (27, 49, STRAP_DARK), (28, 49, INK),
        # lower strap (Y 56)
        (19, 56, INK), (20, 56, STRAP_DARK), (21, 56, STRAP_DARK), (22, 56, BRASS_SHADE),
        (23, 56, BRASS_MID), (24, 56, BRASS_MID), (25, 56, BRASS_SHADE), (26, 56, STRAP_DARK), (27, 56, STRAP_DARK), (28, 56, INK)
    ]
    for x, y, c in straps_left:
        p0[x, y] = c

    # Chronometer Circular Dial (Center: 24, 53)
    dial_pixels_f0 = [
        # Top winder crown (Y 47-48)
        (23, 47, INK), (24, 47, BRASS_HI), (25, 47, INK),
        (23, 48, BRASS_SHADE), (24, 48, BRASS_MID), (25, 48, BRASS_SHADE),
        
        # Outer Brass Gear Bezel (Y 50-56)
        # Y 50
        (22, 50, INK), (23, 50, BRASS_HI), (24, 50, BRASS_HI), (25, 50, BRASS_HI), (26, 50, INK),
        # Y 51
        (21, 51, INK), (22, 51, BRASS_HI), (23, 51, GLASS_FACE), (24, 51, GLASS_FACE), (25, 51, GLASS_FACE), (26, 51, BRASS_MID), (27, 51, INK),
        # Y 52
        (20, 52, INK), (21, 52, BRASS_HI), (22, 52, GLASS_FACE), (23, 52, CRACK_LIGHT), (24, 52, CRIT_YELLOW), (25, 52, GLASS_FACE), (26, 52, BRASS_MID), (27, 52, INK),
        # Y 53 (Equator & Center Pivot)
        (20, 53, INK), (21, 53, BRASS_HI), (22, 53, CRACK_LIGHT), (23, 53, CRIT_YELLOW), (24, 53, WHITE), (25, 53, GLASS_FACE), (26, 53, BRASS_MID), (27, 53, INK),
        # Y 54
        (20, 54, INK), (21, 54, BRASS_HI), (22, 54, GLASS_FACE), (23, 54, GLASS_FACE), (24, 54, GLASS_FACE), (25, 54, GLASS_FACE), (26, 54, BRASS_MID), (27, 54, INK),
        # Y 55
        (21, 55, INK), (22, 55, BRASS_MID), (23, 55, GLASS_FACE), (24, 55, GLASS_FACE), (25, 55, GLASS_FACE), (26, 55, BRASS_SHADE), (27, 55, INK),
        # Y 56
        (22, 56, INK), (23, 56, BRASS_SHADE), (24, 56, BRASS_SHADE), (25, 56, BRASS_SHADE), (26, 56, INK),

        # Clock Hand pointing to 10 o'clock (Y 51, X 23 and Y 52, X 23-24)
        (23, 51, WHITE), (23, 52, CRIT_YELLOW), (24, 53, WHITE),
        # Hour pips around the dial
        (24, 51, BRASS_HI), # 12 o'clock
        (26, 53, BRASS_MID), # 3 o'clock
        (24, 55, BRASS_MID), # 6 o'clock
        (22, 53, BRASS_HI), # 9 o'clock

        # Cracked Glass Fissure
        (21, 52, CRACK_LIGHT), (22, 53, WHITE), (23, 54, CRACK_LIGHT)
    ]
    for item in dial_pixels_f0:
        x, y, c = item
        p0[x, y] = c

    # Leaking Amber Tachyon Sand / Rift Wake (Frame 0)
    sand_f0 = [
        (22, 57, AMBER_SAND), (21, 58, BRASS_HI), (20, 59, CRIT_YELLOW),
        (23, 58, AMBER_SAND), (24, 59, BRASS_HI)
    ]
    for x, y, c in sand_f0:
        p0[x, y] = c

    # 2. Right Boot Chrono-Capacitor & Copper Vacuum Tube (X 40-47, Y 50-57)
    # Anchoring temporal stability across both boots
    right_boot_f0 = [
        # Bracket
        (40, 52, INK), (41, 52, BRASS_MID), (42, 52, BRASS_HI), (43, 52, BRASS_MID), (44, 52, INK),
        (40, 56, INK), (41, 56, BRASS_MID), (42, 56, BRASS_HI), (43, 56, BRASS_MID), (44, 56, INK),
        # Vacuum tube glass bulb (X 41-43, Y 53-55)
        (41, 53, INK), (42, 53, CRACK_LIGHT), (43, 53, INK),
        (41, 54, INK), (42, 54, COPPER_COIL), (43, 54, INK),
        (41, 55, INK), (42, 55, CRACK_LIGHT), (43, 55, INK),
        # Glowing filament core
        (42, 54, CRIT_YELLOW)
    ]
    for x, y, c in right_boot_f0:
        p0[x, y] = c

    sheet.paste(f0, (0, 0))

    # -------------------------------------------------------------
    # FRAME 1: Hand ticks backward to 8 o'clock, temporal spark flash!
    # -------------------------------------------------------------
    f1 = Image.new("RGBA", (fw, fh), TRANS)
    p1 = f1.load()

    # Copy straps
    for x, y, c in straps_left:
        p1[x, y] = c

    # Copy dial base
    for item in dial_pixels_f0:
        x, y, c = item
        p1[x, y] = c

    # Hand TICKS BACKWARDS from 10 o'clock to 8 o'clock!
    # Clear 10 o'clock hand position
    p1[23, 51] = GLASS_FACE
    p1[23, 52] = GLASS_FACE
    # Set 8 o'clock hand position (reverse chronometer rewind!)
    p1[22, 54] = WHITE
    p1[23, 54] = CRIT_YELLOW
    p1[24, 53] = WHITE

    # Temporal Spark Flash along the cracked fissure!
    p1[22, 53] = WHITE
    p1[21, 52] = WHITE
    p1[23, 53] = CRACK_LIGHT
    p1[20, 52] = CRIT_YELLOW # specular glint jumping to the bezel!

    # Swirling Drift of Amber Sand (Frame 1 drifts and swirls!)
    sand_f1 = [
        (22, 58, AMBER_SAND), (21, 59, CRIT_YELLOW), (20, 60, BRASS_HI),
        (23, 59, AMBER_SAND), (24, 60, WHITE), (25, 59, BRASS_HI)
    ]
    for x, y, c in sand_f1:
        if 0 <= y < fh and 0 <= x < fw:
            p1[x, y] = c

    # Right Boot Capacitor Pulses with Tachyon Energy!
    for x, y, c in right_boot_f0:
        p1[x, y] = c
    p1[42, 54] = WHITE          # filament flash
    p1[42, 53] = CRIT_YELLOW
    p1[42, 55] = CRIT_YELLOW
    p1[41, 54] = BRASS_HI       # glow leaking through glass

    sheet.paste(f1, (fw, 0))

    clean_binary(sheet)
    return sheet

def main():
    os.makedirs(HERO_DIR, exist_ok=True)
    os.makedirs(ARTIFACT_DIR, exist_ok=True)

    bloodrush_sheet = build_piece_bloodrush()
    bloodrush_path = os.path.join(HERO_DIR, "piece_bloodrush.png")
    bloodrush_sheet.save(bloodrush_path)
    print(f"Saved {bloodrush_path} (size: {bloodrush_sheet.size})")

    rewind_sheet = build_piece_rewind_rift()
    rewind_path = os.path.join(HERO_DIR, "piece_rewind-rift.png")
    rewind_sheet.save(rewind_path)
    print(f"Saved {rewind_path} (size: {rewind_sheet.size})")

if __name__ == "__main__":
    main()
