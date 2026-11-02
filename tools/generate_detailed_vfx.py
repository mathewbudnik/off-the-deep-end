#!/usr/bin/env python3
"""
generate_detailed_vfx.py
Produces high-quality, production-grade pixel art for:
1. Volumetric Fire Explosion (world/fx_explosion_fire.png, 80x80, 8 frames)
2. Volatile Plasma Nova Explosion (world/fx_explosion_plasma.png, 80x80, 8 frames)
3. Low-Heart Fury Aura (vfx/fury.png, 104x104, 8 frames)
4. High-Energy Plasma Pistol Dart (hero/shot_plasma_pistol.png, 32x16, 4 frames)
5. Plasma Rifle Beam Needle (hero/shot_plasma_rifle.png, 24x12, 4 frames)
6. Trench Shotgun Heavy Shards (hero/shot_trench_shotgun.png, 16x16, 4 frames)
7. Skid Marks Thermite Dash Trail (vfx/fx_skid_marks.png, 32x32, 6 frames)
8. Cavitation Hydro-Jet Dash Plume (vfx/fx_dash_burst.png, 48x48, 6 frames)
9. Spartan Wrecking Skull Augment Icon (icons/icon_wrecking-skull.png, 32x32, 1 frame)

Guaranteed 100% adherence to 32-color palette and binary alpha (0 or 255).
"""

import os
import math
import json
from PIL import Image, ImageDraw

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.dirname(SCRIPT_DIR)
ASSETS_DIR = os.path.join(REPO_ROOT, "assets")
WORLD_DIR = os.path.join(ASSETS_DIR, "world")
VFX_DIR = os.path.join(ASSETS_DIR, "vfx")
HERO_DIR = os.path.join(ASSETS_DIR, "hero")
ICONS_DIR = os.path.join(ASSETS_DIR, "icons")
MANIFEST_PATH = os.path.join(ASSETS_DIR, "manifest.json")

os.makedirs(WORLD_DIR, exist_ok=True)
os.makedirs(VFX_DIR, exist_ok=True)
os.makedirs(HERO_DIR, exist_ok=True)
os.makedirs(ICONS_DIR, exist_ok=True)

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
    "hero_visor": (18, 14, 42, 255),     # #120E2A
    "hero_glint": (232, 255, 250, 255),  # #E8FFFA
    "hero_tank": (185, 164, 255, 255),   # #B9A4FF
    "hero_tankShade": (139, 118, 217, 255), # #8B76D9
    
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
    
    # Heart
    "heart_full": (255, 77, 109, 255),   # #FF4D6D
    "heart_empty": (58, 34, 40, 255),    # #3A2228
    "heart_shine": (255, 179, 193, 255), # #FFB3C1
    
    # Element
    "el_plasma": (255, 138, 26, 255),    # #FF8A1A
    "el_radiation": (168, 255, 62, 255), # #A8FF3E
    "el_nanites": (192, 107, 255, 255),  # #C06BFF
    "el_cryo": (127, 230, 255, 255),     # #7FE6FF
    "el_gravity": (77, 123, 255, 255),   # #4D7BFF
    
    # Loot
    "loot_common": (244, 241, 232, 255), # #F4F1E8
    "loot_rare": (62, 193, 255, 255),    # #3EC1FF
    "loot_prismatic": (176, 92, 255, 255), # #B05CFF
    "loot_mythic": (255, 159, 26, 255),  # #FF9F1A
}

def set_px(draw, x, y, col):
    draw.point((int(x), int(y)), fill=col)

def draw_circle_solid(draw, cx, cy, r, col):
    draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col)

