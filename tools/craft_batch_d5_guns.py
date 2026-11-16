#!/usr/bin/env python3
"""
tools/craft_batch_d5_guns.py

Builds Batch D-5 Guns Suite (docs/2026-11-08-art-brief-diver-8dir.md §4 & docs/2026-11-07-art-brief-diver.md §4):
Four weapons x 5 angles (s, se, e, ne, n), firing frames, muzzle flashes, and casing ejects.

1. hero/gun_pistol.png   (48x48, 15 frames: [rest, fire1, fire2] x 5 angles)
2. hero/gun_rifle.png    (48x48, 15 frames: [rest, fire1, fire2] x 5 angles)
3. hero/gun_shotgun.png  (48x48, 20 frames: [rest, fire1, fire2, fire3] x 5 angles)
4. hero/gun_sniper.png   (48x48, 20 frames: [rest, fire1, bolt_back, bolt_forward] x 5 angles)

Muzzle Flashes:
- hero/flash_pistol.png  (32x32, 3 frames)
- hero/flash_rifle.png   (32x32, 3 frames)
- hero/flash_shotgun.png (40x40, 3 frames)
- hero/flash_sniper.png  (48x48, 3 frames)

Casing Ejections:
- hero/eject_pistol.png  (16x16, 4 frames, heat cell)
- hero/eject_rifle.png   (16x16, 4 frames, plasma battery)
- hero/eject_shotgun.png (16x16, 4 frames, red 12-gauge shell)
- hero/eject_sniper.png  (16x16, 4 frames, heavy brass rifle cartridge)
"""

import os
import sys
import math
from PIL import Image

PROJECT_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
HERO_DIR     = os.path.join(PROJECT_ROOT, "assets", "hero")
REVIEW_DIR   = os.path.join(PROJECT_ROOT, "assets", "hero_review", "batch_d5")
APP_DATA_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/3670f79d-3c89-49fe-829b-5a7c74bcd317"

os.makedirs(HERO_DIR, exist_ok=True)
os.makedirs(REVIEW_DIR, exist_ok=True)

# Colors
C_INK        = (11, 10, 31, 255)
C_DARK_STEEL = (21, 25, 44, 255)
C_GUNMETAL   = (38, 45, 68, 255)
C_MID_STEEL  = (65, 78, 108, 255)
C_LIT_STEEL  = (130, 150, 190, 255)
C_HIGHLIGHT  = (210, 225, 245, 255)

# Suit Mint hands
C_HAND_HI    = (124, 245, 208, 255)
C_HAND_SHADE = (63, 201, 164, 255)
C_HAND_DARK  = (27, 62, 69, 255)

# Weapon Accents
C_PLASMA_CYAN= (0, 240, 255, 255)
C_PLASMA_HI  = (180, 255, 255, 255)
C_BRASS_HI   = (255, 215, 0, 255)
C_BRASS_SHADE= (180, 130, 20, 255)
C_WOOD_RED   = (120, 50, 30, 255)
C_WOOD_DARK  = (70, 25, 15, 255)

# Flashes
C_FLASH_WHITE= (255, 255, 255, 255)
C_FLASH_GOLD = (255, 210, 80, 255)
C_FLASH_ORANGE=(255, 100, 20, 255)

def enforce_outline(im):
    w, h = im.size
    pix = im.load()
    out = im.copy()
    opix = out.load()
    for y in range(h):
        for x in range(w):
            if pix[x, y][3] > 0:
                is_edge = False
                for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                    nx, ny = x + dx, y + dy
                    if nx < 0 or nx >= w or ny < 0 or ny >= h or pix[nx, ny][3] == 0:
                        is_edge = True
                        break
                if is_edge:
                    opix[x, y] = C_INK
    return out

