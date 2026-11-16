#!/usr/bin/env python3
"""
tools/craft_archive_combos.py
Unique 32x32 Reaction / Combo Sigil Sprites for All 23 Archive Combos
Author: Antigravity / Gemini for Mathew Budnik (Into the Deep)

Crafts 23 bespoke reaction catalyst / sigil sprites in assets/icons/reactions/:
1. icon_rx_pinball-blast.png       - Bouncing kinetic explosive nova
2. icon_rx_afterburner.png         - Roaring twin thermite rocket thruster plume
3. icon_rx_shish-kebab.png         - Incandescent piercing needle flame skewer
4. icon_rx_blood-bloom.png         - Sanguine crimson healing life-bloom orchid
5. icon_rx_sugar-rush.png          - Hyper-voltage effervescent yellow spark burst
6. icon_rx_soda-geyser.png         - High-pressure effervescent steam geyser
7. icon_rx_bloodbath.png           - Crimson blood pool throwing red lightning
8. icon_rx_dead-eye.png            - Radiant marksman optic beam reticle
9. icon_rx_flash-freeze.png        - Shattering cryogenic frost shockwave
10. icon_rx_sonic-boom.png         - Heavy golden seismic compression ring
11. icon_rx_phantom-quake.png      - Eerie spectral ghost ground rupture
12. icon_rx_napalm-pinata.png      - Searing cluster bomblet bursting napalm
13. icon_rx_thunder-crit.png       - Electrified lucky tooth with lightning arc
14. icon_rx_echo-storm.png         - Amethyst violent resonance lightning storm
15. icon_rx_kaleidoscope.png       - Multi-faceted crystalline prism shard burst
16. icon_rx_pinball-apocalypse.png - Cataclysmic bouncing thermonuclear nova
17. icon_rx_perfect-storm.png      - Piercing auroral particle beam with corona
18. icon_rx_last-stand.png         - Terminal blood-red temporal barrier shield
19. icon_rx_absolute-zero.png      - Sub-zero gravitational cryo singularity
20. icon_rx_event-horizon.png      - Void accretion singularity vortex
21. icon_rx_eclipse.png            - Total solar occultation shadow corona
22. icon_rx_golden-age.png         - Opulent radiant golden supernova
23. icon_rx_blood-opera.png        - Majestic vampiric blood-waltz nova

Guaranteed 100% binary alpha {0, 255} and 32x32 dimensions.
"""

import os
import math
from PIL import Image, ImageDraw

PROJECT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
REACTIONS_DIR = os.path.join(PROJECT_DIR, "assets", "icons", "reactions")
BRAIN_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074"

os.makedirs(REACTIONS_DIR, exist_ok=True)
os.makedirs(BRAIN_DIR, exist_ok=True)

INK   = (7, 6, 15, 255)
WHITE = (255, 255, 255, 255)

def enforce_binary_alpha(im):
    out = im.convert("RGBA")
    pix = out.load()
    w, h = out.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = pix[x, y]
            pix[x, y] = (0, 0, 0, 0) if a < 128 else (r, g, b, 255)
    return out

def apply_ink_outline(im):
    out = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    pix = im.load()
    op = out.load()
    for y in range(32):
        for x in range(32):
            if pix[x, y][3] > 0:
                op[x, y] = pix[x, y]
            else:
                has_n = any(0 <= x+dx < 32 and 0 <= y+dy < 32 and pix[x+dx, y+dy][3] > 0 for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)])
                if has_n:
                    op[x, y] = INK
    return out