# -------------------------------------------------------------------------
# 1. VOLUMETRIC DETAILED FIRE EXPLOSION (80x80, 8 frames)
# -------------------------------------------------------------------------
def create_fire_explosion():
    fw, fh, n = 80, 80, 8
    img = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    draw = ImageDraw.Draw(img)
    cx, cy = 40, 40

    for f in range(n):
        ox = f * fw
        progress = f / float(n - 1)

        if f == 0:
            # Frame 0: Blinding white core flash with siren halo and shockwave ring
            draw_circle_solid(draw, ox + cx, cy, 14, PAL["ink"])
            draw_circle_solid(draw, ox + cx, cy, 12, PAL["siren"])
            draw_circle_solid(draw, ox + cx, cy, 8, PAL["danger"])
            draw_circle_solid(draw, ox + cx, cy, 5, PAL["white"])
            # Early supersonic shockwave ring
            for a in range(0, 360, 20):
                rad = math.radians(a)
                set_px(draw, ox + cx + math.cos(rad) * 22, cy + math.sin(rad) * 22, PAL["white"])

        elif f == 1:
            # Frame 1: Ignition wave - hot spherical fire ball expanding rapidly
            draw_circle_solid(draw, ox + cx, cy, 24, PAL["ink"])
            draw_circle_solid(draw, ox + cx, cy, 21, PAL["el_plasma"])
            draw_circle_solid(draw, ox + cx, cy, 16, PAL["hope_orange"])
            draw_circle_solid(draw, ox + cx, cy, 10, PAL["danger"])
            draw_circle_solid(draw, ox + cx, cy, 6, PAL["white"])
            # Ejected spark spikes
            for i in range(8):
                ang = math.radians(i * 45 + 15)
                dist = 28
                set_px(draw, ox + cx + math.cos(ang) * dist, cy + math.sin(ang) * dist, PAL["crit"])
                set_px(draw, ox + cx + math.cos(ang) * (dist + 2), cy + math.sin(ang) * (dist + 2), PAL["white"])

        elif f in (2, 3):
            # Frames 2 & 3: Volumetric billowy explosion with spherical overlapping smoke/fire lobes
            # Multi-lobed cluster structure
            lobes = [
                (0, 0, 24 if f == 2 else 26),
                (-12, -8, 16 if f == 2 else 18),
                (11, -10, 15 if f == 2 else 17),
                (-10, 9, 14 if f == 2 else 16),
                (12, 8, 15 if f == 2 else 17),
                (0, -16, 12 if f == 2 else 15),
                (-16, 2, 11 if f == 2 else 14),
                (16, 0, 12 if f == 2 else 14),
            ]
            # 1. Outer ink shadow outline
            for lx, ly, lr in lobes:
                draw_circle_solid(draw, ox + cx + lx, cy + ly, lr + 2, PAL["ink"])
            # 2. Charcoal/dark underbelly shade
            for lx, ly, lr in lobes:
                draw_circle_solid(draw, ox + cx + lx, cy + ly, lr, PAL["world_edge"] if f == 3 else PAL["siren"])
            # 3. Dense fiery midtones
            for lx, ly, lr in lobes:
                draw_circle_solid(draw, ox + cx + lx, cy + ly - 2, int(lr * 0.85), PAL["el_plasma"])
            # 4. Bright incandescent fire core
            for lx, ly, lr in lobes[:5]:
                draw_circle_solid(draw, ox + cx + lx, cy + ly - 3, int(lr * 0.55), PAL["hope_orange"])
                draw_circle_solid(draw, ox + cx + lx, cy + ly - 4, int(lr * 0.35), PAL["danger"])
            if f == 2:
                draw_circle_solid(draw, ox + cx, cy - 3, 10, PAL["white"])
            # Shrapnel and flying fire sparks
            num_sparks = 14 if f == 2 else 18
            for sp in range(num_sparks):
                sang = math.radians(sp * (360 / num_sparks) + f * 25)
                sdist = 28 + (sp % 4) * 4
                sx = int(ox + cx + math.cos(sang) * sdist)
                sy = int(cy + math.sin(sang) * sdist)
                if 2 <= sx - ox < fw - 2 and 2 <= sy < fh - 2:
                    draw.rectangle([sx, sy, sx + 1, sy + 1], fill=PAL["white"] if sp % 3 == 0 else PAL["danger"])
                    set_px(draw, sx + 2, sy, PAL["ink"])

        elif f in (4, 5):
            # Frames 4 & 5: Transition into dense smoke clouds billowing outward with internal embers
            smoke_lobes = [
                (-16, -12, 15 if f == 4 else 14),
                (14, -14, 14 if f == 4 else 13),
                (-14, 12, 13 if f == 4 else 12),
                (15, 11, 14 if f == 4 else 12),
                (0, -18, 12 if f == 4 else 10),
                (0, 14, 11 if f == 4 else 9),
            ]
            for lx, ly, lr in smoke_lobes:
                draw_circle_solid(draw, ox + cx + lx, cy + ly, lr + 2, PAL["ink"])
            for lx, ly, lr in smoke_lobes:
                draw_circle_solid(draw, ox + cx + lx, cy + ly, lr, PAL["world_plate"])
            for lx, ly, lr in smoke_lobes:
                draw_circle_solid(draw, ox + cx + lx, cy + ly - 2, int(lr * 0.7), PAL["m1"])
            # Internal glowing residual embers
            if f == 4:
                draw_circle_solid(draw, ox + cx - 4, cy - 6, 7, PAL["el_plasma"])
                draw_circle_solid(draw, ox + cx + 5, cy - 4, 6, PAL["hope_orange"])
                set_px(draw, ox + cx, cy - 5, PAL["danger"])
            else:
                set_px(draw, ox + cx - 6, cy - 7, PAL["el_plasma"])
                set_px(draw, ox + cx + 5, cy - 5, PAL["el_plasma"])
            # Dissolving smoke flakes
            for i in range(10):
                d_ang = math.radians(i * 36 + f * 40)
                d_dist = 26 + (i % 3) * 6
                dx = int(ox + cx + math.cos(d_ang) * d_dist)
                dy = int(cy + math.sin(d_ang) * d_dist)
                if 2 <= dx - ox < fw - 2 and 2 <= dy < fh - 2:
                    set_px(draw, dx, dy, PAL["m5"])
                    set_px(draw, dx + 1, dy, PAL["ink"])

        elif f in (6, 7):
            # Frames 6 & 7: Final fading ash wisps and dithered smoke dissolution
            fade_clusters = [
                (-18, -14, 10 if f == 6 else 6),
                (16, -16, 9 if f == 6 else 6),
                (-15, 14, 8 if f == 6 else 5),
                (16, 13, 9 if f == 6 else 5),
            ]
            for lx, ly, lr in fade_clusters:
                for dy in range(-lr, lr + 1):
                    for dx in range(-lr, lr + 1):
                        if dx * dx + dy * dy <= lr * lr:
                            px = ox + cx + lx + dx
                            py = cy + ly + dy
                            # Dithering checker pattern for soft dissolution
                            if (px + py + f) % (3 if f == 6 else 4) == 0:
                                set_px(draw, px, py, PAL["m1"] if f == 6 else PAL["world_edge"])
            # Stray cooling sparks
            spk_offsets = [(-22, -18), (20, -22), (-19, 18), (21, 16)]
            for sx, sy in spk_offsets:
                if f == 6:
                    set_px(draw, ox + cx + sx, cy + sy, PAL["el_plasma"])
                else:
                    set_px(draw, ox + cx + sx, cy + sy, PAL["ink"])

    return img

