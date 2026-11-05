#!/usr/bin/env python3
"""
craft_descent_section.py
Brief A-20: Descent card art cross-section strip
- File: assets/world/descent_section.png (180 x 720 px, 1 frame, anchor [90, 360])
- Depicts 6 decks stacked vertically:
  * Deck 1 (y: 0..120):   Intake Deck (clean steel, portholes, sealed hatch)
  * Deck 2 (y: 120..240): Habitation Ring (flooded living quarters, lockers)
  * Deck 3 (y: 240..360): Specimen Nursery A (intact bio-tanks, drainage)
  * Deck 4 (y: 360..480): Specimen Nursery B (burst tanks, chitin crust)
  * Deck 5 (y: 480..600): Reactor Sump (corroded plates, cable bundles, dim beacon)
  * Deck 6 (y: 600..720): Trench Breach (crushed hull, basalt trench rock, vent glow)
- Central vertical access conduit / ladder shaft running through all decks
- Strict value band #0B0A1F to #3A4C8F, binary alpha 100%
"""

import os
from PIL import Image

OUT_DIR = "assets/world_review/descent"
os.makedirs(OUT_DIR, exist_ok=True)

W, H = 180, 720
im = Image.new("RGBA", (W, H), (11, 10, 31, 255))
pix = im.load()

# Core Palettes
STEEL_HI = (58, 76, 143, 255)     # #3A4C8F
STEEL_MID = (47, 43, 107, 255)    # #2F2B6B
STEEL_BASE = (35, 32, 85, 255)    # #232055
STEEL_DARK = (20, 18, 48, 255)
VOID = (11, 10, 31, 255)          # #0B0A1F
ABYSS = (7, 6, 15, 255)           # #07060F
BOLT = (154, 150, 190, 255)       # #9A96BE

# Sector thematic accents
TEAL_DECK = (38, 54, 59, 255)     # Nursery teal
CHITIN = (77, 63, 99, 255)        # Chitin crust
RUST = (58, 35, 38, 255)          # Reactor rust
BEACON = (31, 49, 102, 255)       # Dim beacon
TRENCH_ROCK = (16, 19, 28, 255)   # Basalt rock
VENT_GLOW = (58, 30, 34, 255)     # Trench thermal vent
GLASS = (159, 232, 255, 255)      # Broken glass teeth

# 1. Outer Station Hull Shell (left wall x=10..22, right wall x=158..170)
for y in range(H):
    # Left outer hull
    for x in range(12, 22):
        pix[x, y] = STEEL_BASE
    pix[12, y] = STEEL_HI
    pix[21, y] = STEEL_DARK
    
    # Right outer hull
    for x in range(158, 168):
        pix[x, y] = STEEL_BASE
    pix[158, y] = STEEL_HI
    pix[167, y] = STEEL_DARK
    
    # Open ocean abyss outside hull
    for x in range(0, 12):
        pix[x, y] = ABYSS
    for x in range(168, W):
        pix[x, y] = ABYSS

# 2. Central Vertical Descent Shaft & Hatch Ladder (x=82..98)
for y in range(H):
    # Shaft walls
    pix[82, y] = STEEL_HI
    pix[97, y] = STEEL_DARK
    for x in range(83, 97):
        pix[x, y] = VOID
    # Ladder rungs every 8 pixels
    if y % 8 == 0:
        for x in range(86, 94):
            pix[x, y] = STEEL_HI
            pix[x, y + 1] = STEEL_DARK

# 3. Horizontal Bulkhead Deck Decks separating each level (y=120, 240, 360, 480, 600)
for dy in [120, 240, 360, 480, 600]:
    for y in range(dy - 4, dy + 5):
        for x in range(22, 158):
            if y == dy - 4:
                pix[x, y] = STEEL_HI
            elif y in (dy - 3, dy - 2):
                pix[x, y] = STEEL_BASE
            elif y in (dy - 1, dy):
                pix[x, y] = STEEL_MID
            elif y in (dy + 1, dy + 2):
                pix[x, y] = STEEL_DARK
            else:
                pix[x, y] = VOID
        # Rivets along deck plates
        if y == dy - 2:
            for rx in range(30, 80, 12):
                pix[rx, y] = BOLT
            for rx in range(104, 150, 12):
                pix[rx, y] = BOLT
    # Hatch collars at center shaft
    for hx in [80, 81, 98, 99]:
        for hy in range(dy - 6, dy + 7):
            pix[hx, hy] = STEEL_HI

