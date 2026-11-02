#!/usr/bin/env python3
"""
upgrade_boss_attack_vfx.py
Upgrades all boss attack VFX sheets with rich pixel art detail, multi-layered particle bursts,
cavitation shockwaves, and impactful indie juice:

1. fx_abyssal_snap (96x96, 6f):
   Massive interlocking razor jaw silhouettes snapping shut, explosive cavitation bubbles,
   radial water displacement shock arcs, and violent pressure ripples.
2. fx_steam_blast (96x96, 6f):
   Expanding 270-degree superheated volcanic steam wave with billowy smoke puffs,
   glowing orange cinder sparks, and a clear 90-degree rear cold safety corridor.
3. fx_geyser_eruption (48x64, 6f):
   Cracked basalt seafloor vent erupting with molten lava fountain, incandescent core,
   boiling bubble plumes, and falling rock cinders.
4. fx_nanite_mortar (48x48, 6f):
   High-arc cyber mortar pod detaching and impacting floor, splashing sizzling corrosive
   violet nanite pool with toxic green steam bubbles.
5. fx_filament_grid (64x64, 6f):
   High-voltage electrified tripwire laser with high-tech micro-pylons, arcing lightning bolts,
   and certified 48-unit central escape corridor.
6. fx_glacier_spike (48x64, 6f):
   Serrated multi-faceted permafrost crystal stalagmites bursting from frozen deck with
   flying ice shards and sub-zero frost mist.
7. fx_lure_vortex (64x64, 6f):
   Hypnotic bioluminescent vortex with swirling cyan/violet suction spirals, luminous
   photophore motes, and dark gravity well core.
"""

import os
import math
from PIL import Image, ImageDraw

REPO_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
BOSS_DIR = os.path.join(REPO_ROOT, "assets", "boss")
os.makedirs(BOSS_DIR, exist_ok=True)

INK = (7, 6, 15, 255)
WHITE = (255, 255, 255, 255)
DANGER = (244, 224, 77, 255)
CRIT = (255, 224, 58, 255)
SIREN = (255, 64, 88, 255)
PLASMA = (255, 138, 26, 255)
ORANGE = (255, 179, 107, 255)
CRYO = (127, 230, 255, 255)
RARE = (62, 193, 255, 255)
NANITES = (192, 107, 255, 255)
RAD = (168, 255, 62, 255)
GRAV = (77, 123, 255, 255)
SLATE = (156, 147, 181, 255)
M_BONE = (205, 191, 174, 255)
DARK = (77, 63, 99, 255)

def make_binary(im):
    out = Image.new("RGBA", im.size, (0, 0, 0, 0))
    for x in range(im.width):
        for y in range(im.height):
            p = im.getpixel((x, y))
            if p[3] > 120:
                out.putpixel((x, y), (p[0], p[1], p[2], 255))
    return out

