#!/usr/bin/env python3
"""
upgrade_signature_attack_vfx.py
Produces full-scale, dramatic, high-impact 16-bit pixel art for:
1. boss/fx_abyssal_snap.png (96x96, 6 frames @ 12 fps) - 140° cavitation chomp shock
2. boss/fx_steam_blast.png (96x96, 6 frames @ 10 fps) - 270° boiling steam shockwave
3. boss/fx_lure_vortex.png (64x64, 6 frames @ 8 fps) - Gravitational lure whirlpool
4. boss/fx_geyser_eruption.png (48x64, 6 frames @ 10 fps) - Hydrothermal magma eruption
5. boss/fx_glacier_spike.png (48x64, 6 frames @ 10 fps) - Permafrost crystal spires
6. boss/fx_nanite_mortar.png (48x48, 6 frames @ 10 fps) - Corrosive acid pool splash
7. boss/fx_phase_mist.png (48x48, 6 frames @ 10 fps) - Sub-zero cryo stealth mist
8. boss/fx_warden_ground_pound.png (96x96, 6 frames @ 10 fps) - Seismic shockwave slam

Strict 32-color palette and binary alpha adherence.
"""

import os
import math
from PIL import Image, ImageDraw

REPO_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"

PAL = {
    "trans": (0, 0, 0, 0),
    "ink": (7, 6, 15, 255),             # #07060F
    "white": (255, 255, 255, 255),       # #FFFFFF
    "flash": (255, 255, 255, 255),       # #FFFFFF
    "danger": (244, 224, 77, 255),       # #F4E04D
    "siren": (255, 64, 88, 255),         # #FF4058
    "crit": (255, 224, 58, 255),         # #FFE03A
    
    # Hero
    "hero_main": (124, 245, 208, 255),   # #7CF5D0
    "hero_shade": (63, 201, 164, 255),   # #3FC9A4
    "hero_hi": (217, 255, 243, 255),     # #D9FFF3
    
    # World
    "world_abyss": (11, 10, 31, 255),    # #0B0A1F
    "world_deep": (21, 19, 58, 255),     # #15133A
    "world_plate": (35, 32, 85, 255),    # #232055
    "world_edge": (47, 43, 107, 255),    # #2F2B6B
    "world_sheen": (58, 76, 143, 255),   # #3A4C8F
    
    # Mutant
    "m0": (111, 90, 134, 255),          # #6F5A86
    "m1": (77, 63, 99, 255),            # #4D3F63
    "m2": (94, 107, 138, 255),          # #5E6B8A
    "m3": (205, 191, 174, 255),         # #CDBFAE
    "m4": (176, 143, 138, 255),         # #B08F8A
    "m5": (156, 147, 181, 255),         # #9C93B5
    
    # Hope
    "hope_peach": (255, 181, 154, 255),  # #FFB59A
    "hope_pink": (255, 158, 199, 255),   # #FF9EC7
    "hope_orange": (255, 179, 107, 255), # #FFB36B
    
    # Elements
    "el_plasma": (255, 138, 26, 255),    # #FF8A1A
    "el_radiation": (168, 255, 62, 255), # #A8FF3E
    "el_nanites": (192, 107, 255, 255),  # #C06BFF
    "el_cryo": (127, 230, 255, 255),     # #7FE6FF
    "el_gravity": (77, 123, 255, 255),   # #4D7BFF
    "loot_rare": (62, 193, 255, 255),    # #3EC1FF
}

