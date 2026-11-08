#!/usr/bin/env python3
"""
craft_lens_expansion.py
Crafts bespoke, 16-bit retro pixel art sprite sheets for The Lens (Prism Core, Wednesday strain - Milestone M5):
1. mutants/boss_lens_spiral.png (160x160, 4f @ 12 fps, anchor [80, 80]) - Spinning 4-arm shard spiral barrage
2. mutants/boss_lens_dizzy.png (160x160, 4f @ 8 fps, anchor [80, 80]) - Wobbling, cracked, harmless punish opening with stun stars
3. boss/lens_prism_crystal.png (32x32, 4f @ 6 fps, anchor [16, 28]) - Floating prism crystal prop with facet reflections
4. boss/lens_prism_crystal_break.png (32x32, 6f @ 12 fps, anchor [16, 28]) - Crystal shatter detonation burst
5. boss/fx_lens_overload.png (128x128, 8f @ 8 fps, anchor [64, 64]) - Radial convergence charge and arena-flooding nova flash
6. boss/fx_prismatic_beam.png (32x32, 4f @ 12 fps, anchor [16, 16]) - Multi-frame retro prismatic chromatic laser beam tile
7. boss/lens_crystal_shard.png (16x16, 4f @ 12 fps, anchor [8, 8]) - Aerodynamic needle crystal shard projectile

Strict Art Guardrails:
- 100% binary alpha (alpha === 0 or 255)
- Exact palette tokens from src/render/palette.js
- 1px comic ink outline #07060F
"""

import os
import math
from PIL import Image, ImageDraw

REPO_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
ASSETS_DIR = os.path.join(REPO_ROOT, "assets")
MUTANTS_DIR = os.path.join(ASSETS_DIR, "mutants")
BOSS_DIR = os.path.join(ASSETS_DIR, "boss")
ARTIFACT_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/3670f79d-3c89-49fe-829b-5a7c74bcd317"

os.makedirs(MUTANTS_DIR, exist_ok=True)
os.makedirs(BOSS_DIR, exist_ok=True)

PAL = {
    "ink": (7, 6, 15, 255),            # #07060F comic outline
    "white": (255, 255, 255, 255),      # #FFFFFF pure white glint
    "abyss": (11, 10, 31, 255),        # #0B0A1F near-black abyss
    "deep": (21, 19, 58, 255),         # #15133A dark obsidian shadow
    "plate": (35, 32, 85, 255),        # #232055 obsidian midtone
    "edge": (47, 43, 107, 255),        # #2F2B6B dark indigo facet
    "sheen": (58, 76, 143, 255),       # #3A4C8F cobalt sheen
    "crit": (255, 224, 58, 255),       # #FFE03A stun star / kinetic spark yellow
    "danger": (244, 224, 77, 255),     # #F4E04D danger yellow
    "water": (159, 232, 255, 255),     # #9FE8FF cavitation water / cryo pale
    
    # Cryo / Prismatic Cyan Tones
    "c_bright": (127, 230, 255, 255),  # #7FE6FF cryo bright / core glow
    "c_mid": (62, 193, 255, 255),      # #3EC1FF cryo mid / laser beam
    "c_deep": (77, 123, 255, 255),     # #4D7BFF deep electric azure
    
    # Royal Violet & Lilac Prismatic Tones
    "v_glow": (192, 107, 255, 255),    # #C06BFF nanite/glow violet
    "v_bright": (133, 38, 254, 255),   # #8526FE crown bright royal violet
    "v_mid": (105, 57, 164, 255),      # #6939A4 royal violet midtone
    "v_dark": (77, 63, 99, 255),       # #4D3F63 deep plum shadow
    "v_deep": (30, 14, 43, 255),       # #1E0E2B near-black abyss plum
    "v_facet": (139, 118, 217, 255),   # #8B76D9 violet crystal facet
    "v_light": (185, 164, 255, 255),   # #B9A4FF lilac highlight
    "plum": (111, 90, 134, 255),       # #6F5A86 plum midtone
    "steel": (156, 147, 181, 255),     # #9C93B5 steel lilac
    "bone": (205, 191, 174, 255),      # #CDBFAE ivory bone
    "bone_hi": (244, 241, 232, 255),   # #F4F1E8 bone highlight
    "trans": (0, 0, 0, 0)
}