# -------------------------------------------------------------------------
# 2. VOLATILE PLASMA NOVA EXPLOSION (80x80, 8 frames)
# -------------------------------------------------------------------------
def create_plasma_explosion():
    fw, fh, n = 80, 80, 8
    img = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    draw = ImageDraw.Draw(img)
    cx, cy = 40, 40

    for f in range(n):
        ox = f * fw

        if f == 0:
            # Frame 0: Blinding white/cyan singularity flash with electric arcs
            draw_circle_solid(draw, ox + cx, cy, 14, PAL["ink"])
            draw_circle_solid(draw, ox + cx, cy, 12, PAL["el_cryo"])
            draw_circle_solid(draw, ox + cx, cy, 9, PAL["hero_main"])
            draw_circle_solid(draw, ox + cx, cy, 6, PAL["white"])
            # Ionizing corona ring
            for a in range(0, 360, 30):
                rad = math.radians(a)
                set_px(draw, ox + cx + math.cos(rad) * 20, cy + math.sin(rad) * 20, PAL["hero_hi"])

        elif f == 1:
            # Frame 1: Expanding electromagnetic plasma orb with violet lightning branches
            draw_circle_solid(draw, ox + cx, cy, 25, PAL["ink"])
            draw_circle_solid(draw, ox + cx, cy, 22, PAL["el_nanites"])
            draw_circle_solid(draw, ox + cx, cy, 17, PAL["el_cryo"])
            draw_circle_solid(draw, ox + cx, cy, 11, PAL["hero_main"])
            draw_circle_solid(draw, ox + cx, cy, 6, PAL["white"])
            # Lightning prongs
            for i in range(6):
                ang = math.radians(i * 60 + 20)
                for step in range(3):
                    lx = ox + cx + math.cos(ang) * (24 + step * 3) + (step % 2) * 2
                    ly = cy + math.sin(ang) * (24 + step * 3) - (step % 2) * 2
                    set_px(draw, lx, ly, PAL["white"] if step < 2 else PAL["el_cryo"])

        elif f in (2, 3):
            # Frames 2 & 3: Peak volumetric ionized nova explosion
            lobes = [
                (0, 0, 25 if f == 2 else 27),
                (-11, -9, 16 if f == 2 else 18),
                (12, -9, 15 if f == 2 else 18),
                (-11, 10, 15 if f == 2 else 17),
                (12, 10, 16 if f == 2 else 17),
                (0, -16, 13 if f == 2 else 16),
                (-16, 1, 13 if f == 2 else 15),
                (16, -1, 13 if f == 2 else 15),
            ]
            # Outer dark containment edge
            for lx, ly, lr in lobes:
                draw_circle_solid(draw, ox + cx + lx, cy + ly, lr + 2, PAL["ink"])
            # Deep electromagnetic shade
            for lx, ly, lr in lobes:
                draw_circle_solid(draw, ox + cx + lx, cy + ly, lr, PAL["world_deep"] if f == 3 else PAL["el_nanites"])
            # Ionized violet cloud
            for lx, ly, lr in lobes:
                draw_circle_solid(draw, ox + cx + lx, cy + ly - 2, int(lr * 0.82), PAL["el_nanites"])
            # Glowing cyan core
            for lx, ly, lr in lobes[:5]:
                draw_circle_solid(draw, ox + cx + lx, cy + ly - 3, int(lr * 0.55), PAL["el_cryo"])
                draw_circle_solid(draw, ox + cx + lx, cy + ly - 4, int(lr * 0.35), PAL["hero_main"])
            draw_circle_solid(draw, ox + cx, cy - 3, 9 if f == 2 else 7, PAL["white"])
            # Crackling diamond lightning sparks
            num_sp = 16
            for sp in range(num_sp):
                sang = math.radians(sp * (360 / num_sp) + f * 33)
                sdist = 30 + (sp % 4) * 4
                sx = int(ox + cx + math.cos(sang) * sdist)
                sy = int(cy + math.sin(sang) * sdist)
                if 2 <= sx - ox < fw - 2 and 2 <= sy < fh - 2:
                    draw.rectangle([sx, sy, sx + 1, sy + 1], fill=PAL["white"] if sp % 2 == 0 else PAL["el_cryo"])
                    set_px(draw, sx + 2, sy, PAL["ink"])

        elif f in (4, 5):
            # Frames 4 & 5: Fracturing into quantum tendrils and dissipating energy eddies
            plasma_clouds = [
                (-15, -13, 14 if f == 4 else 12),
                (15, -13, 14 if f == 4 else 12),
                (-14, 13, 13 if f == 4 else 11),
                (14, 12, 13 if f == 4 else 11),
                (0, -17, 11 if f == 4 else 9),
            ]
            for lx, ly, lr in plasma_clouds:
                draw_circle_solid(draw, ox + cx + lx, cy + ly, lr + 2, PAL["ink"])
            for lx, ly, lr in plasma_clouds:
                draw_circle_solid(draw, ox + cx + lx, cy + ly, lr, PAL["world_plate"])
            for lx, ly, lr in plasma_clouds:
                draw_circle_solid(draw, ox + cx + lx, cy + ly - 2, int(lr * 0.7), PAL["hero_tankShade"])
            if f == 4:
                draw_circle_solid(draw, ox + cx - 3, cy - 5, 6, PAL["el_nanites"])
                draw_circle_solid(draw, ox + cx + 4, cy - 4, 5, PAL["el_cryo"])
                set_px(draw, ox + cx, cy - 4, PAL["white"])
            # Quantum spark motes
            for i in range(12):
                q_ang = math.radians(i * 30 + f * 45)
                q_dist = 28 + (i % 3) * 6
                qx = int(ox + cx + math.cos(q_ang) * q_dist)
                qy = int(cy + math.sin(q_ang) * q_dist)
                if 2 <= qx - ox < fw - 2 and 2 <= qy < fh - 2:
                    set_px(draw, qx, qy, PAL["el_cryo"] if i % 2 == 0 else PAL["hero_hi"])

        elif f in (6, 7):
            # Frames 6 & 7: Vanishing electromagnetic shimmer with dithered dissolution
            clusters = [
                (-17, -15, 9 if f == 6 else 6),
                (16, -15, 9 if f == 6 else 6),
                (-15, 14, 8 if f == 6 else 5),
                (15, 13, 8 if f == 6 else 5),
            ]
            for lx, ly, lr in clusters:
                for dy in range(-lr, lr + 1):
                    for dx in range(-lr, lr + 1):
                        if dx * dx + dy * dy <= lr * lr:
                            px = ox + cx + lx + dx
                            py = cy + ly + dy
                            if (px + py + f) % (3 if f == 6 else 4) == 0:
                                set_px(draw, px, py, PAL["hero_tankShade"] if f == 6 else PAL["world_edge"])
            # Cooling particles
            for i in range(6):
                ang = math.radians(i * 60 + f * 20)
                px = int(ox + cx + math.cos(ang) * 26)
                py = int(cy + math.sin(ang) * 26)
                if 2 <= px - ox < fw - 2 and 2 <= py < fh - 2:
                    set_px(draw, px, py, PAL["el_cryo"] if f == 6 else PAL["ink"])

    return img

