#!/usr/bin/env python3
"""
generate_lens_and_tentacle_production.py
Generates authentic, high-detail production pixel art sheets for:
1. The Lens (Prism Core): Idle (6f), Sweep Laser Tell (4f), Fan Dart Tell (4f)
2. The Amalgam Tentacle Suite: Idle (4f), Erupt (6f), Slam (6f)

Uses master crops extracted from our consistency generation:
- lens_master.png (Polyhedral alien crystal monolith with inner singularity eye)
- tentacle_master.png (Muscular organic grotesque tentacle matching boss_amalgam_idle)

Strict art guardrails:
- Strict binary alpha (0 or 255)
- Comic ink dark outline (#07060F)
- Valid dimensions and manifest.json registration
"""

import os
import math
import json
from PIL import Image, ImageDraw

REPO_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
ASSETS_DIR = os.path.join(REPO_ROOT, "assets")
MUTANTS_DIR = os.path.join(ASSETS_DIR, "mutants")
BOSS_DIR = os.path.join(ASSETS_DIR, "boss")
VFX_DIR = os.path.join(ASSETS_DIR, "vfx")
MANIFEST_PATH = os.path.join(ASSETS_DIR, "manifest.json")
CROPS_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/boss_crops"

INK = (7, 6, 15, 255)
WHITE = (255, 255, 255, 255)
CYAN_HI = (127, 230, 255, 255)
CYAN_MD = (62, 193, 255, 255)
PURPLE_HI = (192, 107, 255, 255)
PURPLE_MD = (111, 90, 134, 255)
PURPLE_DK = (77, 63, 99, 255)
BONE = (205, 191, 174, 255)
GOLD = (244, 224, 77, 255)

PALETTE_32 = [
    (124, 245, 208), (63, 201, 164), (217, 255, 243), (18, 14, 42), (232, 255, 250), (185, 164, 255), (139, 118, 217),
    (11, 10, 31), (21, 19, 58), (35, 32, 85), (47, 43, 107), (58, 76, 143),
    (111, 90, 134), (77, 63, 99), (94, 107, 138), (205, 191, 174), (176, 143, 138), (156, 147, 181),
    (255, 181, 154), (255, 158, 199), (255, 179, 107),
    (255, 255, 255), (244, 224, 77), (255, 64, 88), (255, 77, 109), (58, 34, 40), (255, 179, 193),
    (255, 138, 26), (168, 255, 62), (192, 107, 255), (127, 230, 255), (77, 123, 255),
    (7, 6, 15), (244, 241, 232), (62, 193, 255), (176, 92, 255), (255, 159, 26), (255, 224, 58), (91, 227, 138), (154, 152, 176), (201, 184, 255), (14, 12, 38), (138, 134, 168)
]

def closest_palette_color(r, g, b):
    best = min(PALETTE_32, key=lambda c: (c[0]-r)**2 + (c[1]-g)**2 + (c[2]-b)**2)
    return best

def quantize_to_palette(im):
    out = Image.new("RGBA", im.size, (0, 0, 0, 0))
    for x in range(im.width):
        for y in range(im.height):
            p = im.getpixel((x, y))
            if p[3] > 120:
                c = closest_palette_color(p[0], p[1], p[2])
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

def process_base(crop_path, target_h=56, frame_w=64, frame_h=64):
    im = Image.open(crop_path)
    bbox = im.getbbox()
    if bbox:
        im = im.crop(bbox)
    scale = target_h / im.height
    new_w = max(1, int(round(im.width * scale)))
    new_h = target_h
    if new_w > frame_w - 4:
        new_w = frame_w - 4
        new_h = int(round(im.height * (new_w / im.width)))
    scaled = im.resize((new_w, new_h), Image.LANCZOS)
    
    frame = Image.new("RGBA", (frame_w, frame_h), (0, 0, 0, 0))
    ox = (frame_w - new_w) // 2
    oy = (frame_h - new_h) // 2
    for x in range(new_w):
        for y in range(new_h):
            p = scaled.getpixel((x, y))
            if p[3] > 120:
                frame.putpixel((ox + x, oy + y), (p[0], p[1], p[2], 255))
    frame = quantize_to_palette(frame)
    return add_ink_outline(frame)

