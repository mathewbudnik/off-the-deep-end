#!/usr/bin/env python3
"""
tools/craft_grand_boss_attacks.py
Crafts bespoke, production-grade, authentically grand pixel art sprite sheets
for boss signature attacks in Daily Lab (specifically The Amalgam & The Warden),
fulfilling the boss attack overhaul:

1. boss/amalgam_sweep_arm.png       (64x512, 4f @ 10 fps, anchor [32, 496]) - Colossal 240-unit leviathan tentacle scythe
2. vfx/tentacle_slam.png            (80x260, 6f @ 10 fps, anchor [40, 248]) - Full 120-unit overhead tentacle crush impact
3. boss/tentacle.png                (64x128, 4f @ 8 fps,  anchor [32, 118]) - Towering 55-unit writhing tentacle stalk
4. boss/amalgam_tentacle_erupt.png  (64x128, 6f @ 10 fps, anchor [32, 118]) - Cataclysmic deck rupture & eruption column
5. boss/tell_cracked_ring.png       (64x64,  6f @ 8 fps,  anchor [32, 32])  - Grand 32-unit fractured floor fissure tell
6. boss/fx_warden_shield_bash.png   (160x96, 6f @ 12 fps, anchor [80, 88])  - Grand 120° kinetic shield bash swipe arc
7. boss/fx_warden_ground_pound.png  (160x160, 6f @ 10 fps, anchor [80, 80]) - Grand seismic shockwave ground pound

Strict Art Guardrails:
- Locked 24-color Cassette-Futurist palette
- 100% Binary Alpha (0 or 255 only, zero anti-aliased edge bleeding)
- 1px comic ink outline (#07060F)
- Validated via tools/verify_art_guardrails.py
"""

import os
import math
import json
from PIL import Image, ImageDraw

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.dirname(SCRIPT_DIR)
ASSETS_DIR = os.path.join(REPO_ROOT, "assets")
BOSS_DIR = os.path.join(ASSETS_DIR, "boss")
VFX_DIR = os.path.join(ASSETS_DIR, "vfx")
MANIFEST_PATH = os.path.join(ASSETS_DIR, "manifest.json")

os.makedirs(BOSS_DIR, exist_ok=True)
os.makedirs(VFX_DIR, exist_ok=True)

# Strict Cassette-Futurist Palette Tokens
PAL = {
    "ink": (7, 6, 15, 255),             # #07060F near-black comic outline
    "white": (255, 255, 255, 255),       # #FFFFFF pure white kinetic flash
    "abyss": (11, 10, 31, 255),         # #0B0A1F deepest shadow
    "deep": (21, 19, 58, 255),          # #15133A deep navy/violet shadow
    "plate": (35, 32, 85, 255),         # #232055 dark armor plate
    "edge": (47, 43, 107, 255),         # #2F2B6B armor midtone
    "sheen": (58, 76, 143, 255),        # #3A4C8F armor highlight
    "danger": (244, 224, 77, 255),      # #F4E04D danger yellow
    "crit": (255, 224, 58, 255),        # #FFE03A kinetic spark yellow
    "siren": (255, 64, 88, 255),        # #FF4058 siren red
    "water": (159, 232, 255, 255),      # #9FE8FF pale water cavitation froth
    "cryo": (127, 230, 255, 255),       # #7FE6FF cryo aqua wake
    "mint": (124, 245, 208, 255),       # #7CF5D0 bio-energy mint
    "mint_dark": (63, 201, 164, 255),   # #3FC9A4 bio-energy dark mint
    "peach": (255, 181, 154, 255),      # #FFB59A warm hope peach
    "orange": (255, 179, 107, 255),     # #FFB36B hope orange
    
    # Amalgam Royal Violet & Plum Tones
    "v_bright": (133, 38, 254, 255),    # #8526FE bright royal violet
    "v_mid": (105, 57, 164, 255),       # #6939A4 royal violet midtone
    "v_dark": (77, 63, 99, 255),        # #4D3F63 deep plum shadow (mutant[1])
    "v_deep": (30, 14, 43, 255),        # #1E0E2B near-black abyss plum
    "v_glow": (192, 107, 255, 255),     # #C06BFF nanite/glow violet
    "v_light": (185, 164, 255, 255),    # #B9A4FF lilac highlight (hero.tank)
    "plum": (111, 90, 134, 255),        # #6F5A86 mutant[0] plum
    "bone": (205, 191, 174, 255),       # #CDBFAE mutant[3] bone ivory
    "bone_hi": (244, 241, 232, 255),    # #F4F1E8 bone highlight (loot.common)
    "flesh": (176, 143, 138, 255),      # #B08F8A mutant[4] flesh
    "slate": (94, 107, 138, 255),       # #5E6B8A mutant[2] slate
    "steel": (156, 147, 181, 255),      # #9C93B5 mutant[5] steel lilac
    "trans": (0, 0, 0, 0)
}

def clean_binary_alpha(img):
    """Enforce strictly binary alpha: 0 or 255."""
    pixels = img.load()
    w, h = img.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = pixels[x, y]
            if a < 128:
                pixels[x, y] = (0, 0, 0, 0)
            else:
                pixels[x, y] = (r, g, b, 255)