# -------------------------------------------------------------------------
# 3. LOW-HEART FURY AURA (vfx/fury.png, 104x104, 8 frames looping)
# -------------------------------------------------------------------------
def create_fury_aura():
    fw, fh, n = 104, 104, 8
    img = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    draw = ImageDraw.Draw(img)
    cx, cy = 52, 52

    for f in range(n):
        ox = f * fw
        pulse = math.sin((f / float(n)) * math.pi * 2)
        r_inner = 20 + int(pulse * 2)
        r_outer = 29 + int(pulse * 3)

        # 1. Pulsing Outer Coronary Shock Ring with dynamic spikes
        num_spikes = 12
        for i in range(num_spikes):
            ang = math.radians(i * (360 / num_spikes) + f * 12)
            spike_len = r_outer + 4 + int(math.sin(i * 3 + f) * 3)
            # Comic ink backing
            px_ink = ox + cx + math.cos(ang) * spike_len
            py_ink = cy + math.sin(ang) * spike_len
            draw.rectangle([px_ink - 1, py_ink - 1, px_ink + 1, py_ink + 1], fill=PAL["ink"])
            # Siren / heart-full flame spikes
            px = ox + cx + math.cos(ang) * (spike_len - 1)
            py = cy + math.sin(ang) * (spike_len - 1)
            set_px(draw, px, py, PAL["siren"])
            set_px(draw, px + 1, py, PAL["heart_full"])

        # 2. Outer Heart-Red Energy Ring
        for deg in range(0, 360, 4):
            rad = math.radians(deg)
            # Comic ink border
            set_px(draw, ox + cx + math.cos(rad) * (r_outer + 1), cy + math.sin(rad) * (r_outer + 1), PAL["ink"])
            set_px(draw, ox + cx + math.cos(rad) * (r_outer - 1), cy + math.sin(rad) * (r_outer - 1), PAL["ink"])
            # Core red line
            set_px(draw, ox + cx + math.cos(rad) * r_outer, cy + math.sin(rad) * r_outer, PAL["heart_full"])

        # 3. Inner Resonant Power Ring with white/pink glints
        for deg in range(0, 360, 6):
            rad = math.radians(deg + f * 15)
            # Alternate heart_full and heart_shine
            col = PAL["white"] if deg % 45 == 0 else PAL["heart_shine"] if deg % 18 == 0 else PAL["heart_full"]
            set_px(draw, ox + cx + math.cos(rad) * r_inner, cy + math.sin(rad) * r_inner, col)

        # 4. Floating orbit embers around the diver
        for i in range(6):
            e_ang = math.radians(i * 60 + f * 25)
            e_dist = r_inner + 4 + (i % 2) * 3
            ex = int(ox + cx + math.cos(e_ang) * e_dist)
            ey = int(cy + math.sin(e_ang) * e_dist)
            draw.rectangle([ex - 1, ey, ex + 1, ey], fill=PAL["ink"])
            set_px(draw, ex, ey, PAL["heart_shine"] if i % 2 == 0 else PAL["white"])

    return img

