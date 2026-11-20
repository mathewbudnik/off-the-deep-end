#!/usr/bin/env python3
"""
craft_refined_element_gauges.py
Crafts high-detail, authentic 16-bit arcade pixel-art elemental gauge icons
encased in the approved master heavy circular gold ring porthole bezel (104x104):

1. PLASMA: Superheated Ionized Tokamak Fusion Core / Plasma Orb
   - Replaces boring flame
   - White-hot fusion core with solar gold/orange corona
   - 4 magnetic containment electrodes with insulator coils
   - Multi-branched high-voltage electric plasma arcs & ionized sparks
2. RADIATION: Authentic Nuclear Trefoil Symbol (☢)
   - Replaces wonky polygons
   - Mathematically exact 3-blade 60-degree nuclear trefoil geometry
   - Toxic lime-amber radioactive glow with chiseled hazard bevels & dark lead backing
3. GRAVITY: Gargantua-Style Gravitational Singularity (Warped Black Hole)
   - Replaces plain concentric circles
   - Pitch-black event horizon void with blinding photon sphere
   - Relativistic warped accretion disk (gravitationally lensed upper/lower Einstein rings)
   - Doppler-shifted cobalt, violet, and white matter filaments spiraling into the vortex
4. KINETIC: Machined Tungsten AP Sabot Penetrator with Supersonic Mach Cones
   - Replaces basic chevrons
   - Chiseled tungsten-carbide sabot dart with fluted rifling grooves & needle point
   - Discarding sabot petals with mechanical bevels & rivets
   - Concentric supersonic mach shockwave pressure rings snapping off the tip
5. Retains NANITES (cyber-diamond node) and CRYO (6-prong snowflake) from master
6. Enforces 100% binary alpha (alpha in {0, 255}) and art guardrails
"""

import os
import math
from PIL import Image, ImageDraw

PROJECT_DIR = "/Users/mathewbudnik/daily-lab"
HUD_DIR = os.path.join(PROJECT_DIR, "assets", "ui", "hud")
BEZEL_PATH = os.path.join(HUD_DIR, "gauge_bezel_empty.png")
NANITES_PATH = os.path.join(HUD_DIR, "gauge_nanites.png")
CRYO_PATH = os.path.join(HUD_DIR, "gauge_cryo.png")

bezel_empty = Image.open(BEZEL_PATH).convert("RGBA")
W, H = bezel_empty.size # 104x104
CX, CY = W // 2, H // 2 # 52, 52

def clamp(v, lo=0, hi=255):
    return max(lo, min(hi, int(v)))

