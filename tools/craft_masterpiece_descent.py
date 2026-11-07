#!/usr/bin/env python3
"""
craft_masterpiece_descent.py
Overhauls assets/world/descent_section.png (180 x 720 px)
Provides a rich, atmospheric, emotionally escalating 16-bit cross-section diorama:
  - Deck 1 (y: 0..120):   Intake Deck (Pristine station, active telemetry, circular ocean porthole, airlock 01)
  - Deck 2 (y: 120..240): Habitation Ring (Sudden evacuation, flooded crew bunks, lockers spilling gear, dripping water)
  - Deck 3 (y: 240..360): Specimen Nursery A (Clinical bio-containment, glowing incubation vat with floating embryo, BAY 04)
  - Deck 4 (y: 360..480): Specimen Nursery B (Catastrophic rupture, shattered glass teeth, creeping purple chitin tendrils & egg sacs)
  - Deck 5 (y: 480..600): Reactor Sump (Industrial ruin, ruptured coolant conduit venting mist, sparking severed cables underwater)
  - Deck 6 (y: 600..720): The Trench Breach (Crushed crumpled hull, basalt volcanic rock pillars, abyssal trench, hydrothermal vents, lurking eyes)
Strict 100% binary alpha, 180x720, zero reserved combat colors on world elements.
"""

import os
from PIL import Image

OUT_DIR = "assets/world_review/descent"
os.makedirs(OUT_DIR, exist_ok=True)

W, H = 180, 720
im = Image.new("RGBA", (W, H), (11, 10, 31, 255)) # Base abyss void #0B0A1F
pix = im.load()

# =========================================================================
# PALETTES (Authentic 16-bit deep containment tones)
# =========================================================================
# Outer Hull & Steel Structure
STEEL_WHITE = (154, 150, 190, 255) # Bolt / metal specular highlight #9A96BE
STEEL_HI    = (58, 76, 143, 255)   # Top rim highlight #3A4C8F
STEEL_MID   = (47, 43, 107, 255)   # Mid plate tone #2F2B6B
STEEL_BASE  = (35, 32, 85, 255)    # Base structural bulkhead #232055
STEEL_DARK  = (22, 20, 58, 255)    # Shadowed steel #16143A
DEEP_VOID   = (11, 10, 31, 255)    # #0B0A1F
ABYSS_BLACK = (7, 6, 15, 255)      # Deepest black #07060F

# Deck 1: Pristine Industrial & Ingress Ocean
D1_PLATE    = (41, 37, 91, 255)
D1_CRT_BG   = (16, 28, 24, 255)
D1_CRT_MINT = (124, 245, 208, 255) # #7CF5D0 (monitor phosphor)
D1_CRT_GRN  = (91, 227, 138, 255)  # #5BE38A
D1_OCEAN_MID= (24, 38, 77, 255)
D1_OCEAN_HI = (38, 64, 128, 255)
D1_HAZ_YEL  = (204, 170, 48, 255)  # Station hazard stripe (muted)

# Deck 2: Habitation Violet-Grey & Flooded Water
D2_WALL     = (38, 32, 54, 255)
D2_BUNK     = (55, 45, 75, 255)
D2_WATER    = (20, 22, 42, 255)
D2_WATER_HI = (42, 48, 85, 255)
D2_FABRIC   = (68, 54, 88, 255)

# Deck 3: Specimen Nursery A Teal & Incubation
D3_WALL     = (25, 38, 42, 255)
D3_VAT_FLUID= (28, 58, 64, 255)
D3_VAT_HI   = (48, 98, 108, 255)
D3_EMBRYO   = (75, 95, 90, 255)
D3_GLASS_RIM= (80, 140, 155, 255)

# Deck 4: Specimen Nursery B Rupture & Alien Chitin
D4_WALL     = (22, 28, 36, 255)
D4_CHITIN_DK= (42, 26, 52, 255)
D4_CHITIN_MD= (68, 40, 84, 255)
D4_CHITIN_HI= (98, 58, 118, 255)
D4_EGG_CORE = (118, 65, 130, 255)
D4_SLIME    = (35, 75, 60, 255)
D4_GLASS_SHD= (159, 232, 255, 255) # Broken glass teeth #9FE8FF