# =========================================================================
# 1. BOSS: amalgam_sweep_arm.png (64x512, 4f @ 10 fps, anchor [32, 496])
# =========================================================================
def craft_amalgam_sweep_arm():
    """
    Colossal leviathan tentacle arm spanning the entire 240-unit sweep radius!
    480 art pixels from root (496) to tip (16) * SPRITE_K (0.5) = 240 world units.
    Width: 64 px (32 world units wide) with wicked bone scythes and cavitation wake.
    """
    fw, fh, n = 64, 512, 4
    sheet = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    
    for f in range(n):
        ox = f * fw
        img = Image.new("RGBA", (fw, fh), PAL["trans"])
        d = ImageDraw.Draw(img)
        phase = (f / n) * math.pi * 2
        
        # Build spine from root (y=496) up to tip (y=16) - 480px total span
        pts = []
        for y in range(16, 498):
            dist_from_base = 496 - y
            k = dist_from_base / 480.0  # 0.0 at base -> 1.0 at tip
            
            # Complex double-harmonic whip undulation
            wave1 = math.sin(dist_from_base * 0.018 + phase) * (k * 14.0)
            wave2 = math.cos(dist_from_base * 0.035 - phase) * (k * 6.0)
            # Scythe forward arc curvature towards +X (cutting edge)
            scythe_curve = math.sin(k * math.pi * 0.9) * 11.0
            cx = 32.0 + wave1 + wave2 + scythe_curve
            
            # Muscular width tapers: 48px at base -> 6px at tip
            # Base flare for heavy muscular root
            if k < 0.15:
                hw = 24.0 - k * 30.0  # 24px half-width at root = 48px wide!
            else:
                hw = 20.0 * (1.0 - k * 0.82)  # down to ~3.6px half-width at tip
            
            pts.append((y, cx, hw, k))

        # 1. Draw Under-Tentacle Shadow & Cavitation Plume (-X edge)
        for y, cx, hw, k in pts:
            if y % 8 == (f * 2) % 8 and k > 0.1 and k < 0.95:
                bx = int(cx - hw - 3)
                d.point((bx, y), fill=PAL["water"])
                if y % 16 == 0:
                    d.point((bx - 2, y + 1), fill=PAL["white"])
                    d.point((bx - 1, y), fill=PAL["cryo"])

        # 2. Draw Main Tentacle Muscular Body
        for y, cx, hw, k in pts:
            x0 = int(cx - hw)
            x1 = int(cx + hw)
            
            # Deep abyss plum shadow base
            d.line([(x0, y), (x1, y)], fill=PAL["v_deep"])
            # Midtone royal plum muscle fibers
            d.line([(x0 + 1, y), (x1 - 1, y)], fill=PAL["v_dark"])
            d.line([(x0 + 3, y), (x1 - 3, y)], fill=PAL["v_mid"])
            
            # Dorsal chitin armor ridge along +X side (cutting edge)
            ridge_w = max(1, int(hw * 0.45))
            d.line([(int(cx), y), (int(cx + ridge_w), y)], fill=PAL["plum"])
            
            # Central bioluminescent pulsating vein
            vein_pulse = (math.sin(dist_from_base * 0.05 - phase * 2) + 1.0) * 0.5
            if vein_pulse > 0.35:
                d.line([(int(cx - 1), y), (int(cx + 1), y)], fill=PAL["v_bright"])
                if vein_pulse > 0.7:
                    d.point((int(cx), y), fill=PAL["v_glow"])
                    if vein_pulse > 0.9 and y % 4 == 0:
                        d.point((int(cx), y), fill=PAL["white"])

            # 1px comic ink outer bounds
            d.point((x0 - 1, y), fill=PAL["ink"])
            d.point((x1 + 1, y), fill=PAL["ink"])

        # 3. Leading Strike Edge (+X): Giant Calcified Bone Scythe Spines
        # Recurved ivory thorns pointing upward/forward along the cutting arc
        for y, cx, hw, k in pts:
            if y % 28 == ((f * 7) % 28) and 35 < y < 460:
                sx = int(cx + hw)
                thorn_len = int(7 + (1.0 - k) * 6)  # 7 to 13px long!
                # Draw triangular ivory bone blade
                d.polygon([
                    (sx - 1, y + 2),
                    (sx + thorn_len, y - 4),
                    (sx - 1, y - 4)
                ], fill=PAL["bone"])
                # Sharp highlight along spine edge
                d.line([(sx - 1, y + 2), (sx + thorn_len, y - 4)], fill=PAL["bone_hi"])
                d.point((sx + thorn_len, y - 4), fill=PAL["white"])
                # Ink outline around thorn
                d.line([(sx, y + 3), (sx + thorn_len + 1, y - 4)], fill=PAL["ink"])
                d.line([(sx + thorn_len + 1, y - 4), (sx, y - 5)], fill=PAL["ink"])

        # 4. Trailing Underside Edge (-X): Gaping Suction Cup Orifices
        for y, cx, hw, k in pts:
            if y % 22 == ((f * 5 + 11) % 22) and 45 < y < 475:
                sx = int(cx - hw)
                cup_r = max(2, int(4 * (1.0 - k * 0.5)))
                # Sucker rim: deep plum cavity with fleshy pink rim
                d.rectangle([sx - cup_r, y - cup_r, sx + 1, y + cup_r], fill=PAL["ink"])
                d.rectangle([sx - cup_r + 1, y - cup_r + 1, sx, y + cup_r - 1], fill=PAL["v_deep"])
                d.point((sx - 1, y), fill=PAL["flesh"])
                d.point((sx - cup_r + 1, y - 1), fill=PAL["siren"])
                # Sucker cavitation spray jet
                if y % 44 == 0:
                    d.line([(sx - cup_r - 1, y), (sx - cup_r - 5, y + 1)], fill=PAL["water"])
                    d.point((sx - cup_r - 6, y + 1), fill=PAL["white"])

        # 5. Colossal Root Collar at y=480..508 (anchoring into the boss body)
        # Heavy riveted industrial chitin cuffs
        d.rectangle([6, 480, 58, 506], fill=PAL["ink"])
        d.rectangle([8, 482, 56, 504], fill=PAL["plate"])
        d.rectangle([12, 484, 52, 502], fill=PAL["edge"])
        d.rectangle([16, 488, 48, 498], fill=PAL["sheen"])
        # Iron collar rivets
        for rx in [12, 22, 32, 42, 52]:
            d.rectangle([rx - 1, 491, rx + 1, 493], fill=PAL["crit"])
            d.point((rx, 492), fill=PAL["white"])
            d.point((rx - 1, 491), fill=PAL["ink"])

        # 6. Wicked Obsidian / Bone Scythe Tip at y=16
        tip_x = int(pts[0][1])
        d.polygon([(tip_x - 3, 24), (tip_x, 14), (tip_x + 3, 24)], fill=PAL["bone"])
        d.line([(tip_x, 14), (tip_x + 3, 24)], fill=PAL["bone_hi"])
        d.point((tip_x, 14), fill=PAL["white"])
        d.line([(tip_x - 4, 25), (tip_x, 13)], fill=PAL["ink"])
        d.line([(tip_x, 13), (tip_x + 4, 25)], fill=PAL["ink"])

        sheet.paste(img, (ox, 0))

    clean_binary_alpha(sheet)
    out_path = os.path.join(BOSS_DIR, "amalgam_sweep_arm.png")
    sheet.save(out_path)
    print(f"Crafted Grand {out_path} ({sheet.size[0]}x{sheet.size[1]})")

