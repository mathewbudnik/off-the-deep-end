#!/usr/bin/env python3
"""
tools/craft_archive_bestiary_specimens.py
Unique 32x32 Preserved Bio-Specimen Tissue & Organ Icons for Bestiary
Author: Antigravity / Gemini for Mathew Budnik (Into the Deep)

Crafts 14 bespoke biological specimen icons in assets/icons/specimens/:
7 Regular Enemies:
1. icon_specimen_swarmer.png     - Pickled translucent swarmer embryo in formalin
2. icon_specimen_runner.png      - Dissected runner leaping tendon & claw tissue
3. icon_specimen_lunger.png      - Glowing explosive volatile muscle gland
4. icon_specimen_marked.png      - Station biometric beacon & tissue tag
5. icon_specimen_spitter.png     - Dissected caustic venom sac with dripping bile
6. icon_specimen_eel.png         - Preserved bio-electric eel coil with shock nodes
7. icon_specimen_puffer.png      - Spiny toxic bio-mine bladder with spines

7 Grand Bosses:
8. icon_specimen_sentinel.png    - Warden titanium eye-plate with crimson sensor
9. icon_specimen_hive_mother.png - Pulsating abyssal egg sac with tentacle filaments
10. icon_specimen_prism_core.png - Flawless geometric reactor refraction crystal
11. icon_specimen_dread_maw.png  - Ancient serrated prehistoric maw tooth
12. icon_specimen_pyroclast.png  - Crystallized boiler magma core with lava cracks
13. icon_specimen_vector.png     - Station superconductor relay with live wiring
14. icon_specimen_rime_stalker.png - Glacial cryo-scythe talon frozen in solid ice
"""

import os
import math
from PIL import Image, ImageDraw

PROJECT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SPECIMENS_DIR = os.path.join(PROJECT_DIR, "assets", "icons", "specimens")
BRAIN_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074"

os.makedirs(SPECIMENS_DIR, exist_ok=True)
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