# 4. Deck 1 Details (y: 6..115) - Intake Deck
# Clean observation deck, intake drainage manifold
for y in range(30, 90):
    for x in range(32, 60):
        pix[x, y] = STEEL_BASE
# Observation porthole
for y in range(45, 75):
    for x in range(120, 150):
        d2 = (x - 135)**2 + (y - 60)**2
        if d2 <= 14**2:
            pix[x, y] = (30, 45, 90, 255) if d2 <= 10**2 else STEEL_HI

# 5. Deck 2 Details (y: 126..235) - Habitation Ring
# Crew lockers and flooded bunks
for y in range(150, 210):
    for x in range(32, 70):
        pix[x, y] = (51, 42, 69, 255) # Warm violet-grey
    # Locker doors
    for lx in [38, 48, 58]:
        for ly in range(160, 205):
            pix[lx, ly] = STEEL_HI
            pix[lx + 6, ly] = STEEL_DARK
# Standing water on deck floor
for x in range(22, 82):
    pix[x, 233] = (16, 14, 38, 255)
    pix[x, 234] = (16, 14, 38, 255)

# 6. Deck 3 Details (y: 246..355) - Specimen Nursery A
# Cylindrical specimen incubation vats
for vx in [45, 125]:
    for y in range(265, 335):
        for x in range(vx - 14, vx + 15):
            d_edge = min(abs(x - (vx - 14)), abs(x - (vx + 14)))
            if d_edge <= 2:
                pix[x, y] = TEAL_DECK
            else:
                pix[x, y] = (25, 42, 46, 255) # Fluid
        # Vat top and bottom caps
        pix[vx - 10, 265] = STEEL_HI
        pix[vx - 10, 334] = STEEL_DARK

# 7. Deck 4 Details (y: 366..475) - Specimen Nursery B
# Burst specimen tank with chitin crust
for y in range(385, 455):
    for x in range(35, 65):
        pix[x, y] = ABYSS # Void of burst tank
    # Chitin growth spreading over right room
    for x in range(110, 150):
        if (x + y) % 3 == 0:
            pix[x, y] = CHITIN
# Shattered glass shards
for gx, gy in [(40, 458), (48, 459), (56, 457), (62, 460)]:
    pix[gx, gy] = GLASS

# 8. Deck 5 Details (y: 486..595) - Reactor Sump
# Heavy radiation shielding and corroded conduits
for y in range(505, 575):
    for x in range(30, 75):
        pix[x, y] = (46, 37, 56, 255) # Corroded sump
        if (x + y) % 5 == 0:
            pix[x, y] = RUST
# Emergency beacon housing
for y in range(520, 540):
    for x in range(125, 145):
        if (x - 135)**2 + (y - 530)**2 <= 8**2:
            pix[x, y] = BEACON

# 9. Deck 6 Details (y: 606..719) - Trench Breach
# Ruptured hull crushed inward into abyssal ocean trench
for y in range(606, 720):
    # Hull torn wide open
    for x in range(0, W):
        pix[x, y] = ABYSS
        # Basalt trench rock strata rising up from abyss
        if (x * 7 + y * 13) % 9 in (0, 1, 2):
            pix[x, y] = TRENCH_ROCK
        # Deep hydrothermal vent glow at the bottom floor (y=670..715)
        if y >= 670 and 60 <= x <= 120:
            d2 = ((x - 90) / 25.0)**2 + ((y - 695) / 18.0)**2
            if d2 <= 1.0:
                pix[x, y] = VENT_GLOW
    # Crumpled metal jagged teeth jutting from torn hull
    for ty in range(606, 650):
        pix[22 + (ty % 7), ty] = STEEL_HI
        pix[158 - (ty % 7), ty] = STEEL_HI

im.save(os.path.join(OUT_DIR, "descent_section.png"))
print("Saved descent_section.png successfully.")