# =========================================================================
# 2. VFX: tentacle_slam.png (80x260, 6f @ 10 fps, anchor [40, 248])
# =========================================================================
def craft_tentacle_slam():
    """
    Colossal tentacle slam covering the full 120-unit strike corridor!
    240 art pixels from root (248) to tip (8) * SPRITE_K (0.5) = 120 world units.
    Width: 80 px (40 world units wide) with devastating impact shockwave!
    """
    fw, fh, n = 80, 260, 6
    sheet = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    cx, root_y = 40, 248

    for f in range(n):
        ox = f * fw
        img = Image.new("RGBA", (fw, fh), PAL["trans"])
        d = ImageDraw.Draw(img)

        if f == 0:
            # FRAME 0: Heavy Overhead Arch Coil (Tension gathering, whip curving high)
            for step in range(120):
                k = step / 120.0
                ty = int(root_y - k * 230)
                # S-curve coil arching to the left
                arch = math.sin(k * math.pi) * -22.0
                tx = int(cx + arch)
                w = max(2, int((1.0 - k * 0.75) * 14))
                d.rectangle([tx - w, ty - 1, tx + w, ty + 1], fill=PAL["ink"])
                d.rectangle([tx - w + 1, ty, tx + w - 1, ty], fill=PAL["v_dark"])
                d.line([(tx - 1, ty), (tx + 1, ty)], fill=PAL["v_mid"])
                if step % 14 == 0:
                    d.point((tx + w - 2, ty), fill=PAL["v_glow"])

        elif f == 1:
            # FRAME 1: Downward Whip Acceleration (Speed lines & cavitation blur)
            for step in range(120):
                k = step / 120.0
                ty = int(root_y - k * 235)
                # Whipping forward towards centerline
                arch = math.sin(k * math.pi) * 12.0
                tx = int(cx + arch)
                w = max(2, int((1.0 - k * 0.7) * 15))
                d.rectangle([tx - w, ty - 1, tx + w, ty + 1], fill=PAL["ink"])
                d.rectangle([tx - w + 1, ty, tx, ty], fill=PAL["v_mid"])
                d.line([(tx, ty), (tx + w - 1, ty)], fill=PAL["v_bright"])
                # Trailing hydro-shear streaks
                if step % 10 == 0:
                    d.line([(tx - w - 4, ty), (tx - w, ty)], fill=PAL["water"])

        elif f == 2:
            # FRAME 2: Terminal Strike Descent (Poised directly over strike line)
            for step in range(120):
                k = step / 120.0
                ty = int(root_y - k * 238)
                tx = cx
                w = max(3, int((1.0 - k * 0.65) * 16))
                d.rectangle([tx - w, ty - 1, tx + w, ty + 1], fill=PAL["ink"])
                d.rectangle([tx - w + 1, ty, tx + w - 1, ty], fill=PAL["v_dark"])
                d.line([(tx - 2, ty), (tx + 2, ty)], fill=PAL["v_bright"])
                d.point((tx, ty), fill=PAL["white"])

        elif f == 3:
            # FRAME 3: MAXIMUM CATACLYSMIC IMPACT! (Crushing full 120-unit strike)
            # Massive straight impact trunk covering root_y (248) down to y=8
            for step in range(120):
                k = step / 120.0
                ty = int(root_y - k * 240)
                tx = cx
                # Flattened impact width: 36px wide at base -> 10px at tip
                w = max(5, int((1.0 - k * 0.65) * 18))
                
                # Lateral deck-shattering impact dust & water spray (30+ units wide!)
                if step % 4 == 0:
                    splash_w = int(w + 14 + math.sin(step * 0.4) * 8)
                    d.line([(tx - splash_w, ty), (tx - w - 1, ty)], fill=PAL["water"])
                    d.line([(tx + w + 1, ty), (tx + splash_w, ty)], fill=PAL["water"])
                    d.point((tx - splash_w, ty), fill=PAL["white"])
                    d.point((tx + splash_w, ty), fill=PAL["white"])

                # Massive ink outline & flesh
                d.rectangle([tx - w, ty - 1, tx + w, ty + 1], fill=PAL["ink"])
                d.rectangle([tx - w + 1, ty, tx + w - 1, ty], fill=PAL["v_deep"])
                d.line([(tx - w + 3, ty), (tx + w - 3, ty)], fill=PAL["v_mid"])
                
                # Blinding kinetic core flash along entire length!
                d.line([(tx - 2, ty), (tx + 2, ty)], fill=PAL["crit"])
                d.line([(tx - 1, ty), (tx + 1, ty)], fill=PAL["white"])

                # Lateral bone thorns embedding in deck
                if step % 18 == 0 and step > 10:
                    d.polygon([(tx - w, ty), (tx - w - 7, ty - 3), (tx - w, ty - 5)], fill=PAL["bone"])
                    d.polygon([(tx + w, ty), (tx + w + 7, ty - 3), (tx + w, ty - 5)], fill=PAL["bone"])
                    d.point((tx - w - 7, ty - 3), fill=PAL["white"])
                    d.point((tx + w + 7, ty - 3), fill=PAL["white"])

            # Ground impact shockwave detonation at base socket (root_y)
            d.ellipse([cx - 36, root_y - 12, cx + 36, root_y + 10], fill=PAL["ink"])
            d.ellipse([cx - 34, root_y - 10, cx + 34, root_y + 8], fill=PAL["siren"])
            d.ellipse([cx - 28, root_y - 7, cx + 28, root_y + 5], fill=PAL["crit"])
            d.ellipse([cx - 18, root_y - 4, cx + 18, root_y + 2], fill=PAL["white"])

        elif f == 4:
            # FRAME 4: Recoil Shudder & Embedded Grip (Steam venting & fractured deck)
            for step in range(120):
                k = step / 120.0
                ty = int(root_y - k * 238)
                tx = cx + int(math.sin(step * 0.3) * 2)  # shudder ripple
                w = max(4, int((1.0 - k * 0.68) * 16))
                
                d.rectangle([tx - w, ty - 1, tx + w, ty + 1], fill=PAL["ink"])
                d.rectangle([tx - w + 1, ty, tx + w - 1, ty], fill=PAL["v_dark"])
                d.line([(tx - 2, ty), (tx + 2, ty)], fill=PAL["v_glow"])
                
                # Steam & frothing bubbles venting from suckers
                if step % 12 == 0:
                    d.point((tx - w - 3, ty - 1), fill=PAL["water"])
                    d.point((tx + w + 3, ty - 1), fill=PAL["water"])
                    d.point((tx - w - 2, ty), fill=PAL["white"])

            # Cracked floor fissures radiating from base
            for fx, fy in [(-30, -5), (30, -4), (-22, 6), (22, 7)]:
                d.line([(cx, root_y), (cx + fx, root_y + fy)], fill=PAL["crit"], width=2)
                d.line([(cx, root_y), (cx + fx, root_y + fy)], fill=PAL["danger"], width=1)

        elif f == 5:
            # FRAME 5: Retraction & Sinking (Dissolving slime residue)
            for step in range(120):
                k = step / 120.0
                ty = int(root_y - k * 232)
                tx = cx
                w = max(2, int((1.0 - k * 0.72) * 12))
                d.rectangle([tx - w, ty - 1, tx + w, ty + 1], fill=PAL["ink"])
                d.rectangle([tx - w + 1, ty, tx + w - 1, ty], fill=PAL["v_deep"])
                d.line([(tx - 1, ty), (tx + 1, ty)], fill=PAL["v_mid"])
                if step % 8 == 0:
                    d.point((tx, ty), fill=PAL["plum"])

            # Residual boiling slime crater at base
            d.ellipse([cx - 26, root_y - 8, cx + 26, root_y + 6], fill=PAL["ink"])
            d.ellipse([cx - 24, root_y - 6, cx + 24, root_y + 4], fill=PAL["v_deep"])
            d.ellipse([cx - 16, root_y - 3, cx + 16, root_y + 2], fill=PAL["v_mid"])

        sheet.paste(img, (ox, 0))

    clean_binary_alpha(sheet)
    out_path = os.path.join(VFX_DIR, "tentacle_slam.png")
    sheet.save(out_path)
    print(f"Crafted Grand {out_path} ({sheet.size[0]}x{sheet.size[1]})")

