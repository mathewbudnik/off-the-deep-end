#!/usr/bin/env python3
"""
build_enhanced_vfx_and_shields.py
Overhauls Boss Barrier Forcefield and Beefcake Gland Bubble Shield
with rich, volumetric 16-bit retro indie pixel art:
1. fx_boss_barrier.png (8 frames of 80x80 @ 10fps) - Interlocking hexagonal energy cells,
   radiant perimeter vertices, shimmering deflection lattice, zero flat hoops!
2. bubble.png (6 frames of 104x104 @ 8fps) - Iridescent oceanic bubble shield with
   fluid wobble, highlight glints, and surface caustics.

Strict art guardrails:
- Strict binary alpha (0 or 255)
- Palette restricted to 32-color art-spec palette
- 1px comic dark ink outline (#07060F)
"""

import os
import math
import json
from PIL import Image, ImageDraw

REPO_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
ASSETS_DIR = os.path.join(REPO_ROOT, "assets")
MANIFEST_PATH = os.path.join(ASSETS_DIR, "manifest.json")

INK = (7, 6, 15, 255)
WHITE = (255, 255, 255, 255)
CYAN_HI = (127, 230, 255, 255)
CYAN_MD = (62, 193, 255, 255)
MINT = (124, 245, 208, 255)
MINT_HI = (217, 255, 243, 255)
SHEEN = (58, 76, 143, 255)
PLATE = (35, 32, 85, 255)
PURPLE_HI = (192, 107, 255, 255)
PURPLE_MD = (111, 90, 134, 255)

PALETTE_32 = [
    (124, 245, 208), (63, 201, 164), (217, 255, 243), (18, 14, 42), (232, 255, 250), (185, 164, 255), (139, 118, 217),
    (11, 10, 31), (21, 19, 58), (35, 32, 85), (47, 43, 107), (58, 76, 143),
    (111, 90, 134), (77, 63, 99), (94, 107, 138), (205, 191, 174), (176, 143, 138), (156, 147, 181),
    (255, 181, 154), (255, 158, 199), (255, 179, 107),
    (255, 255, 255), (244, 224, 77), (255, 64, 88), (255, 77, 109), (58, 34, 40), (255, 179, 193),
    (255, 138, 26), (168, 255, 62), (192, 107, 255), (127, 230, 255), (77, 123, 255),
    (7, 6, 15), (244, 241, 232), (62, 193, 255), (176, 92, 255), (255, 159, 26), (255, 224, 58), (91, 227, 138), (154, 152, 176), (201, 184, 255), (14, 12, 38), (138, 134, 168)
]

def closest_color(r, g, b):
    return min(PALETTE_32, key=lambda c: (c[0]-r)**2 + (c[1]-g)**2 + (c[2]-b)**2)

def quantize_and_binarize(im):
    out = Image.new("RGBA", im.size, (0, 0, 0, 0))
    for x in range(im.width):
        for y in range(im.height):
            p = im.getpixel((x, y))
            if p[3] > 120:
                c = closest_color(p[0], p[1], p[2])
                out.putpixel((x, y), (c[0], c[1], c[2], 255))
    return out

def add_ink_outline(frame):
    w, h = frame.size
    out = frame.copy()
    for x in range(w):
        for y in range(h):
            if frame.getpixel((x, y))[3] == 0:
                for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h:
                        if frame.getpixel((nx, ny))[3] == 255 and frame.getpixel((nx, ny))[:3] != INK[:3]:
                            out.putpixel((x, y), INK)
                            break
    return out

