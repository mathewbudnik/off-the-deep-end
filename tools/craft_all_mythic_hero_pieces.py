#!/usr/bin/env python3
"""
craft_all_mythic_hero_pieces.py
Builds the definitive 4-frame animated sprite sheets for the remaining 5 Mythic Hero Pieces:
1. hero/piece_black-hole-burps.png   (Slot: back, Anchor: [26, 28], 4f @ 8 fps)
2. hero/piece_immortal-meat-pact.png (Slot: armL, Anchor: [23, 33], 4f @ 6 fps)
3. hero/piece_echo-of-violence.png   (Slot: armL, Anchor: [23, 33], 4f @ 8 fps)
4. hero/piece_midas-apocalypse.png   (Slot: aura, Anchor: [32, 33], 4f @ 6 fps)
5. hero/piece_shadow-legion.png     (Slot: aura, Anchor: [32, 33], 4f @ 6 fps)

All pieces conform strictly to:
- 100% binary alpha (alpha === 0 or 255)
- Exact palette tokens & comic ink outlines (#07060F)
- Real hero bone-marker slot tracking
"""

import os
from PIL import Image

REPO_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
HERO_DIR = os.path.join(REPO_ROOT, "assets", "hero")

# Universal Tokens
INK = (7, 6, 15, 255)            # #07060F near-black comic outline
WHITE = (255, 255, 255, 255)      # #FFFFFF specular spark
CRIT_YELLOW = (255, 224, 58, 255)  # #FFE03A kinetic gold
TRANS = (0, 0, 0, 0)

# 1. Black Hole Burps Tokens
VOID_BLACK   = (11, 10, 31, 255)   # #0B0A1F oral abyss / singularity
VOID_PURPLE  = (133, 38, 254, 255) # #8526FE crown bright royal violet
VOID_DEEP    = (77, 63, 99, 255)   # #4D3F63 deep plum shadow
VOID_CYAN    = (159, 232, 255, 255)# #9FE8FF cavitation water
BRASS_HI     = (255, 179, 107, 255)# #FFB36B
BRASS_MID    = (224, 138, 56, 255) # #E08A38
BRASS_SHADE  = (180, 120, 30, 255) # #B4781E
STEEL_DARK   = (42, 38, 80, 255)   # #2A2650 canister rim

# 2. Immortal Meat Pact Tokens
FLESH_PURPLE = (111, 90, 134, 255) # #6F5A86 mutant plum
FLESH_SHADE  = (77, 63, 99, 255)   # #4D3F63 deep plum
FLESH_DARK   = (45, 36, 60, 255)   # #2D243C abyssal flesh
VEIN_RED     = (255, 45, 85, 255)   # #FF2D55 kinetic blood
VEIN_DARK    = (150, 20, 50, 255)   # #961432 deep sinew
CLAW_BONE    = (205, 191, 174, 255)# #CDBFAE bone talon
CLAW_SHADE   = (156, 147, 181, 255)# #9C93B5 talon shadow
EYE_YELLOW   = (255, 224, 58, 255) # #FFE03A mutant eye
EYE_RED      = (255, 69, 0, 255)   # #FF4500 mutant iris

# 3. Echo of Violence Tokens
GHOST_CYAN   = (159, 232, 255, 255)# #9FE8FF pale water ghost
GHOST_MID    = (92, 184, 230, 255) # #5CB8E6 kinetic cyan
GHOST_DEEP   = (40, 120, 180, 255) # #2878B4 deep phantom blue
GHOST_MINT   = (124, 245, 208, 255)# #7CF5D0 hero resonance
GHOST_HI     = (217, 255, 243, 255)# #D9FFF3 bright plasma

# 4. Midas Apocalypse Tokens
GOLD_HI      = (255, 245, 180, 255)# #FFF5B4 incandescent glint
GOLD_MID     = (255, 179, 107, 255)# #FFB36B hope orange / polished gold
GOLD_WARM    = (224, 138, 56, 255) # #E08A38 deep gold
GOLD_SHADE   = (180, 120, 30, 255) # #B4781E antique shadow
GOLD_DARK    = (90, 50, 15, 255)   # #5A320F bronze crease

# 5. Shadow Legion Tokens
SHADOW_INK   = (7, 6, 15, 255)     # #07060F deep black
SHADOW_DEEP  = (11, 10, 31, 255)   # #0B0A1F abyss
SHADOW_MID   = (21, 19, 58, 255)   # #15133A floor deep
SHADOW_VIOLET= (59, 45, 84, 255)   # #3B2D54 smoke violet
SHADOW_GLINT = (133, 38, 254, 255) # #8526FE void rune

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


