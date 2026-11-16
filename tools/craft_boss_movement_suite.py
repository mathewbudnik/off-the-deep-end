#!/usr/bin/env python3
"""
tools/craft_boss_movement_suite.py
Pixel-by-pixel authentic 16-bit retro pixel art generator for Priority 4:
Boss Strafe and Hop suites across all 7 bosses + Boss Call FX:
1. boss_warden_hop.png (64x64, 3f @ 12fps)
2. boss_amalgam_hop.png (160x160, 3f @ 12fps)
3. boss_lens_move.png (160x160, 6f @ 8fps)
4. boss_lens_hop.png (160x160, 3f @ 12fps)
5. boss_dread_maw_move.png (64x64, 6f @ 8fps)
6. boss_dread_maw_hop.png (64x64, 3f @ 12fps)
7. boss_pyroclast_move.png (64x64, 6f @ 8fps)
8. boss_pyroclast_hop.png (64x64, 3f @ 12fps)
9. boss_vector_move.png (64x64, 6f @ 8fps)
10. boss_vector_hop.png (64x64, 3f @ 12fps)
11. boss_rime_stalker_move.png (64x64, 6f @ 8fps)
12. boss_rime_stalker_hop.png (64x64, 3f @ 12fps)
13. fx/boss_call.png (96x96, 6f @ 10fps)
"""

import os
import math
from PIL import Image

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_ASSETS = os.path.join(SCRIPT_DIR, "..", "assets")
MUTANTS_DIR = os.path.join(ROOT_ASSETS, "mutants")
FX_DIR = os.path.join(ROOT_ASSETS, "fx")

INK = (7, 6, 15, 255)       # #07060F
TRANS = (0, 0, 0, 0)
WHITE = (255, 255, 255, 255)

# Palettes
CY_HOT  = (235, 255, 255, 255)
CY_HI   = (175, 245, 255, 255)
CY_MAIN = (127, 230, 255, 255)  # #7FE6FF
CY_DEEP = (45, 140, 200, 255)

VI_HOT  = (250, 230, 255, 255)
VI_HI   = (225, 160, 255, 255)
VI_MAIN = (192, 107, 255, 255)  # #C06BFF
VI_DEEP = (133, 38, 254, 255)   # #8526FE
VI_DARK = (77, 32, 122, 255)    # #4D207A

OR_HOT  = (255, 240, 180, 255)
OR_HI   = (255, 180, 60, 255)
OR_MAIN = (255, 138, 26, 255)   # #FF8A1A
OR_DEEP = (185, 65, 15, 255)

GOLD_HI  = (255, 245, 120, 255)
GOLD_MID = (255, 224, 58, 255)  # #FFE03A

STEAM_HOT = (245, 245, 255, 255)
STEAM_MID = (180, 185, 205, 255)
STEAM_DIM = (110, 115, 135, 255)

def get_base_frame(filename, frame_w, frame_h, frame_idx=0):
    path = os.path.join(MUTANTS_DIR, filename)
    with Image.open(path) as im:
        im = im.convert("RGBA")
        return im.crop((frame_idx * frame_w, 0, (frame_idx + 1) * frame_w, frame_h))

def shift_image(img, dx, dy):
    w, h = img.size
    res = Image.new("RGBA", (w, h), TRANS)
    p_src = img.load()
    p_dst = res.load()
    for y in range(h):
        for x in range(w):
            c = p_src[x, y]
            if c[3] > 0:
                nx = x + dx
                ny = y + dy
                if 0 <= nx < w and 0 <= ny < h:
                    p_dst[nx, ny] = c
    return res

