"""
Craft authentic 16-bit retro arcade pixel art for the overhauled "Slip Wake" item:
1. assets/fx/slip_wake.png (256x64, 4 frames of 64x64) - Wide churning poison-red wake trail
2. assets/fx/fx_slip_wake.png (128x32, 4 frames of 32x32) - Compact poison-red wake trail
3. assets/icons/icon_slip-wake.png (32x32) - Overhauled icon with diver boot leaving poison-red wake
"""
import math
from PIL import Image, ImageDraw

BASE_DIR = "/Users/mathewbudnik/daily-lab/"

# Colors
INK = (7, 6, 15, 255)
BLOOD_DEEP = (36, 4, 15, 255)
BLOOD_DARK = (90, 8, 28, 255)
BLOOD_MID = (139, 13, 43, 255)
BLOOD_RED = (200, 20, 60, 255)
BLOOD_BRIGHT = (230, 25, 75, 255)
BLOOD_HOT = (255, 60, 100, 255)
CORAL_LIGHT = (255, 160, 180, 255)

TOXIN_DEEP = (16, 50, 30, 255)
TOXIN_MID = (30, 140, 70, 255)
TOXIN_BRIGHT = (50, 255, 120, 255)
TOXIN_HOT = (220, 255, 230, 255)
WHITE = (255, 255, 255, 255)