# Deck 5: Reactor Sump Rust & Voltage Sparks
D5_WALL     = (35, 24, 30, 255)
D5_RUST_DK  = (52, 30, 32, 255)
D5_RUST_MD  = (78, 42, 42, 255)
D5_SUMP_H2O = (18, 14, 22, 255)
D5_SPARK_HI = (180, 225, 255, 255) # Electric arc
D5_SPARK_BL = (80, 140, 240, 255)

# Deck 6: Trench Breach Basalt & Magma Abyss
D6_BASALT   = (16, 19, 28, 255)
D6_BASALT_HI= (28, 33, 48, 255)
D6_VENT_SMK = (25, 18, 28, 255)
D6_VENT_RED = (75, 25, 32, 255)
D6_VENT_HI  = (115, 38, 46, 255)
D6_EYE_GLOW = (150, 45, 65, 255)

# =========================================================================
# HELPER PRIMITIVES
# =========================================================================
def fill_rect(x1, y1, x2, y2, color):
    for y in range(max(0, y1), min(H, y2 + 1)):
        for x in range(max(0, x1), min(W, x2 + 1)):
            pix[x, y] = color

def draw_line_h(x1, x2, y, color):
    if 0 <= y < H:
        for x in range(max(0, x1), min(W, x2 + 1)):
            pix[x, y] = color

def draw_line_v(x, y1, y2, color):
    if 0 <= x < W:
        for y in range(max(0, y1), min(H, y2 + 1)):
            pix[x, y] = color

# =========================================================================
# 1. OUTER HULL SHELL & CENTRAL ACCESS SHAFT
# =========================================================================
# Abyss ocean on extreme flanks
fill_rect(0, 0, 9, H - 1, ABYSS_BLACK)
fill_rect(171, 0, W - 1, H - 1, ABYSS_BLACK)

# Outer station armor hull walls (x: 10..18 on left, 162..170 on right)
for y in range(H):
    # Left outer hull plates
    pix[10, y] = STEEL_HI
    pix[11, y] = STEEL_BASE
    pix[12, y] = STEEL_BASE
    pix[13, y] = STEEL_MID
    pix[14, y] = STEEL_BASE
    pix[15, y] = STEEL_DARK
    pix[16, y] = STEEL_HI
    pix[17, y] = DEEP_VOID
    
    # Right outer hull plates
    pix[162, y] = DEEP_VOID
    pix[163, y] = STEEL_HI
    pix[164, y] = STEEL_BASE
    pix[165, y] = STEEL_MID
    pix[166, y] = STEEL_BASE
    pix[167, y] = STEEL_DARK
    pix[168, y] = STEEL_BASE
    pix[169, y] = STEEL_HI
    pix[170, y] = ABYSS_BLACK
    
    # Outer hull armor bolts every 15 px
    if y % 15 == 0:
        pix[13, y] = STEEL_WHITE
        pix[166, y] = STEEL_WHITE

# Central vertical descent shaft (x: 76..104, width 28 px)
for y in range(H):
    # Left shaft guide column (x: 74..77)
    pix[74, y] = STEEL_HI
    pix[75, y] = STEEL_BASE
    pix[76, y] = STEEL_DARK
    pix[77, y] = DEEP_VOID
    
    # Shaft void interior
    for x in range(78, 102):
        pix[x, y] = ABYSS_BLACK
        
    # Right shaft guide column (x: 102..105)
    pix[102, y] = DEEP_VOID
    pix[103, y] = STEEL_HI
    pix[104, y] = STEEL_BASE
    pix[105, y] = STEEL_DARK

    # Heavy industrial counterweight cables running down left & right of shaft
    pix[80, y] = STEEL_MID
    pix[99, y] = STEEL_MID
    if y % 4 == 0:
        pix[80, y] = STEEL_WHITE
        pix[99, y] = STEEL_WHITE

    # Center access ladder / gear cog rack (x: 87..93)
    pix[86, y] = STEEL_DARK
    pix[94, y] = STEEL_DARK
    if y % 6 in (0, 1): # heavy steel rung
        for rx in range(87, 94):
            pix[rx, y] = STEEL_HI if y % 6 == 0 else STEEL_DARK

