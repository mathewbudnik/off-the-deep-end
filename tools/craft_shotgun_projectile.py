#!/usr/bin/env python3
"""
tools/craft_shotgun_projectile.py
Punchy Incandescent Combat Shotgun Projectile Sheet (assets/hero/shot_trench_shotgun.png)
Author: Antigravity / Gemini for Mathew Budnik (Into the Deep)

Upgrades the previous underwhelming 5x5 square pellet into an incandescent, high-impact
combusting sabot pellet / slug with:
1. White-hot molten core (#FFFFFF) with pale gold corona.
2. Aerodynamic forward-facing bullet nose with high-velocity shock compression.
3. Trailing propellant combustion flame tail and micro-spall embers streaming behind.
4. 4 distinct animated frames (64x16, 16x16 per frame, anchor [8, 8]).
5. Crisp 1px comic ink outline for pop against both dark abyss floors and bright hazards.
6. 100% binary alpha {0, 255}.
"""

import os
from PIL import Image

PROJECT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
ASSETS_DIR = os.path.join(PROJECT_DIR, "assets")
HERO_DIR = os.path.join(ASSETS_DIR, "hero")
REVIEW_DIR = os.path.join(ASSETS_DIR, "hero_review")
BRAIN_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074"

os.makedirs(HERO_DIR, exist_ok=True)
os.makedirs(REVIEW_DIR, exist_ok=True)
os.makedirs(BRAIN_DIR, exist_ok=True)

def craft_shot_trench_shotgun():
    im = Image.new("RGBA", (64, 16), (0, 0, 0, 0))
    pix = im.load()

    INK         = (11, 10, 31, 255)      # 1px crisp ink outline
    WHITE_HOT   = (255, 255, 255, 255)  # Molten lead / incendiary core
    PALE_YELLOW = (255, 252, 210, 255)  # Incandescent core corona
    GOLD        = (255, 205, 20, 255)   # Electric gold combustion
    ORANGE      = (255, 115, 10, 255)   # Blaze orange flame envelope
    RED         = (225, 40, 15, 255)    # Thermal combustion envelope

    for f in range(4):
        ox = f * 16

        if f == 0:
            # FRAME 0: Thrust Ignition & Aerodynamic Slug
            pix[ox + 1, 8] = ORANGE
            pix[ox + 2, 8] = GOLD
            pix[ox + 3, 8] = GOLD
            pix[ox + 4, 8] = PALE_YELLOW
            for x in range(5, 12):
                pix[ox + x, 8] = WHITE_HOT
            pix[ox + 12, 8] = PALE_YELLOW
            pix[ox + 13, 8] = GOLD
            pix[ox + 14, 8] = ORANGE

            for y in [7, 9]:
                pix[ox + 3, y] = ORANGE
                pix[ox + 4, y] = GOLD
                pix[ox + 5, y] = PALE_YELLOW
                for x in range(6, 11):
                    pix[ox + x, y] = WHITE_HOT
                pix[ox + 11, y] = GOLD
                pix[ox + 12, y] = ORANGE

            for y in [6, 10]:
                pix[ox + 6, y] = ORANGE
                pix[ox + 7, y] = GOLD
                pix[ox + 8, y] = GOLD
                pix[ox + 9, y] = GOLD
                pix[ox + 10, y] = ORANGE

            pix[ox + 2, 6] = GOLD
            pix[ox + 4, 11] = ORANGE

        elif f == 1:
            # FRAME 1: Thermal Flare Pulse & Split Twin Exhaust
            pix[ox + 2, 7] = RED; pix[ox + 3, 7] = ORANGE
            pix[ox + 2, 9] = RED; pix[ox + 3, 9] = ORANGE

            pix[ox + 3, 8] = GOLD
            pix[ox + 4, 8] = PALE_YELLOW
            for x in range(5, 13):
                pix[ox + x, 8] = WHITE_HOT
            pix[ox + 13, 8] = PALE_YELLOW
            pix[ox + 14, 8] = GOLD
            pix[ox + 15, 8] = ORANGE

            for y in [7, 9]:
                pix[ox + 4, y] = GOLD
                pix[ox + 5, y] = PALE_YELLOW
                for x in range(6, 11):
                    pix[ox + x, y] = WHITE_HOT
                pix[ox + 11, y] = GOLD
                pix[ox + 12, y] = ORANGE

            for y in [6, 10]:
                pix[ox + 5, y] = RED
                pix[ox + 6, y] = ORANGE
                pix[ox + 7, y] = GOLD
                pix[ox + 8, y] = PALE_YELLOW
                pix[ox + 9, y] = GOLD
                pix[ox + 10, y] = ORANGE

            pix[ox + 8, 5] = ORANGE
            pix[ox + 8, 11] = ORANGE
            pix[ox + 1, 8] = GOLD
            pix[ox + 3, 5] = ORANGE

        elif f == 2:
            # FRAME 2: Hyper-Velocity Penetrator & Tracer Stream
            pix[ox + 2, 8] = RED
            pix[ox + 3, 8] = ORANGE
            pix[ox + 4, 8] = GOLD
            pix[ox + 5, 8] = PALE_YELLOW
            for x in range(6, 12):
                pix[ox + x, 8] = WHITE_HOT
            pix[ox + 12, 8] = PALE_YELLOW
            pix[ox + 13, 8] = GOLD
            pix[ox + 14, 8] = ORANGE

            for y in [7, 9]:
                pix[ox + 4, y] = RED
                pix[ox + 5, y] = GOLD
                for x in range(6, 10):
                    pix[ox + x, y] = WHITE_HOT
                pix[ox + 10, y] = GOLD
                pix[ox + 11, y] = ORANGE

            for y in [6, 10]:
                pix[ox + 7, y] = ORANGE
                pix[ox + 8, y] = GOLD
                pix[ox + 9, y] = ORANGE

            pix[ox + 1, 6] = ORANGE
            pix[ox + 3, 11] = GOLD
            pix[ox + 5, 12] = RED

        elif f == 3:
            # FRAME 3: Licking Combustion Flame & Dissipating Embers
            pix[ox + 2, 8] = ORANGE
            pix[ox + 3, 8] = GOLD
            pix[ox + 4, 8] = PALE_YELLOW
            for x in range(5, 12):
                pix[ox + x, 8] = WHITE_HOT
            pix[ox + 12, 8] = PALE_YELLOW
            pix[ox + 13, 8] = GOLD
            pix[ox + 14, 8] = ORANGE

            pix[ox + 3, 7] = RED; pix[ox + 4, 7] = GOLD
            for x in range(5, 10):
                pix[ox + x, 7] = WHITE_HOT
            pix[ox + 10, 7] = GOLD; pix[ox + 11, 7] = ORANGE

            pix[ox + 4, 9] = ORANGE; pix[ox + 5, 9] = GOLD
            for x in range(6, 10):
                pix[ox + x, 9] = WHITE_HOT
            pix[ox + 10, 9] = GOLD; pix[ox + 11, 9] = ORANGE

            for y in [6, 10]:
                pix[ox + 6, y] = RED
                pix[ox + 7, y] = ORANGE
                pix[ox + 8, y] = GOLD
                pix[ox + 9, y] = ORANGE

            pix[ox + 1, 9] = RED
            pix[ox + 3, 11] = ORANGE
            pix[ox + 4, 5] = GOLD

    # Outline with dark ink border
    out = Image.new("RGBA", (64, 16), (0, 0, 0, 0))
    o_pix = out.load()
    for f in range(4):
        ox = f * 16
        for y in range(16):
            for x in range(16):
                gx = ox + x
                if pix[gx, y][3] > 0:
                    o_pix[gx, y] = pix[gx, y]
                else:
                    has_n = any(0 <= x+dx < 16 and 0 <= y+dy < 16 and pix[ox+x+dx, y+dy][3] > 0 for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)])
                    if has_n:
                        o_pix[gx, y] = INK

    return out