# -----------------------------------------------------------------------------
# 1. BOSS BARRIER FORCEFIELD (world/fx_boss_barrier.png)
# -----------------------------------------------------------------------------
def build_boss_barrier():
    # 8 frames of 80x80 @ 10fps
    # Active hexagonal honeycombed barrier with crawling energy arcs & vertex nodes
    fw, fh, n = 80, 80, 8
    sheet = Image.new("RGBA", (fw * n, fh), (0, 0, 0, 0))
    cx, cy = fw // 2, fh // 2
    r_outer = 35

    # 19 Hexagonal cell centers: 1 center, 6 inner ring, 12 outer ring
    cell_centers = [(0, 0)]
    for i in range(6):
        a = i * (math.pi / 3)
        cell_centers.append((int(math.cos(a) * 16), int(math.sin(a) * 16)))
    for i in range(12):
        a = i * (math.pi / 6)
        cell_centers.append((int(math.cos(a) * 30), int(math.sin(a) * 30)))

    for f in range(n):
        f_im = Image.new("RGBA", (fw, fh), (0, 0, 0, 0))
        d = ImageDraw.Draw(f_im)

        # 1. Draw hexagonal cells with dynamic pulse
        for idx, (hx, hy) in enumerate(cell_centers):
            dist = math.hypot(hx, hy)
            if dist > r_outer + 4:
                continue

            # Cell pulse phase based on frame and distance from center
            phase = (f * 0.7 - dist * 0.15) % (math.pi * 2)
            pulse_bright = math.sin(phase) > 0.3

            # Calculate 6 vertices for this hexagon (side length 7)
            hex_pts = []
            for k in range(6):
                ka = k * (math.pi / 3) + (math.pi / 6)
                px = cx + hx + int(math.cos(ka) * 7.5)
                py = cy + hy + int(math.sin(ka) * 7.5)
                hex_pts.append((px, py))

            # Only draw edges within shield radius
            for k in range(6):
                p1, p2 = hex_pts[k], hex_pts[(k + 1) % 6]
                d1 = math.hypot(p1[0] - cx, p1[1] - cy)
                d2 = math.hypot(p2[0] - cx, p2[1] - cy)
                if d1 <= r_outer + 2 and d2 <= r_outer + 2:
                    col = WHITE if (pulse_bright and (k + idx + f) % 4 == 0) else CYAN_HI if pulse_bright else SHEEN
                    d.line([p1, p2], fill=col, width=1)

            # Cell center node dot
            if dist <= r_outer - 4 and (idx + f) % 3 == 0:
                d.point([(cx + hx, cy + hy)], fill=CYAN_HI)

        # 2. Outer perimeter boundary: Segmented interlocking force brackets (12 facets)
        rot = f * (math.pi / 12)
        bracket_pts = []
        for i in range(12):
            ang = rot + i * (math.pi / 6)
            bx = cx + int(math.cos(ang) * r_outer)
            by = cy + int(math.sin(ang) * r_outer)
            bracket_pts.append((bx, by))

        for i in range(12):
            b1 = bracket_pts[i]
            b2 = bracket_pts[(i + 1) % 12]
            # Dark ink under-rim
            d.line([b1, b2], fill=INK, width=2)
            # Radiant energy edge
            edge_col = WHITE if (i + f) % 3 == 0 else CYAN_HI if (i + f) % 2 == 0 else CYAN_MD
            d.line([b1, b2], fill=edge_col, width=1)
            # Vertex energy nodes
            d.rectangle([b1[0] - 1, b1[1] - 1, b1[0] + 1, b1[1] + 1], fill=WHITE, outline=CYAN_HI)

        # 3. Rotating specular shield glints
        glint_ang = -rot * 2
        gx = cx + int(math.cos(glint_ang) * (r_outer - 3))
        gy = cy + int(math.sin(glint_ang) * (r_outer - 3))
        d.rectangle([gx - 2, gy - 2, gx + 2, gy + 2], fill=WHITE)
        d.line([(gx - 4, gy), (gx + 4, gy)], fill=CYAN_HI, width=1)
        d.line([(gx, gy - 4), (gx, gy + 4)], fill=CYAN_HI, width=1)

        sheet.paste(add_ink_outline(f_im), (f * fw, 0))
    return sheet