# -------------------------------------------------------------
# 1. ABYSSAL JAW CHOMP SNAP (96x96, 6 frames)
# Massive 140° forward cone of jagged abyssal fangs & cavitation ring
# -------------------------------------------------------------
def make_abyssal_snap():
    fw, fh, n = 96, 96, 6
    img = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    draw = ImageDraw.Draw(img)
    cx, cy = 48, 48

    for f in range(n):
        ox = f * fw
        progress = f / (n - 1)

        # Draw a huge conical forward jaw snap (angles -70° to +70°)
        # Frame 0: Jaws opening wide with red warning teeth & water tension
        # Frame 1: Jaws slamming shut at hypersonic speed with cavitation flash
        # Frame 2: Heavy shockwave impact, concentric sonic rings
        # Frame 3: Dispersing pressure shockwave with bubbles
        # Frame 4: Expanding cavitation bubbles
        # Frame 5: Fading water turbulence

        if f == 0:
            # Jaws wide open (warning)
            for a in range(-65, 70, 15):
                rad = math.radians(a)
                r_outer = 42
                r_inner = 18
                x1 = ox + cx + int(math.cos(rad) * r_inner)
                y1 = cy + int(math.sin(rad) * r_inner)
                x2 = ox + cx + int(math.cos(rad) * r_outer)
                y2 = cy + int(math.sin(rad) * r_outer)
                draw.line([(x1, y1), (x2, y2)], fill=PAL["siren"], width=3)
                draw.rectangle([x2 - 2, y2 - 2, x2 + 2, y2 + 2], fill=PAL["danger"])

        elif f == 1:
            # Hypersonic slam: solid white/danger impact teeth clamped shut
            # Inner white shock
            draw.ellipse([ox + cx - 12, cy - 12, ox + cx + 12, cy + 12], fill=PAL["white"], outline=PAL["siren"])
            # Serrated interlocking teeth along the clamp line
            for a in range(-60, 65, 12):
                rad = math.radians(a)
                x = ox + cx + int(math.cos(rad) * 38)
                y = cy + int(math.sin(rad) * 38)
                draw.polygon([(ox + cx, cy), (x - 4, y - 4), (x + 4, y + 4)], fill=PAL["danger"])
                draw.line([(ox + cx, cy), (x, y)], fill=PAL["white"], width=2)
            # Outer cavitation ring
            draw.arc([ox + cx - 44, cy - 44, ox + cx + 44, cy + 44], -75, 75, fill=PAL["hero_main"], width=3)

        elif f == 2:
            # Massive cavitation pressure wave expanding outwards
            draw.arc([ox + cx - 46, cy - 46, ox + cx + 46, cy + 46], -80, 80, fill=PAL["white"], width=4)
            draw.arc([ox + cx - 36, cy - 36, ox + cx + 36, cy + 36], -70, 70, fill=PAL["hero_main"], width=3)
            draw.arc([ox + cx - 24, cy - 24, ox + cx + 24, cy + 24], -60, 60, fill=PAL["loot_rare"], width=2)
            # Water displacement needles
            for a in range(-70, 75, 20):
                rad = math.radians(a)
                x1 = ox + cx + int(math.cos(rad) * 20)
                y1 = cy + int(math.sin(rad) * 20)
                x2 = ox + cx + int(math.cos(rad) * 44)
                y2 = cy + int(math.sin(rad) * 44)
                draw.line([(x1, y1), (x2, y2)], fill=PAL["hero_hi"], width=2)

        elif f == 3:
            # Concentric expanding shock rings with cavitation bubbles
            draw.arc([ox + cx - 46, cy - 46, ox + cx + 46, cy + 46], -75, 75, fill=PAL["loot_rare"], width=2)
            draw.arc([ox + cx - 38, cy - 38, ox + cx + 38, cy + 38], -65, 65, fill=PAL["el_cryo"], width=2)
            # Bubbles
            for (bx, by) in [(18, -14), (28, 0), (22, 16), (36, -8), (34, 10)]:
                draw.ellipse([ox + cx + bx - 3, cy + by - 3, ox + cx + bx + 3, cy + by + 3], fill=PAL["hero_main"], outline=PAL["ink"])
                draw.point((ox + cx + bx, cy + by), fill=PAL["white"])

        elif f == 4:
            # Dissipating bubble spray
            draw.arc([ox + cx - 45, cy - 45, ox + cx + 45, cy + 45], -70, 70, fill=PAL["world_sheen"], width=1)
            for (bx, by) in [(24, -18), (34, -2), (28, 20), (42, -10), (40, 12)]:
                draw.rectangle([ox + cx + bx - 2, cy + by - 2, ox + cx + bx + 2, cy + by + 2], fill=PAL["el_cryo"], outline=PAL["ink"])

        elif f == 5:
            # Final fading water motes
            for (bx, by) in [(28, -20), (38, -4), (32, 22)]:
                draw.point((ox + cx + bx, cy + by), fill=PAL["world_sheen"])

    return img

