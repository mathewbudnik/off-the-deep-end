#!/usr/bin/env python3
"""
craft_m7_boss_expansion_authentic.py
Rebuilds all M7 Boss Moveset and Punish Opening assets using 100% AUTHENTIC
character base sprites and hand-shaded 16-bit retro pixel art techniques:

- Dread Maw Gnash: Authentic 800+ color deep-sea viper angler with anatomical jaw
  unhinging, forward lunge stride, clamped bite with cavitation spark & bubble froth.
- Dread Maw Beached: Authentic Dread Maw collapsed against arena deck plates,
  slack-jawed panting with saliva drool, dimmed lure, and 3 orbiting golden stun stars.
- Pyroclast Overheated: Authentic basalt furnace golem hunched forward, furnace belly
  venting incandescent molten heat, chimneys billowing exhaust smoke, 3 stun stars.
- Vector Reboot: Authentic cyber-arachnid queen collapsed low, dimmed violet abdomen
  crackling with short-circuit arcs, darkened sensor cluster, 3 reboot stars.
- Rime Stalker Frozen: Authentic skeletal cryo phantom encased in sharp faceted glacial
  ice crystal needles, frost rime on cowl and scythe, 3 stun stars.
- High-juice 16-bit retro props & VFX: Magma glob, bubbling deck lava pool,
  nanite EMP nova shockwave, and runic glacial blink mark.
"""

import os
import math
import json
from PIL import Image, ImageDraw

REPO_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
ASSETS_DIR = os.path.join(REPO_ROOT, "assets")
MUTANTS_DIR = os.path.join(ASSETS_DIR, "mutants")
BOSS_DIR = os.path.join(ASSETS_DIR, "boss")
CROPS_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/boss_crops"

PAL = {
    "ink": (7, 6, 15, 255),            # #07060F comic outline
    "white": (255, 255, 255, 255),      # #FFFFFF glint / spark
    "abyss": (11, 10, 31, 255),        # #0B0A1F deepest cavity
    "deep": (21, 19, 58, 255),         # #15133A deep shadow
    "plate": (35, 32, 85, 255),        # #232055 armor shadow
    "edge": (47, 43, 107, 255),        # #2F2B6B midtone
    "sheen": (58, 76, 143, 255),       # #3A4C8F highlight
    
    # Gold stun stars
    "gold_hi": (255, 255, 255, 255),
    "gold_core": (255, 224, 58, 255),  # #FFE03A
    "gold_edge": (244, 224, 77, 255),  # #F4E04D
    "gold_shadow": (200, 150, 30, 255),

    # Fire / Magma
    "fire_white": (255, 255, 255, 255),
    "fire_yellow": (255, 224, 58, 255),
    "fire_orange": (255, 138, 26, 255),
    "fire_red": (255, 64, 88, 255),
    "basalt_crust": (30, 26, 38, 255),
    "basalt_edge": (50, 42, 58, 255),
    "smoke_dark": (35, 32, 45, 255),
    "smoke_mid": (94, 107, 138, 255),
    "smoke_light": (156, 147, 181, 255),

    # Water / Cryo / Frost
    "cryo_hi": (159, 232, 255, 255),   # #9FE8FF
    "cryo_mid": (98, 193, 255, 255),   # #62C1FF
    "cryo_deep": (58, 120, 190, 255),
    "ice_shadow": (35, 60, 110, 255),
    "frost_rim": (220, 248, 255, 255),

    # Nanite / Electric
    "nano_lime": (134, 255, 249, 255), # #86FFF9
    "nano_violet": (192, 107, 255, 255),# #C06BFF
    "nano_bright": (133, 38, 254, 255),
    "nano_dim": (77, 63, 99, 255),
    "nano_dead": (45, 36, 60, 255),

    # Dread Maw anatomy
    "bone": (205, 191, 174, 255),
    "saliva": (134, 255, 249, 255),
    "plum": (111, 90, 134, 255),
    "dim_lure": (77, 63, 99, 255),
    "trans": (0, 0, 0, 0)
}

