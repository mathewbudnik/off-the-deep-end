#!/usr/bin/env python3
"""
tools/craft_challenge_sprites.py
Pixel-by-pixel authentic 16-bit retro pixel art generator for:
1. Priority 3: Guard Drone & Canister
   - hope/drone_vip.png (32x32, 4f @ 8fps hover)
   - hope/drone_vip_hit.png (32x32, 3f @ 12fps hit)
   - hope/drone_vip_saved.png (32x32, 6f @ 12fps saved)
   - hope/drone_vip_lost.png (32x32, 6f @ 12fps lost)
   - hope/canister.png (24x32, 4f @ 6fps glow)
   - hope/canister_grab.png (32x32, 6f @ 16fps grab burst)
2. Priority 5: Challenge Objects & Event / Reward Icons
   - hope/zone_emitter.png (48x48, 6f @ 8fps)
   - fx/hunt_reticle.png (48x48, 4f @ 8fps)
   - fx/elite_crown.png (24x16, 4f @ 8fps)
   - fx/elite_crown_windup.png (24x16, 4f @ 8fps)
   - fx/elite_aura.png (64x64, 6f @ 10fps)
   - 10 Event Icons in ui/event_<type>.png (32x32)
   - 3 Reward Icons in ui/reward_<type>.png (24x24)
"""

import os
import math
from PIL import Image

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_ASSETS = os.path.join(SCRIPT_DIR, "..", "assets")

INK = (7, 6, 15, 255)       # #07060F
TRANS = (0, 0, 0, 0)
WHITE = (255, 255, 255, 255)

# Palettes
# Pod Green
POD_HOT  = (210, 255, 220, 255)
POD_HI   = (120, 255, 160, 255)
POD_MAIN = (51, 255, 102, 255)   # #33FF66
POD_DEEP = (14, 122, 52, 255)    # #0E7A34
POD_DARK = (6, 60, 24, 255)

# Cream & Peach (VIP Drone / Station Hope)
CR_HOT   = (255, 252, 245, 255)
CR_HI    = (251, 246, 233, 255)  # #FBF6E9
CR_MAIN  = (232, 218, 193, 255)  # #E8DAC1
CR_SHAD  = (185, 168, 142, 255)

PEACH_HI   = (255, 205, 180, 255)
PEACH_MAIN = (244, 170, 132, 255)  # #F4AA84
PEACH_DEEP = (212, 128, 90, 255)   # #D4805A
PEACH_DARK = (140, 70, 45, 255)

# Mint & Cryo Cyan
MT_HOT  = (245, 255, 250, 255)
MT_HI   = (175, 250, 225, 255)
MT_MAIN = (124, 245, 208, 255)  # #7CF5D0
MT_DEEP = (45, 170, 135, 255)

CY_HOT  = (235, 255, 255, 255)
CY_HI   = (175, 245, 255, 255)
CY_MAIN = (127, 230, 255, 255)  # #7FE6FF
CY_DEEP = (45, 140, 200, 255)

# Danger Yellow / Warning
DY_HOT  = (255, 255, 210, 255)
DY_HI   = (255, 245, 120, 255)
DY_MAIN = (244, 224, 77, 255)   # #F4E04D
DY_DEEP = (195, 155, 20, 255)
DY_DARK = (120, 85, 10, 255)

# Red Alert / Sparks
RED_HOT  = (255, 210, 220, 255)
RED_HI   = (255, 90, 110, 255)
RED_MAIN = (255, 51, 85, 255)   # #FF3355
RED_DEEP = (184, 29, 51, 255)

# Nanite Violet
VI_HOT  = (250, 230, 255, 255)
VI_HI   = (225, 160, 255, 255)
VI_MAIN = (192, 107, 255, 255)  # #C06BFF
VI_DEEP = (133, 38, 254, 255)   # #8526FE
VI_DARK = (77, 32, 122, 255)    # #4D207A

# Metals & Chassis
ST_HI   = (140, 155, 175, 255)
ST_MID  = (85, 95, 115, 255)
ST_DEEP = (45, 55, 70, 255)
ST_DARK = (28, 27, 48, 255)     # #1C1B30

GOLD_HI  = (255, 235, 130, 255)
GOLD_MID = (255, 195, 45, 255)
GOLD_DIM = (185, 130, 20, 255)