# =========================================================================
# 1. BLACK HOLE BURPS (Slot: back, Anchor: [26, 28], 4 frames)
# =========================================================================
def craft_black_hole_burps():
    fw, fh = 64, 64
    sheet = Image.new("RGBA", (fw * 4, fh), TRANS)

    # The flask sits on the upper left tank (X 15-27, Y 14-30)
    # Bezel and casing:
    casing = [
        # Top valve & mounting bracket
        (19, 14, INK), (20, 14, BRASS_HI), (21, 14, BRASS_MID), (22, 14, INK),
        (18, 15, INK), (19, 15, BRASS_MID), (20, 15, BRASS_HI), (21, 15, BRASS_MID), (22, 15, BRASS_SHADE), (23, 15, INK),
        # Dome glass top rim
        (17, 16, INK), (18, 16, BRASS_HI), (19, 16, BRASS_MID), (20, 16, BRASS_SHADE), (21, 16, BRASS_SHADE), (22, 16, BRASS_MID), (23, 16, BRASS_HI), (24, 16, INK),
        # Flask Glass Chamber Sides
        (16, 17, INK), (25, 17, INK),
        (16, 18, INK), (25, 18, INK),
        (15, 19, INK), (26, 19, INK),
        (15, 20, INK), (26, 20, INK),
        (15, 21, INK), (26, 21, INK),
        (15, 22, INK), (26, 22, INK),
        (15, 23, INK), (26, 23, INK),
        (16, 24, INK), (25, 24, INK),
        (16, 25, INK), (25, 25, INK),
        # Lower reinforced collar
        (16, 26, INK), (17, 26, BRASS_SHADE), (18, 26, BRASS_MID), (19, 26, BRASS_HI), (20, 26, BRASS_MID), (21, 26, BRASS_MID), (22, 26, BRASS_SHADE), (23, 26, BRASS_SHADE), (24, 26, BRASS_MID), (25, 26, INK),
        (17, 27, INK), (18, 27, BRASS_SHADE), (19, 27, BRASS_MID), (20, 27, BRASS_HI), (21, 27, BRASS_MID), (22, 27, BRASS_SHADE), (23, 27, BRASS_SHADE), (24, 27, INK)
    ]

    for f_idx in range(4):
        f = Image.new("RGBA", (fw, fh), TRANS)
        pix = f.load()

        # Draw casing
        for x, y, c in casing:
            pix[x, y] = c

        # Chamber glass background (abyss)
        for cy in range(17, 26):
            for cx in range(16, 26):
                if 17 <= cx <= 24 and (cx, cy) not in [(16, 17), (25, 17), (16, 25), (25, 25)]:
                    pix[cx, cy] = VOID_BLACK

        # Rotating Singularity & Swirling Accretion Disk
        # Center of void: (20, 21)
        # Singularity event horizon core (2x2 pure black)
        pix[20, 21] = INK
        pix[21, 21] = INK
        pix[20, 22] = INK
        pix[21, 22] = INK

        # 4 rotation steps for accretion swirl
        if f_idx == 0:
            swirl = [
                (19, 20, VOID_PURPLE), (20, 20, VOID_PURPLE), (21, 20, VOID_CYAN), (22, 20, WHITE),
                (18, 21, VOID_PURPLE), (19, 21, VOID_CYAN), (22, 21, VOID_PURPLE), (23, 21, VOID_DEEP),
                (18, 22, VOID_DEEP), (19, 22, VOID_PURPLE), (22, 22, VOID_CYAN), (23, 22, VOID_PURPLE),
                (19, 23, WHITE), (20, 23, VOID_CYAN), (21, 23, VOID_PURPLE), (22, 23, VOID_PURPLE),
                # Orbiting particle 1
                (17, 19, CRIT_YELLOW), (24, 23, VOID_CYAN)
            ]
        elif f_idx == 1:
            swirl = [
                (19, 20, WHITE), (20, 20, VOID_CYAN), (21, 20, VOID_PURPLE), (22, 20, VOID_PURPLE),
                (18, 21, VOID_CYAN), (19, 21, WHITE), (22, 21, VOID_PURPLE), (23, 21, VOID_PURPLE),
                (18, 22, VOID_PURPLE), (19, 22, VOID_PURPLE), (22, 22, WHITE), (23, 22, VOID_CYAN),
                (19, 23, VOID_PURPLE), (20, 23, VOID_PURPLE), (21, 23, VOID_CYAN), (22, 23, WHITE),
                # Orbiting particle 1
                (23, 18, CRIT_YELLOW), (17, 24, VOID_CYAN)
            ]
        elif f_idx == 2:
            swirl = [
                (19, 20, VOID_PURPLE), (20, 20, WHITE), (21, 20, VOID_CYAN), (22, 20, VOID_PURPLE),
                (18, 21, VOID_PURPLE), (19, 21, VOID_PURPLE), (22, 21, VOID_CYAN), (23, 21, WHITE),
                (18, 22, WHITE), (19, 22, VOID_CYAN), (22, 22, VOID_PURPLE), (23, 22, VOID_PURPLE),
                (19, 23, VOID_PURPLE), (20, 23, VOID_PURPLE), (21, 23, WHITE), (22, 23, VOID_CYAN),
                # Orbiting particle 1
                (24, 21, CRIT_YELLOW), (16, 21, VOID_CYAN)
            ]
        else: # f_idx == 3
            swirl = [
                (19, 20, VOID_CYAN), (20, 20, VOID_PURPLE), (21, 20, VOID_PURPLE), (22, 20, VOID_CYAN),
                (18, 21, WHITE), (19, 21, VOID_CYAN), (22, 21, VOID_PURPLE), (23, 21, VOID_DEEP),
                (18, 22, VOID_DEEP), (19, 22, VOID_PURPLE), (22, 22, VOID_CYAN), (23, 22, WHITE),
                (19, 23, VOID_CYAN), (20, 23, VOID_PURPLE), (21, 23, VOID_PURPLE), (22, 23, VOID_CYAN),
                # Orbiting particle 1
                (20, 24, CRIT_YELLOW), (20, 18, VOID_CYAN)
            ]

        for x, y, c in swirl:
            pix[x, y] = c

        # Outer gravitational distortion wisps bending water
        distortion = [
            (14, 18, VOID_PURPLE), (13, 19, VOID_DEEP), (14, 24, VOID_PURPLE)
        ]
        for x, y, c in distortion:
            pix[x, y] = c

        sheet.paste(f, (f_idx * fw, 0))

    clean_binary(sheet)
    return sheet