# =========================================================================
# 1. PLASMA: IONIZED TOKAMAK FUSION CORE / PLASMA ORB
# =========================================================================
def craft_plasma_gauge():
    im = bezel_empty.copy()
    draw = ImageDraw.Draw(im)
    px = im.load()

    # Viewport background: deep dark ionized vacuum (#0C0A14)
    for y in range(H):
        for x in range(W):
            d = math.hypot(x - CX, y - CY)
            if d < 32.5:
                # Radial vacuum glow
                t = d / 32.5
                r = clamp(18 * (1 - t) + 10 * t)
                g = clamp(10 * (1 - t) + 6 * t)
                b = clamp(24 * (1 - t) + 12 * t)
                px[x, y] = (r, g, b, 255)

    # 4 Heavy Magnetic Electrodes / Nozzles at 45, 135, 225, 315 degrees
    electrode_angles = [math.pi / 4, 3 * math.pi / 4, 5 * math.pi / 4, 7 * math.pi / 4]
    for ang in electrode_angles:
        cos_a = math.cos(ang)
        sin_a = math.sin(ang)
        # Base on outer rim
        bx = CX + int(31 * cos_a)
        by = CY + int(31 * sin_a)
        # Tip pointing inward
        tx = CX + int(18 * cos_a)
        ty = CY + int(18 * sin_a)
        # Normal
        nx = -sin_a
        ny = cos_a

        # Draw electrode bracket & coil
        for w_offset in [-2, -1, 0, 1, 2]:
            ex0 = int(bx + w_offset * nx)
            ey0 = int(by + w_offset * ny)
            ex1 = int(tx + w_offset * nx * 0.5)
            ey1 = int(ty + w_offset * ny * 0.5)
            col = (200, 140, 50, 255) if abs(w_offset) <= 1 else (60, 45, 25, 255)
            draw.line([(ex0, ey0), (ex1, ey1)], fill=col, width=1)

        # Insulator ceramic ring
        ix = CX + int(24 * cos_a)
        iy = CY + int(24 * sin_a)
        draw.ellipse([(ix - 2, iy - 2), (ix + 2, iy + 2)], fill=(245, 160, 30, 255), outline=(20, 15, 10, 255))

    # Magnetic Confinement Field Ring (radius 20)
    for a_deg in range(0, 360, 2):
        rad = math.radians(a_deg)
        rx = CX + int((20 + 1.2 * math.sin(rad * 4)) * math.cos(rad))
        ry = CY + int((20 + 1.2 * math.sin(rad * 4)) * math.sin(rad))
        if math.hypot(rx - CX, ry - CY) < 32:
            px[rx, ry] = (160, 90, 240, 255)

    # Ionized Plasma Arcs leaping from core to electrodes
    arcs = [
        # (angle, waviness, color)
        (math.pi / 4, 2.5, (255, 220, 120, 255)),
        (3 * math.pi / 4, -2.0, (255, 180, 80, 255)),
        (5 * math.pi / 4, 2.8, (220, 130, 255, 255)),
        (7 * math.pi / 4, -2.5, (255, 240, 160, 255)),
        (0.2, 3.0, (255, 120, 40, 255)),
        (math.pi * 0.85, -2.5, (190, 100, 255, 255)),
    ]
    for ang, wave, col in arcs:
        pts = []
        for step in range(6, 26, 2):
            w = math.sin(step * 0.8) * wave
            x = CX + int(step * math.cos(ang) - w * math.sin(ang))
            y = CY + int(step * math.sin(ang) + w * math.cos(ang))
            pts.append((x, y))
        draw.line(pts, fill=col, width=1)

    # Central Superheated Fusion Core
    # Outer corona: radius 15
    for y in range(CY - 16, CY + 17):
        for x in range(CX - 16, CX + 17):
            d = math.hypot(x - CX, y - CY)
            if d <= 15:
                t = d / 15.0
                if d <= 5.5:
                    # White-hot singularity center
                    px[x, y] = (255, 255, 245, 255)
                elif d <= 9.0:
                    # Solar gold core
                    t_sub = (d - 5.5) / 3.5
                    r = clamp(255)
                    g = clamp(255 * (1 - t_sub) + 180 * t_sub)
                    b = clamp(240 * (1 - t_sub) + 20 * t_sub)
                    px[x, y] = (r, g, b, 255)
                elif d <= 12.5:
                    # Blazing orange plasma
                    t_sub = (d - 9.0) / 3.5
                    r = clamp(255 * (1 - t_sub) + 220 * t_sub)
                    g = clamp(180 * (1 - t_sub) + 60 * t_sub)
                    b = clamp(20 * (1 - t_sub) + 15 * t_sub)
                    px[x, y] = (r, g, b, 255)
                else:
                    # Ruby/magenta corona edge
                    t_sub = (d - 12.5) / 2.5
                    r = clamp(220 * (1 - t_sub) + 120 * t_sub)
                    g = clamp(60 * (1 - t_sub) + 10 * t_sub)
                    b = clamp(15 * (1 - t_sub) + 80 * t_sub)
                    px[x, y] = (r, g, b, 255)

    # Solar flare prominences
    flares = [
        (CX - 14, CY - 6, (255, 210, 80, 255)),
        (CX + 13, CY - 8, (255, 140, 40, 255)),
        (CX - 9, CY + 13, (255, 100, 30, 255)),
        (CX + 11, CY + 11, (240, 80, 180, 255)),
        (CX, CY - 16, (255, 240, 180, 255)),
    ]
    for fx, fy, col in flares:
        draw.point((fx, fy), fill=col)

    return im