def clean_binary_alpha(img):
    pix = img.load()
    w, h = img.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = pix[x, y]
            if a < 128:
                pix[x, y] = (0, 0, 0, 0)
            else:
                pix[x, y] = (r, g, b, 255)
    return img

def load_base_lens():
    idle_path = os.path.join(MUTANTS_DIR, "boss_lens_idle.png")
    im = Image.open(idle_path).convert("RGBA")
    return im.crop((0, 0, 160, 160))

# -------------------------------------------------------------------------
# 1. Mutants: boss_lens_spiral.png (160x160, 4f @ 12 fps, anchor [80, 80])
# -------------------------------------------------------------------------
def craft_lens_spiral(base_core):
    fw, fh, n = 160, 160, 4
    sheet = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    cx, cy = 80, 80

    for f_idx in range(n):
        f = Image.new("RGBA", (fw, fh), PAL["trans"])
        d = ImageDraw.Draw(f)
        
        angle_deg = f_idx * 22.5
        rotated = base_core.rotate(-angle_deg, resample=Image.NEAREST, center=(cx, cy))
        f.paste(rotated, (0, 0), rotated)
        
        base_rot = math.radians(angle_deg)
        for arm_i in range(4):
            arm_a = base_rot + (arm_i * math.pi / 2.0)
            arc_pts = []
            for r_step in range(40, 78, 3):
                curl_a = arm_a - (r_step - 40) * 0.04
                px = int(cx + math.cos(curl_a) * r_step)
                py = int(cy + math.sin(curl_a) * r_step)
                arc_pts.append((px, py))
                
            for i in range(len(arc_pts) - 1):
                p1 = arc_pts[i]
                p2 = arc_pts[i + 1]
                col = PAL["white"] if i > len(arc_pts) - 3 else (PAL["c_bright"] if i > 5 else PAL["v_glow"])
                d.line([p1, p2], fill=col, width=2 if i > 3 else 1)
                
            tip_x, tip_y = arc_pts[-1]
            d.point((tip_x, tip_y), fill=PAL["white"])
            d.point((tip_x + 1, tip_y), fill=PAL["c_bright"])
            d.point((tip_x - 1, tip_y), fill=PAL["c_bright"])
            d.point((tip_x, tip_y + 1), fill=PAL["c_bright"])
            d.point((tip_x, tip_y - 1), fill=PAL["c_bright"])
            
        eye_r = 14 + (f_idx % 2) * 2
        d.ellipse([cx - eye_r, cy - eye_r, cx + eye_r, cy + eye_r], outline=PAL["c_bright"], width=1)
        d.ellipse([cx - eye_r + 4, cy - eye_r + 4, cx + eye_r - 4, cy + eye_r - 4], fill=PAL["white"])
        
        sheet.paste(f, (f_idx * fw, 0))

    clean_binary_alpha(sheet)
    out_path = os.path.join(MUTANTS_DIR, "boss_lens_spiral.png")
    sheet.save(out_path)
    print(f"Crafted: {out_path} ({sheet.size[0]}x{sheet.size[1]})")

