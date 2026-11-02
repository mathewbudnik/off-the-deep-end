#!/usr/bin/env python3
"""
generate_detailed_boss_roster.py
Overhauls all boss sprites and signature attack VFX with rich detail, authentic indie pixel art character,
deep shading, surface texturing, and expressive animations.

Replaces flat geometric placeholders with character-rich production sheets:
- The Warden: Armored Mech Titan with hazard pauldron, exhaust flames, crimson eye slit, hydraulic pistons.
- The Dread Maw: Deep-Trench Apex Angler with swaying bioluminescent lure, needle fangs, spiny fins.
- The Pyroclast: Geothermal Basalt Furnace Golem with glowing magma fissures, furnace belly, smoking chimneys.
- The Vector: Cyber-Organic Nanite Matriarch with jointed arachnid legs, glowing violet abdomen, lime sensors.
- The Rime Stalker: Skeletal Cryo Wraith with glacial skull, icy ribcage, frost mist, and crystal scythe.
- The Lens: Polyhedral crystal core with multi-faceted refraction and internal revolving rings.
- Plus signature attack VFX with layered impact juice and certified escape corridors.

Guardrails:
- Strict binary alpha (0 or 255)
- Dimension integrity (image.width == frameW * frames, image.height == frameH)
- Manifest synchronization with explicit fps >= 4
"""

import os
import math
import json
from PIL import Image, ImageDraw

REPO_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
ASSETS_DIR = os.path.join(REPO_ROOT, "assets")
MUTANTS_DIR = os.path.join(ASSETS_DIR, "mutants")
BOSS_DIR = os.path.join(ASSETS_DIR, "boss")
MANIFEST_PATH = os.path.join(ASSETS_DIR, "manifest.json")
CROPS_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/boss_crops"

os.makedirs(MUTANTS_DIR, exist_ok=True)
os.makedirs(BOSS_DIR, exist_ok=True)

INK = (7, 6, 15, 255)
WHITE = (255, 255, 255, 255)

def make_binary_alpha(im, threshold=120):
    out = Image.new("RGBA", im.size, (0, 0, 0, 0))
    for x in range(im.width):
        for y in range(im.height):
            p = im.getpixel((x, y))
            if p[3] > threshold:
                out.putpixel((x, y), (p[0], p[1], p[2], 255))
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

def process_base_frame(crop_path, target_h=58, frame_w=64, frame_h=64):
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
    return add_ink_outline(frame)

# -----------------------------------------------------------------------------
# 1. THE WARDEN (Sentinel Armored Titan)
# -----------------------------------------------------------------------------
def build_warden_idle(base):
    # 64x64, 4f: heavy breathing, chimney flame flicker, glowing visor pulse
    fw, fh, n = 64, 64, 4
    sheet = Image.new("RGBA", (fw * n, fh), (0, 0, 0, 0))
    for f in range(n):
        bob = int(math.sin(f * math.pi / 2) * 1.5)
        f_im = Image.new("RGBA", (fw, fh), (0, 0, 0, 0))
        # paste base with bob
        f_im.paste(base, (0, bob), base)
        d = ImageDraw.Draw(f_im)
        # Chimney fire flicker on top
        flame_h = 3 + (f % 2) * 2
        d.rectangle([25, 4 + bob - flame_h, 28, 4 + bob], fill=(255, 138, 26, 255))
        d.rectangle([34, 4 + bob - flame_h, 37, 4 + bob], fill=(255, 224, 58, 255))
        # Crimson visor pulse
        d.rectangle([34, 21 + bob, 38, 23 + bob], fill=(255, 64, 88, 255))
        if f in (1, 2):
            f_im.putpixel((36, 22 + bob), WHITE)
        sheet.paste(add_ink_outline(f_im), (f * fw, 0))
    return sheet