# -------------------------------------------------------------
# 1. GUN PISTOL (Plasma Cutter Pistol)
# -------------------------------------------------------------
def craft_pistol_suite():
    # 5 angles: E (0), SE (45), S (90), NE (-45), N (-90)
    # 3 frames each: Rest, Fire 1 (sharp kick up), Fire 2 (settle)
    w, h = 48, 48
    frames = []

    angles = [0, 45, 90, -45, -90] # E, SE, S, NE, N
    for ang in angles:
        rad = math.radians(ang)
        cos_a = math.cos(rad)
        sin_a = math.sin(rad)

        for state in ["rest", "fire1", "fire2"]:
            f = Image.new("RGBA", (w, h), (0, 0, 0, 0))
            fpix = f.load()

            # Recoil translation and rotation kick
            recoil_dist = 4 if state == "fire1" else (2 if state == "fire2" else 0)
            kick_ang = -15 if state == "fire1" else (-7 if state == "fire2" else 0)
            cur_rad = math.radians(ang + kick_ang)
            cur_cos = math.cos(cur_rad)
            cur_sin = math.sin(cur_rad)

            # Grip center anchor at [18, 28]
            gx, gy = 20, 26
            gx -= int(recoil_dist * cur_cos)
            gy -= int(recoil_dist * cur_sin)

            # Draw Plasma Cutter geometry relative to grip
            # Base model: length ~22px, height ~16px
            # Twin prongs (top/bottom) + receiver + grip handle + gloved hand
            # Points in local space:
            # Body: x=0..14, y=-4..4
            for lx in range(0, 16):
                for ly in range(-4, 5):
                    # Rotate to screen space
                    sx = int(gx + lx * cur_cos - ly * cur_sin)
                    sy = int(gy + lx * cur_sin + ly * cur_cos)
                    if 0 <= sx < w and 0 <= sy < h:
                        if lx >= 11 and ly in [-3, -2, 2, 3]: # Twin emitter prongs
                            fpix[sx, sy] = C_MID_STEEL
                        elif lx >= 8 and ly in [-1, 0, 1]: # Plasma ionization core
                            fpix[sx, sy] = C_PLASMA_HI if state != "rest" else C_PLASMA_CYAN
                        elif ly == -4 or ly == 4 or lx == 0:
                            fpix[sx, sy] = C_INK
                        else:
                            fpix[sx, sy] = C_GUNMETAL if ly > 0 else C_LIT_STEEL

            # Grip handle (lx=-2..2, ly=3..9)
            for lx in range(-2, 3):
                for ly in range(4, 10):
                    sx = int(gx + lx * cur_cos - ly * cur_sin)
                    sy = int(gy + lx * cur_sin + ly * cur_cos)
                    if 0 <= sx < w and 0 <= sy < h:
                        fpix[sx, sy] = C_DARK_STEEL

            # Gloved Hand wrapped around grip (lx=-1..3, ly=5..8)
            for lx in range(-1, 4):
                for ly in range(5, 9):
                    sx = int(gx + lx * cur_cos - ly * cur_sin)
                    sy = int(gy + lx * cur_sin + ly * cur_cos)
                    if 0 <= sx < w and 0 <= sy < h:
                        fpix[sx, sy] = C_HAND_HI if ly < 7 else C_HAND_SHADE

            f = enforce_outline(f)
            frames.append(f)

    sheet = Image.new("RGBA", (w * len(frames), h), (0, 0, 0, 0))
    for i, frame in enumerate(frames):
        sheet.paste(frame, (i * w, 0))
    return sheet, frames

# -------------------------------------------------------------
# 2. GUN RIFLE (Plasma Carbine)
# -------------------------------------------------------------
def craft_rifle_suite():
    w, h = 48, 48
    frames = []
    angles = [0, 45, 90, -45, -90]

    for ang in angles:
        for state in ["rest", "fire1", "fire2"]:
            f = Image.new("RGBA", (w, h), (0, 0, 0, 0))
            fpix = f.load()

            recoil_dist = 2 if state == "fire1" else (1 if state == "fire2" else 0)
            kick_ang = -6 if state == "fire1" else (-2 if state == "fire2" else 0)
            cur_rad = math.radians(ang + kick_ang)
            cur_cos = math.cos(cur_rad)
            cur_sin = math.sin(cur_rad)

            gx, gy = 16, 26
            gx -= int(recoil_dist * cur_cos)
            gy -= int(recoil_dist * cur_sin)

            # Rifle length: 32px (lx=-8..24, ly=-3..3)
            for lx in range(-8, 25):
                for ly in range(-3, 4):
                    sx = int(gx + lx * cur_cos - ly * cur_sin)
                    sy = int(gy + lx * cur_sin + ly * cur_cos)
                    if 0 <= sx < w and 0 <= sy < h:
                        if lx >= 20: # Long barrel & flash suppressor
                            fpix[sx, sy] = C_MID_STEEL if abs(ly) <= 1 else C_INK
                        elif 8 <= lx < 20 and ly == 0: # Plasma heat vent rail
                            fpix[sx, sy] = C_PLASMA_HI if state != "rest" else C_PLASMA_CYAN
                        elif lx < -2: # Bullpup stock
                            fpix[sx, sy] = C_DARK_STEEL
                        else:
                            fpix[sx, sy] = C_GUNMETAL if ly >= 0 else C_LIT_STEEL

            # Main grip (lx=-1..2, ly=3..8) & gloved hand
            for lx in range(-1, 3):
                for ly in range(3, 9):
                    sx = int(gx + lx * cur_cos - ly * cur_sin)
                    sy = int(gy + lx * cur_sin + ly * cur_cos)
                    if 0 <= sx < w and 0 <= sy < h:
                        fpix[sx, sy] = C_HAND_HI if ly < 6 else C_HAND_SHADE

            # Foregrip & gloved off-hand (lx=10..13, ly=2..6)
            for lx in range(10, 14):
                for ly in range(2, 7):
                    sx = int(gx + lx * cur_cos - ly * cur_sin)
                    sy = int(gy + lx * cur_sin + ly * cur_cos)
                    if 0 <= sx < w and 0 <= sy < h:
                        fpix[sx, sy] = C_HAND_SHADE if ly >= 4 else C_HAND_HI

            f = enforce_outline(f)
            frames.append(f)

    sheet = Image.new("RGBA", (w * len(frames), h), (0, 0, 0, 0))
    for i, frame in enumerate(frames):
        sheet.paste(frame, (i * w, 0))
    return sheet, frames