def draw_drone_chassis(p, ox, cx, cy, eye_expr="normal", lamp_col=POD_MAIN, arm_angle=0, thruster_h=2):
    # Cute round maintenance bot (approx 16w x 14h)
    # Outline pass
    for dy in range(-7, 7):
        for dx in range(-8, 9):
            d = (dx * dx) / 64.0 + (dy * dy) / 49.0
            if d <= 1.0:
                p[ox + cx + dx, cy + dy] = INK

    # Body fill
    for dy in range(-6, 6):
        for dx in range(-7, 8):
            d = (dx * dx) / 49.0 + (dy * dy) / 36.0
            if d <= 1.0:
                if dy < -1:
                    p[ox + cx + dx, cy + dy] = CR_HI if dy == -6 or dx == -4 else CR_MAIN
                elif dy in (-1, 0, 1):
                    # Peach accent waist stripe
                    p[ox + cx + dx, cy + dy] = PEACH_MAIN if dx < 4 else PEACH_DEEP
                else:
                    # Lower hull
                    p[ox + cx + dx, cy + dy] = CR_SHAD if dy < 4 else ST_DEEP

    # Top highlight
    for dx in range(-3, 3):
        p[ox + cx + dx, cy - 6] = CR_HOT

    # Big expressive eye lens (front center-left)
    if eye_expr == "normal":
        # Round cyan eye
        for ey in range(-2, 3):
            for ex in range(-2, 3):
                if abs(ex) + abs(ey) <= 3:
                    p[ox + cx + ex - 1, cy + ey - 1] = INK
        for ey in range(-1, 2):
            for ex in range(-1, 2):
                p[ox + cx + ex - 1, cy + ey - 1] = CY_MAIN
        p[ox + cx - 2, cy - 2] = WHITE
    elif eye_expr == "happy":
        # Happy curved slit eye ^
        for ex in range(-3, 2):
            p[ox + cx + ex, cy - 2] = INK
            p[ox + cx + ex, cy - 1] = MT_HOT
        p[ox + cx - 2, cy - 3] = INK
        p[ox + cx - 1, cy - 3] = MT_MAIN
    elif eye_expr == "hurt":
        # > < squint eye
        p[ox + cx - 3, cy - 2] = RED_MAIN
        p[ox + cx - 2, cy - 1] = RED_MAIN
        p[ox + cx - 3, cy]     = RED_MAIN
        p[ox + cx - 1, cy - 1] = INK
    elif eye_expr == "dead":
        # X eye
        p[ox + cx - 3, cy - 2] = INK
        p[ox + cx - 1, cy - 2] = INK
        p[ox + cx - 2, cy - 1] = INK
        p[ox + cx - 3, cy]     = INK
        p[ox + cx - 1, cy]     = INK

    # Pod-green status lamp (on top right shoulder)
    p[ox + cx + 4, cy - 7] = INK
    p[ox + cx + 5, cy - 7] = INK
    p[ox + cx + 4, cy - 6] = lamp_col
    p[ox + cx + 5, cy - 6] = WHITE if lamp_col == POD_MAIN else lamp_col

    # Tool arm (lower right)
    ax = cx + 5
    ay = cy + 3 + arm_angle
    p[ox + ax, ay] = INK
    p[ox + ax + 1, ay] = GOLD_MID
    p[ox + ax + 2, ay + 1] = INK
    p[ox + ax + 2, ay - 1] = INK
    p[ox + ax + 3, ay + 1] = GOLD_HI
    p[ox + ax + 3, ay - 1] = GOLD_HI

    # Bottom thruster vent & mint glow
    for tx in range(-2, 3):
        p[ox + cx + tx, cy + 6] = ST_DARK
    if thruster_h > 0:
        for ty in range(1, thruster_h + 1):
            for tx in range(-1, 2):
                p[ox + cx + tx, cy + 6 + ty] = MT_MAIN if ty == 1 else MT_HI
        p[ox + cx, cy + 7 + thruster_h] = MT_HOT