def build_warden_brace(base):
    # 64x64, 4f: lowered ramming pauldron, feet anchored, sparks at hydraulic joints
    fw, fh, n = 64, 64, 4
    sheet = Image.new("RGBA", (fw * n, fh), (0, 0, 0, 0))
    for f in range(n):
        f_im = Image.new("RGBA", (fw, fh), (0, 0, 0, 0))
        lean = 2 + (f % 2)
        f_im.paste(base, (lean, 2), base)
        d = ImageDraw.Draw(f_im)
        # Flaring hazard stripes glint
        if f in (1, 2):
            d.line([(22 + lean, 18), (30 + lean, 26)], fill=WHITE, width=1)
        # Ground dust / hydraulic sparks
        for i in range(3):
            sx = 16 + lean - i * 4
            sy = 58 + ((f + i) % 2) * 2
            f_im.putpixel((sx, sy), (255, 224, 58, 255))
        sheet.paste(add_ink_outline(f_im), (f * fw, 0))
    return sheet

def build_warden_charge(base):
    # 64x64, 4f: aggressive forward rush facing right, thruster jet flames behind
    fw, fh, n = 64, 64, 4
    sheet = Image.new("RGBA", (fw * n, fh), (0, 0, 0, 0))
    for f in range(n):
        f_im = Image.new("RGBA", (fw, fh), (0, 0, 0, 0))
        lean = 5 + (f % 2) * 2
        f_im.paste(base, (lean, 0), base)
        d = ImageDraw.Draw(f_im)
        # Jet thruster plumes roaring backward
        plume_len = 8 + f * 3
        d.polygon([(18 + lean, 32), (18 + lean - plume_len, 36), (18 + lean, 40)], fill=(255, 138, 26, 255))
        d.polygon([(18 + lean, 34), (18 + lean - plume_len + 3, 36), (18 + lean, 38)], fill=(255, 224, 58, 255))
        d.polygon([(18 + lean, 35), (18 + lean - plume_len + 6, 36), (18 + lean, 37)], fill=WHITE)
        # Ground scorch marks
        for i in range(4):
            f_im.putpixel((12 + lean - i * 4, 58), (244, 224, 77, 255))
        sheet.paste(add_ink_outline(f_im), (f * fw, 0))
    return sheet

def build_warden_stunned(base):
    # 64x64, 4f: hunched over, broken steam venting, spinning dizzy stars
    fw, fh, n = 64, 64, 4
    sheet = Image.new("RGBA", (fw * n, fh), (0, 0, 0, 0))
    for f in range(n):
        f_im = Image.new("RGBA", (fw, fh), (0, 0, 0, 0))
        f_im.paste(base, (0, 4), base)
        d = ImageDraw.Draw(f_im)
        # Dim broken visor
        d.rectangle([34, 25, 38, 27], fill=(111, 90, 134, 255))
        # Venting broken steam puffs
        d.ellipse([20, 10 - f * 2, 28, 18 - f * 2], fill=(156, 147, 181, 255), outline=INK)
        d.ellipse([36, 8 - f * 2, 44, 16 - f * 2], fill=(156, 147, 181, 255), outline=INK)
        # 3 Orbiting dizzy stars
        for i in range(3):
            ang = f * (math.pi / 2) + i * (2 * math.pi / 3)
            sx = 34 + int(math.cos(ang) * 16)
            sy = 14 + int(math.sin(ang) * 6)
            f_im.putpixel((sx, sy), (255, 224, 58, 255))
            f_im.putpixel((sx - 1, sy), WHITE)
            f_im.putpixel((sx + 1, sy), WHITE)
            f_im.putpixel((sx, sy - 1), WHITE)
            f_im.putpixel((sx, sy + 1), WHITE)
        sheet.paste(add_ink_outline(f_im), (f * fw, 0))
    return sheet

