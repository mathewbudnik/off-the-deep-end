"""
Craft authentic 16-bit retro arcade pixel art Cryo-Stasis Containment Tubes:
1. assets/ui/archive/jar_dark.png  (32x104) - Inactive / uncatalogued evacuated cryo-tube with frost & condensation
2. assets/ui/archive/jar_lit.png   (32x104) - Active / catalogued illuminated cryo-tube with borosilicate glass, micro-bubbles, status LED
3. assets/ui/archive/jar_open.png  (32x89)  - Decompressed / opened cryo-tube with retracted sleeve and chrome specimen gantry
"""
import os
from PIL import Image, ImageDraw

OUTPUT_DIR = "/Users/mathewbudnik/daily-lab/assets/ui/archive"

# -----------------------------------------------------------------------------
# Color Palettes (Authentic 16-bit Industrial Deep-Sea Sci-Fi)
# -----------------------------------------------------------------------------
INK = (7, 6, 15, 255)         # 1px boundary outline
SHADOW = (18, 17, 28, 255)     # Deep cavity shadow
DARK_STEEL = (34, 32, 48, 255) # Cast titanium/steel shadow
MID_STEEL = (58, 54, 76, 255)  # Milled steel body
LIGHT_STEEL = (88, 83, 112, 255)# Steel highlight
EDGE_STEEL = (138, 131, 168, 255)# Specular metal edge
WHITE_METAL = (210, 205, 235, 255)# High specular metal gleam

COPPER_DARK = (112, 60, 32, 255)
COPPER_MID = (184, 106, 52, 255)
COPPER_LGT = (245, 162, 92, 255)

# Glass & Coolant Fluid (matches original lit tinting & reflections)
GLASS_RIM_DARK = (52, 74, 75, 255)
GLASS_RIM_MID = (78, 108, 105, 255)
GLASS_TINT_BASE = (182, 183, 187, 255) # Neutral base that multiplies cleanly with element colours
GLASS_HL_CYAN = (168, 220, 207, 255)
GLASS_HL_BRIGHT = (212, 238, 232, 255)
GLASS_HL_SPEC = (245, 252, 250, 255)
BUBBLE_EDGE = (140, 195, 185, 255)
BUBBLE_CORE = (230, 248, 245, 255)

# Dark / Inactive Glass (evacuated, murky, cold condensation)
DARK_GLASS_BG = (24, 33, 40, 255)
DARK_GLASS_MID = (38, 56, 58, 255)
DARK_GLASS_TINT = (55, 82, 80, 255)
DARK_FROST = (85, 120, 116, 255)

# Digital Readouts & LEDs
LED_GREEN = (51, 255, 178, 255)
LED_GREEN_GLOW = (24, 140, 95, 255)
LED_AMBER_OFF = (48, 38, 24, 255)
LED_AMBER_DIM = (160, 108, 38, 255)

DISPLAY_BG_LIT = (14, 24, 22, 255)
DISPLAY_GRID_LIT = (28, 54, 48, 255)
DISPLAY_BG_DARK = (16, 15, 24, 255)
DISPLAY_GRID_DARK = (28, 26, 38, 255)