# -------------------------------------------------------------
# 3. GUN SHOTGUN (Trench Double-Barrel)
# -------------------------------------------------------------
def craft_shotgun_suite():
    w, h = 48, 48
    frames = []
    angles = [0, 45, 90, -45, -90]

    for ang in angles:
        # 4 states: rest, fire1 (massive recoil shove), fire2 (pump racked back), fire3 (pump forward/return)
        for state in ["rest", "fire1", "fire2", "fire3"]:
            f = Image.new("RGBA", (w, h), (0, 0, 0, 0))
            fpix = f.load()

            recoil_dist = 5 if state == "fire1" else (3 if state == "fire2" else 1)
            kick_ang = -18 if state == "fire1" else (-10 if state == "fire2" else -2)
            cur_rad = math.radians(ang + kick_ang)
            cur_cos = math.cos(cur_rad)
            cur_sin = math.sin(cur_rad)

            gx, gy = 16, 26
            gx -= int(recoil_dist * cur_cos)
            gy -= int(recoil_dist * cur_sin)

            pump_offset = -3 if state == "fire2" else 0

            # Double barrel & heavy receiver (lx=-10..22, ly=-4..4)
            for lx in range(-10, 23):
                for ly in range(-4, 5):
                    sx = int(gx + lx * cur_cos - ly * cur_sin)
                    sy = int(gy + lx * cur_sin + ly * cur_cos)
                    if 0 <= sx < w and 0 <= sy < h:
                        if lx >= 18: # Blunderbuss muzzle choke
                            fpix[sx, sy] = C_MID_STEEL
                        elif lx >= 0: # Twin steel barrels
                            fpix[sx, sy] = C_LIT_STEEL if ly < 0 else C_GUNMETAL
                        else: # Walnut stock
                            fpix[sx, sy] = C_WOOD_RED if ly < 0 else C_WOOD_DARK

            # Main grip & gloved hand
            for lx in range(-2, 3):
                for ly in range(3, 9):
                    sx = int(gx + lx * cur_cos - ly * cur_sin)
                    sy = int(gy + lx * cur_sin + ly * cur_cos)
                    if 0 <= sx < w and 0 <= sy < h:
                        fpix[sx, sy] = C_HAND_HI if ly < 6 else C_HAND_SHADE

            # Wooden pump slide & gloved hand (lx=6..11 + pump_offset, ly=2..6)
            for lx in range(6 + pump_offset, 12 + pump_offset):
                for ly in range(2, 7):
                    sx = int(gx + lx * cur_cos - ly * cur_sin)
                    sy = int(gy + lx * cur_sin + ly * cur_cos)
                    if 0 <= sx < w and 0 <= sy < h:
                        fpix[sx, sy] = C_HAND_SHADE if ly >= 4 else C_WOOD_RED

            f = enforce_outline(f)
            frames.append(f)

    sheet = Image.new("RGBA", (w * len(frames), h), (0, 0, 0, 0))
    for i, frame in enumerate(frames):
        sheet.paste(frame, (i * w, 0))
    return sheet, frames