def craft_guard_drone():
    print("Crafting Guard Drone (hope/drone_vip*)...")
    hope_dir = os.path.join(ROOT_ASSETS, "hope")
    os.makedirs(hope_dir, exist_ok=True)

    # 1. hope/drone_vip.png: 32x32, 4 frames @ 8fps (128x32), looping
    im_idle = Image.new("RGBA", (32 * 4, 32), TRANS)
    p_idle = im_idle.load()
    y_bobs = [0, -1, 0, 1]
    arm_angs = [0, 1, 0, -1]
    for f in range(4):
        ox = f * 32
        cy = 16 + y_bobs[f]
        th_h = 3 if y_bobs[f] <= 0 else 2
        lamp_c = POD_MAIN if f % 2 == 0 else POD_HI
        draw_drone_chassis(p_idle, ox, 16, cy, eye_expr="normal", lamp_col=lamp_c, arm_angle=arm_angs[f], thruster_h=th_h)
    im_idle.save(os.path.join(hope_dir, "drone_vip.png"))

    # 2. hope/drone_vip_hit.png: 32x32, 3 frames @ 12fps (96x32), loop: false
    im_hit = Image.new("RGBA", (32 * 3, 32), TRANS)
    p_hit = im_hit.load()
    hit_offsets = [(-2, 0), (-3, -1), (-1, 0)]
    for f in range(3):
        ox = f * 32
        dx, dy = hit_offsets[f]
        lamp_c = RED_MAIN if f < 2 else DY_MAIN
        draw_drone_chassis(p_hit, ox, 16 + dx, 16 + dy, eye_expr="hurt", lamp_col=lamp_c, arm_angle=2, thruster_h=1)
        # Sparks shooting out
        sparks = [(8, 10), (24, 8), (10, 22), (25, 20)] if f == 0 else [(6, 8), (26, 6), (28, 22)]
        for sx, sy in sparks:
            if 0 <= sx < 32 and 0 <= sy < 32:
                p_hit[ox + sx, sy] = WHITE if f == 0 else DY_HI
                p_hit[ox + sx + 1, sy] = INK
    im_hit.save(os.path.join(hope_dir, "drone_vip_hit.png"))

    # 3. hope/drone_vip_saved.png: 32x32, 6 frames @ 12fps (192x32), loop: false
    im_saved = Image.new("RGBA", (32 * 6, 32), TRANS)
    p_saved = im_saved.load()
    for f in range(6):
        ox = f * 32
        if f == 0:
            draw_drone_chassis(p_saved, ox, 16, 16, eye_expr="happy", lamp_col=POD_MAIN, arm_angle=0, thruster_h=3)
        elif f == 1:
            draw_drone_chassis(p_saved, ox, 16, 15, eye_expr="happy", lamp_col=POD_HOT, arm_angle=-1, thruster_h=5)
            # Thruster blast flare
            for tx in range(-3, 4):
                p_saved[ox + 16 + tx, 22] = MT_HOT
        elif f == 2:
            # Tilt & dash forward
            draw_drone_chassis(p_saved, ox, 19, 13, eye_expr="happy", lamp_col=POD_HOT, arm_angle=-2, thruster_h=6)
            # Motion trail
            for tx in range(2, 10):
                p_saved[ox + tx, 15] = MT_MAIN
        elif f == 3:
            draw_drone_chassis(p_saved, ox, 24, 9, eye_expr="happy", lamp_col=POD_HOT, arm_angle=-2, thruster_h=7)
            for tx in range(6, 18):
                p_saved[ox + tx, 11] = MT_HI
        elif f == 4:
            # Exiting top right
            for tx in range(16, 30):
                p_saved[ox + tx, 5] = MT_HOT
                p_saved[ox + tx - 4, 6] = POD_MAIN
        elif f == 5:
            # Fading sparkles
            for sx, sy in [(22, 4), (26, 3), (28, 6)]:
                p_saved[ox + sx, sy] = POD_HI
    im_saved.save(os.path.join(hope_dir, "drone_vip_saved.png"))

    # 4. hope/drone_vip_lost.png: 32x32, 6 frames @ 12fps (192x32), loop: false
    im_lost = Image.new("RGBA", (32 * 6, 32), TRANS)
    p_lost = im_lost.load()
    for f in range(6):
        ox = f * 32
        if f == 0:
            draw_drone_chassis(p_lost, ox, 16, 16, eye_expr="dead", lamp_col=RED_MAIN, arm_angle=3, thruster_h=0)
            # Crack in hull
            p_lost[ox + 16, 14] = INK
            p_lost[ox + 17, 15] = INK
            p_lost[ox + 16, 16] = RED_HOT
        elif f == 1:
            # Blast burst
            for r in range(4, 9):
                for a in range(8):
                    ang = a * (math.pi / 4)
                    bx = int(16 + math.cos(ang) * r)
                    by = int(16 + math.sin(ang) * r)
                    p_lost[ox + bx, by] = DY_HI if r < 7 else RED_MAIN
            p_lost[ox + 16, 16] = WHITE
        elif f == 2:
            # Splitting fragments
            # Left hull piece
            for dy in range(-4, 3):
                for dx in range(-6, -1):
                    p_lost[ox + 13 + dx, 16 + dy] = CR_SHAD
            # Right hull piece
            for dy in range(-3, 4):
                for dx in range(1, 6):
                    p_lost[ox + 19 + dx, 16 + dy] = CR_SHAD
            # Fallen arm
            p_lost[ox + 22, 23] = GOLD_MID
            p_lost[ox + 23, 24] = INK
        elif f == 3:
            # Tumbling pieces further apart
            for dy in range(-2, 3):
                for dx in range(-3, 2):
                    p_lost[ox + 8 + dx, 20 + dy] = ST_DEEP
                    p_lost[ox + 24 + dx, 21 + dy] = ST_DEEP
            # Smoke puff
            for sx, sy in [(16, 12), (15, 13), (17, 13)]:
                p_lost[ox + sx, sy] = ST_MID
        elif f == 4:
            # Pieces hitting bottom
            p_lost[ox + 6, 27] = ST_DARK
            p_lost[ox + 7, 27] = ST_DEEP
            p_lost[ox + 26, 28] = ST_DARK
            p_lost[ox + 27, 28] = ST_DEEP
            p_lost[ox + 16, 10] = ST_HI
        elif f == 5:
            # Faint smoke specks
            p_lost[ox + 16, 8] = ST_MID
            p_lost[ox + 17, 9] = ST_MID
    im_lost.save(os.path.join(hope_dir, "drone_vip_lost.png"))