def craft_tube_lit():
    im = Image.new("RGBA", (32, 104), (0, 0, 0, 0))
    p = im.load()

    # 1. TOP BULKHEAD & PNEUMATIC COLLAR (y: 0..19)
    # ---------------------------------------------
    # Copper Coolant Feed Line across top
    for x in range(8, 24):
        p[x, 0] = INK
        p[x, 1] = COPPER_LGT if 10 <= x <= 21 else COPPER_MID
        p[x, 2] = COPPER_DARK
        p[x, 3] = INK

    # Top hydraulic cap plate (x: 4..27, y: 3..7)
    for y in range(3, 8):
        for x in range(4, 28):
            if x == 4 or x == 27 or y == 3 or y == 7:
                p[x, y] = INK
            elif y == 4:
                p[x, y] = EDGE_STEEL if x < 20 else LIGHT_STEEL
            elif y == 5:
                p[x, y] = LIGHT_STEEL if x < 18 else MID_STEEL
            else:
                p[x, y] = DARK_STEEL

    # Main pneumatic containment collar (x: 2..29, y: 7..17)
    for y in range(7, 18):
        for x in range(2, 30):
            if x == 2 or x == 29 or y == 7 or y == 17:
                p[x, y] = INK
            elif y == 8:
                p[x, y] = WHITE_METAL if 6 <= x <= 14 else EDGE_STEEL
            elif y == 9:
                p[x, y] = EDGE_STEEL if x < 18 else LIGHT_STEEL
            elif y in (10, 11, 12):
                p[x, y] = LIGHT_STEEL if x < 15 else MID_STEEL
            elif y in (13, 14, 15):
                p[x, y] = MID_STEEL if x < 16 else DARK_STEEL
            else:
                p[x, y] = DARK_STEEL

    # Hex Bolts on Top Collar
    for bx in (5, 26):
        p[bx, 10] = WHITE_METAL
        p[bx + 1, 10] = EDGE_STEEL
        p[bx, 11] = LIGHT_STEEL
        p[bx + 1, 11] = DARK_STEEL

    # Side Pressure Relief Exhaust Ports (left: 0..2, right: 29..31, y: 11..14)
    for y in range(11, 15):
        p[0, y] = INK; p[1, y] = MID_STEEL; p[2, y] = SHADOW
        p[29, y] = SHADOW; p[30, y] = MID_STEEL; p[31, y] = INK
    p[1, 11] = EDGE_STEEL; p[30, 11] = EDGE_STEEL

    # Central Illuminated Status Diode
    p[15, 11] = LED_GREEN_GLOW
    p[16, 11] = LED_GREEN_GLOW
    p[15, 12] = LED_GREEN
    p[16, 12] = (220, 255, 240, 255) # hot gleam
    p[15, 13] = LED_GREEN
    p[16, 13] = LED_GREEN

    # Upper Neoprene Containment Gasket & Flange (y: 18..19)
    for x in range(3, 29):
        p[x, 18] = INK
        p[x, 19] = (20, 19, 28, 255)

    # 2. REINFORCED BOROSILICATE GLASS CYLINDER (y: 20..84)
    # -----------------------------------------------------
    for y in range(20, 85):
        # Outer boundary outline
        p[2, y] = INK
        p[29, y] = INK
        # Outer glass rim shading
        p[3, y] = GLASS_RIM_MID
        p[28, y] = GLASS_RIM_DARK

        # Main glass chamber neutral fill (receptive to .ar-tint)
        for x in range(4, 28):
            p[x, y] = GLASS_TINT_BASE

        # Specular Curved Highlight (Curvature of Cylinder on Left)
        p[4, y] = GLASS_HL_BRIGHT
        p[5, y] = GLASS_HL_CYAN
        if y in range(25, 38) or y in range(55, 70):
            p[4, y] = GLASS_HL_SPEC # extra white glint streak

        # Secondary subtle refraction reflection on right
        p[27, y] = (165, 180, 182, 255)

    # Etched Fluid Volume Graduation Ticks (- - -)
    for ty in (34, 48, 62, 76):
        for tx in (7, 8, 9, 22, 23, 24):
            p[tx, ty] = (140, 155, 156, 255)

    # Rising Micro-Bubbles suspended in fluid
    bubbles = [
        (10, 28), (11, 28), (10, 29),
        (22, 38), (23, 38), (22, 39),
        (8, 50),
        (19, 60), (20, 60),
        (13, 72), (14, 72), (13, 73),
        (23, 79)
    ]
    for bx, by in bubbles:
        p[bx, by] = BUBBLE_CORE
        if bx + 1 < 28: p[bx + 1, by] = BUBBLE_EDGE

    # Top Suspension Needles / Bio-tethers extending into liquid
    for y in range(20, 26):
        p[12, y] = DARK_STEEL
        p[19, y] = DARK_STEEL
    p[12, 26] = LIGHT_STEEL
    p[19, 26] = LIGHT_STEEL

    # 3. LOWER DRAINAGE COLLAR & DECK MOUNT (y: 85..103)
    # --------------------------------------------------
    # Lower Neoprene Sealing Gasket (y: 85..86)
    for x in range(2, 30):
        p[x, 85] = INK
        p[x, 86] = (22, 20, 32, 255)

    # Fluid drainage basin collar with drainage ports (y: 87..90)
    for y in range(87, 91):
        for x in range(2, 30):
            if x == 2 or x == 29 or y == 87 or y == 90:
                p[x, y] = INK
            elif y == 88:
                p[x, y] = EDGE_STEEL if x < 16 else LIGHT_STEEL
            else:
                p[x, y] = MID_STEEL if x < 18 else DARK_STEEL
    # Drainage holes
    p[6, 89] = SHADOW; p[7, 89] = SHADOW
    p[24, 89] = SHADOW; p[25, 89] = SHADOW

    # Heavy Submarine Pedestal Collar (y: 91..93)
    for y in range(91, 94):
        for x in range(1, 31):
            if x == 1 or x == 30 or y == 91:
                p[x, y] = INK
            elif y == 92:
                p[x, y] = WHITE_METAL if 6 <= x <= 14 else EDGE_STEEL
            else:
                p[x, y] = LIGHT_STEEL if x < 18 else MID_STEEL

    # Digital LED Cathode Matrix Plate Housing (x: 5..26, y: 94..101)
    for y in range(94, 102):
        for x in range(5, 27):
            if x == 5 or x == 26 or y == 94 or y == 101:
                p[x, y] = INK
            elif x in (6, 25) or y in (95, 100):
                p[x, y] = DISPLAY_GRID_LIT
            else:
                p[x, y] = DISPLAY_BG_LIT

    # Anchor Hex Bolts on Deck Flange (Left & Right)
    for bx in (2, 28):
        p[bx, 96] = WHITE_METAL
        p[bx + 1, 96] = EDGE_STEEL
        p[bx, 97] = LIGHT_STEEL
        p[bx + 1, 97] = DARK_STEEL
        p[bx, 98] = INK
        p[bx + 1, 98] = INK

    # Base deck plate resting flat on shelf (y: 102..103)
    for y in range(102, 104):
        for x in range(0, 32):
            if y == 103 or x in (0, 31):
                p[x, y] = INK
            else:
                p[x, y] = MID_STEEL if x < 18 else DARK_STEEL

    return im