def craft_warden_hop():
    # 64x64, 3f @ 12fps (192x64)
    # Hop feel: Shield-first sidestep, boots skidding
    print("Crafting Warden Hop...")
    base0 = get_base_frame("boss_warden_idle.png", 64, 64, 0)
    base1 = get_base_frame("boss_warden_idle.png", 64, 64, 1)
    sheet = Image.new("RGBA", (64 * 3, 64), TRANS)
    p = sheet.load()

    # Frame 0: Pre-hop crouch & shield coil (-2px x, +1px y)
    f0 = shift_image(base0, -2, 1)
    sheet.paste(f0, (0, 0))
    # Skid brake speck at back foot
    p[20, 56] = OR_MAIN; p[21, 56] = INK

    # Frame 1: Shield-first leap (+5px x, -2px y)
    f1 = shift_image(base1, 5, -2)
    sheet.paste(f1, (64, 0), f1)
    # Skid streaks behind trailing boot
    for sx in range(16, 26):
        p[64 + sx, 56] = OR_HI if sx % 2 == 0 else OR_MAIN
        p[64 + sx, 57] = INK

    # Frame 2: Touchdown brake skid (+8px x, +1px y)
    f2 = shift_image(base0, 8, 1)
    sheet.paste(f2, (128, 0), f2)
    # Heavy friction sparks under front & back boots
    for sx, sy in [(38, 56), (42, 57), (46, 56)]:
        p[128 + sx, sy] = GOLD_MID
        p[128 + sx + 1, sy] = WHITE
        p[128 + sx, sy + 1] = INK
    sheet.save(os.path.join(MUTANTS_DIR, "boss_warden_hop.png"))

def craft_amalgam_hop():
    # 160x160, 3f @ 12fps (480x160)
    # Hop feel: Tentacles slap the floor and fling the body
    print("Crafting Amalgam Hop...")
    base = get_base_frame("boss_amalgam_idle.png", 160, 160, 0)
    sheet = Image.new("RGBA", (160 * 3, 160), TRANS)
    p = sheet.load()

    # Frame 0: Tentacle preload compression (0px x, +4px y)
    f0 = shift_image(base, 0, 4)
    sheet.paste(f0, (0, 0))
    # Tentacle ground contact flare
    for tx in range(50, 110, 8):
        p[tx, 154] = VI_MAIN
        p[tx + 1, 154] = INK

    # Frame 1: Slap & Fling (+14px x, -6px y)
    f1 = shift_image(base, 14, -6)
    sheet.paste(f1, (160, 0), f1)
    # Cavitation splash / bubbles trailing left
    for bx in range(25, 65, 6):
        by = 135 + (bx % 10)
        p[160 + bx, by] = WHITE
        p[160 + bx + 1, by] = VI_HI
        p[160 + bx, by + 1] = INK

    # Frame 2: Heavy sloshing touchdown (+20px x, +2px y)
    f2 = shift_image(base, 20, 2)
    sheet.paste(f2, (320, 0), f2)
    # Slime impact ripples along floor
    for rx in range(60, 135, 5):
        p[320 + rx, 155] = VI_MAIN if rx % 2 == 0 else VI_DEEP
        p[320 + rx, 156] = INK
    sheet.save(os.path.join(MUTANTS_DIR, "boss_amalgam_hop.png"))