# -----------------------------------------------------------------------------
# 1. THE LENS SUITE
# -----------------------------------------------------------------------------
def build_lens_idle(base):
    # 64x64, 6f @ 6fps: floating hover bob, cosmic eye pulse, 4 orbiting crystal needles
    fw, fh, n = 64, 64, 6
    sheet = Image.new("RGBA", (fw * n, fh), (0, 0, 0, 0))
    cx, cy = 32, 32
    for f in range(n):
        bob = int(math.sin(f * math.pi / 3) * 2)
        f_im = Image.new("RGBA", (fw, fh), (0, 0, 0, 0))
        f_im.paste(base, (0, bob), base)
        d = ImageDraw.Draw(f_im)

        # Eye iris pulse at center
        eye_y = cy + bob - 1
        pulse_r = 4 + (f % 2)
        d.ellipse([cx - pulse_r, eye_y - pulse_r, cx + pulse_r, eye_y + pulse_r], outline=CYAN_HI)
        f_im.putpixel((cx, eye_y), WHITE)

        # 4 orbiting satellite crystal needles
        orbit_r = 22
        for i in range(4):
            ang = (f * (math.pi / 3)) + (i * (math.pi / 2))
            nx = cx + int(math.cos(ang) * orbit_r)
            ny = eye_y + int(math.sin(ang) * (orbit_r * 0.75))
            # 3x3 diamond crystal needle
            d.polygon([(nx, ny - 3), (nx + 2, ny), (nx, ny + 3), (nx - 2, ny)], fill=CYAN_HI, outline=INK)
            f_im.putpixel((nx, ny), WHITE)

        sheet.paste(add_ink_outline(f_im), (f * fw, 0))
    return sheet

def build_lens_sweep(base):
    # 64x64, 4f @ 8fps: focusing laser flare tell, satellites align forward
    fw, fh, n = 64, 64, 4
    sheet = Image.new("RGBA", (fw * n, fh), (0, 0, 0, 0))
    cx, cy = 32, 32
    for f in range(n):
        f_im = Image.new("RGBA", (fw, fh), (0, 0, 0, 0))
        f_im.paste(base, (0, 0), base)
        d = ImageDraw.Draw(f_im)

        # Beam focusing flare: satellites converge into a vertical crosshair aperture
        spread = 22 - f * 4
        # Top and bottom needle
        d.polygon([(cx, cy - spread - 3), (cx + 2, cy - spread), (cx, cy - spread + 3), (cx - 2, cy - spread)], fill=CYAN_HI, outline=INK)
        d.polygon([(cx, cy + spread - 3), (cx + 2, cy + spread), (cx, cy + spread + 3), (cx - 2, cy + spread)], fill=CYAN_HI, outline=INK)
        # Left and right needle
        d.polygon([(cx - spread, cy - 3), (cx - spread + 2, cy), (cx - spread, cy + 3), (cx - spread - 2, cy)], fill=PURPLE_HI, outline=INK)
        d.polygon([(cx + spread, cy - 3), (cx + spread + 2, cy), (cx + spread, cy + 3), (cx + spread - 2, cy)], fill=PURPLE_HI, outline=INK)

        # Gathering laser energy lines converging to eye
        for sx, sy in [(cx, cy - spread), (cx, cy + spread), (cx - spread, cy), (cx + spread, cy)]:
            d.line([(sx, sy), (cx, cy)], fill=WHITE if f >= 2 else CYAN_HI, width=1)

        # Central iris hyper-glow
        core_r = 3 + f * 2
        d.ellipse([cx - core_r, cy - core_r, cx + core_r, cy + core_r], fill=WHITE, outline=CYAN_HI)

        sheet.paste(add_ink_outline(f_im), (f * fw, 0))
    return sheet

def build_lens_fan(base):
    # 64x64, 4f @ 8fps: needle discharge fan tell, needles pulse outward
    fw, fh, n = 64, 64, 4
    sheet = Image.new("RGBA", (fw * n, fh), (0, 0, 0, 0))
    cx, cy = 32, 32
    for f in range(n):
        f_im = Image.new("RGBA", (fw, fh), (0, 0, 0, 0))
        f_im.paste(base, (0, 0), base)
        d = ImageDraw.Draw(f_im)

        # 4 needles flaring outward in 4 diagonal directions
        dist = 14 + f * 5
        for ang in [-0.75 * math.pi, -0.25 * math.pi, 0.25 * math.pi, 0.75 * math.pi]:
            nx = cx + int(math.cos(ang) * dist)
            ny = cy + int(math.sin(ang) * dist)
            d.polygon([(nx, ny - 3), (nx + 2, ny), (nx, ny + 3), (nx - 2, ny)], fill=CYAN_HI, outline=INK)
            f_im.putpixel((nx, ny), WHITE)
            # Energy trail behind needle
            tx = cx + int(math.cos(ang) * (dist - 4))
            ty = cy + int(math.sin(ang) * (dist - 4))
            d.line([(tx, ty), (nx, ny)], fill=PURPLE_HI, width=1)

        # Eye ring burst
        d.ellipse([cx - 5, cy - 5, cx + 5, cy + 5], outline=PURPLE_HI)
        f_im.putpixel((cx, cy), WHITE)

        sheet.paste(add_ink_outline(f_im), (f * fw, 0))
    return sheet

