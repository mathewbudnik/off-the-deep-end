#!/usr/bin/env python3
"""
craft_m7_boss_expansion.py
Crafts bespoke, retro 16-bit pixel art sprite sheets for Milestone M7:
The Endless Bosses & Weekday Rotation Movesets & Punish Windows:

1. mutants/boss_dread_maw_gnash.png (64x64, 4f @ 12 fps, anchor [32, 36])
   - Rapid 3-bite chained lunge attack (Monster Hunter Deviljho)
2. mutants/boss_dread_maw_beached.png (64x64, 4f @ 8 fps, anchor [32, 36])
   - Flopped, open panting harmless punish window with stun stars (Hollow Knight Hornet skid)
3. mutants/boss_pyroclast_overheated.png (64x64, 4f @ 8 fps, anchor [32, 36])
   - Splayed basalt plates venting heat with glowing magma conduits & stun stars (Hades Lernie)
4. boss/pyroclast_magma_glob.png (24x24, 4f @ 10 fps, anchor [12, 12])
   - Arcing molten projectile descending onto target spots
5. boss/pyroclast_lava_pool.png (48x48, 6f @ 10 fps, anchor [24, 24])
   - Bubbling liquid magma pool on charred basalt deck lasting 3.0s
6. mutants/boss_vector_reboot.png (64x64, 4f @ 8 fps, anchor [32, 32])
   - Limp splayed legs, dimmed cyber-optics, sputtering reboot sparks & stun stars
7. boss/vector_nova.png (192x192, 6f @ 12 fps, anchor [96, 96])
   - Critical overload charge & 80-unit expanding hexagonal nanite plasma blast (Monster Hunter Teostra)
8. mutants/boss_rime_stalker_frozen.png (64x64, 4f @ 8 fps, anchor [32, 32])
   - Entombed in jagged permafrost ice casing with shivering pupils & stun stars
9. boss/rime_blink_mark.png (64x64, 6f @ 10 fps, anchor [32, 32])
   - Cryogenic ground snowflake reticle & cold mist teleport warning glyph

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

os.makedirs(MUTANTS_DIR, exist_ok=True)
os.makedirs(BOSS_DIR, exist_ok=True)

# Exact palette tokens
P = {
    "ink": (7, 6, 15, 255),            # #07060F comic outline
    "white": (255, 255, 255, 255),      # #FFFFFF glint / spark
    "abyss": (11, 10, 31, 255),        # #0B0A1F
    "deep": (21, 19, 58, 255),         # #15133A
    "plate": (35, 32, 85, 255),        # #232055
    "edge": (47, 43, 107, 255),        # #2F2B6B
    "sheen": (58, 76, 143, 255),       # #3A4C8F
    "hero_main": (124, 245, 208, 255), # #7CF5D0
    "hero_shade": (63, 201, 164, 255), # #3FC9A4
    "hero_hi": (217, 255, 243, 255),   # #D9FFF3
    "danger": (244, 224, 77, 255),     # #F4E04D
    "crit": (255, 224, 58, 255),       # #FFE03A stun star / spark
    "siren": (255, 64, 88, 255),       # #FF4058
    "plasma": (255, 138, 26, 255),     # #FF8A1A
    "orange": (255, 179, 107, 255),    # #FFB36B
    "peach": (255, 181, 154, 255),     # #FFB59A
    "pink": (255, 158, 199, 255),      # #FF9EC7
    "radiation": (168, 255, 62, 255),  # #A8FF3E
    "nanites": (192, 107, 255, 255),   # #C06BFF
    "cryo": (127, 230, 255, 255),      # #7FE6FF
    "gravity": (77, 123, 255, 255),    # #4D7BFF
    "rare": (62, 193, 255, 255),       # #3EC1FF
    "m_grey": (94, 107, 138, 255),     # #5E6B8A
    "m_bone": (205, 191, 174, 255),    # #CDBFAE
    "m_purple": (111, 90, 134, 255),   # #6F5A86
    "m_dark": (77, 63, 99, 255),       # #4D3F63
    "m_rust": (176, 143, 138, 255),    # #B08F8A
    "m_slate": (156, 147, 181, 255),   # #9C93B5
    "done": (91, 227, 138, 255),       # #5BE38A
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

def outline_rect(draw, x0, y0, x1, y1, border_col, fill_col=None):
    if fill_col:
        draw.rectangle([x0 + 1, y0 + 1, x1 - 1, y1 - 1], fill=fill_col)
    draw.rectangle([x0, y0, x1, y1], outline=border_col)

def outline_ellipse(draw, x0, y0, x1, y1, border_col, fill_col=None):
    if fill_col:
        draw.ellipse([x0 + 1, y0 + 1, x1 - 1, y1 - 1], fill=fill_col)
    draw.ellipse([x0, y0, x1, y1], outline=border_col)

def draw_stun_stars(d, cx, cy, f_idx, count=3, radius=18):
    orbit_t = f_idx * (math.pi / 2.0)
    for i in range(count):
        st_a = orbit_t + (i * 2 * math.pi / count)
        sx = int(cx + math.cos(st_a) * radius)
        sy = int(cy + math.sin(st_a) * (radius * 0.4))
        # 16-bit 4-point diamond star
        d.polygon([(sx, sy - 3), (sx + 3, sy), (sx, sy + 3), (sx - 3, sy)], fill=P["crit"])
        d.point((sx, sy), fill=P["white"])
        d.point((sx - 4, sy), fill=P["crit"])
        d.point((sx + 4, sy), fill=P["crit"])

# =========================================================================
# 1. THE DREAD MAW (Thursday Strain)
# =========================================================================

def craft_dread_maw_gnash():
    """Gnash: 3 rapid chained lunging snap bites forward."""
    fw, fh, n = 64, 64, 4
    im = Image.new("RGBA", (fw * n, fh), P["trans"])
    d = ImageDraw.Draw(im)

    # Frame progression:
    # 0: Recoil back, jaws opening 70 deg, lure curving taut
    # 1: Lunge forward, jaws agape 110 deg
    # 2: Clamped bite shut, impact spark, teeth locked
    # 3: Recovery / reset into next step, bubble froth
    cx_offsets = [27, 36, 38, 31]
    jaw_angles = [6, 12, 0, 2] # opening expansion

    for f in range(n):
        ox = f * fw
        cx = ox + cx_offsets[f]
        cy = 36
        jaw_open = jaw_angles[f]

        # Dorsal bioluminescent stalk (lure)
        lure_angle = math.radians(-30 + f * 25)
        lx = cx + 8 + int(math.sin(lure_angle) * 8)
        ly = cy - 24 + int(math.cos(lure_angle) * 4)
        d.line([(cx - 4, cy - 12), (cx + 4, cy - 18), (lx, ly)], fill=P["sheen"], width=2)
        outline_ellipse(d, lx - 4, ly - 4, lx + 4, ly + 4, P["ink"], P["cryo"])
        d.point((lx, ly), fill=P["white"])
        d.ellipse([lx - 6, ly - 6, lx + 6, ly + 6], outline=P["hero_main"])

        # Main viper body
        outline_ellipse(d, cx - 22, cy - 14, cx + 18, cy + 16, P["ink"], P["m_purple"])
        outline_ellipse(d, cx - 18, cy - 10, cx + 12, cy + 12, P["ink"], P["plate"])

        # Jaws
        if jaw_open > 0:
            # Upper jaw tilted up
            d.polygon([(cx - 4, cy - 4), (cx + 12, cy - 8 - jaw_open), (cx + 26, cy - 4 - jaw_open), (cx + 14, cy - 2)], fill=P["m_purple"], outline=P["ink"])
            # Lower jaw dropped down
            d.polygon([(cx - 4, cy + 4), (cx + 12, cy + 8 + jaw_open), (cx + 26, cy + 4 + jaw_open), (cx + 14, cy + 2)], fill=P["m_purple"], outline=P["ink"])
            # Throat dark void
            d.polygon([(cx + 4, cy - 3), (cx + 14, cy - 3 - jaw_open // 2), (cx + 14, cy + 3 + jaw_open // 2), (cx + 4, cy + 3)], fill=P["siren"])
            # Serrated fangs
            for tx in range(cx + 10, cx + 24, 4):
                d.line([(tx, cy - 4 - jaw_open), (tx + 1, cy - 1)], fill=P["m_bone"], width=1)
                d.line([(tx, cy + 4 + jaw_open), (tx + 1, cy + 1)], fill=P["m_bone"], width=1)
        else:
            # Clamped shut with interlocking teeth
            d.polygon([(cx - 6, cy - 8), (cx + 26, cy - 4), (cx + 26, cy + 4), (cx - 6, cy + 8)], fill=P["m_purple"], outline=P["ink"])
            for tx in range(cx + 8, cx + 24, 4):
                d.line([(tx, cy - 4), (tx + 2, cy + 4)], fill=P["m_bone"], width=1)
            # Bite impact spark at snout tip
            if f == 2:
                spx, spy = cx + 27, cy
                d.line([(spx - 4, spy), (spx + 5, spy)], fill=P["crit"], width=1)
                d.line([(spx, spy - 4), (spx, spy + 4)], fill=P["crit"], width=1)
                d.point((spx, spy), fill=P["white"])
                d.point((spx + 6, spy - 3), fill=P["cryo"])
                d.point((spx + 6, spy + 3), fill=P["cryo"])

        # Predatory eye (yellow slit)
        outline_rect(d, cx - 2, cy - 8, cx + 4, cy - 3, P["ink"], P["danger"])
        d.point((cx + 1, cy - 6), fill=P["ink"])

        # Tail fin
        tail_bob = (f % 2) * 2
        d.polygon([(cx - 22, cy), (cx - 30, cy - 8 + tail_bob), (cx - 28, cy + 10 - tail_bob)], fill=P["m_dark"], outline=P["ink"])

    clean_binary_alpha(im)
    out_path = os.path.join(MUTANTS_DIR, "boss_dread_maw_gnash.png")
    im.save(out_path)
    print(f"Crafted: {out_path} ({im.size[0]}x{im.size[1]})")

def craft_dread_maw_beached():
    """Beached: flopped on the deck floor, slack-jawed panting with stun stars."""
    fw, fh, n = 64, 64, 4
    im = Image.new("RGBA", (fw * n, fh), P["trans"])
    d = ImageDraw.Draw(im)

    for f in range(n):
        ox = f * fw
        cx = ox + 30
        cy = 44 # Collapsed down against the deck
        breath = 1 if f in (0, 2) else 0

        # Lure drooped limp along body, glowing faintly
        d.line([(cx - 4, cy - 10), (cx + 8, cy - 8), (cx + 20, cy - 4)], fill=P["sheen"], width=2)
        outline_ellipse(d, cx + 20, cy - 6, cx + 26, cy, P["ink"], P["edge"])
        d.point((cx + 23, cy - 3), fill=P["cryo"])

        # Flattened belly on floor plates
        outline_ellipse(d, cx - 24, cy - 10 - breath, cx + 20, cy + 14, P["ink"], P["m_purple"])
        outline_ellipse(d, cx - 18, cy - 6 - breath, cx + 14, cy + 10, P["ink"], P["plate"])

        # Slack open panting jaw
        d.polygon([(cx + 6, cy - 8 - breath), (cx + 24, cy - 8 - breath), (cx + 12, cy - 2)], fill=P["m_purple"], outline=P["ink"])
        d.polygon([(cx + 6, cy + 2), (cx + 24, cy + 6), (cx + 12, cy + 2)], fill=P["m_purple"], outline=P["ink"])
        # Ragged fangs
        for tx in range(cx + 10, cx + 22, 4):
            d.line([(tx, cy - 6 - breath), (tx, cy - 2)], fill=P["m_bone"], width=1)
            d.line([(tx, cy + 2), (tx, cy + 5)], fill=P["m_bone"], width=1)

        # Eye half-lidded / dizzy
        outline_rect(d, cx, cy - 6 - breath, cx + 4, cy - 2 - breath, P["ink"], P["m_dark"])
        d.point((cx + 2, cy - 4 - breath), fill=P["danger"])

        # Tail lying flat
        d.polygon([(cx - 24, cy + 4), (cx - 32, cy + 6), (cx - 28, cy + 12)], fill=P["m_dark"], outline=P["ink"])

        # Orbiting 16-bit golden stun stars
        draw_stun_stars(d, cx + 8, cy - 20, f, count=3, radius=18)

    clean_binary_alpha(im)
    out_path = os.path.join(MUTANTS_DIR, "boss_dread_maw_beached.png")
    im.save(out_path)
    print(f"Crafted: {out_path} ({im.size[0]}x{im.size[1]})")

# =========================================================================
# 2. THE PYROCLAST (Friday Strain)
# =========================================================================

def craft_pyroclast_overheated():
    """Overheated: basalt armor plates open/expanded outward exposing glowing core."""
    fw, fh, n = 64, 64, 4
    im = Image.new("RGBA", (fw * n, fh), P["trans"])
    d = ImageDraw.Draw(im)

    for f in range(n):
        ox = f * fw
        cx = ox + 32
        cy = 38
        shimmer = (f % 2)

        # Splayed basalt outer plates (pulled outward to left and right)
        # Left splayed plate
        outline_ellipse(d, cx - 28, cy - 14, cx - 10, cy + 16, P["ink"], P["m_rust"])
        outline_ellipse(d, cx - 24, cy - 10, cx - 12, cy + 12, P["ink"], P["m_dark"])
        # Right splayed plate
        outline_ellipse(d, cx + 10, cy - 14, cx + 28, cy + 16, P["ink"], P["m_rust"])
        outline_ellipse(d, cx + 12, cy - 10, cx + 24, cy + 12, P["ink"], P["m_dark"])

        # Central exposed superheated magma reactor conduit
        outline_rect(d, cx - 9, cy - 16, cx + 9, cy + 18, P["ink"], P["plasma"])
        d.rectangle([cx - 7, cy - 14, cx + 7, cy + 16], fill=P["orange"])
        d.rectangle([cx - 4, cy - 10, cx + 4, cy + 12], fill=P["crit"])
        d.rectangle([cx - 2, cy - 6, cx + 2, cy + 8], fill=P["white"])

        # Chimneys open and steaming
        outline_rect(d, cx - 14, cy - 24, cx - 7, cy - 14, P["ink"], P["plate"])
        outline_rect(d, cx + 7, cy - 24, cx + 14, cy - 14, P["ink"], P["plate"])
        # Faint steam puffs escaping
        d.point((cx - 10, cy - 27 - shimmer), fill=P["m_slate"])
        d.point((cx - 11, cy - 29 - shimmer), fill=P["hero_hi"])
        d.point((cx + 10, cy - 27 - shimmer), fill=P["m_slate"])
        d.point((cx + 11, cy - 29 - shimmer), fill=P["hero_hi"])

        # Orbiting 16-bit golden stun stars
        draw_stun_stars(d, cx, cy - 28, f, count=3, radius=20)

    clean_binary_alpha(im)
    out_path = os.path.join(MUTANTS_DIR, "boss_pyroclast_overheated.png")
    im.save(out_path)
    print(f"Crafted: {out_path} ({im.size[0]}x{im.size[1]})")

def craft_pyroclast_magma_glob():
    """Magma Lob projectile: 24x24 frame, 4f @ 10 fps."""
    fw, fh, n = 24, 24, 4
    im = Image.new("RGBA", (fw * n, fh), P["trans"])
    d = ImageDraw.Draw(im)

    for f in range(n):
        ox = f * fw
        cx, cy = ox + 12, 12
        r = 6 + (f % 2)

        # Basalt crusted perimeter
        outline_ellipse(d, cx - r, cy - r, cx + r, cy + r, P["ink"], P["m_rust"])
        # Molten core
        d.ellipse([cx - r + 2, cy - r + 2, cx + r - 2, cy + r - 2], fill=P["plasma"])
        d.ellipse([cx - r + 3, cy - r + 3, cx + r - 3, cy + r - 3], fill=P["crit"])
        d.point((cx, cy), fill=P["white"])
        # Trailing cinder sparks
        spark_y = cy - r - 2 - f
        if 0 <= spark_y < fh:
            d.point((cx - 2, spark_y), fill=P["orange"])
            d.point((cx + 3, spark_y + 1), fill=P["crit"])

    clean_binary_alpha(im)
    out_path = os.path.join(BOSS_DIR, "pyroclast_magma_glob.png")
    im.save(out_path)
    print(f"Crafted: {out_path} ({im.size[0]}x{im.size[1]})")

def craft_pyroclast_lava_pool():
    """Lava Pool ground hazard: 48x48 frame, 6f @ 10 fps."""
    fw, fh, n = 48, 48, 6
    im = Image.new("RGBA", (fw * n, fh), P["trans"])
    d = ImageDraw.Draw(im)

    for f in range(n):
        ox = f * fw
        cx, cy = ox + 24, 24

        # Jagged charred rock rim
        outline_ellipse(d, cx - 21, cy - 14, cx + 21, cy + 14, P["ink"], P["plate"])
        # Boiling liquid magma
        outline_ellipse(d, cx - 18, cy - 11, cx + 18, cy + 11, P["ink"], P["plasma"])
        d.ellipse([cx - 15, cy - 8, cx + 15, cy + 8], fill=P["orange"])

        # Bubbling cores that swell and pop across frames
        bubbles = [
            (cx - 8, cy - 2, (f + 0) % 6),
            (cx + 6, cy + 1, (f + 2) % 6),
            (cx - 1, cy + 4, (f + 4) % 6),
        ]
        for bx, by, b_stage in bubbles:
            if b_stage < 3: # Swelling
                br = 2 + b_stage
                d.ellipse([bx - br, by - br, bx + br, by + br], fill=P["crit"], outline=P["ink"])
                d.point((bx, by), fill=P["white"])
            elif b_stage == 3: # Bursting
                d.point((bx - 2, by), fill=P["crit"])
                d.point((bx + 2, by), fill=P["crit"])
                d.point((bx, by - 2), fill=P["white"])
                d.point((bx, by + 2), fill=P["white"])
            else: # Dissipating ring
                d.ellipse([bx - 3, by - 3, bx + 3, by + 3], outline=P["plasma"])

    clean_binary_alpha(im)
    out_path = os.path.join(BOSS_DIR, "pyroclast_lava_pool.png")
    im.save(out_path)
    print(f"Crafted: {out_path} ({im.size[0]}x{im.size[1]})")

# =========================================================================
# 3. THE VECTOR (Saturday Strain)
# =========================================================================

def craft_vector_reboot():
    """Reboot: cyber legs splayed limp, offline optics with scanline flickers & stun stars."""
    fw, fh, n = 64, 64, 4
    im = Image.new("RGBA", (fw * n, fh), P["trans"])
    d = ImageDraw.Draw(im)

    for f in range(n):
        ox = f * fw
        cx = ox + 32
        cy = 38 # Collapsed toward deck

        # Splayed flat mechanical legs (resting against floor plates)
        for i in range(3):
            # Left leg collapsed
            d.line([(cx - 8, cy), (cx - 22, cy + 4 + i * 3), (cx - 28, cy + 14 + i * 2)], fill=P["m_grey"], width=2)
            # Right leg collapsed
            d.line([(cx + 8, cy), (cx + 22, cy + 4 + i * 3), (cx + 28, cy + 14 + i * 2)], fill=P["m_grey"], width=2)

        # Abdomen slumped
        outline_ellipse(d, cx - 12, cy - 14, cx + 12, cy + 2, P["ink"], P["edge"])
        outline_ellipse(d, cx - 8, cy - 10, cx + 8, cy - 2, P["ink"], P["deep"])

        # Thorax & head resting low
        outline_rect(d, cx - 8, cy + 2, cx + 8, cy + 14, P["ink"], P["plate"])

        # Offline compound eyes (dim slate grey with occasional violet scanline)
        outline_rect(d, cx - 6, cy + 6, cx - 2, cy + 10, P["ink"], P["m_dark"])
        outline_rect(d, cx + 2, cy + 6, cx + 6, cy + 10, P["ink"], P["m_dark"])
        if f % 2 == 1:
            d.point((cx - 4, cy + 8), fill=P["nanites"])
            d.point((cx + 4, cy + 8), fill=P["nanites"])

        # Sputtering malfunction spark on antenna
        if f == 1:
            d.point((cx - 10, cy - 6), fill=P["crit"])
            d.point((cx - 11, cy - 7), fill=P["white"])
        elif f == 3:
            d.point((cx + 10, cy - 6), fill=P["crit"])
            d.point((cx + 11, cy - 7), fill=P["white"])

        # Orbiting 16-bit golden stun stars
        draw_stun_stars(d, cx, cy - 20, f, count=3, radius=18)

    clean_binary_alpha(im)
    out_path = os.path.join(MUTANTS_DIR, "boss_vector_reboot.png")
    im.save(out_path)
    print(f"Crafted: {out_path} ({im.size[0]}x{im.size[1]})")

def craft_vector_nova():
    """Nanite Nova: 192x192 frame, 6f @ 12 fps, anchor [96, 96]. 80-unit burst."""
    fw, fh, n = 192, 192, 6
    im = Image.new("RGBA", (fw * n, fh), P["trans"])
    d = ImageDraw.Draw(im)
    cx, cy = 96, 96

    radii = [24, 48, 72, 82, 88, 92]

    for f in range(n):
        ox = f * fw
        center_x = ox + cx
        r = radii[f]

        if f < 2:
            # Convergence charge: geometric rings gathering inward
            # Outer dashed nanite ring
            step = 16
            for a_deg in range(0, 360, step):
                rad = math.radians(a_deg)
                px = center_x + int(math.cos(rad) * r)
                py = cy + int(math.sin(rad) * r)
                d.point((px, py), fill=P["nanites"])
                d.point((px + 1, py), fill=P["radiation"])

            # Inner ring
            ir = r // 2
            outline_ellipse(d, center_x - ir, cy - ir, center_x + ir, cy + ir, P["ink"], P["nanites"])
            d.point((center_x, cy), fill=P["white"])

        elif f in (2, 3):
            # Massive detonation burst & 80-unit shockwave
            # Outer blast shockwave perimeter
            outline_ellipse(d, center_x - r, cy - r, center_x + r, cy + r, P["ink"], P["nanites"])
            d.ellipse([center_x - r + 3, cy - r + 3, center_x + r - 3, cy + r - 3], outline=P["radiation"])
            d.ellipse([center_x - r + 6, cy - r + 6, center_x + r - 6, cy + r - 6], outline=P["white"])

            # Radial lightning filaments
            for arm in range(8):
                ang = math.radians(arm * 45 + f * 10)
                ex = center_x + int(math.cos(ang) * (r - 10))
                ey = cy + int(math.sin(ang) * (r - 10))
                d.line([(center_x, cy), (ex, ey)], fill=P["radiation"], width=1)
                d.point((ex, ey), fill=P["white"])

            # White hot plasma core
            cr = 20 - (f - 2) * 6
            d.ellipse([center_x - cr, cy - cr, center_x + cr, cy + cr], fill=P["white"])

        else:
            # Dissipating nanite particles & expanding fading fringe
            for a_deg in range(0, 360, 20):
                ang = math.radians(a_deg + f * 15)
                px = center_x + int(math.cos(ang) * r)
                py = cy + int(math.sin(ang) * r)
                # Fragmented geometric node
                d.line([(px - 2, py), (px + 2, py)], fill=P["nanites"], width=1)
                d.line([(px, py - 2), (px, py + 2)], fill=P["radiation"], width=1)
                d.point((px, py), fill=P["white"])

    clean_binary_alpha(im)
    out_path = os.path.join(BOSS_DIR, "vector_nova.png")
    im.save(out_path)
    print(f"Crafted: {out_path} ({im.size[0]}x{im.size[1]})")

# =========================================================================
# 4. THE RIME STALKER (Sunday Strain)
# =========================================================================

def craft_rime_stalker_frozen():
    """Frozen: encased in rigid permafrost ice casing with stun stars."""
    fw, fh, n = 64, 64, 4
    im = Image.new("RGBA", (fw * n, fh), P["trans"])
    d = ImageDraw.Draw(im)

    for f in range(n):
        ox = f * fw
        cx = ox + 32
        cy = 34
        shiver = 1 if f % 2 == 1 else 0

        # Rigid wraith silhouette
        outline_ellipse(d, cx - 14, cy - 16, cx + 14, cy + 16, P["ink"], P["sheen"])
        outline_ellipse(d, cx - 10, cy - 12, cx + 10, cy + 12, P["ink"], P["edge"])

        # Permafrost crystalline ice casing over body
        # Hexagonal ice crystal spires
        ice_facets = [
            [(cx - 18, cy - 20), (cx, cy - 28), (cx + 18, cy - 20), (cx + 20, cy + 16), (cx, cy + 26), (cx - 20, cy + 16)]
        ]
        d.polygon(ice_facets[0], outline=P["ink"])
        # Facet highlights
        d.line([(cx - 18, cy - 20), (cx, cy)], fill=P["cryo"], width=1)
        d.line([(cx + 18, cy - 20), (cx, cy)], fill=P["white"], width=1)
        d.line([(cx, cy - 28), (cx, cy)], fill=P["white"], width=1)
        d.line([(cx, cy), (cx, cy + 26)], fill=P["sheen"], width=1)
        d.line([(cx, cy), (cx - 20, cy + 16)], fill=P["edge"], width=1)
        d.line([(cx, cy), (cx + 20, cy + 16)], fill=P["cryo"], width=1)

        # Frozen skull inside ice
        outline_rect(d, cx - 5 + shiver, cy - 14, cx + 5 + shiver, cy - 7, P["ink"], P["m_bone"])
        d.point((cx - 2 + shiver, cy - 10), fill=P["cryo"])
        d.point((cx + 2 + shiver, cy - 10), fill=P["cryo"])

        # Scythe trapped rigid in ice
        d.line([(cx + 12, cy - 24), (cx + 14, cy + 20)], fill=P["m_grey"], width=2)
        d.polygon([(cx + 14, cy - 24), (cx + 26, cy - 16), (cx + 16, cy - 14)], fill=P["cryo"], outline=P["ink"])

        # Orbiting 16-bit golden stun stars
        draw_stun_stars(d, cx, cy - 30, f, count=3, radius=18)

    clean_binary_alpha(im)
    out_path = os.path.join(MUTANTS_DIR, "boss_rime_stalker_frozen.png")
    im.save(out_path)
    print(f"Crafted: {out_path} ({im.size[0]}x{im.size[1]})")

def craft_rime_blink_mark():
    """Blink mark: 64x64 frame, 6f @ 10 fps, anchor [32, 32]. Cryogenic snowflake teleport reticle."""
    fw, fh, n = 64, 64, 6
    im = Image.new("RGBA", (fw * n, fh), P["trans"])
    d = ImageDraw.Draw(im)

    radii = [12, 18, 24, 26, 28, 20]

    for f in range(n):
        ox = f * fw
        cx, cy = ox + 32, 32
        r = radii[f]

        # Outer frost ring
        d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=P["cryo"])
        if f >= 2:
            d.ellipse([cx - r + 3, cy - r + 3, cx + r - 3, cy + r - 3], outline=P["white"])

        # 8-point snowflake compass needles
        for arm in range(8):
            ang = math.radians(arm * 45)
            nx = cx + int(math.cos(ang) * (r + 2))
            ny = cy + int(math.sin(ang) * (r + 2))
            d.line([(cx, cy), (nx, ny)], fill=P["cryo"], width=1)
            d.point((nx, ny), fill=P["white"])
            # Needle barbs
            if f >= 2 and arm % 2 == 0:
                barb_d = r - 6
                bx = cx + int(math.cos(ang) * barb_d)
                by = cy + int(math.sin(ang) * barb_d)
                d.point((bx - 1, by - 1), fill=P["white"])
                d.point((bx + 1, by + 1), fill=P["white"])

        # Core vortex glint
        if f in (3, 4):
            d.ellipse([cx - 4, cy - 4, cx + 4, cy + 4], fill=P["white"])
        else:
            d.point((cx, cy), fill=P["white"])

    clean_binary_alpha(im)
    out_path = os.path.join(BOSS_DIR, "rime_blink_mark.png")
    im.save(out_path)
    print(f"Crafted: {out_path} ({im.size[0]}x{im.size[1]})")

def main():
    print("Crafting Milestone M7 Boss Expansion Assets...")
    craft_dread_maw_gnash()
    craft_dread_maw_beached()
    craft_pyroclast_overheated()
    craft_pyroclast_magma_glob()
    craft_pyroclast_lava_pool()
    craft_vector_reboot()
    craft_vector_nova()
    craft_rime_stalker_frozen()
    craft_rime_blink_mark()
    print("All 9 M7 assets crafted successfully!")

if __name__ == "__main__":
    main()
