#!/usr/bin/env python3
"""
craft_mythic_complete_suite.py
Crafts the complete Track A Mythic Abilities & Prismatic sprite sheet suite:
1. Meat Pact: vfx/meat_frenzy, fx/frenzy_trigger, fx/frenzy_heal, fx/frenzy_end, ui/pact_pip
2. Bloodrush: fx/rush_slash, fx/rush_refresh, vfx/rush_ready, fx/rush_trail
3. Shadow Legion: hero/shadow_clone_idle, hero/shadow_clone_fire, fx/clone_rise, fx/clone_fade
4. Rewind Rift: fx/rift_open, fx/rift_portal, fx/recall_ghost, fx/recall_arrive, fx/recall_cut
5. Echo & Midas: fx/echo_hit, fx/echo_trail, fx/midas_burst, fx/midas_coin

Strict Guardrails:
- 100% Binary Alpha (0 or 255)
- Exact Palette from src/render/palette.js
- Exact frame counts, FPS, and anchor registrations
"""

import os
import math
import json
from PIL import Image

REPO_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
MYTHICS_WORKTREE = os.path.join(REPO_ROOT, ".claude", "worktrees", "mythics")

INK = (7, 6, 15, 255)
TRANS = (0, 0, 0, 0)

PAL = {
    "ink": (7, 6, 15, 255),
    "white": (255, 255, 255, 255),
    "abyss": (11, 10, 31, 255),
    "deep": (21, 19, 58, 255),
    "plate": (35, 32, 85, 255),
    "edge": (47, 43, 107, 255),
    "sheen": (58, 76, 143, 255),
    "blood_dark": (122, 12, 34, 255),
    "blood_mid": (217, 20, 56, 255),
    "blood_hi": (255, 45, 85, 255),
    "blood_glint": (255, 163, 180, 255),
    "siren": (255, 64, 88, 255),
    "meat_dark": (90, 20, 35, 255),
    "meat_mid": (255, 61, 110, 255),
    "meat_hi": (255, 140, 170, 255),
    "bone": (205, 191, 174, 255),
    "bone_hi": (244, 241, 232, 255),
    "gold_dark": (180, 120, 20, 255),
    "gold_mid": (255, 194, 51, 255),
    "gold_hi": (255, 240, 160, 255),
    "amber_dark": (180, 70, 10, 255),
    "amber_mid": (255, 138, 26, 255),
    "amber_hi": (255, 179, 107, 255),
    "amber_glint": (255, 240, 160, 255),
    "cyan_dark": (45, 95, 175, 255),
    "cyan_mid": (127, 230, 255, 255),
    "cyan_hi": (217, 255, 243, 255),
    "echo_dark": (111, 40, 170, 255),
    "echo_mid": (192, 107, 255, 255),
    "echo_hi": (230, 180, 255, 255),
    "smoke_dark": (40, 35, 55, 255),
    "smoke_mid": (77, 63, 99, 255),
    "smoke_hi": (111, 90, 134, 255),
    "mythic_purp": (192, 132, 252, 255),
    "mythic_hi": (230, 200, 255, 255)
}

def add_outline(img):
    w, h = img.size
    src = img.load()
    out = Image.new("RGBA", (w, h), TRANS)
    dst = out.load()
    for y in range(h):
        for x in range(w):
            if src[x, y][3] > 0:
                dst[x, y] = src[x, y]
    for y in range(h):
        for x in range(w):
            if src[x, y][3] == 0:
                for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h:
                        if src[nx, ny][3] == 255 and src[nx, ny] != INK:
                            dst[x, y] = INK
                            break
    return out

# ==========================================
# 1. IMMORTAL MEAT PACT SUITE
# ==========================================

def create_meat_frenzy():
    # 104x104, 12 frames @ 12 fps, looping. Heartbeat on f=0.
    fw, fh, n = 104, 104, 12
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cx, cy = fw // 2, fh // 2
    
    for f in range(n):
        ox = f * fw
        frame = Image.new("RGBA", (fw, fh), TRANS)
        pix = frame.load()
        # Heartbeat pulse on frame 0, rhythmic arterial decay
        pulse = math.sin((f / n) * math.pi)
        r_pulse = int(24 + pulse * 18)
        
        for dy in range(-46, 47):
            for dx in range(-46, 47):
                d = math.hypot(dx, dy)
                if d <= r_pulse:
                    angle = math.atan2(dy, dx)
                    vein = math.sin(angle * 7.0 + d * 0.4 + f * 0.5)
                    px, py = cx + dx, cy + dy
                    if d > r_pulse - 4:
                        if vein > 0.3:
                            pix[px, py] = PAL["meat_hi"]
                        elif vein > -0.2:
                            pix[px, py] = PAL["meat_mid"]
                        else:
                            pix[px, py] = PAL["meat_dark"]
                    elif d > r_pulse - 12 and vein > 0.4:
                        pix[px, py] = PAL["blood_mid"]
                        
        # Mythic star glint
        if f % 3 == 0:
            gx, gy = cx + 18, cy - 22
            pix[gx, gy] = PAL["white"]
            for ox_s, oy_s in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                pix[gx + ox_s, gy + oy_s] = PAL["mythic_purp"]
                
        frame = add_outline(frame)
        sheet.paste(frame, (ox, 0))
    return sheet

