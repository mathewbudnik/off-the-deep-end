#!/usr/bin/env python3
"""
tools/craft_pod_sprites.py
Pixel-by-pixel authentic 16-bit retro pixel art generator for the 96x96 Drop Pod suite:
1. hope/pod_fly.png (96x96, 2 frames at 12 fps, looping)
2. hope/pod_idle.png (96x96, 4 frames at 6 fps, looping)
3. hope/pod_open.png (96x96, 3 frames at 10 fps, looping)

Strict guardrails:
- Binary alpha (alpha == 0 or 255)
- Exact dimensions: 96x96 per frame
- 1px ink outline (#07060F / #0B0A1F)
- Stepped palette ramps:
    Pod Green: #A3FFB8 (hi), #33FF66 (main), #0E7A34 (deep), #063B18 (dark)
    Cream hull: #FFF3D6 (hi), #FFE4B5 (main), #F2C78A (shadow)
    Peach hull: #FDB193 (hi), #DA6F69 (main), #A14240 (shadow)
    Steel chassis: #DFE7F2 (hi), #8B9BB4 (mid), #3D475F (dark), #1F2432 (shadow)
    Ink outline: #07060F
"""

import os
from PIL import Image

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
ASSETS_DIR = os.path.join(SCRIPT_DIR, "..", "assets", "hope")
os.makedirs(ASSETS_DIR, exist_ok=True)

# Color Constants
INK = (7, 6, 15, 255)       # #07060F
TRANS = (0, 0, 0, 0)

# Green Pod Signal System
G_HOT  = (220, 255, 230, 255) # White-hot core
G_HI   = (163, 255, 184, 255) # #A3FFB8
G_MAIN = (51, 255, 102, 255)  # #33FF66
G_DEEP = (14, 122, 52, 255)   # #0E7A34
G_DARK = (6, 59, 24, 255)     # #063B18

# Hull Cream (Main panels)
C_RIM  = (255, 250, 235, 255)
C_HI   = (255, 243, 214, 255)
C_MID  = (255, 228, 181, 255)
C_SH   = (242, 199, 138, 255)
C_DARK = (196, 150, 95, 255)

# Hull Peach / Salmon (Accent panels & bulkheads)
P_HI   = (253, 177, 147, 255)
P_MID  = (218, 111, 105, 255)
P_SH   = (161, 66, 64, 255)
P_DARK = (112, 42, 44, 255)

# Steel & Heavy Hardware
S_SPEC = (245, 250, 255, 255)
S_HI   = (223, 231, 242, 255)
S_MID  = (139, 155, 180, 255)
S_DARK = (61, 71, 95, 255)
S_DEEP = (31, 36, 50, 255)

# Heat & Sparks
SPARK_WHITE  = (255, 255, 255, 255)
SPARK_ORANGE = (255, 138, 26, 255)
SPARK_YELLOW = (244, 224, 77, 255)
STEAM_WHITE  = (230, 245, 255, 255)
STEAM_BLUE   = (159, 232, 255, 255)

