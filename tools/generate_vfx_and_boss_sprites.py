#!/usr/bin/env python3
"""
generate_vfx_and_boss_sprites.py
Generates pixel-perfect production sprite sheets for Daily Lab's VFX & Boss overhaul:
1. fx_shockwave_ring.png (6 frames, 48x48)
2. fx_explosion_plasma.png (7 frames, 64x64)
3. fx_explosion_fire.png (7 frames, 64x64)
4. fx_boss_barrier.png (8 frames, 80x80)
5. fx_boss_plating.png (4 frames, 80x80)
6. hero_drone_companion.png (4 frames, 24x24)
7. hero_decoy_hologram.png (4 frames, 32x32)
8. hud_boss_frame.png (1 frame, 320x24)

Guarantees:
- Binary Alpha: 0 or 255.
- Exact palette colors from src/render/palette.js.
- Frame size integrity.
"""

import os
import math
import shutil
from PIL import Image, ImageDraw

PALETTE = {
    "ink": (7, 6, 15, 255),
    "white": (255, 255, 255, 255),
    "abyss": (11, 10, 31, 255),
    "deep": (21, 19, 58, 255),
    "plate": (35, 32, 85, 255),
    "edge": (47, 43, 107, 255),
    "sheen": (58, 76, 143, 255),
    "hero_main": (124, 245, 208, 255),
    "hero_shade": (63, 201, 164, 255),
    "hero_hi": (217, 255, 243, 255),
    "danger": (244, 224, 77, 255),
    "crit": (255, 224, 58, 255),
    "siren": (255, 64, 88, 255),
    "plasma": (255, 138, 26, 255),
    "orange": (255, 179, 107, 255),
    "radiation": (168, 255, 62, 255),
    "nanites": (192, 107, 255, 255),
    "cryo": (127, 230, 255, 255),
    "rare": (62, 193, 255, 255),
    "m_grey": (94, 107, 138, 255),
    "m_bone": (205, 191, 174, 255),
    "m_purple": (111, 90, 134, 255),
    "m_dark": (77, 63, 99, 255),
    "trans": (0, 0, 0, 0)
}

def create_shockwave():
    # 6 frames of 48x48
    fw, fh, n = 48, 48, 6
    img = Image.new("RGBA", (fw * n, fh), PALETTE["trans"])
    draw = ImageDraw.Draw(img)
    cx, cy = fw // 2, fh // 2

    for f in range(n):
        ox = f * fw
        progress = (f + 1) / n
        r = int(5 + progress * 17)
        # Draw hexagonal ripple ring
        pts = []
        for a in range(6):
            ang = math.radians(a * 60 + f * 12)
            pts.append((ox + cx + math.cos(ang) * r, cy + math.sin(ang) * r))

        # Outer ink border
        for i in range(6):
            p1, p2 = pts[i], pts[(i + 1) % 6]
            draw.line([p1, p2], fill=PALETTE["ink"], width=3)
        # Inner glow line
        col = PALETTE["hero_hi"] if f < 3 else PALETTE["hero_main"] if f < 5 else PALETTE["sheen"]
        for i in range(6):
            p1, p2 = pts[i], pts[(i + 1) % 6]
            draw.line([p1, p2], fill=col, width=1)

        # Expanding particle sparks
        if f > 0:
            for s in range(8):
                sang = math.radians(s * 45 + f * 20)
                sr = r + 3 + (f % 2) * 2
                sx = int(ox + cx + math.cos(sang) * sr)
                sy = int(cy + math.sin(sang) * sr)
                draw.point((sx, sy), fill=PALETTE["hero_hi"] if f < 4 else PALETTE["hero_main"])
                draw.point((sx+1, sy), fill=PALETTE["ink"])

    return img