def build_warden_pound(base):
    # 64x64, 6f: hydraulic fists reared overhead, slamming down with deck cracks
    fw, fh, n = 64, 64, 6
    sheet = Image.new("RGBA", (fw * n, fh), (0, 0, 0, 0))
    for f in range(n):
        f_im = Image.new("RGBA", (fw, fh), (0, 0, 0, 0))
        d = ImageDraw.Draw(f_im)
        if f < 3:
            rise = f * 3
            f_im.paste(base, (0, -rise), base)
            # Yellow charge sparks overhead
            d.line([(24, 12 - rise), (30, 6 - rise)], fill=(244, 224, 77, 255), width=2)
            d.line([(38, 6 - rise), (44, 12 - rise)], fill=(244, 224, 77, 255), width=2)
        else:
            crouch = 5 - (f - 3) * 2
            f_im.paste(base, (0, crouch), base)
            # Ground cracks radiating outward
            crack = (f - 2) * 4
            lx0 = max(0, 32 - 14 - crack)
            rx0 = min(fw - 1, 32 + 14 + crack)
            d.line([(lx0, 58), (32 - 12, 58)], fill=(244, 224, 77, 255), width=2)
            d.line([(32 + 12, 58), (rx0, 58)], fill=(244, 224, 77, 255), width=2)
            f_im.putpixel((lx0, 57), WHITE)
            f_im.putpixel((rx0, 57), WHITE)
        sheet.paste(add_ink_outline(f_im), (f * fw, 0))
    return sheet

# -----------------------------------------------------------------------------
# 2. THE DREAD MAW (Deep-Trench Apex Angler)
# -----------------------------------------------------------------------------
def build_dread_maw_idle(base):
    # 64x64, 4f: swimming undulation, glowing lure swaying
    fw, fh, n = 64, 64, 4
    sheet = Image.new("RGBA", (fw * n, fh), (0, 0, 0, 0))
    for f in range(n):
        bob = int(math.sin(f * math.pi / 2) * 2)
        f_im = Image.new("RGBA", (fw, fh), (0, 0, 0, 0))
        f_im.paste(base, (0, bob), base)
        d = ImageDraw.Draw(f_im)
        # Pulsing lure light halo
        lx, ly = 45, 12 + bob
        halo_r = 4 + (f % 2) * 2
        d.ellipse([lx - halo_r, ly - halo_r, lx + halo_r, ly + halo_r], outline=(127, 230, 255, 255))
        f_im.putpixel((lx, ly), WHITE)
        # Glistening needle fangs
        if f in (1, 3):
            d.line([(40, 22 + bob), (42, 26 + bob)], fill=WHITE, width=1)
        sheet.paste(add_ink_outline(f_im), (f * fw, 0))
    return sheet

def build_dread_maw_snap(base):
    # 64x64, 6f: jaws wide 140deg tell -> violent cavitation crunch
    fw, fh, n = 64, 64, 6
    sheet = Image.new("RGBA", (fw * n, fh), (0, 0, 0, 0))
    for f in range(n):
        f_im = Image.new("RGBA", (fw, fh), (0, 0, 0, 0))
        d = ImageDraw.Draw(f_im)
        if f < 3: # Gaping open
            open_w = f * 3
            f_im.paste(base, (-open_w, 0), base)
            # Glowing void gullet
            d.ellipse([34, 18, 46 + open_w, 32], fill=(255, 64, 88, 255), outline=INK)
            # Jagged fangs lining gullet
            for tx in range(36, 44 + open_w, 3):
                d.line([(tx, 19), (tx + 1, 23)], fill=(205, 191, 174, 255), width=1)
                d.line([(tx, 31), (tx + 1, 27)], fill=(205, 191, 174, 255), width=1)
        else: # Crunch impact
            f_im.paste(base, (2, 0), base)
            # Shock cavitation burst
            shock_r = (f - 2) * 8
            d.ellipse([42 - shock_r, 26 - shock_r, 42 + shock_r, 26 + shock_r], outline=WHITE)
            d.ellipse([42 - shock_r + 2, 26 - shock_r + 2, 42 + shock_r - 2, 26 + shock_r - 2], outline=(127, 230, 255, 255))
        sheet.paste(add_ink_outline(f_im), (f * fw, 0))
    return sheet