def create_frenzy_trigger():
    # 160x160, 8 frames @ 16 fps, once.
    fw, fh, n = 160, 160, 8
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cx, cy = fw // 2, fh // 2
    
    for f in range(n):
        ox = f * fw
        prog = f / (n - 1)
        frame = Image.new("RGBA", (fw, fh), TRANS)
        pix = frame.load()
        
        # Expanding ribcage bone arcs
        r_rib = int(12 + prog * 58)
        for side in [-1, 1]:
            for r_idx, y_off in enumerate([-20, 0, 20]):
                for t in range(int(r_rib * 0.8)):
                    frac = t / max(1, r_rib * 0.8)
                    rx = cx + side * int(frac * r_rib)
                    ry = cy + y_off + int(math.sin(frac * math.pi) * 12)
                    if 0 <= rx < fw and 0 <= ry < fh:
                        pix[rx, ry] = PAL["bone_hi"] if frac < 0.4 else PAL["bone"]
                        
        # Central shattering heart
        if f < 4:
            r_heart = int(14 * (1 - f * 0.2))
            for dy in range(-r_heart, r_heart + 1):
                for dx in range(-r_heart, r_heart + 1):
                    if dx*dx + dy*dy <= r_heart*r_heart:
                        pix[cx + dx, cy + dy] = PAL["white"] if f == 0 else PAL["blood_hi"]
                        
        # Shrapnel blood shards exploding outward
        for s_idx, ang in enumerate([0.4, 1.2, 2.3, 3.6, 4.8, 5.7]):
            s_dist = int(10 + prog * 62)
            sx = int(cx + math.cos(ang) * s_dist)
            sy = int(cy + math.sin(ang) * s_dist)
            if 1 <= sx < fw - 1 and 1 <= sy < fh - 1:
                pix[sx, sy] = PAL["blood_hi"] if f < 4 else PAL["blood_mid"]
                pix[sx + 1, sy] = PAL["blood_dark"]
                
        frame = add_outline(frame)
        sheet.paste(frame, (ox, 0))
    return sheet

def create_frenzy_heal():
    # 32x32, 5 frames @ 15 fps, once. Two red/pink heart pearls rising with flash.
    fw, fh, n = 32, 32, 5
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cx, cy = fw // 2, fh // 2
    
    for f in range(n):
        ox = f * fw
        frame = Image.new("RGBA", (fw, fh), TRANS)
        pix = frame.load()
        rise = f * 3
        
        for side in [-1, 1]:
            hx, hy = cx + side * 4, cy + 4 - rise
            if 2 <= hx < fw - 2 and 2 <= hy < fh - 2:
                for dy in range(-2, 3):
                    for dx in range(-2, 3):
                        if abs(dx) + abs(dy) <= 2:
                            pix[hx + dx, hy + dy] = PAL["meat_hi"] if dy <= 0 else PAL["meat_mid"]
                pix[hx, hy - 1] = PAL["white"]
                
        frame = add_outline(frame)
        sheet.paste(frame, (ox, 0))
    return sheet

def create_frenzy_end():
    # 104x104, 6 frames @ 12 fps, once. Retracting tendrils.
    fw, fh, n = 104, 104, 6
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cx, cy = fw // 2, fh // 2
    
    for f in range(n):
        ox = f * fw
        prog = f / (n - 1)
        frame = Image.new("RGBA", (fw, fh), TRANS)
        pix = frame.load()
        r_in = int(40 * (1 - prog))
        
        for dy in range(-r_in, r_in + 1):
            for dx in range(-r_in, r_in + 1):
                d = math.hypot(dx, dy)
                if abs(d - r_in) <= 2:
                    pix[cx + dx, cy + dy] = PAL["meat_dark"]
                    
        frame = add_outline(frame)
        sheet.paste(frame, (ox, 0))
    return sheet

