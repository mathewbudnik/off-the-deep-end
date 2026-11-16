#!/usr/bin/env python3
"""
tools/craft_flavor_sprites.py
Pixel-by-pixel authentic 16-bit retro pixel art generator for the 5 high-flavor revamps:
1. daisy-zapper (High-voltage Tesla mechanical flower with branching lightning arcs & sparks)
2. boing-bullets (Bouncy coiled spring with red cartoon boxing glove / bouncy ball head)
3. desperado-dose (Brass six-shooter cylinder adrenaline stim with skull gauge & bubbling crimson serum)
4. skid-marks (Dynamic side-profile drifting boot with blazing tire-tread flames & smoke)
5. quake-boots (Heavy industrial safety-orange hydraulic pile-driver stomper with seismic shockwaves)

Strict guardrails:
- 32x32 RGBA canvas
- Centered inside ~26px bounding box
- 1px ink outline (#07060F)
- Binary alpha (0 or 255)
- Stepped 3-4 tone value ramps
- Top-left 1px rim highlight
"""

import os
from PIL import Image

OUT_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/scratch/crafted_icons"
os.makedirs(OUT_DIR, exist_ok=True)

INK = (7, 6, 15, 255) # #07060F
TRANS = (0, 0, 0, 0)

def create_daisy_zapper():
    im = Image.new("RGBA", (32, 32), TRANS)
    pix = im.load()
    
    # Palettes
    # Copper / brass petals:
    C_PETAL_HI = (255, 200, 80, 255)
    C_PETAL_MID = (210, 130, 40, 255)
    C_PETAL_DARK = (130, 70, 20, 255)
    
    # Electric plasma core & lightning arcs:
    E_WHITE = (255, 255, 255, 255)
    E_CYAN = (127, 230, 255, 255)
    E_VIOLET_HI = (220, 160, 255, 255)
    E_VIOLET = (192, 107, 255, 255) # Nanite violet #C06BFF
    E_VIOLET_DARK = (120, 40, 180, 255)
    
    # Stem & leaves:
    STEM_HI = (80, 200, 90, 255)
    STEM_MID = (40, 140, 60, 255)
    STEM_DARK = (20, 70, 30, 255)
    
    # Stem curve (bottom-left to center)
    stem_pts = [
        (13, 27), (14, 26), (14, 25), (15, 24), (15, 23), (15, 22), (16, 21), (16, 20), (16, 19), (16, 18)
    ]
    for x, y in stem_pts:
        pix[x, y] = STEM_MID
        pix[x - 1, y] = STEM_HI
        pix[x + 1, y] = STEM_DARK
        
    # Leaves
    leaf_left = [(11, 23), (12, 23), (10, 24), (11, 24), (12, 24), (9, 25), (10, 25), (11, 25), (10, 26)]
    for x, y in leaf_left: pix[x, y] = STEM_MID
    pix[10, 24] = STEM_HI
    
    # Center core: Tesla plasma coil (around 16, 14)
    # Core circle radius ~4
    for dy in range(-4, 5):
        for dx in range(-4, 5):
            dist_sq = dx*dx + dy*dy
            if dist_sq <= 16:
                cx, cy = 16 + dx, 14 + dy
                if dist_sq <= 3:
                    pix[cx, cy] = E_WHITE
                elif dist_sq <= 7:
                    pix[cx, cy] = E_CYAN
                elif dist_sq <= 12:
                    pix[cx, cy] = E_VIOLET
                else:
                    pix[cx, cy] = E_VIOLET_DARK
                    
    # Copper wire flower petals (radiating out at N, NE, E, SE, S, SW, W, NW)
    petals = [
        # North
        [(16, 6), (15, 7), (16, 7), (17, 7), (15, 8), (16, 8), (17, 8), (16, 9)],
        # South
        [(16, 22), (15, 21), (16, 21), (17, 21), (15, 20), (16, 20), (17, 20)],
        # East
        [(24, 14), (23, 13), (23, 14), (23, 15), (22, 13), (22, 14), (22, 15)],
        # West
        [(8, 14), (9, 13), (9, 14), (9, 15), (10, 13), (10, 14), (10, 15)],
        # North-East
        [(22, 8), (21, 9), (22, 9), (20, 10), (21, 10)],
        # North-West
        [(10, 8), (10, 9), (11, 9), (11, 10), (12, 10)],
        # South-East
        [(22, 20), (21, 19), (22, 19), (20, 18), (21, 18)],
        # South-West
        [(10, 20), (10, 19), (11, 19), (11, 18), (12, 18)]
    ]
    for p_pts in petals:
        for i, (px, py) in enumerate(p_pts):
            if i == 0: pix[px, py] = C_PETAL_HI
            elif i < 3: pix[px, py] = C_PETAL_MID
            else: pix[px, py] = C_PETAL_DARK
            
    # CRACKLING LIGHTNING ARCS (Vivid Cyan & Violet bolts shooting outward!)
    arcs = [
        # Bolt 1: shooting North-East across petal
        (18, 11, E_CYAN), (19, 10, E_WHITE), (21, 10, E_CYAN), (22, 7, E_WHITE), (24, 6, E_CYAN), (25, 5, E_VIOLET_HI),
        # Bolt 2: shooting North-West
        (13, 11, E_CYAN), (12, 9, E_WHITE), (10, 8, E_CYAN), (8, 6, E_WHITE), (6, 5, E_VIOLET),
        # Bolt 3: shooting East
        (20, 14, E_WHITE), (22, 13, E_CYAN), (24, 14, E_WHITE), (26, 13, E_CYAN), (28, 14, E_VIOLET_HI),
        # Bolt 4: shooting West
        (12, 14, E_WHITE), (10, 15, E_CYAN), (8, 14, E_WHITE), (6, 14, E_CYAN), (4, 13, E_VIOLET),
        # Bolt 5: shooting South-West
        (13, 17, E_VIOLET), (11, 19, E_CYAN), (9, 21, E_WHITE), (7, 23, E_CYAN),
        # Bolt 6: shooting South-East
        (19, 17, E_VIOLET), (21, 19, E_CYAN), (23, 21, E_WHITE), (25, 22, E_VIOLET_HI),
        # Spark motes
        (5, 9, E_WHITE), (27, 9, E_WHITE), (27, 18, E_CYAN), (5, 18, E_VIOLET_HI), (16, 3, E_CYAN), (16, 4, E_WHITE)
    ]
    for x, y, col in arcs:
        if 0 <= x < 32 and 0 <= y < 32:
            pix[x, y] = col
            
    # Add 1px ink outline around all non-transparent pixels
    return add_ink_outline(im)