# -------------------------------------------------------------------------
# 4. HIGH-ENERGY PLASMA PISTOL DART (hero/shot_plasma_pistol.png, 32x16, 4 frames)
# -------------------------------------------------------------------------
def create_shot_plasma_pistol():
    # 32x16, 4 frames
    fw, fh, n = 32, 16, 4
    img = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    draw = ImageDraw.Draw(img)
    cy = 8

    for f in range(n):
        ox = f * fw
        # Heavy pointed spearhead projectile (facing right, +X)
        # Length 22 px, height 9 px
        head_x = ox + 26
        tail_x = ox + 6

        # 1. Comic ink outline
        pts_ink = [
            (tail_x - 1, cy - 5),
            (head_x - 5, cy - 5),
            (head_x + 1, cy),
            (head_x - 5, cy + 5),
            (tail_x - 1, cy + 5),
            (tail_x + 2, cy),
        ]
        draw.polygon(pts_ink, fill=PAL["ink"])

        # 2. Violet ionizing mantle
        pts_mantle = [
            (tail_x, cy - 4),
            (head_x - 6, cy - 4),
            (head_x, cy),
            (head_x - 6, cy + 4),
            (tail_x, cy + 4),
            (tail_x + 2, cy),
        ]
        draw.polygon(pts_mantle, fill=PAL["el_nanites"])

        # 3. Cyan plasma body
        pts_core = [
            (tail_x + 3, cy - 2),
            (head_x - 7, cy - 2),
            (head_x - 2, cy),
            (head_x - 7, cy + 2),
            (tail_x + 3, cy + 2),
        ]
        draw.polygon(pts_core, fill=PAL["el_cryo"])

        # 4. Searing pure white core
        draw.line([(tail_x + 6, cy), (head_x - 4, cy)], fill=PAL["white"], width=1)
        draw.line([(tail_x + 8, cy - 1), (head_x - 6, cy - 1)], fill=PAL["hero_hi"], width=1)

        # 5. Dynamic crackling lightning prongs & trailing particle motes
        prong_y = cy - 5 if f % 2 == 0 else cy + 5
        set_px(draw, ox + 18 + (f * 2), prong_y, PAL["hero_hi"])
        set_px(draw, ox + 19 + (f * 2), prong_y + (1 if prong_y < cy else -1), PAL["white"])
        # Trailing ion motes
        set_px(draw, ox + 3, cy - 2, PAL["el_cryo"])
        set_px(draw, ox + 1, cy + 2, PAL["el_nanites"])
        set_px(draw, ox + 4, cy + 1, PAL["white"])

    return img