def render_specimen_icon(sp_id):
    im = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    cx, cy = 16, 16

    if sp_id == "swarmer":
        # Curled translucent larval swarmer
        d.ellipse([cx - 7, cy - 8, cx + 7, cy + 8], fill=(45, 95, 80, 255))
        d.ellipse([cx - 5, cy - 6, cx + 5, cy + 6], fill=(95, 205, 175, 255))
        d.ellipse([cx - 2, cy - 4, cx + 2, cy + 2], fill=WHITE)
        # Red eye dot
        d.point((cx + 2, cy - 3), fill=(255, 45, 65, 255))
        # Tail curl
        d.arc([cx - 8, cy - 2, cx + 4, cy + 10], 45, 270, fill=(95, 205, 175, 255), width=2)

    elif sp_id == "runner":
        # Dissected runner leaping tendon & claw
        d.polygon([(cx - 7, cy - 10), (cx + 3, cy - 5), (cx - 2, cy + 4), (cx + 8, cy + 9), (cx + 2, cy + 11), (cx - 8, cy + 2)], fill=(180, 85, 45, 255))
        d.line([(cx - 4, cy - 8), (cx + 1, cy - 4), (cx - 3, cy + 3), (cx + 4, cy + 8)], fill=(255, 190, 100, 255), width=2)
        # Sharp bone claw
        d.polygon([(cx + 6, cy + 7), (cx + 11, cy + 10), (cx + 7, cy + 12)], fill=(245, 240, 225, 255))

    elif sp_id == "lunger":
        # Glowing explosive muscle gland in glass ring
        d.ellipse([cx - 9, cy - 9, cx + 9, cy + 9], outline=(75, 85, 95, 255), width=2)
        d.ellipse([cx - 7, cy - 7, cx + 7, cy + 7], fill=(220, 95, 25, 255))
        d.ellipse([cx - 4, cy - 4, cx + 4, cy + 4], fill=(255, 215, 50, 255))
        d.point((cx, cy), fill=WHITE)

    elif sp_id == "marked":
        # Biometric tracking beacon canister
        d.rectangle([cx - 6, cy - 9, cx + 6, cy + 9], fill=(50, 60, 75, 255))
        d.rectangle([cx - 4, cy - 7, cx + 4, cy + 7], fill=(30, 40, 52, 255))
        # Golden telemetry target reticle
        d.ellipse([cx - 4, cy - 4, cx + 4, cy + 4], outline=(255, 195, 30, 255), width=1)
        d.point((cx, cy), fill=WHITE)
        d.point((cx, cy - 7), fill=(255, 45, 45, 255)) # Blinking red LED

    elif sp_id == "spitter":
        # Caustic venom sac with dripping bile
        d.ellipse([cx - 7, cy - 9, cx + 7, cy + 5], fill=(35, 115, 45, 255))
        d.ellipse([cx - 5, cy - 7, cx + 5, cy + 3], fill=(85, 215, 75, 255))
        d.point((cx - 2, cy - 4), fill=WHITE)
        # Dripping acid teardrops
        d.polygon([(cx - 1, cy + 6), (cx + 1, cy + 6), (cx, cy + 11)], fill=(120, 255, 95, 255))

    elif sp_id == "eel":
        # Bio-electric eel coil with shock nodes
        d.arc([cx - 8, cy - 8, cx + 8, cy + 8], 30, 330, fill=(30, 85, 160, 255), width=3)
        for a in [60, 150, 240, 315]:
            rad = math.radians(a)
            nx, ny = int(cx + 8 * math.cos(rad)), int(cy + 8 * math.sin(rad))
            d.ellipse([nx - 2, ny - 2, nx + 2, ny + 2], fill=(0, 220, 255, 255))
            d.point((nx, ny), fill=WHITE)

    elif sp_id == "puffer":
        # Spiny toxic puffer sac with spines
        d.ellipse([cx - 7, cy - 7, cx + 7, cy + 7], fill=(160, 110, 35, 255))
        d.ellipse([cx - 5, cy - 5, cx + 5, cy + 5], fill=(225, 175, 65, 255))
        d.point((cx - 1, cy - 2), fill=WHITE)
        # Radiating spines
        for a in range(0, 360, 45):
            rad = math.radians(a)
            sx1, sy1 = int(cx + 7 * math.cos(rad)), int(cy + 7 * math.sin(rad))
            sx2, sy2 = int(cx + 11 * math.cos(rad)), int(cy + 11 * math.sin(rad))
            d.line([(sx1, sy1), (sx2, sy2)], fill=(255, 230, 140, 255), width=2)

    # 7 Grand Bosses:
    elif sp_id == "sentinel":
        # Warden titanium eye-plate with crimson sensor
        d.rectangle([cx - 8, cy - 8, cx + 8, cy + 8], fill=(60, 65, 78, 255))
        d.rectangle([cx - 6, cy - 6, cx + 6, cy + 6], fill=(30, 35, 45, 255))
        d.ellipse([cx - 4, cy - 4, cx + 4, cy + 4], fill=(220, 25, 45, 255))
        d.ellipse([cx - 2, cy - 2, cx + 2, cy + 2], fill=WHITE)
        d.line([(cx - 7, cy), (cx + 7, cy)], fill=(255, 100, 100, 255), width=1)

    elif sp_id == "hive_mother":
        # Pulsating egg sac cluster with tentacle filaments
        d.ellipse([cx - 8, cy - 5, cx + 2, cy + 5], fill=(25, 75, 55, 255))
        d.ellipse([cx - 2, cy - 7, cx + 8, cy + 3], fill=(45, 135, 95, 255))
        d.ellipse([cx - 5, cy + 1, cx + 4, cy + 9], fill=(65, 175, 125, 255))
        d.point((cx + 1, cy - 3), fill=WHITE); d.point((cx - 2, cy + 4), fill=WHITE)
        # Tentacle tendrils
        d.line([(cx - 8, cy + 5), (cx - 11, cy + 10)], fill=(35, 105, 75, 255), width=2)
        d.line([(cx + 6, cy + 5), (cx + 10, cy + 10)], fill=(35, 105, 75, 255), width=2)

    elif sp_id == "prism_core":
        # Geometric reactor refraction crystal
        d.polygon([(cx, cy - 10), (cx + 8, cy - 3), (cx + 5, cy + 8), (cx - 5, cy + 8), (cx - 8, cy - 3)], fill=(0, 195, 225, 255))
        d.polygon([(cx, cy - 8), (cx + 6, cy - 2), (cx + 4, cy + 6), (cx - 4, cy + 6), (cx - 6, cy - 2)], fill=(120, 240, 255, 255))
        d.polygon([(cx, cy - 5), (cx + 3, cy), (cx, cy + 4), (cx - 3, cy)], fill=WHITE)

    elif sp_id == "dread_maw":
        # Ancient serrated abyssal maw tooth
        d.polygon([(cx, cy + 10), (cx - 7, cy - 7), (cx, cy - 9), (cx + 7, cy - 7)], fill=(225, 215, 195, 255))
        d.polygon([(cx, cy + 7), (cx - 5, cy - 5), (cx, cy - 7), (cx + 5, cy - 5)], fill=WHITE)
        # Serrations on edges
        for sy in [-5, -1, 3]:
            d.point((cx - 4, cy + sy), fill=(160, 30, 30, 255))
            d.point((cx + 4, cy + sy), fill=(160, 30, 30, 255))

    elif sp_id == "pyroclast":
        # Crystallized boiler magma core
        d.ellipse([cx - 8, cy - 8, cx + 8, cy + 8], fill=(60, 25, 18, 255))
        d.ellipse([cx - 6, cy - 6, cx + 6, cy + 6], fill=(220, 65, 15, 255))
        # Glowing lava fissures
        d.line([(cx - 5, cy - 3), (cx + 1, cy - 1), (cx - 1, cy + 4), (cx + 5, cy + 5)], fill=(255, 210, 50, 255), width=2)
        d.point((cx, cy), fill=WHITE)

    elif sp_id == "vector":
        # Superconductor relay with copper wiring
        d.rectangle([cx - 7, cy - 7, cx + 7, cy + 7], fill=(45, 48, 58, 255))
        d.rectangle([cx - 5, cy - 5, cx + 5, cy + 5], fill=(25, 28, 38, 255))
        # Copper wiring cross
        d.line([(cx - 9, cy), (cx + 9, cy)], fill=(215, 125, 35, 255), width=2)
        d.line([(cx, cy - 9), (cx, cy + 9)], fill=(215, 125, 35, 255), width=2)
        d.point((cx, cy), fill=(255, 235, 80, 255))

    elif sp_id == "rime_stalker":
        # Glacial frost scythe talon frozen in ice
        d.polygon([(cx - 8, cy + 7), (cx + 2, cy - 8), (cx + 9, cy - 4), (cx - 1, cy + 10)], fill=(90, 160, 220, 255))
        d.polygon([(cx - 6, cy + 5), (cx + 1, cy - 6), (cx + 7, cy - 3), (cx - 1, cy + 8)], fill=(185, 235, 255, 255))
        d.line([(cx - 4, cy + 4), (cx + 4, cy - 3)], fill=WHITE, width=2)

    return enforce_binary_alpha(apply_ink_outline(im))

SPECIMENS_LIST = [
    "swarmer", "runner", "lunger", "marked", "spitter", "eel", "puffer",
    "sentinel", "hive_mother", "prism_core", "dread_maw", "pyroclast", "vector", "rime_stalker"
]

def main():
    print("=================================================================")
    print("  CRAFTING 14 BESTIARY SPECIMEN TISSUE / ORGAN SPRITES           ")
    print("=================================================================")
    for sp_id in SPECIMENS_LIST:
        im = render_specimen_icon(sp_id)
        filename = f"icon_specimen_{sp_id}.png"
        path = os.path.join(SPECIMENS_DIR, filename)
        im.save(path)
        brain_path = os.path.join(BRAIN_DIR, filename)
        im.save(brain_path)
        print(f"  [SAVED] {filename} (32x32)")

if __name__ == "__main__":
    main()
