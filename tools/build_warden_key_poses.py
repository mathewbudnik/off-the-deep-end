#!/usr/bin/env python3
"""
build_warden_key_poses.py
Generates authentic, high-impact pixel-art key poses for The Warden (Sentinel boss)
according to the 2026-11-02 Art Brief:
- 160x160 frame size, anchor [80, 80]
- Body width ~136 px, matching 34-unit hitbox radius (68 units across = 136 art px)
- Hero diver reads as ~1/3 to 1/4 Warden height
- Strict palette compliance: cool violets, deep cobalt-steel, bone ivory, crimson visor
- ZERO danger yellow (#F4E04D) on the body
- High value contrast with 1-2px rim light so the body pops from dark floors (#0B0A1F / #15133A / #232055)
- Three key poses per sheet: Anticipation, Action, Recovery
- Distinct silhouette changes between idle, brace, charge, stunned, and pound
- Ground pound FX (96x96): bedrock debris & dust at feet only (no ring, code draws ring)
"""

import os
from PIL import Image, ImageDraw

REPO_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
OUTPUT_DIR = os.path.join(REPO_ROOT, "assets", "boss_review", "warden")
os.makedirs(OUTPUT_DIR, exist_ok=True)

# Fixed Palette
INK = (7, 6, 15, 255)            # Deep black-navy contour (#07060F)
SHADOW = (28, 25, 56, 255)       # Under-armor deep violet shadow (#1C1938)
PLATE_DARK = (44, 39, 84, 255)   # Dark plate shadow (#2C2754)
PLATE_MID = (74, 67, 124, 255)   # Main armor plate (#4A437C)
PLATE_LIGHT = (110, 100, 170, 255) # Light plate body (#6E64AA)
PLATE_RIM = (158, 148, 216, 255)  # 1-2px rim light for floor contrast (#9E94D8)
PLATE_GLINT = (208, 200, 248, 255) # Brightest edge highlight (#D0C8F8)

STEEL_DARK = (42, 59, 78, 255)   # Hydraulic dark (#2A3B4E)
STEEL_MID = (72, 98, 125, 255)   # Hydraulic piston mid (#48627D)
STEEL_LIGHT = (114, 147, 181, 255) # Hydraulic rod gleam (#7293B5)

BONE_ACCENT = (156, 147, 181, 255) # Rivets / reinforced trim (#9C93B5)
BONE_IVORY = (205, 191, 174, 255)  # Heavy knuckle caps & bolts (#CDBFAE)

VISOR_DARK = (179, 24, 56, 255)  # Crimson sensor edge (#B31838)
VISOR_GLOW = (255, 64, 88, 255)  # Intense crimson visor slit (#FF4058)
VISOR_HOT = (255, 148, 164, 255) # Visor hotspot (#FF94A4)
WHITE = (255, 255, 255, 255)     # Specular glint

CORE_DARK = (90, 18, 36, 255)
CORE_MID = (179, 24, 56, 255)
CORE_GLOW = (255, 64, 88, 255)
CORE_WHITE = (255, 255, 255, 255)

ROCK_DARK = (30, 26, 50, 255)
ROCK_MID = (65, 58, 92, 255)
ROCK_LIGHT = (120, 110, 155, 255)
DUST_FAINT = (80, 75, 115, 255)
DUST_MID = (140, 130, 175, 255)

def create_frame(w=160, h=160):
    return Image.new("RGBA", (w, h), (0, 0, 0, 0))