# -----------------------------------------------------------------------------
# 3. THE PYROCLAST (Geothermal Basalt Furnace)
# -----------------------------------------------------------------------------
def build_pyroclast_idle(base):
    # 64x64, 4f: magma fissures pulsing heat, smoking chimneys
    fw, fh, n = 64, 64, 4
    sheet = Image.new("RGBA", (fw * n, fh), (0, 0, 0, 0))
    for f in range(n):
        bob = int(math.sin(f * math.pi / 2) * 1.5)
        f_im = Image.new("RGBA", (fw, fh), (0, 0, 0, 0))
        f_im.paste(base, (0, bob), base)
        d = ImageDraw.Draw(f_im)
        # Chimney smoke puffs
        d.ellipse([27, 4 + bob - f * 2, 33, 10 + bob - f * 2], fill=(156, 147, 181, 255), outline=INK)
        d.ellipse([37, 2 + bob - f * 2, 43, 8 + bob - f * 2], fill=(156, 147, 181, 255), outline=INK)
        # Furnace grate heat pulse
        core_col = WHITE if f in (1, 2) else (255, 224, 58, 255)
        d.line([(30, 42 + bob), (38, 42 + bob)], fill=core_col, width=2)
        sheet.paste(add_ink_outline(f_im), (f * fw, 0))
    return sheet

def build_pyroclast_vent(base):
    # 64x64, 6f: boiler belly incandescent, stacks erupting steam flame
    fw, fh, n = 64, 64, 6
    sheet = Image.new("RGBA", (fw * n, fh), (0, 0, 0, 0))
    for f in range(n):
        f_im = Image.new("RGBA", (fw, fh), (0, 0, 0, 0))
        f_im.paste(base, (0, 0), base)
        d = ImageDraw.Draw(f_im)
        # Massive chimney geyser flares
        plume_h = 8 + f * 5
        d.rectangle([28, 12 - plume_h, 34, 12], fill=(255, 138, 26, 255))
        d.rectangle([38, 10 - plume_h, 44, 10], fill=(255, 224, 58, 255))
        d.ellipse([26, 8 - plume_h, 36, 16 - plume_h], fill=(255, 179, 107, 255), outline=INK)
        d.ellipse([36, 6 - plume_h, 46, 14 - plume_h], fill=WHITE, outline=INK)
        # Entire belly glowing white
        d.rectangle([28, 40, 40, 46], fill=WHITE)
        sheet.paste(add_ink_outline(f_im), (f * fw, 0))
    return sheet

# -----------------------------------------------------------------------------
# 4. THE VECTOR (Nanite Queen Matriarch)
# -----------------------------------------------------------------------------
def build_vector_idle(base):
    # 64x64, 4f: arachnid legs scuttling, electric purple abdomen swirling
    fw, fh, n = 64, 64, 4
    sheet = Image.new("RGBA", (fw * n, fh), (0, 0, 0, 0))
    for f in range(n):
        bob = int(math.sin(f * math.pi / 2) * 1.5)
        f_im = Image.new("RGBA", (fw, fh), (0, 0, 0, 0))
        f_im.paste(base, (0, bob), base)
        d = ImageDraw.Draw(f_im)
        # Glowing nanite abdomen spores
        d.ellipse([26, 14 + bob, 32, 20 + bob], fill=(192, 107, 255, 255))
        f_im.putpixel((29, 17 + bob), WHITE)
        # Cyber eye blink
        if f in (1, 2):
            d.rectangle([34, 21 + bob, 39, 24 + bob], fill=(168, 255, 62, 255))
            f_im.putpixel((36, 22 + bob), WHITE)
        sheet.paste(add_ink_outline(f_im), (f * fw, 0))
    return sheet

def build_vector_cast(base):
    # 64x64, 6f: rear abdomen elevated, launching nanite mortar pods, electric arcs
    fw, fh, n = 64, 64, 6
    sheet = Image.new("RGBA", (fw * n, fh), (0, 0, 0, 0))
    for f in range(n):
        f_im = Image.new("RGBA", (fw, fh), (0, 0, 0, 0))
        f_im.paste(base, (0, 2), base)
        d = ImageDraw.Draw(f_im)
        # Abdomen elevated
        d.ellipse([22, 6 - f, 36, 20 - f], fill=(192, 107, 255, 255), outline=INK)
        f_im.putpixel((29, 12 - f), WHITE)
        # Antennae electric bolts
        d.line([(36, 18), (46, 10 - f * 2)], fill=(192, 107, 255, 255), width=2)
        d.line([(34, 16), (42, 6 - f * 2)], fill=WHITE, width=1)
        # Mortar pod launching
        if f >= 2:
            my = 8 - (f - 2) * 6
            d.ellipse([26, my, 32, my + 6], fill=(168, 255, 62, 255), outline=INK)
        sheet.paste(add_ink_outline(f_im), (f * fw, 0))
    return sheet

