#!/usr/bin/env python3
"""
craft_clean_descent_masterpiece.py
Creates an authentic, clean, 16-bit pixel-art descent diorama (180x720) with:
- Strict 2D side-view cutaway architectural structure (NO isometric perspective mismatch)
- Exact color alignment per deck matching the game's actual palettes
- Isolated model-generated pixel art props placed with exact bounding boxes (NO floating, NO clipping)
- Central vertical descent shaft cleanly contained between x=74..106 (NO vertical scratch lines across rooms)
- Spooky, ominous atmosphere with high detail: incubation vats, alien embryos, shattered glass teeth,
  creeping chitin egg sacs, sparking cables, hydrothermal vents, tentacles, and glowing predatory eyes.
Strict 100% binary alpha, 180x720, zero anti-aliased fringe.
"""

import os
from PIL import Image

OUT_DIR = "assets/world_review/descent"
os.makedirs(OUT_DIR, exist_ok=True)

PROPS_PATH = "assets/world_review/descent/raw_generated/props.png"
ABYSS_PATH = "assets/world_review/descent/raw_generated/abyss.png"

props_raw = Image.open(PROPS_PATH).convert("RGBA")
abyss_raw = Image.open(ABYSS_PATH).convert("RGBA")

# 1. Clean magenta transparency keyer (100% binary alpha)
def key_magenta(img, thresh_r=170, thresh_g=70, thresh_b=170):
    img = img.copy()
    pixdata = img.load()
    w, h = img.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = pixdata[x, y]
            if r > thresh_r and g < thresh_g and b > thresh_b:
                pixdata[x, y] = (0, 0, 0, 0)
            else:
                pixdata[x, y] = (r, g, b, 255)
    return img

props_keyed = key_magenta(props_raw)
abyss_keyed = key_magenta(abyss_raw)

# 2. Extract isolated model-generated props with exact bounding boxes
def extract_prop(img, bbox):
    crop = img.crop(bbox)
    # Trim empty transparent border
    box = crop.getbbox()
    if box:
        return crop.crop(box)
    return crop

# Sprite 0: Bio-Incubation Vat with Embryo (bbox: 28, 32 to 340, 740)
prop_vat = extract_prop(props_keyed, (28, 32, 340, 740))

# Sprite 1: Shattered Containment Tank with Jagged Teeth (bbox: 376, 32 to 740, 424)
prop_shattered_vat = extract_prop(props_keyed, (376, 32, 740, 424))

# Sprite 9/2: Bolted Circular Ocean Porthole & Pressure Door (bbox: 1148, 292 to 1336, 484)
prop_porthole = extract_prop(props_keyed, (1148, 292, 1336, 484))

# Sprite 10: Flooded Bunk Bed & Crew Lockers (bbox: 368, 432 to 540, 740)
prop_bunks_lockers = extract_prop(props_keyed, (368, 432, 540, 740))

# Sprite 11: Dual CRT Monitoring Terminal Console (bbox: 596, 432 to 1028, 740)
prop_crt_console = extract_prop(props_keyed, (596, 432, 1028, 740))

# Circular Dials & Biohazard Symbols (bbox: 1192, 504 to 1268, 580)
prop_biohazard = extract_prop(props_keyed, (1192, 504, 1268, 580))
prop_dial = extract_prop(props_keyed, (1284, 512, 1344, 572))

# From abyss.png: Extract Chitin Egg Cluster, Tentacles, Volcanic Vents, and Predatory Eyes
# Top-right chitin mass & eggs
prop_chitin_eggs = extract_prop(abyss_keyed, (800, 40, 1340, 360))
# Spiny alien tentacles
prop_tentacles = extract_prop(abyss_keyed, (680, 200, 1360, 760))
# Hydrothermal vent & black smoker chimney
prop_vent_chimney = extract_prop(abyss_keyed, (40, 320, 640, 760))
# Predatory glowing eyes cluster
prop_eyes = extract_prop(abyss_keyed, (450, 450, 680, 650))

print("All individual model-generated props extracted cleanly.")

# 3. Canvas Setup: 180 x 720 (6 decks of 180 x 120)
W, H = 180, 720
im = Image.new("RGBA", (W, H), (11, 10, 31, 255))
pix = im.load()

# Palette Constants (strict game depth color alignment)
# Deck 1: Intake Deck (Steel Blue)
D1_BG = (35, 32, 85, 255)       # #232055
D1_MID = (47, 43, 107, 255)     # #2F2B6B
D1_HI = (58, 76, 143, 255)      # #3A4C8F

# Deck 2: Habitation Ring (Grey-Violet)
D2_BG = (51, 42, 69, 255)       # #332A45
D2_MID = (66, 55, 88, 255)      # #423758
D2_WATER = (22, 18, 38, 255)