def clean_binary_alpha(img):
    pixels = img.load()
    w, h = img.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = pixels[x, y]
            if a < 128:
                pixels[x, y] = (0, 0, 0, 0)
            else:
                pixels[x, y] = (r, g, b, 255)
    return img

def add_ink_outline(frame):
    w, h = frame.size
    out = frame.copy()
    for x in range(w):
        for y in range(h):
            if frame.getpixel((x, y))[3] == 0:
                for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h:
                        if frame.getpixel((nx, ny))[3] == 255 and frame.getpixel((nx, ny))[:3] != PAL["ink"][:3]:
                            out.putpixel((x, y), PAL["ink"])
                            break
    return out

def draw_stun_star(im, cx, cy):
    # 5-pixel cross star with white center and gold points
    for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
        if 0 <= cx + dx < im.width and 0 <= cy + dy < im.height:
            im.putpixel((cx + dx, cy + dy), PAL["gold_core"])
    if 0 <= cx < im.width and 0 <= cy < im.height:
        im.putpixel((cx, cy), PAL["gold_hi"])

def draw_orbiting_stars(im, cx, cy, rx, ry, f_idx, count=3):
    for i in range(count):
        ang = f_idx * (math.pi / 2) + i * (2 * math.pi / count)
        sx = cx + int(math.cos(ang) * rx)
        sy = cy + int(math.sin(ang) * ry)
        draw_stun_star(im, sx, sy)


# =============================================================================
# 1. THE DREAD MAW (GNASH & BEACHED)
# =============================================================================
def load_dread_maw_base():
    raw = Image.open(os.path.join(CROPS_DIR, "clean_dread_maw_clean_64.png")).convert("RGBA")
    # Clean left edge crop line and stray dot
    for y in range(64):
        for x in range(18):
            raw.putpixel((x, y), PAL["trans"])
    for y in range(56, 64):
        for x in range(22):
            raw.putpixel((x, y), PAL["trans"])
    return add_ink_outline(raw)