def craft_canisters():
    print("Crafting Canisters (hope/canister*)...")
    hope_dir = os.path.join(ROOT_ASSETS, "hope")
    os.makedirs(hope_dir, exist_ok=True)

    # 1. hope/canister.png: 24x32, 4 frames @ 6fps (96x32), looping
    # A sample canister with a green fill light & rising micro-bubbles
    im_can = Image.new("RGBA", (24 * 4, 32), TRANS)
    p_can = im_can.load()
    for f in range(4):
        ox = f * 24
        # Canister bounds: x in 5..18, y in 4..27
        # Caps: top 4..7, bottom 24..27
        # Top cap
        for y in range(4, 8):
            for x in range(6, 18):
                if y == 4 or x in (6, 17):
                    p_can[ox + x, y] = INK
                elif y == 5:
                    p_can[ox + x, y] = CR_HI if x < 12 else CR_MAIN
                else:
                    p_can[ox + x, y] = ST_MID
        p_can[ox + 11, 3] = INK
        p_can[ox + 12, 3] = INK
        p_can[ox + 11, 4] = GOLD_HI
        p_can[ox + 12, 4] = GOLD_HI

        # Bottom cap
        for y in range(24, 28):
            for x in range(6, 18):
                if y == 27 or x in (6, 17):
                    p_can[ox + x, y] = INK
                elif y == 26:
                    p_can[ox + x, y] = ST_DARK
                else:
                    p_can[ox + x, y] = ST_MID

        # Glass cylinder & Pod Green serum core (y: 8..23, x: 7..16)
        for y in range(8, 24):
            # Outer glass ink border
            p_can[ox + 6, y] = INK
            p_can[ox + 17, y] = INK
            # Glass highlight left
            p_can[ox + 7, y] = POD_HOT if y % 3 != 0 else WHITE
            # Glowing fluid core
            for x in range(8, 16):
                if x in (8, 9):
                    p_can[ox + x, y] = POD_MAIN
                elif x in (10, 11, 12):
                    p_can[ox + x, y] = POD_HI if (y + f) % 4 == 0 else POD_MAIN
                elif x in (13, 14):
                    p_can[ox + x, y] = POD_DEEP
                else:
                    p_can[ox + x, y] = POD_DARK

        # Rising micro-bubbles (cycle up across frames)
        b_positions = [
            (10, 20 - f * 3),
            (12, 22 - f * 4),
            (14, 18 - f * 2),
            (9,  15 - f * 3)
        ]
        for bx, by in b_positions:
            actual_y = 8 + (by - 8) % 15
            p_can[ox + bx, actual_y] = WHITE

        # Brass mounting struts
        for y in [9, 22]:
            p_can[ox + 5, y] = GOLD_MID
            p_can[ox + 18, y] = GOLD_MID
    im_can.save(os.path.join(hope_dir, "canister.png"))

    # 2. hope/canister_grab.png: 32x32, 6 frames @ 16fps (192x32), loop: false
    # Pops into a ring of light
    im_grab = Image.new("RGBA", (32 * 6, 32), TRANS)
    p_grab = im_grab.load()
    for f in range(6):
        ox = f * 32
        cx, cy = 16, 16
        if f == 0:
            # Bright flash core
            for y in range(8, 24):
                for x in range(10, 22):
                    d = math.hypot(x - cx, y - cy)
                    if d <= 6:
                        p_grab[ox + x, y] = WHITE
                    elif d <= 8:
                        p_grab[ox + x, y] = POD_MAIN
                    elif d <= 9:
                        p_grab[ox + x, y] = INK
        elif f == 1:
            # Concentric expanding burst
            for y in range(4, 28):
                for x in range(4, 28):
                    d = math.hypot(x - cx, y - cy)
                    if 5.0 <= d <= 7.5:
                        p_grab[ox + x, y] = POD_HOT
                    elif 7.5 < d <= 9.0:
                        p_grab[ox + x, y] = POD_MAIN
                    elif d <= 3.0:
                        p_grab[ox + x, y] = WHITE
            # 4 diagonal prongs
            for step in range(6, 11):
                for sx, sy in [(-1, -1), (1, -1), (-1, 1), (1, 1)]:
                    p_grab[ox + cx + sx * step, cy + sy * step] = POD_HI
        elif f == 2:
            # Expanding shockwave ring (radius ~10)
            for y in range(2, 30):
                for x in range(2, 30):
                    d = math.hypot(x - cx, y - cy)
                    if 9.0 <= d <= 11.0:
                        p_grab[ox + x, y] = POD_MAIN
                    elif 8.0 <= d < 9.0:
                        p_grab[ox + x, y] = WHITE
            # Sparks
            for a in range(8):
                ang = a * (math.pi / 4)
                sx = int(cx + math.cos(ang) * 12)
                sy = int(cy + math.sin(ang) * 12)
                p_grab[ox + sx, sy] = MT_HOT
        elif f == 3:
            # Dispersing ring (radius ~13)
            for a in range(16):
                ang = a * (math.pi / 8)
                sx = int(cx + math.cos(ang) * 13)
                sy = int(cy + math.sin(ang) * 13)
                if 0 <= sx < 32 and 0 <= sy < 32:
                    p_grab[ox + sx, sy] = POD_MAIN
                    p_grab[ox + sx + 1, sy] = POD_HOT if a % 2 == 0 else INK
        elif f == 4:
            # Sparkle motes
            for a in range(8):
                ang = a * (math.pi / 4) + 0.2
                sx = int(cx + math.cos(ang) * 14)
                sy = int(cy + math.sin(ang) * 14)
                if 0 <= sx < 32 and 0 <= sy < 32:
                    p_grab[ox + sx, sy] = POD_HI
        elif f == 5:
            # Fading glints
            for sx, sy in [(10, 10), (22, 11), (12, 21), (21, 20)]:
                p_grab[ox + sx, sy] = POD_DEEP
    im_grab.save(os.path.join(hope_dir, "canister_grab.png"))