# -----------------------------------------------------------------------------
# 2. THE AMALGAM TENTACLE SUITE
# -----------------------------------------------------------------------------
def build_tentacle_idle(base):
    # 48x64, 4f @ 8fps: organic muscular writhing & pulsing suction cups
    fw, fh, n = 48, 64, 4
    sheet = Image.new("RGBA", (fw * n, fh), (0, 0, 0, 0))
    for f in range(n):
        f_im = Image.new("RGBA", (fw, fh), (0, 0, 0, 0))
        # Sinuous horizontal sway at the tip
        sway = int(math.sin(f * math.pi / 2) * 2)
        f_im.paste(base, (sway, 0), base)
        d = ImageDraw.Draw(f_im)

        # Bioluminescent cyan striation shimmer along spine
        for i in range(3):
            sy = 20 + i * 10
            sx = 24 + sway + (1 if f % 2 == 0 else -1)
            d.line([(sx - 2, sy), (sx + 2, sy)], fill=CYAN_HI, width=1)

        # Fleshy crater bubbling at base (y: 54..62)
        bubble_x = 18 + (f * 5) % 14
        d.ellipse([bubble_x, 56, bubble_x + 3, 59], fill=PURPLE_HI, outline=INK)

        sheet.paste(add_ink_outline(f_im), (f * fw, 0))
    return sheet

def build_tentacle_erupt(base):
    # 48x64, 6f @ 10fps: bursting from deck crater upward
    fw, fh, n = 48, 64, 6
    sheet = Image.new("RGBA", (fw * n, fh), (0, 0, 0, 0))
    for f in range(n):
        f_im = Image.new("RGBA", (fw, fh), (0, 0, 0, 0))
        d = ImageDraw.Draw(f_im)

        if f == 0:
            # Cracked floor fissure & swelling flesh mound
            d.ellipse([14, 50, 34, 62], fill=PURPLE_DK, outline=INK)
            d.line([(10, 58), (38, 58)], fill=INK, width=2)
            d.line([(16, 54), (32, 54)], fill=PURPLE_HI, width=1)
        elif f == 1:
            # Rupture burst & tip emerging
            crop_h = 24
            tip = base.crop((0, 0, fw, crop_h))
            f_im.paste(tip, (0, 64 - crop_h), tip)
            # Fluid splash droplets
            d.point([(12, 48), (36, 46), (24, 40)], fill=CYAN_HI)
        elif f == 2:
            # Rapid upward surge (half height)
            crop_h = 42
            mid = base.crop((0, 0, fw, crop_h))
            f_im.paste(mid, (0, 64 - crop_h), mid)
            # Splash arc
            d.arc([8, 48, 40, 62], 180, 360, fill=PURPLE_HI, width=2)
        else:
            # Full extension with settle recoil
            recoil = 2 if f == 3 else 0
            f_im.paste(base, (0, recoil), base)
            # Flesh collar at base
            d.ellipse([12, 54, 36, 62], fill=PURPLE_DK, outline=INK)
            d.line([(14, 57), (34, 57)], fill=CYAN_HI, width=1)

        sheet.paste(add_ink_outline(f_im), (f * fw, 0))
    return sheet

