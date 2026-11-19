#!/usr/bin/env python3
"""
tools/craft_door_art.py
Crafts authentic 16-bit arcade pixel-art section bulkhead door hatches (ROADMAP 3.1):
1. hatch_flooded.png (64x64): Submarine pressure bulkhead hatch with brass 8-spoke handwheel,
                              depth/pressure gauge, rivets, and water condensation drips.
2. hatch_vents.png (64x64): High-hazard thermal exhaust hatch with horizontal heat louvers,
                            glowing thermal furnace core, diagonal hazard stripes, and steam valves.
3. hatch_quiet.png (64x64): Reinforced hermetic quarantine airlock with 4 heavy orthogonal dog clamps,
                            machined concentric vault plate, transverse locking bar, and seal status pip.

Strict Guardrails:
- Exact 64x64 pixels, 1 frame each
- 100% binary alpha ({0, 255})
- 1px #0B0A1F silhouette ink outline
- NO prohibited colors (#7CF5D0 mint, #F4E04D danger yellow)
- Chunky, readable 16-bit neo-retro arcade aesthetic
"""

import os
import math
from PIL import Image

PROJECT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUTPUT_DIR = os.path.join(PROJECT_DIR, "assets", "ui", "doors")
os.makedirs(OUTPUT_DIR, exist_ok=True)

INK = (11, 10, 31, 255)         # #0B0A1F
TRANS = (0, 0, 0, 0)

PROHIBITED = {
    (124, 245, 208),  # #7CF5D0
    (244, 224, 77),   # #F4E04D
}

def check_no_prohibited(img, name):
    for y in range(img.height):
        for x in range(img.width):
            p = img.getpixel((x, y))
            if p[3] == 255:
                rgb = (p[0], p[1], p[2])
                if rgb in PROHIBITED:
                    raise ValueError(f"Prohibited color {rgb} found in {name} at ({x}, {y})!")

def enforce_silhouette_ink(img):
    w, h = img.size
    px = img.load()
    edges = []
    for y in range(h):
        for x in range(w):
            if px[x, y][3] == 255:
                is_edge = False
                for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                    nx, ny = x + dx, y + dy
                    if nx < 0 or nx >= w or ny < 0 or ny >= h or px[nx, ny][3] == 0:
                        is_edge = True
                        break
                if is_edge:
                    edges.append((x, y))
    for x, y in edges:
        px[x, y] = INK
    return img

def put_px(px, x, y, col, w=64, h=64):
    if 0 <= x < w and 0 <= y < h:
        px[x, y] = col

def draw_circle_filled(px, cx, cy, r, col, w=64, h=64):
    r2 = r * r
    min_x = max(0, int(math.floor(cx - r)))
    max_x = min(w - 1, int(math.ceil(cx + r)))
    min_y = max(0, int(math.floor(cy - r)))
    max_y = min(h - 1, int(math.ceil(cy + r)))
    for y in range(min_y, max_y + 1):
        for x in range(min_x, max_x + 1):
            dx = x - cx
            dy = y - cy
            if dx * dx + dy * dy <= r2:
                px[x, y] = col

def draw_ring_filled(px, cx, cy, r_in, r_out, col, w=64, h=64):
    r_in2 = r_in * r_in
    r_out2 = r_out * r_out
    min_x = max(0, int(math.floor(cx - r_out)))
    max_x = min(w - 1, int(math.ceil(cx + r_out)))
    min_y = max(0, int(math.floor(cy - r_out)))
    max_y = min(h - 1, int(math.ceil(cy + r_out)))
    for y in range(min_y, max_y + 1):
        for x in range(min_x, max_x + 1):
            dx = x - cx
            dy = y - cy
            d2 = dx * dx + dy * dy
            if r_in2 <= d2 <= r_out2:
                px[x, y] = col