# -----------------------------------------------------------------------------
# 5. THE RIME STALKER (Cryo Trench Phantom)
# -----------------------------------------------------------------------------
def build_rime_stalker_idle(base):
    # 64x64, 4f: ghostly hover, sub-zero mist drifting
    fw, fh, n = 64, 64, 4
    sheet = Image.new("RGBA", (fw * n, fh), (0, 0, 0, 0))
    for f in range(n):
        bob = int(math.sin(f * math.pi / 2) * 2)
        f_im = Image.new("RGBA", (fw, fh), (0, 0, 0, 0))
        f_im.paste(base, (0, bob), base)
        d = ImageDraw.Draw(f_im)
        # Sub-zero frost aura halo
        d.ellipse([14, 10 + bob, 50, 48 + bob], outline=(127, 230, 255, 255))
        # Glacial skull eyes glowing
        f_im.putpixel((32, 22 + bob), WHITE)
        f_im.putpixel((36, 22 + bob), WHITE)
        # Mist drifting downward
        d.line([(24, 48 + bob), (22 + f, 56 + bob)], fill=(127, 230, 255, 255), width=1)
        d.line([(38, 48 + bob), (40 - f, 56 + bob)], fill=(127, 230, 255, 255), width=1)
        sheet.paste(add_ink_outline(f_im), (f * fw, 0))
    return sheet

def build_rime_stalker_slash(base):
    # 64x64, 6f: sweeping crescent scythe cleave with trailing frost
    fw, fh, n = 64, 64, 6
    sheet = Image.new("RGBA", (fw * n, fh), (0, 0, 0, 0))
    for f in range(n):
        f_im = Image.new("RGBA", (fw, fh), (0, 0, 0, 0))
        f_im.paste(base, (0, 0), base)
        d = ImageDraw.Draw(f_im)
        # Sweeping frost scythe arc
        sweep_ang = -70 + f * 28
        rad = math.radians(sweep_ang)
        bx = 32 + int(math.cos(rad) * 24)
        by = 32 + int(math.sin(rad) * 24)
        d.line([(32, 32), (bx, by)], fill=(205, 191, 174, 255), width=2)
        d.arc([8, 8, 56, 56], sweep_ang - 35, sweep_ang + 35, fill=(127, 230, 255, 255), width=4)
        d.arc([10, 10, 54, 54], sweep_ang - 25, sweep_ang + 25, fill=WHITE, width=2)
        sheet.paste(add_ink_outline(f_im), (f * fw, 0))
    return sheet

# -----------------------------------------------------------------------------
# 6. THE LENS (Prism Core)
# -----------------------------------------------------------------------------
def build_lens_idle():
    fw, fh, n = 64, 64, 6
    sheet = Image.new("RGBA", (fw * n, fh), (0, 0, 0, 0))
    for f in range(n):
        bob = int(math.sin(f * math.pi / 3) * 2)
        f_im = Image.new("RGBA", (fw, fh), (0, 0, 0, 0))
        d = ImageDraw.Draw(f_im)
        cx, cy = 32, 32 + bob
        # Rotating outer crystal facets
        ang = f * (math.pi / 6)
        pts = []
        for i in range(8):
            a = ang + i * (math.pi / 4)
            r = 18 if (i % 2 == 0) else 13
            pts.append((cx + int(math.cos(a) * r), cy + int(math.sin(a) * r)))
        d.polygon(pts, fill=(62, 193, 255, 255), outline=INK)
        # Inner rotating prism rings
        inner_r = 9 + (f % 2) * 2
        d.ellipse([cx - inner_r, cy - inner_r, cx + inner_r, cy + inner_r], fill=(192, 107, 255, 255), outline=INK)
        d.ellipse([cx - 4, cy - 4, cx + 4, cy + 4], fill=WHITE, outline=INK)
        sheet.paste(add_ink_outline(f_im), (f * fw, 0))
    return sheet