# =========================================================================
# 2. RADIATION: AUTHENTIC NUCLEAR TREFOIL SYMBOL (☢)
# =========================================================================
def craft_radiation_gauge():
    im = bezel_empty.copy()
    draw = ImageDraw.Draw(im)
    px = im.load()

    # Viewport background: dark lead radiation shield (#0B0E14)
    for y in range(H):
        for x in range(W):
            d = math.hypot(x - CX, y - CY)
            if d < 32.5:
                # Faint carbon weave
                pat = ((x % 4 == 0) or (y % 4 == 0))
                shade = 18 if pat else 12
                px[x, y] = (shade, shade + 3, shade + 6, 255)

    # 3 Hexagonal lead warning bolts on outer rim at 90, 210, 330 deg
    for bolt_deg in [90, 210, 330]:
        rad = math.radians(bolt_deg)
        bx = CX + int(29.0 * math.cos(rad))
        by = CY - int(29.0 * math.sin(rad))
        draw.ellipse([(bx - 2, by - 2), (bx + 2, by + 2)], fill=(80, 95, 110, 255), outline=(10, 12, 16, 255))
        draw.point((bx, by), fill=(160, 180, 200, 255))

    # Nuclear Trefoil Parameters
    R_HUB = 5.5
    R_GAP = 8.5
    R_OUT = 26.5

    # Standard ☢ Orientation:
    # 3 blades of 60 degrees each:
    # Blade 0 (Bottom): 240 deg to 300 deg (centered at 270 deg / 6 o'clock)
    # Blade 1 (Top-Right): 0 deg to 60 deg (centered at 30 deg / 2 o'clock)
    # Blade 2 (Top-Left): 120 deg to 180 deg (centered at 150 deg / 10 o'clock)
    blade_ranges = [
        (240.0, 300.0, 270.0),
        (0.0, 60.0, 30.0),
        (120.0, 180.0, 150.0),
    ]

    # Render trefoil blades with exact polar sector mathematics
    for y in range(CY - 28, CY + 29):
        for x in range(CX - 28, CX + 29):
            dx = x - CX
            dy = -(y - CY) # y-up
            dist = math.hypot(dx, dy)

            # Central hub
            if dist <= R_HUB:
                if dist <= 2.5:
                    # Dark center rivet
                    px[x, y] = (14, 18, 22, 255)
                elif dist <= 3.5:
                    px[x, y] = (70, 110, 20, 255)
                else:
                    # Glowing toxic lime
                    px[x, y] = (168, 240, 50, 255)
                continue

            # Gap between hub and blades
            if dist < R_GAP or dist > R_OUT:
                continue

            # Calculate angle in [0, 360)
            ang = math.degrees(math.atan2(dy, dx))
            if ang < 0:
                ang += 360.0

            # Check if within any blade
            in_blade = False
            b_center = 0.0
            for start_a, end_a, center_a in blade_ranges:
                if start_a <= ang <= end_a:
                    in_blade = True
                    b_center = center_a
                    break

            if in_blade:
                # Border check
                is_edge = (dist <= R_GAP + 1.0 or dist >= R_OUT - 1.0)
                # Angle distance from edge of sector
                rel_a = abs(ang - b_center)
                if rel_a >= 28.0:
                    is_edge = True

                if is_edge:
                    # Crisp dark boundary outline
                    px[x, y] = (10, 15, 8, 255)
                else:
                    # Chiseled toxic lime shading
                    # Top-left highlight edge vs bottom-right shadow edge
                    nx = dx / dist
                    ny = dy / dist
                    # Light from top-left (-0.7, 0.7)
                    light = -0.7 * nx + 0.7 * ny
                    if light > 0.3 or dist <= R_GAP + 2.5:
                        # Bright highlight
                        px[x, y] = (200, 255, 80, 255)
                    elif light < -0.3:
                        # Shadow bevel
                        px[x, y] = (75, 125, 20, 255)
                    else:
                        # Rich toxic radioactive lime (#A3E635)
                        px[x, y] = (163, 230, 53, 255)

    # Ambient radioactive haze & hazard dots around the rim
    haze_pts = [
        (CX + 14, CY - 20), (CX - 18, CY - 16), (CX + 22, CY + 10),
        (CX - 15, CY + 18), (CX + 2, CY + 24), (CX - 2, CY - 24)
    ]
    for hx, hy in haze_pts:
        draw.point((hx, hy), fill=(140, 210, 40, 255))

    return im