# =========================================================================
# 3. BOSS: tentacle.png (64x128, 4f @ 8 fps, anchor [32, 118])
# =========================================================================
def craft_tentacle_stalk():
    """
    Towering writhing tentacle stalk looming 55 world units tall!
    Anchor at [32, 118] reaches up to y=8 (110 art pixels = 55 world units).
    """
    fw, fh, n = 64, 128, 4
    sheet = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    cx, root_y = 32, 118

    for f in range(n):
        ox = f * fw
        img = Image.new("RGBA", (fw, fh), PAL["trans"])
        d = ImageDraw.Draw(img)
        phase = (f / n) * math.pi * 2

        # 1. Base Socket: Chitin Root & Ruptured Floor Flange
        d.ellipse([cx - 22, root_y - 8, cx + 22, root_y + 8], fill=PAL["ink"])
        d.ellipse([cx - 20, root_y - 6, cx + 20, root_y + 6], fill=PAL["v_deep"])
        d.ellipse([cx - 14, root_y - 4, cx + 14, root_y + 4], fill=PAL["v_mid"])
        for rx in [-18, -10, 0, 10, 18]:
            d.point((cx + rx, root_y + 4), fill=PAL["plate"])
            d.point((cx + rx, root_y - 5), fill=PAL["edge"])

        # 2. Muscular Column Spine from root_y (118) up to y=10
        sway = math.sin(phase) * 8.0
        pts = []
        for y in range(10, root_y):
            k = (root_y - y) / 108.0
            wave = math.sin(k * math.pi * 1.4 + phase) * (k * 10.0)
            tx = cx + wave
            # Tapering girth: 32px wide at base -> 8px at tip
            w = max(4, int(16.0 * (1.0 - k * 0.72)))
            pts.append((y, tx, w, k))

        # 3. Render Muscle Body & Chitin Plates
        for y, tx, w, k in pts:
            x0 = int(tx - w)
            x1 = int(tx + w)
            d.rectangle([x0, y, x1, y], fill=PAL["v_deep"])
            d.rectangle([x0 + 1, y, x1 - 1, y], fill=PAL["v_dark"])
            d.line([(x0 + 3, y), (x1 - 3, y)], fill=PAL["v_mid"])
            
            # Central bio-luminescent vein
            v_pulse = math.sin(k * 10.0 - phase * 3)
            if v_pulse > 0.2:
                d.line([(int(tx - 1), y), (int(tx + 1), y)], fill=PAL["v_bright"])
                if v_pulse > 0.7:
                    d.point((int(tx), y), fill=PAL["v_glow"])

            # 1px comic ink outline
            d.point((x0 - 1, y), fill=PAL["ink"])
            d.point((x1 + 1, y), fill=PAL["ink"])

        # 4. Gaping Suction Cups on trailing edge (-X)
        for y, tx, w, k in pts:
            if y % 16 == ((f * 4) % 16) and 20 < y < 105:
                sx = int(tx - w)
                d.rectangle([sx - 3, y - 2, sx + 1, y + 2], fill=PAL["ink"])
                d.rectangle([sx - 2, y - 1, sx, y + 1], fill=PAL["v_deep"])
                d.point((sx - 1, y), fill=PAL["flesh"])
                d.point((sx - 2, y), fill=PAL["siren"])

        # 5. Dorsal Armored Bone Spines on leading edge (+X)
        for y, tx, w, k in pts:
            if y % 18 == ((f * 5 + 9) % 18) and 25 < y < 100:
                sx = int(tx + w)
                d.polygon([(sx, y + 2), (sx + 5, y - 2), (sx, y - 3)], fill=PAL["bone"])
                d.line([(sx, y + 2), (sx + 5, y - 2)], fill=PAL["bone_hi"])
                d.point((sx + 5, y - 2), fill=PAL["white"])
                d.point((sx + 5, y - 1), fill=PAL["ink"])

        # 6. Coiled Whip Head at top (y=10..18)
        top_pt = pts[0]
        tip_x = int(top_pt[1])
        d.ellipse([tip_x - 5, 8, tip_x + 5, 18], fill=PAL["ink"])
        d.ellipse([tip_x - 4, 9, tip_x + 4, 17], fill=PAL["v_mid"])
        d.ellipse([tip_x - 2, 11, tip_x + 2, 15], fill=PAL["v_bright"])
        d.point((tip_x, 13), fill=PAL["v_glow"])
        d.point((tip_x, 12), fill=PAL["white"])

        sheet.paste(img, (ox, 0))

    clean_binary_alpha(sheet)
    out_path = os.path.join(BOSS_DIR, "tentacle.png")
    sheet.save(out_path)
    print(f"Crafted Grand {out_path} ({sheet.size[0]}x{sheet.size[1]})")