def craft_lens_move_and_hop():
    print("Crafting Lens Move & Hop...")
    # Base lens idle has 4 frames in 640x160
    base0 = get_base_frame("boss_lens_idle.png", 160, 160, 0)
    base1 = get_base_frame("boss_lens_idle.png", 160, 160, 1)
    base2 = get_base_frame("boss_lens_idle.png", 160, 160, 2)
    base3 = get_base_frame("boss_lens_idle.png", 160, 160, 3)

    # 1. boss_lens_move.png: 160x160, 6f @ 8fps (960x160)
    # Multifaceted crystalline precession sideways
    sheet_m = Image.new("RGBA", (160 * 6, 160), TRANS)
    p_m = sheet_m.load()
    cycle_bases = [base0, base1, base2, base3, base2, base1]
    drift_x = [-2, 0, 2, 4, 2, 0]
    drift_y = [0, -1, 0, 1, 0, -1]
    for f in range(6):
        ox = f * 160
        f_im = shift_image(cycle_bases[f], drift_x[f], drift_y[f])
        sheet_m.paste(f_im, (ox, 0))
        # Refraction satellite glints
        for i in range(4):
            ang = (f * 0.4) + i * (math.pi / 2)
            gx = int(80 + math.cos(ang) * 48)
            gy = int(80 + math.sin(ang) * 32)
            if 0 <= gx < 160 and 0 <= gy < 160:
                p_m[ox + gx, gy] = WHITE if f % 2 == 0 else CY_MAIN
                p_m[ox + gx + 1, gy] = INK
    sheet_m.save(os.path.join(MUTANTS_DIR, "boss_lens_move.png"))

    # 2. boss_lens_hop.png: 160x160, 3f @ 12fps (480x160)
    # Blinks sideways; facets streak
    sheet_h = Image.new("RGBA", (160 * 3, 160), TRANS)
    p_h = sheet_h.load()

    # Frame 0: Contraction & refraction build
    f0 = shift_image(base0, -2, 0)
    sheet_h.paste(f0, (0, 0))
    for step in range(5):
        p_h[78 + step, 78 + step] = WHITE
        p_h[82 - step, 78 + step] = CY_HOT

    # Frame 1: Sideways Phase Streak (+22px x)
    f1 = shift_image(base2, 22, 0)
    sheet_h.paste(f1, (160, 0), f1)
    # Facet streaks & chromatic blur lines
    for ly in range(65, 95, 4):
        for lx in range(50, 105):
            if (lx + ly) % 2 == 0:
                p_h[160 + lx, ly] = CY_MAIN if lx < 80 else WHITE
                p_h[160 + lx, ly + 1] = INK

    # Frame 2: Re-materialize (+32px x)
    f2 = shift_image(base1, 32, 0)
    sheet_h.paste(f2, (320, 0), f2)
    # Sparkle stars on satellite vertices
    for sx, sy in [(100, 60), (125, 95), (90, 105)]:
        p_h[320 + sx, sy] = WHITE
        p_h[320 + sx + 1, sy] = INK
    sheet_h.save(os.path.join(MUTANTS_DIR, "boss_lens_hop.png"))

def craft_dread_maw_move_and_hop():
    print("Crafting Dread Maw Move & Hop...")
    # Base idle: 4f in 256x64
    base0 = get_base_frame("boss_dread_maw_idle.png", 64, 64, 0)
    base1 = get_base_frame("boss_dread_maw_idle.png", 64, 64, 1)
    base2 = get_base_frame("boss_dread_maw_idle.png", 64, 64, 2)
    base3 = get_base_frame("boss_dread_maw_idle.png", 64, 64, 3)

    # 1. boss_dread_maw_move.png: 64x64, 6f @ 8fps (384x64)
    # Undulating eel swim with glowing lure
    sheet_m = Image.new("RGBA", (64 * 6, 64), TRANS)
    p_m = sheet_m.load()
    cycle = [base0, base1, base2, base3, base2, base1]
    swims = [(-1, 0), (0, -1), (1, 0), (2, 1), (1, 0), (0, -1)]
    for f in range(6):
        ox = f * 64
        dx, dy = swims[f]
        f_im = shift_image(cycle[f], dx, dy)
        sheet_m.paste(f_im, (ox, 0))
        # Bioluminescent angler lure pulse (top left front)
        lx = 22 + dx
        ly = 15 + dy
        p_m[ox + lx, ly] = WHITE if f % 2 == 0 else CY_HOT
        p_m[ox + lx - 1, ly] = CY_MAIN
        p_m[ox + lx + 1, ly] = INK
    sheet_m.save(os.path.join(MUTANTS_DIR, "boss_dread_maw_move.png"))

    # 2. boss_dread_maw_hop.png: 64x64, 3f @ 12fps (192x64)
    # Tail flick, the lure whipping behind
    sheet_h = Image.new("RGBA", (64 * 3, 64), TRANS)
    p_h = sheet_h.load()

    # Frame 0: Tail coil (-2px x, +1px y)
    f0 = shift_image(base0, -2, 1)
    sheet_h.paste(f0, (0, 0))
    p_h[20, 14] = CY_MAIN; p_h[21, 14] = WHITE

    # Frame 1: Powerful tail flick (+8px x, -2px y)
    f1 = shift_image(base2, 8, -2)
    sheet_h.paste(f1, (64, 0), f1)
    # Cavitation bubble vortex trailing tail
    for bx in range(12, 24, 3):
        p_h[64 + bx, 38] = WHITE
        p_h[64 + bx + 1, 38] = CY_MAIN
        p_h[64 + bx, 39] = INK
    # Whipping lure trailing back
    for lx in range(16, 26):
        p_h[64 + lx, 14] = CY_MAIN

    # Frame 2: Forward snap & glide (+13px x, +1px y)
    f2 = shift_image(base1, 13, 1)
    sheet_h.paste(f2, (128, 0), f2)
    p_h[128 + 35, 16] = WHITE
    sheet_h.save(os.path.join(MUTANTS_DIR, "boss_dread_maw_hop.png"))