def warp_dread_maw(base, shift_x=0, shift_y=0, jaw_open=0, stretch_x=0):
    bw, bh = base.size
    f = Image.new("RGBA", (bw, bh), PAL["trans"])
    base_px = base.load()
    
    for y in range(bh):
        for x in range(bw):
            dx = shift_x
            dy = shift_y
            
            # Forward stretch for lunge (head lunges forward more than tail)
            if y < 38:
                lunge_w = (38 - y) / 38.0
                dx += stretch_x * lunge_w
            
            # Jaw unhinging at mouth seam (hinge at x=33, y=22)
            if x >= 33 and 14 <= y <= 32:
                dist_factor = min(1.0, (x - 33) / 10.0)
                if y < 22:
                    dy += -jaw_open * dist_factor
                    dx += (jaw_open // 2) * dist_factor
                else:
                    dy += jaw_open * dist_factor
                    dx += -(jaw_open // 3) * dist_factor

            src_x = int(round(x - dx))
            src_y = int(round(y - dy))
            
            if 0 <= src_x < bw and 0 <= src_y < bh:
                p = base_px[src_x, src_y]
                if p[3] > 0:
                    f.putpixel((x, y), p)
    return f

def craft_dread_maw_gnash(base):
    fw, fh, n = 64, 64, 4
    sheet = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    
    # Frame 0: Windup recoil
    f0 = warp_dread_maw(base, shift_x=-2, shift_y=-1, jaw_open=2, stretch_x=-1)
    d0 = ImageDraw.Draw(f0)
    d0.polygon([(34, 21), (43, 19), (42, 24), (35, 23)], fill=PAL["abyss"])
    d0.line([(38, 19), (39, 21)], fill=PAL["white"], width=1)
    d0.line([(41, 19), (42, 22)], fill=PAL["bone"], width=1)
    d0.line([(39, 23), (40, 22)], fill=PAL["bone"], width=1)
    lx, ly = 43, 11
    d0.ellipse([lx - 4, ly - 4, lx + 4, ly + 4], outline=PAL["cryo_hi"])
    f0.putpixel((lx, ly), PAL["white"])
    sheet.paste(add_ink_outline(f0), (0 * fw, 0))

    # Frame 1: Surge forward, gaping maw
    f1 = warp_dread_maw(base, shift_x=4, shift_y=0, jaw_open=6, stretch_x=3)
    d1 = ImageDraw.Draw(f1)
    d1.polygon([(37, 19), (49, 15), (48, 28), (38, 26)], fill=PAL["abyss"])
    d1.polygon([(38, 20), (45, 17), (44, 26), (39, 25)], fill=PAL["deep"])
    # Needle fangs along jaws
    for tx, ty in [(40, 17), (43, 16), (46, 16), (48, 16)]:
        d1.line([(tx, ty), (tx + 1, ty + 3)], fill=PAL["white"], width=1)
    for tx, ty in [(41, 26), (44, 27), (47, 28)]:
        d1.line([(tx, ty), (tx + 1, ty - 3)], fill=PAL["bone"], width=1)
    # Saliva threads
    d1.line([(43, 20), (44, 23)], fill=PAL["saliva"], width=1)
    d1.line([(47, 20), (47, 24)], fill=PAL["saliva"], width=1)
    lx1, ly1 = 49, 10
    d1.ellipse([lx1 - 5, ly1 - 5, lx1 + 5, ly1 + 5], outline=PAL["cryo_hi"])
    f1.putpixel((lx1, ly1), PAL["white"])
    sheet.paste(add_ink_outline(f1), (1 * fw, 0))

    # Frame 2: Crunch snap shut, cavitation impact burst
    f2 = warp_dread_maw(base, shift_x=6, shift_y=0, jaw_open=0, stretch_x=4)
    d2 = ImageDraw.Draw(f2)
    d2.line([(46, 21), (48, 23)], fill=PAL["white"], width=1)
    d2.line([(48, 21), (50, 23)], fill=PAL["white"], width=1)
    # Cavitation spark at snout tip
    cx, cy = 52, 22
    d2.line([(cx - 4, cy), (cx + 5, cy)], fill=PAL["white"], width=1)
    d2.line([(cx, cy - 4), (cx, cy + 4)], fill=PAL["white"], width=1)
    d2.line([(cx - 2, cy - 2), (cx + 2, cy + 2)], fill=PAL["cryo_hi"], width=1)
    d2.line([(cx - 2, cy + 2), (cx + 2, cy - 2)], fill=PAL["cryo_hi"], width=1)
    d2.arc([cx - 7, cy - 7, cx + 7, cy + 7], start=280, end=440, fill=PAL["cryo_mid"], width=1)
    for bx, by in [(58, 20), (60, 23), (57, 26)]:
        if bx < 64:
            f2.putpixel((bx, by), PAL["white"])
    sheet.paste(add_ink_outline(f2), (2 * fw, 0))

    # Frame 3: Recovery glide
    f3 = warp_dread_maw(base, shift_x=2, shift_y=0, jaw_open=1, stretch_x=1)
    d3 = ImageDraw.Draw(f3)
    d3.line([(42, 22), (44, 24)], fill=PAL["white"], width=1)
    lx3, ly3 = 45, 12
    d3.ellipse([lx3 - 4, ly3 - 4, lx3 + 4, ly3 + 4], outline=PAL["cryo_hi"])
    f3.putpixel((lx3, ly3), PAL["white"])
    for bx, by in [(30, 28), (28, 34), (25, 40)]:
        d3.rectangle([bx, by, bx + 1, by + 1], fill=PAL["cryo_mid"], outline=PAL["ink"])
        f3.putpixel((bx, by), PAL["white"])
    sheet.paste(add_ink_outline(f3), (3 * fw, 0))

    return clean_binary_alpha(sheet)

def craft_dread_maw_beached(base):
    fw, fh, n = 64, 64, 4
    sheet = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    pants = [3, 1, 3, 2] # panting cycle

    def warp_beached(shift_y=4, pant=0):
        bw, bh = base.size
        f = Image.new("RGBA", (bw, bh), PAL["trans"])
        base_px = base.load()
        for y in range(bh):
            for x in range(bw):
                dx = 0
                dy = shift_y
                if y < 30:
                    dy += 2
                if x >= 33 and 22 <= y <= 32:
                    dist_factor = min(1.0, (x - 33) / 10.0)
                    dy += pant * dist_factor
                src_x = int(round(x - dx))
                src_y = int(round(y - dy))
                if 0 <= src_x < bw and 0 <= src_y < bh:
                    p = base_px[src_x, src_y]
                    if p[3] > 0:
                        f.putpixel((x, y), p)
        return f

    for f in range(n):
        pant = pants[f]
        f_im = warp_beached(shift_y=4, pant=pant)
        d = ImageDraw.Draw(f_im)
        
        my = 22 + 4 + 2
        d.polygon([(34, my), (44, my - 1), (43, my + pant), (35, my + pant)], fill=PAL["abyss"])
        d.line([(38, my), (39, my + 1)], fill=PAL["bone"], width=1)
        d.line([(41, my), (42, my + 1)], fill=PAL["bone"], width=1)
        if pant >= 2:
            d.line([(41, my + pant), (41, my + pant + 3)], fill=PAL["saliva"], width=1)
            f_im.putpixel((41, my + pant + 4), PAL["white"])
        
        # Dim unlit lure
        for ly in range(2 + 4, 15 + 4):
            for lx in range(40, 48):
                if lx < 64 and ly < 64:
                    p = f_im.getpixel((lx, ly))
                    if p[3] > 0 and (p[0] > 100 or p[2] > 180):
                        f_im.putpixel((lx, ly), PAL["dim_lure"])
        
        draw_orbiting_stars(f_im, cx=34, cy=10, rx=14, ry=5, f_idx=f)
        sheet.paste(add_ink_outline(f_im), (f * fw, 0))

    return clean_binary_alpha(sheet)


# =============================================================================
# 2. THE PYROCLAST (OVERHEATED PUNISH OPENING)
# =============================================================================
def load_pyroclast_base():
    raw = Image.open(os.path.join(CROPS_DIR, "clean_pyroclast_clean_64.png")).convert("RGBA")
    return add_ink_outline(raw)

def craft_pyroclast_overheated(base):
    fw, fh, n = 64, 64, 4
    sheet = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    bw, bh = base.size

    for f in range(n):
        f_im = Image.new("RGBA", (fw, fh), PAL["trans"])
        # Hunched in thermal exhaustion (+2px Y, breathing heave)
        heave = int(math.sin(f * math.pi / 2) * 1.0)
        f_im.paste(base, (0, 2 + heave), base)
        d = ImageDraw.Draw(f_im)

        # Enlarge the furnace belly opening naturally along the existing grate
        # The existing furnace belly is at x=28..40, y=41..46 (+2+heave)
        fy = 43 + 2 + heave
        # Incandescent white-yellow molten core
        d.rectangle([28, fy - 3, 40, fy + 3], fill=PAL["fire_red"])
        d.rectangle([29, fy - 2, 39, fy + 2], fill=PAL["fire_orange"])
        d.rectangle([30, fy - 1, 38, fy + 1], fill=PAL["fire_yellow"])
        d.rectangle([32, fy - 1, 36, fy + 1], fill=PAL["fire_white"])
        # Basalt vent grate bars
        for gx in [31, 34, 37]:
            d.line([(gx, fy - 3), (gx, fy + 3)], fill=PAL["ink"], width=1)

        # Fiery molten sparks sputtering out
        spark_pts = [(26, fy - 2), (42, fy + 1), (34, fy - 5)]
        for sx, sy in spark_pts:
            if 0 <= sx < 64 and 0 <= sy < 64:
                f_im.putpixel((sx, sy), PAL["fire_yellow"] if f % 2 == 0 else PAL["fire_orange"])

        # Chimneys venting soot plumes (chimneys at x=25, x=33)
        smoke_offset = (f * 2) % 6
        d.ellipse([22, 6 - smoke_offset, 29, 13 - smoke_offset], fill=PAL["smoke_dark"], outline=PAL["ink"])
        d.ellipse([30, 4 - smoke_offset, 38, 12 - smoke_offset], fill=PAL["smoke_mid"], outline=PAL["ink"])
        d.ellipse([34, 2 - smoke_offset, 40, 8 - smoke_offset], fill=PAL["smoke_light"])

        # Orbiting golden stun stars around basalt brow (cx=34, cy=18)
        draw_orbiting_stars(f_im, cx=34, cy=18, rx=15, ry=5, f_idx=f)
        sheet.paste(add_ink_outline(f_im), (f * fw, 0))

    return clean_binary_alpha(sheet)


# =============================================================================
# 3. THE VECTOR (REBOOT PUNISH OPENING)
# =============================================================================
def load_vector_base():
    raw = Image.open(os.path.join(CROPS_DIR, "clean_vector_clean_64.png")).convert("RGBA")
    return add_ink_outline(raw)

def craft_vector_reboot(base):
    fw, fh, n = 64, 64, 4
    sheet = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    bw, bh = base.size
    base_px = base.load()

    for f in range(n):
        f_im = Image.new("RGBA", (fw, fh), PAL["trans"])
        
        # Legs buckle: chassis drops down +3px Y, legs splay slightly
        for y in range(bh):
            for x in range(bw):
                dx = 0
                dy = 3 # dropped down
                
                # Splay legs slightly
                if y > 35:
                    if x < 32:
                        dx = -1
                    else:
                        dx = 1

                src_x = int(round(x - dx))
                src_y = int(round(y - dy))
                if 0 <= src_x < bw and 0 <= src_y < bh:
                    p = base_px[src_x, src_y]
                    if p[3] > 0:
                        # Dim the bulbous egg abdomen (y=5..22, x=24..38)
                        if 5 <= src_y <= 22 and 24 <= src_x <= 38 and (p[0] > 120 or p[2] > 180):
                            p = PAL["nano_dead"]
                        # Dim lime eyes (src_y: 16..20, src_x: 31..38)
                        if 16 <= src_y <= 20 and 31 <= src_x <= 38 and p[1] > 150:
                            p = PAL["plate"]
                        f_im.putpixel((x, y), p)

        d = ImageDraw.Draw(f_im)

        # Erratic cyan/white reboot electric arcs flickering across darkened abdomen
        arc_offsets = [
            [(28, 12), (30, 15), (33, 14)],
            [(32, 10), (34, 13), (36, 11)],
            [(29, 14), (32, 16), (35, 14)],
            [(31, 11), (30, 14), (33, 17)]
        ]
        for ax, ay in arc_offsets[f]:
            f_im.putpixel((ax, ay + 3), PAL["nano_lime"])
            f_im.putpixel((ax + 1, ay + 3), PAL["white"])

        # 3 Orbiting golden reboot stun stars around antennae crown (cx=32, cy=8)
        draw_orbiting_stars(f_im, cx=32, cy=8, rx=14, ry=5, f_idx=f)
        sheet.paste(add_ink_outline(f_im), (f * fw, 0))

    return clean_binary_alpha(sheet)


# =============================================================================
# 4. THE RIME STALKER (FROZEN PUNISH OPENING)
# =============================================================================
def load_rime_stalker_base():
    raw = Image.open(os.path.join(CROPS_DIR, "clean_rime_stalker_clean_64.png")).convert("RGBA")
    return add_ink_outline(raw)

def craft_rime_stalker_frozen(base):
    fw, fh, n = 64, 64, 4
    sheet = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    bw, bh = base.size

    for f in range(n):
        f_im = Image.new("RGBA", (fw, fh), PAL["trans"])
        # Wraith frozen in recoil posture
        f_im.paste(base, (0, 0), base)
        d = ImageDraw.Draw(f_im)

        # Crystalline glacial frost prisms: sharp needle crystal facets extending from shoulders & scythe
        # Sharp ice spikes clinging to the silhouette
        spikes = [
            [(16, 18), (12, 12), (18, 14)],
            [(44, 14), (48, 8), (42, 10)],
            [(12, 34), (8, 38), (14, 40)],
            [(50, 42), (54, 48), (48, 50)]
        ]
        for sp in spikes:
            d.polygon(sp, fill=PAL["cryo_hi"], outline=PAL["ink"])
            d.line([sp[0], sp[1]], fill=PAL["white"], width=1)

        # Frost rime crystals clinging to ribs and horned cowl
        for rx, ry in [(26, 16), (36, 16), (28, 24), (34, 24), (30, 32), (32, 40)]:
            f_im.putpixel((rx, ry), PAL["white"])
            f_im.putpixel((rx + 1, ry), PAL["cryo_hi"])

        # Drifting sub-zero frost mist around the floating base
        mist_y = 56 + (f % 2)
        d.line([(20, mist_y), (44, mist_y)], fill=PAL["cryo_hi"], width=1)
        d.line([(24, mist_y + 2), (40, mist_y + 2)], fill=PAL["cryo_mid"], width=1)
        f_im.putpixel((18, mist_y - 1), PAL["white"])
        f_im.putpixel((46, mist_y - 1), PAL["white"])

        # 3 Orbiting golden stun stars around frozen horned brow (cx=32, cy=10)
        draw_orbiting_stars(f_im, cx=32, cy=10, rx=15, ry=5, f_idx=f)
        sheet.paste(add_ink_outline(f_im), (f * fw, 0))

    return clean_binary_alpha(sheet)


# =============================================================================
# 5. BOSS PROPS & SIGNATURE VFX
# =============================================================================
def craft_pyroclast_magma_glob():
    fw, fh, n = 24, 24, 4
    sheet = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    for f in range(n):
        im = Image.new("RGBA", (fw, fh), PAL["trans"])
        d = ImageDraw.Draw(im)
        cx, cy = 12, 12

        # Rotating irregular molten basalt chunk
        ang = f * (math.pi / 2)
        pts = []
        for i in range(8):
            a = ang + i * (math.pi / 4)
            r = 7 if (i % 2 == 0) else 5
            pts.append((cx + int(math.cos(a) * r), cy + int(math.sin(a) * r)))
        d.polygon(pts, fill=PAL["basalt_crust"], outline=PAL["ink"])

        # Molten core fissures
        d.ellipse([cx - 4, cy - 4, cx + 4, cy + 4], fill=PAL["fire_red"])
        d.ellipse([cx - 2, cy - 2, cx + 2, cy + 2], fill=PAL["fire_orange"])
        d.ellipse([cx - 1, cy - 1, cx + 1, cy + 1], fill=PAL["fire_yellow"])
        im.putpixel((cx, cy), PAL["fire_white"])

        # Trailing droplets
        drip_y = cy - 6 - f * 2
        if 0 <= drip_y < fh:
            im.putpixel((cx, drip_y), PAL["fire_orange"])
            im.putpixel((cx + 1, drip_y), PAL["fire_yellow"])

        sheet.paste(add_ink_outline(im), (f * fw, 0))
    return clean_binary_alpha(sheet)

def craft_pyroclast_lava_pool():
    fw, fh, n = 48, 48, 6
    sheet = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    for f in range(n):
        im = Image.new("RGBA", (fw, fh), PAL["trans"])
        d = ImageDraw.Draw(im)
        cx, cy = 24, 24

        # Cragged basalt perimeter with jagged rock teeth
        pts = []
        for i in range(16):
            a = i * (2 * math.pi / 16)
            rx = 18 + ((i * 3 + f) % 3)
            ry = 11 + ((i * 2 + f) % 2)
            pts.append((cx + int(math.cos(a) * rx), cy + int(math.sin(a) * ry)))
        d.polygon(pts, fill=PAL["basalt_crust"], outline=PAL["ink"])

        # Molten magma boiling core
        pts_in = []
        for i in range(12):
            a = i * (2 * math.pi / 12)
            rx = 14 + ((i * 2 + f) % 2)
            ry = 8 + ((i + f) % 2)
            pts_in.append((cx + int(math.cos(a) * rx), cy + int(math.sin(a) * ry)))
        d.polygon(pts_in, fill=PAL["fire_red"])
        d.ellipse([cx - 10, cy - 5, cx + 10, cy + 5], fill=PAL["fire_orange"])
        d.ellipse([cx - 6, cy - 3, cx + 6, cy + 3], fill=PAL["fire_yellow"])

        # Bubbling magma dome & burst
        bx = cx - 5 + (f % 3) * 5
        by = cy - 2 + ((f * 2) % 5)
        if f in (1, 4):
            d.ellipse([bx - 3, by - 3, bx + 3, by + 3], fill=PAL["fire_yellow"], outline=PAL["ink"])
            im.putpixel((bx, by), PAL["fire_white"])
        elif f in (2, 5):
            for sx, sy in [(-2, -2), (2, -2), (-2, 2), (2, 2)]:
                im.putpixel((bx + sx, by + sy), PAL["fire_yellow"])
            im.putpixel((bx, by), PAL["fire_white"])

        sheet.paste(add_ink_outline(im), (f * fw, 0))
    return clean_binary_alpha(sheet)

def craft_vector_nova():
    fw, fh, n = 192, 192, 6
    sheet = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    for f in range(n):
        im = Image.new("RGBA", (fw, fh), PAL["trans"])
        d = ImageDraw.Draw(im)
        cx, cy = 96, 96

        if f == 0:
            r = 20
            d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=PAL["nano_violet"], outline=PAL["ink"])
            d.ellipse([cx - 12, cy - 12, cx + 12, cy + 12], fill=PAL["nano_lime"])
            d.ellipse([cx - 6, cy - 6, cx + 6, cy + 6], fill=PAL["white"])
            for i in range(6):
                a1 = i * (math.pi / 3)
                a2 = (i + 1) * (math.pi / 3)
                d.line([(cx + int(math.cos(a1) * 36), cy + int(math.sin(a1) * 36)),
                        (cx + int(math.cos(a2) * 36), cy + int(math.sin(a2) * 36))], fill=PAL["nano_lime"], width=2)
        elif f == 1:
            r = 38
            d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=PAL["nano_bright"], outline=PAL["ink"])
            d.ellipse([cx - 24, cy - 24, cx + 24, cy + 24], fill=PAL["white"])
            for i in range(8):
                ang = i * (math.pi / 4)
                x1 = cx + int(math.cos(ang) * 20)
                y1 = cy + int(math.sin(ang) * 20)
                x2 = cx + int(math.cos(ang + 0.2) * 55)
                y2 = cy + int(math.sin(ang + 0.2) * 55)
                d.line([(x1, y1), (x2, y2)], fill=PAL["nano_lime"], width=2)
                im.putpixel((x2, y2), PAL["white"])
        elif f == 2:
            r = 60
            for i in range(6):
                a1 = i * (math.pi / 3)
                a2 = (i + 1) * (math.pi / 3)
                p1 = (cx + int(math.cos(a1) * r), cy + int(math.sin(a1) * r))
                p2 = (cx + int(math.cos(a2) * r), cy + int(math.sin(a2) * r))
                d.line([p1, p2], fill=PAL["ink"], width=4)
                d.line([p1, p2], fill=PAL["nano_violet"], width=2)
            d.ellipse([cx - r + 4, cy - r + 4, cx + r - 4, cy + r - 4], outline=PAL["nano_lime"], width=2)
            d.ellipse([cx - 16, cy - 16, cx + 16, cy + 16], fill=PAL["nano_dim"])
        elif f == 3:
            r = 84
            for i in range(6):
                a1 = i * (math.pi / 3)
                a2 = (i + 1) * (math.pi / 3)
                p1 = (cx + int(math.cos(a1) * r), cy + int(math.sin(a1) * r))
                p2 = (cx + int(math.cos(a2) * r), cy + int(math.sin(a2) * r))
                d.line([p1, p2], fill=PAL["ink"], width=3)
                d.line([p1, p2], fill=PAL["nano_lime"], width=1)
            for i in range(6):
                a = i * (math.pi / 3)
                vx = cx + int(math.cos(a) * r)
                vy = cy + int(math.sin(a) * r)
                d.ellipse([vx - 4, vy - 4, vx + 4, vy + 4], fill=PAL["white"], outline=PAL["ink"])
        elif f == 4:
            r = 90
            for i in range(18):
                a = i * (2 * math.pi / 18)
                px = cx + int(math.cos(a) * (r + (i % 3) * 2))
                py = cy + int(math.sin(a) * (r + (i % 3) * 2))
                d.rectangle([px - 2, py - 2, px + 2, py + 2], fill=PAL["nano_violet"], outline=PAL["ink"])
                im.putpixel((px, py), PAL["white"])
        elif f == 5:
            r = 92
            for i in range(12):
                a = i * (2 * math.pi / 12) + 0.1
                px = cx + int(math.cos(a) * r)
                py = cy + int(math.sin(a) * r)
                im.putpixel((px, py), PAL["nano_lime"])
                im.putpixel((px + 1, py), PAL["white"])

        sheet.paste(add_ink_outline(im), (f * fw, 0))
    return clean_binary_alpha(sheet)