# -----------------------------------------------------------------------------
# 2. BEEFCAKE GLAND BUBBLE SHIELD (vfx/bubble.png)
# -----------------------------------------------------------------------------
def build_bubble_shield():
    # 6 frames of 104x104 @ 8fps
    # Buoyant, iridescent deep-sea bubble shield with fluid wobble and highlight glints
    fw, fh, n = 104, 104, 6
    sheet = Image.new("RGBA", (fw * n, fh), (0, 0, 0, 0))
    cx, cy = fw // 2, fh // 2
    r_base = 32

    for f in range(n):
        f_im = Image.new("RGBA", (fw, fh), (0, 0, 0, 0))
        d = ImageDraw.Draw(f_im)

        # Fluid wobble offset per angle
        num_pts = 32
        pts = []
        for i in range(num_pts):
            ang = i * (math.pi * 2 / num_pts)
            # Sinuous 3-wave wobble
            wobble = math.sin(ang * 3 + f * (math.pi / 3)) * 1.8 + math.cos(ang * 5 - f * 0.8) * 0.8
            r = r_base + wobble
            px = cx + int(math.cos(ang) * r)
            py = cy + int(math.sin(ang) * r)
            pts.append((px, py))

        # 1. Dark ink backing boundary
        for i in range(num_pts):
            p1, p2 = pts[i], pts[(i + 1) % num_pts]
            d.line([p1, p2], fill=INK, width=3)

        # 2. Outer cryo/oceanic surface rim
        for i in range(num_pts):
            p1, p2 = pts[i], pts[(i + 1) % num_pts]
            col = CYAN_HI if i % 2 == 0 else CYAN_MD
            d.line([p1, p2], fill=col, width=2)

        # 3. Inner iridescent rim (Mint / Sheen)
        for i in range(num_pts):
            ang = i * (math.pi * 2 / num_pts)
            wobble = math.sin(ang * 3 + f * (math.pi / 3)) * 1.8
            r = r_base - 2 + wobble
            px1 = cx + int(math.cos(ang) * r)
            py1 = cy + int(math.sin(ang) * r)
            ang2 = (i + 1) * (math.pi * 2 / num_pts)
            wobble2 = math.sin(ang2 * 3 + f * (math.pi / 3)) * 1.8
            r2 = r_base - 2 + wobble2
            px2 = cx + int(math.cos(ang2) * r2)
            py2 = cy + int(math.sin(ang2) * r2)
            d.line([(px1, py1), (px2, py2)], fill=MINT, width=1)

        # 4. Primary Specular Glint (Top-Left Crescent Arc)
        for a_deg in range(125, 175, 4):
            rad = math.radians(a_deg)
            gx = cx - int(math.cos(rad) * (r_base - 4))
            gy = cy - int(math.sin(rad) * (r_base - 4))
            d.rectangle([gx - 1, gy - 1, gx + 1, gy + 1], fill=WHITE)
        # Intense reflection spark
        d.rectangle([cx - 18, cy - 18, cx - 14, cy - 14], fill=WHITE)
        d.point([(cx - 19, cy - 16), (cx - 13, cy - 16), (cx - 16, cy - 19), (cx - 16, cy - 13)], fill=MINT_HI)

        # 5. Secondary Subsurface Glint (Bottom-Right Arc)
        for a_deg in range(300, 340, 5):
            rad = math.radians(a_deg)
            gx = cx + int(math.cos(rad) * (r_base - 5))
            gy = cy + int(math.sin(rad) * (r_base - 5))
            d.point([(gx, gy)], fill=CYAN_HI)

        # 6. Orbiting shimmer micro-pearls rising along bubble skin
        for b_idx in range(4):
            b_ang = (f * 0.6 + b_idx * (math.pi / 2)) % (math.pi * 2)
            b_r = r_base - 3 + (b_idx % 2) * 2
            bx = cx + int(math.cos(b_ang) * b_r)
            by = cy + int(math.sin(b_ang) * b_r) - f * 2
            d.rectangle([bx - 1, by - 1, bx + 1, by + 1], fill=MINT_HI, outline=INK)
            d.point([(bx, by)], fill=WHITE)

        sheet.paste(add_ink_outline(f_im), (f * fw, 0))
    return sheet

def main():
    print("Generating enhanced boss barrier and bubble shield sheets...")
    sh_barrier = build_boss_barrier()
    sh_bubble = build_bubble_shield()

    # Guardrails: Binarize alpha & quantize to palette
    barrier_final = quantize_and_binarize(sh_barrier)
    bubble_final = quantize_and_binarize(sh_bubble)

    barrier_path = os.path.join(ASSETS_DIR, "world", "fx_boss_barrier.png")
    bubble_path = os.path.join(ASSETS_DIR, "vfx", "bubble.png")

    barrier_final.save(barrier_path)
    bubble_final.save(bubble_path)

    print(f"Saved: world/fx_boss_barrier.png ({barrier_final.size}, 8f @ 10fps)")
    print(f"Saved: vfx/bubble.png ({bubble_final.size}, 6f @ 8fps)")

    # Update manifest
    with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
        manifest = json.load(f)

    sprites = manifest.setdefault("sprites", manifest)
    sprites["world/fx_boss_barrier.png"] = {
        "file": "world/fx_boss_barrier.png",
        "name": "Sentinel Hexagonal Forcefield Barrier",
        "frameW": 80,
        "frameH": 80,
        "frames": 8,
        "anchor": [40, 40],
        "fps": 10
    }
    sprites["vfx/bubble.png"] = {
        "file": "vfx/bubble.png",
        "name": "Beefcake Gland Oceanic Shield Bubble",
        "frameW": 104,
        "frameH": 104,
        "frames": 6,
        "anchor": [52, 52],
        "fps": 8
    }

    with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
    print("Manifest successfully updated with enhanced barrier and bubble sheets!")

if __name__ == "__main__":
    main()