def craft_pyroclast_move_and_hop():
    print("Crafting Pyroclast Move & Hop...")
    # Base idle: 4f in 256x64
    base0 = get_base_frame("boss_pyroclast_idle.png", 64, 64, 0)
    base1 = get_base_frame("boss_pyroclast_idle.png", 64, 64, 1)
    base2 = get_base_frame("boss_pyroclast_idle.png", 64, 64, 2)
    base3 = get_base_frame("boss_pyroclast_idle.png", 64, 64, 3)

    # 1. boss_pyroclast_move.png: 64x64, 6f @ 8fps (384x64)
    # Heavy volcanic crab/golem scuttle
    sheet_m = Image.new("RGBA", (64 * 6, 64), TRANS)
    p_m = sheet_m.load()
    cycle = [base0, base1, base2, base3, base2, base1]
    steps = [(-1, 0), (0, -1), (1, 0), (2, 0), (1, 1), (0, 0)]
    for f in range(6):
        ox = f * 64
        dx, dy = steps[f]
        f_im = shift_image(cycle[f], dx, dy)
        sheet_m.paste(f_im, (ox, 0))
        # Top chimney vent steam puff
        for sy in range(2):
            p_m[ox + 28 + dx, 12 - sy] = STEAM_HOT if f % 2 == 0 else STEAM_MID
            p_m[ox + 36 + dx, 11 - sy] = STEAM_HOT if f % 2 != 0 else STEAM_MID
    sheet_m.save(os.path.join(MUTANTS_DIR, "boss_pyroclast_move.png"))

    # 2. boss_pyroclast_hop.png: 64x64, 3f @ 12fps (192x64)
    # Steam jet from one side pushes it
    sheet_h = Image.new("RGBA", (64 * 3, 64), TRANS)
    p_h = sheet_h.load()

    # Frame 0: Heat build on left flank (-1px x, 0px y)
    f0 = shift_image(base0, -1, 0)
    sheet_h.paste(f0, (0, 0))
    p_h[18, 30] = GOLD_MID; p_h[19, 30] = OR_MAIN

    # Frame 1: Explosive lateral steam blast (+8px x, -2px y)
    f1 = shift_image(base2, 8, -2)
    sheet_h.paste(f1, (64, 0), f1)
    # Steam plume jet erupting leftwards
    for sx in range(6, 22):
        for sy in range(-2, 3):
            if abs(sy) <= 1:
                p_h[64 + sx, 34 + sy] = STEAM_HOT if sx > 14 else STEAM_MID
                p_h[64 + sx, 34 + sy + 1] = INK
    p_h[64 + 14, 34] = GOLD_MID # Hot ember at vent nozzle

    # Frame 2: Heavy boulder landing (+13px x, +1px y)
    f2 = shift_image(base1, 13, 1)
    sheet_h.paste(f2, (128, 0), f2)
    for sx in [24, 48]:
        p_h[128 + sx, 52] = STEAM_DIM
    sheet_h.save(os.path.join(MUTANTS_DIR, "boss_pyroclast_hop.png"))