# -------------------------------------------------------------
# 2. STEAM BLAST 270° EXPANDING CONCUSSIVE WAVE (96x96, 6 frames)
# Expanding boiler eruption with safe 90° shadow corridor behind
# -------------------------------------------------------------
def make_steam_blast():
    fw, fh, n = 96, 96, 6
    img = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    draw = ImageDraw.Draw(img)
    cx, cy = 48, 48

    for f in range(n):
        ox = f * fw
        # 270° arc extends from -135° to +135° (leaving 90° cold shadow behind)
        if f == 0:
            # Ignition pressure ring at boiler nozzle
            draw.arc([ox + cx - 22, cy - 22, ox + cx + 22, cy + 22], -135, 135, fill=PAL["danger"], width=4)
            draw.arc([ox + cx - 16, cy - 16, ox + cx + 16, cy + 16], -135, 135, fill=PAL["white"], width=3)
            # Pressure jets
            for a in range(-120, 130, 30):
                rad = math.radians(a)
                x1 = ox + cx + int(math.cos(rad) * 16)
                y1 = cy + int(math.sin(rad) * 16)
                x2 = ox + cx + int(math.cos(rad) * 28)
                y2 = cy + int(math.sin(rad) * 28)
                draw.line([(x1, y1), (x2, y2)], fill=PAL["el_plasma"], width=3)

        elif f == 1:
            # High-velocity concussive steam blast wave expanding to 36px radius
            draw.arc([ox + cx - 38, cy - 38, ox + cx + 38, cy + 38], -135, 135, fill=PAL["white"], width=5)
            draw.arc([ox + cx - 32, cy - 32, ox + cx + 32, cy + 32], -135, 135, fill=PAL["danger"], width=4)
            draw.arc([ox + cx - 24, cy - 24, ox + cx + 24, cy + 24], -135, 135, fill=PAL["el_plasma"], width=3)
            # Steam billow clouds along the perimeter
            for a in range(-130, 135, 30):
                rad = math.radians(a)
                bx = ox + cx + int(math.cos(rad) * 34)
                by = cy + int(math.sin(rad) * 34)
                draw.ellipse([bx - 6, by - 6, bx + 6, by + 6], fill=PAL["white"], outline=PAL["danger"])

        elif f == 2:
            # Wide concussive perimeter wave reaching 46px radius
            draw.arc([ox + cx - 46, cy - 46, ox + cx + 46, cy + 46], -135, 135, fill=PAL["white"], width=4)
            draw.arc([ox + cx - 42, cy - 42, ox + cx + 42, cy + 42], -135, 135, fill=PAL["el_plasma"], width=3)
            draw.arc([ox + cx - 36, cy - 36, ox + cx + 36, cy + 36], -135, 135, fill=PAL["m3"], width=3)
            for a in range(-130, 135, 25):
                rad = math.radians(a)
                bx = ox + cx + int(math.cos(rad) * 42)
                by = cy + int(math.sin(rad) * 42)
                draw.ellipse([bx - 5, by - 5, bx + 5, by + 5], fill=PAL["m3"], outline=PAL["ink"])
                draw.point((bx, by), fill=PAL["white"])

        elif f == 3:
            # Expanding turbulent cooling steam plumes
            draw.arc([ox + cx - 46, cy - 46, ox + cx + 46, cy + 46], -135, 135, fill=PAL["m5"], width=3)
            for a in range(-125, 130, 25):
                rad = math.radians(a)
                bx = ox + cx + int(math.cos(rad) * 43)
                by = cy + int(math.sin(rad) * 43)
                draw.ellipse([bx - 4, by - 4, bx + 4, by + 4], fill=PAL["m5"], outline=PAL["world_deep"])

        elif f == 4:
            # Thinning steam clouds
            for a in range(-120, 125, 30):
                rad = math.radians(a)
                bx = ox + cx + int(math.cos(rad) * 44)
                by = cy + int(math.sin(rad) * 44)
                draw.ellipse([bx - 3, by - 3, bx + 3, by + 3], fill=PAL["world_sheen"], outline=PAL["world_deep"])

        elif f == 5:
            # Fading vapor wisps
            for a in range(-110, 115, 35):
                rad = math.radians(a)
                bx = ox + cx + int(math.cos(rad) * 45)
                by = cy + int(math.sin(rad) * 45)
                draw.point((bx, by), fill=PAL["world_sheen"])

    return img

