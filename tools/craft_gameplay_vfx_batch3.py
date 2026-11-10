#!/usr/bin/env python3
"""
tools/craft_gameplay_vfx_batch3.py
High-Quality Master Art Pass for In-World Combat VFX Suite (Batch 3).
Authored with 16-bit arcade rendering, multi-layered pixel shading, 1px #07060F ink contours,
100% binary alpha, and strict adherence to the 24-color Cassette-Futurist palette.

Batch 3 Assets:
1. assets/fx/fx_barnacle_orbit.png (96x24, 4 frames of 24x24 @ 10 fps, anchor [12, 12])
   - Armored deep-sea crustacean acorn barnacle spinning through the water.
2. assets/fx/fx_slip_wake.png (128x32, 4 frames of 32x32 @ 12 fps, anchor [16, 16])
   - Stinging bioluminescent slipstream cavitation wake with venomous nematocysts.
3. assets/fx/fx_scald_aura.png (480x80, 6 frames of 80x80 @ 12 fps, anchor [40, 40])
   - Convective hydrothermal boiling vent ring with surging steam plumes and thermal lobes.
4. assets/fx/fx_popped_rivets.png (96x24, 4 frames of 24x24 @ 14 fps, anchor [12, 12])
   - Industrial sheared hull rivets spinning violently with friction streaks and sparks.
5. assets/fx/fx_deadeye_reticle.png (128x32, 4 frames of 32x32 @ 10 fps, anchor [16, 16])
   - Cassette-futurist CRT HUD targeting reticle with lock-on brackets and precision crosshairs.
6. assets/fx/fx_fizzy_burst.png (128x32, 4 frames of 32x32 @ 12 fps, anchor [16, 16])
   - Effervescent hydrodynamic bubble cluster burst for dash recharge.
"""

import os
import math
from PIL import Image, ImageDraw

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_ASSETS = os.path.join(SCRIPT_DIR, "..", "assets")

# Palette constants strictly conforming to 24-color Cassette-Futurist palette & ART-GUARDRAILS
# Strictly NO danger yellow #F4E04D on player/item effects
INK        = (7, 6, 15, 255)       # #07060F comic contour
TRANS      = (0, 0, 0, 0)
WHITE      = (255, 255, 255, 255)

# Mint & Hero Tones
MINT_HI    = (217, 255, 243, 255)  # #D9FFF3
MINT_MAIN  = (124, 245, 208, 255)  # #7CF5D0
MINT_SHADE = (63, 201, 164, 255)   # #3FC9A4
MINT_DEEP  = (43, 130, 112, 255)   # #2B8270

# Cryo & Water Tones
CRYO_HI    = (159, 232, 255, 255)  # #9FE8FF
CRYO_MID   = (127, 230, 255, 255)  # #7FE6FF
CRYO_DRK   = (56, 130, 158, 255)   # #38829E

# Steel & Abyss Hull
HULL_HI    = (154, 150, 190, 255)  # #9A96BE
HULL_MID   = (70, 75, 120, 255)    # #464B78
HULL_PLATE = (35, 32, 85, 255)     # #232055
HULL_DEEP  = (22, 20, 58, 255)     # #16143A

# Rupture Red & Flame
RED_HOT    = (255, 64, 88, 255)    # #FF4058
RED_RUPT   = (194, 24, 58, 255)    # #C2183A
RED_DEEP   = (153, 20, 51, 255)    # #991433
RED_MEAT   = (167, 59, 96, 255)    # #A73B60

# Gold & Plasma
GOLD_BRT   = (255, 194, 51, 255)   # #FFC233
GOLD_CRIT  = (255, 224, 58, 255)   # #FFE03A
AMBER_MID  = (210, 145, 60, 255)   # #D2913C
PLASMA_ORG = (255, 138, 26, 255)   # #FF8A1A
HOPE_PEACH = (255, 179, 107, 255)  # #FFB36B

# Radiation Green
RAD_BRT    = (168, 255, 62, 255)   # #A8FF3E
RAD_MID    = (77, 158, 52, 255)    # #4D9E34

# Nanite / Visceral Violet
VIOLET_HI  = (192, 132, 252, 255)  # #C084FC
VIOLET_MID = (107, 59, 167, 255)   # #6B3BA7
VIOLET_DRK = (47, 43, 107, 255)    # #2F2B6B