def draw_capsule_base(pix, ox, oy, pulse_stage=0, open_stage=0, tilt=0):
    """
    Renders a rugged 16-bit supply capsule into pix with top-left origin (ox, oy).
    Standard size is 96x96 per frame, centered at (48, 48).
    pulse_stage: 0..3 (for lamp brightness)
    open_stage: 0 (sealed), 1 (opening), 2 (open with diver inside)
    tilt: 0 (vertical), 1 (crashing in tilt / flame streaks)
    """
    # 1. Base contact shadow on floor (solid binary alpha pixel art)
    if tilt == 0:
        for y in range(74, 82):
            w = int(28 * (1 - ((y - 74) / 8)**2)**0.5)
            for x in range(48 - w, 48 + w + 1):
                if pix[ox + x, oy + y] == TRANS:
                    pix[ox + x, oy + y] = INK

        # Landing Struts / Hydraulic Dampers
        # Left strut
        for y in range(66, 76):
            for x in range(21, 29):
                pix[ox + x, oy + y] = S_DARK
        for x in range(19, 31):
            pix[ox + x, oy + 75] = INK
            pix[ox + x, oy + 76] = S_DEEP
        # Strut highlight & bolts
        pix[ox + 22, oy + 68] = S_HI
        pix[ox + 23, oy + 68] = S_SPEC
        pix[ox + 22, oy + 72] = S_MID
        pix[ox + 27, oy + 68] = INK
        pix[ox + 27, oy + 72] = INK

        # Right strut
        for y in range(66, 76):
            for x in range(67, 75):
                pix[ox + x, oy + y] = S_DARK
        for x in range(65, 77):
            pix[ox + x, oy + 75] = INK
            pix[ox + x, oy + 76] = S_DEEP
        # Right strut highlight & bolts
        pix[ox + 68, oy + 68] = S_HI
        pix[ox + 69, oy + 68] = S_SPEC
        pix[ox + 68, oy + 72] = S_MID
        pix[ox + 73, oy + 68] = INK
        pix[ox + 73, oy + 72] = INK

    # 2. Main Capsule Shell Outline & Geometry
    # Hull spans y: 16 to 74, x: 24 to 72 (width 48, height 58)
    # Define hull silhouette profile per row
    hull_rows = {}
    for y in range(16, 74):
        if y < 22: # Top nose dome curve
            hw = 12 + (y - 16) * 3
        elif y < 28: # Upper taper
            hw = 20 + (y - 22) * 1
        elif y < 64: # Main cylindrical body
            hw = 25
        else: # Bottom bevel taper
            hw = 25 - (y - 64) * 1.2
        hull_rows[y] = int(hw)

    # Fill Hull Body
    for y, hw in hull_rows.items():
        min_x = 48 - hw
        max_x = 48 + hw
        for x in range(min_x, max_x + 1):
            # Outer 1px perimeter is INK
            if x == min_x or x == max_x or y == 16 or y == 73:
                pix[ox + x, oy + y] = INK
                continue
            
            # Shading by horizontal position and zone:
            # Light comes from top-left
            u = (x - min_x) / (max_x - min_x)
            
            # Default section color: Cream main hull, Peach bulkheads
            is_peach_bulkhead = (32 <= y <= 35) or (57 <= y <= 60) or (24 <= y <= 27)
            
            if is_peach_bulkhead:
                if u < 0.2:
                    col = P_HI
                elif u < 0.55:
                    col = P_MID
                elif u < 0.8:
                    col = P_SH
                else:
                    col = P_DARK
            else:
                if u < 0.18:
                    col = C_HI
                elif u < 0.55:
                    col = C_MID
                elif u < 0.8:
                    col = C_SH
                else:
                    col = C_DARK
            
            # Top-left specular rim on dome
            if y <= 18 and u < 0.5:
                col = C_RIM
            elif y <= 20 and x == min_x + 1:
                col = C_RIM

            pix[ox + x, oy + y] = col

    # 3. Reinforced Nose Cone Cap & Docking Coupler Ring (y: 16 to 24)
    for x in range(40, 56):
        pix[ox + x, oy + 17] = S_HI
        pix[ox + x, oy + 18] = S_MID
        pix[ox + x, oy + 19] = S_DARK
    pix[ox + 47, oy + 17] = S_SPEC
    pix[ox + 48, oy + 17] = S_SPEC
    pix[ox + 39, oy + 17] = INK
    pix[ox + 56, oy + 17] = INK
    for x in range(41, 55):
        pix[ox + x, oy + 20] = INK

    # Vertical Reinforced Seams & Rivets
    for seam_x in [33, 48, 63]:
        for y in range(25, 68):
            # Outline vertical panel divisions
            if y not in (33, 34, 58, 59):
                pix[ox + seam_x, oy + y] = S_DARK if seam_x < 48 else INK
                if seam_x <= 48:
                    pix[ox + seam_x - 1, oy + y] = S_HI

    # 4. Central Airlock Door / Supply Hatch (x: 35 to 61, y: 36 to 63)
    if open_stage == 0:
        # Sealed door with locking frame
        for y in range(36, 64):
            for x in range(35, 62):
                if x in (35, 61) or y in (36, 63):
                    pix[ox + x, oy + y] = INK
                elif x in (36, 37):
                    pix[ox + x, oy + y] = S_HI
                elif x >= 58:
                    pix[ox + x, oy + y] = S_DARK
                else:
                    # Door panel surface (rugged industrial peach / charcoal)
                    if (y - 36) % 7 == 0:
                        pix[ox + x, oy + y] = S_DARK
                    else:
                        pix[ox + x, oy + y] = S_MID if x < 48 else S_DARK

        # Central Pressure Wheel / Locking Latch (y: 48..53, x: 45..51)
        for y in range(48, 54):
            for x in range(45, 52):
                pix[ox + x, oy + y] = INK
        pix[ox + 48, oy + 50] = G_HI if pulse_stage >= 2 else S_SPEC
        pix[ox + 48, oy + 51] = G_MAIN if pulse_stage >= 2 else S_HI
        for x in (46, 50):
            pix[ox + x, oy + 50] = S_HI
            pix[ox + x, oy + 51] = S_MID

        # Stenciled supply insignia on hatch (Cream hazard chevron)
        for i in range(5):
            pix[ox + 43 + i, oy + 42 + i] = C_RIM
            pix[ox + 53 - i, oy + 42 + i] = C_RIM

    elif open_stage == 1:
        # Hatch cracked open 6px, hydraulic arm visible, intense green glow bursting out!
        for y in range(36, 64):
            for x in range(35, 62):
                if x in (35, 61) or y in (36, 63):
                    pix[ox + x, oy + y] = INK
                elif 41 <= x <= 55: # Interior cavity radiating Pod Green!
                    pix[ox + x, oy + y] = G_HOT if (45 <= x <= 51 and 42 <= y <= 58) else G_MAIN
                else:
                    pix[ox + x, oy + y] = S_DARK

        # Slanted open hatch door swung out left
        for y in range(35, 63):
            dx = int((y - 35) * 0.2)
            pix[ox + 31 - dx, oy + y] = INK
            pix[ox + 32 - dx, oy + y] = S_HI
            pix[ox + 33 - dx, oy + y] = S_MID
            pix[ox + 34 - dx, oy + y] = INK

        # Hydraulic piston bridging hatch
        pix[ox + 35, oy + 44] = S_SPEC
        pix[ox + 36, oy + 44] = S_HI
        pix[ox + 37, oy + 45] = S_MID

    elif open_stage >= 2:
        # Full open pod with Diver inside gathering supplies!
        for y in range(36, 64):
            for x in range(35, 62):
                if x in (35, 61) or y in (36, 63):
                    pix[ox + x, oy + y] = INK
                else:
                    # Interior cavity rich pod green illumination
                    pix[ox + x, oy + y] = G_DEEP

        # Interior green beacon beam
        for y in range(37, 63):
            for x in range(40, 57):
                pix[ox + x, oy + y] = G_MAIN if (44 <= x <= 52) else G_HI

        # Diver silhouette / armor visible inside
        # Diver Spartan helmet (mint armor, orange visor glint)
        for y in range(41, 49):
            for x in range(44, 52):
                pix[ox + x, oy + y] = (124, 245, 208, 255) # Mint armor
        # Orange visor
        for x in range(46, 51):
            pix[ox + x, oy + 44] = (255, 138, 26, 255) # Visor orange
        pix[ox + 47, oy + 44] = (255, 255, 255, 255)   # Visor glint
        # Diver shoulders & gauntlets
        for y in range(49, 58):
            for x in range(42, 54):
                if (x in (42, 53) or y == 49):
                    pix[ox + x, oy + y] = INK
                else:
                    pix[ox + x, oy + y] = (74, 195, 168, 255) if x < 48 else (50, 160, 135, 255)

        # Supply cargo crates and green light spill
        for x in range(38, 43):
            pix[ox + x, oy + 58] = (242, 199, 138, 255)
            pix[ox + x, oy + 59] = (196, 150, 95, 255)

        # Heavy door swung wide open to the left
        for y in range(34, 65):
            dx = int((y - 34) * 0.3)
            pix[ox + 27 - dx, oy + y] = INK
            pix[ox + 28 - dx, oy + y] = S_HI
            pix[ox + 29 - dx, oy + y] = S_MID
            pix[ox + 30 - dx, oy + y] = INK

    # 5. Pod-Green Signal Lamps System (Four corner strobes + Status Strip)
    # Status levels based on pulse_stage (0..3)
    lamp_core = [G_MAIN, G_HI, G_HOT, G_HI][pulse_stage]
    lamp_halo = [G_DEEP, G_MAIN, G_HI, G_MAIN][pulse_stage]
    lamp_rim  = [G_DARK, G_DEEP, G_MAIN, G_DEEP][pulse_stage]

    # Upper Left Shoulder Lamp (x: 27, y: 26..29)
    draw_strobe(pix, ox + 26, oy + 26, lamp_core, lamp_halo, lamp_rim, pulse_stage)

    # Upper Right Shoulder Lamp (x: 67, y: 26..29)
    draw_strobe(pix, ox + 66, oy + 26, lamp_core, lamp_halo, lamp_rim, pulse_stage)

    # Lower Left Flank Lamp (x: 25, y: 55..58)
    draw_strobe(pix, ox + 25, oy + 55, lamp_core, lamp_halo, lamp_rim, pulse_stage)

    # Lower Right Flank Lamp (x: 69, y: 55..58)
    draw_strobe(pix, ox + 68, oy + 55, lamp_core, lamp_halo, lamp_rim, pulse_stage)

    # Central Pod-Green Status Visor Strip (above door, x: 41..55, y: 28..31)
    for x in range(41, 56):
        pix[ox + x, oy + 28] = INK
        pix[ox + x, oy + 31] = INK
        pix[ox + x, oy + 29] = lamp_core if 45 <= x <= 51 else lamp_halo
        pix[ox + x, oy + 30] = lamp_halo if 45 <= x <= 51 else lamp_rim
    pix[ox + 40, oy + 29] = INK
    pix[ox + 40, oy + 30] = INK
    pix[ox + 56, oy + 29] = INK
    pix[ox + 56, oy + 30] = INK

    # Specular glint on lamp visor
    pix[ox + 46, oy + 29] = G_HOT