# =========================================================================
# 4. BOSS: amalgam_tentacle_erupt.png (64x128, 6f @ 10 fps, anchor [32, 118])
# =========================================================================
def craft_tentacle_erupt():
    """
    Violent floor rupture & eruption burst into towering 55-unit tentacle column!
    """
    fw, fh, n = 64, 128, 6
    sheet = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    cx, root_y = 32, 118

    for f in range(n):
        ox = f * fw
        img = Image.new("RGBA", (fw, fh), PAL["trans"])
        d = ImageDraw.Draw(img)

        # Eruption height progression: 10px -> 30px -> 60px -> 95px -> 110px -> settle 108px
        h_targets = [12, 32, 64, 96, 112, 108]
        curr_h = h_targets[f]
        top_y = root_y - curr_h

        # 1. Shattered Deck Plates & Breach Geyser at root
        breach_w = min(26, 14 + f * 3)
        d.ellipse([cx - breach_w - 2, root_y - 8, cx + breach_w + 2, root_y + 8], fill=PAL["ink"])
        d.ellipse([cx - breach_w, root_y - 6, cx + breach_w, root_y + 6], fill=PAL["v_deep"])
        
        # Airborne steel plate shrapnel flying out
        if f >= 1:
            for sx, sy in [(-22, -12), (24, -14), (-16, -24), (20, -22)]:
                fx = cx + int(sx * (f / 3.0))
                fy = root_y + int(sy * (f / 3.0))
                if 0 <= fx < fw and 0 <= fy < fh:
                    d.rectangle([fx - 2, fy - 1, fx + 2, fy + 1], fill=PAL["plate"])
                    d.point((fx, fy), fill=PAL["edge"])
                    d.point((fx - 1, fy - 1), fill=PAL["ink"])

        # 2. Rising Muscular Tentacle Trunk
        for y_step in range(root_y, top_y, -2):
            k = (root_y - y_step) / float(curr_h)
            w = max(4, int(16 * (1.0 - k * 0.7)))
            # Eruption curve
            curve = math.sin(k * math.pi) * (math.sin(f * 1.5) * 4)
            tx = cx + int(curve)
            
            d.rectangle([tx - w, y_step - 1, tx + w, y_step + 1], fill=PAL["ink"])
            d.rectangle([tx - w + 1, y_step, tx + w - 1, y_step], fill=PAL["v_dark"])
            d.line([(tx - 2, y_step), (tx + 2, y_step)], fill=PAL["v_mid"])
            
            # Eruption energy core
            if f >= 2:
                d.line([(tx - 1, y_step), (tx + 1, y_step)], fill=PAL["v_bright"])
                if y_step % 6 == 0:
                    d.point((tx, y_step), fill=PAL["v_glow"])

        # 3. Cavitation Plume & Water Foam Splash
        if 1 <= f <= 4:
            splash_r = 12 + f * 4
            for ang_deg in range(0, 360, 30):
                rad = math.radians(ang_deg)
                px = cx + int(math.cos(rad) * splash_r)
                py = root_y + int(math.sin(rad) * (splash_r * 0.4))
                if 0 <= px < fw and 0 <= py < fh:
                    d.point((px, py), fill=PAL["water"])
                    if f >= 2:
                        d.point((px + 1, py), fill=PAL["white"])

        # 4. Erupting Tip Crown
        d.ellipse([cx - 6, top_y - 4, cx + 6, top_y + 6], fill=PAL["ink"])
        d.ellipse([cx - 4, top_y - 2, cx + 4, top_y + 4], fill=PAL["v_mid"])
        d.ellipse([cx - 2, top_y, cx + 2, top_y + 2], fill=PAL["v_bright"])
        d.point((cx, top_y + 1), fill=PAL["white"])

        sheet.paste(img, (ox, 0))

    clean_binary_alpha(sheet)
    out_path = os.path.join(BOSS_DIR, "amalgam_tentacle_erupt.png")
    sheet.save(out_path)
    print(f"Crafted Grand {out_path} ({sheet.size[0]}x{sheet.size[1]})")