# -------------------------------------------------------------------------
# 2. Mutants: boss_lens_dizzy.png (160x160, 4f @ 8 fps, anchor [80, 80])
# -------------------------------------------------------------------------
def craft_lens_dizzy(base_core):
    fw, fh, n = 160, 160, 4
    sheet = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    cx, cy = 80, 80

    wobble_angles = [-8.0, 6.0, -5.0, 3.0]
    sag_offsets = [2, 4, 3, 1]

    for f_idx in range(n):
        f = Image.new("RGBA", (fw, fh), PAL["trans"])
        d = ImageDraw.Draw(f)
        
        tilt = wobble_angles[f_idx]
        sag = sag_offsets[f_idx]
        
        rotated = base_core.rotate(-tilt, resample=Image.NEAREST, center=(cx, cy))
        f.paste(rotated, (0, sag), rotated)
        
        d.ellipse([cx - 10, cy - 10 + sag, cx + 10, cy + 10 + sag], fill=PAL["v_deep"])
        d.ellipse([cx - 6, cy - 6 + sag, cx + 6, cy + 6 + sag], fill=PAL["v_dark"])
        if f_idx % 2 == 0:
            d.point((cx, cy + sag), fill=PAL["c_bright"])
            d.point((cx, cy - 1 + sag), fill=PAL["white"])

        crack_lines = [
            [(cx - 18, cy - 25 + sag), (cx - 8, cy - 10 + sag), (cx - 14, cy + 8 + sag)],
            [(cx + 12, cy - 20 + sag), (cx + 22, cy - 4 + sag), (cx + 16, cy + 18 + sag)],
        ]
        for crack in crack_lines:
            for ci in range(len(crack) - 1):
                d.line([crack[ci], crack[ci + 1]], fill=PAL["c_bright"], width=1)
                d.point(crack[ci + 1], fill=PAL["white"])

        tip_y = 24 + sag
        d.point((cx, tip_y - 4), fill=PAL["white"])
        d.point((cx + 1, tip_y - 8), fill=PAL["water"])
        d.point((cx - 1, tip_y - 12), fill=PAL["white"])

        orbit_t = f_idx * (math.pi / 2.0)
        stars = [orbit_t, orbit_t + (2 * math.pi / 3), orbit_t + (4 * math.pi / 3)]
        for st_a in stars:
            sx = int(cx + math.cos(st_a) * 32)
            sy = int(18 + math.sin(st_a) * 8)
            d.polygon([(sx, sy - 5), (sx + 4, sy), (sx, sy + 5), (sx - 4, sy)], fill=PAL["crit"])
            d.polygon([(sx, sy - 3), (sx + 2, sy), (sx, sy + 3), (sx - 2, sy)], fill=PAL["white"])
            d.point((sx, sy), fill=PAL["white"])
            d.point((sx - 5, sy + 1), fill=PAL["crit"])
            d.point((sx + 5, sy - 1), fill=PAL["water"])

        sheet.paste(f, (f_idx * fw, 0))

    clean_binary_alpha(sheet)
    out_path = os.path.join(MUTANTS_DIR, "boss_lens_dizzy.png")
    sheet.save(out_path)
    print(f"Crafted: {out_path} ({sheet.size[0]}x{sheet.size[1]})")

# -------------------------------------------------------------------------
# 3. Boss: lens_prism_crystal.png (32x32, 4f @ 6 fps, anchor [16, 28])
# -------------------------------------------------------------------------
def craft_prism_crystal():
    fw, fh, n = 32, 32, 4
    sheet = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    cx, cy = 16, 16

    for f_idx in range(n):
        f = Image.new("RGBA", (fw, fh), PAL["trans"])
        d = ImageDraw.Draw(f)

        bob = int(math.sin(f_idx * math.pi / 2.0) * 1.5)
        
        # Ground shadow ring
        d.ellipse([8, 27, 24, 30], fill=PAL["abyss"])
        d.ellipse([10, 28, 22, 29], fill=PAL["deep"])

        top_y = 4 + bob
        bot_y = 26 + bob
        mid_y = 15 + bob
        left_x = 6
        right_x = 26

        d.polygon([(cx, top_y), (left_x, mid_y), (cx, mid_y)], fill=PAL["edge"])
        d.polygon([(cx, top_y), (right_x, mid_y), (cx, mid_y)], fill=PAL["sheen"])
        d.polygon([(left_x, mid_y), (cx, bot_y), (cx, mid_y)], fill=PAL["plate"])
        d.polygon([(right_x, mid_y), (cx, bot_y), (cx, mid_y)], fill=PAL["deep"])

        win_w = 4 + (f_idx % 2)
        win_h = 6 + (f_idx % 2)
        d.polygon([(cx, mid_y - win_h), (cx - win_w, mid_y), (cx, mid_y + win_h), (cx + win_w, mid_y)], fill=PAL["c_bright"])
        d.polygon([(cx, mid_y - win_h + 2), (cx - win_w + 2, mid_y), (cx, mid_y + win_h - 2), (cx + win_w - 2, mid_y)], fill=PAL["white"])

        gleam_x = left_x + 3 + (f_idx * 3)
        gleam_y = top_y + 3 + (f_idx * 2)
        d.line([(gleam_x, gleam_y), (gleam_x + 3, gleam_y + 3)], fill=PAL["white"], width=1)

        outer_pts = [(cx, top_y), (right_x, mid_y), (cx, bot_y), (left_x, mid_y), (cx, top_y)]
        d.line(outer_pts, fill=PAL["ink"], width=1)
        d.line([(cx, top_y), (cx, bot_y)], fill=PAL["ink"], width=1)
        d.line([(left_x, mid_y), (right_x, mid_y)], fill=PAL["ink"], width=1)

        sheet.paste(f, (f_idx * fw, 0))

    clean_binary_alpha(sheet)
    out_path = os.path.join(BOSS_DIR, "lens_prism_crystal.png")
    sheet.save(out_path)
    print(f"Crafted: {out_path} ({sheet.size[0]}x{sheet.size[1]})")