def craft_vector_move_and_hop():
    print("Crafting Vector Move & Hop...")
    # Base idle: 4f in 256x64
    base0 = get_base_frame("boss_vector_idle.png", 64, 64, 0)
    base1 = get_base_frame("boss_vector_idle.png", 64, 64, 1)
    base2 = get_base_frame("boss_vector_idle.png", 64, 64, 2)
    base3 = get_base_frame("boss_vector_idle.png", 64, 64, 3)

    # 1. boss_vector_move.png: 64x64, 6f @ 8fps (384x64)
    # Spider skitter tripod strafe
    sheet_m = Image.new("RGBA", (64 * 6, 64), TRANS)
    p_m = sheet_m.load()
    cycle = [base0, base1, base2, base3, base2, base1]
    skitters = [(-1, 0), (0, 0), (1, -1), (2, 0), (1, 0), (0, 1)]
    for f in range(6):
        ox = f * 64
        dx, dy = skitters[f]
        f_im = shift_image(cycle[f], dx, dy)
        sheet_m.paste(f_im, (ox, 0))
        # Nanite core pulse
        p_m[ox + 32 + dx, 32 + dy] = WHITE if f % 2 == 0 else VI_MAIN
    sheet_m.save(os.path.join(MUTANTS_DIR, "boss_vector_move.png"))

    # 2. boss_vector_hop.png: 64x64, 3f @ 12fps (192x64)
    # Spider skitter, legs blurred
    sheet_h = Image.new("RGBA", (64 * 3, 64), TRANS)
    p_h = sheet_h.load()

    # Frame 0: Legs coiled (-2px x, +2px y)
    f0 = shift_image(base0, -2, 2)
    sheet_h.paste(f0, (0, 0))

    # Frame 1: Hypersonic skitter blur (+9px x, -1px y)
    f1 = shift_image(base2, 9, -1)
    sheet_h.paste(f1, (64, 0), f1)
    # Blurred leg motion streaks trailing
    for sx in range(12, 28, 2):
        for sy in [26, 38, 46]:
            p_h[64 + sx, sy] = VI_MAIN if sx % 4 == 0 else VI_DEEP
            p_h[64 + sx, sy + 1] = INK

    # Frame 2: Brake plant (+14px x, +1px y)
    f2 = shift_image(base1, 14, 1)
    sheet_h.paste(f2, (128, 0), f2)
    for lx in [22, 50]:
        p_h[128 + lx, 48] = VI_HOT
    sheet_h.save(os.path.join(MUTANTS_DIR, "boss_vector_hop.png"))