# Deck 3: Specimen Nursery A (Clinical Desaturated Teal)
D3_BG = (31, 50, 56, 255)       # #1F3238
D3_MID = (43, 68, 76, 255)      # #2B444C
D3_HI = (57, 88, 97, 255)       # #395861

# Deck 4: Specimen Nursery B (Chitin Dark Violet)
D4_BG = (38, 30, 56, 255)       # #261E38
D4_MID = (66, 45, 84, 255)      # #422D54
D4_SLIME = (35, 75, 60, 255)

# Deck 5: Reactor Sump (Rusted Industrial Brown-Violet)
D5_BG = (58, 35, 38, 255)       # #3A2326
D5_MID = (77, 44, 49, 255)      # #4D2C31
D5_SUMP = (24, 16, 22, 255)

# Deck 6: Trench Breach & Endless (Near-Black Basalt & Magma Void)
D6_BG = (16, 19, 28, 255)       # #10131C (Basalt)
D6_ABYSS = (7, 6, 15, 255)      # #07060F (Abyss)
D6_VENT_RED = (90, 32, 40, 255) # #5A2028

STEEL_BOLT = (154, 150, 190, 255) # #9A96BE

# 4. Fill Each Deck with Its Exact Game Background Color
def fill_box(x1, y1, x2, y2, col):
    for y in range(max(0, y1), min(H, y2 + 1)):
        for x in range(max(0, x1), min(W, x2 + 1)):
            pix[x, y] = col

# Left Room: x=14..74 (width 60), Right Room: x=106..166 (width 60)
fill_box(14, 0, 74, 119, D1_BG); fill_box(106, 0, 166, 119, D1_BG)
fill_box(14, 120, 74, 239, D2_BG); fill_box(106, 120, 166, 239, D2_BG)
fill_box(14, 240, 74, 359, D3_BG); fill_box(106, 240, 166, 359, D3_BG)
fill_box(14, 360, 74, 479, D4_BG); fill_box(106, 360, 166, 479, D4_BG)
fill_box(14, 480, 74, 599, D5_BG); fill_box(106, 480, 166, 599, D5_BG)
# Deck 6 is completely torn into the abyss
fill_box(0, 600, W - 1, 719, D6_ABYSS)

# 5. Clean Architectural Framing (Outer Hulls, Central Shaft, Decks)
# Outer hull armor plates (Decks 1-5)
for y in range(600):
    # Left outer hull (x: 0..13)
    for x in range(0, 4): pix[x, y] = D6_ABYSS
    for x in range(4, 12): pix[x, y] = D1_MID
    pix[12, y] = D1_HI; pix[13, y] = (22, 20, 58, 255)
    
    # Right outer hull (x: 167..179)
    pix[167, y] = (22, 20, 58, 255); pix[168, y] = D1_HI
    for x in range(169, 176): pix[x, y] = D1_MID
    for x in range(176, W): pix[x, y] = D6_ABYSS
    
    # Armor rivets every 16px
    if y % 16 == 0:
        pix[8, y] = STEEL_BOLT
        pix[172, y] = STEEL_BOLT

# Central Vertical Elevator Shaft (x: 74..106, width 32px)
for y in range(600):
    # Left shaft I-Beam
    pix[74, y] = D1_HI; pix[75, y] = D1_MID; pix[76, y] = (22, 20, 58, 255)
    # Shaft interior void
    for x in range(77, 104): pix[x, y] = D6_ABYSS
    # Right shaft I-Beam
    pix[104, y] = (22, 20, 58, 255); pix[105, y] = D1_MID; pix[106, y] = D1_HI
    
    # Suspension cable lines in shaft
    pix[79, y] = STEEL_BOLT
    pix[101, y] = STEEL_BOLT
    # Ladder cog rungs down center of shaft
    if y % 6 in (0, 1):
        for rx in range(86, 95):
            pix[rx, y] = D1_HI if y % 6 == 0 else (22, 20, 58, 255)

# Horizontal Bulkhead Decks (y = 120, 240, 360, 480, 600)
for dy in [120, 240, 360, 480, 600]:
    for y in range(dy - 4, dy + 4):
        # Left room girder (x: 14..74)
        for x in range(14, 74):
            if y == dy - 4: pix[x, y] = D1_HI # floor surface highlight
            elif y in (dy - 3, dy - 2): pix[x, y] = D1_MID
            elif y in (dy - 1, dy): pix[x, y] = (35, 32, 85, 255)
            else: pix[x, y] = (16, 14, 38, 255)
        # Right room girder (x: 106..166)
        for x in range(106, 166):
            if y == dy - 4: pix[x, y] = D1_HI
            elif y in (dy - 3, dy - 2): pix[x, y] = D1_MID
            elif y in (dy - 1, dy): pix[x, y] = (35, 32, 85, 255)
            else: pix[x, y] = (16, 14, 38, 255)
    # Heavy hatch collars where shaft penetrates deck
    for hx in [72, 73, 107, 108]:
        for hy in range(dy - 6, dy + 6):
            pix[hx, hy] = D1_HI