def craft_tube_dark():
    im = Image.new("RGBA", (32, 104), (0, 0, 0, 0))
    p = im.load()

    # 1. TOP BULKHEAD & PNEUMATIC COLLAR (Inactive / Unpowered)
    for x in range(8, 24):
        p[x, 0] = INK
        p[x, 1] = (65, 52, 45, 255)
        p[x, 2] = (38, 30, 26, 255)
        p[x, 3] = INK

    for y in range(3, 8):
        for x in range(4, 28):
            if x == 4 or x == 27 or y == 3 or y == 7:
                p[x, y] = INK
            elif y == 4:
                p[x, y] = (50, 48, 62, 255)
            else:
                p[x, y] = (25, 23, 34, 255)

    for y in range(7, 18):
        for x in range(2, 30):
            if x == 2 or x == 29 or y == 7 or y == 17:
                p[x, y] = INK
            elif y == 8:
                p[x, y] = (62, 58, 75, 255) if x < 16 else (42, 39, 54, 255)
            elif y in (9, 10, 11):
                p[x, y] = (42, 39, 54, 255) if x < 18 else (28, 26, 38, 255)
            else:
                p[x, y] = (22, 20, 30, 255)

    # Hex bolts
    for bx in (5, 26):
        p[bx, 10] = (65, 62, 80, 255)
        p[bx + 1, 10] = (45, 42, 58, 255)
        p[bx, 11] = (30, 28, 40, 255)
        p[bx + 1, 11] = INK

    # Unpowered dark status diode
    p[15, 11] = (18, 24, 22, 255)
    p[16, 11] = (18, 24, 22, 255)
    p[15, 12] = (28, 38, 34, 255)
    p[16, 12] = (28, 38, 34, 255)
    p[15, 13] = (18, 24, 22, 255)
    p[16, 13] = (18, 24, 22, 255)

    for x in range(3, 29):
        p[x, 18] = INK
        p[x, 19] = (16, 15, 22, 255)

    # 2. EVACUATED / FROSTY MURKY GLASS CHAMBER (y: 20..84)
    # -----------------------------------------------------
    for y in range(20, 85):
        p[2, y] = INK
        p[29, y] = INK
        p[3, y] = (30, 42, 45, 255)
        p[28, y] = (20, 28, 30, 255)

        for x in range(4, 28):
            p[x, y] = DARK_GLASS_BG

        # Condensation and frost patterns
        if (x + y * 3) % 7 == 0:
            p[x, y] = DARK_GLASS_MID

        p[4, y] = DARK_GLASS_TINT
        p[5, y] = DARK_GLASS_MID

    # Icy frost crystals / condensation streaks along inner glass
    for y in range(24, 82, 3):
        fx = 6 + (y * 7) % 18
        if fx < 27:
            p[fx, y] = DARK_FROST
            if fx + 1 < 27: p[fx + 1, y] = DARK_GLASS_TINT

    # 3. LOWER COLLAR & BASE MOUNT (Inactive)
    for x in range(2, 30):
        p[x, 85] = INK
        p[x, 86] = (18, 17, 24, 255)

    for y in range(87, 91):
        for x in range(2, 30):
            if x == 2 or x == 29 or y == 87 or y == 90:
                p[x, y] = INK
            elif y == 88:
                p[x, y] = (45, 42, 58, 255)
            else:
                p[x, y] = (25, 23, 34, 255)

    for y in range(91, 94):
        for x in range(1, 31):
            if x == 1 or x == 30 or y == 91:
                p[x, y] = INK
            elif y == 92:
                p[x, y] = (50, 48, 65, 255)
            else:
                p[x, y] = (28, 26, 38, 255)

    # Inactive Cathode Display showing dim '?' phosphor
    for y in range(94, 102):
        for x in range(5, 27):
            if x == 5 or x == 26 or y == 94 or y == 101:
                p[x, y] = INK
            elif x in (6, 25) or y in (95, 100):
                p[x, y] = DISPLAY_GRID_DARK
            else:
                p[x, y] = DISPLAY_BG_DARK

    # Dim unpowered cathode amber '?'
    q_pixels = [(14, 96), (15, 96), (16, 96), (17, 96),
                (17, 97), (15, 98), (16, 98),
                (15, 99),
                (15, 100)]
    for qx, qy in q_pixels:
        p[qx, qy] = LED_AMBER_OFF

    for bx in (2, 28):
        p[bx, 96] = (48, 45, 60, 255)
        p[bx + 1, 96] = (35, 32, 45, 255)
        p[bx, 97] = (25, 23, 34, 255)
        p[bx + 1, 97] = INK
        p[bx, 98] = INK
        p[bx + 1, 98] = INK

    for y in range(102, 104):
        for x in range(0, 32):
            p[x, y] = INK if y == 103 or x in (0, 31) else (24, 22, 32, 255)

    return im