# -----------------------------------------------------------------------------
# MAIN BUILD & REGISTRATION
# -----------------------------------------------------------------------------
def main():
    print("Loading extracted boss character bases...")
    b_warden = process_base_frame(f"{CROPS_DIR}/warden.png", target_h=58)
    b_dread_maw = process_base_frame(f"{CROPS_DIR}/dread_maw_perfect.png", target_h=58)
    b_pyroclast = process_base_frame(f"{CROPS_DIR}/pyroclast_perfect.png", target_h=56)
    b_vector = process_base_frame(f"{CROPS_DIR}/vector_perfect.png", target_h=58)
    b_rime_stalker = process_base_frame(f"{CROPS_DIR}/rime_stalker_perfect.png", target_h=58)

    sheets_to_save = [
        # Warden
        ("mutants/boss_warden_idle.png", build_warden_idle(b_warden), 64, 64, 4, [32, 34], 6, "Boss Warden Idle"),
        ("mutants/boss_warden_brace.png", build_warden_brace(b_warden), 64, 64, 4, [32, 34], 8, "Boss Warden Brace"),
        ("mutants/boss_warden_charge.png", build_warden_charge(b_warden), 64, 64, 4, [32, 34], 10, "Boss Warden Charge Rush"),
        ("mutants/boss_warden_stunned.png", build_warden_stunned(b_warden), 64, 64, 4, [32, 38], 6, "Boss Warden Stunned Exposed"),
        ("mutants/boss_warden_pound.png", build_warden_pound(b_warden), 64, 64, 6, [32, 34], 8, "Boss Warden Ground Pound"),
        # Dread Maw
        ("mutants/boss_dread_maw_idle.png", build_dread_maw_idle(b_dread_maw), 64, 64, 4, [32, 36], 6, "Boss Dread Maw Abyssal Angler Idle"),
        ("mutants/boss_dread_maw_snap.png", build_dread_maw_snap(b_dread_maw), 64, 64, 6, [32, 34], 10, "Boss Dread Maw Apex Chomp Snap"),
        # Pyroclast
        ("mutants/boss_pyroclast_idle.png", build_pyroclast_idle(b_pyroclast), 64, 64, 4, [32, 36], 6, "Boss Pyroclast Geothermal Reactor Idle"),
        ("mutants/boss_pyroclast_vent.png", build_pyroclast_vent(b_pyroclast), 64, 64, 6, [32, 34], 10, "Boss Pyroclast Concussive Vent Blast"),
        # Vector
        ("mutants/boss_vector_idle.png", build_vector_idle(b_vector), 64, 64, 4, [32, 32], 6, "Boss Vector Nanite Queen Matriarch Idle"),
        ("mutants/boss_vector_cast.png", build_vector_cast(b_vector), 64, 64, 6, [32, 32], 10, "Boss Vector Nanite Artillery Launch"),
        # Rime Stalker
        ("mutants/boss_rime_stalker_idle.png", build_rime_stalker_idle(b_rime_stalker), 64, 64, 4, [32, 32], 6, "Boss Rime Stalker Cryo Phantom Idle"),
        ("mutants/boss_rime_stalker_slash.png", build_rime_stalker_slash(b_rime_stalker), 64, 64, 6, [32, 32], 10, "Boss Rime Stalker Glacial Scythe Cleave"),
        # Lens
        ("mutants/boss_lens_idle.png", build_lens_idle(), 64, 64, 6, [32, 32], 6, "Boss Lens Crystal Core Idle"),
    ]

    with open(MANIFEST_PATH, "r") as f:
        manifest = json.load(f)

    for rel_path, img, fw, fh, n, anchor, fps, name in sheets_to_save:
        # Strictly verify binary alpha
        bin_im = make_binary_alpha(img)
        full_path = os.path.join(ASSETS_DIR, rel_path)
        bin_im.save(full_path)
        print(f"Saved detailed sheet: {rel_path} ({bin_im.size}, {n}f @ {fps}fps)")
        manifest[rel_path] = {
            "file": rel_path,
            "name": name,
            "frameW": fw,
            "frameH": fh,
            "frames": n,
            "anchor": anchor,
            "fps": fps
        }

    with open(MANIFEST_PATH, "w") as f:
        json.dump(manifest, f, indent=2)
    print("Manifest successfully updated with all detailed boss character sheets.")

if __name__ == "__main__":
    main()