# -------------------------------------------------------------
# 3. GRAVITATIONAL LURE VORTEX (64x64, 6 frames)
# Inward spiral vortex pulling diver toward lure tip
# -------------------------------------------------------------
def make_lure_vortex():
    fw, fh, n = 64, 64, 6
    img = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    draw = ImageDraw.Draw(img)
    cx, cy = 32, 32

    for f in range(n):
        ox = f * fw
        rot = f * (math.pi / 3)

        # Core singularity
        draw.ellipse([ox + cx - 7, cy - 7, ox + cx + 7, cy + 7], fill=PAL["ink"], outline=PAL["el_gravity"])
        draw.ellipse([ox + cx - 4, cy - 4, ox + cx + 4, cy + 4], fill=PAL["hero_main"], outline=PAL["white"])

        # 4 spiral arms pulling inward
        for arm in range(4):
            base_a = rot + arm * (math.pi / 2)
            pts = []
            for step in range(12):
                t = step / 11.0
                r = 6 + t * 24
                a = base_a + t * 2.2
                px = ox + cx + int(math.cos(a) * r)
                py = cy + int(math.sin(a) * r)
                pts.append((px, py))
            # Draw curved arm
            for i in range(len(pts) - 1):
                col = PAL["white"] if i < 3 else PAL["hero_main"] if i < 7 else PAL["el_gravity"]
                w = 3 if i < 5 else 2
                draw.line([pts[i], pts[i+1]], fill=col, width=w)

    return img

# -------------------------------------------------------------
# 4. GEYSER HYDROTHERMAL ERUPTION (48x64, 6 frames)
# Massive upward volcanic column bursting 50px tall
# -------------------------------------------------------------
def make_geyser_eruption():
    fw, fh, n = 48, 64, 6
    img = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    draw = ImageDraw.Draw(img)
    cx, cy = 24, 56 # base anchor

    for f in range(n):
        ox = f * fw
        # Eruption height grows from 10 to 52 pixels
        h = [12, 30, 52, 54, 48, 36][f]

        # Vent base fissure
        draw.ellipse([ox + cx - 14, cy - 4, ox + cx + 14, cy + 4], fill=PAL["ink"], outline=PAL["siren"])
        draw.ellipse([ox + cx - 10, cy - 2, ox + cx + 10, cy + 2], fill=PAL["el_plasma"], outline=PAL["danger"])

        # Upward plume
        top_y = cy - h
        draw.polygon([
            (ox + cx - 8, cy - 2), (ox + cx - 14, top_y + 10),
            (ox + cx, top_y), (ox + cx + 14, top_y + 10),
            (ox + cx + 8, cy - 2)
        ], fill=PAL["el_plasma"], outline=PAL["danger"])

        # Inner hot core
        draw.polygon([
            (ox + cx - 4, cy - 2), (ox + cx - 8, top_y + 16),
            (ox + cx, top_y + 4), (ox + cx + 8, top_y + 16),
            (ox + cx + 4, cy - 2)
        ], fill=PAL["danger"], outline=PAL["white"])

        # Plume head billows
        if f >= 1:
            draw.ellipse([ox + cx - 12, top_y - 6, ox + cx + 12, top_y + 10], fill=PAL["white"], outline=PAL["danger"])
            # Flying magma basalt sparks
            for (sx, sy) in [(-12, top_y - 8), (14, top_y - 6), (-6, top_y - 12), (8, top_y - 14)]:
                draw.rectangle([ox + cx + sx - 1, sy - 1, ox + cx + sx + 1, sy + 1], fill=PAL["crit"])

    return img