def craft_tube_open():
    # 32x89 image: aligns with bottom of 104px container (15px retracted top collar)
    im = Image.new("RGBA", (32, 89), (0, 0, 0, 0))
    p = im.load()

    # 1. RETRACTED GLASS SLEEVE & OPEN UPPER HOUSING (y: 0..14)
    # The sleeve has slid up into the collar; fluid drainage seals are vented
    for y in range(0, 12):
        for x in range(3, 29):
            if x == 3 or x == 28 or y == 0:
                p[x, y] = INK
            elif y == 1:
                p[x, y] = WHITE_METAL if x < 16 else EDGE_STEEL
            elif y == 2:
                p[x, y] = EDGE_STEEL if x < 18 else LIGHT_STEEL
            elif y in (3, 4, 5):
                p[x, y] = LIGHT_STEEL if x < 16 else MID_STEEL
            else:
                p[x, y] = DARK_STEEL

    # Exhaust relief ports venting steam
    for y in range(4, 9):
        p[1, y] = INK; p[2, y] = EDGE_STEEL
        p[29, y] = EDGE_STEEL; p[30, y] = INK

    # Open Sealing Ring (y: 12..14)
    for x in range(4, 28):
        p[x, 12] = INK
        p[x, 13] = SHADOW
        p[x, 14] = (28, 25, 38, 255)

    # 2. EXPOSED SPECIMEN GANTRY & PNEUMATIC ARMATURE (y: 15..69)
    # ------------------------------------------------------------
    # Side structural guide rails
    for y in range(15, 70):
        p[3, y] = INK; p[4, y] = EDGE_STEEL; p[5, y] = MID_STEEL; p[6, y] = SHADOW
        p[25, y] = SHADOW; p[26, y] = MID_STEEL; p[27, y] = EDGE_STEEL; p[28, y] = INK

    # Central chrome specimen gantry column (y: 34..69)
    for y in range(34, 70):
        p[13, y] = INK
        p[14, y] = WHITE_METAL if y < 45 else EDGE_STEEL
        p[15, y] = LIGHT_STEEL
        p[16, y] = MID_STEEL
        p[17, y] = DARK_STEEL
        p[18, y] = INK

    # Specimen containment pedestal clamps / mounting brackets (y: 38..46)
    for x in range(8, 24):
        if x in range(9, 23):
            p[x, 42] = EDGE_STEEL
            p[x, 43] = WHITE_METAL if 12 <= x <= 19 else LIGHT_STEEL
            p[x, 44] = MID_STEEL
            p[x, 45] = INK
    p[8, 41] = INK; p[8, 42] = WHITE_METAL; p[8, 43] = INK
    p[23, 41] = INK; p[23, 42] = WHITE_METAL; p[23, 43] = INK

    # Vented cryo-mist wisps curling off drainage collar
    steam_pixels = [(10, 20), (11, 21), (9, 22), (21, 18), (22, 19), (20, 21)]
    for sx, sy in steam_pixels:
        p[sx, sy] = (200, 235, 230, 255)

    # 3. LOWER COLLAR & MOUNTING BASE (y: 70..88, matches y: 85..103 of 104h)
    # -----------------------------------------------------------------------
    for x in range(2, 30):
        p[x, 70] = INK
        p[x, 71] = (22, 20, 32, 255)

    for y in range(72, 76):
        for x in range(2, 30):
            if x == 2 or x == 29 or y == 72 or y == 75:
                p[x, y] = INK
            elif y == 73:
                p[x, y] = EDGE_STEEL if x < 16 else LIGHT_STEEL
            else:
                p[x, y] = MID_STEEL

    for y in range(76, 79):
        for x in range(1, 31):
            if x == 1 or x == 30 or y == 76:
                p[x, y] = INK
            elif y == 77:
                p[x, y] = WHITE_METAL if 6 <= x <= 14 else EDGE_STEEL
            else:
                p[x, y] = LIGHT_STEEL

    # Digital Display Plate in INSPECT mode (active bright cyan brackets)
    for y in range(79, 87):
        for x in range(5, 27):
            if x == 5 or x == 26 or y == 79 or y == 86:
                p[x, y] = INK
            elif x in (6, 25) or y in (80, 85):
                p[x, y] = (40, 85, 78, 255)
            else:
                p[x, y] = (18, 36, 32, 255)

    # Anchor bolts
    for bx in (2, 28):
        p[bx, 81] = WHITE_METAL
        p[bx + 1, 81] = EDGE_STEEL
        p[bx, 82] = LIGHT_STEEL
        p[bx + 1, 82] = DARK_STEEL
        p[bx, 83] = INK
        p[bx + 1, 83] = INK

    for y in range(87, 89):
        for x in range(0, 32):
            p[x, y] = INK if y == 88 or x in (0, 31) else MID_STEEL

    return im


def main():
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    
    tube_lit = craft_tube_lit()
    tube_lit_path = os.path.join(OUTPUT_DIR, "jar_lit.png")
    tube_lit.save(tube_lit_path)
    print(f"Saved lit cryo-tube: {tube_lit_path} ({tube_lit.size})")

    tube_dark = craft_tube_dark()
    tube_dark_path = os.path.join(OUTPUT_DIR, "jar_dark.png")
    tube_dark.save(tube_dark_path)
    print(f"Saved dark cryo-tube: {tube_dark_path} ({tube_dark.size})")

    tube_open = craft_tube_open()
    tube_open_path = os.path.join(OUTPUT_DIR, "jar_open.png")
    tube_open.save(tube_open_path)
    print(f"Saved open cryo-tube: {tube_open_path} ({tube_open.size})")


if __name__ == "__main__":
    main()