def render_rx_icon(rx_id):
    im = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    cx, cy = 16, 16

    if rx_id in ["pinball-blast", "pinball-apocalypse"]:
        # Bouncing kinetic sphere with explosive shock ring
        color_core = (255, 235, 120, 255) if rx_id == "pinball-blast" else (255, 255, 255, 255)
        color_ring = (255, 110, 30, 255) if rx_id == "pinball-blast" else (255, 70, 15, 255)
        d.ellipse([cx - 10, cy - 10, cx + 10, cy + 10], fill=(60, 20, 10, 255))
        d.ellipse([cx - 8, cy - 8, cx + 8, cy + 8], fill=color_ring)
        d.ellipse([cx - 5, cy - 5, cx + 5, cy + 5], fill=(255, 185, 30, 255))
        d.ellipse([cx - 3, cy - 3, cx + 3, cy + 3], fill=color_core)
        d.point((cx - 1, cy - 1), fill=WHITE)
        # Kinetic bounce trajectory arcs
        for a in [45, 135, 225, 315]:
            rad = math.radians(a)
            bx, by = int(cx + 12 * math.cos(rad)), int(cy + 12 * math.sin(rad))
            d.point((bx, by), fill=(255, 210, 50, 255))

    elif rx_id == "afterburner":
        # Twin roaring rocket plumes
        for ox in [-5, 5]:
            tx = cx + ox
            d.polygon([(tx - 4, cy - 8), (tx + 4, cy - 8), (tx + 2, cy - 3), (tx - 2, cy - 3)], fill=(75, 80, 95, 255)) # Nozzle
            d.polygon([(tx - 3, cy - 2), (tx + 3, cy - 2), (tx + 4, cy + 8), (tx, cy + 12), (tx - 4, cy + 8)], fill=(255, 60, 15, 255)) # Outer flame
            d.polygon([(tx - 2, cy - 2), (tx + 2, cy - 2), (tx + 2, cy + 6), (tx, cy + 9), (tx - 2, cy + 6)], fill=(255, 190, 30, 255)) # Inner core
            d.line([(tx, cy - 1), (tx, cy + 5)], fill=WHITE, width=1)

    elif rx_id == "shish-kebab":
        # Piercing incandescent skewer
        d.line([(5, 27), (27, 5)], fill=(200, 215, 230, 255), width=2) # Skewer blade
        d.point((27, 4), fill=WHITE); d.point((28, 5), fill=WHITE)
        # Flaming meat/embers along blade
        for ex, ey, col in [(12, 20, (255, 80, 15)), (16, 16, (255, 160, 20)), (20, 12, (255, 220, 40))]:
            d.ellipse([ex - 4, ey - 4, ex + 4, ey + 4], fill=col)
            d.point((ex, ey), fill=WHITE)

    elif rx_id in ["blood-bloom", "blood-opera"]:
        # Sanguine blooming orchid with healing droplets
        petal_col = (255, 45, 85, 255) if rx_id == "blood-bloom" else (230, 20, 60, 255)
        core_col = (255, 200, 220, 255) if rx_id == "blood-bloom" else (255, 240, 200, 255)
        # 5 petals
        for a in range(0, 360, 72):
            rad = math.radians(a)
            px, py = int(cx + 8 * math.cos(rad)), int(cy + 8 * math.sin(rad))
            d.ellipse([px - 4, py - 4, px + 4, py + 4], fill=petal_col)
        d.ellipse([cx - 4, cy - 4, cx + 4, cy + 4], fill=(160, 15, 40, 255))
        d.ellipse([cx - 2, cy - 2, cx + 2, cy + 2], fill=core_col)
        # Droplets
        d.point((cx - 8, cy + 10), fill=petal_col); d.point((cx + 9, cy - 9), fill=petal_col)

    elif rx_id == "sugar-rush":
        # Hyper-voltage fizzing sugar ampoule
        d.rectangle([cx - 4, cy - 9, cx + 4, cy + 9], fill=(255, 220, 40, 255))
        d.rectangle([cx - 2, cy - 7, cx + 2, cy + 7], fill=WHITE)
        for a in [30, 90, 150, 210, 270, 330]:
            rad = math.radians(a)
            sx, sy = int(cx + 10 * math.cos(rad)), int(cy + 10 * math.sin(rad))
            d.point((sx, sy), fill=(255, 245, 100, 255))

    elif rx_id == "soda-geyser":
        # Pressurized pink effervescent geyser
        d.polygon([(cx - 7, cy + 11), (cx + 7, cy + 11), (cx + 3, cy - 6), (cx - 3, cy - 6)], fill=(255, 140, 170, 255))
        d.ellipse([cx - 9, cy - 12, cx + 9, cy - 4], fill=(255, 185, 205, 255))
        d.ellipse([cx - 5, cy - 10, cx + 5, cy - 6], fill=WHITE)
        for dy in [-2, 2, 6]:
            d.point((cx - 2, cy + dy), fill=WHITE)
            d.point((cx + 2, cy + dy + 1), fill=WHITE)

    elif rx_id == "bloodbath":
        # Crimson blood pool with red lightning
        d.ellipse([cx - 10, cy + 3, cx + 10, cy + 11], fill=(180, 20, 30, 255))
        d.ellipse([cx - 7, cy + 5, cx + 7, cy + 9], fill=(240, 45, 55, 255))
        # Lightning bolts
        d.line([(cx - 5, cy - 11), (cx - 2, cy - 4)], fill=(255, 100, 100, 255), width=2)
        d.line([(cx - 2, cy - 4), (cx - 4, cy + 3)], fill=WHITE, width=2)
        d.line([(cx + 4, cy - 10), (cx + 1, cy - 3)], fill=(255, 100, 100, 255), width=2)
        d.line([(cx + 1, cy - 3), (cx + 3, cy + 4)], fill=WHITE, width=2)

    elif rx_id in ["dead-eye", "perfect-storm"]:
        # Sniper optic reticle with laser beam
        beam_col = (255, 235, 180, 255) if rx_id == "dead-eye" else (180, 255, 250, 255)
        d.line([(4, cy), (28, cy)], fill=beam_col, width=2)
        d.line([(cx, 4), (cx, 28)], fill=beam_col, width=2)
        d.ellipse([cx - 9, cy - 9, cx + 9, cy + 9], outline=(255, 195, 40, 255), width=2)
        d.ellipse([cx - 4, cy - 4, cx + 4, cy + 4], fill=WHITE)

    elif rx_id == "flash-freeze":
        # Cryogenic ice crystal shockwave
        d.polygon([(cx, cy - 11), (cx + 4, cy - 3), (cx + 11, cy), (cx + 4, cy + 3), (cx, cy + 11), (cx - 4, cy + 3), (cx - 11, cy), (cx - 4, cy - 3)], fill=(140, 220, 255, 255))
        d.polygon([(cx, cy - 6), (cx + 2, cy - 2), (cx + 6, cy), (cx + 2, cy + 2), (cx, cy + 6), (cx - 2, cy + 2), (cx - 6, cy), (cx - 2, cy - 2)], fill=WHITE)
        d.ellipse([cx - 2, cy - 2, cx + 2, cy + 2], fill=(220, 250, 255, 255))

    elif rx_id == "sonic-boom":
        # Seismic golden compression rings
        d.ellipse([cx - 11, cy - 11, cx + 11, cy + 11], outline=(255, 170, 20, 255), width=2)
        d.ellipse([cx - 7, cy - 7, cx + 7, cy + 7], outline=(255, 220, 50, 255), width=2)
        d.ellipse([cx - 3, cy - 3, cx + 3, cy + 3], fill=WHITE)

    elif rx_id in ["phantom-quake", "eclipse"]:
        # Spectral purple shadow rupture
        shadow_col = (165, 85, 245, 255) if rx_id == "phantom-quake" else (180, 100, 255, 255)
        d.ellipse([cx - 10, cy - 10, cx + 10, cy + 10], fill=(25, 15, 45, 255))
        d.ellipse([cx - 7, cy - 7, cx + 7, cy + 7], outline=shadow_col, width=2)
        # Eerie claws
        for ox, oy in [(-5, -6), (5, -6), (0, 7)]:
            d.line([(cx + ox, cy + oy), (cx + ox * 1.5, cy + oy * 1.5)], fill=WHITE, width=2)
        d.ellipse([cx - 3, cy - 3, cx + 3, cy + 3], fill=(120, 45, 200, 255))

    elif rx_id == "napalm-pinata":
        # Cluster bomblet bursting napalm
        d.ellipse([cx - 7, cy - 5, cx + 7, cy + 9], fill=(255, 80, 15, 255))
        d.ellipse([cx - 4, cy - 2, cx + 4, cy + 6], fill=(255, 185, 30, 255))
        d.point((cx - 1, cy + 2), fill=WHITE)
        # Fuze and sparks
        d.line([(cx, cy - 5), (cx + 3, cy - 10)], fill=(120, 80, 40, 255), width=2)
        d.point((cx + 4, cy - 11), fill=(255, 240, 100, 255))

    elif rx_id in ["thunder-crit", "echo-storm"]:
        # Electric thunderbolt
        bolt_col = (255, 220, 50, 255) if rx_id == "thunder-crit" else (190, 95, 255, 255)
        d.polygon([(cx + 2, 5), (cx - 5, 15), (cx, 15), (cx - 3, 27), (cx + 6, 13), (cx + 1, 13)], fill=bolt_col)
        d.polygon([(cx + 1, 8), (cx - 3, 15), (cx + 1, 15), (cx - 1, 23), (cx + 4, 14), (cx + 1, 14)], fill=WHITE)

    elif rx_id == "kaleidoscope":
        # Prismatic crystal shard star
        for a, col in [(0, (0, 235, 255)), (60, (255, 75, 160)), (120, (255, 225, 45)),
                       (180, (0, 235, 255)), (240, (255, 75, 160)), (300, (255, 225, 45))]:
            rad = math.radians(a)
            px, py = int(cx + 9 * math.cos(rad)), int(cy + 9 * math.sin(rad))
            d.polygon([(cx, cy), (px - 2, py - 2), (px, py), (px + 2, py + 2)], fill=col)
        d.ellipse([cx - 3, cy - 3, cx + 3, cy + 3], fill=WHITE)

    elif rx_id == "last-stand":
        # Terminal adrenaline barrier shield
        d.polygon([(cx, 5), (cx + 9, 8), (cx + 7, 21), (cx, 27), (cx - 7, 21), (cx - 9, 8)], fill=(235, 35, 35, 255))
        d.polygon([(cx, 8), (cx + 6, 10), (cx + 4, 19), (cx, 23), (cx - 4, 19), (cx - 6, 10)], fill=(255, 130, 130, 255))
        d.line([(cx, 9), (cx, 21)], fill=WHITE, width=2)
        d.line([(cx - 4, 14), (cx + 4, 14)], fill=WHITE, width=2)

    elif rx_id in ["absolute-zero", "event-horizon"]:
        # Gravitational singularity black hole vortex
        d.ellipse([cx - 11, cy - 11, cx + 11, cy + 11], fill=(15, 8, 30, 255))
        accretion = (180, 120, 255, 255) if rx_id == "absolute-zero" else (220, 60, 180, 255)
        d.ellipse([cx - 9, cy - 9, cx + 9, cy + 9], outline=accretion, width=2)
        d.ellipse([cx - 5, cy - 5, cx + 5, cy + 5], fill=INK)
        # Event horizon photon sphere
        d.ellipse([cx - 6, cy - 6, cx + 6, cy + 6], outline=(255, 255, 255, 255), width=1)

    elif rx_id == "golden-age":
        # Opulent golden supernova
        d.ellipse([cx - 10, cy - 10, cx + 10, cy + 10], fill=(255, 175, 15, 255))
        d.ellipse([cx - 6, cy - 6, cx + 6, cy + 6], fill=(255, 235, 60, 255))
        d.ellipse([cx - 3, cy - 3, cx + 3, cy + 3], fill=WHITE)
        # Gold crown rays
        for a in range(0, 360, 45):
            rad = math.radians(a)
            rx, ry = int(cx + 12 * math.cos(rad)), int(cy + 12 * math.sin(rad))
            d.line([(cx, cy), (rx, ry)], fill=(255, 235, 60, 255), width=2)

    return enforce_binary_alpha(apply_ink_outline(im))

REACTIONS_LIST = [
    "pinball-blast", "afterburner", "shish-kebab", "blood-bloom", "sugar-rush",
    "soda-geyser", "bloodbath", "dead-eye", "flash-freeze", "sonic-boom",
    "phantom-quake", "napalm-pinata", "thunder-crit", "echo-storm", "kaleidoscope",
    "pinball-apocalypse", "perfect-storm", "last-stand", "absolute-zero",
    "event-horizon", "eclipse", "golden-age", "blood-opera"
]

def main():
    print("=================================================================")
    print("  CRAFTING 23 UNIQUE REACTION / COMBO SIGILS                     ")
    print("=================================================================")
    for rx_id in REACTIONS_LIST:
        im = render_rx_icon(rx_id)
        filename = f"icon_rx_{rx_id}.png"
        path = os.path.join(REACTIONS_DIR, filename)
        im.save(path)
        brain_path = os.path.join(BRAIN_DIR, filename)
        im.save(brain_path)
        print(f"  [SAVED] {filename} (32x32)")

if __name__ == "__main__":
    main()