# =========================================================================
# 2. IMMORTAL MEAT PACT (Slot: armL, Anchor: [23, 33], 4 frames)
# =========================================================================
def craft_immortal_meat_pact():
    fw, fh = 64, 64
    sheet = Image.new("RGBA", (fw * 4, fh), TRANS)

    # Massive mutated crustacean arm engulfing left forearm (X 13-26, Y 28-44)
    for f_idx in range(4):
        f = Image.new("RGBA", (fw, fh), TRANS)
        pix = f.load()

        # Pulse breathing expansion offset (Frame 1 & 2 expand by 1px)
        expand = 1 if f_idx in [1, 2] else 0

        # Base Carapace Plates (Segmented mutant forearm)
        # Shoulder graft torn fabric & chitin boundary
        graft = [
            (21, 28, INK), (22, 28, FLESH_SHADE), (23, 28, FLESH_PURPLE), (24, 28, INK),
            (20, 29, INK), (21, 29, FLESH_SHADE), (22, 29, FLESH_PURPLE), (23, 29, FLESH_PURPLE), (24, 29, INK),
            (19, 30, INK), (20, 30, FLESH_DARK), (21, 30, FLESH_SHADE), (22, 30, FLESH_PURPLE), (23, 30, FLESH_PURPLE), (24, 30, INK)
        ]
        for x, y, c in graft:
            pix[x, y] = c

        # Forearm Chitin Hulk (X 15-25, Y 31-38)
        carapace_pixels = [
            # Y 31
            (18 - expand, 31, INK), (19 - expand, 31, FLESH_DARK), (20, 31, FLESH_SHADE), (21, 31, FLESH_PURPLE), (22, 31, FLESH_PURPLE), (23, 31, FLESH_SHADE), (24, 31, INK),
            # Y 32
            (17 - expand, 32, INK), (18 - expand, 32, FLESH_DARK), (19, 32, FLESH_SHADE), (20, 32, FLESH_PURPLE), (21, 32, FLESH_PURPLE), (22, 32, FLESH_PURPLE), (23, 32, FLESH_SHADE), (24, 32, INK),
            # Y 33 (Bulging muscle & Carapace ridge)
            (16 - expand, 33, INK), (17 - expand, 33, FLESH_DARK), (18, 33, FLESH_SHADE), (19, 33, FLESH_PURPLE), (20, 33, FLESH_PURPLE), (21, 33, FLESH_PURPLE), (22, 33, FLESH_SHADE), (23, 33, INK),
            # Y 34
            (16 - expand, 34, INK), (17 - expand, 34, FLESH_DARK), (18, 34, FLESH_SHADE), (19, 34, FLESH_PURPLE), (20, 34, FLESH_PURPLE), (21, 34, FLESH_SHADE), (22, 34, INK),
            # Y 35
            (16 - expand, 35, INK), (17 - expand, 35, FLESH_DARK), (18, 35, FLESH_SHADE), (19, 35, FLESH_PURPLE), (20, 35, FLESH_PURPLE), (21, 35, FLESH_SHADE), (22, 35, INK),
            # Y 36 (Wrist joint)
            (17 - expand, 36, INK), (18, 36, FLESH_DARK), (19, 36, FLESH_SHADE), (20, 36, FLESH_PURPLE), (21, 36, FLESH_SHADE), (22, 36, INK),
            # Y 37
            (17, 37, INK), (18, 37, FLESH_SHADE), (19, 37, FLESH_PURPLE), (20, 37, FLESH_SHADE), (21, 37, INK)
        ]
        for x, y, c in carapace_pixels:
            pix[x, y] = c

        # Pulsating Visceral Crimson Sinew / Veins
        vein_col = VEIN_RED if f_idx in [1, 2] else VEIN_DARK
        vein_core = WHITE if f_idx == 2 else (CRIT_YELLOW if f_idx == 1 else VEIN_RED)
        veins = [
            (21, 30, vein_col), (20, 31, vein_col), (19, 32, vein_core), (18, 33, vein_col),
            (18, 34, vein_col), (19, 35, vein_core), (20, 36, vein_col)
        ]
        for x, y, c in veins:
            pix[x, y] = c

        # Mutant Sensory Eye on Carapace (X 20-22, Y 33-34)
        if f_idx == 2:
            # Slit blink
            pix[20, 33] = INK; pix[21, 33] = EYE_RED; pix[22, 33] = INK
            pix[21, 34] = INK
        else:
            pix[20, 33] = INK; pix[21, 33] = EYE_YELLOW; pix[22, 33] = INK
            pix[20, 34] = INK; pix[21, 34] = EYE_RED; pix[22, 34] = INK

        # Massive Monstrous Chitin Claws (X 15-22, Y 38-44)
        claw_reach = 1 if f_idx in [2, 3] else 0
        claws = [
            # Outer Claw Talon (Leftmost)
            (16, 38, INK), (16, 39, CLAW_BONE), (16, 40, CLAW_BONE), (15, 41 + claw_reach, INK), (15, 42 + claw_reach, CLAW_BONE), (14, 43 + claw_reach, INK),
            # Main Center Pincer Talon
            (18, 38, INK), (18, 39, CLAW_SHADE), (18, 40, CLAW_BONE), (18, 41 + claw_reach, CLAW_BONE), (17, 42 + claw_reach, WHITE), (17, 43 + claw_reach, INK),
            # Inner Talon
            (20, 38, INK), (20, 39, CLAW_BONE), (20, 40 + claw_reach, CLAW_BONE), (20, 41 + claw_reach, INK)
        ]
        for x, y, c in claws:
            pix[x, y] = c

        # Biological Toxin Droplet at claw tip
        if f_idx == 2:
            pix[17, 44 + claw_reach] = VEIN_RED
        elif f_idx == 3:
            pix[17, 45 + claw_reach] = VEIN_DARK

        sheet.paste(f, (f_idx * fw, 0))

    clean_binary(sheet)
    return sheet