def build_tentacle_slam(base):
    # 48x80, 6f @ 10fps: overhead whip coil -> concussive deck slam
    fw, fh, n = 48, 80, 6
    sheet = Image.new("RGBA", (fw * n, fh), (0, 0, 0, 0))
    
    # Scale base tentacle nicely for 80px height
    base80 = process_base(f"{CROPS_DIR}/tentacle_master.png", target_h=72, frame_w=48, frame_h=80)

    for f in range(n):
        f_im = Image.new("RGBA", (fw, fh), (0, 0, 0, 0))
        d = ImageDraw.Draw(f_im)

        if f == 0:
            # Windup coil back (arched right)
            f_im.paste(base80, (4, -4), base80)
            d.line([(28, 12), (38, 16)], fill=CYAN_HI, width=2)
        elif f == 1:
            # Maximum tension coil overhead
            f_im.paste(base80, (6, -6), base80)
            d.line([(32, 10), (42, 14)], fill=WHITE, width=2)
        elif f == 2:
            # High speed downward strike motion blur
            f_im.paste(base80, (0, 4), base80)
            for y_blur in range(16, 64, 8):
                d.line([(20, y_blur), (26, y_blur + 10)], fill=PURPLE_HI, width=2)
        elif f == 3:
            # IMPACT: Deck slam concussive impact!
            f_im.paste(base80, (0, 6), base80)
            # Radial ground shockwave ring
            d.ellipse([4, 64, 44, 78], outline=WHITE, width=2)
            d.ellipse([6, 66, 42, 76], outline=CYAN_HI, width=1)
            # Fissure cracks
            d.line([(2, 72), (14, 70), (24, 74), (36, 69), (46, 73)], fill=INK, width=2)
            # Flying toxic slime particles
            for px, py in [(6, 58), (12, 50), (36, 52), (42, 60)]:
                d.rectangle([px, py, px + 2, py + 2], fill=PURPLE_HI, outline=INK)
        elif f == 4:
            # Shockwave dissipating, slime splatters settling
            f_im.paste(base80, (0, 4), base80)
            d.ellipse([2, 62, 46, 80], outline=CYAN_HI, width=1)
            d.line([(4, 72), (44, 72)], fill=INK, width=1)
        else:
            # Rest back on deck
            f_im.paste(base80, (0, 2), base80)

        sheet.paste(add_ink_outline(f_im), (f * fw, 0))
    return sheet

def main():
    print("Processing Lens and Tentacle base frames from master crops...")
    base_lens = process_base(f"{CROPS_DIR}/lens_master.png", target_h=56, frame_w=64, frame_h=64)
    base_tentacle = process_base(f"{CROPS_DIR}/tentacle_master.png", target_h=58, frame_w=48, frame_h=64)

    sheets_to_save = [
        # The Lens
        ("mutants/boss_lens_idle.png", build_lens_idle(base_lens), 64, 64, 6, [32, 32], 6, "Boss Lens Crystal Core Idle"),
        ("mutants/boss_lens_sweep.png", build_lens_sweep(base_lens), 64, 64, 4, [32, 32], 8, "Boss Lens Prismatic Sweep Flare"),
        ("mutants/boss_lens_fan.png", build_lens_fan(base_lens), 64, 64, 4, [32, 32], 8, "Boss Lens Crystal Needle Discharge"),

        # The Amalgam Tentacle Suite
        ("boss/tentacle.png", build_tentacle_idle(base_tentacle), 48, 64, 4, [24, 58], 8, "The Amalgam Writhing Tentacle"),
        ("boss/amalgam_tentacle_erupt.png", build_tentacle_erupt(base_tentacle), 48, 64, 6, [24, 58], 10, "The Amalgam Tentacle Crater Eruption"),
        ("boss/amalgam_tentacle_slam.png", build_tentacle_slam(base_tentacle), 48, 80, 6, [24, 72], 10, "The Amalgam Tentacle Overhead Slam"),
        ("vfx/tentacle_slam.png", build_tentacle_slam(base_tentacle), 48, 80, 6, [24, 72], 10, "The Amalgam Tentacle Ground Slam VFX"),
    ]

    with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
        manifest = json.load(f)

    sprites = manifest.setdefault("sprites", manifest)

    for rel_path, sheet_im, fw, fh, n, anchor, fps, name in sheets_to_save:
        full_path = os.path.join(ASSETS_DIR, rel_path)
        os.makedirs(os.path.dirname(full_path), exist_ok=True)
        # Ensure pure binary alpha
        sheet_im.save(full_path)
        print(f"Generated: {rel_path} ({sheet_im.size}, {n}f @ {fps}fps)")

        sprites[rel_path] = {
            "file": rel_path,
            "name": name,
            "frameW": fw,
            "frameH": fh,
            "frames": n,
            "anchor": anchor,
            "fps": fps
        }

    with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
    print("Manifest successfully updated with all Lens and Tentacle sheets!")

if __name__ == "__main__":
    main()