def create_pact_pip():
    # 12x12, 2 frames (f0: full seal, f1: broken spent).
    fw, fh = 12, 12
    sheet = Image.new("RGBA", (fw * 2, fh), TRANS)
    
    # Frame 0: Full crimson meat seal with ivory bone rivet
    f0 = Image.new("RGBA", (fw, fh), TRANS)
    p0 = f0.load()
    for dy in range(-4, 5):
        for dx in range(-4, 5):
            if abs(dx) + abs(dy) <= 5:
                p0[6 + dx, 6 + dy] = PAL["meat_mid"]
    p0[6, 6] = PAL["bone_hi"] # central rivet
    f0 = add_outline(f0)
    sheet.paste(f0, (0, 0))
    
    # Frame 1: Broken spent grey seal
    f1 = Image.new("RGBA", (fw, fh), TRANS)
    p1 = f1.load()
    for dy in range(-4, 5):
        for dx in range(-4, 5):
            if abs(dx) + abs(dy) <= 4:
                p1[6 + dx, 6 + dy] = PAL["smoke_dark"]
    # crack
    p1[6, 4] = INK; p1[6, 5] = INK; p1[7, 6] = INK; p1[7, 7] = INK
    f1 = add_outline(f1)
    sheet.paste(f1, (fw, 0))
    
    return sheet

# ==========================================
# 2. BLOODRUSH SUITE
# ==========================================

def create_rush_slash():
    # 64x24, 4 frames @ 20 fps, once.
    fw, fh, n = 64, 24, 4
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    
    for f in range(n):
        ox = f * fw
        frame = Image.new("RGBA", (fw, fh), TRANS)
        pix = frame.load()
        decay = f / (n - 1)
        
        for t in range(48):
            frac = t / 48.0
            x = int(8 + frac * 48)
            y = int(12 - math.sin(frac * math.pi) * (7 - f))
            thick = max(1, int(math.sin(frac * math.pi) * (5 - f)))
            
            for dy in range(-thick, thick + 1):
                py = y + dy
                if 0 <= py < fh and 0 <= x < fw:
                    if dy == -thick and f == 0:
                        pix[x, py] = PAL["white"]
                    elif dy <= 0:
                        pix[x, py] = PAL["blood_hi"] if f < 2 else PAL["blood_mid"]
                    else:
                        pix[x, py] = PAL["blood_mid"] if f < 2 else PAL["blood_dark"]
                        
        frame = add_outline(frame)
        sheet.paste(frame, (ox, 0))
    return sheet

def create_rush_refresh():
    # 64x64, 5 frames @ 20 fps, once. Burst ring on kill with snap spark.
    fw, fh, n = 64, 64, 5
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cx, cy = fw // 2, fh // 2
    
    for f in range(n):
        ox = f * fw
        prog = f / (n - 1)
        frame = Image.new("RGBA", (fw, fh), TRANS)
        pix = frame.load()
        r = int(6 + prog * 24)
        
        for dy in range(-r, r + 1):
            for dx in range(-r, r + 1):
                d = math.hypot(dx, dy)
                if abs(d - r) <= 1.5:
                    pix[cx + dx, cy + dy] = PAL["white"] if f == 0 else (PAL["blood_hi"] if f < 3 else PAL["blood_mid"])
                    
        # 4 snap sparks
        if f > 0:
            for ang in [0.4, 1.9, 3.5, 5.1]:
                sp_d = r + f * 2
                sx = int(cx + math.cos(ang) * sp_d)
                sy = int(cy + math.sin(ang) * sp_d)
                if 1 <= sx < fw - 1 and 1 <= sy < fh - 1:
                    pix[sx, sy] = PAL["white"]
                    pix[sx, sy - 1] = PAL["blood_hi"]
                    
        frame = add_outline(frame)
        sheet.paste(frame, (ox, 0))
    return sheet

def create_rush_ready():
    # 104x104, 6 frames @ 12 fps, loop. Tension pulse.
    fw, fh, n = 104, 104, 6
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cx, cy = fw // 2, fh // 2
    
    for f in range(n):
        ox = f * fw
        frame = Image.new("RGBA", (fw, fh), TRANS)
        pix = frame.load()
        pulse = math.sin((f / n) * math.pi) * 3
        
        for r, col in [(38 + pulse, PAL["blood_dark"]), (30 + pulse, PAL["blood_mid"]), (22 + pulse, PAL["blood_hi"])]:
            for a in range(0, 360, 10):
                rad = math.radians(a)
                x = int(cx + math.cos(rad) * r)
                y = int(cy + math.sin(rad) * r)
                if 0 <= x < fw and 0 <= y < fh:
                    pix[x, y] = col
                    
        # Inward chevrons
        for ang in [0, 90, 180, 270]:
            rad = math.radians(ang)
            tip_x = cx + math.cos(rad) * (18 - pulse)
            tip_y = cy + math.sin(rad) * (18 - pulse)
            for arm in [-1, 1]:
                arm_rad = rad + math.radians(140 * arm)
                for step in range(6):
                    ax = int(tip_x + math.cos(arm_rad) * step)
                    ay = int(tip_y + math.sin(arm_rad) * step)
                    if 0 <= ax < fw and 0 <= ay < fh:
                        pix[ax, ay] = PAL["blood_hi"] if step < 3 else PAL["blood_dark"]
                        
        frame = add_outline(frame)
        sheet.paste(frame, (ox, 0))
    return sheet