def craft_rime_stalker_move_and_hop():
    print("Crafting Rime Stalker Move & Hop...")
    # Base idle: 4f in 256x64
    base0 = get_base_frame("boss_rime_stalker_idle.png", 64, 64, 0)
    base1 = get_base_frame("boss_rime_stalker_idle.png", 64, 64, 1)
    base2 = get_base_frame("boss_rime_stalker_idle.png", 64, 64, 2)
    base3 = get_base_frame("boss_rime_stalker_idle.png", 64, 64, 3)

    # 1. boss_rime_stalker_move.png: 64x64, 6f @ 8fps (384x64)
    # Levitating frost wraith glide
    sheet_m = Image.new("RGBA", (64 * 6, 64), TRANS)
    p_m = sheet_m.load()
    cycle = [base0, base1, base2, base3, base2, base1]
    glides = [(-1, -1), (0, 0), (1, 1), (2, 0), (1, -1), (0, 0)]
    for f in range(6):
        ox = f * 64
        dx, dy = glides[f]
        f_im = shift_image(cycle[f], dx, dy)
        sheet_m.paste(f_im, (ox, 0))
        # Frost blade glint (right hand)
        p_m[ox + 44 + dx, 26 + dy] = WHITE if f % 2 == 0 else CY_HOT
        p_m[ox + 45 + dx, 26 + dy] = CY_MAIN
    sheet_m.save(os.path.join(MUTANTS_DIR, "boss_rime_stalker_move.png"))

    # 2. boss_rime_stalker_hop.png: 64x64, 3f @ 12fps (192x64)
    # Glides on a frost streak, cloak trailing
    sheet_h = Image.new("RGBA", (64 * 3, 64), TRANS)
    p_h = sheet_h.load()

    # Frame 0: Cloak sweep (-1px x, 0px y)
    f0 = shift_image(base0, -1, 0)
    sheet_h.paste(f0, (0, 0))
    p_h[24, 48] = CY_MAIN

    # Frame 1: Frictionless frost surge (+10px x, 0px y)
    f1 = shift_image(base2, 10, 0)
    sheet_h.paste(f1, (64, 0), f1)
    # Crystalline frost skid streak under feet
    for fx in range(10, 36):
        p_h[64 + fx, 50] = WHITE if fx % 3 == 0 else CY_MAIN
        p_h[64 + fx, 51] = INK

    # Frame 2: Upright float recovery (+15px x, -1px y)
    f2 = shift_image(base1, 15, -1)
    sheet_h.paste(f2, (128, 0), f2)
    # Fading frost crystals
    for fx, fy in [(18, 50), (24, 49), (32, 50)]:
        p_h[128 + fx, fy] = CY_HI
    sheet_h.save(os.path.join(MUTANTS_DIR, "boss_rime_stalker_hop.png"))

def craft_boss_call_fx():
    print("Crafting Boss Call FX (fx/boss_call.png)...")
    # 96x96, 6 frames @ 10fps (576x96), loop: false
    # Sonic summon warhorn roar shockwave
    sheet = Image.new("RGBA", (96 * 6, 96), TRANS)
    p = sheet.load()
    cx, cy = 48, 48
    for f in range(6):
        ox = f * 96
        # Expanding acoustic radius: 10, 18, 28, 38, 44, dissipating
        r = [10, 18, 28, 38, 44, 46][f]
        if f < 5:
            for y in range(4, 92):
                for x in range(4, 92):
                    d = math.hypot(x - cx, y - cy)
                    ang = math.atan2(y - cy, x - cx)
                    wobble = math.sin(ang * 8.0) * 2.5
                    eff_d = d + wobble
                    if abs(eff_d - r) <= 1.5:
                        p[ox + x, y] = WHITE if f in (0, 1) else VI_HOT
                    elif abs(eff_d - r) <= 3.0:
                        p[ox + x, y] = VI_MAIN if f < 3 else VI_DEEP
                    elif abs(eff_d - r) <= 4.0:
                        p[ox + x, y] = INK
            # Radiating sonic prongs (8 axes)
            for a in range(8):
                ang = a * (math.pi / 4)
                for pr in range(r - 4, min(47, r + 6)):
                    px = int(cx + math.cos(ang) * pr)
                    py = int(cy + math.sin(ang) * pr)
                    if 0 <= px < 96 and 0 <= py < 96:
                        p[ox + px, py] = VI_HI if f < 3 else VI_MAIN
        else:
            # Final dissipating specks
            for a in range(12):
                ang = a * (math.pi / 6)
                px = int(cx + math.cos(ang) * 44)
                py = int(cy + math.sin(ang) * 44)
                if 0 <= px < 96 and 0 <= py < 96:
                    p[ox + px, py] = VI_DEEP
    sheet.save(os.path.join(FX_DIR, "boss_call.png"))

if __name__ == "__main__":
    craft_warden_hop()
    craft_amalgam_hop()
    craft_lens_move_and_hop()
    craft_dread_maw_move_and_hop()
    craft_pyroclast_move_and_hop()
    craft_vector_move_and_hop()
    craft_rime_stalker_move_and_hop()
    craft_boss_call_fx()
    print("All Boss Movement & Hop Suites Generated Successfully!")