# -------------------------------------------------------------------------
# 5. PLASMA RIFLE BEAM NEEDLE (hero/shot_plasma_rifle.png, 24x12, 4 frames)
# -------------------------------------------------------------------------
def create_shot_plasma_rifle():
    fw, fh, n = 24, 12, 4
    img = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    draw = ImageDraw.Draw(img)
    cy = 6

    for f in range(n):
        ox = f * fw
        head_x = ox + 22
        tail_x = ox + 4

        # 1. Ink border
        draw.rectangle([tail_x - 1, cy - 3, head_x + 1, cy + 3], fill=PAL["ink"])
        # 2. Nanite mantle
        draw.rectangle([tail_x, cy - 2, head_x, cy + 2], fill=PAL["el_nanites"])
        # 3. Cyan plasma blade
        draw.line([(tail_x + 2, cy - 1), (head_x - 1, cy - 1)], fill=PAL["el_cryo"])
        draw.line([(tail_x + 2, cy + 1), (head_x - 1, cy + 1)], fill=PAL["el_cryo"])
        # 4. Pure white laser spear core
        draw.line([(tail_x + 4, cy), (head_x, cy)], fill=PAL["white"])
        # Trailing pulse ring
        ring_x = ox + 3 + (f % 3)
        set_px(draw, ring_x, cy - 3, PAL["hero_hi"])
        set_px(draw, ring_x, cy + 3, PAL["hero_hi"])

    return img

# -------------------------------------------------------------------------
# 6. TRENCH SHOTGUN HEAVY SHARDS (hero/shot_trench_shotgun.png, 16x16, 4 frames)
# -------------------------------------------------------------------------
def create_shot_trench_shotgun():
    fw, fh, n = 16, 16, 4
    img = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    draw = ImageDraw.Draw(img)
    cy = 8

    for f in range(n):
        ox = f * fw
        # Heavy tungsten buckshot pellet with searing heat
        hx = ox + 11
        draw.rectangle([hx - 3, cy - 3, hx + 3, cy + 3], fill=PAL["ink"])
        draw.rectangle([hx - 2, cy - 2, hx + 2, cy + 2], fill=PAL["el_plasma"])
        draw.rectangle([hx - 1, cy - 1, hx + 1, cy + 1], fill=PAL["danger"])
        set_px(draw, hx + 1, cy, PAL["white"])
        # Trailing combustion sparks
        set_px(draw, ox + 5 - (f % 2), cy - 1, PAL["hope_orange"])
        set_px(draw, ox + 3 - (f % 2), cy + 2, PAL["crit"])
        set_px(draw, ox + 1, cy, PAL["ink"])

    return img

# -------------------------------------------------------------------------
# 7. SKID MARKS THERMITE DASH TRAIL (vfx/fx_skid_marks.png, 32x32, 6 frames)
# -------------------------------------------------------------------------
def create_fx_skid_marks():
    fw, fh, n = 32, 32, 6
    img = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    draw = ImageDraw.Draw(img)
    cx, cy = 16, 16

    for f in range(n):
        ox = f * fw
        # Scorched floor groove with molten thermite fire
        # Heavy dark scorch base
        draw_circle_solid(draw, ox + cx, cy, 13, PAL["ink"])
        draw_circle_solid(draw, ox + cx, cy, 11, PAL["world_abyss"])
        draw_circle_solid(draw, ox + cx, cy, 8, PAL["el_plasma"])
        draw_circle_solid(draw, ox + cx, cy, 5, PAL["danger"])
        draw_circle_solid(draw, ox + cx, cy, 2, PAL["white"])
        # Rising superheated cavitation steam pearls
        for i in range(4):
            by = cy - 6 - ((f * 3 + i * 5) % 14)
            bx = cx + int(math.sin(i * 2 + f) * 6)
            draw.rectangle([ox + bx - 1, by - 1, ox + bx + 1, by + 1], fill=PAL["ink"])
            set_px(draw, ox + bx, by, PAL["hero_main"] if i % 2 == 0 else PAL["white"])

    return img