# =========================================================================
# 2. HORIZONTAL BULKHEAD DECKS (y = 120, 240, 360, 480, 600)
# =========================================================================
for dy in [120, 240, 360, 480, 600]:
    # Heavy I-Beam floor girder across left and right rooms
    for y in range(dy - 4, dy + 5):
        # Left room girder
        for x in range(18, 74):
            if y == dy - 4:
                pix[x, y] = STEEL_HI # Diamond plate surface highlight
            elif y in (dy - 3, dy - 2):
                pix[x, y] = STEEL_BASE
            elif y in (dy - 1, dy):
                pix[x, y] = STEEL_MID
            elif y in (dy + 1, dy + 2):
                pix[x, y] = STEEL_DARK
            else:
                pix[x, y] = DEEP_VOID
        # Right room girder
        for x in range(106, 162):
            if y == dy - 4:
                pix[x, y] = STEEL_HI
            elif y in (dy - 3, dy - 2):
                pix[x, y] = STEEL_BASE
            elif y in (dy - 1, dy):
                pix[x, y] = STEEL_MID
            elif y in (dy + 1, dy + 2):
                pix[x, y] = STEEL_DARK
            else:
                pix[x, y] = DEEP_VOID
                
        # Steel rivets along deck plates
        if y == dy - 2:
            for rx in range(24, 70, 10):
                pix[rx, y] = STEEL_WHITE
            for rx in range(112, 158, 10):
                pix[rx, y] = STEEL_WHITE

    # Heavy pressure hatch collar where shaft penetrates each deck
    for hx in [72, 73, 106, 107]:
        for hy in range(dy - 7, dy + 8):
            pix[hx, hy] = STEEL_HI

# Top and Bottom boundaries
draw_line_h(18, 162, 0, STEEL_HI)
draw_line_h(18, 162, 1, STEEL_BASE)
draw_line_h(18, 162, 2, STEEL_DARK)

# =========================================================================
# 3. DECK 1: INTAKE DECK (y: 3..115) - Pristine Station & Airlock Ingress
# =========================================================================
# Background bulkhead steel
fill_rect(18, 3, 73, 115, D1_PLATE)
fill_rect(106, 3, 161, 115, D1_PLATE)

# Horizontal conduit lines along ceiling (y: 12, 18)
draw_line_h(18, 73, 12, STEEL_HI)
draw_line_h(18, 73, 13, STEEL_DARK)
draw_line_h(106, 161, 12, STEEL_HI)
draw_line_h(106, 161, 13, STEEL_DARK)

# Deck 1 Left: Control & Telemetry Console
# Console desk body
fill_rect(24, 72, 66, 115, STEEL_BASE)
fill_rect(25, 73, 65, 80, STEEL_MID)
draw_line_h(24, 66, 72, STEEL_HI)
draw_line_v(24, 72, 115, STEEL_HI)
draw_line_v(66, 72, 115, STEEL_DARK)

# CRT Monitor 1 (Main telemetry)
fill_rect(28, 45, 48, 68, STEEL_DARK)
fill_rect(30, 47, 46, 66, D1_CRT_BG)
# Green telemetry sine wave & text lines
for px in range(32, 45):
    sine_y = int(56 + 4 * (px % 4 - 1.5))
    pix[px, sine_y] = D1_CRT_MINT
pix[33, 49] = D1_CRT_GRN; pix[35, 49] = D1_CRT_GRN; pix[37, 49] = D1_CRT_GRN
pix[33, 62] = D1_CRT_MINT; pix[35, 62] = D1_CRT_MINT; pix[39, 62] = D1_CRT_MINT

# CRT Monitor 2 (Pressure status)
fill_rect(51, 52, 64, 68, STEEL_DARK)
fill_rect(53, 54, 62, 66, D1_CRT_BG)
pix[55, 58] = D1_CRT_GRN; pix[57, 58] = D1_CRT_GRN; pix[59, 58] = D1_CRT_GRN
pix[57, 62] = D1_CRT_MINT