def create_boing_bullets():
    im = Image.new("RGBA", (32, 32), TRANS)
    pix = im.load()
    
    # Palettes
    # Bouncy Boxing Glove / Warhead: Bright cherry red, white highlights, deep shadow
    R_HI = (255, 255, 255, 255) # Gloss shine
    R_LIGHT = (255, 80, 95, 255)
    R_MID = (220, 30, 50, 255)
    R_DARK = (140, 15, 30, 255)
    R_SHADOW = (75, 10, 20, 255)
    
    # Steel Coiled Spring:
    S_WHITE = (245, 250, 255, 255)
    S_LIGHT = (180, 195, 215, 255)
    S_MID = (110, 125, 145, 255)
    S_DARK = (60, 70, 85, 255)
    
    # Glove cuff / band:
    GOLD = (255, 195, 40, 255)
    GOLD_DARK = (170, 120, 20, 255)
    
    # Draw Red Bouncy Boxing Glove Head (Top center: x 10..22, y 4..15)
    # Main glove bulb
    for y in range(4, 14):
        for x in range(11, 23):
            dx = x - 16.5
            dy = y - 8.5
            if (dx*dx)/25 + (dy*dy)/18 <= 1.0:
                pix[x, y] = R_MID
                
    # Glove thumb bulb (sticking out on the left: x 8..12, y 8..13)
    for y in range(8, 14):
        for x in range(8, 13):
            dx = x - 10.5
            dy = y - 10.5
            if dx*dx + dy*dy <= 5.5:
                pix[x, y] = R_MID
                
    # Stepped shading on glove
    # Specular rim & gloss highlight on top-left:
    pix[14, 5] = R_HI
    pix[15, 5] = R_HI
    pix[13, 6] = R_HI
    pix[14, 6] = R_LIGHT
    pix[10, 9] = R_HI
    pix[11, 9] = R_LIGHT
    
    # Shadow on right and bottom of glove:
    for y in range(5, 14):
        for x in range(17, 23):
            if pix[x, y][3] > 0 and x >= 20:
                pix[x, y] = R_DARK
            elif pix[x, y][3] > 0 and y >= 12:
                pix[x, y] = R_DARK
    pix[21, 10] = R_SHADOW
    pix[21, 11] = R_SHADOW
    pix[20, 12] = R_SHADOW
    
    # Gold Glove Cuff band (y 14..15, x 13..20)
    for x in range(14, 20):
        pix[x, 14] = GOLD
        pix[x, 15] = GOLD_DARK
        
    # FAT COILED STEEL SPRING (Zigzag coils expanding downward: y 16..27, x 11..22)
    # Coil 1: y 16..18
    coil1 = [(15, 16), (16, 16), (17, 16), (18, 16), (19, 17), (18, 18), (17, 18), (16, 18), (15, 18), (14, 18)]
    # Coil 2: y 19..21
    coil2 = [(14, 19), (15, 19), (16, 19), (17, 19), (18, 20), (17, 21), (16, 21), (15, 21), (14, 21), (13, 21)]
    # Coil 3: y 22..24
    coil3 = [(13, 22), (14, 22), (15, 22), (16, 22), (17, 23), (16, 24), (15, 24), (14, 24), (13, 24), (12, 24)]
    # Base mount: y 25..27
    base = [(12, 25), (13, 25), (14, 25), (15, 25), (16, 25), (13, 26), (14, 26), (15, 26), (14, 27)]
    
    for coil in [coil1, coil2, coil3]:
        for i, (cx, cy) in enumerate(coil):
            if i == 0: pix[cx, cy] = S_WHITE
            elif i < 4: pix[cx, cy] = S_LIGHT
            elif i < 7: pix[cx, cy] = S_MID
            else: pix[cx, cy] = S_DARK
            # Make coil 2px thick
            if cy + 1 < 32 and pix[cx, cy + 1][3] == 0:
                pix[cx, cy + 1] = S_DARK
                
    for cx, cy in base:
        pix[cx, cy] = S_MID
    pix[13, 25] = S_LIGHT
    pix[14, 25] = S_WHITE
    
    # "BOING" cartoon vibration arcs! (Yellow/white motion lines)
    # Left motion arc:
    pix[6, 7] = (255, 220, 50, 255)
    pix[5, 8] = (255, 255, 255, 255)
    pix[5, 9] = (255, 220, 50, 255)
    pix[6, 10] = (255, 180, 30, 255)
    
    # Right motion arc:
    pix[24, 7] = (255, 220, 50, 255)
    pix[25, 8] = (255, 255, 255, 255)
    pix[25, 9] = (255, 220, 50, 255)
    pix[24, 10] = (255, 180, 30, 255)
    
    # Top rebound ping:
    pix[16, 2] = (255, 255, 255, 255)
    pix[15, 3] = (255, 220, 50, 255)
    pix[17, 3] = (255, 220, 50, 255)

    return add_ink_outline(im)