def draw_strobe(pix, x, y, core, halo, rim, stage):
    """3x3 reinforced circular emergency strobe fixture"""
    # 1px border
    pix[x + 1, y] = INK
    pix[x, y + 1] = INK
    pix[x + 2, y + 1] = INK
    pix[x + 1, y + 2] = INK
    # Glow core
    pix[x + 1, y + 1] = core
    # Radiance halo at peak pulse
    if stage >= 2:
        for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
            if pix[x + 1 + dx, y + 1 + dy] != INK:
                pix[x + 1 + dx, y + 1 + dy] = halo

def add_steam_wisps(pix, ox, oy, frame_idx):
    """Vent steam jets escaping from pod exhaust ports"""
    steam_patterns = [
        # Frame 0: small left burst
        [(22, 62), (20, 61), (19, 60), (18, 58), (17, 56)],
        # Frame 1: expanding left cloud, right wisps
        [(20, 61), (18, 59), (16, 56), (15, 53), (14, 50), (74, 62), (76, 60), (77, 58)],
        # Frame 2: dissipating left, strong right puff
        [(17, 54), (15, 50), (14, 46), (75, 61), (77, 58), (79, 55), (80, 52)],
        # Frame 3: settling wisps
        [(78, 56), (80, 53), (82, 49), (23, 62)]
    ]
    for px, py in steam_patterns[frame_idx % 4]:
        pix[ox + px, oy + py] = STEAM_WHITE
        pix[ox + px + 1, oy + py] = STEAM_BLUE
        if px > 0 and pix[ox + px - 1, oy + py] == TRANS:
            pix[ox + px - 1, oy + py] = INK