# =========================================================================
# 5. BOSS: tell_cracked_ring.png (64x64, 6f @ 8 fps, anchor [32, 32])
# =========================================================================
def craft_cracked_ring_tell():
    """
    Grand 32-unit fractured floor fissure tell warning of impending tentacle eruption!
    Radial shattered deck plates, boiling violet magma core, pulsing danger runes.
    """
    fw, fh, n = 64, 64, 6
    sheet = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    cx, cy = 32, 32

    for f in range(n):
        ox = f * fw
        img = Image.new("RGBA", (fw, fh), PAL["trans"])
        d = ImageDraw.Draw(img)
        pulse = (math.sin((f / n) * math.pi * 2) + 1.0) * 0.5  # 0.0 -> 1.0
        
        # 1. Pulsing Concentric Warning Rings (Radius 16 to 28)
        r_outer = int(24 + pulse * 6)
        r_inner = int(14 + pulse * 4)
        
        # Outer dashed warning boundary in danger yellow
        for deg in range(0, 360, 24):
            rad = math.radians(deg)
            px = cx + int(math.cos(rad) * r_outer)
            py = cy + int(math.sin(rad) * (r_outer * 0.75))
            d.line([(px, py), (px + int(math.cos(rad) * 3), py + int(math.sin(rad) * 2))], fill=PAL["danger"], width=1)
            d.point((px, py), fill=PAL["white"])

        # 2. Heavy Fractured Metal Fissures (8 Radial Jagged Fault Lines)
        fissure_pts = [
            [(cx, cy), (cx - 10, cy - 6), (cx - 20, cy - 14)],
            [(cx, cy), (cx + 8, cy - 8), (cx + 18, cy - 16)],
            [(cx, cy), (cx + 14, cy), (cx + 26, cy + 2)],
            [(cx, cy), (cx - 14, cy + 2), (cx - 24, cy + 4)],
            [(cx, cy), (cx + 6, cy + 10), (cx + 16, cy + 18)],
            [(cx, cy), (cx - 8, cy + 8), (cx - 18, cy + 16)],
            [(cx, cy), (cx - 2, cy - 12), (cx - 4, cy - 24)],
            [(cx, cy), (cx + 2, cy + 12), (cx + 3, cy + 24)],
        ]
        
        for line in fissure_pts:
            # Deep ink fissure trough
            d.line(line, fill=PAL["ink"], width=3)
            # Boiling molten violet interior
            d.line(line, fill=PAL["v_deep"], width=2)
            d.line(line, fill=PAL["v_bright"], width=1)

        # 3. Central Geothermal Slime Maw Core
        core_r = int(7 + pulse * 3)
        d.ellipse([cx - core_r - 2, cy - core_r - 2, cx + core_r + 2, cy + core_r + 2], fill=PAL["ink"])
        d.ellipse([cx - core_r, cy - core_r, cx + core_r, cy + core_r], fill=PAL["v_dark"])
        d.ellipse([cx - core_r + 2, cy - core_r + 2, cx + core_r - 2, cy + core_r - 2], fill=PAL["v_bright"])
        
        # Hazard alert spark in center
        if f % 2 == 0:
            d.polygon([
                (cx, cy - 4), (cx + 4, cy), (cx, cy + 4), (cx - 4, cy)
            ], fill=PAL["danger"])
            d.point((cx, cy), fill=PAL["white"])

        # 4. Spattering Boiling Droplets
        for bx, by in [(-12, -8), (14, -6), (-8, 12), (10, 10)]:
            bx_f = cx + bx + int(math.sin(f + bx) * 2)
            by_f = cy + by + int(math.cos(f + by) * 2)
            d.point((bx_f, by_f), fill=PAL["v_glow"])
            d.point((bx_f + 1, by_f), fill=PAL["crit"])

        sheet.paste(img, (ox, 0))

    clean_binary_alpha(sheet)
    out_path = os.path.join(BOSS_DIR, "tell_cracked_ring.png")
    sheet.save(out_path)
    print(f"Crafted Grand {out_path} ({sheet.size[0]}x{sheet.size[1]})")