# Overhead fluorescent fixture (y: 6..10, x: 36..54)
fill_rect(36, 6, 54, 8, STEEL_DARK)
draw_line_h(38, 52, 8, STEEL_WHITE)

# Deck 1 Right: Circular Deep Ocean Observation Porthole & Airlock 01
# Porthole Outer Housing (center 134, 58, outer r=22, inner r=16)
cx, cy = 134, 58
for py in range(cy - 24, cy + 25):
    for px in range(cx - 24, cx + 25):
        d2 = (px - cx)**2 + (py - cy)**2
        if d2 <= 22**2:
            if d2 <= 16**2:
                # Ocean interior gradient
                pix[px, py] = D1_OCEAN_MID if py > cy else D1_OCEAN_HI
            elif d2 <= 19**2:
                pix[px, py] = STEEL_BASE
            else:
                pix[px, py] = STEEL_HI
# Porthole radial bolts
for angle_i, (bx, by) in enumerate([
    (cx, cy - 20), (cx + 14, cy - 14), (cx + 20, cy), (cx + 14, cy + 14),
    (cx, cy + 20), (cx - 14, cy + 14), (cx - 20, cy), (cx - 14, cy - 14)
]):
    pix[bx, by] = STEEL_WHITE
# Tiny micro-bubbles drifting up outside porthole glass
pix[cx - 6, cy + 8] = STEEL_WHITE
pix[cx + 5, cy - 4] = STEEL_WHITE
pix[cx - 2, cy - 9] = STEEL_WHITE

# Yellow safety perimeter line on Deck 1 floor (y: 110)
for x in range(18, 74):
    if (x + 110) % 8 in (0, 1, 2):
        pix[x, 112] = D1_HAZ_YEL
for x in range(106, 162):
    if (x + 110) % 8 in (0, 1, 2):
        pix[x, 112] = D1_HAZ_YEL

# =========================================================================
# 4. DECK 2: HABITATION RING (y: 125..235) - Sudden Evacuation & Flooding
# =========================================================================
fill_rect(18, 125, 73, 235, D2_WALL)
fill_rect(106, 125, 161, 235, D2_WALL)

# Flooded floor water (y: 218..235)
fill_rect(18, 218, 73, 235, D2_WATER)
fill_rect(106, 218, 161, 235, D2_WATER)
draw_line_h(18, 73, 218, D2_WATER_HI)
draw_line_h(106, 161, 218, D2_WATER_HI)

# Deck 2 Left: Crew Quarters & Overturned Bunk
# Overturned steel bunk bed (slanted)
for step in range(24):
    bx = 24 + step
    by = 216 - int(step * 0.75)
    pix[bx, by] = STEEL_HI
    pix[bx, by + 1] = STEEL_DARK
    pix[bx, by + 5] = D2_FABRIC # mattress
# Standing locker bank (x: 52..70, y: 160..220)
fill_rect(52, 160, 70, 220, STEEL_BASE)
draw_line_v(52, 160, 220, STEEL_HI)
draw_line_v(61, 160, 220, STEEL_DARK) # locker 1 divider
draw_line_v(70, 160, 220, STEEL_DARK)
# Open locker door swinging open (x: 61..66, y: 165..215)
draw_line_v(64, 165, 215, STEEL_HI)
# Clothes / gear spilling into water
pix[63, 205] = (120, 80, 70, 255)
pix[64, 210] = (140, 95, 80, 255)
pix[62, 222] = (100, 70, 60, 255)

# Dislodged ceiling panel dangling (y: 130..148, x: 30..45)
draw_line_h(25, 45, 130, STEEL_DARK)
for step in range(12):
    pix[35 + step, 130 + step] = STEEL_HI
    pix[35 + step, 131 + step] = STEEL_BASE

# Deck 2 Right: Abandoned Galley / Mess Hall
# Tipped table in water (x: 120..146, y: 195..222)
fill_rect(122, 195, 146, 198, STEEL_BASE)
draw_line_h(122, 146, 195, STEEL_HI)
# Table leg submerged
draw_line_v(124, 198, 225, STEEL_DARK)
draw_line_v(144, 198, 225, STEEL_DARK)
# Floating clipboard / paper document on water surface
fill_rect(130, 217, 136, 221, (220, 215, 190, 255))
pix[132, 218] = (50, 45, 70, 255); pix[134, 218] = (50, 45, 70, 255)