def craft_rime_blink_mark():
    fw, fh, n = 64, 64, 6
    sheet = Image.new("RGBA", (fw * n, fh), PAL["trans"])
    for f in range(n):
        im = Image.new("RGBA", (fw, fh), PAL["trans"])
        d = ImageDraw.Draw(im)
        cx, cy = 32, 32

        rad = 8 + f * 3
        d.line([(cx - rad, cy), (cx + rad, cy)], fill=PAL["cryo_hi"], width=1)
        d.line([(cx, cy - rad), (cx, cy + rad)], fill=PAL["cryo_hi"], width=1)
        diag = int(rad * 0.707)
        d.line([(cx - diag, cy - diag), (cx + diag, cy + diag)], fill=PAL["cryo_mid"], width=1)
        d.line([(cx - diag, cy + diag), (cx + diag, cy - diag)], fill=PAL["cryo_mid"], width=1)

        if f >= 1:
            notch = rad // 2
            d.line([(cx - notch, cy - 2), (cx - notch, cy + 2)], fill=PAL["white"], width=1)
            d.line([(cx + notch, cy - 2), (cx + notch, cy + 2)], fill=PAL["white"], width=1)
            d.line([(cx - 2, cy - notch), (cx + 2, cy - notch)], fill=PAL["white"], width=1)
            d.line([(cx - 2, cy + notch), (cx + 2, cy + notch)], fill=PAL["white"], width=1)

        if f >= 2:
            d.arc([cx - rad + 2, cy - rad + 2, cx + rad - 2, cy + rad - 2], start=0, end=360, fill=PAL["frost_rim"], width=1)

        d.ellipse([cx - 2, cy - 2, cx + 2, cy + 2], fill=PAL["white"], outline=PAL["ink"])

        sheet.paste(add_ink_outline(im), (f * fw, 0))
    return clean_binary_alpha(sheet)