def create_rush_trail():
    # 48x48, 4 frames @ 20 fps, loop. Red afterimage streak behind dashing diver.
    fw, fh, n = 48, 48, 4
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cx, cy = fw // 2, fh // 2
    
    for f in range(n):
        ox = f * fw
        frame = Image.new("RGBA", (fw, fh), TRANS)
        pix = frame.load()
        decay = f * 4
        
        for dy in range(-14, 15):
            for dx in range(-14 + decay, 15):
                if dx*dx + dy*dy <= 140:
                    pix[cx + dx, cy + dy] = PAL["blood_dark"] if dx > 0 else PAL["blood_mid"]
                    
        # Speed streak lines
        for sy in [-8, 0, 8]:
            for sx in range(-20 + decay, 15):
                if 0 <= cx + sx < fw and 0 <= cy + sy < fh:
                    pix[cx + sx, cy + sy] = PAL["blood_hi"]
                    
        frame = add_outline(frame)
        sheet.paste(frame, (ox, 0))
    return sheet

# ==========================================
# 3. SHADOW LEGION SUITE
# ==========================================

def create_shadow_clone_idle():
    # 64x64, anchor [32, 60], 6 frames @ 8 fps, loop.
    fw, fh, n = 64, 64, 6
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cx = 32
    
    for f in range(n):
        ox = f * fw
        frame = Image.new("RGBA", (fw, fh), TRANS)
        pix = frame.load()
        bob = int(math.sin((f / n) * math.pi * 2) * 1.5)
        
        # Helmet
        for y in range(12 + bob, 25 + bob):
            hw = 6 if y in [12 + bob, 24 + bob] else 7
            for dx in range(-hw, hw + 1):
                pix[cx + dx, y] = PAL["plate"] if dx < -2 else (PAL["deep"] if dx < 2 else PAL["abyss"])
        # Visor
        for dx in range(-2, 3):
            pix[cx + dx, 18 + bob] = PAL["cyan_hi"] if dx == 0 else PAL["cyan_mid"]
            
        # Torso
        for y in range(25 + bob, 41 + bob):
            hw = 8 if y < 36 + bob else 7
            for dx in range(-hw, hw + 1):
                pix[cx + dx, y] = PAL["plate"] if dx < -3 else (PAL["deep"] if dx < 3 else PAL["abyss"])
        # Belt
        for dx in range(-7, 8):
            pix[cx + dx, 41 + bob] = PAL["ink"]
            
        # Legs
        for y in range(42 + bob, 59):
            for dx in range(-7, -1): pix[cx + dx, y] = PAL["deep"]
            for dx in range(1, 7): pix[cx + dx, y] = PAL["abyss"]
        # Boots
        for dx in range(-8, 8):
            pix[cx + dx, 59] = PAL["plate"] if dx < 0 else PAL["deep"]
            pix[cx + dx, 60] = PAL["ink"]
            
        # Whispering purple vapor tendrils shifting with f
        for v_idx, (base_x, base_y) in enumerate([(-10, 28), (11, 30), (-12, 57), (13, 58)]):
            shift = int(math.sin(f + v_idx) * 2)
            pix[cx + base_x + shift, base_y + bob] = PAL["mythic_purp"]
            
        frame = add_outline(frame)
        sheet.paste(frame, (ox, 0))
    return sheet

def create_shadow_clone_fire():
    # 64x64, anchor [32, 60], 4 frames @ 12 fps, once. Recoil & muzzle flash.
    fw, fh, n = 64, 64, 4
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cx = 32
    
    for f in range(n):
        ox = f * fw
        frame = Image.new("RGBA", (fw, fh), TRANS)
        pix = frame.load()
        recoil = -2 if f == 0 else (-1 if f == 1 else 0)
        
        # Helmet & Visor
        for y in range(12, 25):
            hw = 6 if y in [12, 24] else 7
            for dx in range(-hw, hw + 1): pix[cx + dx + recoil, y] = PAL["deep"]
        for dx in range(-2, 3): pix[cx + dx + recoil, 18] = PAL["cyan_hi"]
        
        # Torso
        for y in range(25, 41):
            for dx in range(-7, 8): pix[cx + dx + recoil, y] = PAL["deep"]
        for dx in range(-7, 8): pix[cx + dx + recoil, 41] = PAL["ink"]
        
        # Aimed arm & weapon pointing right
        for wx in range(8, 22):
            pix[cx + wx + recoil, 30] = PAL["plate"]
            pix[cx + wx + recoil, 31] = PAL["ink"]
            
        # Muzzle discharge spark on frame 0
        if f == 0:
            pix[cx + 24, 30] = PAL["white"]
            for mdx, mdy in [(1, 0), (-1, 0), (0, 1), (0, -1)]:
                pix[cx + 24 + mdx, 30 + mdy] = PAL["cyan_mid"]
                
        # Legs
        for y in range(42, 59):
            for dx in range(-7, 7): pix[cx + dx, y] = PAL["deep"]
        for dx in range(-8, 8): pix[cx + dx, 59] = PAL["plate"]; pix[cx + dx, 60] = PAL["ink"]
        
        frame = add_outline(frame)
        sheet.paste(frame, (ox, 0))
    return sheet