def create_plasma_explosion():
    # 7 frames of 64x64
    fw, fh, n = 64, 64, 7
    img = Image.new("RGBA", (fw * n, fh), PALETTE["trans"])
    draw = ImageDraw.Draw(img)
    cx, cy = fw // 2, fh // 2

    radii = [6, 14, 22, 28, 27, 24, 18]

    for f in range(n):
        ox = f * fw
        r = radii[f]
        # Core layers
        if f == 0:
            # Bright flash dot
            draw.ellipse([ox + cx - r, cy - r, ox + cx + r, cy + r], fill=PALETTE["white"], outline=PALETTE["ink"])
        else:
            # Lobes/blobs
            num_lobes = 8
            pts = []
            for i in range(num_lobes):
                ang = math.radians(i * (360 / num_lobes) + f * 15)
                wobble = 1.0 + 0.25 * math.sin(i * 3 + f)
                lr = r * wobble
                pts.append((ox + cx + math.cos(ang) * lr, cy + math.sin(ang) * lr))

            # Outer ink
            draw.polygon(pts, fill=PALETTE["ink"])
            # Mid plasma layer
            mid_pts = [(ox + cx + (p[0] - (ox + cx)) * 0.85, cy + (p[1] - cy) * 0.85) for p in pts]
            col = PALETTE["plasma"] if f < 3 else PALETTE["nanites"] if f < 5 else PALETTE["sheen"]
            draw.polygon(mid_pts, fill=col)

            # Hot inner core
            if f < 5:
                core_pts = [(ox + cx + (p[0] - (ox + cx)) * 0.55, cy + (p[1] - cy) * 0.55) for p in pts]
                core_col = PALETTE["white"] if f < 2 else PALETTE["cryo"] if f < 4 else PALETTE["hero_main"]
                draw.polygon(core_pts, fill=core_col)

            # Detached sparks & arcs
            for sp in range(6 + f * 2):
                sp_ang = math.radians(sp * 40 + f * 33)
                sp_dist = r + (f * 3) + (sp % 3) * 2
                px = int(ox + cx + math.cos(sp_ang) * sp_dist)
                py = int(cy + math.sin(sp_ang) * sp_dist)
                if 2 <= px - ox < fw - 2 and 2 <= py < fh - 2:
                    draw.rectangle([px, py, px+1, py+1], fill=PALETTE["cryo"] if sp%2==0 else PALETTE["white"])
                    draw.point((px+2, py), fill=PALETTE["ink"])

    return img

def create_fire_explosion():
    # 7 frames of 64x64
    fw, fh, n = 64, 64, 7
    img = Image.new("RGBA", (fw * n, fh), PALETTE["trans"])
    draw = ImageDraw.Draw(img)
    cx, cy = fw // 2, fh // 2

    radii = [6, 15, 23, 29, 28, 25, 19]

    for f in range(n):
        ox = f * fw
        r = radii[f]
        if f == 0:
            draw.ellipse([ox + cx - r, cy - r, ox + cx + r, cy + r], fill=PALETTE["danger"], outline=PALETTE["ink"])
        else:
            num_lobes = 9
            pts = []
            for i in range(num_lobes):
                ang = math.radians(i * (360 / num_lobes) + f * 20)
                wobble = 1.0 + 0.3 * math.sin(i * 2.5 + f * 1.5)
                lr = r * wobble
                pts.append((ox + cx + math.cos(ang) * lr, cy + math.sin(ang) * lr - f*1.2))

            # Ink border
            draw.polygon(pts, fill=PALETTE["ink"])

            # Outer fire / smoke
            mid_pts = [(ox + cx + (p[0] - (ox + cx)) * 0.88, cy + (p[1] - cy) * 0.88) for p in pts]
            col = PALETTE["siren"] if f < 4 else PALETTE["m_dark"] if f < 6 else PALETTE["plate"]
            draw.polygon(mid_pts, fill=col)

            # Bright orange / yellow mid
            if f < 5:
                inner_pts = [(ox + cx + (p[0] - (ox + cx)) * 0.6, cy + (p[1] - cy) * 0.6) for p in pts]
                draw.polygon(inner_pts, fill=PALETTE["plasma"] if f < 3 else PALETTE["orange"])

            # Yellow/white heat center
            if f < 3:
                core_pts = [(ox + cx + (p[0] - (ox + cx)) * 0.35, cy + (p[1] - cy) * 0.35) for p in pts]
                draw.polygon(core_pts, fill=PALETTE["danger"] if f == 1 else PALETTE["white"])

            # Floating burning embers
            for sp in range(8):
                sp_ang = math.radians(sp * 45 + f * 25)
                sp_dist = r + 4 + (f * 2)
                px = int(ox + cx + math.cos(sp_ang) * sp_dist)
                py = int(cy + math.sin(sp_ang) * sp_dist - f*2)
                if 2 <= px - ox < fw - 2 and 2 <= py < fh - 2:
                    draw.point((px, py), fill=PALETTE["danger"] if sp%2==0 else PALETTE["orange"])

    return img