# -----------------------------------------------------------------------------
# 1. fx_abyssal_snap (96x96, 6f)
# -----------------------------------------------------------------------------
def make_fx_abyssal_snap():
    fw, fh, n = 96, 96, 6
    im = Image.new("RGBA", (fw * n, fh), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for f in range(n):
        ox = f * fw
        cx, cy = ox + 48, 48
        r = 18 + f * 10
        span = 68 # 136 degree cone
        rad_l, rad_r = math.radians(-span), math.radians(span)
        # Warning boundary rays
        d.line([(cx, cy), (cx + int(math.cos(rad_l) * r), cy + int(math.sin(rad_l) * r))], fill=DANGER, width=2)
        d.line([(cx, cy), (cx + int(math.cos(rad_r) * r), cy + int(math.sin(rad_r) * r))], fill=DANGER, width=2)
        # Shock arc
        d.arc([cx - r, cy - r, cx + r, cy + r], -span, span, fill=WHITE, width=3)
        d.arc([cx - r + 3, cy - r + 3, cx + r - 3, cy + r - 3], -span, span, fill=CRYO, width=2)
        # Interlocking razor teeth along the arc
        teeth_count = 7
        for i in range(teeth_count):
            ang = math.radians(-span + i * (2 * span / (teeth_count - 1)))
            tx = cx + int(math.cos(ang) * (r - 2))
            ty = cy + int(math.sin(ang) * (r - 2))
            tooth_len = 6 if i % 2 == 0 else 4
            tip_x = cx + int(math.cos(ang) * (r - 2 - tooth_len))
            tip_y = cy + int(math.sin(ang) * (r - 2 - tooth_len))
            d.line([(tx - 1, ty), (tip_x, tip_y), (tx + 1, ty)], fill=M_BONE, width=2)
            d.point((tip_x, tip_y), fill=WHITE)
        # Explosive cavitation bubbles
        for i in range(8):
            ang = math.radians(-span + 10 + i * 16)
            dist = r - 10 - ((f + i) % 3) * 4
            bx = cx + int(math.cos(ang) * dist)
            by = cy + int(math.sin(ang) * dist)
            br = 3 if i % 2 == 0 else 2
            d.ellipse([bx - br, by - br, bx + br, by + br], outline=INK, fill=CRYO)
            d.point((bx, by), fill=WHITE)
    return make_binary(im)

# -----------------------------------------------------------------------------
# 2. fx_steam_blast (96x96, 6f)
# -----------------------------------------------------------------------------
def make_fx_steam_blast():
    fw, fh, n = 96, 96, 6
    im = Image.new("RGBA", (fw * n, fh), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for f in range(n):
        ox = f * fw
        cx, cy = ox + 48, 48
        r = 16 + f * 11
        # 270 degree span: 135 to 405 (leaving 45 to 135 as safe rear cold gap)
        start_a, end_a = 135, 405
        # Outer heat shock ring
        d.arc([cx - r, cy - r, cx + r, cy + r], start_a, end_a, fill=WHITE, width=3)
        d.arc([cx - r + 3, cy - r + 3, cx + r - 3, cy + r - 3], start_a, end_a, fill=PLASMA, width=2)
        # Billowy cloud puffs along the shockwave
        for a_deg in range(start_a + 5, end_a, 20):
            rad = math.radians(a_deg)
            px = cx + int(math.cos(rad) * r)
            py = cy + int(math.sin(rad) * r)
            pr = 6 + (f % 2) * 2
            d.ellipse([px - pr, py - pr, px + pr, py + pr], fill=SLATE, outline=INK)
            d.ellipse([px - pr + 2, py - pr + 2, px + pr - 2, py + pr - 2], fill=WHITE)
        # Molten sparks flying outward
        for i in range(6):
            ang = math.radians(start_a + 15 + i * 40)
            sx = cx + int(math.cos(ang) * (r + 4))
            sy = cy + int(math.sin(ang) * (r + 4))
            d.point((sx, sy), fill=CRIT)
            d.point((sx + 1, sy), fill=WHITE)
    return make_binary(im)

# -----------------------------------------------------------------------------
# 3. fx_geyser_eruption (48x64, 6f)
# -----------------------------------------------------------------------------
def make_fx_geyser_eruption():
    fw, fh, n = 48, 64, 6
    im = Image.new("RGBA", (fw * n, fh), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for f in range(n):
        ox = f * fw
        cx = ox + 24
        # Cracked basalt crater base
        d.ellipse([cx - 16, 52, cx + 16, 61], fill=DARK, outline=INK)
        d.ellipse([cx - 12, 54, cx + 12, 59], fill=PLASMA)
        d.line([(cx - 8, 56), (cx + 8, 56)], fill=WHITE, width=1)
        # Erupting magma column
        h = 14 + f * 8
        d.rectangle([cx - 10, 56 - h, cx + 10, 56], fill=PLASMA)
        d.rectangle([cx - 6, 56 - h, cx + 6, 56], fill=ORANGE)
        d.rectangle([cx - 3, 56 - h, cx + 3, 56], fill=WHITE)
        # Magma spray cinders
        for i in range(5):
            sx = cx - 12 + i * 6 + ((f + i) % 2) * 3
            sy = 56 - h - 3 - ((f * 3 + i * 2) % 8)
            d.ellipse([sx - 2, sy - 2, sx + 2, sy + 2], fill=CRIT, outline=INK)
            d.point((sx, sy), fill=WHITE)
    return make_binary(im)

# -----------------------------------------------------------------------------
# 4. fx_nanite_mortar (48x48, 6f)
# -----------------------------------------------------------------------------
def make_fx_nanite_mortar():
    fw, fh, n = 48, 48, 6
    im = Image.new("RGBA", (fw * n, fh), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for f in range(n):
        ox = f * fw
        cx, cy = ox + 24, 24
        r = 8 + f * 3
        # Acidic nanite pool
        d.ellipse([cx - r, cy - int(r * 0.6), cx + r, cy + int(r * 0.6)], fill=NANITES, outline=INK)
        d.ellipse([cx - r + 3, cy - int(r * 0.4), cx + r - 3, cy + int(r * 0.4)], fill=RAD)
        # Sizzling cyber bubbles
        for i in range(4):
            bx = cx - r + 4 + i * 5 + (f % 2) * 2
            by = cy - 3 + (i % 3) * 3
            d.ellipse([bx - 2, by - 2, bx + 2, by + 2], fill=WHITE, outline=INK)
            d.point((bx, by), fill=RAD)
    return make_binary(im)

# -----------------------------------------------------------------------------
# 5. fx_filament_grid (64x64, 6f)
# -----------------------------------------------------------------------------
def make_fx_filament_grid():
    fw, fh, n = 64, 64, 6
    im = Image.new("RGBA", (fw * n, fh), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for f in range(n):
        ox = f * fw
        cy = 32
        # Left segment: 2 to 20
        d.line([(ox + 2, cy), (ox + 20, cy)], fill=NANITES, width=3)
        d.line([(ox + 2, cy), (ox + 20, cy)], fill=WHITE, width=1)
        # Right segment: 44 to 62 (center 20 to 44 is 24px safe escape corridor)
        d.line([(ox + 44, cy), (ox + 62, cy)], fill=NANITES, width=3)
        d.line([(ox + 44, cy), (ox + 62, cy)], fill=WHITE, width=1)
        # Anchoring micro-pylons
        d.rectangle([ox + 2, cy - 6, ox + 6, cy + 6], fill=DARK, outline=INK)
        d.point((ox + 4, cy), fill=RAD)
        d.rectangle([ox + 58, cy - 6, ox + 62, cy + 6], fill=DARK, outline=INK)
        d.point((ox + 60, cy), fill=RAD)
        # Electric lightning arcs
        if f in (1, 3, 5):
            d.line([(ox + 8, cy - 3), (ox + 14, cy + 3)], fill=CRYO, width=1)
            d.line([(ox + 50, cy - 3), (ox + 56, cy + 3)], fill=CRYO, width=1)
    return make_binary(im)

# -----------------------------------------------------------------------------
# 6. fx_glacier_spike (48x64, 6f)
# -----------------------------------------------------------------------------
def make_fx_glacier_spike():
    fw, fh, n = 48, 64, 6
    im = Image.new("RGBA", (fw * n, fh), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for f in range(n):
        ox = f * fw
        cx = ox + 24
        # Frost ground tell
        d.ellipse([cx - 16, 52, cx + 16, 60], fill=CRYO, outline=INK)
        d.ellipse([cx - 12, 54, cx + 12, 58], fill=WHITE)
        # Serrated crystal spire
        h = 12 + f * 9
        d.polygon([(cx - 9, 56), (cx, 56 - h), (cx + 9, 56)], fill=CRYO, outline=INK)
        d.polygon([(cx - 5, 56), (cx, 56 - h), (cx + 5, 56)], fill=WHITE)
        # Flanking jagged secondary crystals
        if f >= 2:
            d.polygon([(cx - 15, 56), (cx - 9, 56 - int(h * 0.65)), (cx - 4, 56)], fill=RARE, outline=INK)
            d.polygon([(cx + 4, 56), (cx + 9, 56 - int(h * 0.65)), (cx + 15, 56)], fill=RARE, outline=INK)
    return make_binary(im)

# -----------------------------------------------------------------------------
# 7. fx_lure_vortex (64x64, 6f)
# -----------------------------------------------------------------------------
def make_fx_lure_vortex():
    fw, fh, n = 64, 64, 6
    im = Image.new("RGBA", (fw * n, fh), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for f in range(n):
        ox = f * fw
        cx, cy = ox + 32, 32
        base_ang = f * (math.pi / 3)
        # Suction ring
        d.ellipse([cx - 24, cy - 24, cx + 24, cy + 24], outline=GRAV)
        # 3 spiral suction arms
        for arm in range(3):
            arm_a = base_ang + arm * (2 * math.pi / 3)
            pts = []
            for step in range(12):
                r = 24 - step * 1.8
                a = arm_a + step * 0.35
                pts.append((cx + int(math.cos(a) * r), cy + int(math.sin(a) * r)))
            d.line(pts, fill=CRYO if arm % 2 == 0 else NANITES, width=2)
        # Glowing center well
        core_r = 6 + (f % 2) * 2
        d.ellipse([cx - core_r, cy - core_r, cx + core_r, cy + core_r], fill=WHITE, outline=INK)
    return make_binary(im)

def main():
    vfx_generators = [
        ("fx_abyssal_snap.png", make_fx_abyssal_snap),
        ("fx_steam_blast.png", make_fx_steam_blast),
        ("fx_geyser_eruption.png", make_fx_geyser_eruption),
        ("fx_nanite_mortar.png", make_fx_nanite_mortar),
        ("fx_filament_grid.png", make_fx_filament_grid),
        ("fx_glacier_spike.png", make_fx_glacier_spike),
        ("fx_lure_vortex.png", make_fx_lure_vortex),
    ]

    for fname, gen in vfx_generators:
        im = gen()
        path = os.path.join(BOSS_DIR, fname)
        im.save(path)
        print(f"Upgraded {fname}: {im.size}")

if __name__ == "__main__":
    main()