def create_clone_rise():
    # 48x48, anchor [24, 24], 5 frames @ 12 fps, once. Puddle eruption.
    fw, fh, n = 48, 48, 5
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cx, cy = fw // 2, fh // 2
    
    for f in range(n):
        ox = f * fw
        frame = Image.new("RGBA", (fw, fh), TRANS)
        pix = frame.load()
        h_rise = int((f + 1) * 6)
        
        # Ground puddle
        for dy in range(-2, 3):
            for dx in range(-14, 15):
                if (dx*dx)/196.0 + (dy*dy)/4.0 <= 1.0:
                    pix[cx + dx, cy + 16 + dy] = PAL["abyss"]
                    
        # Rising column of shadow
        for y in range(cy + 16 - h_rise, cy + 16):
            w_col = int(8 * math.sin(((cy + 16 - y) / max(1, h_rise)) * math.pi))
            for dx in range(-w_col, w_col + 1):
                pix[cx + dx, y] = PAL["deep"]
                
        # Cyan eyes opening on late frames
        if f >= 3:
            pix[cx - 2, cy + 18 - h_rise] = PAL["cyan_mid"]
            pix[cx + 2, cy + 18 - h_rise] = PAL["cyan_mid"]
            
        frame = add_outline(frame)
        sheet.paste(frame, (ox, 0))
    return sheet

def create_clone_fade():
    # 64x64, anchor [32, 60], 6 frames @ 12 fps, once. Dissolving to purple smoke.
    fw, fh, n = 64, 64, 6
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cx = 32
    
    for f in range(n):
        ox = f * fw
        prog = f / (n - 1)
        frame = Image.new("RGBA", (fw, fh), TRANS)
        pix = frame.load()
        
        # Dispersing smoke puffs rising upward
        for s_idx, (base_x, base_y) in enumerate([(-8, 30), (8, 25), (0, 15), (-6, 45), (6, 50)]):
            r_smoke = int(6 + prog * 10)
            sy = int(base_y - prog * 18)
            sx = int(base_x + math.sin(f + s_idx) * 6)
            for dy in range(-r_smoke, r_smoke + 1):
                for dx in range(-r_smoke, r_smoke + 1):
                    if dx*dx + dy*dy <= r_smoke*r_smoke:
                        px = cx + sx + dx
                        py = sy + dy
                        if 0 <= px < fw and 0 <= py < fh:
                            pix[px, py] = PAL["smoke_hi"] if (dx < 0 and dy < 0) else (PAL["mythic_purp"] if f < 3 else PAL["smoke_dark"])
                            
        frame = add_outline(frame)
        sheet.paste(frame, (ox, 0))
    return sheet

# ==========================================
# 4. REWIND RIFT SUITE
# ==========================================

def create_rift_open():
    # 48x48, anchor [24, 24], 5 frames @ 15 fps, once.
    fw, fh, n = 48, 48, 5
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cx, cy = fw // 2, fh // 2
    
    for f in range(n):
        ox = f * fw
        frame = Image.new("RGBA", (fw, fh), TRANS)
        pix = frame.load()
        r = int(4 + (f / (n - 1)) * 16)
        
        for dy in range(-r, r + 1):
            for dx in range(-r, r + 1):
                d = math.hypot(dx, dy)
                if abs(d - r) <= 1.5:
                    pix[cx + dx, cy + dy] = PAL["white"] if f == 0 else (PAL["amber_hi"] if f < 3 else PAL["amber_mid"])
                    
        frame = add_outline(frame)
        sheet.paste(frame, (ox, 0))
    return sheet