# -------------------------------------------------------------
# 4. GUN SNIPER (Bolt Sniper Rifle, 36-40px long)
# -------------------------------------------------------------
def craft_sniper_suite():
    w, h = 48, 48
    frames = []
    angles = [0, 45, 90, -45, -90]

    for ang in angles:
        # 4 states: rest, fire1, bolt_back (eject casing), bolt_forward (lock)
        for state in ["rest", "fire1", "bolt_back", "bolt_forward"]:
            f = Image.new("RGBA", (w, h), (0, 0, 0, 0))
            fpix = f.load()

            recoil_dist = 6 if state == "fire1" else (3 if state == "bolt_back" else 1)
            kick_ang = -20 if state == "fire1" else (-8 if state == "bolt_back" else -1)
            cur_rad = math.radians(ang + kick_ang)
            cur_cos = math.cos(cur_rad)
            cur_sin = math.sin(cur_rad)

            gx, gy = 14, 27
            gx -= int(recoil_dist * cur_cos)
            gy -= int(recoil_dist * cur_sin)

            bolt_offset = -4 if state == "bolt_back" else (-1 if state == "bolt_forward" else 0)

            # Bullpup sniper geometry: length ~38px (lx=-10..28, ly=-6..5)
            for lx in range(-10, 29):
                for ly in range(-6, 6):
                    sx = int(gx + lx * cur_cos - ly * cur_sin)
                    sy = int(gy + lx * cur_sin + ly * cur_cos)
                    if 0 <= sx < w and 0 <= sy < h:
                        # Heavy muzzle brake with side vents (lx=24..28)
                        if lx >= 24:
                            fpix[sx, sy] = C_LIT_STEEL if (lx + ly) % 2 == 0 else C_DARK_STEEL
                        # Fluted barrel (lx=12..23, ly=-1..1)
                        elif lx >= 12 and abs(ly) <= 1:
                            fpix[sx, sy] = C_MID_STEEL
                        # Scope on top rail (lx=0..16, ly=-6..-3)
                        elif 0 <= lx <= 16 and -6 <= ly <= -3:
                            if lx in [0, 16] or ly in [-6, -3]: fpix[sx, sy] = C_INK
                            elif lx == 15 and ly == -4: fpix[sx, sy] = C_PLASMA_HI # Scope lens glint
                            elif lx == 4: fpix[sx, sy] = C_HAND_HI # Mint scope ring accent
                            else: fpix[sx, sy] = C_DARK_STEEL
                        # Receiver & bullpup magazine (lx=-10..12, ly=-2..3)
                        elif -10 <= lx < 12 and -2 <= ly <= 3:
                            fpix[sx, sy] = C_GUNMETAL if ly >= 0 else C_LIT_STEEL
                        # Folded bipod under fore-end (lx=14..18, ly=2..4)
                        elif 14 <= lx <= 18 and 2 <= ly <= 4:
                            fpix[sx, sy] = C_MID_STEEL

            # Brass bolt handle (lx=0 + bolt_offset, ly=-2)
            bx = int(gx + (0 + bolt_offset) * cur_cos - (-2) * cur_sin)
            by = int(gy + (0 + bolt_offset) * cur_sin + (-2) * cur_cos)
            if 0 <= bx < w and 0 <= by < h:
                fpix[bx, by] = C_BRASS_HI
                if 0 <= bx + 1 < w: fpix[bx + 1, by] = C_BRASS_SHADE

            # Main grip & gloved hand
            for lx in range(-2, 3):
                for ly in range(3, 9):
                    sx = int(gx + lx * cur_cos - ly * cur_sin)
                    sy = int(gy + lx * cur_sin + ly * cur_cos)
                    if 0 <= sx < w and 0 <= sy < h:
                        fpix[sx, sy] = C_HAND_HI if ly < 6 else C_HAND_SHADE

            # Fore-stock gloved hand (lx=10..14, ly=1..5)
            for lx in range(10, 15):
                for ly in range(1, 6):
                    sx = int(gx + lx * cur_cos - ly * cur_sin)
                    sy = int(gy + lx * cur_sin + ly * cur_cos)
                    if 0 <= sx < w and 0 <= sy < h:
                        fpix[sx, sy] = C_HAND_SHADE if ly >= 3 else C_HAND_HI

            f = enforce_outline(f)
            frames.append(f)

    sheet = Image.new("RGBA", (w * len(frames), h), (0, 0, 0, 0))
    for i, frame in enumerate(frames):
        sheet.paste(frame, (i * w, 0))
    return sheet, frames