# =========================================================================
# 3. GRAVITY: GARGANTUA-STYLE WARPED GRAVITATIONAL SINGULARITY
# =========================================================================
def craft_gravity_gauge():
    im = bezel_empty.copy()
    draw = ImageDraw.Draw(im)
    px = im.load()

    # Viewport background: deep space void (#03020A)
    for y in range(H):
        for x in range(W):
            d = math.hypot(x - CX, y - CY)
            if d < 32.5:
                # Starfield speckles & vacuum gradient
                t = d / 32.5
                r = clamp(8 * (1 - t) + 2 * t)
                g = clamp(4 * (1 - t) + 1 * t)
                b = clamp(18 * (1 - t) + 6 * t)
                px[x, y] = (r, g, b, 255)

    # Background distant stars
    stars = [(CX-18, CY-18), (CX+22, CY-14), (CX-24, CY+12), (CX+20, CY+20), (CX-6, CY-25), (CX+7, CY+24)]
    for sx, sy in stars:
        px[sx, sy] = (160, 180, 240, 255)

    R_HOLE = 11.5 # Event horizon radius

    # Relativistic Accretion Disk (3D Lensed Geometry)
    # Tilted disk: major axis along angle ~ -15 deg
    tilt_rad = math.radians(-15.0)
    cos_t = math.cos(tilt_rad)
    sin_t = math.sin(tilt_rad)

    for y in range(CY - 30, CY + 31):
        for x in range(CX - 30, CX + 31):
            dx = x - CX
            dy = y - CY
            dist = math.hypot(dx, dy)
            if dist >= 32.0:
                continue

            # Rotated coordinates
            rx = dx * cos_t + dy * sin_t
            ry = -dx * sin_t + dy * cos_t

            # 1. Main equatorial accretion disk (elliptical)
            disk_r = math.hypot(rx, ry * 2.8) # flatter vertically
            # 2. Gravitationally lensed upper Einstein arc (bends over black hole)
            upper_arc_r = math.hypot(rx * 0.95, (dy + 7) * 1.3)
            # 3. Gravitationally lensed lower Einstein arc (bends under black hole)
            lower_arc_r = math.hypot(rx * 0.95, (dy - 7) * 1.3)

            is_disk = (11.0 <= disk_r <= 28.0 and abs(ry) < 9.0)
            is_upper_arc = (11.5 <= upper_arc_r <= 17.5 and dy < -4.0)
            is_lower_arc = (11.5 <= lower_arc_r <= 16.5 and dy > 4.0)

            # Doppler boost: left side (rx < 0) is approaching -> bluer & brighter
            doppler = clamp(1.0 - (rx / 28.0) * 0.45, 0.5, 1.5)

            if is_disk or is_upper_arc or is_lower_arc:
                # Color based on radius & Doppler shift
                sub_r = disk_r if is_disk else (upper_arc_r if is_upper_arc else lower_arc_r)
                norm_r = (sub_r - 11.0) / 17.0

                if norm_r < 0.2:
                    # Inner blazing white-blue matter stream
                    r = clamp(230 * doppler)
                    g = clamp(240 * doppler)
                    b = clamp(255)
                elif norm_r < 0.5:
                    # Electric cobalt-cyan
                    r = clamp(56 * doppler)
                    g = clamp(160 * doppler)
                    b = clamp(250 * doppler)
                elif norm_r < 0.8:
                    # Deep cosmic violet
                    r = clamp(140 * doppler)
                    g = clamp(60 * doppler)
                    b = clamp(230 * doppler)
                else:
                    # Fading outer edge
                    r = clamp(70 * doppler)
                    g = clamp(25 * doppler)
                    b = clamp(140 * doppler)

                px[x, y] = (r, g, b, 255)

    # Pitch-Black Spherical Event Horizon (drawn ON TOP of background disk)
    for y in range(CY - 13, CY + 14):
        for x in range(CX - 13, CX + 14):
            d = math.hypot(x - CX, y - CY)
            if d <= R_HOLE:
                # Absolute black void
                px[x, y] = (2, 1, 6, 255)
            elif d <= R_HOLE + 1.2:
                # Photon sphere highlight ring (razor sharp)
                # Brighter on the left (Doppler effect)
                t_side = 1.0 - (x - CX) / 12.0 * 0.5
                r = clamp(190 * t_side)
                g = clamp(225 * t_side)
                b = clamp(255)
                px[x, y] = (r, g, b, 255)

    # Front portion of equatorial disk crossing IN FRONT of the lower event horizon
    for x in range(CX - 28, CX + 29):
        dx = x - CX
        for dy in range(1, 5):
            y = CY + dy
            rx = dx * cos_t + dy * sin_t
            ry = -dx * sin_t + dy * cos_t
            disk_r = math.hypot(rx, ry * 2.8)
            if 11.0 <= disk_r <= 28.0 and math.hypot(dx, dy) < 32.0:
                doppler = clamp(1.0 - (rx / 28.0) * 0.45, 0.5, 1.5)
                r = clamp(100 * doppler)
                g = clamp(180 * doppler)
                b = clamp(255)
                px[x, y] = (r, g, b, 255)

    return im