def draw_bolt(px, bx, by, c_hi, c_mid, c_sh):
    """Draws a 3x3 industrial hex bolt with directional highlight."""
    put_px(px, bx - 1, by - 1, c_hi)
    put_px(px, bx,     by - 1, c_hi)
    put_px(px, bx + 1, by - 1, c_mid)
    put_px(px, bx - 1, by,     c_hi)
    put_px(px, bx,     by,     c_mid)
    put_px(px, bx + 1, by,     c_sh)
    put_px(px, bx - 1, by + 1, c_mid)
    put_px(px, bx,     by + 1, c_sh)
    put_px(px, bx + 1, by + 1, INK)

# ==============================================================================
# 1. FLOODED DOOR HATCH
# ==============================================================================
def craft_flooded_hatch():
    img = Image.new("RGBA", (64, 64), TRANS)
    px = img.load()
    cx, cy = 31.5, 31.5

    # Palette
    C_OUTER_HI  = (75, 110, 138, 255)  # #4B6E8A (top-left highlight)
    C_OUTER_MID = (45, 72, 94, 255)    # #2D485E (mid teal-steel)
    C_OUTER_LO  = (28, 46, 61, 255)    # #1C2E3D (shadow steel)
    C_OUTER_DRK = (20, 32, 43, 255)    # #14202B (deep shade)
    
    C_PLATE_HI  = (38, 62, 82, 255)    # #263E52
    C_PLATE_MID = (24, 40, 54, 255)    # #182836
    C_PLATE_LO  = (16, 27, 36, 255)    # #101B24

    # Brass wheel colors
    BRASS_SPEC  = (245, 207, 104, 255) # #F5CF68
    BRASS_HI    = (224, 168, 46, 255)  # #E0A82E
    BRASS_MID   = (200, 116, 46, 255)  # #C8742E
    BRASS_LO    = (140, 76, 24, 255)   # #8C4C18
    BRASS_DRK   = (84, 40, 8, 255)     # #542808

    # Water colors
    WATER_HI    = (79, 180, 240, 255)  # #4FB4F0
    WATER_MID   = (46, 127, 184, 255)  # #2E7FB8
    WATER_LO    = (26, 66, 96, 255)    # #1A4260

    # 1. Base bulkhead disc (radius 29.5)
    for y in range(64):
        for x in range(64):
            dx = x - cx
            dy = y - cy
            d2 = dx * dx + dy * dy
            if d2 <= 29.5 * 29.5:
                # Directional lighting angle: top-left (-1, -1)
                dot = (-dx - dy) / (math.sqrt(d2) + 0.001)
                if d2 >= 23.5 * 23.5:
                    # Outer bulkhead ring
                    if dot > 0.4:
                        px[x, y] = C_OUTER_HI
                    elif dot > -0.3:
                        px[x, y] = C_OUTER_MID
                    elif dot > -0.8:
                        px[x, y] = C_OUTER_LO
                    else:
                        px[x, y] = C_OUTER_DRK
                elif d2 >= 21.0 * 21.0:
                    # Recessed dark gasket seam
                    px[x, y] = INK
                else:
                    # Recessed door plate
                    if dot > 0.2:
                        px[x, y] = C_PLATE_HI
                    elif dot > -0.5:
                        px[x, y] = C_PLATE_MID
                    else:
                        px[x, y] = C_PLATE_LO

    # 2. 12 Perimeter hex bolts with brass wash
    for i in range(12):
        angle = i * (2 * math.pi / 12)
        bx = int(round(cx + 26.2 * math.cos(angle)))
        by = int(round(cy + 26.2 * math.sin(angle)))
        draw_bolt(px, bx, by, BRASS_HI, BRASS_MID, BRASS_LO)

    # 3. Inner plate quadrant seams
    for r in range(6, 21):
        put_px(px, int(round(cx + r)), int(round(cy)), C_PLATE_LO)
        put_px(px, int(round(cx - r)), int(round(cy)), C_PLATE_LO)
        put_px(px, int(round(cx)), int(round(cy + r)), C_PLATE_LO)
        put_px(px, int(round(cx)), int(round(cy - r)), C_PLATE_LO)

    # 4. Brass Handwheel Drop Shadow (cast down-right by +2px)
    wheel_r_out = 13.5
    wheel_r_in  = 10.5
    for y in range(64):
        for x in range(64):
            dx = x - (cx + 1.5)
            dy = y - (cy + 2.0)
            d2 = dx * dx + dy * dy
            # Shadow for wheel rim
            if wheel_r_in * wheel_r_in <= d2 <= wheel_r_out * wheel_r_out:
                if px[x, y] != INK:
                    px[x, y] = INK
            # Shadow for center hub
            if d2 <= 5.0 * 5.0:
                if px[x, y] != INK:
                    px[x, y] = INK

    # 5. Handwheel 8 Spokes
    for i in range(8):
        angle = i * (math.pi / 4)
        cos_a = math.cos(angle)
        sin_a = math.sin(angle)
        # Cast shadow for spoke
        for step in range(3, 12):
            sx = int(round(cx + step * cos_a + 1.2))
            sy = int(round(cy + step * sin_a + 1.8))
            put_px(px, sx, sy, INK)
        # Main spoke
        for step in range(3, 12):
            sx = int(round(cx + step * cos_a))
            sy = int(round(cy + step * sin_a))
            col = BRASS_HI if (-cos_a - sin_a > 0) else BRASS_MID
            put_px(px, sx, sy, col)
            # Spoke thickness
            perp_x = -sin_a
            perp_y = cos_a
            px1 = int(round(sx + 0.8 * perp_x))
            py1 = int(round(sy + 0.8 * perp_y))
            put_px(px, px1, py1, BRASS_LO)

    # 6. Handwheel Outer Rim
    for y in range(64):
        for x in range(64):
            dx = x - cx
            dy = y - cy
            d2 = dx * dx + dy * dy
            if wheel_r_in * wheel_r_in <= d2 <= wheel_r_out * wheel_r_out:
                dot = (-dx - dy) / (math.sqrt(d2) + 0.001)
                dist_to_center = math.sqrt(d2)
                # Outer edge of rim
                if dist_to_center >= 12.8:
                    if dot > 0.3:
                        px[x, y] = BRASS_SPEC
                    elif dot > -0.2:
                        px[x, y] = BRASS_HI
                    else:
                        px[x, y] = BRASS_MID
                elif dist_to_center <= 11.2:
                    # Inner edge of rim
                    if dot > 0.3:
                        px[x, y] = BRASS_MID
                    else:
                        px[x, y] = BRASS_LO
                else:
                    # Core rim ring
                    if dot > 0.4:
                        px[x, y] = BRASS_HI
                    elif dot > -0.3:
                        px[x, y] = BRASS_MID
                    elif dot > -0.7:
                        px[x, y] = BRASS_LO
                    else:
                        px[x, y] = BRASS_DRK

    # Handwheel Rim 8 Grip Knobs / Studs
    for i in range(8):
        angle = i * (math.pi / 4) + (math.pi / 8)
        kx = int(round(cx + 12.0 * math.cos(angle)))
        ky = int(round(cy + 12.0 * math.sin(angle)))
        put_px(px, kx, ky, BRASS_SPEC)
        put_px(px, kx + 1, ky + 1, BRASS_DRK)

    # 7. Center Hub & Brass Axle Bolt
    draw_circle_filled(px, cx, cy, 4.5, BRASS_MID)
    draw_circle_filled(px, cx - 1, cy - 1, 3.0, BRASS_HI)
    put_px(px, int(cx - 1), int(cy - 1), BRASS_SPEC)
    draw_bolt(px, int(cx), int(cy), BRASS_SPEC, BRASS_HI, BRASS_LO)

    # 8. Analog Depth Gauge (Upper-right: centered at (43, 20))
    gx, gy, gr = 43.0, 19.5, 5.5
    # Gauge shadow
    draw_circle_filled(px, gx + 1, gy + 1, gr + 0.5, INK)
    # Brass gauge bezel ring
    draw_circle_filled(px, gx, gy, gr, BRASS_MID)
    draw_circle_filled(px, gx - 0.5, gy - 0.5, gr - 1.0, BRASS_HI)
    # Dial face
    draw_circle_filled(px, gx, gy, gr - 2.0, (14, 22, 28, 255))
    # Dial ticks & glass highlight
    put_px(px, int(gx - 2), int(gy - 1), WATER_HI)
    put_px(px, int(gx), int(gy - 2), (200, 220, 230, 255))
    put_px(px, int(gx + 2), int(gy - 1), (180, 200, 210, 255))
    # Gauge needle pointing up-right into danger
    put_px(px, int(gx), int(gy), BRASS_SPEC)
    put_px(px, int(gx + 1), int(gy - 1), BRASS_HI)
    put_px(px, int(gx + 2), int(gy - 2), BRASS_HI)

    # 9. Water Droplets & Condensation Streaks
    droplets = [
        # (x, y, length)
        (32, 53, 4),
        (26, 51, 3),
        (38, 52, 3),
        (20, 43, 2),
        (45, 27, 3),
        (16, 28, 2),
    ]
    for dx, dy, length in droplets:
        for step in range(length):
            c = WATER_HI if step == length - 1 else (WATER_MID if step == 0 else WATER_LO)
            put_px(px, dx, dy + step, c)
            put_px(px, dx + 1, dy + step, INK)

    # Wet sheen reflections on top bulkhead rim
    for wx in range(24, 38):
        put_px(px, wx, 4, WATER_HI)
        put_px(px, wx, 5, C_OUTER_HI)

    enforce_silhouette_ink(img)
    check_no_prohibited(img, "hatch_flooded.png")
    return img