def create_desperado_dose():
    im = Image.new("RGBA", (32, 32), TRANS)
    pix = im.load()
    
    # Palettes
    # Brass revolver cylinder & frame:
    B_HI = (255, 240, 160, 255)
    B_LIGHT = (235, 190, 60, 255)
    B_MID = (180, 130, 25, 255)
    B_DARK = (115, 75, 15, 255)
    B_SHADOW = (65, 40, 10, 255)
    
    # Glowing Adrenaline Serum:
    A_CORE = (255, 220, 220, 255) # Bubble highlight
    A_BRIGHT = (255, 45, 70, 255)
    A_MID = (210, 15, 40, 255)
    A_DARK = (130, 5, 25, 255)
    
    # Turquoise / Patina accent clasps:
    T_HI = (120, 240, 220, 255)
    T_MID = (40, 175, 160, 255)
    T_DARK = (15, 95, 85, 255)
    
    # Cylinder Body: Chunky hexagonal revolver cylinder with glass chambers
    # x 8..23, y 8..23
    for y in range(8, 24):
        for x in range(9, 23):
            pix[x, y] = B_MID
            
    # Beveled brass edges
    for x in range(11, 21): pix[x, 8] = B_LIGHT
    for x in range(11, 21): pix[x, 23] = B_DARK
    for y in range(10, 22): pix[9, y] = B_LIGHT
    for y in range(10, 22): pix[22, y] = B_DARK
    
    # Highlight top-left brass rim
    pix[10, 9] = B_HI
    pix[11, 9] = B_HI
    pix[9, 10] = B_HI
    pix[10, 10] = B_LIGHT
    
    # Three visible glass adrenaline chambers inside the cylinder:
    # Chamber 1 (Left): x 11..13, y 11..20
    # Chamber 2 (Center): x 15..17, y 11..20
    # Chamber 3 (Right): x 19..21, y 11..20
    for cx in [11, 15, 19]:
        for cy in range(11, 21):
            for ox in range(3):
                px = cx + ox
                if ox == 0: pix[px, cy] = A_BRIGHT
                elif ox == 1: pix[px, cy] = A_MID
                else: pix[px, cy] = A_DARK
        # Glass bubble gloss
        pix[cx, 12] = A_CORE
        pix[cx + 1, 16] = A_CORE
        
    # Brass Flutes / Separators between chambers
    for y in range(10, 22):
        pix[14, y] = B_DARK
        pix[18, y] = B_DARK
        pix[10, y] = B_LIGHT
        
    # Top Plunger / Hammer Mechanism:
    # Plunger rod & copper intake pipes: y 4..7
    for y in range(4, 8):
        pix[15, y] = B_LIGHT
        pix[16, y] = B_MID
    pix[14, 4] = B_HI
    pix[15, 4] = B_HI
    pix[16, 4] = B_LIGHT
    pix[17, 4] = B_DARK
    
    # Copper curved side tubes
    tube_pts = [(10, 7), (11, 6), (12, 5), (13, 5), (21, 7), (20, 6), (19, 5), (18, 5)]
    for tx, ty in tube_pts:
        pix[tx, ty] = B_LIGHT
        
    # Bottom Heavy Dual Injector Nozzles: y 24..28
    for y in range(24, 28):
        pix[12, y] = T_MID
        pix[13, y] = T_DARK
        pix[18, y] = T_MID
        pix[19, y] = T_DARK
    # Needles
    pix[12, 28] = (230, 240, 255, 255)
    pix[18, 28] = (230, 240, 255, 255)
    pix[12, 29] = (255, 255, 255, 255) # Needle tip glint
    pix[18, 29] = (255, 255, 255, 255)
    
    # Blood droplet falling from right needle:
    pix[18, 30] = A_BRIGHT
    
    # Center Skull Hazard Stamp on Cylinder: x 15..17, y 14..17
    # (Small 3x4 brass skull insignia)
    pix[15, 14] = B_LIGHT
    pix[16, 14] = B_LIGHT
    pix[17, 14] = B_LIGHT
    pix[15, 15] = INK
    pix[16, 15] = B_LIGHT
    pix[17, 15] = INK
    pix[16, 16] = B_DARK
    
    # Turquoise band accents on top & bottom:
    for x in range(10, 22):
        pix[x, 10] = T_MID
        pix[x, 21] = T_MID
    pix[10, 10] = T_HI
    pix[11, 10] = T_HI

    return add_ink_outline(im)