# =============================================================================
# MAIN BUILD & VERIFICATION
# =============================================================================
def main():
    print("Loading authentic master character bases...")
    b_dread = load_dread_maw_base()
    b_pyro = load_pyroclast_base()
    b_vector = load_vector_base()
    b_rime = load_rime_stalker_base()

    tasks = [
        # Dread Maw
        ("mutants/boss_dread_maw_gnash.png", craft_dread_maw_gnash(b_dread)),
        ("mutants/boss_dread_maw_beached.png", craft_dread_maw_beached(b_dread)),
        # Pyroclast
        ("mutants/boss_pyroclast_overheated.png", craft_pyroclast_overheated(b_pyro)),
        ("boss/pyroclast_magma_glob.png", craft_pyroclast_magma_glob()),
        ("boss/pyroclast_lava_pool.png", craft_pyroclast_lava_pool()),
        # Vector
        ("mutants/boss_vector_reboot.png", craft_vector_reboot(b_vector)),
        ("boss/vector_nova.png", craft_vector_nova()),
        # Rime Stalker
        ("mutants/boss_rime_stalker_frozen.png", craft_rime_stalker_frozen(b_rime)),
        ("boss/rime_blink_mark.png", craft_rime_blink_mark()),
    ]

    for rel_path, img in tasks:
        dest_path = os.path.join(ASSETS_DIR, rel_path)
        img.save(dest_path)
        color_count = len(img.getcolors(maxcolors=100000))
        print(f"Saved: {rel_path} -> size: {img.size}, colors: {color_count}")

    print("\nAll 9 authentic M7 assets saved successfully!")

if __name__ == "__main__":
    main()