# -------------------------------------------------------------
# 5. MUZZLE FLASHES & CASING EJECTIONS
# -------------------------------------------------------------
def craft_flashes():
    # 4 flash sheets (3 frames each)
    specs = {
        "pistol":  (32, 32, C_FLASH_GOLD, 8),
        "rifle":   (32, 32, C_PLASMA_HI, 6),
        "shotgun": (40, 40, C_FLASH_ORANGE, 14),
        "sniper":  (48, 48, C_FLASH_WHITE, 16),
    }
    for name, (fw, fh, core_color, radius) in specs.items():
        sheet = Image.new("RGBA", (fw * 3, fh), (0, 0, 0, 0))
        cx, cy = fw // 2, fh // 2
        for f in range(3):
            r = int(radius * [1.0, 0.6, 0.2][f])
            frame = Image.new("RGBA", (fw, fh), (0, 0, 0, 0))
            fpix = frame.load()
            for y in range(fh):
                for x in range(fw):
                    dist = math.hypot(x - cx, y - cy)
                    if dist <= r:
                        if dist <= r * 0.4: fpix[x, y] = C_FLASH_WHITE
                        elif dist <= r * 0.8: fpix[x, y] = core_color
                        else: fpix[x, y] = C_FLASH_ORANGE
            sheet.paste(enforce_outline(frame), (f * fw, 0))
        out_path = os.path.join(HERO_DIR, f"flash_{name}.png")
        sheet.save(out_path)
        print(f"✓ Saved {os.path.basename(out_path)}")

def craft_ejections():
    # 4 casing eject sheets (16x16, 4 frames each)
    specs = {
        "pistol":  (C_PLASMA_CYAN, 3, 2),  # Heat cell
        "rifle":   (C_PLASMA_HI, 4, 2),    # Plasma battery
        "shotgun": ((200, 30, 20, 255), 5, 2), # Red 12-gauge shell
        "sniper":  (C_BRASS_HI, 6, 2),     # Heavy brass cartridge
    }
    for name, (casing_col, length, thickness) in specs.items():
        sheet = Image.new("RGBA", (16 * 4, 16), (0, 0, 0, 0))
        for f in range(4):
            frame = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
            fpix = frame.load()
            ang = f * 45
            rad = math.radians(ang)
            cos_a = math.cos(rad)
            sin_a = math.sin(rad)
            cx, cy = 8, 8 + f  # Falling with gravity
            for l in range(-length // 2, length // 2 + 1):
                for t in range(-thickness // 2, thickness // 2 + 1):
                    sx = int(cx + l * cos_a - t * sin_a)
                    sy = int(cy + l * sin_a + t * cos_a)
                    if 0 <= sx < 16 and 0 <= sy < 16:
                        fpix[sx, sy] = casing_col
            sheet.paste(enforce_outline(frame), (f * 16, 0))
        out_path = os.path.join(HERO_DIR, f"eject_{name}.png")
        sheet.save(out_path)
        print(f"✓ Saved {os.path.basename(out_path)}")

def make_gif(frames, out_path, durations):
    frames[0].save(out_path, save_all=True, append_images=frames[1:], duration=durations, loop=0, disposal=2)

def main():
    print("==========================================")
    print("     CRAFTING BATCH D-5 GUNS SUITE        ")
    print("==========================================\n")

    # 1. Pistol
    p_sheet, p_frames = craft_pistol_suite()
    p_path = os.path.join(HERO_DIR, "gun_pistol.png")
    p_sheet.save(p_path)
    print(f"✓ Saved {os.path.basename(p_path)} ({len(p_frames)} frames)")
    make_gif(p_frames[:3], os.path.join(REVIEW_DIR, "gun_pistol_east_2x.gif"), [120, 70, 90])

    # 2. Rifle
    r_sheet, r_frames = craft_rifle_suite()
    r_path = os.path.join(HERO_DIR, "gun_rifle.png")
    r_sheet.save(r_path)
    print(f"✓ Saved {os.path.basename(r_path)} ({len(r_frames)} frames)")
    make_gif(r_frames[:3], os.path.join(REVIEW_DIR, "gun_rifle_east_2x.gif"), [90, 50, 60])

    # 3. Shotgun
    s_sheet, s_frames = craft_shotgun_suite()
    s_path = os.path.join(HERO_DIR, "gun_shotgun.png")
    s_sheet.save(s_path)
    print(f"✓ Saved {os.path.basename(s_path)} ({len(s_frames)} frames)")
    make_gif(s_frames[:4], os.path.join(REVIEW_DIR, "gun_shotgun_east_2x.gif"), [140, 70, 110, 90])

    # 4. Sniper
    sn_sheet, sn_frames = craft_sniper_suite()
    sn_path = os.path.join(HERO_DIR, "gun_sniper.png")
    sn_sheet.save(sn_path)
    print(f"✓ Saved {os.path.basename(sn_path)} ({len(sn_frames)} frames)")
    make_gif(sn_frames[:4], os.path.join(REVIEW_DIR, "gun_sniper_east_2x.gif"), [200, 80, 140, 120])

    # 5. Muzzle Flashes & Ejections
    craft_flashes()
    craft_ejections()

    print("\n✓ Batch D-5 Guns suite successfully built.")

if __name__ == "__main__":
    main()