# =========================================================================
# 6. BOSS: fx_warden_shield_bash.png (160x96, 6f @ 12 fps, anchor [80, 88])
# =========================================================================
def craft_warden_shield_bash():
    """
    Grand 120° kinetic shield bash swipe arc VFX covering 70-unit reach!
    160x96 art pixels = 80x48 world units.
    """
    fw, fh, n = 160, 96, 6
    sheet = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    cx, cy = 80, 88

    for f in range(n):
        ox = f * fw
        img = Image.new("RGBA", (fw, fh), PAL["trans"])
        d = ImageDraw.Draw(img)

        if f == 0:
            # Windup: compressed energy crest against the riot shield
            d.arc([cx - 30, cy - 30, cx + 30, cy + 30], start=210, end=330, fill=PAL["ink"], width=4)
            d.arc([cx - 28, cy - 28, cx + 28, cy + 28], start=210, end=330, fill=PAL["crit"], width=2)
            for sx in [-20, 0, 20]:
                d.point((cx + sx, cy - 22), fill=PAL["white"])

        elif f == 1:
            # Swipe detonation: massive 120° kinetic cutting crescent bursting forward
            r = 45
            d.arc([cx - r - 4, cy - r - 4, cx + r + 4, cy + r + 4], start=200, end=340, fill=PAL["ink"], width=8)
            d.arc([cx - r - 2, cy - r - 2, cx + r + 2, cy + r + 2], start=200, end=340, fill=PAL["cryo"], width=6)
            d.arc([cx - r, cy - r, cx + r, cy + r], start=200, end=340, fill=PAL["white"], width=3)
            # Lateral energy spurs
            d.polygon([(cx - 50, cy - 20), (cx - 40, cy - 35), (cx - 35, cy - 22)], fill=PAL["crit"])
            d.polygon([(cx + 50, cy - 20), (cx + 40, cy - 35), (cx + 35, cy - 22)], fill=PAL["crit"])

        elif f == 2:
            # Maximum reach: colossal expanding shockwave arc reaching 75px
            r = 72
            d.arc([cx - r - 3, cy - r - 3, cx + r + 3, cy + r + 3], start=195, end=345, fill=PAL["ink"], width=7)
            d.arc([cx - r - 1, cy - r - 1, cx + r + 1, cy + r + 1], start=195, end=345, fill=PAL["water"], width=5)
            d.arc([cx - r, cy - r, cx + r, cy + r], start=195, end=345, fill=PAL["white"], width=2)
            # Trailing pressure wave bands
            d.arc([cx - 50, cy - 50, cx + 50, cy + 50], start=205, end=335, fill=PAL["cryo"], width=3)
            for deg in range(200, 345, 15):
                rad = math.radians(deg)
                px = cx + int(math.cos(rad) * 78)
                py = cy + int(math.sin(rad) * 78)
                d.point((px, py), fill=PAL["white"])
                d.point((px + 1, py), fill=PAL["crit"])

        elif f == 3:
            # Piercing shockwave expanding & separating into water cavitation droplets
            r = 82
            d.arc([cx - r - 2, cy - r - 2, cx + r + 2, cy + r + 2], start=190, end=350, fill=PAL["ink"], width=4)
            d.arc([cx - r, cy - r, cx + r, cy + r], start=190, end=350, fill=PAL["water"], width=2)
            for deg in range(195, 350, 10):
                rad = math.radians(deg)
                px = cx + int(math.cos(rad) * 85)
                py = cy + int(math.sin(rad) * 85)
                d.point((px, py), fill=PAL["white"])

        elif f == 4:
            # Dissipating kinetic froth and sparks
            for deg in range(190, 350, 15):
                rad = math.radians(deg)
                px = cx + int(math.cos(rad) * 88)
                py = cy + int(math.sin(rad) * 88)
                d.rectangle([px - 1, py - 1, px + 1, py + 1], fill=PAL["water"])
                d.point((px, py), fill=PAL["white"])

        elif f == 5:
            # Fading sparks
            for deg in range(200, 340, 30):
                rad = math.radians(deg)
                px = cx + int(math.cos(rad) * 90)
                py = cy + int(math.sin(rad) * 90)
                d.point((px, py), fill=PAL["crit"])

        sheet.paste(img, (ox, 0))

    clean_binary_alpha(sheet)
    out_path = os.path.join(BOSS_DIR, "fx_warden_shield_bash.png")
    sheet.save(out_path)
    print(f"Crafted Grand {out_path} ({sheet.size[0]}x{sheet.size[1]})")