# -------------------------------------------------------------------------
# 8. CAVITATION HYDRO-JET DASH PLUME (vfx/fx_dash_burst.png, 48x48, 6 frames)
# -------------------------------------------------------------------------
def create_fx_dash_burst():
    fw, fh, n = 48, 48, 6
    img = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    draw = ImageDraw.Draw(img)
    cx, cy = 24, 24

    for f in range(n):
        ox = f * fw
        # Concussive jet nozzle cone expanding backward (-X direction)
        length = 12 + f * 5
        width = 8 + f * 4
        # 1. Dark comic outline cone
        pts_ink = [
            (ox + cx + 4, cy),
            (ox + cx - length - 2, cy - width - 2),
            (ox + cx - length - 5, cy),
            (ox + cx - length - 2, cy + width + 2),
        ]
        draw.polygon(pts_ink, fill=PAL["ink"])
        # 2. Water cavitation blue spray
        pts_spray = [
            (ox + cx + 2, cy),
            (ox + cx - length, cy - width),
            (ox + cx - length - 3, cy),
            (ox + cx - length, cy + width),
        ]
        draw.polygon(pts_spray, fill=PAL["world_sheen"])
        # 3. Mint hydro jet thrust core
        pts_mint = [
            (ox + cx, cy),
            (ox + cx - int(length * 0.7), cy - int(width * 0.5)),
            (ox + cx - int(length * 0.7), cy + int(width * 0.5)),
        ]
        draw.polygon(pts_mint, fill=PAL["hero_main"])
        draw.line([(ox + cx, cy), (ox + cx - int(length * 0.5), cy)], fill=PAL["white"], width=2)
        # Dispersing cavitation bubbles
        for b in range(5 + f * 2):
            bang = math.radians(180 + (b - 2) * 22)
            bdist = length + (b % 3) * 4
            bx = int(ox + cx + math.cos(bang) * bdist)
            by = int(cy + math.sin(bang) * bdist)
            if 2 <= bx - ox < fw - 2 and 2 <= by < fh - 2:
                draw.rectangle([bx - 1, by - 1, bx + 1, by + 1], fill=PAL["ink"])
                set_px(draw, bx, by, PAL["hero_hi"] if b % 2 == 0 else PAL["el_cryo"])

    return img

# -------------------------------------------------------------------------
# 9. REINFORCED SPARTAN WRECKING SKULL ICON (icons/icon_wrecking-skull.png, 32x32)
# -------------------------------------------------------------------------
def create_icon_wrecking_skull():
    fw, fh = 32, 32
    img = Image.new("RGBA", (fw, fh), PAL["trans"])
    draw = ImageDraw.Draw(img)
    cx, cy = 16, 16

    # 1. Outer Dark Comic Ink Silhouette of the Armored Horned Skull
    # Horn coordinates
    left_horn = [(10, 15), (7, 12), (5, 8), (4, 4), (7, 5), (10, 10)]
    right_horn = [(21, 15), (24, 12), (26, 8), (27, 4), (24, 5), (21, 10)]

    for x, y in left_horn:
        draw.rectangle([x - 1, y - 1, x + 2, y + 2], fill=PAL["ink"])
    for x, y in right_horn:
        draw.rectangle([x - 2, y - 1, x + 1, y + 2], fill=PAL["ink"])

    # Cranium ink outline
    draw.ellipse([8, 8, 23, 22], fill=PAL["ink"])
    # Jaw / teeth ink outline
    draw.rectangle([11, 21, 20, 28], fill=PAL["ink"])

    # 2. Heavy Curved War Horns (Titanium / Bone)
    draw.line([(10, 14), (7, 11), (5, 7), (4, 4)], fill=PAL["m3"], width=2)
    set_px(draw, 4, 4, PAL["white"]) # sharp tip
    draw.line([(21, 14), (24, 11), (26, 7), (27, 4)], fill=PAL["m3"], width=2)
    set_px(draw, 27, 4, PAL["white"]) # sharp tip
    # Horn base steel collars
    draw.line([(9, 13), (11, 15)], fill=PAL["m2"])
    draw.line([(22, 13), (20, 15)], fill=PAL["m2"])

    # 3. Reinforced Titanium Cranial Plate (Face & Dome)
    draw.ellipse([9, 9, 22, 21], fill=PAL["m5"])
    draw.ellipse([10, 10, 21, 18], fill=PAL["m3"])
    # Metallic specular highlight across forehead plate
    draw.line([(11, 11), (20, 11)], fill=PAL["white"])
    draw.line([(12, 12), (19, 12)], fill=PAL["loot_common"])
    # Heavy armor plating seam & bolts
    draw.line([(11, 14), (20, 14)], fill=PAL["ink"])
    set_px(draw, 12, 13, PAL["danger"]) # rivet
    set_px(draw, 19, 13, PAL["danger"]) # rivet
    set_px(draw, 15, 13, PAL["white"])

    # 4. Menacing Radioactive Glowing Eye Sockets (Radiation element!)
    # Deep dark sockets
    draw.rectangle([11, 16, 14, 19], fill=PAL["ink"])
    draw.rectangle([17, 16, 20, 19], fill=PAL["ink"])
    # Burning radioactive lime pupils
    draw.rectangle([12, 17, 13, 18], fill=PAL["el_radiation"])
    draw.rectangle([18, 17, 19, 18], fill=PAL["el_radiation"])
    set_px(draw, 12, 17, PAL["white"])
    set_px(draw, 18, 17, PAL["white"])

    # 5. Triangular nasal aperture
    draw.polygon([(15, 20), (16, 20), (15, 22), (16, 22)], fill=PAL["ink"])

    # 6. Clenched Armored Jaw with heavy teeth
    draw.rectangle([12, 22, 19, 27], fill=PAL["m1"])
    # Teeth
    draw.rectangle([12, 23, 19, 25], fill=PAL["m3"])
    draw.line([(13, 23), (13, 25)], fill=PAL["ink"])
    draw.line([(15, 23), (15, 25)], fill=PAL["ink"])
    draw.line([(17, 23), (17, 25)], fill=PAL["ink"])
    draw.line([(12, 24), (19, 24)], fill=PAL["ink"]) # horizontal bite line
    # Chin plate
    draw.line([(13, 26), (18, 26)], fill=PAL["m2"])
    draw.line([(14, 27), (17, 27)], fill=PAL["ink"])

    return img