def put_safe(img, x, y, col):
    """Safely plots a pixel within image boundaries."""
    ix, iy = int(round(x)), int(round(y))
    if 0 <= ix < img.size[0] and 0 <= iy < img.size[1]:
        img.putpixel((ix, iy), col)

def draw_circle_lobed(img, cx, cy, r, fill_col, outline_col=INK):
    """Draws a pixelated circle with guaranteed 1px ink outline."""
    ir = int(math.ceil(r))
    # First pass: outline
    for dy in range(-ir - 1, ir + 2):
        for dx in range(-ir - 1, ir + 2):
            d = math.hypot(dx, dy)
            if r <= d <= r + 1.2:
                put_safe(img, cx + dx, cy + dy, outline_col)
    # Second pass: fill
    for dy in range(-ir, ir + 1):
        for dx in range(-ir, ir + 1):
            if math.hypot(dx, dy) < r:
                put_safe(img, cx + dx, cy + dy, fill_col)

def outline_non_transparent(img, outline_col=INK):
    """Applies a tight 1px comic ink contour around all non-transparent pixels."""
    w, h = img.size
    pixels = img.load()
    to_outline = []
    for y in range(h):
        for x in range(w):
            if pixels[x, y][3] == 0:
                # Check 4-way neighbors
                for dx, dy in ((-1,0), (1,0), (0,-1), (0,1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h and pixels[nx, ny][3] == 255 and pixels[nx, ny] != outline_col:
                        to_outline.append((x, y))
                        break
    for ox, oy in to_outline:
        pixels[ox, oy] = outline_col

# ==============================================================================
# 1. BARNACLE ORBIT (assets/fx/fx_barnacle_orbit.png, 96x24, 4 frames of 24x24)
# ==============================================================================
def craft_barnacle_orbit():
    fw, fh, frames = 24, 24, 4
    sheet = Image.new("RGBA", (fw * frames, fh), TRANS)

    for i in range(frames):
        frame = Image.new("RGBA", (fw, fh), TRANS)
        cx, cy = 12, 12
        angle = i * (math.pi / 2.0) # 360-degree tumbling orbit

        # Outer calcified shell cone (5 jagged plates)
        # We plot the mineral conical structure
        for dy in range(-9, 10):
            for dx in range(-9, 10):
                # Rotate local coords
                rx = dx * math.cos(angle) - dy * math.sin(angle)
                ry = dx * math.sin(angle) + dy * math.cos(angle)
                dist = math.hypot(rx, ry)
                
                # Five-lobed barnacle plate shape
                theta = math.atan2(ry, rx)
                cone_radius = 7.5 + 1.8 * math.cos(5.0 * theta)
                
                if dist < cone_radius:
                    # Shading based on depth and plate angle
                    if dist < 2.8:
                        # Central aperture valve
                        valve_col = VIOLET_HI if i % 2 == 0 else RED_HOT
                        frame.putpixel((cx + dx, cy + dy), valve_col)
                    elif dist < 3.8:
                        # Inner fleshy ring
                        frame.putpixel((cx + dx, cy + dy), VIOLET_MID)
                    elif dist > cone_radius - 1.5:
                        # Deep crevice base
                        frame.putpixel((cx + dx, cy + dy), HULL_PLATE)
                    elif ry < -1:
                        # Top lit ridge
                        frame.putpixel((cx + dx, cy + dy), HULL_HI)
                    else:
                        # Midtone shell plate
                        frame.putpixel((cx + dx, cy + dy), HULL_MID)

        # Bioluminescent sensory eye in aperture
        put_safe(frame, cx, cy, MINT_MAIN)
        put_safe(frame, cx - 1, cy, WHITE)

        # Cavitation micro-bubbles trailing orbital spin
        bubble_dir = angle + math.pi + 0.4
        bx1 = cx + math.cos(bubble_dir) * 9.0
        by1 = cy + math.sin(bubble_dir) * 9.0
        bx2 = cx + math.cos(bubble_dir + 0.5) * 11.5
        by2 = cy + math.sin(bubble_dir + 0.5) * 11.5
        put_safe(frame, bx1, by1, CRYO_MID)
        put_safe(frame, bx1 + 1, by1, CRYO_HI)
        put_safe(frame, bx2, by2, CRYO_HI)

        outline_non_transparent(frame, INK)
        sheet.paste(frame, (i * fw, 0))

    out_path = os.path.join(ROOT_ASSETS, "fx", "fx_barnacle_orbit.png")
    sheet.save(out_path)
    print(f"Saved: {out_path} ({sheet.size})")

# ==============================================================================
# 2. SLIP WAKE (assets/fx/fx_slip_wake.png, 128x32, 4 frames of 32x32)
# ==============================================================================
def craft_slip_wake():
    fw, fh, frames = 32, 32, 4
    sheet = Image.new("RGBA", (fw * frames, fh), TRANS)

    for i in range(frames):
        frame = Image.new("RGBA", (fw, fh), TRANS)
        cx, cy = 16, 16
        u = i / (frames - 1.0) # 0.0 to 1.0

        # Swirling hydrodynamic cavitation wake with venomous nematocyst tendrils
        max_r = 7.0 + 7.5 * math.sin(u * math.pi * 0.8 + 0.2)
        n_tendrils = 6

        # Draw expanding swirl tentacles
        for t_idx in range(n_tendrils):
            t_ang = t_idx * (2.0 * math.pi / n_tendrils) + u * 1.5
            steps = 14
            for s in range(steps):
                step_f = s / float(steps)
                dist = step_f * max_r
                spiral_ang = t_ang + step_f * 1.8
                px = cx + math.cos(spiral_ang) * dist
                py = cy + math.sin(spiral_ang) * dist

                # Thickness decreases with length
                thickness = 1.6 * (1.0 - step_f * 0.6)
                if u > 0.7:
                    thickness *= (1.0 - (u - 0.7) / 0.3)

                col = MINT_MAIN
                if step_f > 0.6:
                    col = VIOLET_HI if (t_idx % 2 == 0) else CRYO_MID
                elif step_f > 0.3:
                    col = MINT_SHADE
                else:
                    col = MINT_HI if u < 0.5 else MINT_MAIN

                for tx in range(-int(thickness), int(thickness) + 1):
                    for ty in range(-int(thickness), int(thickness) + 1):
                        if math.hypot(tx, ty) <= thickness:
                            put_safe(frame, px + tx, py + ty, col)

        # Core bioluminescent vortex flash (strong in frame 0-1, fades in 2-3)
        core_r = max(1.0, 5.0 * (1.0 - u * 0.8))
        if u < 0.75:
            for dy in range(-int(core_r), int(core_r) + 1):
                for dx in range(-int(core_r), int(core_r) + 1):
                    if math.hypot(dx, dy) < core_r:
                        put_safe(frame, cx + dx, cy + dy, MINT_HI if u < 0.4 else MINT_MAIN)
            put_safe(frame, cx, cy, WHITE)

        # Micro-bubbles scattering outward
        n_bubbles = int(8 * (1.0 - u * 0.4))
        for b in range(n_bubbles):
            b_ang = b * 2.39996 + u * 2.0 # golden ratio angle
            b_dist = (4.0 + b * 1.6) * (0.8 + u * 1.0)
            if b_dist < 15.0:
                bx = cx + math.cos(b_ang) * b_dist
                by = cy + math.sin(b_ang) * b_dist
                put_safe(frame, bx, by, CRYO_HI if b % 2 == 0 else MINT_HI)

        outline_non_transparent(frame, INK)
        sheet.paste(frame, (i * fw, 0))

    out_path = os.path.join(ROOT_ASSETS, "fx", "fx_slip_wake.png")
    sheet.save(out_path)
    print(f"Saved: {out_path} ({sheet.size})")

# ==============================================================================
# 3. SCALD AURA (assets/fx/fx_scald_aura.png, 480x80, 6 frames of 80x80)
# ==============================================================================
def craft_scald_aura():
    fw, fh, frames = 80, 80, 6
    sheet = Image.new("RGBA", (fw * frames, fh), TRANS)
    cx, cy = 40, 40
    base_radius = 32.0 # Ring diameter ~64px fits cleanly inside 80x80 frame

    for i in range(frames):
        frame = Image.new("RGBA", (fw, fh), TRANS)
        rot_offset = i * (2.0 * math.pi / frames)

        # 16 convective boiling lobes along circumference
        num_lobes = 14
        for lobe in range(num_lobes):
            lobe_ang = rot_offset + lobe * (2.0 * math.pi / num_lobes)
            # Pulsing radius per lobe
            lobe_dist = base_radius + 2.5 * math.sin(lobe * 3.0 + i * 2.0)
            lobe_r = 5.0 + 1.5 * math.cos(lobe * 2.0 - i * 1.5)

            lx = cx + math.cos(lobe_ang) * lobe_dist
            ly = cy + math.sin(lobe_ang) * lobe_dist

            # Draw outer thermal envelope
            draw_circle_lobed(frame, lx, ly, lobe_r, RED_RUPT, INK)

            # Draw mid plasma body
            draw_circle_lobed(frame, lx, ly, lobe_r * 0.7, PLASMA_ORG, RED_DEEP)

            # Draw incandescent core
            draw_circle_lobed(frame, lx, ly, lobe_r * 0.4, GOLD_CRIT, PLASMA_ORG)
            put_safe(frame, lx, ly, WHITE)

            # Rising steam billow curls escaping outwards
            steam_dist = lobe_dist + lobe_r + 2.0 + (i % 3) * 1.2
            if steam_dist < 38.0:
                sx = cx + math.cos(lobe_ang + 0.1) * steam_dist
                sy = cy + math.sin(lobe_ang + 0.1) * steam_dist
                put_safe(frame, sx, sy, HOPE_PEACH)
                put_safe(frame, sx + 1, sy, WHITE)

        # Inner thermal convection currents (bridges between lobes)
        for ang_deg in range(0, 360, 4):
            rad = math.radians(ang_deg)
            curr_r = base_radius - 2.0 + 1.2 * math.sin(rad * 8.0 + rot_offset * 3.0)
            px = cx + math.cos(rad) * curr_r
            py = cy + math.sin(rad) * curr_r
            put_safe(frame, px, py, RED_HOT)
            if ang_deg % 8 == 0:
                put_safe(frame, px, py, GOLD_BRT)

        outline_non_transparent(frame, INK)
        sheet.paste(frame, (i * fw, 0))

    out_path = os.path.join(ROOT_ASSETS, "fx", "fx_scald_aura.png")
    sheet.save(out_path)
    print(f"Saved: {out_path} ({sheet.size})")

# ==============================================================================
# 4. POPPED RIVETS (assets/fx/fx_popped_rivets.png, 96x24, 4 frames of 24x24)
# ==============================================================================
def craft_popped_rivets():
    fw, fh, frames = 24, 24, 4
    sheet = Image.new("RGBA", (fw * frames, fh), TRANS)

    for i in range(frames):
        frame = Image.new("RGBA", (fw, fh), TRANS)
        cx, cy = 12, 12
        angle = i * (math.pi / 2.0) # Tumbling spin

        # Industrial Hexagonal Bolt Head + Threaded Shank
        bolt_w, bolt_h = 7.0, 5.0
        shank_len = 6.0

        cos_a = math.cos(angle)
        sin_a = math.sin(angle)

        # Draw sheared shank
        for s in range(int(shank_len)):
            for sw in range(-1, 2):
                sx_local = -s - 2.0
                sy_local = sw
                rx = cx + sx_local * cos_a - sy_local * sin_a
                ry = cy + sx_local * sin_a + sy_local * cos_a
                col = HULL_PLATE if (s % 2 == 0) else HULL_MID
                put_safe(frame, rx, ry, col)

        # Draw hexagonal bolt head
        for dy in range(-int(bolt_h // 2), int(bolt_h // 2) + 1):
            for dx in range(-int(bolt_w // 2), int(bolt_w // 2) + 1):
                rx = cx + dx * cos_a - dy * sin_a
                ry = cy + dx * sin_a + dy * cos_a
                if dx == -int(bolt_w // 2) or dx == int(bolt_w // 2):
                    col = HULL_DEEP
                elif dy < 0:
                    col = HULL_HI # Top bevel
                else:
                    col = HULL_MID
                put_safe(frame, rx, ry, col)

        # Specular glint on bolt head
        put_safe(frame, cx - sin_a * 1.5, cy + cos_a * 1.5, WHITE)

        # Electric friction velocity streak & sheared burrs behind shank
        streak_len = 5 + i * 2
        for st in range(1, streak_len + 1):
            sx = cx - cos_a * (shank_len + st * 1.2)
            sy = cy - sin_a * (shank_len + st * 1.2)
            col = GOLD_BRT if st < 3 else PLASMA_ORG
            put_safe(frame, sx, sy, col)
            if st < 3:
                put_safe(frame, sx, sy - 1, WHITE)

        # Flying metal spark particles
        sp_ang1 = angle + math.pi + 0.6
        sp_ang2 = angle + math.pi - 0.6
        put_safe(frame, cx + math.cos(sp_ang1) * 8.0, cy + math.sin(sp_ang1) * 8.0, GOLD_CRIT)
        put_safe(frame, cx + math.cos(sp_ang2) * 9.0, cy + math.sin(sp_ang2) * 9.0, WHITE)

        outline_non_transparent(frame, INK)
        sheet.paste(frame, (i * fw, 0))

    out_path = os.path.join(ROOT_ASSETS, "fx", "fx_popped_rivets.png")
    sheet.save(out_path)
    print(f"Saved: {out_path} ({sheet.size})")

# ==============================================================================
# 5. DEADEYE RETICLE (assets/fx/fx_deadeye_reticle.png, 128x32, 4 frames of 32x32)
# ==============================================================================
def craft_deadeye_reticle():
    fw, fh, frames = 32, 32, 4
    sheet = Image.new("RGBA", (fw * frames, fh), TRANS)

    for i in range(frames):
        frame = Image.new("RGBA", (fw, fh), TRANS)
        cx, cy = 16, 16

        # Progress: 0 = Acquiring, 1 = Tracking, 2 = Locking, 3 = FULL LOCK
        bracket_dist = [12, 10, 8, 7][i]
        arm_len = [4, 4, 3, 3][i]
        col_main = [MINT_SHADE, MINT_MAIN, CRYO_MID, MINT_HI][i]
        col_core = [MINT_MAIN, CRYO_HI, WHITE, WHITE][i]

        # 4 Corner L-Brackets (Cassette-Futurist CRT HUD)
        for sx in (-1, 1):
            for sy in (-1, 1):
                bx = cx + sx * bracket_dist
                by = cy + sy * bracket_dist
                # Corner point
                put_safe(frame, bx, by, col_core)
                # Horizontal arm
                for h in range(1, arm_len + 1):
                    put_safe(frame, bx - sx * h, by, col_main)
                # Vertical arm
                for v in range(1, arm_len + 1):
                    put_safe(frame, bx, by - sy * v, col_main)

        # Cardinal Rangefinder Tick Marks
        tick_dist = bracket_dist - 2
        for sx, sy in ((-1,0), (1,0), (0,-1), (0,1)):
            put_safe(frame, cx + sx * tick_dist, cy + sy * tick_dist, col_main)

        # Central Crosshairs & Lock Target
        if i == 0:
            # Faint 3px center dot
            put_safe(frame, cx, cy, MINT_MAIN)
        elif i == 1:
            # Crosshair ticks (length 2)
            put_safe(frame, cx, cy, col_core)
            for d in (-2, -1, 1, 2):
                put_safe(frame, cx + d, cy, MINT_MAIN)
                put_safe(frame, cx, cy + d, MINT_MAIN)
        elif i == 2:
            # Diamond reticle (radius 3)
            for d in range(-3, 4):
                put_safe(frame, cx + d, cy, CRYO_MID)
                put_safe(frame, cx, cy + d, CRYO_MID)
            for dx, dy in ((-2,0),(2,0),(0,-2),(0,2),(-1,-1),(1,-1),(-1,1),(1,1)):
                put_safe(frame, cx + dx, cy + dy, MINT_HI)
            put_safe(frame, cx, cy, WHITE)
        elif i == 3:
            # FULL LOCK: Intense incandescent central diamond + precision laser needles
            for d in range(-5, 6):
                put_safe(frame, cx + d, cy, CRYO_MID)
                put_safe(frame, cx, cy + d, CRYO_MID)
            for dx in range(-2, 3):
                for dy in range(-2, 3):
                    if abs(dx) + abs(dy) <= 2:
                        put_safe(frame, cx + dx, cy + dy, MINT_HI)
            put_safe(frame, cx, cy, WHITE)
            put_safe(frame, cx + 1, cy, WHITE)
            put_safe(frame, cx - 1, cy, WHITE)
            put_safe(frame, cx, cy + 1, WHITE)
            put_safe(frame, cx, cy - 1, WHITE)
            # Corner lock diamonds
            for sx in (-1, 1):
                for sy in (-1, 1):
                    put_safe(frame, cx + sx * 5, cy + sy * 5, col_core)

        outline_non_transparent(frame, INK)
        sheet.paste(frame, (i * fw, 0))

    out_path = os.path.join(ROOT_ASSETS, "fx", "fx_deadeye_reticle.png")
    sheet.save(out_path)
    print(f"Saved: {out_path} ({sheet.size})")

# ==============================================================================
# 6. FIZZY BURST (assets/fx/fx_fizzy_burst.png, 128x32, 4 frames of 32x32)
# ==============================================================================
def craft_fizzy_burst():
    fw, fh, frames = 32, 32, 4
    sheet = Image.new("RGBA", (fw * frames, fh), TRANS)

    for i in range(frames):
        frame = Image.new("RGBA", (fw, fh), TRANS)
        cx, cy = 16, 16
        u = i / (frames - 1.0) # 0.0 to 1.0

        # Cluster of 10 effervescent hydrodynamic bubbles
        bubbles = [
            # (base_x, base_y, max_r, col_hi, col_mid)
            (-5,  4, 4.0, WHITE, CRYO_HI),
            ( 4,  3, 4.5, WHITE, MINT_HI),
            (-1, -4, 5.0, WHITE, CRYO_MID),
            (-7, -2, 3.5, MINT_HI, MINT_SHADE),
            ( 6, -3, 3.8, CRYO_HI, CRYO_MID),
            ( 1,  6, 3.0, MINT_HI, MINT_MAIN),
            (-3,  8, 2.5, WHITE, CRYO_HI),
            ( 7,  5, 2.8, CRYO_HI, CRYO_DRK),
            (-8,  3, 2.2, MINT_MAIN, MINT_DEEP),
            ( 0, -8, 3.2, WHITE, CRYO_MID),
        ]

        # Draw expanding bubbles
        for bx, by, br, chi, cmid in bubbles:
            # Bubbles expand and rise buoyantly
            dist_mult = 0.5 + 1.2 * u
            rise = u * 4.0
            cur_x = cx + bx * dist_mult
            cur_y = cy + by * dist_mult - rise

            # Radius pulses and then shrinks in late frames as they pop
            if u < 0.4:
                cur_r = br * (0.6 + u * 1.0)
            elif u < 0.8:
                cur_r = br * (1.0 - (u - 0.4) * 0.4)
            else:
                cur_r = max(0.8, br * (0.6 - (u - 0.8) * 2.0))

            if cur_r >= 1.0:
                # Bubble body
                draw_circle_lobed(frame, cur_x, cur_y, cur_r, cmid, INK)
                # Specular crescent highlight
                if cur_r >= 2.0:
                    put_safe(frame, cur_x - cur_r * 0.35, cur_y - cur_r * 0.35, chi)
                    put_safe(frame, cur_x - cur_r * 0.35 + 1, cur_y - cur_r * 0.35, WHITE)
                else:
                    put_safe(frame, cur_x, cur_y, chi)

        # Micro-fizz effervescent droplets
        n_fizz = int(12 * (1.0 - u * 0.5))
        for f in range(n_fizz):
            f_ang = f * 1.8 + u * 3.0
            f_dist = (3.0 + f * 1.3) * (0.6 + u * 1.4)
            if f_dist < 15.0:
                fx = cx + math.cos(f_ang) * f_dist
                fy = cy + math.sin(f_ang) * f_dist - u * 5.0
                put_safe(frame, fx, fy, WHITE if f % 2 == 0 else CRYO_HI)

        outline_non_transparent(frame, INK)
        sheet.paste(frame, (i * fw, 0))

    out_path = os.path.join(ROOT_ASSETS, "fx", "fx_fizzy_burst.png")
    sheet.save(out_path)
    print(f"Saved: {out_path} ({sheet.size})")

def main():
    print("==================================================")
    print("  CRAFTING IN-WORLD COMBAT VFX SUITE (BATCH 3)    ")
    print("==================================================")
    craft_barnacle_orbit()
    craft_slip_wake()
    craft_scald_aura()
    craft_popped_rivets()
    craft_deadeye_reticle()
    craft_fizzy_burst()
    print("\nAll 6 Batch 3 Combat VFX sheets generated successfully!")

if __name__ == "__main__":
    main()