def main():
    print("=================================================================")
    print("  CRAFTING HIGH-IMPACT INCANDESCENT SHOTGUN PROJECTILES          ")
    print("=================================================================")
    sheet = craft_shot_trench_shotgun()

    # Enforce strict binary alpha
    pix = sheet.load()
    w, h = sheet.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = pix[x, y]
            pix[x, y] = (0, 0, 0, 0) if a < 128 else (r, g, b, 255)

    dest_asset = os.path.join(HERO_DIR, "shot_trench_shotgun.png")
    sheet.save(dest_asset)
    print(f"  [DEPLOYED] {dest_asset} (64x16)")

    # Mirror to brain directory
    dest_brain = os.path.join(BRAIN_DIR, "shot_trench_shotgun.png")
    sheet.save(dest_brain)
    print(f"  [MIRRORED] {dest_brain}")

    # Generate animated GIF preview
    frames = [sheet.crop((i * 16, 0, (i + 1) * 16, 16)).resize((64, 64), Image.NEAREST) for i in range(4)]
    gif_path = os.path.join(REVIEW_DIR, "shotgun_pellet_animated_4x.gif")
    gif_brain = os.path.join(BRAIN_DIR, "shotgun_pellet_animated_4x.gif")
    frames[0].save(gif_path, save_all=True, append_images=frames[1:], duration=100, loop=0)
    frames[0].save(gif_brain, save_all=True, append_images=frames[1:], duration=100, loop=0)
    print(f"  [SAVED GIF] {gif_brain}")

if __name__ == "__main__":
    main()