# Intercom on wall with dangling wire (x: 112, y: 165..190)
fill_rect(110, 165, 116, 175, STEEL_BASE)
pix[112, 168] = STEEL_WHITE
# Dangling coiled telephone cord
for cy_step in range(14):
    cx_step = 113 + (1 if cy_step % 4 in (0, 1) else -1)
    pix[cx_step, 175 + cy_step] = STEEL_DARK

# Water dripping from ceiling pipe
pix[138, 140] = D2_WATER_HI
pix[138, 155] = D2_WATER_HI
pix[138, 175] = D2_WATER_HI

# =========================================================================
# 5. DECK 3: SPECIMEN NURSERY A (y: 245..355) - Clinical Containment
# =========================================================================
fill_rect(18, 245, 73, 355, D3_WALL)
fill_rect(106, 245, 161, 355, D3_WALL)

# Deck 3 Left: Large Intact Biological Incubation Vat
# Vat Outer Bounds: x: 28..58 (width 30), y: 265..345 (height 80)
vx1, vx2, vy1, vy2 = 28, 58, 265, 345
# Top & Bottom Heavy Brass Clamping Collars
fill_rect(vx1 - 3, vy1 - 5, vx2 + 3, vy1, STEEL_HI)
fill_rect(vx1 - 1, vy1 - 3, vx2 + 1, vy1 - 1, STEEL_WHITE)
fill_rect(vx1 - 3, vy2, vx2 + 3, vy2 + 5, STEEL_DARK)

# Cylindrical Glass Tube
fill_rect(vx1, vy1, vx2, vy2, D3_VAT_FLUID)
draw_line_v(vx1, vy1, vy2, D3_GLASS_RIM)
draw_line_v(vx1 + 1, vy1, vy2, D3_VAT_HI)
draw_line_v(vx2 - 1, vy1, vy2, D3_VAT_HI)
draw_line_v(vx2, vy1, vy2, D3_GLASS_RIM)

# Floating Embryo Inside Vat (center 43, 305)
ex, ey = 43, 305
fill_rect(ex - 6, ey - 10, ex + 6, ey + 8, D3_EMBRYO)
# Curved fetal spine and head
fill_rect(ex - 8, ey - 6, ex - 4, ey + 4, D3_EMBRYO)
pix[ex - 2, ey - 5] = (140, 180, 160, 255) # Dim glowing eye
# Aeration bubbles inside vat
pix[ex - 4, ey + 18] = D3_VAT_HI
pix[ex + 3, ey + 12] = D3_VAT_HI
pix[ex - 2, ey - 18] = D3_VAT_HI

# Chemical supply hoses feeding vat top
draw_line_v(34, 245, vy1 - 5, STEEL_MID)
draw_line_v(52, 245, vy1 - 5, STEEL_MID)

# Deck 3 Right: Containment Stencil & Sample Rack
# Stencil "BAY 04" on wall
# 'B'
fill_rect(118, 265, 122, 275, STEEL_HI)
pix[123, 267] = STEEL_HI; pix[123, 273] = STEEL_HI
# 'A'
fill_rect(126, 265, 130, 275, STEEL_HI)
draw_line_h(127, 129, 270, D3_WALL)
# 'Y'
pix[133, 265] = STEEL_HI; pix[137, 265] = STEEL_HI
pix[134, 267] = STEEL_HI; pix[136, 267] = STEEL_HI
fill_rect(135, 269, 135, 275, STEEL_HI)
# '0' '4'
fill_rect(142, 265, 146, 275, STEEL_HI); fill_rect(143, 267, 145, 273, D3_WALL)
fill_rect(149, 265, 153, 275, STEEL_HI); fill_rect(150, 265, 152, 269, D3_WALL)