# =========================================================================
# 3. ECHO OF VIOLENCE (Slot: armL, Anchor: [23, 33], 4 frames)
# =========================================================================
def craft_echo_of_violence():
    fw, fh = 64, 64
    sheet = Image.new("RGBA", (fw * 4, fh), TRANS)

    for f_idx in range(4):
        f = Image.new("RGBA", (fw, fh), TRANS)
        pix = f.load()

        # Ghostly offset shifts 1px to mimic supernatural resonance
        ox = -1 if f_idx in [1, 2] else 0
        oy = -1 if f_idx == 1 else (1 if f_idx == 3 else 0)

        # Spectral Ghost Launcher Arm (Mirrored on Left side)
        # Forearm / wrist mounting: X 14-23, Y 30-38
        ghost_arm = [
            (21 + ox, 30 + oy, GHOST_DEEP), (22 + ox, 30 + oy, GHOST_MID), (23 + ox, 30 + oy, GHOST_DEEP),
            (20 + ox, 31 + oy, GHOST_DEEP), (21 + ox, 31 + oy, GHOST_MID), (22 + ox, 31 + oy, GHOST_CYAN), (23 + ox, 31 + oy, GHOST_DEEP),
            (19 + ox, 32 + oy, GHOST_DEEP), (20 + ox, 32 + oy, GHOST_MID), (21 + ox, 32 + oy, GHOST_HI), (22 + ox, 32 + oy, GHOST_MID), (23 + ox, 32 + oy, GHOST_DEEP),
            (18 + ox, 33 + oy, GHOST_DEEP), (19 + ox, 33 + oy, GHOST_MID), (20 + ox, 33 + oy, GHOST_CYAN), (21 + ox, 33 + oy, GHOST_HI), (22 + ox, 33 + oy, GHOST_MID),
            (18 + ox, 34 + oy, GHOST_DEEP), (19 + ox, 34 + oy, GHOST_CYAN), (20 + ox, 34 + oy, GHOST_HI), (21 + ox, 34 + oy, GHOST_MID),
            (18 + ox, 35 + oy, GHOST_DEEP), (19 + ox, 35 + oy, GHOST_MID), (20 + ox, 35 + oy, GHOST_CYAN)
        ]
        for x, y, c in ghost_arm:
            pix[x, y] = c

        # Phantom Dart Launcher Barrel & Emitter (X 13-19, Y 35-41)
        barrel = [
            (16 + ox, 36 + oy, GHOST_DEEP), (17 + ox, 36 + oy, GHOST_MID), (18 + ox, 36 + oy, GHOST_CYAN), (19 + ox, 36 + oy, GHOST_DEEP),
            (15 + ox, 37 + oy, GHOST_DEEP), (16 + ox, 37 + oy, GHOST_HI), (17 + ox, 37 + oy, WHITE), (18 + ox, 37 + oy, GHOST_CYAN), (19 + ox, 37 + oy, GHOST_DEEP),
            (14 + ox, 38 + oy, GHOST_DEEP), (15 + ox, 38 + oy, GHOST_HI), (16 + ox, 38 + oy, WHITE), (17 + ox, 38 + oy, GHOST_HI), (18 + ox, 38 + oy, GHOST_DEEP),
            (14 + ox, 39 + oy, GHOST_DEEP), (15 + ox, 39 + oy, GHOST_CYAN), (16 + ox, 39 + oy, GHOST_MID),
            (13 + ox, 40 + oy, GHOST_DEEP), (14 + ox, 40 + oy, GHOST_HI), (15 + ox, 40 + oy, GHOST_DEEP)
        ]
        for x, y, c in barrel:
            pix[x, y] = c

        # Glowing Phantom Muzzle Pulse & Kinetic Arcs
        if f_idx == 0:
            pix[13 + ox, 41 + oy] = GHOST_HI
            pix[14 + ox, 41 + oy] = WHITE
        elif f_idx == 1:
            pix[13 + ox, 41 + oy] = WHITE
            pix[12 + ox, 42 + oy] = GHOST_CYAN
            # Arc crackle
            pix[17 + ox, 33 + oy] = WHITE
        elif f_idx == 2:
            pix[13 + ox, 41 + oy] = GHOST_CYAN
            pix[12 + ox, 42 + oy] = WHITE
            pix[11 + ox, 43 + oy] = GHOST_HI
        else: # f_idx == 3
            pix[13 + ox, 41 + oy] = GHOST_MID
            pix[14 + ox, 42 + oy] = GHOST_DEEP

        # Spectral Afterimage Trails (Trailing ghost echoes behind arm)
        echo_wisps = [
            (24, 29, GHOST_DEEP), (25, 30, GHOST_DEEP), (25, 31, GHOST_MID),
            (23, 34, GHOST_DEEP), (24, 35, GHOST_DEEP)
        ]
        for x, y, c in echo_wisps:
            pix[x, y] = c

        sheet.paste(f, (f_idx * fw, 0))

    clean_binary(sheet)
    return sheet