def add_outline(img):
    """Encloses all non-transparent pixels with clean 1px INK contour."""
    w, h = img.size
    pixels = img.load()
    out = img.copy()
    out_pix = out.load()
    for y in range(h):
        for x in range(w):
            if pixels[x, y][3] == 0:
                for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (1, -1), (-1, 1), (1, 1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h and pixels[nx, ny][3] == 255 and pixels[nx, ny][:3] != INK[:3]:
                        out_pix[x, y] = INK
                        break
    return out

def draw_plate_rect(draw, x0, y0, x1, y1, rim_top=True, rim_left=True):
    """Draws a beveled armor plate with volumetric shading and crisp rim light."""
    # Base fill
    draw.rectangle([x0, y0, x1, y1], fill=PLATE_MID)
    # Bottom & right shadow
    draw.rectangle([x0, y1 - 2, x1, y1], fill=PLATE_DARK)
    draw.rectangle([x1 - 2, y0, x1, y1], fill=PLATE_DARK)
    # Inner body highlight
    if y1 - y0 > 6 and x1 - x0 > 6:
        draw.rectangle([x0 + 3, y0 + 3, x1 - 3, y0 + 6], fill=PLATE_LIGHT)
    # Top rim light
    if rim_top:
        draw.rectangle([x0, y0, x1, y0 + 1], fill=PLATE_RIM)
        draw.rectangle([x0 + 2, y0, x1 - 2, y0], fill=PLATE_GLINT)
    # Left rim light
    if rim_left:
        draw.rectangle([x0, y0, x0 + 1, y1], fill=PLATE_RIM)

def draw_piston(draw, x0, y0, x1, y1, horizontal=False):
    """Draws a mechanical steel hydraulic piston."""
    draw.rectangle([x0, y0, x1, y1], fill=STEEL_MID)
    if horizontal:
        draw.rectangle([x0, y0, x1, y0], fill=STEEL_LIGHT)
        draw.rectangle([x0, y1, x1, y1], fill=STEEL_DARK)
    else:
        draw.rectangle([x0, y0, x0, y1], fill=STEEL_LIGHT)
        draw.rectangle([x1, y0, x1, y1], fill=STEEL_DARK)

def draw_rivet(draw, x, y):
    draw.rectangle([x, y, x + 1, y + 1], fill=BONE_IVORY)
    draw.point((x + 1, y + 1), fill=STEEL_DARK)

def draw_optic_visor(draw, cx, cy, w=16):
    """Draws the menacing crimson cyclopean optic visor."""
    x0, x1 = cx - w // 2, cx + w // 2
    draw.rectangle([x0 - 2, cy - 2, x1 + 2, cy + 3], fill=INK)
    draw.rectangle([x0, cy - 1, x1, cy + 2], fill=VISOR_DARK)
    draw.rectangle([x0 + 2, cy, x1 - 2, cy + 1], fill=VISOR_GLOW)
    draw.rectangle([cx - 2, cy, cx + 2, cy + 1], fill=VISOR_HOT)
    draw.point((cx, cy), fill=WHITE)

def draw_warden_base(
    torso_y=54,
    torso_tilt=0,
    crouch_y=0,
    l_arm_mode="idle",     # idle, raised, braced, charge, slammed, limp
    r_arm_mode="idle",
    l_leg_mode="stand",    # stand, step, scrape, knelt, lunge
    r_leg_mode="stand",
    chest_open=False,      # for stunned state
    head_duck=0,
    head_tilt=0,
    breathe_y=0
):
    """
    Renders an articulated, authentic pixel-art Warden colossus frame.
    All coordinates and offsets are designed directly for 160x160 resolution.
    Anchor is at [80, 80].
    """
    img = create_frame(160, 160)
    draw = ImageDraw.Draw(img)

    ty = torso_y + crouch_y + breathe_y

    # 1. Back Chimney Exhaust Stacks
    for cx in (44, 116):
        draw.rectangle([cx - 4, ty - 28, cx + 4, ty - 6], fill=STEEL_DARK)
        draw.rectangle([cx - 3, ty - 27, cx - 1, ty - 8], fill=STEEL_MID)
        draw.rectangle([cx - 5, ty - 32, cx + 5, ty - 28], fill=PLATE_DARK)
        draw.rectangle([cx - 4, ty - 32, cx + 4, ty - 31], fill=PLATE_RIM)
        # Heat exhaust tip
        draw.point((cx, ty - 34), fill=VISOR_GLOW)
        draw.point((cx - 1, ty - 33), fill=VISOR_DARK)
        draw.point((cx + 1, ty - 33), fill=VISOR_DARK)

    # 2. Legs & Lower Chassis
    hip_y = ty + 38
    # Pelvis plate
    draw_plate_rect(draw, 58, hip_y, 102, hip_y + 14)
    draw_rivet(draw, 62, hip_y + 4)
    draw_rivet(draw, 98, hip_y + 4)

    foot_y = 146
    knee_y = max(hip_y + 12, (hip_y + foot_y) // 2)

    # Left Leg Rendering
    if l_leg_mode == "stand":
        draw_piston(draw, 42, hip_y + 10, 56, knee_y)
        draw_plate_rect(draw, 38, hip_y + 10, 54, knee_y)
        draw_plate_rect(draw, 34, knee_y - 2, 52, knee_y + 8)
        draw_rivet(draw, 42, knee_y + 2)
        draw_plate_rect(draw, 28, knee_y + 6, 56, foot_y - 4)
        draw.rectangle([22, foot_y - 6, 60, foot_y], fill=STEEL_DARK)
        draw.rectangle([24, foot_y - 6, 58, foot_y - 4], fill=PLATE_RIM)
        draw.rectangle([20, foot_y - 2, 62, foot_y + 2], fill=INK)
    elif l_leg_mode == "step": # Coiled upward during stomp
        step_foot = foot_y - 12
        step_knee = (hip_y + step_foot) // 2
        draw_piston(draw, 40, hip_y + 6, 54, step_knee)
        draw_plate_rect(draw, 36, hip_y + 6, 52, step_knee)
        draw_plate_rect(draw, 32, step_knee - 2, 50, step_knee + 8)
        draw_plate_rect(draw, 26, step_knee + 6, 54, step_foot - 2)
        draw.rectangle([22, step_foot - 4, 58, step_foot], fill=STEEL_DARK)
        draw.rectangle([24, step_foot - 4, 56, step_foot - 2], fill=PLATE_RIM)
    elif l_leg_mode == "scrape": # Bracing back
        draw_piston(draw, 46, hip_y + 8, 62, knee_y)
        draw_plate_rect(draw, 42, hip_y + 8, 58, knee_y)
        draw_plate_rect(draw, 38, knee_y - 2, 56, knee_y + 8)
        draw_plate_rect(draw, 30, knee_y + 6, 58, foot_y - 2)
        draw.rectangle([24, foot_y - 4, 64, foot_y + 2], fill=STEEL_DARK)
        draw.rectangle([26, foot_y - 4, 62, foot_y - 2], fill=PLATE_RIM)
    elif l_leg_mode == "knelt": # Stunned collapse
        draw_plate_rect(draw, 30, hip_y + 6, 58, knee_y)
        draw_plate_rect(draw, 24, knee_y - 2, 56, foot_y + 2)
        draw.rectangle([20, foot_y - 2, 64, foot_y + 4], fill=STEEL_DARK)

    # Right Leg Rendering
    if r_leg_mode == "stand":
        draw_piston(draw, 104, hip_y + 10, 118, knee_y)
        draw_plate_rect(draw, 106, hip_y + 10, 122, knee_y)
        draw_plate_rect(draw, 108, knee_y - 2, 126, knee_y + 8)
        draw_rivet(draw, 118, knee_y + 2)
        draw_plate_rect(draw, 104, knee_y + 6, 132, foot_y - 4)
        draw.rectangle([100, foot_y - 6, 138, foot_y], fill=STEEL_DARK)
        draw.rectangle([102, foot_y - 6, 136, foot_y - 4], fill=PLATE_RIM)
        draw.rectangle([98, foot_y - 2, 140, foot_y + 2], fill=INK)
    elif r_leg_mode == "scrape": # Planted back for brace
        draw_piston(draw, 108, hip_y + 8, 126, knee_y)
        draw_plate_rect(draw, 110, hip_y + 8, 128, knee_y)
        draw_plate_rect(draw, 116, knee_y - 2, 134, knee_y + 8)
        draw_plate_rect(draw, 118, knee_y + 6, 144, foot_y)
        draw.rectangle([114, foot_y - 2, 148, foot_y + 4], fill=STEEL_DARK)
        draw.rectangle([116, foot_y - 2, 146, foot_y], fill=PLATE_RIM)
    elif r_leg_mode == "knelt":
        draw_plate_rect(draw, 102, hip_y + 6, 130, knee_y)
        draw_plate_rect(draw, 104, knee_y - 2, 136, foot_y + 2)
        draw.rectangle([98, foot_y - 2, 142, foot_y + 4], fill=STEEL_DARK)

    # 3. Torso & Chest Carapace
    tx0, tx1 = 52, 108
    if not chest_open:
        # Solid reinforced chassis
        draw_plate_rect(draw, tx0, ty, tx1, hip_y + 4)
        # Abdominal ribbed plates
        for ry in range(ty + 14, hip_y, 6):
            draw.rectangle([tx0 + 6, ry, tx1 - 6, ry + 3], fill=PLATE_DARK)
            draw.rectangle([tx0 + 8, ry, tx1 - 8, ry + 1], fill=PLATE_RIM)
        # Central breastplate
        draw_plate_rect(draw, tx0 + 8, ty + 2, tx1 - 8, ty + 22)
        draw_rivet(draw, tx0 + 12, ty + 6)
        draw_rivet(draw, tx1 - 14, ty + 6)
        draw_rivet(draw, tx0 + 12, ty + 16)
        draw_rivet(draw, tx1 - 14, ty + 16)
    else:
        # STUNNED: Chest Carapace split open, revealing pulsating crimson reactor core!
        draw.rectangle([tx0, ty, tx1, hip_y + 4], fill=SHADOW)
        # Exposed Reactor Cavity
        cx0, cy0, cx1, cy1 = 66, ty + 4, 94, ty + 32
        draw.rectangle([cx0, cy0, cx1, cy1], fill=CORE_DARK)
        draw.rectangle([cx0 + 2, cy0 + 2, cx1 - 2, cy1 - 2], fill=CORE_MID)
        draw.rectangle([cx0 + 5, cy0 + 5, cx1 - 5, cy1 - 5], fill=CORE_GLOW)
        draw.rectangle([cx0 + 9, cy0 + 8, cx1 - 9, cy1 - 8], fill=CORE_WHITE)
        # Hydraulic conduits venting steam
        draw_piston(draw, tx0 + 2, ty + 6, cx0 - 1, ty + 10, horizontal=True)
        draw_piston(draw, cx1 + 1, ty + 6, tx1 - 2, ty + 10, horizontal=True)
        # Split open left plate
        draw_plate_rect(draw, tx0 - 10, ty + 2, tx0 + 6, ty + 28)
        # Split open right plate
        draw_plate_rect(draw, tx1 - 6, ty + 2, tx1 + 10, ty + 28)

    # 4. Head Cowl & Optic Visor
    head_y = ty - 16 + head_duck
    draw_plate_rect(draw, 66, head_y, 94, ty + 6)
    # Heavy brow armor plate
    draw_plate_rect(draw, 64, head_y - 2, 96, head_y + 6)
    draw_rivet(draw, 68, head_y)
    draw_rivet(draw, 92, head_y)
    # Optic Visor
    draw_optic_visor(draw, 80, head_y + 9, w=18)

    # 5. Shoulder Pauldrons (Massive multi-tiered slab armor)
    # Left Pauldron (x: 14 to 58)
    lp_y = ty - 12
    draw_plate_rect(draw, 14, lp_y, 56, lp_y + 36)
    draw_plate_rect(draw, 18, lp_y - 8, 52, lp_y + 12)
    draw_rivet(draw, 22, lp_y - 4)
    draw_rivet(draw, 48, lp_y - 4)
    draw_rivet(draw, 20, lp_y + 28)
    draw_rivet(draw, 50, lp_y + 28)

    # Right Pauldron (x: 104 to 146)
    rp_y = ty - 12
    draw_plate_rect(draw, 104, rp_y, 146, rp_y + 36)
    draw_plate_rect(draw, 108, rp_y - 8, 142, rp_y + 12)
    draw_rivet(draw, 112, rp_y - 4)
    draw_rivet(draw, 138, rp_y - 4)
    draw_rivet(draw, 110, rp_y + 28)
    draw_rivet(draw, 140, rp_y + 28)

    # 6. Arms & Pile-Driver Gauntlets
    # Left Arm
    if l_arm_mode == "idle":
        draw_piston(draw, 22, lp_y + 34, 38, lp_y + 54)
        draw_plate_rect(draw, 16, lp_y + 50, 42, lp_y + 86)
        # Knuckle rams
        draw.rectangle([14, lp_y + 82, 44, lp_y + 90], fill=BONE_IVORY)
        draw.rectangle([14, lp_y + 82, 44, lp_y + 84], fill=PLATE_RIM)
    elif l_arm_mode == "raised": # Overhead hammer pose
        # Rotated up over shoulder
        draw_piston(draw, 22, ty - 38, 38, ty - 12)
        draw_plate_rect(draw, 16, ty - 68, 44, ty - 26)
        draw.rectangle([14, ty - 74, 46, ty - 66], fill=BONE_IVORY)
        draw.rectangle([14, ty - 74, 46, ty - 72], fill=PLATE_RIM)
    elif l_arm_mode == "slammed": # Fists embedded in deck
        draw_piston(draw, 34, ty + 24, 52, ty + 50)
        draw_plate_rect(draw, 44, 114, 74, 146)
        draw.rectangle([42, 142, 76, 150], fill=BONE_IVORY)
    elif l_arm_mode == "braced":
        draw_piston(draw, 18, lp_y + 30, 36, lp_y + 48)
        draw_plate_rect(draw, 12, lp_y + 44, 40, lp_y + 76)
        draw.rectangle([10, lp_y + 72, 42, lp_y + 80], fill=BONE_IVORY)
    elif l_arm_mode == "charge":
        # Trailing behind forward shoulder
        draw_piston(draw, 12, lp_y + 30, 32, lp_y + 50)
        draw_plate_rect(draw, 8, lp_y + 46, 34, lp_y + 78)
    elif l_arm_mode == "limp":
        draw_piston(draw, 18, lp_y + 32, 34, lp_y + 52)
        draw_plate_rect(draw, 14, lp_y + 50, 38, 144)

    # Right Arm
    if r_arm_mode == "idle":
        draw_piston(draw, 122, rp_y + 34, 138, rp_y + 54)
        draw_plate_rect(draw, 118, rp_y + 50, 144, rp_y + 86)
        draw.rectangle([116, rp_y + 82, 146, rp_y + 90], fill=BONE_IVORY)
        draw.rectangle([116, rp_y + 82, 146, rp_y + 84], fill=PLATE_RIM)
    elif r_arm_mode == "raised":
        draw_piston(draw, 122, ty - 38, 138, ty - 12)
        draw_plate_rect(draw, 116, ty - 68, 144, ty - 26)
        draw.rectangle([114, ty - 74, 146, ty - 66], fill=BONE_IVORY)
        draw.rectangle([114, ty - 74, 146, ty - 72], fill=PLATE_RIM)
    elif r_arm_mode == "slammed":
        draw_piston(draw, 108, ty + 24, 126, ty + 50)
        draw_plate_rect(draw, 86, 114, 116, 146)
        draw.rectangle([84, 142, 118, 150], fill=BONE_IVORY)
    elif r_arm_mode == "braced":
        draw_piston(draw, 124, rp_y + 30, 142, rp_y + 48)
        draw_plate_rect(draw, 120, rp_y + 44, 148, rp_y + 76)
        draw.rectangle([118, rp_y + 72, 150, rp_y + 80], fill=BONE_IVORY)
    elif r_arm_mode == "charge":
        draw_piston(draw, 128, rp_y + 30, 148, rp_y + 50)
        draw_plate_rect(draw, 126, rp_y + 46, 152, rp_y + 78)
    elif r_arm_mode == "limp":
        draw_piston(draw, 126, rp_y + 32, 142, rp_y + 52)
        draw_plate_rect(draw, 122, rp_y + 50, 146, 144)

    # 7. Apply Clean 1px Ink Outline
    return add_outline(img)

def draw_fx_ground_pound(stage):
    """
    Renders the 96x96 dust & debris explosion at the feet only.
    No ring (the code draws the yellow ring & gap).
    """
    img = create_frame(96, 96)
    draw = ImageDraw.Draw(img)
    cx, cy = 48, 64

    if stage == "anticipation": # Initial floor fracture & shrapnel launch
        # Impact crater flash
        draw.rectangle([cx - 16, cy - 2, cx + 16, cy + 4], fill=VISOR_HOT)
        draw.rectangle([cx - 8, cy - 1, cx + 8, cy + 2], fill=WHITE)
        # Sharp bedrock shards launching up
        for (dx, dy) in [(-18, -12), (-8, -24), (0, -28), (10, -22), (20, -10)]:
            draw.rectangle([cx + dx, cy + dy, cx + dx + 4, cy + dy + 5], fill=ROCK_LIGHT)
            draw.rectangle([cx + dx + 1, cy + dy + 1, cx + dx + 3, cy + dy + 3], fill=ROCK_MID)
    elif stage == "action": # Massive rock chunks & billowing low dust
        # Outward shrapnel spray
        for (dx, dy) in [(-32, -8), (-24, -26), (-12, -38), (14, -36), (28, -22), (36, -6)]:
            draw.rectangle([cx + dx, cy + dy, cx + dx + 6, cy + dy + 6], fill=ROCK_MID)
            draw.rectangle([cx + dx + 1, cy + dy, cx + dx + 4, cy + dy + 2], fill=ROCK_LIGHT)
        # Heavy low dust billow
        for (dx, dy, r) in [(-28, -4, 10), (-14, -8, 14), (0, -10, 16), (16, -8, 14), (30, -4, 10)]:
            draw.ellipse([cx + dx - r, cy + dy - r // 2, cx + dx + r, cy + dy + r // 2], fill=DUST_MID)
            draw.ellipse([cx + dx - r + 3, cy + dy - r // 2 + 2, cx + dx + r - 3, cy + dy + r // 2 - 1], fill=DUST_FAINT)
    elif stage == "recovery": # Dissipating particulate puffs
        for (dx, dy, r) in [(-34, -12, 8), (-16, -20, 10), (18, -18, 9), (36, -10, 7)]:
            draw.ellipse([cx + dx - r, cy + dy - r // 2, cx + dx + r, cy + dy + r // 2], fill=DUST_FAINT)

    return add_outline(img)

def generate_key_poses():
    poses = {}

    # 1. IDLE (Neutral, Breath In, Breath Out)
    poses["warden_idle_anticipation"] = draw_warden_base(torso_y=56, breathe_y=0)
    poses["warden_idle_action"]       = draw_warden_base(torso_y=56, breathe_y=-3, head_duck=1)
    poses["warden_idle_recovery"]     = draw_warden_base(torso_y=56, breathe_y=1)

    # 2. MOVE (Stomp: Lift Leg, Crush Floor, Rebound)
    poses["warden_move_anticipation"] = draw_warden_base(torso_y=54, l_leg_mode="step", r_leg_mode="stand", breathe_y=-2)
    poses["warden_move_action"]       = draw_warden_base(torso_y=58, crouch_y=2, l_leg_mode="stand", r_leg_mode="stand")
    poses["warden_move_recovery"]     = draw_warden_base(torso_y=56, l_leg_mode="stand", r_leg_mode="stand")

    # 3. BRACE (Charge Windup Tell: Coil Back, Deep Low Crouch, Locked Stance)
    poses["warden_brace_anticipation"] = draw_warden_base(torso_y=58, crouch_y=4, head_duck=3, l_arm_mode="braced", r_arm_mode="braced")
    poses["warden_brace_action"]       = draw_warden_base(torso_y=64, crouch_y=8, head_duck=6, l_leg_mode="scrape", r_leg_mode="scrape", l_arm_mode="braced", r_arm_mode="braced")
    poses["warden_brace_recovery"]     = draw_warden_base(torso_y=64, crouch_y=8, head_duck=7, l_leg_mode="scrape", r_leg_mode="scrape", l_arm_mode="braced", r_arm_mode="braced")

    # 4. CHARGE (Rush: Thruster Ignite, Low Horizontal Ram, Heel Brake)
    poses["warden_charge_anticipation"] = draw_warden_base(torso_y=60, crouch_y=6, l_arm_mode="charge", r_arm_mode="charge")
    poses["warden_charge_action"]       = draw_warden_base(torso_y=62, crouch_y=6, head_duck=6, l_arm_mode="charge", r_arm_mode="charge")
    poses["warden_charge_recovery"]     = draw_warden_base(torso_y=58, crouch_y=2, l_arm_mode="idle", r_arm_mode="idle")

    # 5. STUNNED (Recoil, Kneeling with CHEST SPLIT OPEN, Flickering Core)
    poses["warden_stunned_anticipation"] = draw_warden_base(torso_y=54, head_duck=-2, l_arm_mode="limp", r_arm_mode="limp")
    poses["warden_stunned_action"]       = draw_warden_base(torso_y=68, crouch_y=10, head_duck=10, l_leg_mode="knelt", r_leg_mode="knelt", l_arm_mode="limp", r_arm_mode="limp", chest_open=True)
    poses["warden_stunned_recovery"]     = draw_warden_base(torso_y=68, crouch_y=10, head_duck=12, l_leg_mode="knelt", r_leg_mode="knelt", l_arm_mode="limp", r_arm_mode="limp", chest_open=True)

    # 6. POUND (Seismic Slam: Arms Raised High, Crushing Impact Slam, Fists Planted)
    poses["warden_pound_anticipation"] = draw_warden_base(torso_y=50, breathe_y=-4, l_arm_mode="raised", r_arm_mode="raised", head_duck=-3)
    poses["warden_pound_action"]       = draw_warden_base(torso_y=68, crouch_y=8, head_duck=8, l_arm_mode="slammed", r_arm_mode="slammed")
    poses["warden_pound_recovery"]     = draw_warden_base(torso_y=66, crouch_y=6, head_duck=6, l_arm_mode="slammed", r_arm_mode="slammed")

    # 7. FX GROUND POUND DEBRIS (96x96: Fracture Eruption, Debris Blast, Dissipating Cloud)
    poses["fx_ground_pound_anticipation"] = draw_fx_ground_pound("anticipation")
    poses["fx_ground_pound_action"]       = draw_fx_ground_pound("action")
    poses["fx_ground_pound_recovery"]     = draw_fx_ground_pound("recovery")

    for name, img in poses.items():
        path = os.path.join(OUTPUT_DIR, f"{name}.png")
        img.save(path)
        print(f"Saved {name}: {img.size}")

    return poses

if __name__ == "__main__":
    generate_key_poses()