# -------------------------------------------------------------------------
# 4. Boss: lens_prism_crystal_break.png (32x32, 6f @ 12 fps, anchor [16, 28])
# -------------------------------------------------------------------------
def craft_prism_crystal_break():
    fw, fh, n = 32, 32, 6
    sheet = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    cx, cy = 16, 16

    for f_idx in range(n):
        f = Image.new("RGBA", (fw, fh), PAL["trans"])
        d = ImageDraw.Draw(f)

        if f_idx == 0:
            d.polygon([(cx, 5), (26, 15), (cx, 26), (6, 15)], fill=PAL["white"])
            d.line([(cx, 5), (cx + 4, 15), (cx - 2, 26)], fill=PAL["ink"], width=1)
            d.line([(6, 15), (cx + 2, 12), (26, 15)], fill=PAL["ink"], width=1)
            d.ellipse([4, 4, 28, 28], outline=PAL["crit"], width=1)

        elif f_idx == 1:
            d.ellipse([cx - 6, cy - 6, cx + 6, cy + 6], fill=PAL["white"])
            shards = [
                [(cx - 2, 2), (cx + 4, 4), (cx + 1, 8)],
                [(25, 12), (29, 15), (26, 19)],
                [(cx - 3, 24), (cx + 3, 27), (cx, 21)],
                [(2, 12), (6, 10), (5, 18)]
            ]
            for poly in shards:
                d.polygon(poly, fill=PAL["c_bright"])
                d.polygon([(px + 1, py + 1) for px, py in poly[:2]] + [poly[1]], fill=PAL["white"])
                d.line(poly + [poly[0]], fill=PAL["ink"], width=1)

        elif f_idx == 2:
            shard_dirs = [(-0.8, -0.8), (0.8, -0.8), (0.9, 0.4), (-0.9, 0.4), (0.0, 1.0), (0.0, -1.0)]
            for dx, dy in shard_dirs:
                sx = int(cx + dx * 11)
                sy = int(cy + dy * 11)
                d.polygon([(sx, sy - 2), (sx + 2, sy), (sx, sy + 2), (sx - 2, sy)], fill=PAL["c_mid"])
                d.point((sx, sy), fill=PAL["white"])
                d.line([(cx + dx * 4, cy + dy * 4), (sx, sy)], fill=PAL["water"], width=1)

        elif f_idx == 3:
            shard_dirs = [(-0.9, -0.9), (0.9, -0.9), (1.0, 0.3), (-1.0, 0.3), (0.2, 0.9), (-0.2, -0.9)]
            for dx, dy in shard_dirs:
                sx = int(cx + dx * 14)
                sy = int(cy + dy * 14)
                if 0 <= sx < fw and 0 <= sy < fh:
                    d.point((sx, sy), fill=PAL["white"])
                    d.point((sx, sy + 1), fill=PAL["water"])
            d.ellipse([cx - 4, cy - 4, cx + 4, cy + 4], outline=PAL["v_glow"], width=1)

        elif f_idx == 4:
            for sx, sy in [(cx - 12, cy - 8), (cx + 12, cy + 8), (cx - 6, cy + 12), (cx + 8, cy - 10)]:
                d.point((sx, sy), fill=PAL["water"])
                d.point((sx + 1, sy), fill=PAL["white"])

        else:
            d.point((cx, cy), fill=PAL["white"])

        sheet.paste(f, (f_idx * fw, 0))

    clean_binary_alpha(sheet)
    out_path = os.path.join(BOSS_DIR, "lens_prism_crystal_break.png")
    sheet.save(out_path)
    print(f"Crafted: {out_path} ({sheet.size[0]}x{sheet.size[1]})")