# =========================================================================
# 4. MIDAS APOCALYPSE (Slot: aura, Anchor: [32, 33], 4 frames)
# =========================================================================
def craft_midas_apocalypse():
    fw, fh = 64, 64
    sheet = Image.new("RGBA", (fw * 4, fh), TRANS)

    # Gilded Molten Gold Filigree trimming helmet chin, chest seams & belt
    gold_filigree = [
        # Visor rim / chin trim (Y 21-22, X 27-37)
        (28, 21, INK), (29, 21, GOLD_MID), (30, 21, GOLD_HI), (31, 21, GOLD_MID), (32, 21, GOLD_HI), (33, 21, GOLD_MID), (34, 21, GOLD_HI), (35, 21, GOLD_MID), (36, 21, INK),
        (27, 22, INK), (28, 22, GOLD_SHADE), (29, 22, GOLD_MID), (35, 22, GOLD_MID), (36, 22, GOLD_SHADE), (37, 22, INK),

        # Shoulder Gorget Trim (Y 26-27, X 24-40)
        (23, 26, INK), (24, 26, GOLD_MID), (25, 26, GOLD_HI), (26, 26, INK),
        (38, 26, INK), (39, 26, GOLD_HI), (40, 26, GOLD_MID), (41, 26, INK),
        (22, 27, INK), (23, 27, GOLD_WARM), (24, 27, GOLD_HI), (25, 27, GOLD_MID), (26, 27, INK),
        (38, 27, INK), (39, 27, GOLD_MID), (40, 27, GOLD_HI), (41, 27, GOLD_WARM), (42, 27, INK),

        # Chest Alchemical Sun Medallion (Y 29-35, X 28-36)
        (30, 29, INK), (31, 29, GOLD_MID), (32, 29, GOLD_HI), (33, 29, GOLD_MID), (34, 29, INK),
        (29, 30, INK), (30, 30, GOLD_MID), (31, 30, GOLD_HI), (32, 30, GOLD_HI), (33, 30, GOLD_HI), (34, 30, GOLD_MID), (35, 30, INK),
        (28, 31, INK), (29, 31, GOLD_MID), (30, 31, GOLD_HI), (31, 31, GOLD_WARM), (32, 31, GOLD_HI), (33, 31, GOLD_WARM), (34, 31, GOLD_HI), (35, 31, GOLD_MID), (36, 31, INK),
        (28, 32, INK), (29, 32, GOLD_HI), (30, 32, GOLD_WARM), (31, 32, GOLD_HI), (32, 32, WHITE), (33, 32, GOLD_HI), (34, 32, GOLD_WARM), (35, 32, GOLD_HI), (36, 32, INK),
        (28, 33, INK), (29, 33, GOLD_MID), (30, 33, GOLD_HI), (31, 33, GOLD_WARM), (32, 33, GOLD_HI), (33, 33, GOLD_WARM), (34, 33, GOLD_HI), (35, 33, GOLD_MID), (36, 33, INK),
        (29, 34, INK), (30, 34, GOLD_MID), (31, 34, GOLD_HI), (32, 34, GOLD_HI), (33, 34, GOLD_HI), (34, 34, GOLD_MID), (35, 34, INK),
        (30, 35, INK), (31, 35, GOLD_MID), (32, 35, GOLD_HI), (33, 35, GOLD_MID), (34, 35, INK),

        # Molten Gold Waist Belt Trim (Y 40-41, X 26-38)
        (26, 40, INK), (27, 40, GOLD_MID), (28, 40, GOLD_HI), (29, 40, GOLD_MID), (30, 40, GOLD_SHADE), (31, 40, GOLD_MID), (32, 40, GOLD_HI), (33, 40, GOLD_MID), (34, 40, GOLD_SHADE), (35, 40, GOLD_MID), (36, 40, GOLD_HI), (37, 40, GOLD_MID), (38, 40, INK),
        (27, 41, INK), (28, 41, GOLD_SHADE), (29, 41, GOLD_SHADE), (31, 41, GOLD_SHADE), (32, 41, GOLD_MID), (33, 41, GOLD_SHADE), (35, 41, GOLD_SHADE), (36, 41, GOLD_SHADE), (37, 41, INK)
    ]

    for f_idx in range(4):
        f = Image.new("RGBA", (fw, fh), TRANS)
        pix = f.load()

        for x, y, c in gold_filigree:
            pix[x, y] = c

        # Travelling Specular Diamond Glint across the 4 frames!
        if f_idx == 0:
            # Glint at Visor Chin
            pix[32, 21] = WHITE; pix[31, 21] = GOLD_HI; pix[33, 21] = GOLD_HI
            pix[32, 20] = WHITE; pix[32, 22] = GOLD_HI
        elif f_idx == 1:
            # Glint at Right Shoulder Filigree
            pix[39, 26] = WHITE; pix[38, 26] = GOLD_HI; pix[40, 26] = GOLD_HI
            pix[39, 25] = WHITE; pix[39, 27] = GOLD_HI
        elif f_idx == 2:
            # Glint bursts at Center Chest Alchemical Sun!
            pix[32, 32] = WHITE
            pix[31, 32] = WHITE; pix[33, 32] = WHITE
            pix[32, 31] = WHITE; pix[32, 33] = WHITE
            pix[30, 32] = GOLD_HI; pix[34, 32] = GOLD_HI
        else: # f_idx == 3
            # Glint travels to Left Hip Belt
            pix[28, 40] = WHITE; pix[27, 40] = GOLD_HI; pix[29, 40] = GOLD_HI
            pix[28, 39] = WHITE; pix[28, 41] = GOLD_HI

        sheet.paste(f, (f_idx * fw, 0))

    clean_binary(sheet)
    return sheet