# ==============================================================================
# 2. VENTS DOOR HATCH
# ==============================================================================
def craft_vents_hatch():
    img = Image.new("RGBA", (64, 64), TRANS)
    px = img.load()
    cx, cy = 31.5, 31.5

    # Palette
    C_OUTER_HI  = (82, 98, 109, 255)   # #52626D
    C_OUTER_MID = (46, 58, 66, 255)    # #2E3A42
    C_OUTER_LO  = (28, 37, 43, 255)    # #1C252B
    C_OUTER_DRK = (16, 22, 26, 255)    # #10161A

    # Hazard stripes colors
    HAZARD_HI   = (240, 154, 79, 255)  # #F09A4F (bright hazard orange)
    HAZARD_MID  = (232, 112, 32, 255)  # #E87020 (rich hazard orange)
    HAZARD_LO   = (200, 80, 24, 255)   # #C85018 (dark hazard orange)
    HAZARD_BLK  = INK

    # Fire / Glow colors behind vents
    GLOW_CORE   = (255, 164, 74, 255)  # #FFA44A (white-hot amber)
    GLOW_MID    = (232, 90, 24, 255)   # #E85A18 (blazing orange)
    GLOW_LO     = (200, 58, 16, 255)   # #C83A10 (deep red-orange)
    GLOW_EMBER  = (102, 21, 5, 255)    # #661505 (dark combustion ember)

    # Brass valve fittings
    BRASS_HI    = (224, 168, 46, 255)  # #E0A82E
    BRASS_MID   = (200, 116, 46, 255)  # #C8742E

    # 1. Base bulkhead disc with hazard stripes on outer rim
    for y in range(64):
        for x in range(64):
            dx = x - cx
            dy = y - cy
            d2 = dx * dx + dy * dy
            if d2 <= 29.5 * 29.5:
                # Outer bevel rim (radius 22.5 to 29.5)
                if d2 >= 22.5 * 22.5:
                    # Diagonal hazard stripes pattern: (x + y) // 6 % 2
                    stripe = ((x + y) // 5) % 2 == 0
                    dot = (-dx - dy) / (math.sqrt(d2) + 0.001)
                    if stripe:
                        # Orange stripe
                        if dot > 0.3:
                            px[x, y] = HAZARD_HI
                        elif dot > -0.3:
                            px[x, y] = HAZARD_MID
                        else:
                            px[x, y] = HAZARD_LO
                    else:
                        # Dark soot black stripe
                        if dot > 0.4:
                            px[x, y] = C_OUTER_MID
                        else:
                            px[x, y] = HAZARD_BLK
                elif d2 >= 20.0 * 20.0:
                    # Heavy heat-tempered gasket recess
                    px[x, y] = INK
                else:
                    # Base door plate surrounding vent chamber
                    px[x, y] = C_OUTER_LO

    # 2. 8 Heavy blast clamp blocks on outer rim
    for i in range(8):
        angle = i * (math.pi / 4)
        bx = int(round(cx + 25.5 * math.cos(angle)))
        by = int(round(cy + 25.5 * math.sin(angle)))
        draw_bolt(px, bx, by, C_OUTER_HI, C_OUTER_MID, INK)

    # 3. Recessed Central Thermal Vent Chamber (Octagon / rounded rect 28x28)
    vent_x0, vent_x1 = 18, 45
    vent_y0, vent_y1 = 18, 45

    # Glowing heat chamber background
    for y in range(vent_y0, vent_y1 + 1):
        for x in range(vent_x0, vent_x1 + 1):
            # Clip corners of vent chamber to form octagonal blast grille
            corner_dist = 0
            if x < 21 and y < 21:
                corner_dist = (21 - x) + (21 - y)
            elif x > 42 and y < 21:
                corner_dist = (x - 42) + (21 - y)
            elif x < 21 and y > 42:
                corner_dist = (21 - x) + (y - 42)
            elif x > 42 and y > 42:
                corner_dist = (x - 42) + (y - 42)

            if corner_dist > 3:
                continue

            # Core heat radial gradient
            heat_dist = math.sqrt((x - cx) ** 2 + (y - cy) ** 2)
            if heat_dist < 6.0:
                px[x, y] = GLOW_CORE
            elif heat_dist < 11.0:
                px[x, y] = GLOW_MID
            elif heat_dist < 15.0:
                px[x, y] = GLOW_LO
            else:
                px[x, y] = GLOW_EMBER

    # 4. Heavy Steel Exhaust Louvers / Slats (Horizontal)
    # 5 thick slats spaced across the glowing chamber
    louver_ys = [20, 25, 30, 35, 40]
    for ly in louver_ys:
        for x in range(vent_x0 + 1, vent_x1):
            # Check octagonal bounds
            if (ly < 21 and (x < 21 or x > 42)) or (ly > 40 and (x < 21 or x > 42)):
                continue
            # Slat top specular edge
            put_px(px, x, ly, C_OUTER_HI)
            # Slat main face
            put_px(px, x, ly + 1, C_OUTER_MID)
            put_px(px, x, ly + 2, C_OUTER_LO)
            # Slat underside shadow
            put_px(px, x, ly + 3, INK)

    # 5. Central Vertical Reinforcing Spine / Strut
    for y in range(vent_y0, vent_y1 + 1):
        # Center bar (width 3px)
        put_px(px, 30, y, C_OUTER_HI)
        put_px(px, 31, y, C_OUTER_MID)
        put_px(px, 32, y, C_OUTER_LO)
        put_px(px, 33, y, INK)

    # Center spine bolts at intersection of each louver
    for ly in louver_ys:
        put_px(px, 31, ly + 1, BRASS_HI)
        put_px(px, 32, ly + 1, BRASS_MID)

    # 6. Vent Frame Heavy Steel Bevel & Shadow Border
    for x in range(vent_x0 - 1, vent_x1 + 2):
        put_px(px, x, vent_y0 - 1, INK)
        put_px(px, x, vent_y1 + 1, C_OUTER_HI)
    for y in range(vent_y0 - 1, vent_y1 + 2):
        put_px(px, vent_x0 - 1, y, INK)
        put_px(px, vent_x1 + 1, y, C_OUTER_HI)

    # 7. Dual Steam Relief Valves / Pipes (Upper-Left at (18, 13) and Upper-Right at (45, 13))
    for vx in [18, 45]:
        # Pipe stem
        for vy in range(9, 14):
            put_px(px, vx - 1, vy, C_OUTER_HI)
            put_px(px, vx, vy, C_OUTER_MID)
            put_px(px, vx + 1, vy, INK)
        # Hex valve cap
        draw_bolt(px, vx, 9, BRASS_HI, BRASS_MID, INK)

    # 8. Carbon scorch marks on top rim
    for sx, sy in [(28, 14), (29, 13), (34, 14), (35, 13), (31, 12), (32, 12)]:
        put_px(px, sx, sy, INK)

    enforce_silhouette_ink(img)
    check_no_prohibited(img, "hatch_vents.png")
    return img

# ==============================================================================
# 3. QUIET DOOR HATCH
# ==============================================================================
def craft_quiet_hatch():
    img = Image.new("RGBA", (64, 64), TRANS)
    px = img.load()
    cx, cy = 31.5, 31.5

    # Palette
    C_OUTER_HI  = (143, 184, 170, 255) # #8FB8AA (light sage highlight)
    C_OUTER_MID = (91, 122, 112, 255)  # #5B7A70 (lab green steel)
    C_OUTER_LO  = (56, 78, 70, 255)    # #384E46 (deep sage metal)
    C_OUTER_DRK = (35, 51, 45, 255)    # #23332D (shadow sage)
    C_SPEC      = (189, 212, 203, 255) # #BDD4CB (specular rim glint)

    # Vault plate brushed metal
    V_HI        = (136, 163, 153, 255) # #88A399
    V_MID       = (98, 122, 114, 255)  # #627A72
    V_LO        = (70, 91, 84, 255)    # #465B54
    V_DRK       = (48, 66, 60, 255)    # #30423C

    # Dog clamp dark alloy
    CLAMP_HI    = (126, 150, 142, 255) # #7E968E
    CLAMP_MID   = (81, 102, 94, 255)   # #51665E
    CLAMP_LO    = (38, 51, 46, 255)    # #26332E

    # Seal status gem (safe quiet green)
    GEM_HI      = (168, 208, 192, 255) # #A8D0C0
    GEM_MID     = (143, 184, 170, 255) # #8FB8AA
    GEM_LO      = (50, 82, 72, 255)    # #325248

    # 1. Base bulkhead disc with concentric machined rings
    for y in range(64):
        for x in range(64):
            dx = x - cx
            dy = y - cy
            d2 = dx * dx + dy * dy
            if d2 <= 29.5 * 29.5:
                dot = (-dx - dy) / (math.sqrt(d2) + 0.001)
                dist = math.sqrt(d2)
                # Outer bevel rim (radius 23.5 to 29.5)
                if dist >= 23.5:
                    if dot > 0.4:
                        px[x, y] = C_SPEC if dist >= 27.5 else C_OUTER_HI
                    elif dot > -0.2:
                        px[x, y] = C_OUTER_MID
                    elif dot > -0.7:
                        px[x, y] = C_OUTER_LO
                    else:
                        px[x, y] = C_OUTER_DRK
                elif dist >= 21.0:
                    # Neoprene gasket groove
                    px[x, y] = INK
                else:
                    # Concentric machined circular vault plate
                    ring_band = int(dist) % 4
                    if ring_band == 0:
                        px[x, y] = V_LO
                    elif ring_band == 1:
                        px[x, y] = V_MID if dot > 0 else V_LO
                    elif ring_band == 2:
                        px[x, y] = V_HI if dot > 0.2 else V_MID
                    else:
                        px[x, y] = V_DRK

    # 2. Concentric grooved rings on the vault plate
    draw_ring_filled(px, cx, cy, 14.5, 15.5, INK)
    draw_ring_filled(px, cx - 0.5, cy - 0.5, 15.5, 16.2, V_HI)
    draw_ring_filled(px, cx, cy, 8.5, 9.5, INK)
    draw_ring_filled(px, cx - 0.5, cy - 0.5, 9.5, 10.2, V_HI)

    # 3. 4 Heavy Orthogonal Clamping Dogs (Top, Bottom, Left, Right)
    # Each clamp is an angular steel dog biting onto the rim with dual hinge bolts
    # TOP CLAMP (centered at x=31.5, biting down from y=4 to y=15)
    for y in range(4, 15):
        for x in range(28, 36):
            if y <= 7:
                # Clamp anchor bracket
                col = CLAMP_HI if x < 32 else CLAMP_MID
                put_px(px, x, y, col)
            elif y <= 11:
                # Dog neck
                if 29 <= x <= 34:
                    col = CLAMP_HI if x < 31 else (CLAMP_MID if x < 33 else CLAMP_LO)
                    put_px(px, x, y, col)
            else:
                # Clamping tooth
                if 30 <= x <= 33:
                    put_px(px, x, y, C_SPEC if y == 12 and x == 30 else CLAMP_MID)
    draw_bolt(px, 30, 6, C_SPEC, CLAMP_HI, INK)
    draw_bolt(px, 33, 6, CLAMP_HI, CLAMP_MID, INK)

    # BOTTOM CLAMP (centered at x=31.5, biting up from y=49 to y=60)
    for y in range(49, 60):
        for x in range(28, 36):
            if y >= 56:
                col = CLAMP_MID if x < 32 else CLAMP_LO
                put_px(px, x, y, col)
            elif y >= 52:
                if 29 <= x <= 34:
                    col = CLAMP_MID if x < 32 else CLAMP_LO
                    put_px(px, x, y, col)
            else:
                if 30 <= x <= 33:
                    put_px(px, x, y, CLAMP_HI if x == 30 else CLAMP_MID)
    draw_bolt(px, 30, 57, CLAMP_HI, CLAMP_MID, INK)
    draw_bolt(px, 33, 57, CLAMP_MID, CLAMP_LO, INK)

    # LEFT CLAMP (centered at y=31.5, biting right from x=4 to x=15)
    for x in range(4, 15):
        for y in range(28, 36):
            if x <= 7:
                col = CLAMP_HI if y < 32 else CLAMP_MID
                put_px(px, x, y, col)
            elif x <= 11:
                if 29 <= y <= 34:
                    col = CLAMP_HI if y < 31 else (CLAMP_MID if y < 33 else CLAMP_LO)
                    put_px(px, x, y, col)
            else:
                if 30 <= y <= 33:
                    put_px(px, x, y, C_SPEC if x == 12 and y == 30 else CLAMP_MID)
    draw_bolt(px, 6, 30, C_SPEC, CLAMP_HI, INK)
    draw_bolt(px, 6, 33, CLAMP_HI, CLAMP_MID, INK)

    # RIGHT CLAMP (centered at y=31.5, biting left from x=49 to x=60)
    for x in range(49, 60):
        for y in range(28, 36):
            if x >= 56:
                col = CLAMP_MID if y < 32 else CLAMP_LO
                put_px(px, x, y, col)
            elif x >= 52:
                if 29 <= y <= 34:
                    col = CLAMP_MID if y < 32 else CLAMP_LO
                    put_px(px, x, y, col)
            else:
                if 30 <= y <= 33:
                    put_px(px, x, y, CLAMP_HI if y == 30 else CLAMP_MID)
    draw_bolt(px, 57, 30, CLAMP_HI, CLAMP_MID, INK)
    draw_bolt(px, 57, 33, CLAMP_MID, CLAMP_LO, INK)

    # 4. Transverse Locking Arm / Dogging Bar (Across horizontal center)
    bar_x0, bar_x1 = 15, 48
    bar_y0, bar_y1 = 29, 34
    # Cast drop shadow down 2px
    for x in range(bar_x0, bar_x1 + 1):
        for y in range(bar_y1 + 1, bar_y1 + 3):
            put_px(px, x + 1, y, INK)

    # Bar body
    for x in range(bar_x0, bar_x1 + 1):
        # Top highlight
        put_px(px, x, bar_y0, C_SPEC if x < 32 else C_OUTER_HI)
        put_px(px, x, bar_y0 + 1, C_OUTER_HI)
        # Mid face
        put_px(px, x, bar_y0 + 2, C_OUTER_MID)
        put_px(px, x, bar_y0 + 3, C_OUTER_LO)
        # Bottom edge
        put_px(px, x, bar_y1, C_OUTER_DRK)

    # Locking bar end pins & locking cams
    for end_x in [bar_x0, bar_x1]:
        draw_bolt(px, end_x, 31, C_SPEC, C_OUTER_HI, INK)

    # 5. Center Rotary Hub / Mechanism Boss
    draw_circle_filled(px, cx + 1, cy + 1, 6.5, INK)
    draw_circle_filled(px, cx, cy, 6.0, C_OUTER_MID)
    draw_circle_filled(px, cx - 1, cy - 1, 4.5, C_OUTER_HI)
    put_px(px, int(cx - 1), int(cy - 1), C_SPEC)
    draw_bolt(px, int(cx), int(cy), C_SPEC, C_OUTER_HI, INK)

    # 6. Hermetic Seal Status Indicator Module (Above center hub at y=20)
    sx0, sx1 = 27, 36
    sy0, sy1 = 18, 23
    # Module shadow
    for x in range(sx0, sx1 + 2):
        put_px(px, x, sy1 + 1, INK)
    # Module frame
    for y in range(sy0, sy1 + 1):
        for x in range(sx0, sx1 + 1):
            if x == sx0 or y == sy0:
                px[x, y] = C_OUTER_HI
            elif x == sx1 or y == sy1:
                px[x, y] = INK
            else:
                px[x, y] = C_OUTER_DRK

    # Safe quiet status gem (centered at (31.5, 20.5))
    put_px(px, 30, 20, GEM_HI)
    put_px(px, 31, 20, GEM_HI)
    put_px(px, 32, 20, GEM_MID)
    put_px(px, 33, 20, GEM_MID)
    put_px(px, 30, 21, GEM_MID)
    put_px(px, 31, 21, GEM_MID)
    put_px(px, 32, 21, GEM_LO)
    put_px(px, 33, 21, GEM_LO)

    enforce_silhouette_ink(img)
    check_no_prohibited(img, "hatch_quiet.png")
    return img

def main():
    print("Crafting Section Doors Hatch Art (ROADMAP 3.1)...")
    
    img_flooded = craft_flooded_hatch()
    path_flooded = os.path.join(OUTPUT_DIR, "hatch_flooded.png")
    img_flooded.save(path_flooded, "PNG")
    print(f"Saved: {path_flooded} ({img_flooded.size})")

    img_vents = craft_vents_hatch()
    path_vents = os.path.join(OUTPUT_DIR, "hatch_vents.png")
    img_vents.save(path_vents, "PNG")
    print(f"Saved: {path_vents} ({img_vents.size})")

    img_quiet = craft_quiet_hatch()
    path_quiet = os.path.join(OUTPUT_DIR, "hatch_quiet.png")
    img_quiet.save(path_quiet, "PNG")
    print(f"Saved: {path_quiet} ({img_quiet.size})")

    print("\nAll 3 section doors hatch assets crafted successfully!")

if __name__ == "__main__":
    main()