print("Clean architectural framing and deck palettes constructed.")

# 6. Place Isolated Model-Generated Props (Carefully scaled & grounded per room)

# --- DECK 1 (Intake Deck, y: 0..120) ---
# Left: CRT Monitoring Terminal Console
# Scale to width 48, height 44, placed on floor at x=20, y=72 (floor at 116)
p_crt = prop_crt_console.resize((48, 44), Image.NEAREST)
im.paste(p_crt, (20, 72), p_crt)

# Right: Bolted Ocean Porthole
# Scale to 42x42, mounted on back wall at x=116, y=42
p_port = prop_porthole.resize((42, 42), Image.NEAREST)
im.paste(p_port, (116, 42), p_port)

# Circular pressure dial mounted on right wall
p_dial1 = prop_dial.resize((14, 14), Image.NEAREST)
im.paste(p_dial1, (110, 24), p_dial1)

# Yellow/black hazard boundary line on Deck 1 floor (y: 113)
for x in range(14, 74):
    if (x + 113) % 8 in (0, 1, 2): pix[x, 113] = (204, 170, 48, 255)
for x in range(106, 166):
    if (x + 113) % 8 in (0, 1, 2): pix[x, 113] = (204, 170, 48, 255)

# --- DECK 2 (Habitation Ring, y: 120..240) ---
# Flooded water on floor (y: 224..236)
fill_box(14, 224, 74, 236, D2_WATER)
fill_box(106, 224, 166, 236, D2_WATER)
for x in range(14, 74): pix[x, 224] = (66, 75, 120, 255)
for x in range(106, 166): pix[x, 224] = (66, 75, 120, 255)

# Left: Overturned crew bunk bed & open lockers
p_bunks = prop_bunks_lockers.resize((48, 54), Image.NEAREST)
im.paste(p_bunks, (20, 170), p_bunks)

# Right: Flooded galley table / communications desk
p_galley = prop_crt_console.resize((42, 38), Image.NEAREST)
# Tone it down to dark violet
p_galley_dark = p_galley.point(lambda c: int(c * 0.65))
im.paste(p_galley_dark, (118, 186), p_galley_dark)

# Condensation drips running down wall
for dy_drip in [140, 165, 195]:
    pix[138, dy_drip] = (120, 140, 190, 255)
    pix[150, dy_drip + 10] = (120, 140, 190, 255)

# --- DECK 3 (Specimen Nursery A, y: 240..360) ---
# Left: The Intact Bio-Incubation Vat with Embryo!
# Standing cleanly from y=254 to y=356 (height 102, width 42)
p_vat_clean = prop_vat.resize((44, 98), Image.NEAREST)
im.paste(p_vat_clean, (22, 258), p_vat_clean)

# Right: Biohazard research console, sample rack & circular biohazard decal
p_bio = prop_biohazard.resize((24, 24), Image.NEAREST)
im.paste(p_bio, (126, 252), p_bio)

# Research desk on floor
p_desk = prop_crt_console.resize((42, 38), Image.NEAREST)
im.paste(p_desk, (116, 318), p_desk)

# Chemical drainage trench on Deck 3 floor
for x in range(110, 160):
    pix[x, 353] = (20, 42, 45, 255)
    pix[x, 354] = (40, 85, 90, 255)

# --- DECK 4 (Specimen Nursery B, y: 360..480) ---
# Left: Violently Ruptured Containment Vat with Shattered Glass Teeth
p_shat = prop_shattered_vat.resize((46, 88), Image.NEAREST)
im.paste(p_shat, (20, 388), p_shat)

# Spilled green toxic slime on Deck 4 floor (y: 468..476)
fill_box(20, 470, 70, 476, D4_SLIME)
for sx in [26, 38, 52]:
    pix[sx, 472] = (159, 232, 255, 255) # glass shard glint

# Right: Organic Alien Chitin Mass & Pulsating Egg Sacs
# Cleanly grounded against right wall and floor (width 48, height 74)
p_chitin = prop_chitin_eggs.resize((50, 78), Image.NEAREST)
im.paste(p_chitin, (114, 398), p_chitin)