# =========================================================================
# 5. SHADOW LEGION (Slot: aura, Anchor: [32, 33], 4 frames)
# =========================================================================
def craft_shadow_legion():
    fw, fh = 64, 64
    sheet = Image.new("RGBA", (fw * 4, fh), TRANS)

    # Inky obsidian tendrils swirling up from the boots/deck (X 14-50, Y 38-60)
    for f_idx in range(4):
        f = Image.new("RGBA", (fw, fh), TRANS)
        pix = f.load()

        # Tendril movement dynamics across 4 frames
        if f_idx == 0:
            # Tendrils coiled at feet, starting to reach up
            tendril_px = [
                # Left boot coil
                (19, 58, INK), (18, 57, INK), (18, 56, SHADOW_DEEP), (17, 55, SHADOW_DEEP), (17, 54, SHADOW_MID), (16, 53, SHADOW_MID), (16, 52, SHADOW_VIOLET), (15, 51, INK),
                # Left shin wrap
                (20, 52, INK), (19, 51, SHADOW_DEEP), (19, 50, SHADOW_MID), (18, 49, SHADOW_VIOLET), (18, 48, INK),
                # Center floor pool
                (28, 59, INK), (29, 59, SHADOW_DEEP), (30, 59, SHADOW_DEEP), (31, 59, SHADOW_MID), (32, 59, SHADOW_DEEP), (33, 59, SHADOW_DEEP), (34, 59, INK),
                (30, 58, SHADOW_DEEP), (31, 58, SHADOW_MID), (32, 58, SHADOW_DEEP),
                # Right boot coil
                (45, 58, INK), (46, 57, INK), (46, 56, SHADOW_DEEP), (47, 55, SHADOW_DEEP), (47, 54, SHADOW_MID), (48, 53, SHADOW_VIOLET), (48, 52, INK),
                # Right shin wrap
                (43, 52, INK), (44, 51, SHADOW_DEEP), (44, 50, SHADOW_MID), (45, 49, SHADOW_VIOLET), (45, 48, INK),
                # Void motes
                (14, 48, SHADOW_VIOLET), (49, 47, SHADOW_VIOLET)
            ]
        elif f_idx == 1:
            # Tendrils whip upward and branch
            tendril_px = [
                # Left tendril climbing to knee
                (19, 58, INK), (18, 57, SHADOW_DEEP), (17, 56, SHADOW_DEEP), (16, 55, SHADOW_MID), (16, 54, SHADOW_MID), (15, 53, SHADOW_VIOLET), (15, 52, SHADOW_GLINT), (14, 51, INK), (14, 50, INK), (13, 49, SHADOW_VIOLET),
                # Left waist tendril
                (20, 51, INK), (19, 50, SHADOW_DEEP), (18, 49, SHADOW_MID), (18, 48, SHADOW_MID), (17, 47, SHADOW_VIOLET), (17, 46, INK),
                # Center pool bubbling
                (28, 59, INK), (29, 59, SHADOW_DEEP), (30, 59, SHADOW_MID), (31, 59, SHADOW_GLINT), (32, 59, SHADOW_MID), (33, 59, SHADOW_DEEP), (34, 59, INK),
                (30, 58, SHADOW_DEEP), (31, 57, SHADOW_VIOLET), (32, 58, SHADOW_DEEP),
                # Right tendril climbing
                (45, 58, INK), (46, 57, SHADOW_DEEP), (47, 56, SHADOW_DEEP), (48, 55, SHADOW_MID), (48, 54, SHADOW_MID), (49, 53, SHADOW_VIOLET), (49, 52, SHADOW_GLINT), (50, 51, INK), (50, 50, INK), (51, 49, SHADOW_VIOLET),
                # Right waist tendril
                (43, 51, INK), (44, 50, SHADOW_DEEP), (45, 49, SHADOW_MID), (45, 48, SHADOW_MID), (46, 47, SHADOW_VIOLET), (46, 46, INK),
                # Void motes
                (12, 45, SHADOW_VIOLET), (52, 44, SHADOW_VIOLET)
            ]
        elif f_idx == 2:
            # Peak crest: tendrils reach waist & violet eyes gleam in shadow
            tendril_px = [
                # Left tendril full crest
                (19, 58, INK), (18, 57, SHADOW_DEEP), (17, 55, SHADOW_MID), (16, 54, SHADOW_MID), (15, 52, SHADOW_VIOLET), (14, 50, SHADOW_GLINT), (13, 48, SHADOW_VIOLET), (12, 47, INK), (12, 46, SHADOW_GLINT),
                # Left waist wrap
                (20, 50, INK), (19, 49, SHADOW_DEEP), (18, 48, SHADOW_MID), (17, 46, SHADOW_VIOLET), (16, 45, SHADOW_GLINT), (16, 44, INK),
                # Center pool rune eye
                (28, 59, INK), (29, 59, SHADOW_DEEP), (30, 59, SHADOW_GLINT), (31, 59, WHITE), (32, 59, SHADOW_GLINT), (33, 59, SHADOW_DEEP), (34, 59, INK),
                (31, 58, SHADOW_GLINT), (31, 57, SHADOW_VIOLET),
                # Right tendril full crest
                (45, 58, INK), (46, 57, SHADOW_DEEP), (47, 55, SHADOW_MID), (48, 54, SHADOW_MID), (49, 52, SHADOW_VIOLET), (50, 50, SHADOW_GLINT), (51, 48, SHADOW_VIOLET), (52, 47, INK), (52, 46, SHADOW_GLINT),
                # Right waist wrap
                (43, 50, INK), (44, 49, SHADOW_DEEP), (45, 48, SHADOW_MID), (46, 46, SHADOW_VIOLET), (47, 45, SHADOW_GLINT), (47, 44, INK),
                # Floating void motes
                (11, 42, SHADOW_VIOLET), (53, 41, SHADOW_VIOLET)
            ]
        else: # f_idx == 3
            # Dissolving spiral back into deck
            tendril_px = [
                # Left tendril receding
                (19, 58, INK), (18, 57, SHADOW_DEEP), (17, 56, SHADOW_DEEP), (16, 54, SHADOW_MID), (15, 52, SHADOW_VIOLET), (14, 51, INK), (13, 50, SHADOW_VIOLET),
                (19, 50, INK), (18, 49, SHADOW_DEEP), (17, 48, SHADOW_MID), (17, 47, INK),
                # Center pool calm
                (28, 59, INK), (29, 59, SHADOW_DEEP), (30, 59, SHADOW_DEEP), (31, 59, SHADOW_MID), (32, 59, SHADOW_DEEP), (33, 59, SHADOW_DEEP), (34, 59, INK),
                (31, 58, SHADOW_DEEP),
                # Right tendril receding
                (45, 58, INK), (46, 57, SHADOW_DEEP), (47, 56, SHADOW_DEEP), (48, 54, SHADOW_MID), (49, 52, SHADOW_VIOLET), (50, 51, INK), (51, 50, SHADOW_VIOLET),
                (44, 50, INK), (45, 49, SHADOW_DEEP), (46, 48, SHADOW_MID), (46, 47, INK),
                # Dispersed motes
                (16, 49, SHADOW_VIOLET), (47, 48, SHADOW_VIOLET)
            ]

        for x, y, c in tendril_px:
            pix[x, y] = c

        sheet.paste(f, (f_idx * fw, 0))

    clean_binary(sheet)
    return sheet


def main():
    os.makedirs(HERO_DIR, exist_ok=True)

    items = [
        ("piece_black-hole-burps.png", craft_black_hole_burps()),
        ("piece_immortal-meat-pact.png", craft_immortal_meat_pact()),
        ("piece_echo-of-violence.png", craft_echo_of_violence()),
        ("piece_midas-apocalypse.png", craft_midas_apocalypse()),
        ("piece_shadow-legion.png", craft_shadow_legion())
    ]

    for fname, sheet in items:
        p = os.path.join(HERO_DIR, fname)
        sheet.save(p)
        print(f"Crafted and saved {fname} (size: {sheet.size})")

if __name__ == "__main__":
    main()