def create_skid_marks():
    im = Image.new("RGBA", (32, 32), TRANS)
    pix = im.load()
    
    # Palettes
    # Boot Armor (Diver slate-navy with teal accent):
    BOOT_HI = (160, 190, 220, 255)
    BOOT_MID = (90, 115, 150, 255)
    BOOT_DARK = (45, 60, 85, 255)
    BOOT_DEEP = (25, 32, 50, 255)
    
    TEAL_HI = (120, 245, 225, 255)
    TEAL_MID = (40, 180, 165, 255)
    
    # Heavy Tread Sole:
    SOLE_DARK = (30, 28, 45, 255)
    SOLE_MID = (65, 60, 85, 255)
    
    # Blazing Skid Flames & Sparks (Plasma Orange & Fiery Red):
    F_WHITE = (255, 255, 240, 255)
    F_YELLOW = (255, 215, 50, 255)
    F_ORANGE = (255, 138, 26, 255) # Plasma #FF8A1A
    F_RED = (230, 40, 30, 255)
    F_SMOKE = (60, 45, 75, 255)
    F_SMOKE_DARK = (35, 28, 48, 255)
    
    # Dynamic Drifting Boot Profile (moving right, skidding left: heel at left, toe at right)
    # Ankle / Leg shaft: x 10..16, y 6..14
    for y in range(6, 15):
        for x in range(10, 17):
            pix[x, y] = BOOT_MID
    for y in range(6, 14): pix[10, y] = BOOT_HI
    for y in range(6, 14): pix[16, y] = BOOT_DARK
    
    # Teal cuff band at top:
    for x in range(10, 17): pix[x, 6] = TEAL_MID
    pix[10, 6] = TEAL_HI
    
    # Boot Foot (heel at x 9, toe at x 24, instep y 13..18)
    for y in range(13, 19):
        for x in range(9, 25):
            # Shape toe taper
            if y == 13 and x > 17: continue
            if y == 14 and x > 19: continue
            if y == 15 and x > 21: continue
            if y == 16 and x > 23: continue
            pix[x, y] = BOOT_MID
            
    # Toe cap & highlights
    pix[23, 17] = BOOT_HI
    pix[24, 17] = BOOT_MID
    pix[22, 16] = BOOT_HI
    for x in range(11, 18): pix[x, 13] = BOOT_HI
    for x in range(12, 19): pix[x, 14] = TEAL_MID
    pix[12, 14] = TEAL_HI
    
    # Heel & instep shading
    for y in range(14, 19): pix[9, y] = BOOT_DARK
    for y in range(17, 19):
        for x in range(10, 15): pix[x, y] = BOOT_DEEP
        
    # Heavy Tread Sole (y 19..21, x 8..24)
    for x in range(8, 25):
        pix[x, 19] = SOLE_MID
        pix[x, 20] = SOLE_DARK
        pix[x, 21] = SOLE_DARK
        
    # Serrated tread teeth
    for tx in [9, 12, 15, 18, 21, 24]:
        pix[tx, 22] = SOLE_DARK
        
    # BLAZING TIRE-SKID FLAME TRAIL (erupting backwards under the sliding sole: x 3..14, y 20..27)
    flame_cells = [
        # White-hot friction core under the heel:
        (10, 22, F_WHITE), (11, 22, F_WHITE), (12, 22, F_YELLOW), (13, 22, F_WHITE), (14, 22, F_YELLOW),
        (8, 21, F_WHITE), (9, 21, F_WHITE), (7, 22, F_YELLOW), (8, 22, F_WHITE), (9, 22, F_YELLOW),
        # Flaming skid tire track extending left:
        (6, 22, F_ORANGE), (5, 23, F_YELLOW), (4, 23, F_ORANGE), (3, 23, F_RED), (2, 23, F_RED),
        (7, 23, F_ORANGE), (6, 23, F_YELLOW), (5, 24, F_ORANGE), (4, 24, F_RED), (3, 24, F_RED),
        (8, 23, F_ORANGE), (9, 23, F_RED), (10, 23, F_ORANGE), (11, 23, F_RED),
        (6, 24, F_RED), (7, 24, F_ORANGE), (8, 24, F_RED), (5, 25, F_RED), (6, 25, F_RED),
        # Fiery tread marks scorched onto the ground:
        (2, 24, F_RED), (1, 24, F_RED), (3, 25, F_RED), (2, 25, F_RED),
        # Billowing tire smoke clouds puffing up behind the heel:
        (6, 20, F_SMOKE), (7, 20, F_ORANGE), (5, 19, F_SMOKE), (6, 19, F_SMOKE), (4, 18, F_SMOKE_DARK),
        (5, 18, F_SMOKE), (6, 18, F_SMOKE_DARK), (4, 17, F_SMOKE_DARK), (5, 17, F_SMOKE),
        (3, 19, F_SMOKE_DARK), (4, 19, F_SMOKE_DARK),
        # Flying friction sparks:
        (4, 15, F_WHITE), (2, 18, F_YELLOW), (1, 21, F_ORANGE), (7, 16, F_WHITE), (13, 24, F_ORANGE), (16, 23, F_YELLOW)
    ]
    for fx, fy, fcol in flame_cells:
        if 0 <= fx < 32 and 0 <= fy < 32:
            pix[fx, fy] = fcol
            
    return add_ink_outline(im)