# =========================================================================
# 7. BOSS: fx_warden_ground_pound.png (160x160, 6f @ 10 fps, anchor [80, 80])
# =========================================================================
def craft_warden_ground_pound():
    """
    Grand 80-unit seismic shockwave ground pound impact!
    160x160 art pixels = 80x80 world units.
    """
    fw, fh, n = 160, 160, 6
    sheet = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    cx, cy = 80, 80

    for f in range(n):
        ox = f * fw
        img = Image.new("RGBA", (fw, fh), PAL["trans"])
        d = ImageDraw.Draw(img)

        if f == 0:
            # Impact Frame: Blinding white kinetic detonation under boots & fists
            d.ellipse([cx - 28, cy - 28, cx + 28, cy + 28], fill=PAL["ink"])
            d.ellipse([cx - 24, cy - 24, cx + 24, cy + 24], fill=PAL["danger"])
            d.ellipse([cx - 16, cy - 16, cx + 16, cy + 16], fill=PAL["crit"])
            d.ellipse([cx - 8, cy - 8, cx + 8, cy + 8], fill=PAL["white"])
            # Ground fissures
            for fx, fy in [(-25, -15), (25, -15), (-20, 20), (20, 20)]:
                d.line([(cx, cy), (cx + fx, cy + fy)], fill=PAL["white"], width=2)

        elif f == 1:
            # Shockwave 1: High velocity ring exploding outward to radius 45
            d.ellipse([cx - 48, cy - 48, cx + 48, cy + 48], fill=PAL["ink"])
            d.ellipse([cx - 44, cy - 44, cx + 44, cy + 44], fill=PAL["water"])
            d.ellipse([cx - 38, cy - 38, cx + 38, cy + 38], fill=PAL["trans"])
            
            # Heavy pulverised debris flying
            for dx, dy in [(-35, -25), (35, -25), (-30, 30), (30, 30), (-42, 0), (42, 0)]:
                d.rectangle([cx + dx - 2, cy + dy - 2, cx + dx + 2, cy + dy + 2], fill=PAL["plate"])
                d.point((cx + dx, cy + dy), fill=PAL["crit"])

            # Inner bright ring
            d.ellipse([cx - 26, cy - 26, cx + 26, cy + 26], fill=PAL["danger"])
            d.ellipse([cx - 20, cy - 20, cx + 20, cy + 20], fill=PAL["white"])
            d.ellipse([cx - 14, cy - 14, cx + 14, cy + 14], fill=PAL["trans"])

        elif f == 2:
            # Shockwave 2: Ring reaching radius 68
            d.ellipse([cx - 70, cy - 70, cx + 70, cy + 70], fill=PAL["ink"])
            d.ellipse([cx - 67, cy - 67, cx + 67, cy + 67], fill=PAL["water"])
            d.ellipse([cx - 62, cy - 62, cx + 62, cy + 62], fill=PAL["trans"])
            
            # Secondary ring at radius 42
            d.ellipse([cx - 44, cy - 44, cx + 44, cy + 44], fill=PAL["cryo"])
            d.ellipse([cx - 39, cy - 39, cx + 39, cy + 39], fill=PAL["trans"])

        elif f == 3:
            # Shockwave 3: Ring cresting at perimeter (radius 78) with steam clouds
            d.ellipse([cx - 78, cy - 78, cx + 78, cy + 78], fill=PAL["ink"])
            d.ellipse([cx - 76, cy - 76, cx + 76, cy + 76], fill=PAL["water"])
            d.ellipse([cx - 72, cy - 72, cx + 72, cy + 72], fill=PAL["trans"])
            
            # Steam & froth clouds
            for sx, sy in [(-50, -40), (50, -40), (-50, 40), (50, 40), (0, -60), (0, 60)]:
                d.ellipse([cx + sx - 8, cy + sy - 6, cx + sx + 8, cy + sy + 6], fill=PAL["plate"])
                d.ellipse([cx + sx - 5, cy + sy - 4, cx + sx + 5, cy + sy + 4], fill=PAL["edge"])

        elif f == 4:
            # Dissipation: Broken ring segments & settling dust
            for deg in range(0, 360, 20):
                rad = math.radians(deg)
                px = cx + int(math.cos(rad) * 78)
                py = cy + int(math.sin(rad) * 78)
                d.rectangle([px - 2, py - 2, px + 2, py + 2], fill=PAL["water"])
                d.point((px, py), fill=PAL["white"])

        elif f == 5:
            # Residual floor impact crater and smoke
            d.ellipse([cx - 24, cy - 16, cx + 24, cy + 16], fill=PAL["ink"])
            d.ellipse([cx - 20, cy - 12, cx + 20, cy + 12], fill=PAL["plate"])
            d.ellipse([cx - 12, cy - 8, cx + 12, cy + 8], fill=PAL["deep"])
            d.point((cx - 6, cy - 2), fill=PAL["crit"])
            d.point((cx + 7, cy + 3), fill=PAL["crit"])

        sheet.paste(img, (ox, 0))

    clean_binary_alpha(sheet)
    out_path = os.path.join(BOSS_DIR, "fx_warden_ground_pound.png")
    sheet.save(out_path)
    print(f"Crafted Grand {out_path} ({sheet.size[0]}x{sheet.size[1]})")

# =========================================================================
# UPDATE MANIFEST
# =========================================================================
def update_manifest():
    """Register all grand attack assets in manifest.json with precise metadata."""
    with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
        manifest = json.load(f)

    updates = {
        "boss/amalgam_sweep_arm.png": {
            "file": "boss/amalgam_sweep_arm.png",
            "name": "The Amalgam Colossal Sweep Tentacle Arm",
            "frameW": 64,
            "frameH": 512,
            "frames": 4,
            "fps": 10,
            "loop": True,
            "anchor": [32, 496]
        },
        "vfx/tentacle_slam.png": {
            "file": "vfx/tentacle_slam.png",
            "name": "The Amalgam Grand Tentacle Ground Slam VFX",
            "frameW": 80,
            "frameH": 260,
            "frames": 6,
            "fps": 10,
            "loop": False,
            "anchor": [40, 248]
        },
        "boss/tentacle.png": {
            "file": "boss/tentacle.png",
            "name": "The Amalgam Towering Writhing Tentacle",
            "frameW": 64,
            "frameH": 128,
            "frames": 4,
            "fps": 8,
            "loop": True,
            "anchor": [32, 118]
        },
        "boss/amalgam_tentacle_erupt.png": {
            "file": "boss/amalgam_tentacle_erupt.png",
            "name": "The Amalgam Grand Tentacle Eruption",
            "frameW": 64,
            "frameH": 128,
            "frames": 6,
            "fps": 10,
            "loop": False,
            "anchor": [32, 118]
        },
        "boss/tell_cracked_ring.png": {
            "file": "boss/tell_cracked_ring.png",
            "name": "The Amalgam Grand Fissure Warn Ring",
            "frameW": 64,
            "frameH": 64,
            "frames": 6,
            "fps": 8,
            "loop": True,
            "anchor": [32, 32]
        },
        "boss/fx_warden_shield_bash.png": {
            "file": "boss/fx_warden_shield_bash.png",
            "name": "The Warden Grand Shield Bash Swipe Arc VFX",
            "frameW": 160,
            "frameH": 96,
            "frames": 6,
            "fps": 12,
            "loop": False,
            "anchor": [80, 88]
        },
        "boss/fx_warden_ground_pound.png": {
            "file": "boss/fx_warden_ground_pound.png",
            "name": "The Warden Grand Seismic Ground Pound Shockwave",
            "frameW": 160,
            "frameH": 160,
            "frames": 6,
            "fps": 10,
            "loop": False,
            "anchor": [80, 80]
        }
    }

    for key, spec in updates.items():
        manifest["sprites"][key] = spec

    with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
    print(f"Updated {len(updates)} entries in {MANIFEST_PATH}")

def main():
    print("==========================================")
    print("  CRAFTING GRAND BOSS ATTACK SPRITE SUITE ")
    print("==========================================\n")
    craft_amalgam_sweep_arm()
    craft_tentacle_slam()
    craft_tentacle_stalk()
    craft_tentacle_erupt()
    craft_cracked_ring_tell()
    craft_warden_shield_bash()
    craft_warden_ground_pound()
    update_manifest()
    print("\nSuite complete! Run tools/verify_art_guardrails.py next.")

if __name__ == "__main__":
    main()