def craft_slip_wake_64():
    # 256x64: 4 frames of 64x64
    im = Image.new("RGBA", (256, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)

    for frame in range(4):
        ox = frame * 64
        cx, cy = ox + 32, 32
        
        # Frame 0: Surging fresh wake with hot cavitation core
        # Frame 1: Full wide churning hazard pool with toxic bubbles
        # Frame 2: Breaking frothy rings & dissipating crimson mist
        # Frame 3: Fading wisps of toxic foam
        
        if frame == 0:
            # Concentrated high-pressure surge
            r_max = 24
            for r in range(r_max, 3, -2):
                col = BLOOD_DARK if r > 18 else BLOOD_MID if r > 12 else BLOOD_RED if r > 7 else BLOOD_HOT
                d.ellipse([cx - r * 1.2, cy - r * 0.85, cx + r * 1.2, cy + r * 0.85], fill=col)
            # Center bright cavitation jet
            d.ellipse([cx - 10, cy - 5, cx + 10, cy + 5], fill=WHITE)
            d.ellipse([cx - 7, cy - 3, cx + 7, cy + 3], fill=TOXIN_HOT)
            # Lateral churning foam wings
            for sign in (-1, 1):
                d.arc([cx - 26, cy - 16, cx + 26, cy + 16], start=30, end=150 if sign == 1 else 330, fill=BLOOD_HOT, width=2)
                # Toxic cavitation beads
                d.point((cx + sign * 14, cy - 8), fill=TOXIN_BRIGHT)
                d.point((cx + sign * 18, cy + 6), fill=TOXIN_HOT)
                d.point((cx + sign * 22, cy - 2), fill=CORAL_LIGHT)

        elif frame == 1:
            # Full wide churning hazard pool with toxic froth
            r_max = 30
            for r in range(r_max, 4, -2):
                col = INK if r == r_max else BLOOD_DEEP if r > 24 else BLOOD_DARK if r > 18 else BLOOD_RED if r > 10 else BLOOD_HOT
                d.ellipse([cx - r * 1.1, cy - r * 0.9, cx + r * 1.1, cy + r * 0.9], fill=col)
            # Center toxic bubbling core
            d.ellipse([cx - 12, cy - 8, cx + 12, cy + 8], fill=BLOOD_BRIGHT)
            d.ellipse([cx - 7, cy - 5, cx + 7, cy + 5], fill=TOXIN_BRIGHT)
            d.ellipse([cx - 3, cy - 2, cx + 3, cy + 2], fill=TOXIN_HOT)
            # Frothing toxic bubbles scattered across pool
            bubbles = [(-16, -10), (-12, 12), (14, -8), (18, 9), (-6, -14), (8, 14), (0, -11), (-20, 2), (22, -2)]
            for bx, by in bubbles:
                d.ellipse([cx + bx - 2, cy + by - 2, cx + bx + 2, cy + by + 2], fill=BLOOD_DARK)
                d.ellipse([cx + bx - 1, cy + by - 1, cx + bx + 1, cy + by + 1], fill=TOXIN_BRIGHT)
                d.point((cx + bx, cy + by), fill=TOXIN_HOT)
            # Swirling rupture veins
            for ang in range(0, 360, 45):
                rad = math.radians(ang)
                vx = cx + math.cos(rad) * 22
                vy = cy + math.sin(rad) * 16
                d.point((int(vx), int(vy)), fill=CORAL_LIGHT)

        elif frame == 2:
            # Dissipating, expanding pool breaking into foaming rings
            r_outer = 31
            d.ellipse([cx - r_outer * 1.05, cy - r_outer * 0.85, cx + r_outer * 1.05, cy + r_outer * 0.85], outline=BLOOD_DARK, width=2)
            d.ellipse([cx - 22, cy - 16, cx + 22, cy + 16], fill=BLOOD_DEEP, outline=BLOOD_MID, width=2)
            d.ellipse([cx - 14, cy - 10, cx + 14, cy + 10], fill=BLOOD_DARK, outline=BLOOD_RED, width=1)
            d.ellipse([cx - 6, cy - 4, cx + 6, cy + 4], fill=TOXIN_MID)
            # Popping bubble clusters
            pops = [(-18, -6), (-10, 14), (12, -12), (16, 7), (-4, 8), (6, -6), (-12, -14), (20, -5)]
            for px, py in pops:
                d.ellipse([cx + px - 1, cy + py - 1, cx + px + 1, cy + py + 1], fill=BLOOD_RED)
                d.point((cx + px, cy + py), fill=TOXIN_BRIGHT)
            # Fading outer spray droplets
            for dx, dy in [(-26, 8), (27, -7), (-24, -12), (25, 11), (0, 24), (0, -23)]:
                d.point((cx + dx, cy + dy), fill=BLOOD_MID)

        elif frame == 3:
            # Fading wisps of toxic red froth
            d.ellipse([cx - 28, cy - 18, cx + 28, cy + 18], outline=BLOOD_DEEP, width=1)
            d.ellipse([cx - 18, cy - 11, cx + 18, cy + 11], outline=BLOOD_DARK, width=1)
            d.ellipse([cx - 8, cy - 5, cx + 8, cy + 5], fill=BLOOD_DEEP)
            # Tiny fading spark specks
            specks = [(-14, 4), (12, -6), (-6, -9), (8, 9), (0, 0), (-20, -2), (19, 3)]
            for sx, sy in specks:
                d.point((cx + sx, cy + sy), fill=BLOOD_RED)
                if abs(sx) < 10:
                    d.point((cx + sx, cy + sy), fill=TOXIN_MID)

    # Clean to 100% binary alpha
    pix = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = pix[x, y]
            pix[x, y] = (r, g, b, 255) if a > 0 else (0, 0, 0, 0)

    return im


def craft_slip_wake_32():
    # 128x32: 4 frames of 32x32
    im = Image.new("RGBA", (128, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)

    for frame in range(4):
        ox = frame * 32
        cx, cy = ox + 16, 16

        if frame == 0:
            for r in range(12, 1, -2):
                col = BLOOD_DARK if r > 9 else BLOOD_MID if r > 6 else BLOOD_RED if r > 3 else BLOOD_HOT
                d.ellipse([cx - r * 1.2, cy - r * 0.8, cx + r * 1.2, cy + r * 0.8], fill=col)
            d.ellipse([cx - 4, cy - 2, cx + 4, cy + 2], fill=WHITE)
            d.point((cx - 8, cy - 4), fill=TOXIN_BRIGHT)
            d.point((cx + 8, cy + 3), fill=TOXIN_HOT)

        elif frame == 1:
            for r in range(15, 2, -2):
                col = INK if r == 15 else BLOOD_DEEP if r > 12 else BLOOD_DARK if r > 9 else BLOOD_RED if r > 5 else BLOOD_HOT
                d.ellipse([cx - r * 1.1, cy - r * 0.85, cx + r * 1.1, cy + r * 0.85], fill=col)
            d.ellipse([cx - 5, cy - 3, cx + 5, cy + 3], fill=TOXIN_BRIGHT)
            d.ellipse([cx - 2, cy - 1, cx + 2, cy + 1], fill=TOXIN_HOT)
            bubbles = [(-8, -5), (-6, 6), (7, -4), (9, 4), (0, -6), (0, 6)]
            for bx, by in bubbles:
                d.point((cx + bx, cy + by), fill=TOXIN_BRIGHT)

        elif frame == 2:
            d.ellipse([cx - 15, cy - 11, cx + 15, cy + 11], outline=BLOOD_DARK, width=1)
            d.ellipse([cx - 11, cy - 8, cx + 11, cy + 8], fill=BLOOD_DEEP, outline=BLOOD_MID, width=1)
            d.ellipse([cx - 6, cy - 4, cx + 6, cy + 4], fill=BLOOD_DARK)
            d.point((cx - 4, cy - 2), fill=TOXIN_MID)
            d.point((cx + 5, cy + 2), fill=BLOOD_HOT)
            d.point((cx - 7, cy + 4), fill=BLOOD_RED)
            d.point((cx + 8, cy - 5), fill=BLOOD_RED)

        elif frame == 3:
            d.ellipse([cx - 13, cy - 9, cx + 13, cy + 9], outline=BLOOD_DEEP, width=1)
            d.ellipse([cx - 7, cy - 5, cx + 7, cy + 5], outline=BLOOD_DARK, width=1)
            d.point((cx - 2, cy - 1), fill=BLOOD_MID)
            d.point((cx + 3, cy + 1), fill=BLOOD_RED)
            d.point((cx - 5, cy + 2), fill=TOXIN_DEEP)

    # Binary alpha
    pix = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = pix[x, y]
            pix[x, y] = (r, g, b, 255) if a > 0 else (0, 0, 0, 0)

    return im


def craft_icon_slip_wake():
    # 32x32: Diver flipper/boot leaving churning arterial poison-red wake with toxic bubbles
    im = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)

    # 1. Trailing Poison-Red Wake & Toxic Bubbles (left & bottom-left)
    d.ellipse([2, 12, 22, 28], fill=BLOOD_DEEP, outline=INK, width=1)
    d.ellipse([4, 14, 18, 26], fill=BLOOD_DARK)
    d.ellipse([6, 16, 14, 24], fill=BLOOD_RED)
    d.ellipse([8, 18, 12, 22], fill=BLOOD_HOT)
    
    # Toxic bubbling particles in wake
    d.point((5, 17), fill=TOXIN_BRIGHT)
    d.point((9, 15), fill=TOXIN_HOT)
    d.point((13, 23), fill=TOXIN_BRIGHT)
    d.point((7, 24), fill=WHITE)
    d.point((15, 17), fill=CORAL_LIGHT)
    d.point((3, 21), fill=TOXIN_MID)

    # 2. Sleek Diver Hydro-Boot / Flipper surging forward (facing upper-right)
    # Boot Leg Shaft (x: 10..18, y: 3..12)
    boot_leg = [(11, 4), (16, 4), (17, 12), (12, 12)]
    d.polygon(boot_leg, fill=(45, 65, 85, 255), outline=INK)
    # Leg highlight
    d.line([(12, 5), (13, 11)], fill=(95, 135, 165, 255))

    # Boot Ankle & Heel (x: 10..15, y: 12..18)
    d.rectangle([10, 12, 15, 18], fill=(30, 45, 60, 255), outline=INK)

    # Sleek Hydrodynamic Fin / Blade (surging diagonally to 28, 9)
    fin_poly = [(14, 14), (29, 9), (30, 14), (18, 20), (12, 18)]
    d.polygon(fin_poly, fill=(35, 95, 140, 255), outline=INK)
    
    # Fin ribbing / hydrofoil highlights
    d.line([(15, 15), (28, 11)], fill=(80, 175, 230, 255))
    d.line([(14, 17), (26, 13)], fill=(120, 215, 255, 255))
    d.point((28, 10), fill=WHITE)

    # Titanium heel clamp & pressure intake valve
    d.rectangle([9, 14, 12, 17], fill=(180, 175, 195, 255), outline=INK)
    d.point((10, 15), fill=WHITE)

    # Exhaust vent jetting poison-red propulsion spray
    d.line([(8, 16), (4, 18)], fill=BLOOD_HOT, width=1)
    d.line([(7, 14), (3, 15)], fill=CORAL_LIGHT, width=1)
    d.point((2, 19), fill=TOXIN_BRIGHT)

    # Binary alpha
    pix = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = pix[x, y]
            pix[x, y] = (r, g, b, 255) if a > 0 else (0, 0, 0, 0)

    return im


def main():
    s64 = craft_slip_wake_64()
    p64 = BASE_DIR + "assets/fx/slip_wake.png"
    s64.save(p64)
    print(f"Saved {p64} ({s64.size})")

    s32 = craft_slip_wake_32()
    p32 = BASE_DIR + "assets/fx/fx_slip_wake.png"
    s32.save(p32)
    print(f"Saved {p32} ({s32.size})")

    icon = craft_icon_slip_wake()
    p_icon = BASE_DIR + "assets/icons/icon_slip-wake.png"
    icon.save(p_icon)
    print(f"Saved {p_icon} ({icon.size})")


if __name__ == "__main__":
    main()