def create_boss_barrier():
    # 8 frames of 80x80
    fw, fh, n = 80, 80, 8
    img = Image.new("RGBA", (fw * n, fh), PALETTE["trans"])
    draw = ImageDraw.Draw(img)
    cx, cy = fw // 2, fh // 2
    r = 34

    for f in range(n):
        ox = f * fw
        # Outer ring
        draw.ellipse([ox + cx - r, cy - r, ox + cx + r, cy + r], outline=PALETTE["ink"], width=2)
        draw.ellipse([ox + cx - r + 1, cy - r + 1, ox + cx + r - 1, cy + r - 1], outline=PALETTE["cryo"], width=1)
        draw.ellipse([ox + cx - r + 2, cy - r + 2, ox + cx + r - 2, cy + r - 2], outline=PALETTE["sheen"], width=1)

        # Hexagonal lattice patterns moving across
        rot = f * (360 / n)
        for hex_i in range(7):
            ha = math.radians(hex_i * 60 + rot)
            hr = 18 if hex_i > 0 else 0
            hx = ox + cx + math.cos(ha) * hr
            hy = cy + math.sin(ha) * hr

            h_pts = []
            for k in range(6):
                ka = math.radians(k * 60 + rot * 0.5)
                h_pts.append((hx + math.cos(ka) * 7, hy + math.sin(ka) * 7))

            for k in range(6):
                p1, p2 = h_pts[k], h_pts[(k + 1) % 6]
                if math.hypot(p1[0] - (ox + cx), p1[1] - cy) < r - 2 and math.hypot(p2[0] - (ox + cx), p2[1] - cy) < r - 2:
                    draw.line([p1, p2], fill=PALETTE["hero_main"] if (hex_i + f) % 3 == 0 else PALETTE["sheen"], width=1)

        # Shimmer glints on edge
        ga1 = math.radians(f * 45)
        gx1 = int(ox + cx + math.cos(ga1) * (r - 2))
        gy1 = int(cy + math.sin(ga1) * (r - 2))
        draw.rectangle([gx1, gy1, gx1 + 2, gy1 + 2], fill=PALETTE["white"])

    return img

def create_boss_plating():
    # 4 frames of 80x80
    fw, fh, n = 80, 80, 4
    img = Image.new("RGBA", (fw * n, fh), PALETTE["trans"])
    draw = ImageDraw.Draw(img)
    cx, cy = fw // 2, fh // 2
    r = 35

    for f in range(n):
        ox = f * fw
        base_rot = f * 10
        for p in range(6):
            ang = math.radians(p * 60 + base_rot)
            px = ox + cx + math.cos(ang) * r
            py = cy + math.sin(ang) * r

            # Draw a heavy trapezoidal titanium plate
            w, h = 9, 6
            plate_pts = [
                (px - w, py - h),
                (px + w, py - h),
                (px + w + 2, py + h),
                (px - w - 2, py + h)
            ]
            draw.polygon(plate_pts, fill=PALETTE["ink"])
            inner_pts = [
                (px - w + 1, py - h + 1),
                (px + w - 1, py - h + 1),
                (px + w + 1, py + h - 1),
                (px - w - 1, py + h - 1)
            ]
            draw.polygon(inner_pts, fill=PALETTE["m_bone"] if p % 2 == 0 else PALETTE["m_grey"])
            # Rivet dots
            draw.point((int(px - w + 3), int(py)), fill=PALETTE["plate"])
            draw.point((int(px + w - 3), int(py)), fill=PALETTE["plate"])

    return img