# -------------------------------------------------------------------------
# 5. Boss: fx_lens_overload.png (128x128, 8f @ 8 fps, anchor [64, 64])
# -------------------------------------------------------------------------
def craft_lens_overload():
    fw, fh, n = 128, 128, 8
    sheet = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    cx, cy = 64, 64

    for f_idx in range(n):
        f = Image.new("RGBA", (fw, fh), PAL["trans"])
        d = ImageDraw.Draw(f)

        if f_idx < 6:
            charge_k = (f_idx + 1) / 6.0
            num_rays = 8 + f_idx * 4
            ray_len = int(60 * (1.0 - charge_k * 0.4))
            
            for ri in range(num_rays):
                ra = (ri * 2 * math.pi / num_rays) + (f_idx * 0.2)
                x0 = int(cx + math.cos(ra) * 58)
                y0 = int(cy + math.sin(ra) * 58)
                x1 = int(cx + math.cos(ra) * (58 - ray_len))
                y1 = int(cy + math.sin(ra) * (58 - ray_len))
                
                col = PAL["white"] if ri % 2 == 0 else PAL["c_bright"]
                d.line([(x0, y0), (x1, y1)], fill=col, width=2 if charge_k > 0.5 else 1)
                
            core_r = int(8 + charge_k * 22)
            d.ellipse([cx - core_r - 4, cy - core_r - 4, cx + core_r + 4, cy + core_r + 4], fill=PAL["v_bright"])
            d.ellipse([cx - core_r, cy - core_r, cx + core_r, cy + core_r], fill=PAL["c_bright"])
            d.ellipse([cx - core_r + 4, cy - core_r + 4, cx + core_r - 4, cy + core_r - 4], fill=PAL["white"])

        elif f_idx == 6:
            d.ellipse([4, 4, 124, 124], fill=PAL["white"])
            d.ellipse([14, 14, 114, 114], outline=PAL["c_bright"], width=4)
            d.ellipse([24, 24, 104, 104], outline=PAL["v_glow"], width=2)
            for spi in range(12):
                sa = spi * math.pi / 6.0
                d.line([(cx + math.cos(sa) * 30, cy + math.sin(sa) * 30),
                        (cx + math.cos(sa) * 62, cy + math.sin(sa) * 62)], fill=PAL["white"], width=3)

        else:
            d.ellipse([8, 8, 120, 120], outline=PAL["c_bright"], width=3)
            d.ellipse([20, 20, 108, 108], outline=PAL["water"], width=2)
            d.ellipse([44, 44, 84, 84], outline=PAL["white"], width=1)
            for spi in range(16):
                sa = spi * math.pi / 8.0
                d.point((int(cx + math.cos(sa) * 48), int(cy + math.sin(sa) * 48)), fill=PAL["white"])

        sheet.paste(f, (f_idx * fw, 0))

    clean_binary_alpha(sheet)
    out_path = os.path.join(BOSS_DIR, "fx_lens_overload.png")
    sheet.save(out_path)
    print(f"Crafted: {out_path} ({sheet.size[0]}x{sheet.size[1]})")