def create_rift_portal():
    # 48x48, anchor [24, 24], 8 frames @ 10 fps, loop. Cyberpunk chronometer dial turning counter-clockwise.
    fw, fh, n = 48, 48, 8
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cx, cy = fw // 2, fh // 2
    
    for f in range(n):
        ox = f * fw
        phi = -f * (2.0 * math.pi / n) # Counter-clockwise!
        frame = Image.new("RGBA", (fw, fh), TRANS)
        pix = frame.load()
        
        # Outer dial ring
        for a in range(0, 360, 15):
            rad = math.radians(a) + phi
            x = int(cx + math.cos(rad) * 16)
            y = int(cy + math.sin(rad) * 16)
            pix[x, y] = PAL["amber_hi"] if (a // 15) % 2 == 0 else PAL["amber_dark"]
            
        # Warped temporal water core
        for dy in range(-12, 13):
            for dx in range(-12, 13):
                d = math.hypot(dx, dy)
                if d <= 12:
                    ang = math.atan2(dy, dx)
                    spiral = math.sin(ang * 4.0 - d * 0.5 + phi)
                    if spiral > 0.4:
                        pix[cx + dx, cy + dy] = PAL["amber_mid"]
                    elif spiral > -0.2:
                        pix[cx + dx, cy + dy] = PAL["plate"]
                    else:
                        pix[cx + dx, cy + dy] = PAL["abyss"]
                        
        # Reverse hands (chevron pointing counter-clockwise)
        hand_ang = phi * 2.0
        for step in range(8):
            hx = int(cx + math.cos(hand_ang) * step)
            hy = int(cy + math.sin(hand_ang) * step)
            pix[hx, hy] = PAL["cyan_hi"] if step < 4 else PAL["cyan_mid"]
            
        frame = add_outline(frame)
        sheet.paste(frame, (ox, 0))
    return sheet

def create_recall_ghost():
    # 64x64, anchor [32, 60], 3 frames (static per ghost by age).
    fw, fh = 64, 64
    sheet = Image.new("RGBA", (fw * 3, fh), TRANS)
    cx = 32
    
    # 3 fade steps: 0=bright amber, 1=mid amber, 2=dim wireframe
    for f, (c_body, c_rim) in enumerate([
        (PAL["amber_mid"], PAL["white"]),
        (PAL["amber_dark"], PAL["amber_hi"]),
        (PAL["plate"], PAL["amber_dark"])
    ]):
        ox = f * fw
        frame = Image.new("RGBA", (fw, fh), TRANS)
        pix = frame.load()
        
        # Spartan silhouette
        # Helmet
        for y in range(12, 25):
            for dx in range(-6, 7): pix[cx + dx, y] = c_body
        # Visor
        for dx in range(-2, 3): pix[cx + dx, 18] = c_rim
        # Torso
        for y in range(25, 41):
            for dx in range(-7, 8): pix[cx + dx, y] = c_body
        # Legs
        for y in range(42, 59):
            for dx in range(-7, 7): pix[cx + dx, y] = c_body
        # Boots
        for dx in range(-8, 8): pix[cx + dx, 59] = c_rim; pix[cx + dx, 60] = INK
        
        frame = add_outline(frame)
        sheet.paste(frame, (ox, 0))
    return sheet

def create_recall_arrive():
    # 64x64, anchor [32, 32], 6 frames @ 17 fps, once. Diver landing as rift snaps shut.
    fw, fh, n = 64, 64, 6
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cx, cy = fw // 2, fh // 2
    
    for f in range(n):
        ox = f * fw
        frame = Image.new("RGBA", (fw, fh), TRANS)
        pix = frame.load()
        r = int(22 * (1 - (f / (n - 1))))
        
        if r > 2:
            for dy in range(-r, r + 1):
                for dx in range(-r, r + 1):
                    d = math.hypot(dx, dy)
                    if abs(d - r) <= 2:
                        pix[cx + dx, cy + dy] = PAL["white"] if f == 0 else PAL["amber_hi"]
                        
        # Diver flash landing center
        if f < 3:
            for dy in range(-8, 9):
                for dx in range(-6, 7):
                    pix[cx + dx, cy + dy] = PAL["white"] if f == 0 else PAL["amber_glint"]
                    
        frame = add_outline(frame)
        sheet.paste(frame, (ox, 0))
    return sheet

def create_recall_cut():
    # 32x32, anchor [16, 16], 4 frames @ 20 fps, once. Amber cross-slash cut on foes.
    fw, fh, n = 32, 32, 4
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cx, cy = fw // 2, fh // 2
    
    for f in range(n):
        ox = f * fw
        frame = Image.new("RGBA", (fw, fh), TRANS)
        pix = frame.load()
        l = max(1, 10 - f * 2)
        
        for d in range(-l, l + 1):
            if 0 <= cx + d < fw and 0 <= cy + d < fh:
                pix[cx + d, cy + d] = PAL["white"] if f == 0 else PAL["amber_hi"]
            if 0 <= cx + d < fw and 0 <= cy - d < fh:
                pix[cx + d, cy - d] = PAL["white"] if f == 0 else PAL["amber_hi"]
                
        frame = add_outline(frame)
        sheet.paste(frame, (ox, 0))
    return sheet

# ==========================================
# 5. ECHO & MIDAS SUITE
# ==========================================

def create_echo_hit():
    # 32x32, anchor [16, 16], 5 frames @ 20 fps, once. Violet shockwave ring.
    fw, fh, n = 32, 32, 5
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cx, cy = fw // 2, fh // 2
    
    for f in range(n):
        ox = f * fw
        prog = f / (n - 1)
        frame = Image.new("RGBA", (fw, fh), TRANS)
        pix = frame.load()
        r = int(3 + prog * 11)
        
        for dy in range(-r, r + 1):
            for dx in range(-r, r + 1):
                d = math.hypot(dx, dy)
                if abs(d - r) <= 1.2:
                    pix[cx + dx, cy + dy] = PAL["white"] if f == 0 else (PAL["echo_hi"] if f < 3 else PAL["echo_mid"])
                    
        frame = add_outline(frame)
        sheet.paste(frame, (ox, 0))
    return sheet

def create_echo_trail():
    # 16x8, anchor [12, 4], 3 frames @ 20 fps, loop. Faded ghost kinetic dart.
    fw, fh, n = 16, 8, 3
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    
    for f in range(n):
        ox = f * fw
        frame = Image.new("RGBA", (fw, fh), TRANS)
        pix = frame.load()
        
        for x in range(3, 13):
            pix[x, 3] = PAL["echo_hi"] if x > 9 else PAL["echo_mid"]
            pix[x, 4] = PAL["echo_mid"] if x > 9 else PAL["echo_dark"]
        # Tip
        pix[13, 3] = PAL["white"]
        pix[13, 4] = PAL["white"]
        
        frame = add_outline(frame)
        sheet.paste(frame, (ox, 0))
    return sheet

def create_midas_burst():
    # 104x104, anchor [52, 52], 6 frames @ 12 fps, once. Molten gold blast wave.
    fw, fh, n = 104, 104, 6
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cx, cy = fw // 2, fh // 2
    
    for f in range(n):
        ox = f * fw
        prog = f / (n - 1)
        frame = Image.new("RGBA", (fw, fh), TRANS)
        pix = frame.load()
        r = int(8 + prog * 40)
        
        for dy in range(-r, r + 1):
            for dx in range(-r, r + 1):
                d = math.hypot(dx, dy)
                if abs(d - r) <= 2:
                    pix[cx + dx, cy + dy] = PAL["white"] if f == 0 else (PAL["gold_hi"] if f < 3 else PAL["gold_mid"])
                    
        # Flying gold coin sparkles
        for ang in [0.3, 1.4, 2.5, 3.8, 5.0]:
            cd = r + f * 2
            gx = int(cx + math.cos(ang) * cd)
            gy = int(cy + math.sin(ang) * cd)
            if 1 <= gx < fw - 1 and 1 <= gy < fh - 1:
                pix[gx, gy] = PAL["gold_hi"]
                pix[gx + 1, gy] = PAL["gold_dark"]
                
        frame = add_outline(frame)
        sheet.paste(frame, (ox, 0))
    return sheet

def create_midas_coin():
    # 16x16, anchor [8, 8], 6 frames @ 12 fps, once. Spinning 3D gold coin.
    fw, fh, n = 16, 16, 6
    sheet = Image.new("RGBA", (fw * n, fh), TRANS)
    cx, cy = fw // 2, fh // 2
    
    for f in range(n):
        ox = f * fw
        w_coin = max(1, int(abs(math.cos((f / n) * math.pi)) * 5))
        frame = Image.new("RGBA", (fw, fh), TRANS)
        pix = frame.load()
        
        for dy in range(-5, 6):
            for dx in range(-w_coin, w_coin + 1):
                if (dx*dx)/max(1, w_coin*w_coin) + (dy*dy)/25.0 <= 1.0:
                    pix[cx + dx, cy + dy] = PAL["gold_hi"] if dx < 0 else PAL["gold_mid"]
        pix[cx, cy] = PAL["white"] # sparkle glint
        
        frame = add_outline(frame)
        sheet.paste(frame, (ox, 0))
    return sheet

def main():
    print("Crafting complete Track A Mythic Abilities & Prismatic sprite sheets...")
    
    sheets = [
        # (subfolder, filename, generator_func, fw, fh, frames, anchor, fps, loop, description)
        ("vfx", "meat_frenzy.png", create_meat_frenzy, 104, 104, 12, [52, 52], 12, True, "Immortal Meat Pact Fight For Your Life Aura"),
        ("fx", "frenzy_trigger.png", create_frenzy_trigger, 160, 160, 8, [80, 80], 16, False, "Immortal Meat Pact Shatter Trigger"),
        ("fx", "frenzy_heal.png", create_frenzy_heal, 32, 32, 5, [16, 16], 15, False, "Immortal Meat Pact Heart Restore Pearls"),
        ("fx", "frenzy_end.png", create_frenzy_end, 104, 104, 6, [52, 52], 12, False, "Immortal Meat Pact Tendril Snap End"),
        ("ui", "pact_pip.png", create_pact_pip, 12, 12, 2, [6, 6], 4, False, "Immortal Meat Pact HUD Save Seals"),
        
        ("fx", "rush_slash.png", create_rush_slash, 64, 24, 4, [32, 12], 20, False, "Bloodrush Predator Dash Crescent Slash"),
        ("fx", "rush_refresh.png", create_rush_refresh, 64, 64, 5, [32, 32], 20, False, "Bloodrush Kill Dash Refresh Burst"),
        ("vfx", "rush_ready.png", create_rush_ready, 104, 104, 6, [52, 52], 12, True, "Bloodrush Tension Ready Aura"),
        ("fx", "rush_trail.png", create_rush_trail, 48, 48, 4, [24, 24], 20, True, "Bloodrush Dash Afterimage Streak"),
        
        ("hero", "shadow_clone_idle.png", create_shadow_clone_idle, 64, 64, 6, [32, 60], 8, True, "Shadow Legion Obsidian Diver Idle"),
        ("hero", "shadow_clone_fire.png", create_shadow_clone_fire, 64, 64, 4, [32, 60], 12, False, "Shadow Legion Obsidian Diver Fire"),
        ("fx", "clone_rise.png", create_clone_rise, 48, 48, 5, [24, 24], 12, False, "Shadow Legion Clone Deck Eruption"),
        ("fx", "clone_fade.png", create_clone_fade, 64, 64, 6, [32, 60], 12, False, "Shadow Legion Clone Dissolve Smoke"),
        
        ("fx", "rift_open.png", create_rift_open, 48, 48, 5, [24, 24], 15, False, "Rewind Rift Tear Open Burst"),
        ("fx", "rift_portal.png", create_rift_portal, 48, 48, 8, [24, 24], 10, True, "Rewind Rift Cyberpunk Tachymeter Portal"),
        ("fx", "recall_ghost.png", create_recall_ghost, 64, 64, 3, [32, 60], 6, False, "Rewind Rift Diver Path Hologram Ghost Steps"),
        ("fx", "recall_arrive.png", create_recall_arrive, 64, 64, 6, [32, 32], 17, False, "Rewind Rift Recall Diver Arrival Snap"),
        ("fx", "recall_cut.png", create_recall_cut, 32, 32, 4, [16, 16], 20, False, "Rewind Rift Recall Path Tick Slash"),
        
        ("fx", "echo_hit.png", create_echo_hit, 32, 32, 5, [16, 16], 20, False, "Echo of Violence Secondary Shockwave Hit"),
        ("fx", "echo_trail.png", create_echo_trail, 16, 8, 3, [12, 4], 20, True, "Echo of Violence Ghost Kinetic Dart"),
        ("fx", "midas_burst.png", create_midas_burst, 104, 104, 6, [52, 52], 12, False, "Midas Apocalypse Molten Gold Blast Wave"),
        ("fx", "midas_coin.png", create_midas_coin, 16, 16, 6, [8, 8], 12, False, "Midas Apocalypse Spinning 3D Gold Coin")
    ]
    
    targets = [REPO_ROOT, MYTHICS_WORKTREE]
    
    new_entries = {}
    for sub, fname, gen_func, fw, fh, frames, anchor, fps, loop, desc in sheets:
        rel_key = f"{sub}/{fname}"
        print(f"Generating {rel_key}...")
        im = gen_func()
        
        for root in targets:
            dest_dir = os.path.join(root, "assets", sub)
            os.makedirs(dest_dir, exist_ok=True)
            fpath = os.path.join(dest_dir, fname)
            im.save(fpath)
            
        new_entries[rel_key] = {
            "file": rel_key,
            "name": desc,
            "frameW": fw,
            "frameH": fh,
            "frames": frames,
            "anchor": anchor,
            "fps": fps,
            "loop": loop
        }
        
    print(f"\nSaved {len(sheets)} sprite sheets to both repository trees!")
    
    # Update manifest.json in both trees
    for root in targets:
        mpath = os.path.join(root, "assets", "manifest.json")
        if os.path.exists(mpath):
            with open(mpath, "r", encoding="utf-8") as f:
                manifest = json.load(f)
            manifest["sprites"].update(new_entries)
            with open(mpath, "w", encoding="utf-8") as f:
                json.dump(manifest, f, indent=2)
            print(f"Updated {mpath} with {len(new_entries)} entries successfully!")

if __name__ == "__main__":
    main()