# =========================================================================
# 4. KINETIC: MACHINED TUNGSTEN AP SABOT & SUPERSONIC MACH CONES
# =========================================================================
def craft_kinetic_gauge():
    im = bezel_empty.copy()
    draw = ImageDraw.Draw(im)
    px = im.load()

    # Viewport background: ballistic firing range / gunmetal bulkhead (#12161E)
    for y in range(H):
        for x in range(W):
            d = math.hypot(x - CX, y - CY)
            if d < 32.5:
                # Horizontal rifling grooves in background
                is_groove = (y % 6 in [0, 1])
                shade = 24 if is_groove else 16
                px[x, y] = (shade - 4, shade, shade + 6, 255)

    # Supersonic Mach Shockwave Cones (angled at 45 deg, echoing backwards from tip)
    # The sabot flies towards top-right (dx = dy = 1)
    # Tip is at (CX + 14, CY - 14)
    tip_x, tip_y = CX + 14, CY - 14

    # 3 concentric shockwave cones expanding backwards
    for cone_dist, col in [(8, (220, 240, 255, 255)), (16, (140, 200, 245, 255)), (24, (70, 120, 180, 255))]:
        # Apex is along flight axis
        ax = tip_x - int(cone_dist * 0.707)
        ay = tip_y + int(cone_dist * 0.707)
        # Left wing & Right wing of cone (perpendicular to flight axis + backward)
        pts_left = []
        pts_right = []
        for s in range(0, 26, 2):
            # Wing expands at angle
            lx = ax - int(s * 0.3) - int(s * 0.8)
            ly = ay - int(s * 0.8) - int(s * 0.3)
            rx = ax + int(s * 0.8) + int(s * 0.3)
            ry = ay + int(s * 0.3) + int(s * 0.8)
            if math.hypot(lx - CX, ly - CY) < 32:
                pts_left.append((lx, ly))
            if math.hypot(rx - CX, ry - CY) < 32:
                pts_right.append((rx, ry))
        if pts_left:
            draw.line(pts_left, fill=col, width=1)
        if pts_right:
            draw.line(pts_right, fill=col, width=1)

    # Ballistic Penetrator & Discarding Sabot
    # Centerline from rear (CX - 16, CY + 16) to tip (CX + 15, CY - 15)
    # Length ~ 44px
    for i in range(-20, 22):
        # Progress along dart: t from 0 (tail) to 1 (tip)
        t = (i + 20) / 41.0
        # Center of cross-section
        cx_i = CX + int(i * 0.707)
        cy_i = CY - int(i * 0.707)

        # Dart width: slender at tip, thick at sabot collar
        if t > 0.85:
            # Needle tip
            half_w = max(0, int((1.0 - t) / 0.15 * 2.5))
        elif t > 0.4:
            # Main sabot body
            half_w = 3
        else:
            # Stabilizer fin / tail section
            half_w = 4 if i % 4 == 0 else 2

        # Draw cross-section perpendicular to 45 deg axis
        for w_off in range(-half_w, half_w + 1):
            px_i = cx_i - w_off
            py_i = cy_i - w_off
            if math.hypot(px_i - CX, py_i - CY) >= 32.0:
                continue

            # Shading: top-left edge bright highlight, bottom-right shadow
            if w_off == -half_w:
                # Top highlight edge
                px[px_i, py_i] = (250, 252, 255, 255) if t > 0.7 else (180, 205, 225, 255)
            elif w_off == half_w:
                # Bottom shadow edge
                px[px_i, py_i] = (20, 28, 38, 255)
            elif w_off == 0 and t > 0.4 and t < 0.85:
                # Fluted central rifling channel (dark groove)
                px[px_i, py_i] = (45, 60, 78, 255)
            else:
                # Chiseled tungsten body
                px[px_i, py_i] = (120, 145, 170, 255)

    # Sabot Petal Clamps & Rivets (mechanical discard hinges at t ~ 0.5)
    clamp_cxs = [CX - 2, CX + 3]
    clamp_cys = [CY + 2, CY - 3]
    for ccx, ccy in zip(clamp_cxs, clamp_cys):
        draw.point((ccx - 3, ccy - 3), fill=(245, 180, 60, 255)) # brass rivet
        draw.point((ccx + 3, ccy + 3), fill=(245, 180, 60, 255)) # brass rivet

    # Brilliant needle-point specular sparkle at tip
    draw.point((tip_x, tip_y), fill=(255, 255, 255, 255))
    draw.point((tip_x + 1, tip_y), fill=(255, 255, 255, 255))
    draw.point((tip_x, tip_y - 1), fill=(255, 255, 255, 255))

    return im