# Sample jar wall rack (x: 114..156, y: 295..315)
fill_rect(114, 300, 156, 302, STEEL_DARK)
draw_line_h(114, 156, 300, STEEL_HI)
# Specimen jars sitting on shelf
for jx in [118, 128, 138, 148]:
    fill_rect(jx, 292, jx + 5, 299, D3_VAT_FLUID)
    draw_line_h(jx, jx + 5, 292, STEEL_WHITE) # metal cap
    pix[jx + 2, 295] = (160, 90, 80, 255)     # specimen tissue

# Floor drain grate on right deck (y: 350..354, x: 125..145)
fill_rect(125, 350, 145, 354, DEEP_VOID)
for gx in range(127, 145, 3):
    draw_line_v(gx, 350, 354, STEEL_DARK)

# =========================================================================
# 6. DECK 4: SPECIMEN NURSERY B (y: 365..475) - Containment Rupture & Chitin
# =========================================================================
fill_rect(18, 365, 73, 475, D4_WALL)
fill_rect(106, 365, 161, 475, D4_WALL)

# Deck 4 Left: Violently Shattered Incubation Vat
vx1, vx2, vy1, vy2 = 28, 58, 385, 465
# Snapped brass collars
fill_rect(vx1 - 3, vy1 - 5, vx2 + 3, vy1, STEEL_DARK)
draw_line_h(vx1 - 3, vx2 + 3, vy1 - 5, STEEL_HI)
fill_rect(vx1 - 3, vy2, vx2 + 3, vy2 + 5, STEEL_DARK)