def craft_all_pod_sheets():
    print("Crafting 1. hope/pod_idle.png (96x96, 4 frames at 6 fps)...")
    # 4 frames: 384 x 96
    im_idle = Image.new("RGBA", (96 * 4, 96), TRANS)
    pix_idle = im_idle.load()
    for f in range(4):
        ox = f * 96
        draw_capsule_base(pix_idle, ox, 0, pulse_stage=f, open_stage=0, tilt=0)
        add_steam_wisps(pix_idle, ox, 0, f)
    idle_path = os.path.join(ASSETS_DIR, "pod_idle.png")
    im_idle.save(idle_path)
    print(f"  -> Saved {idle_path} ({im_idle.size})")

    print("Crafting 2. hope/pod_open.png (96x96, 3 frames at 10 fps)...")
    # 3 frames: 288 x 96
    # Frame 0: hatch opening 6px, green light crack
    # Frame 1: hatch open wide, diver illuminated inside, green beam
    # Frame 2: diver actively grabbing pod payload, shimmering green energy
    im_open = Image.new("RGBA", (96 * 3, 96), TRANS)
    pix_open = im_open.load()
    for f in range(3):
        ox = f * 96
        draw_capsule_base(pix_open, ox, 0, pulse_stage=f + 1, open_stage=1 if f == 0 else 2, tilt=0)
        # Extra interior flare in frame 1 & 2
        if f >= 1:
            for y in range(38, 62):
                pix_open[ox + 34, oy_clamp(y)] = G_MAIN
                pix_open[ox + 62, oy_clamp(y)] = G_MAIN
    open_path = os.path.join(ASSETS_DIR, "pod_open.png")
    im_open.save(open_path)
    print(f"  -> Saved {open_path} ({im_open.size})")

    print("Crafting 3. hope/pod_fly.png (96x96, 2 frames at 12 fps)...")
    # 2 frames: 192 x 96
    # Crashing in: tilted ~12 degrees, re-entry friction plasma streaks, hull sparks
    im_fly = Image.new("RGBA", (96 * 2, 96), TRANS)
    pix_fly = im_fly.load()
    
    # We generate a tilted capsule frame and stamp high-velocity kinetic streaks
    for f in range(2):
        ox = f * 96
        # Generate base upright in temp, then rotate with nearest neighbor for pixel purity
        temp = Image.new("RGBA", (96, 96), TRANS)
        ptemp = temp.load()
        draw_capsule_base(ptemp, 0, 0, pulse_stage=2 if f == 0 else 3, open_stage=0, tilt=1)
        
        # Add re-entry thruster retro-burn under capsule
        thrust_col = SPARK_YELLOW if f == 0 else SPARK_ORANGE
        for y in range(74, 88):
            w = max(1, 16 - (y - 74))
            for x in range(48 - w, 48 + w):
                ptemp[x, y] = thrust_col if abs(x - 48) < 4 else SPARK_ORANGE

        # Rotate ~10 degrees clockwise for dynamic diving angle
        angle = 12 if f == 0 else 10
        rotated = temp.rotate(-angle, resample=Image.NEAREST, center=(48, 48))
        im_fly.paste(rotated, (ox, 0), rotated)
        
        # Now draw pixel-crisp re-entry streaks & sparks on top of rotated pod
        # Shockwave friction streaks (cream & orange plasma)
        streak_y = [20, 26, 34, 46, 58, 70]
        for sy in streak_y:
            len_s = 14 + (sy % 9) * 2
            start_x = 22 - (f * 2)
            for k in range(len_s):
                c = SPARK_WHITE if k < 3 else (SPARK_YELLOW if k < 7 else SPARK_ORANGE)
                im_fly.putpixel((ox + start_x - k, sy - k // 2), c)
                # 1px dark edge
                if sy - k // 2 + 1 < 96:
                    if im_fly.getpixel((ox + start_x - k, sy - k // 2 + 1)) == TRANS:
                        im_fly.putpixel((ox + start_x - k, sy - k // 2 + 1), INK)

        # Hull kinetic sparks popping off leading edge
        sparks = [(30, 22), (28, 35), (26, 48), (25, 62)] if f == 0 else [(32, 20), (29, 32), (27, 45), (26, 58), (24, 70)]
        for sx, sy in sparks:
            im_fly.putpixel((ox + sx, sy), SPARK_WHITE)
            im_fly.putpixel((ox + sx - 1, sy), SPARK_YELLOW)
            im_fly.putpixel((ox + sx + 1, sy), SPARK_ORANGE)
            im_fly.putpixel((ox + sx, sy - 1), SPARK_YELLOW)
            im_fly.putpixel((ox + sx, sy + 1), SPARK_ORANGE)

    fly_path = os.path.join(ASSETS_DIR, "pod_fly.png")
    im_fly.save(fly_path)
    print(f"  -> Saved {fly_path} ({im_fly.size})")

def oy_clamp(y):
    return max(0, min(95, y))

if __name__ == "__main__":
    craft_all_pod_sheets()
    print("Drop Pod suite successfully generated!")