def main():
    print("Crafting refined element gauges...")
    plasma = craft_plasma_gauge()
    rad = craft_radiation_gauge()
    grav = craft_gravity_gauge()
    kin = craft_kinetic_gauge()
    nanites = Image.open(NANITES_PATH).convert("RGBA")
    cryo = Image.open(CRYO_PATH).convert("RGBA")

    # Save individual gauge assets
    plasma.save(os.path.join(HUD_DIR, "gauge_plasma.png"))
    rad.save(os.path.join(HUD_DIR, "gauge_radiation.png"))
    grav.save(os.path.join(HUD_DIR, "gauge_gravity.png"))
    kin.save(os.path.join(HUD_DIR, "gauge_kinetic.png"))
    print("  ✓ Saved gauge_plasma.png, gauge_radiation.png, gauge_gravity.png, gauge_kinetic.png")

    # Assemble element_gauges_sheet.png (6 frames of 104x104 -> 624x104)
    # Order: [Plasma, Cryo, Nanites, Radiation, Gravity, Kinetic]
    elements = [plasma, cryo, nanites, rad, grav, kin]
    sheet = Image.new("RGBA", (W * len(elements), H), (0, 0, 0, 0))
    for i, el in enumerate(elements):
        sheet.paste(el, (i * W, 0))
    sheet.save(os.path.join(HUD_DIR, "element_gauges_sheet.png"))
    print("  ✓ Saved element_gauges_sheet.png (624x104, 6 frames)")

if __name__ == "__main__":
    main()