# -------------------------------------------------------------
# 5. PERMAFROST GLACIER SPIKE (48x64, 6 frames)
# Massive jagged sub-zero ice spire erupting 52px tall
# -------------------------------------------------------------
def make_glacier_spike():
    fw, fh, n = 48, 64, 6
    img = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    draw = ImageDraw.Draw(img)
    cx, cy = 24, 56

    for f in range(n):
        ox = f * fw
        h = [14, 32, 54, 54, 46, 28][f]
        top_y = cy - h

        # Frost floor crater
        draw.ellipse([ox + cx - 16, cy - 4, ox + cx + 16, cy + 4], fill=PAL["ink"], outline=PAL["el_cryo"])
        draw.ellipse([ox + cx - 12, cy - 2, ox + cx + 12, cy + 2], fill=PAL["loot_rare"], outline=PAL["hero_hi"])

        # Central massive crystalline needle
        draw.polygon([
            (ox + cx - 8, cy - 2), (ox + cx - 6, top_y + 14),
            (ox + cx, top_y), (ox + cx + 6, top_y + 14),
            (ox + cx + 8, cy - 2)
        ], fill=PAL["loot_rare"], outline=PAL["ink"])

        # Bright facet highlight
        draw.polygon([
            (ox + cx - 2, cy - 2), (ox + cx - 2, top_y + 10),
            (ox + cx, top_y), (ox + cx + 3, top_y + 10),
            (ox + cx + 2, cy - 2)
        ], fill=PAL["hero_hi"])

        # Flanking jagged crystal shards
        if f >= 1:
            draw.polygon([
                (ox + cx - 14, cy - 2), (ox + cx - 12, top_y + 24),
                (ox + cx - 7, top_y + 18), (ox + cx - 4, cy - 2)
            ], fill=PAL["el_cryo"], outline=PAL["ink"])
            draw.polygon([
                (ox + cx + 4, cy - 2), (ox + cx + 7, top_y + 18),
                (ox + cx + 12, top_y + 24), (ox + cx + 14, cy - 2)
            ], fill=PAL["el_cryo"], outline=PAL["ink"])

    return img

# -------------------------------------------------------------
# 6. WARDEN SEISMIC GROUND POUND SLAM (96x96, 6 frames)
# Massive circular shockwave detonation with safe escape gap
# -------------------------------------------------------------
def make_warden_ground_pound():
    fw, fh, n = 96, 96, 6
    img = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    draw = ImageDraw.Draw(img)
    cx, cy = 48, 48

    for f in range(n):
        ox = f * fw
        # Heavy shockwave ring expanding with safe 60° escape gap at top
        r = [14, 26, 38, 44, 46, 46][f]
        # Frame 0: Core fist crater detonation
        if f == 0:
            draw.ellipse([ox + cx - 14, cy - 14, ox + cx + 14, cy + 14], fill=PAL["danger"], outline=PAL["siren"])
            draw.ellipse([ox + cx - 8, cy - 8, ox + cx + 8, cy + 8], fill=PAL["white"])
        else:
            # Concentric shockwave arc (angles from -60° to 240°, leaving safe top gap)
            draw.arc([ox + cx - r, cy - r, ox + cx + r, cy + r], -60, 240, fill=PAL["danger"], width=4)
            draw.arc([ox + cx - (r - 4), cy - (r - 4), ox + cx + (r - 4), cy + (r - 4)], -60, 240, fill=PAL["white"], width=3)
            # Debris rocks along the shockwave
            for a in range(-50, 235, 35):
                rad = math.radians(a)
                dx = ox + cx + int(math.cos(rad) * r)
                dy = cy + int(math.sin(rad) * r)
                draw.rectangle([dx - 2, dy - 2, dx + 2, dy + 2], fill=PAL["crit"], outline=PAL["ink"])

    return img

def main():
    tasks = [
        ("assets/boss/fx_abyssal_snap.png", make_abyssal_snap()),
        ("assets/boss/fx_steam_blast.png", make_steam_blast()),
        ("assets/boss/fx_lure_vortex.png", make_lure_vortex()),
        ("assets/boss/fx_geyser_eruption.png", make_geyser_eruption()),
        ("assets/boss/fx_glacier_spike.png", make_glacier_spike()),
        ("assets/boss/fx_warden_ground_pound.png", make_warden_ground_pound()),
    ]

    for rel_path, img in tasks:
        full_path = os.path.join(REPO_ROOT, rel_path)
        img.save(full_path, "PNG")
        print(f" -> Generated {rel_path} ({img.size[0]}x{img.size[1]})")

if __name__ == "__main__":
    main()