# Ruptured glass teeth jagged spikes (bottom and sides)
for sx in range(vx1, vx2 + 1):
    tooth_h = abs(sx - (vx1 + vx2)//2) % 7 + 4
    for ty in range(vy2 - tooth_h, vy2):
        pix[sx, ty] = D4_GLASS_SHD
# Top jagged glass teeth hanging down
for sx in range(vx1, vx2 + 1):
    tooth_h = (sx * 3) % 8 + 3
    for ty in range(vy1, vy1 + tooth_h):
        pix[sx, ty] = D4_GLASS_SHD

# Spilled slime on deck floor (y: 466..474, x: 20..70)
fill_rect(20, 468, 70, 474, D4_SLIME)
for gsx in [24, 38, 49, 62]: # glass shards embedded in slime
    pix[gsx, 470] = D4_GLASS_SHD
    pix[gsx + 1, 471] = STEEL_WHITE

# Snapped restraint cuffs dangling empty inside broken vat
draw_line_v(38, vy1 + 2, vy1 + 18, STEEL_DARK); pix[38, vy1 + 18] = STEEL_HI
draw_line_v(48, vy1 + 2, vy1 + 16, STEEL_DARK); pix[48, vy1 + 16] = STEEL_HI

# Deck 4 Right: Alien Chitin Infestation & Pulsating Egg Sacs
# Creeping chitinous carapace spreading over bulkhead (x: 120..161, y: 390..474)
for cy in range(390, 475):
    for cx in range(120, 162):
        # Organic procedural cluster pattern
        val = ((cx * 7) ^ (cy * 11)) % 17
        if cx > 140 or (cx > 125 and val < 10) or val < 4:
            pix[cx, cy] = D4_CHITIN_DK
        if cx > 148 and val in (1, 2, 3, 5):
            pix[cx, cy] = D4_CHITIN_MD

# Cluster of 3 large pulsating alien egg sacs nestled in the corner
def draw_egg(ex, ey, rx, ry):
    for py in range(ey - ry, ey + ry + 1):
        for px in range(ex - rx, ex + rx + 1):
            if ((px - ex)/float(rx))**2 + ((py - ey)/float(ry))**2 <= 1.0:
                pix[px, py] = D4_CHITIN_HI
            if ((px - ex)/float(rx))**2 + ((py - ey)/float(ry))**2 <= 0.45:
                pix[px, py] = D4_EGG_CORE

draw_egg(146, 450, 8, 12)
draw_egg(134, 456, 7, 10)
draw_egg(154, 458, 6, 9)

# Chitin tendril extending into the central shaft
for tx_step in range(16):
    pix[106 - tx_step, 430 + (tx_step // 3)] = D4_CHITIN_MD
    pix[106 - tx_step, 431 + (tx_step // 3)] = D4_CHITIN_DK

# Flashing red emergency klaxon fixture on right bulkhead
fill_rect(112, 375, 118, 382, (180, 40, 50, 255))
pix[115, 378] = STEEL_WHITE

# =========================================================================
# 7. DECK 5: REACTOR SUMP (y: 485..595) - Industrial Ruin & Voltage Sparks
# =========================================================================
fill_rect(18, 485, 73, 595, D5_WALL)
fill_rect(106, 485, 161, 595, D5_WALL)

# Deep flooded toxic sump water at bottom (y: 565..595)
fill_rect(18, 565, 73, 595, D5_SUMP_H2O)
fill_rect(106, 565, 161, 595, D5_SUMP_H2O)
draw_line_h(18, 73, 565, D5_RUST_MD)
draw_line_h(106, 161, 565, D5_RUST_MD)

# Deck 5 Left: Ruptured Coolant Piping & Venting Steam
# Heavy vertical coolant conduit (x: 32..42, width 10)
fill_rect(32, 485, 42, 580, D5_RUST_DK)
draw_line_v(32, 485, 580, D5_RUST_MD)
draw_line_v(42, 485, 580, STEEL_DARK)
# Rupture seam in pipe (y: 520..532)
fill_rect(33, 520, 41, 532, DEEP_VOID)
# Scalding steam / radioactive vapor billow
for sy in range(512, 542):
    for sx in range(43, 68):
        d_val = ((sx - 43) * 3 + (sy - 526) * 5) % 11
        if d_val < 4:
            pix[sx, sy] = (80, 85, 110, 255) # steam cloud
        elif d_val < 7:
            pix[sx, sy] = (50, 55, 80, 255)

# Catwalk girder above sump water (y: 550..554)
draw_line_h(18, 73, 550, STEEL_HI)
fill_rect(18, 551, 73, 554, STEEL_DARK)
for cx in range(20, 73, 4):
    pix[cx, 552] = DEEP_VOID # catwalk mesh hole

# Deck 5 Right: Reactor Housing & Severed High-Voltage Sparking Cables
# Lead radiation shielded reactor enclosure (x: 124..161, y: 495..575)
fill_rect(124, 495, 161, 575, STEEL_DARK)
draw_line_v(124, 495, 575, STEEL_HI)
draw_line_h(124, 161, 495, STEEL_HI)
# Yellow/black radioactive hazard symbol on reactor face
fill_rect(138, 515, 148, 525, (160, 135, 40, 255))
pix[143, 520] = DEEP_VOID

# Severed high-voltage cable bundles dangling from ceiling into the water
# Cable 1
for cy in range(485, 568):
    cx = int(114 + 3 * ((cy // 12) % 2))
    pix[cx, cy] = STEEL_BASE
    pix[cx + 1, cy] = STEEL_DARK
# Electric spark discharge arcing into flooded water surface (at 116, 567)
pix[116, 567] = D5_SPARK_HI
pix[115, 566] = D5_SPARK_BL; pix[117, 566] = D5_SPARK_BL
pix[116, 568] = D5_SPARK_HI; pix[118, 568] = D5_SPARK_BL
pix[114, 567] = D5_SPARK_BL; pix[119, 567] = STEEL_WHITE

# Corroded rust streaks bleeding down right wall
for ry in range(500, 565):
    if ry % 3 == 0:
        pix[120, ry] = D5_RUST_MD
        pix[121, ry] = D5_RUST_DK

# =========================================================================
# 8. DECK 6: THE TRENCH BREACH (y: 605..719) - Basalt Trench & The Abyssal Lair
# =========================================================================
# The bottom deck is completely crushed and torn into the ocean trench!
# Background is abyssal black oceanic void
fill_rect(0, 605, W - 1, 719, ABYSS_BLACK)

# Deck 6 Left: Crumpled Station Hull Shredded by Jagged Basalt Rock
# Torn metal bulkhead remnants (crushed like tin foil)
for y in range(605, 660):
    crumple_x = int(22 + 6 * ((y // 6) % 3) + ((y * 7) % 5))
    for x in range(10, min(73, crumple_x)):
        pix[x, y] = STEEL_BASE if x > 14 else STEEL_DARK
    pix[crumple_x, y] = STEEL_HI # jagged torn edge

# Massive basalt trench rock pillars erupting upward from abyss (x: 25..75, y: 640..719)
for by in range(640, 720):
    rock_top_x = 20 + int((720 - by) * 0.45)
    for bx in range(rock_top_x, 78):
        # Basalt crag shading
        c_val = ((bx * 13) ^ (by * 7)) % 9
        pix[bx, by] = D6_BASALT_HI if c_val in (0, 1) else D6_BASALT

# Ladder shaft snaps and terminates into the abyss at y = 660!
for y in range(660, 720):
    # Erase the shaft walls into void
    for x in range(74, 106):
        pix[x, y] = ABYSS_BLACK
# Mangled snapped ladder rung teeth jutting into void at y = 660
pix[85, 661] = STEEL_HI; pix[86, 662] = STEEL_DARK
pix[95, 661] = STEEL_HI; pix[94, 663] = STEEL_DARK

# Deck 6 Right: The Abyssal Oceanic Trench & Lurking Eldritch Strain
# Seafloor hydrothermal vent chimney (x: 130..152, y: 670..719)
fill_rect(134, 680, 148, 719, D6_BASALT)
fill_rect(136, 672, 146, 680, D6_BASALT_HI)
# Vent opening spewing superheated magma glow & black smoker cloud
fill_rect(138, 670, 144, 673, D6_VENT_RED)
pix[140, 671] = D6_VENT_HI; pix[141, 671] = D6_VENT_HI
# Billowing black smoker mineral plume rising into ocean (y: 625..670)
for vy in range(625, 670):
    spread = int((670 - vy) * 0.35)
    for vx in range(141 - spread, 141 + spread + 1):
        if ((vx * 17) ^ (vy * 13)) % 7 < 3:
            pix[vx, vy] = D6_VENT_SMK

# Volcanic thermal vent glow radiating in seabed fracture
for fy in range(695, 719):
    for fx in range(95, 130):
        if ((fx - 112)/18.0)**2 + ((fy - 708)/8.0)**2 <= 1.0:
            pix[fx, fy] = D6_VENT_RED if fy % 2 == 0 else (55, 18, 25, 255)

# Lurking Ancient Strain: Multiple glowing predatory eyes in the abyss
# Eye Pair 1 (in deep trench darkness x: 110, y: 642)
pix[108, 642] = D6_EYE_GLOW; pix[112, 642] = D6_EYE_GLOW
pix[108, 643] = (90, 25, 38, 255); pix[112, 643] = (90, 25, 38, 255)

# Eye Pair 2 (larger, deeper in trench x: 156, y: 635)
pix[154, 635] = D6_EYE_GLOW; pix[158, 635] = D6_EYE_GLOW
pix[154, 636] = D6_VENT_HI; pix[158, 636] = D6_VENT_HI

# Giant spiny alien tendril limb coiled around the shattered foundation girder (x: 110..165, y: 650..685)
for t_step in range(40):
    tx = 115 + t_step
    ty = int(665 + 10 * ((t_step / 15.0) - 1.2)**2)
    if 0 <= tx < W and 0 <= ty < H:
        pix[tx, ty] = D4_CHITIN_MD
        pix[tx, ty + 1] = D4_CHITIN_DK
        if t_step % 6 == 0: # dorsal spike
            pix[tx, ty - 1] = D4_CHITIN_HI
            pix[tx, ty - 2] = STEEL_WHITE

# =========================================================================
# FINAL VERIFICATION & SAVE
# =========================================================================
# Assert 100% binary alpha
alphas = [p[3] for p in im.getdata()]
non_binary = [a for a in alphas if 0 < a < 255]
assert len(non_binary) == 0, f"Found {len(non_binary)} non-binary alpha pixels!"
assert im.size == (180, 720), f"Invalid size {im.size}!"

out_path = os.path.join(OUT_DIR, "descent_section.png")
im.save(out_path)
print(f"Masterpiece descent diorama generated successfully: {out_path} ({W}x{H})")