# -------------------------------------------------------------------------
# 6. Boss: fx_prismatic_beam.png (32x32, 4f @ 12 fps, anchor [16, 16])
# -------------------------------------------------------------------------
def craft_prismatic_beam():
    fw, fh, n = 32, 32, 4
    sheet = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    cy = 16

    for f_idx in range(n):
        f = Image.new("RGBA", (fw, fh), PAL["trans"])
        d = ImageDraw.Draw(f)

        # Top chromatic fringe (royal violet)
        d.rectangle([0, 9, fw - 1, 10], fill=PAL["v_bright"])
        # Bottom chromatic fringe (nanite glow)
        d.rectangle([0, 22, fw - 1, 23], fill=PAL["v_glow"])

        # Inner cryo cyan halo
        d.rectangle([0, 11, fw - 1, 13], fill=PAL["c_mid"])
        d.rectangle([0, 19, fw - 1, 21], fill=PAL["c_mid"])

        # Core pure white beam
        d.rectangle([0, 14, fw - 1, 18], fill=PAL["white"])

        # Animated energy node pulse
        node_x = (f_idx * 8) % fw
        d.rectangle([node_x, 12, min(fw - 1, node_x + 4), 20], fill=PAL["white"])
        d.point((node_x + 2, 10), fill=PAL["c_bright"])
        d.point((node_x + 2, 22), fill=PAL["c_bright"])

        # 1px ink outlines
        d.line([(0, 8), (fw - 1, 8)], fill=PAL["ink"], width=1)
        d.line([(0, 24), (fw - 1, 24)], fill=PAL["ink"], width=1)

        sheet.paste(f, (f_idx * fw, 0))

    clean_binary_alpha(sheet)
    out_path = os.path.join(BOSS_DIR, "fx_prismatic_beam.png")
    sheet.save(out_path)
    print(f"Crafted: {out_path} ({sheet.size[0]}x{sheet.size[1]})")

# -------------------------------------------------------------------------
# 7. Boss: lens_crystal_shard.png (16x16, 4f @ 12 fps, anchor [8, 8])
# -------------------------------------------------------------------------
def craft_crystal_shard():
    fw, fh, n = 16, 16, 4
    sheet = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    cy = 8

    for f_idx in range(n):
        f = Image.new("RGBA", (fw, fh), PAL["trans"])
        d = ImageDraw.Draw(f)

        # Aerodynamic diamond needle dart (16x16 frame):
        # Tip at x=14, cy=8
        # Tail at x=2, cy=8
        # Top at x=8, cy=4
        # Bottom at x=8, cy=12

        d.polygon([(14, cy), (8, 4), (2, cy), (8, cy)], fill=PAL["c_bright"])
        d.line([(14, cy), (8, 4)], fill=PAL["white"], width=1)
        d.polygon([(14, cy), (8, 12), (2, cy), (8, cy)], fill=PAL["c_deep"])
        d.polygon([(6, cy), (8, cy - 2), (10, cy), (8, cy + 2)], fill=PAL["white"])

        d.line([(14, cy), (8, 4), (2, cy), (8, 12), (14, cy)], fill=PAL["ink"], width=1)

        # Cavitation wake sparkle
        sp_x = 1 + (f_idx % 2)
        d.point((sp_x, cy), fill=PAL["c_bright"])

        sheet.paste(f, (f_idx * fw, 0))

    clean_binary_alpha(sheet)
    out_path = os.path.join(BOSS_DIR, "lens_crystal_shard.png")
    sheet.save(out_path)
    print(f"Crafted: {out_path} ({sheet.size[0]}x{sheet.size[1]})")

if __name__ == "__main__":
    core = load_base_lens()
    craft_lens_spiral(core)
    craft_lens_dizzy(core)
    craft_prism_crystal()
    craft_prism_crystal_break()
    craft_lens_overload()
    craft_prismatic_beam()
    craft_crystal_shard()
    print("All 7 Lens M5 assets successfully generated with exact manifest dimensions!")