def create_drone_companion():
    # 4 frames of 24x24
    fw, fh, n = 24, 24, 4
    img = Image.new("RGBA", (fw * n, fh), PALETTE["trans"])
    draw = ImageDraw.Draw(img)
    cx, cy = 12, 12

    for f in range(n):
        ox = f * fw
        bob = int(math.sin(f * (math.pi / 2)) * 1.5)
        by = cy + bob

        # Propeller / antenna at top
        prop_x = ox + cx
        draw.line([(prop_x - 4 + (f%2)*2, by - 8), (prop_x + 4 - (f%2)*2, by - 8)], fill=PALETTE["hero_main"], width=1)
        draw.line([(prop_x, by - 8), (prop_x, by - 6)], fill=PALETTE["ink"], width=1)

        # Chibi spherical body (14x12)
        bx0, by0 = ox + cx - 6, by - 5
        bx1, by1 = ox + cx + 6, by + 5
        draw.ellipse([bx0, by0, bx1, by1], fill=PALETTE["ink"])
        draw.ellipse([bx0 + 1, by0 + 1, bx1 - 1, by1 - 1], fill=PALETTE["hero_main"])
        # Armor shading
        draw.chord([bx0 + 1, by0 + 1, bx1 - 1, by1 - 1], start=0, end=180, fill=PALETTE["hero_shade"])

        # Glowing Cyclops visor eye
        eye_col = PALETTE["orange"] if f % 2 == 0 else PALETTE["plasma"]
        draw.rectangle([ox + cx - 2, by - 2, ox + cx + 2, by], fill=PALETTE["ink"])
        draw.rectangle([ox + cx - 1, by - 1, ox + cx + 1, by], fill=eye_col)
        draw.point((ox + cx - 1, by - 1), fill=PALETTE["white"])

        # Micro-thruster nozzle & bubbles
        draw.rectangle([ox + cx - 2, by + 5, ox + cx + 2, by + 6], fill=PALETTE["ink"])
        if f % 2 == 1:
            draw.point((ox + cx - 1, by + 8), fill=PALETTE["cryo"])
            draw.point((ox + cx + 1, by + 9), fill=PALETTE["white"])
        else:
            draw.point((ox + cx, by + 8), fill=PALETTE["hero_hi"])

    return img

def create_decoy_hologram():
    # 4 frames of 32x32
    fw, fh, n = 32, 32, 4
    img = Image.new("RGBA", (fw * n, fh), PALETTE["trans"])
    draw = ImageDraw.Draw(img)
    cx, cy = 16, 16

    for f in range(n):
        ox = f * fw
        glitch_x = (1 if f == 1 else -1 if f == 3 else 0)

        # Silhouette of Chibi Spartan (Head, Visor, Torso, Legs)
        hx = ox + cx + glitch_x
        # Helmet
        draw.rectangle([hx - 5, cy - 11, hx + 5, cy - 3], fill=PALETTE["hero_main"])
        draw.rectangle([hx - 6, cy - 10, hx + 6, cy - 4], fill=PALETTE["hero_main"])
        # Visor
        draw.rectangle([hx - 4, cy - 7, hx + 4, cy - 5], fill=PALETTE["orange"])
        # Torso
        draw.rectangle([hx - 4, cy - 2, hx + 4, cy + 4], fill=PALETTE["hero_main"])
        # Weapon
        draw.line([(hx + 2, cy), (hx + 8, cy)], fill=PALETTE["cryo"], width=2)
        # Legs
        draw.rectangle([hx - 4, cy + 5, hx - 1, cy + 10], fill=PALETTE["hero_shade"])
        draw.rectangle([hx + 1, cy + 5, hx + 4, cy + 10], fill=PALETTE["hero_shade"])

        # Horizontal scanlines
        for y in range(0, fh, 2):
            for x in range(fw):
                c = img.getpixel((ox + x, y))
                if c[3] > 0:
                    img.putpixel((ox + x, y), PALETTE["sheen"])

        # Digital glitch pixels
        if f > 0:
            draw.point((ox + cx - 8, cy + (f * 4) % 12), fill=PALETTE["hero_hi"])
            draw.point((ox + cx + 8, cy - (f * 3) % 10), fill=PALETTE["cryo"])

    return img