# --- DECK 5 (Reactor Sump, y: 480..600) ---
# Flooded radioactive sump water (y: 566..596)
fill_box(14, 566, 74, 596, D5_SUMP)
fill_box(106, 566, 166, 596, D5_SUMP)
for x in range(14, 74): pix[x, 566] = (90, 45, 45, 255)
for x in range(106, 166): pix[x, 566] = (90, 45, 45, 255)

# Left: Ruptured coolant piping & heavy wire catwalk
p_catwalk = prop_shattered_vat.resize((46, 44), Image.NEAREST).point(lambda c: int(c * 0.5))
im.paste(p_catwalk, (20, 522), p_catwalk)
# Steam cloud billow
for sy in range(500, 535):
    for sx in range(35, 68):
        if ((sx * 3) ^ (sy * 5)) % 7 < 3:
            pix[sx, sy] = (95, 90, 115, 255)

# Right: Severed high-voltage cables sparking into flooded sump
for cy in range(482, 566):
    cx = 126 + int(3 * ((cy // 10) % 2))
    pix[cx, cy] = (80, 45, 45, 255); pix[cx + 1, cy] = (30, 20, 25, 255)
# Electric spark arc into water (at 128, 566)
pix[128, 565] = (255, 255, 255, 255)
pix[127, 566] = (130, 200, 255, 255); pix[129, 566] = (130, 200, 255, 255)
pix[128, 567] = (255, 255, 255, 255)

# --- DECK 6 (The Trench Breach & Endless Abyss, y: 600..720) ---
# Smashed station hull crumpled into basalt rock
for by in range(600, 720):
    for bx in range(0, 70):
        # Basalt rock crags
        if ((bx * 7) ^ (by * 13)) % 11 < 4:
            pix[bx, by] = D6_BG
        else:
            pix[bx, by] = (24, 28, 42, 255)
# Ragged crumpled steel hull teeth jutting from rupture
for ty in range(600, 645):
    pix[14 + (ty % 5), ty] = D1_HI

# Right: Active Hydrothermal Vent Chimney & Volcanic Magma Fracture
p_vent = prop_vent_chimney.resize((56, 88), Image.NEAREST)
im.paste(p_vent, (108, 632), p_vent)

# Deep volcanic magma glow radiating in seabed fracture
for fy in range(692, 719):
    for fx in range(85, 145):
        d2 = ((fx - 115) / 22.0)**2 + ((fy - 706) / 9.0)**2
        if d2 <= 1.0:
            pix[fx, fy] = D6_VENT_RED if fy % 2 == 0 else (120, 38, 48, 255)

# Spiny Alien Tentacles reaching into the breached station
p_tent = prop_tentacles.resize((68, 86), Image.NEAREST)
im.paste(p_tent, (88, 620), p_tent)

# Multiple pairs of glowing predatory alien eyes watching from the pitch-black void!
# Pair 1 (amber-red, deep trench center: 88, 634)
pix[86, 634] = (255, 80, 80, 255); pix[90, 634] = (255, 80, 80, 255)
pix[86, 635] = (160, 30, 40, 255); pix[90, 635] = (160, 30, 40, 255)

# Pair 2 (violet, trench left: 34, 668)
pix[32, 668] = (200, 110, 255, 255); pix[36, 668] = (200, 110, 255, 255)

# Pair 3 (crimson, deep abyss right: 154, 642)
pix[152, 642] = (255, 60, 90, 255); pix[156, 642] = (255, 60, 90, 255)

# Pair 4 (cold cyan, bottom abyss: 122, 678)
pix[120, 678] = (124, 245, 208, 255); pix[124, 678] = (124, 245, 208, 255)

# Circular bio-luminescent ocular nodes in deep trench rock
for ox, oy in [(48, 688), (62, 702), (160, 695)]:
    pix[ox, oy] = (180, 70, 120, 255)
    pix[ox - 1, oy] = (100, 35, 60, 255); pix[ox + 1, oy] = (100, 35, 60, 255)
    pix[ox, oy - 1] = (100, 35, 60, 255); pix[ox, oy + 1] = (100, 35, 60, 255)

# 7. Final Polish: Strict Binary Alpha & Output
for y in range(H):
    for x in range(W):
        r, g, b, a = pix[x, y]
        if a < 128:
            pix[x, y] = (7, 6, 15, 255)
        else:
            pix[x, y] = (r, g, b, 255)

out_file = os.path.join(OUT_DIR, "descent_section.png")
im.save(out_file)
print(f"Clean masterpiece descent diorama saved to {out_file} ({im.size})")

# Assert binary alpha
alphas = [p[3] for p in im.getdata()]
assert len([a for a in alphas if 0 < a < 255]) == 0
assert im.size == (180, 720)
print("Binary alpha check passed cleanly.")