def create_quake_boots():
    im = Image.new("RGBA", (32, 32), TRANS)
    pix = im.load()
    
    # Palettes
    # Industrial Safety Orange armor:
    O_HI = (255, 170, 70, 255)
    O_MID = (245, 105, 15, 255) # Safety orange
    O_DARK = (180, 65, 5, 255)
    O_SHADOW = (110, 35, 5, 255)
    
    # Caution Yellow:
    Y_HI = (255, 240, 80, 255)
    Y_MID = (245, 200, 25, 255)
    
    # Steel Hydraulics & Machinery:
    M_CHROME = (245, 250, 255, 255) # Hydraulic piston shaft
    M_LIGHT = (180, 195, 210, 255)
    M_MID = (110, 125, 140, 255)
    M_DARK = (55, 65, 75, 255)
    M_DEEP = (30, 35, 45, 255)
    
    # Seismic Shockwave & Shattered Earth:
    W_WHITE = (255, 255, 240, 255)
    W_GOLD = (255, 205, 40, 255)
    W_ORANGE = (255, 130, 20, 255)
    ROCK_MID = (120, 105, 95, 255)
    ROCK_DARK = (70, 60, 55, 255)
    
    # Heavy Industrial Exoskeleton Boot Rig:
    # Upper leg clamp & hydraulic cylinder: x 10..18, y 5..13
    for y in range(5, 14):
        for x in range(11, 19):
            pix[x, y] = O_MID
    for y in range(5, 14): pix[11, y] = O_HI
    for y in range(5, 14): pix[18, y] = O_DARK
    
    # Diagonal Caution Stripe on shin plate (x 12..17, y 7..11)
    caution_pts = [(13, 7), (14, 7), (14, 8), (15, 8), (15, 9), (16, 9), (16, 10), (17, 10)]
    for cx, cy in caution_pts: pix[cx, cy] = Y_MID
    pix[13, 7] = Y_HI
    
    # Giant Dual Hydraulic Pistons on the Heel (x 7..10, y 8..18)
    # Hydraulic cylinder housing:
    for y in range(8, 14):
        pix[8, y] = M_LIGHT
        pix[9, y] = M_MID
        pix[10, y] = M_DARK
    pix[8, 8] = M_CHROME
    
    # Polished Chrome Piston Rod extending down: y 14..18
    for y in range(14, 19):
        pix[8, y] = M_CHROME
        pix[9, y] = M_LIGHT
    # Pressure valve knob:
    pix[7, 9] = (220, 60, 40, 255) # Red emergency valve
    
    # Foot Section & Reinforced Hammer Toe (x 10..25, y 13..19)
    for y in range(13, 19):
        for x in range(10, 25):
            if y == 13 and x > 18: continue
            if y == 14 and x > 20: continue
            if y == 15 and x > 22: continue
            if y == 16 and x > 24: continue
            pix[x, y] = O_MID
            
    # Top rim highlight on orange boot
    pix[12, 13] = O_HI
    pix[13, 13] = O_HI
    pix[14, 13] = O_HI
    pix[23, 16] = O_HI
    pix[24, 17] = O_HI
    
    # Heavy Spiked Industrial Pile-Driver Sole (x 6..26, y 19..23)
    for y in range(19, 23):
        for x in range(7, 26):
            if y == 19: pix[x, y] = M_MID
            elif y == 20: pix[x, y] = M_DARK
            elif y == 21: pix[x, y] = M_DEEP
            elif y == 22: pix[x, y] = M_DEEP
            
    # Massive Crusher Teeth on Bottom of Sole:
    for tx in [7, 10, 13, 16, 19, 22, 25]:
        pix[tx, 23] = M_DEEP
        pix[tx, 24] = M_DARK
        
    # SEISMIC GROUND SHOCKWAVE & SHATTERED ROCK DEBRIS!
    # Golden seismic impact ring bursting outward from sole impact:
    shockwave_pts = [
        # White impact flash directly under teeth:
        (10, 24, W_WHITE), (13, 24, W_WHITE), (16, 24, W_WHITE), (19, 24, W_WHITE), (22, 24, W_WHITE),
        # Ground shockwave arc bursting left:
        (6, 24, W_WHITE), (5, 24, W_GOLD), (4, 25, W_GOLD), (3, 25, W_ORANGE), (2, 26, W_GOLD), (1, 26, W_ORANGE),
        (5, 25, W_ORANGE), (4, 26, W_ORANGE), (3, 27, W_ORANGE),
        # Ground shockwave arc bursting right:
        (26, 24, W_WHITE), (27, 24, W_GOLD), (28, 25, W_GOLD), (29, 25, W_ORANGE), (30, 26, W_GOLD),
        (27, 25, W_ORANGE), (28, 26, W_ORANGE), (29, 27, W_ORANGE),
        # Upward seismic energy arcs:
        (3, 22, W_GOLD), (4, 21, W_WHITE), (5, 20, W_GOLD),
        (28, 22, W_GOLD), (27, 21, W_WHITE), (26, 20, W_GOLD),
        # Flying shattered stone fragments:
        (3, 17, ROCK_MID), (4, 18, ROCK_DARK), (2, 20, ROCK_MID),
        (28, 17, ROCK_MID), (29, 18, ROCK_DARK), (30, 20, ROCK_MID)
    ]
    for sx, sy, scol in shockwave_pts:
        if 0 <= sx < 32 and 0 <= sy < 32:
            pix[sx, sy] = scol
            
    return add_ink_outline(im)