def create_boss_hud_frame():
    # 1 frame of 320x24
    w, h = 320, 24
    img = Image.new("RGBA", (w, h), PALETTE["trans"])
    draw = ImageDraw.Draw(img)

    # Heavy industrial plate backing
    draw.rectangle([0, 0, w - 1, h - 1], fill=PALETTE["abyss"], outline=PALETTE["ink"], width=2)
    draw.rectangle([2, 2, w - 3, h - 3], outline=PALETTE["edge"], width=1)

    # Rivets at corners and dividers
    for rx in [4, 8, w - 9, w - 5]:
        draw.point((rx, 4), fill=PALETTE["m_bone"])
        draw.point((rx, h - 5), fill=PALETTE["m_bone"])

    # 3 Gauge slots (Plating, Barrier, Flesh)
    seg_w = 90
    seg_gap = 6
    start_x = 18

    labels = ["PLATING", "BARRIER", "FLESH"]
    for i in range(3):
        sx = start_x + i * (seg_w + seg_gap)
        # Meter frame
        draw.rectangle([sx, 5, sx + seg_w, h - 6], fill=PALETTE["deep"], outline=PALETTE["ink"], width=1)
        # Mock filled bar
        fill_col = PALETTE["m_grey"] if i == 0 else PALETTE["cryo"] if i == 1 else PALETTE["siren"]
        draw.rectangle([sx + 2, 7, sx + seg_w - 2, h - 8], fill=fill_col)
        # Highlights
        draw.line([(sx + 2, 7), (sx + seg_w - 2, 7)], fill=PALETTE["white"], width=1)

    return img

def main():
    script_dir = os.path.dirname(os.path.abspath(__file__))
    assets_dir = os.path.join(script_dir, "..", "assets")
    world_dir = os.path.join(assets_dir, "world")
    hero_dir = os.path.join(assets_dir, "hero")
    ui_dir = os.path.join(assets_dir, "ui")
    brain_dir = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074"

    os.makedirs(world_dir, exist_ok=True)
    os.makedirs(hero_dir, exist_ok=True)
    os.makedirs(ui_dir, exist_ok=True)
    os.makedirs(brain_dir, exist_ok=True)

    sheets = {
        os.path.join(world_dir, "fx_shockwave_ring.png"): create_shockwave(),
        os.path.join(world_dir, "fx_explosion_plasma.png"): create_plasma_explosion(),
        os.path.join(world_dir, "fx_explosion_fire.png"): create_fire_explosion(),
        os.path.join(world_dir, "fx_boss_barrier.png"): create_boss_barrier(),
        os.path.join(world_dir, "fx_boss_plating.png"): create_boss_plating(),
        os.path.join(hero_dir, "hero_drone_companion.png"): create_drone_companion(),
        os.path.join(hero_dir, "hero_decoy_hologram.png"): create_decoy_hologram(),
        os.path.join(ui_dir, "hud_boss_frame.png"): create_boss_hud_frame(),
    }

    for path, img in sheets.items():
        img.save(path)
        base = os.path.basename(path)
        brain_path = os.path.join(brain_dir, base)
        img.save(brain_path)
        print(f"Generated {base} -> {path} & {brain_path}")

    print("\nAll sprite sheets successfully generated!")

if __name__ == "__main__":
    main()