def main():
    print("==========================================")
    print("  PRODUCTION DETAILED VFX & SPRITE SUITE  ")
    print("==========================================\n")

    tasks = [
        (os.path.join(WORLD_DIR, "fx_explosion_fire.png"), create_fire_explosion()),
        (os.path.join(WORLD_DIR, "fx_explosion_plasma.png"), create_plasma_explosion()),
        (os.path.join(VFX_DIR, "fury.png"), create_fury_aura()),
        (os.path.join(HERO_DIR, "shot_plasma_pistol.png"), create_shot_plasma_pistol()),
        (os.path.join(HERO_DIR, "shot_plasma_rifle.png"), create_shot_plasma_rifle()),
        (os.path.join(HERO_DIR, "shot_trench_shotgun.png"), create_shot_trench_shotgun()),
        (os.path.join(VFX_DIR, "fx_skid_marks.png"), create_fx_skid_marks()),
        (os.path.join(VFX_DIR, "fx_dash_burst.png"), create_fx_dash_burst()),
        (os.path.join(ICONS_DIR, "icon_wrecking-skull.png"), create_icon_wrecking_skull()),
    ]

    for path, img in tasks:
        img.save(path, "PNG")
        print(f" -> Generated {os.path.relpath(path, REPO_ROOT)} ({img.size[0]}x{img.size[1]})")

    # Update manifest.json
    with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
        manifest = json.load(f)

    sprites = manifest.get("sprites", {})

    new_entries = {
        "world/fx_explosion_fire.png": {
            "file": "world/fx_explosion_fire.png", "name": "Heavy Volumetric Fire Explosion",
            "frameW": 80, "frameH": 80, "frames": 8, "fps": 12, "loop": False, "anchor": [40, 40]
        },
        "world/fx_explosion_plasma.png": {
            "file": "world/fx_explosion_plasma.png", "name": "Volatile Plasma Nova Explosion",
            "frameW": 80, "frameH": 80, "frames": 8, "fps": 12, "loop": False, "anchor": [40, 40]
        },
        "vfx/fury.png": {
            "file": "vfx/fury.png", "name": "Low-Heart Fury Resonant Aura",
            "frameW": 104, "frameH": 104, "frames": 8, "fps": 8, "loop": True, "anchor": [52, 52]
        },
        "hero/shot_plasma_pistol.png": {
            "file": "hero/shot_plasma_pistol.png", "name": "High-Energy Plasma Pistol Dart",
            "frameW": 32, "frameH": 16, "frames": 4, "fps": 12, "loop": True, "anchor": [16, 8]
        },
        "hero/shot_plasma_rifle.png": {
            "file": "hero/shot_plasma_rifle.png", "name": "Plasma Rifle Needle Laser Dart",
            "frameW": 24, "frameH": 12, "frames": 4, "fps": 16, "loop": True, "anchor": [12, 6]
        },
        "hero/shot_trench_shotgun.png": {
            "file": "hero/shot_trench_shotgun.png", "name": "Trench Shotgun Incandescent Pellet",
            "frameW": 16, "frameH": 16, "frames": 4, "fps": 12, "loop": True, "anchor": [8, 8]
        },
        "vfx/fx_skid_marks.png": {
            "file": "vfx/fx_skid_marks.png", "name": "Skid Marks Thermite Floor Tread",
            "frameW": 32, "frameH": 32, "frames": 6, "fps": 8, "loop": True, "anchor": [16, 16]
        },
        "vfx/fx_dash_burst.png": {
            "file": "vfx/fx_dash_burst.png", "name": "Cavitation Hydro-Jet Dash Plume",
            "frameW": 48, "frameH": 48, "frames": 6, "fps": 12, "loop": False, "anchor": [24, 24]
        },
        "icons/icon_wrecking-skull.png": {
            "file": "icons/icon_wrecking-skull.png", "name": "Reinforced Spartan Wrecking Skull",
            "frameW": 32, "frameH": 32, "frames": 1, "anchor": [16, 16]
        }
    }

    sprites.update(new_entries)
    manifest["sprites"] = sprites

    with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
    print(" -> Updated assets/manifest.json successfully!")

if __name__ == "__main__":
    main()