def craft_challenges_objects():
    print("Crafting Challenge In-Game Objects...")
    hope_dir = os.path.join(ROOT_ASSETS, "hope")
    fx_dir = os.path.join(ROOT_ASSETS, "fx")
    os.makedirs(hope_dir, exist_ok=True)
    os.makedirs(fx_dir, exist_ok=True)

    # 1. hope/zone_emitter.png: 48x48, 6 frames @ 8fps (288x48), looping
    # Octagonal floor pressure plate / emitter pulsing with peach & mint energy
    im_zone = Image.new("RGBA", (48 * 6, 48), TRANS)
    p_zone = im_zone.load()
    cx, cy = 24, 24
    for f in range(6):
        ox = f * 48
        # Outer base plate outline (radius ~18)
        for y in range(4, 44):
            for x in range(4, 44):
                d = math.hypot(x - cx, y - cy)
                if d <= 19:
                    if d > 17:
                        p_zone[ox + x, y] = INK
                    elif d > 14:
                        p_zone[ox + x, y] = ST_DARK
                    elif d > 11:
                        p_zone[ox + x, y] = ST_MID if (x + y) % 2 == 0 else ST_DEEP
                    elif d > 7:
                        # Peach pulse ring (expanding phase)
                        pulse_r = 7.5 + ((f + d) % 4)
                        p_zone[ox + x, y] = PEACH_MAIN if abs(d - pulse_r) < 1.2 else PEACH_DEEP
                    else:
                        # Center holographic emitter lens
                        lens_d = math.hypot(x - cx, y - cy)
                        if lens_d <= 3:
                            p_zone[ox + x, y] = WHITE if f in (0, 3) else MT_HOT
                        elif lens_d <= 5:
                            p_zone[ox + x, y] = MT_MAIN
                        elif lens_d <= 7:
                            p_zone[ox + x, y] = MT_DEEP
        # Corner anchor bolts
        for bx, by in [(8, 8), (40, 8), (8, 40), (40, 40), (24, 5), (24, 42), (5, 24), (42, 24)]:
            p_zone[ox + bx, by] = GOLD_MID
            p_zone[ox + bx + 1, by] = INK
    im_zone.save(os.path.join(hope_dir, "zone_emitter.png"))

    # 2. fx/hunt_reticle.png: 48x48, 4 frames @ 8fps (192x48), looping
    # Peach target bracket that locks onto fleeing scientist
    im_hunt = Image.new("RGBA", (48 * 4, 48), TRANS)
    p_hunt = im_hunt.load()
    for f in range(4):
        ox = f * 48
        cx, cy = 24, 24
        # Radius breathes between 16 down to 13
        r = int(16 - f * 1.0)
        # 4 Corner brackets
        for sx, sy in [(-1, -1), (1, -1), (-1, 1), (1, 1)]:
            corner_x = cx + sx * r
            corner_y = cy + sy * r
            # Bracket lines length 6
            for l in range(7):
                # Horizontal arm
                hx = corner_x - sx * l
                hy = corner_y
                p_hunt[ox + hx, hy] = PEACH_MAIN if f % 2 == 0 else PEACH_HI
                p_hunt[ox + hx, hy + sy] = INK
                # Vertical arm
                vx = corner_x
                vy = corner_y - sy * l
                p_hunt[ox + vx, vy] = PEACH_MAIN if f % 2 == 0 else PEACH_HI
                p_hunt[ox + vx + sx, vy] = INK
            # Corner pip
            p_hunt[ox + corner_x, corner_y] = WHITE

        # Center lock reticle crosshair tick marks
        for step in range(3, 7):
            p_hunt[ox + cx + step, cy] = PEACH_DEEP
            p_hunt[ox + cx - step, cy] = PEACH_DEEP
            p_hunt[ox + cx, cy + step] = PEACH_DEEP
            p_hunt[ox + cx, cy - step] = PEACH_DEEP
        p_hunt[ox + cx, cy] = WHITE
    im_hunt.save(os.path.join(fx_dir, "hunt_reticle.png"))

    # 3. fx/elite_crown.png: 24x16, 4 frames @ 8fps (96x16), looping
    # Jagged bone crest in cool violet
    im_crown = Image.new("RGBA", (24 * 4, 16), TRANS)
    p_crown = im_crown.load()
    for f in range(4):
        ox = f * 24
        bob_y = [0, -1, 0, 1][f]
        # 3 Spikes: center tall (x: 10..13), left (x: 5..8), right (x: 15..18)
        # Center spike (y: 2..13)
        for y in range(2 + bob_y, 14 + bob_y):
            for x in range(10, 14):
                if y in (2 + bob_y, 3 + bob_y) and x in (11, 12):
                    p_crown[ox + x, y] = VI_HOT
                elif x in (10, 13) or y == 13 + bob_y:
                    p_crown[ox + x, y] = INK
                else:
                    p_crown[ox + x, y] = VI_MAIN if x == 11 else VI_DEEP
        # Left spike
        for y in range(5 + bob_y, 13 + bob_y):
            for x in range(5, 9):
                if y == 5 + bob_y and x == 6:
                    p_crown[ox + x, y] = VI_HI
                elif x in (5, 8) or y == 12 + bob_y:
                    p_crown[ox + x, y] = INK
                else:
                    p_crown[ox + x, y] = VI_MAIN
        # Right spike
        for y in range(5 + bob_y, 13 + bob_y):
            for x in range(15, 19):
                if y == 5 + bob_y and x == 17:
                    p_crown[ox + x, y] = VI_HI
                elif x in (15, 18) or y == 12 + bob_y:
                    p_crown[ox + x, y] = INK
                else:
                    p_crown[ox + x, y] = VI_DEEP
        # Bottom connecting bone bar
        for x in range(6, 18):
            p_crown[ox + x, 13 + bob_y] = INK
            p_crown[ox + x, 12 + bob_y] = VI_DEEP
    im_crown.save(os.path.join(fx_dir, "elite_crown.png"))

    # 4. fx/elite_crown_windup.png: 24x16, 4 frames @ 8fps (96x16), looping
    # Danger yellow variant for attack tell
    im_cwy = Image.new("RGBA", (24 * 4, 16), TRANS)
    p_cwy = im_cwy.load()
    for f in range(4):
        ox = f * 24
        bob_y = [0, 1, 0, -1][f]
        for y in range(2 + bob_y, 14 + bob_y):
            for x in range(10, 14):
                if y in (2 + bob_y, 3 + bob_y) and x in (11, 12):
                    p_cwy[ox + x, y] = WHITE
                elif x in (10, 13) or y == 13 + bob_y:
                    p_cwy[ox + x, y] = INK
                else:
                    p_cwy[ox + x, y] = DY_HOT if f % 2 == 0 else DY_MAIN
        for y in range(5 + bob_y, 13 + bob_y):
            for x in range(5, 9):
                if y == 5 + bob_y and x == 6:
                    p_cwy[ox + x, y] = DY_HI
                elif x in (5, 8) or y == 12 + bob_y:
                    p_cwy[ox + x, y] = INK
                else:
                    p_cwy[ox + x, y] = DY_MAIN
        for y in range(5 + bob_y, 13 + bob_y):
            for x in range(15, 19):
                if y == 5 + bob_y and x == 17:
                    p_cwy[ox + x, y] = DY_HI
                elif x in (15, 18) or y == 12 + bob_y:
                    p_cwy[ox + x, y] = INK
                else:
                    p_cwy[ox + x, y] = DY_DEEP
        for x in range(6, 18):
            p_cwy[ox + x, 13 + bob_y] = INK
            p_cwy[ox + x, 12 + bob_y] = DY_DEEP
    im_cwy.save(os.path.join(fx_dir, "elite_crown_windup.png"))

    # 5. fx/elite_aura.png: 64x64, 6 frames @ 10fps (384x64), looping
    # Cold violet haze under elite
    im_aura = Image.new("RGBA", (64 * 6, 64), TRANS)
    p_aura = im_aura.load()
    cx, cy = 32, 32
    for f in range(6):
        ox = f * 64
        # Swirling fog ring (inner empty r < 12, outer mist 14 <= r <= 26)
        for y in range(6, 58):
            for x in range(6, 58):
                d = math.hypot(x - cx, y - cy)
                ang = math.atan2(y - cy, x - cx)
                wave = math.sin(ang * 4.0 + f * 1.0) * 3.0
                effective_r = d + wave
                if 14 <= effective_r <= 25:
                    if (x + y + f) % 3 == 0:
                        p_aura[ox + x, y] = VI_MAIN
                    elif (x * 2 + y) % 5 == 0:
                        p_aura[ox + x, y] = VI_DEEP
                    elif effective_r > 23:
                        p_aura[ox + x, y] = INK if (x + y) % 2 == 0 else TRANS
                    else:
                        p_aura[ox + x, y] = VI_DARK
        # Swirling wisps
        for a in range(6):
            w_ang = a * (math.pi / 3) + f * 0.35
            wx = int(cx + math.cos(w_ang) * 18)
            wy = int(cy + math.sin(w_ang) * 18)
            p_aura[ox + wx, wy] = VI_HI
            p_aura[ox + wx + 1, wy] = INK
    im_aura.save(os.path.join(fx_dir, "elite_aura.png"))