def add_ink_outline(im):
    w, h = im.size
    pix = im.load()
    out = Image.new("RGBA", (w, h), TRANS)
    opix = out.load()
    
    # Copy original
    for y in range(h):
        for x in range(w):
            opix[x, y] = pix[x, y]
            
    # For any transparent pixel adjacent (cardinal or diagonal) to an opaque pixel, set to INK
    for y in range(h):
        for x in range(w):
            if pix[x, y][3] == 0:
                has_opaque_neighbor = False
                for dy in [-1, 0, 1]:
                    for dx in [-1, 0, 1]:
                        if dx == 0 and dy == 0: continue
                        nx, ny = x + dx, y + dy
                        if 0 <= nx < w and 0 <= ny < h:
                            if pix[nx, ny][3] > 128:
                                has_opaque_neighbor = True
                                break
                    if has_opaque_neighbor: break
                if has_opaque_neighbor:
                    opix[x, y] = INK
    return out

def main():
    print("Crafting authentic high-flavor pixel art icons...")
    daisy = create_daisy_zapper()
    daisy.save(f"{OUT_DIR}/icon_daisy-zapper.png")
    print("Saved daisy-zapper (High-voltage Tesla flower)")
    
    boing = create_boing_bullets()
    boing.save(f"{OUT_DIR}/icon_boing-bullets.png")
    print("Saved boing-bullets (Bouncy coiled spring with boxing glove)")
    
    desperado = create_desperado_dose()
    desperado.save(f"{OUT_DIR}/icon_desperado-dose.png")
    print("Saved desperado-dose (Brass revolver cylinder adrenaline injector)")
    
    skid = create_skid_marks()
    skid.save(f"{OUT_DIR}/icon_skid-marks.png")
    print("Saved skid-marks (Dynamic side-profile drifting boot with blazing skid flames)")
    
    quake = create_quake_boots()
    quake.save(f"{OUT_DIR}/icon_quake-boots.png")
    print("Saved quake-boots (Heavy industrial safety-orange hydraulic pile-driver)")
    
    print("\nAll 5 crafted icons ready in:", OUT_DIR)

if __name__ == "__main__":
    main()