def craft_icons_suite():
    print("Crafting UI Event & Reward Icons...")
    ui_dir = os.path.join(ROOT_ASSETS, "ui")
    os.makedirs(ui_dir, exist_ok=True)

    def draw_icon_frame(p, w=32, h=32):
        # 1px border with beveled corners
        for x in range(w):
            p[x, 0] = INK
            p[x, h - 1] = INK
        for y in range(h):
            p[0, y] = INK
            p[w - 1, y] = INK
        # Fill dark backing
        for y in range(1, h - 1):
            for x in range(1, w - 1):
                p[x, y] = (15, 14, 28, 255) # Near black abyss

    # 1. ui/event_holdZone.png: 32x32
    im = Image.new("RGBA", (32, 32), TRANS); p = im.load(); draw_icon_frame(p)
    cx, cy = 16, 16
    for y in range(4, 28):
        for x in range(4, 28):
            d = math.hypot(x - cx, y - cy)
            if 8.5 <= d <= 10.5:
                p[x, y] = PEACH_MAIN
            elif 4.5 <= d <= 6.5:
                p[x, y] = MT_MAIN
            elif d <= 2.5:
                p[x, y] = WHITE
    im.save(os.path.join(ui_dir, "event_holdZone.png"))

    # 2. ui/event_noDash.png: 32x32
    im = Image.new("RGBA", (32, 32), TRANS); p = im.load(); draw_icon_frame(p)
    # Boot silhouette (x: 8..23, y: 10..22)
    for y in range(10, 22):
        for x in range(8, 24):
            if (y < 16 and 9 <= x <= 15) or (y >= 16 and 8 <= x <= 22):
                p[x, y] = CR_MAIN
    # Thruster jet left
    for x in range(4, 8):
        p[x, 18] = MT_HOT
        p[x, 19] = MT_MAIN
    # Red prohibition slash across
    for i in range(20):
        px = 6 + i
        py = 6 + i
        p[px, py] = RED_MAIN
        p[px, py + 1] = RED_MAIN
        p[px + 1, py] = RED_MAIN
        p[px, py - 1] = INK
        p[px, py + 2] = INK
    im.save(os.path.join(ui_dir, "event_noDash.png"))

    # 3. ui/event_untouched.png: 32x32
    im = Image.new("RGBA", (32, 32), TRANS); p = im.load(); draw_icon_frame(p)
    # Shield bubble ring (r ~ 11)
    for y in range(4, 28):
        for x in range(4, 28):
            d = math.hypot(x - 16, y - 16)
            if 10.0 <= d <= 11.5:
                p[x, y] = CY_MAIN
            elif 9.0 <= d < 10.0:
                p[x, y] = WHITE
    # Pristine heart in center
    for y in range(10, 22):
        for x in range(10, 22):
            # Heart formula
            nx = (x - 16) / 5.0
            ny = (y - 15) / 5.0
            if (nx*nx + (ny - math.sqrt(abs(nx)))**2) <= 1.0:
                p[x, y] = RED_MAIN if y > 14 else RED_HI
    im.save(os.path.join(ui_dir, "event_untouched.png"))

    # 4. ui/event_hunt.png: 32x32
    im = Image.new("RGBA", (32, 32), TRANS); p = im.load(); draw_icon_frame(p)
    # Crosshair target ring
    for y in range(5, 27):
        for x in range(5, 27):
            d = math.hypot(x - 16, y - 16)
            if 8.5 <= d <= 10.0:
                p[x, y] = PEACH_MAIN
    for step in range(4, 13):
        p[16 + step, 16] = PEACH_HI; p[16 - step, 16] = PEACH_HI
        p[16, 16 + step] = PEACH_HI; p[16, 16 - step] = PEACH_HI
    # Target skull/dot center
    for y in range(14, 19):
        for x in range(14, 19):
            p[x, y] = WHITE
    im.save(os.path.join(ui_dir, "event_hunt.png"))

    # 5. ui/event_frenzy.png: 32x32
    im = Image.new("RGBA", (32, 32), TRANS); p = im.load(); draw_icon_frame(p)
    # Snarling skull with speed lines
    for y in range(9, 21):
        for x in range(11, 23):
            d = math.hypot(x - 17, y - 14)
            if d <= 5.5:
                p[x, y] = DY_HOT if y < 14 else DY_MAIN
    # Fangs
    for fx in [13, 16, 19]:
        p[fx, 20] = WHITE; p[fx, 21] = WHITE
    # Speed lines trailing left
    for ly in [10, 13, 16, 19]:
        for lx in range(4, 10):
            p[lx, ly] = RED_MAIN if lx % 2 == 0 else DY_MAIN
    im.save(os.path.join(ui_dir, "event_frenzy.png"))

    # 6. ui/event_collector.png: 32x32
    im = Image.new("RGBA", (32, 32), TRANS); p = im.load(); draw_icon_frame(p)
    # Canister in center
    for y in range(10, 22):
        for x in range(13, 19):
            if y in (10, 21) or x in (13, 18):
                p[x, y] = INK
            elif y in (11, 20):
                p[x, y] = ST_MID
            else:
                p[x, y] = POD_MAIN if x < 16 else POD_HI
    # 4 Converging magnetic arrows
    for step in range(3, 8):
        p[8 + step, 16] = POD_HOT
        p[24 - step, 16] = POD_HOT
        p[16, 8 + step] = POD_HOT
        p[16, 24 - step] = POD_HOT
    im.save(os.path.join(ui_dir, "event_collector.png"))

    # 7. ui/event_closeCall.png: 32x32
    im = Image.new("RGBA", (32, 32), TRANS); p = im.load(); draw_icon_frame(p)
    # Two arrows nearly touching
    # Left arrow pointing right
    for x in range(5, 15):
        p[x, 13] = MT_MAIN
        p[x, 14] = MT_MAIN
    for i in range(4):
        p[14 - i, 11 + i] = MT_HI
        p[14 - i, 16 - i] = MT_HI
    # Right arrow pointing left
    for x in range(17, 27):
        p[x, 17] = DY_MAIN
        p[x, 18] = DY_MAIN
    for i in range(4):
        p[17 + i, 15 + i] = DY_HI
        p[17 + i, 20 - i] = DY_HI
    # Center friction spark
    p[15, 14] = WHITE; p[16, 15] = WHITE; p[15, 16] = WHITE
    im.save(os.path.join(ui_dir, "event_closeCall.png"))

    # 8. ui/event_keepAway.png: 32x32
    im = Image.new("RGBA", (32, 32), TRANS); p = im.load(); draw_icon_frame(p)
    # VIP Drone in center with pod green lamp
    draw_drone_chassis(p, 0, 16, 16, eye_expr="normal", lamp_col=POD_MAIN, arm_angle=0, thruster_h=2)
    # Shield ring enclosing it
    for y in range(4, 28):
        for x in range(4, 28):
            d = math.hypot(x - 16, y - 16)
            if 11.5 <= d <= 13.0 and (x + y) % 2 == 0:
                p[x, y] = PEACH_MAIN
    im.save(os.path.join(ui_dir, "event_keepAway.png"))

    # 9. ui/event_elite.png: 32x32
    im = Image.new("RGBA", (32, 32), TRANS); p = im.load(); draw_icon_frame(p)
    # Triple violet bone crest with gold star
    for y in range(8, 22):
        for x in range(8, 24):
            # 3 Spikes
            if (x in (15, 16) and y >= 8) or (x in (10, 11) and y >= 12) or (x in (20, 21) and y >= 12):
                p[x, y] = VI_HOT if y < 11 else VI_MAIN
            elif y in (19, 20) and 9 <= x <= 22:
                p[x, y] = VI_DEEP
    # Gold star emblem
    p[15, 15] = GOLD_HI; p[16, 15] = GOLD_HI
    p[15, 16] = WHITE;   p[16, 16] = WHITE
    im.save(os.path.join(ui_dir, "event_elite.png"))

    # 10. ui/event_vent.png: 32x32
    im = Image.new("RGBA", (32, 32), TRANS); p = im.load(); draw_icon_frame(p)
    # Vent grille left (x: 4..8)
    for y in range(6, 26):
        p[6, y] = ST_MID
        if y % 3 == 0:
            for x in range(4, 9):
                p[x, y] = INK
    # Steam / water currents blasting right
    for y in [10, 14, 18, 22]:
        for x in range(9, 27):
            if (x + y) % 3 != 0:
                p[x, y] = CY_MAIN if x < 18 else CY_HI
    im.save(os.path.join(ui_dir, "event_vent.png"))

    # Rewards (24x24 each):
    # 11. ui/reward_pick.png: 24x24
    im = Image.new("RGBA", (24, 24), TRANS); p = im.load(); draw_icon_frame(p, 24, 24)
    # Golden reward card / token with star
    for y in range(4, 20):
        for x in range(6, 18):
            if y in (4, 19) or x in (6, 17):
                p[x, y] = INK
            elif y in (5, 6):
                p[x, y] = GOLD_HI
            else:
                p[x, y] = GOLD_MID
    # Star in center
    p[11, 10] = WHITE; p[12, 10] = WHITE
    p[10, 11] = WHITE; p[11, 11] = GOLD_HI; p[12, 11] = GOLD_HI; p[13, 11] = WHITE
    p[11, 12] = WHITE; p[12, 12] = WHITE
    im.save(os.path.join(ui_dir, "reward_pick.png"))

    # 12. ui/reward_heal.png: 24x24
    im = Image.new("RGBA", (24, 24), TRANS); p = im.load(); draw_icon_frame(p, 24, 24)
    # Mint med-kit cross
    for y in range(5, 19):
        for x in range(5, 19):
            if (9 <= x <= 14 and 6 <= y <= 17) or (6 <= x <= 17 and 9 <= y <= 14):
                if x in (6, 17) or y in (6, 17) or (x in (9, 14) and (y < 9 or y > 14)) or (y in (9, 14) and (x < 9 or x > 14)):
                    p[x, y] = INK
                elif y in (7, 10) or x in (7, 10):
                    p[x, y] = WHITE
                else:
                    p[x, y] = MT_MAIN
    im.save(os.path.join(ui_dir, "reward_heal.png"))

    # 13. ui/reward_levelUp.png: 24x24
    im = Image.new("RGBA", (24, 24), TRANS); p = im.load(); draw_icon_frame(p, 24, 24)
    # Triple golden chevrons pointing UP ^^^
    for c_i, base_y in enumerate([6, 10, 14]):
        col = GOLD_HI if c_i == 0 else GOLD_MID
        for w in range(6):
            p[11 - w, base_y + w] = col
            p[12 + w, base_y + w] = col
            p[11 - w, base_y + w + 1] = INK
            p[12 + w, base_y + w + 1] = INK
    im.save(os.path.join(ui_dir, "reward_levelUp.png"))

if __name__ == "__main__":
    craft_guard_drone()
    craft_canisters()
    craft_challenges_objects()
    craft_icons_suite()
    print("All Challenge & Event Assets Generated Successfully!")
