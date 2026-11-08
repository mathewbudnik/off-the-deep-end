#!/usr/bin/env python3
"""
tools/craft_claptrap_dose.py
Crafts the comical, satirical, Claptrap-spirit DOSE Dispensary Robot:
- NOT a generic square box or flat TV screen!
- Iconic asymmetrical silhouette: tapered cream enamel autoclave pod, springy wobbly doctor reflector dish, analog steam pressure gauge with twitching needle, vacuum-tube antenna, and articulated robot arms with brass caliper claws.
- Massive, ultra-expressive Cyclops Ocular Unit with mechanical brass aperture, illuminated peach phosphor iris, and articulated mechanical eyelid shutters & brow plate.
- Chatterbox vocoder acoustic jaw that clacks up and down during speech.
- 10 expressive emotional states (Neutral, Manic Happy, Shock Panic, Cynical Wink, Suspicious Squint, Worried, Rare Sparkle, Sad Dejected, Glitch Twitch, Power Down).
- Side-by-side comparison: Previous Generic Flat Square vs New Comical Claptrap-Spirit DOSE.
- Animated GIFs: Idle breathing with reflector wobble, talking jaw clack, and panic flail.
- Integrated into the 225x400 Dispensary Machine model sheet.

Strict Guardrails:
100% Binary Alpha (0 or 255)
100% Locked 24-Color Cassette-Futurist Palette (§10.2)
"""

import os
import math
from PIL import Image, ImageDraw

# Locked 24-color cassette-futurist palette (§10.2)
INK = (11, 10, 31, 255)         # #0B0A1F Deepest outline & recessed seams
VOID = (7, 6, 15, 255)          # #07060F Optical shadow & inner cavity
WALL = (21, 19, 58, 255)        # #15133A Dark wall indigo & screen backing
PANEL = (35, 32, 85, 255)       # #232055 Chassis shadow
STEEL = (47, 43, 107, 255)      # #2F2B6B Armor plate mid-tone
STEEL_HI = (58, 76, 143, 255)   # #3A4C8F Steel highlight & joint knuckles
STEEL_LT = (154, 150, 190, 255) # #9A96BE Rivets, bolts, conduit tubing, steel glint
STEEL_SPEC = (214, 211, 234, 255)# #D6D3EA Metal specular shine

CREAM = (244, 241, 232, 255)    # #F4F1E8 Cream enamel body shell
CREAM_SH = (156, 147, 181, 255) # #9C93B5 Enamel shadow & worn body curve
CREAM_DK = (111, 90, 134, 255)  # #6F5A86 Deep shell crease & unlit vocoder louvers

PEACH = (255, 181, 154, 255)    # #FFB59A Warm glowing peach phosphor (eye & mouth)
PEACH_DIM = (181, 113, 95, 255) # #B5715F Dim peach phosphor
PEACH_LO = (122, 74, 72, 255)   # #7A4A48 Phosphor halo & scanline shadow

BRASS_HI = (232, 199, 122, 255) # #E8C77A Brass bright specular & reflector dish glint
BRASS = (184, 134, 59, 255)     # #B8863B Brushed brass rim & armature fittings
BRASS_LO = (122, 85, 36, 255)   # #7A5524 Brass shadow & mechanical joints
BRASS_DK = (74, 48, 24, 255)    # #4A3018 Deep brass shadow

FROST = (159, 232, 255, 255)    # #9FE8FF Glass glint, frost, lens flare
GLASSC = (92, 143, 191, 255)    # #5C8FBF Lens glass reflection

RED = (194, 24, 58, 255)        # #C2183A Emergency red, pressure needle, alarm tell
PINK = (255, 158, 199, 255)     # #FF9EC7 Enamel pink accents
WHITE = (255, 255, 255, 255)    # #FFFFFF Specular reflection gleam

MINT = (124, 245, 208, 255)     # #7CF5D0 Hero diver glove
MINT_SH = (63, 201, 164, 255)   # #3FC9A4 Glove shadow
MINT_HI = (217, 255, 243, 255)  # #D9FFF3 Glove highlight

# ------------------------------------------------------------------------------
# PIXEL HELPER
# ------------------------------------------------------------------------------
def set_pixel(img, x, y, color):
    if 0 <= x < img.width and 0 <= y < img.height:
        img.putpixel((x, y), color)

def draw_circle(img, cx, cy, radius, fill_color, outline_color=None):
    for dy in range(-radius, radius + 1):
        for dx in range(-radius, radius + 1):
            d2 = dx * dx + dy * dy
            if d2 <= radius * radius:
                x, y = cx + dx, cy + dy
                if outline_color and d2 >= (radius - 1) * (radius - 1):
                    set_pixel(img, x, y, outline_color)
                elif fill_color:
                    set_pixel(img, x, y, fill_color)

# ------------------------------------------------------------------------------
# 1. BUILD COMICAL CLAPTRAP-SPIRIT DOSE ROBOT
# Sprite Canvas: 84 x 76 pixels. Anchor: [42, 76] (counter base).
# ------------------------------------------------------------------------------
def build_claptrap_dose(
    eye_state="neutral",       # neutral, happy, panic, squint, sparkle, wink, worried, sad, glitch, off
    arm_pose="counter",        # counter, wave, panic, point, shrug
    jaw_open=0,                # 0 = closed, 1 = mid, 2 = wide
    gauge_psi="normal",        # normal, high, danger, zero
    wobble_x=0, wobble_y=0     # spring wobble offsets
):
    """
    Renders DOSE as an eccentric, satirical, Claptrap-spirit robot:
    - Asymmetrical, comical silhouette (rounded tapered enamel pod body).
    - Big expressive central Cyclops Eye with mechanical eyelid shutters & brow.
    - Doctor's reflector dish wobbling on a spiral spring.
    - Analog brass pressure gauge on left shoulder.
    - Crooked vacuum-tube antenna on right.
    - Chatterbox vocoder acoustic lower jaw.
    - Articulated little mechanical arms with brass caliper claws.
    """
    im = Image.new("RGBA", (84, 76), (0, 0, 0, 0))
    pix = im.load()

    # Offset origin for whole head/body wobble
    ox = wobble_x
    oy = wobble_y

    # ==========================================================================
    # A. TOP ACCESSORIES (Spring Reflector, Antenna, Gauge)
    # ==========================================================================
    # 1. Vacuum-tube radio antenna on right shoulder (x: 58..62, y: 4..18)
    ant_x = 60 + ox
    for ay in range(8 + oy, 19 + oy):
        set_pixel(im, ant_x, ay, STEEL_LT)
        set_pixel(im, ant_x + 1, ay, INK)
    # Glass vacuum bulb on top of antenna (x: ant_x - 1 .. ant_x + 2, y: 2..8)
    for vy in range(2 + oy, 8 + oy):
        for vx in range(ant_x - 2, ant_x + 3):
            d2 = (vx - ant_x) ** 2 + (vy - (5 + oy)) ** 2
            if d2 <= 5:
                set_pixel(im, vx, vy, FROST if eye_state != "off" else STEEL_LT)
            if d2 >= 4:
                set_pixel(im, vx, vy, INK)
    # Glowing orange filament inside tube
    if eye_state != "off":
        set_pixel(im, ant_x, 4 + oy, PEACH)
        set_pixel(im, ant_x, 5 + oy, WHITE)

    # 2. Spiral Spring & Doctor Reflector Dish on top center (wobbling)
    # Perched crookedly above the head dome (cx: 36, cy: 7)
    spring_base_x = 38 + ox
    spring_base_y = 17 + oy
    # Coiled spring (3 loops)
    for sy in range(spring_base_y - 6, spring_base_y):
        phase = (sy % 2) * 2 - 1
        set_pixel(im, spring_base_x + phase, sy, STEEL_LT)
        set_pixel(im, spring_base_x + phase + 1, sy, INK)

    reflector_cx = 36 + ox + int(wobble_x * 1.5)
    reflector_cy = 7 + oy + int(wobble_y * 1.5)
    # Concave circular brass dish (outer radius: 7)
    for dy in range(-7, 8):
        for dx in range(-7, 8):
            d2 = dx * dx + dy * dy
            if d2 <= 49:
                rx, ry = reflector_cx + dx, reflector_cy + dy
                if d2 >= 36:
                    set_pixel(im, rx, ry, INK)
                elif d2 >= 20:
                    set_pixel(im, rx, ry, BRASS_HI if dy < 0 else BRASS)
                elif d2 <= 6:
                    set_pixel(im, rx, ry, STEEL_SPEC if dx < 0 and dy < 0 else BRASS_LO)
                else:
                    set_pixel(im, rx, ry, BRASS_LO)
    # Center hole / optical glint bead
    set_pixel(im, reflector_cx, reflector_cy, INK)
    set_pixel(im, reflector_cx - 1, reflector_cy - 1, WHITE)

    # 3. Analog Steam / Pressure Gauge on left shoulder (cx: 17, cy: 22)
    gauge_cx = 17 + ox
    gauge_cy = 22 + oy
    # Brass circular gauge housing (radius: 7)
    for dy in range(-7, 8):
        for dx in range(-7, 8):
            d2 = dx * dx + dy * dy
            if d2 <= 49:
                gx, gy = gauge_cx + dx, gauge_cy + dy
                if d2 >= 36:
                    set_pixel(im, gx, gy, INK)
                elif d2 >= 25:
                    set_pixel(im, gx, gy, BRASS)
                else:
                    set_pixel(im, gx, gy, CREAM) # White dial face
    # Tick marks on dial
    set_pixel(im, gauge_cx - 3, gauge_cy - 2, INK)
    set_pixel(im, gauge_cx, gauge_cy - 4, INK)
    set_pixel(im, gauge_cx + 3, gauge_cy - 2, RED) # Danger zone red tick
    # Needle pivot
    set_pixel(im, gauge_cx, gauge_cy, INK)
    # Needle angle based on gauge_psi
    if gauge_psi == "danger" or eye_state == "panic":
        # Needle pegged in red zone (angled top-right)
        set_pixel(im, gauge_cx + 1, gauge_cy - 1, RED)
        set_pixel(im, gauge_cx + 2, gauge_cy - 2, RED)
        set_pixel(im, gauge_cx + 3, gauge_cy - 3, RED)
    elif gauge_psi == "high" or eye_state in ("happy", "sparkle"):
        # Needle pointing straight up / slightly right
        set_pixel(im, gauge_cx + 1, gauge_cy - 1, RED)
        set_pixel(im, gauge_cx + 1, gauge_cy - 2, RED)
        set_pixel(im, gauge_cx + 1, gauge_cy - 3, RED)
    elif gauge_psi == "zero" or eye_state in ("sad", "off"):
        # Needle drooping left
        set_pixel(im, gauge_cx - 1, gauge_cy + 1, RED)
        set_pixel(im, gauge_cx - 2, gauge_cy + 2, RED)
    else: # normal
        # Needle angled top-left to center
        set_pixel(im, gauge_cx, gauge_cy - 1, RED)
        set_pixel(im, gauge_cx - 1, gauge_cy - 2, RED)
        set_pixel(im, gauge_cx - 2, gauge_cy - 3, RED)

    # Connecting brass pipe to chassis
    for px in range(gauge_cx + 5, gauge_cx + 10):
        set_pixel(im, px, gauge_cy + 2, BRASS_LO)
        set_pixel(im, px, gauge_cy + 3, INK)

    # ==========================================================================
    # B. MAIN ROBOT BODY / HEAD CHASSIS
    # Rounded tapered enamel pod: x: 22..62, y: 16..62
    # ==========================================================================
    # Chassis bounds: top rounded dome (y: 16..24), body (y: 25..55), skirt (y: 56..65)
    for y in range(16 + oy, 65 + oy):
        # Calculate width profile: rounded dome on top, wider at chest, tapering slightly to skirt
        if y < 24 + oy:
            # Rounded dome top
            dy = (24 + oy) - y
            half_w = int(18 - (dy * dy) * 0.18)
        elif y < 50 + oy:
            # Main chest cavity (slight outward taper)
            half_w = 20 + int((y - (24 + oy)) * 0.15)
        else:
            # Lower waist & skirt
            half_w = 22 - int((y - (50 + oy)) * 0.2)

        cx = 42 + ox
        min_x = cx - half_w
        max_x = cx + half_w

        for x in range(min_x, max_x + 1):
            # Outline
            if x in (min_x, max_x) or y in (16 + oy, 64 + oy):
                set_pixel(im, x, y, INK)
            else:
                # Shading: Light from top-left, shadow on right and bottom
                is_hi = (x < cx - half_w + 4 or y < 20 + oy)
                is_sh = (x > cx + half_w - 5 or y > 58 + oy)
                is_dk = (x > cx + half_w - 2 or y > 61 + oy)

                if is_dk:
                    c = CREAM_DK
                elif is_sh:
                    c = CREAM_SH
                elif is_hi:
                    c = WHITE if x == min_x + 1 and y < 28 + oy else CREAM
                else:
                    c = CREAM

                set_pixel(im, x, y, c)

    # Brass Bolted Collar Ring around brow (y: 22..25, x: 24..60)
    for x in range(24 + ox, 61 + ox):
        set_pixel(im, x, 22 + oy, INK)
        set_pixel(im, x, 23 + oy, BRASS_HI if x < 40 + ox else BRASS)
        set_pixel(im, x, 24 + oy, BRASS_LO)
        set_pixel(im, x, 25 + oy, INK)
    # Hex Rivets on collar
    for rx in (26, 34, 42, 50, 58):
        set_pixel(im, rx + ox, 23 + oy, STEEL_SPEC)
        set_pixel(im, rx + 1 + ox, 23 + oy, INK)

    # Hazard Stripes on lower waist trim (y: 54..58, x: 23..61)
    for hy in range(54 + oy, 58 + oy):
        for hx in range(23 + ox, 62 + ox):
            # 45-degree diagonal stripe pattern
            stripe = (hx + hy) % 6 < 3
            if hx in (23 + ox, 61 + ox) or hy in (54 + oy, 57 + oy):
                set_pixel(im, hx, hy, INK)
            else:
                set_pixel(im, hx, hy, BRASS_HI if stripe else STEEL)

    # Cross-hatched medical red cross emblem on upper-right chest (x: 52..56, y: 28..32)
    cross_pts = [
        (54, 28), (54, 29), (54, 30), (54, 31), (54, 32), # vertical
        (52, 30), (53, 30), (55, 30), (56, 30)             # horizontal
    ]
    for cx_pt, cy_pt in cross_pts:
        set_pixel(im, cx_pt + ox, cy_pt + oy, RED)

    # Peeling tape strip across upper left (x: 27..32, y: 27..30)
    for tx in range(27 + ox, 33 + ox):
        set_pixel(im, tx, 28 + oy, CREAM_SH)
        set_pixel(im, tx, 29 + oy, CREAM_DK)

    # ==========================================================================
    # C. MASSIVE EXPRESSIVE CYCLOPS OCULAR UNIT
    # Center: [41 + ox, 37 + oy]. Outer radius: 11 px, inner lens radius: 9 px.
    # ==========================================================================
    eye_cx = 41 + ox
    eye_cy = 37 + oy

    # 1. Outer Brass Bezel Ring (radius 11)
    for dy in range(-11, 12):
        for dx in range(-11, 12):
            d2 = dx * dx + dy * dy
            if d2 <= 121:
                ex, ey = eye_cx + dx, eye_cy + dy
                if d2 >= 100:
                    set_pixel(im, ex, ey, INK)
                elif d2 >= 81:
                    # Brass rim bevel
                    if dy < 0 and dx < 0:
                        set_pixel(im, ex, ey, BRASS_HI)
                    elif dy > 0 and dx > 0:
                        set_pixel(im, ex, ey, BRASS_DK)
                    else:
                        set_pixel(im, ex, ey, BRASS)
                else:
                    # Inner optical cavity (deep dark void)
                    set_pixel(im, ex, ey, VOID)

    # 2. Glowing Peach Phosphor Core & Pupil based on eye_state
    if eye_state != "off":
        # Phosphor circle radius 7
        for dy in range(-7, 8):
            for dx in range(-7, 8):
                d2 = dx * dx + dy * dy
                if d2 <= 49:
                    ex, ey = eye_cx + dx, eye_cy + dy
                    if d2 <= 20:
                        set_pixel(im, ex, ey, PEACH)
                    elif d2 <= 36:
                        set_pixel(im, ex, ey, PEACH_DIM)
                    else:
                        set_pixel(im, ex, ey, PEACH_LO)

        # Expressive pupil / aperture shapes:
        if eye_state == "neutral":
            # Round focused camera pupil with specular glint
            for dy in range(-3, 4):
                for dx in range(-3, 4):
                    if dx * dx + dy * dy <= 9:
                        set_pixel(im, eye_cx + dx, eye_cy + dy, VOID)
            set_pixel(im, eye_cx - 2, eye_cy - 2, WHITE) # Specular glint
            set_pixel(im, eye_cx - 1, eye_cy - 2, WHITE)

        elif eye_state == "happy":
            # Inverted smiling chevron caret (`^`) optic
            for dx in range(-5, 6):
                arc_y = int(-abs(dx) * 0.7)
                set_pixel(im, eye_cx + dx, eye_cy + arc_y, WHITE)
                set_pixel(im, eye_cx + dx, eye_cy + arc_y + 1, VOID)

        elif eye_state == "panic":
            # Wildly dilated wide-open pupil, vibrating iris
            for dy in range(-4, 5):
                for dx in range(-4, 5):
                    if dx * dx + dy * dy <= 16:
                        set_pixel(im, eye_cx + dx, eye_cy + dy, RED)
            set_pixel(im, eye_cx, eye_cy, WHITE)

        elif eye_state == "squint" or eye_state == "suspicious":
            # Narrowed horizontal tactical aperture slit
            for dx in range(-6, 7):
                set_pixel(im, eye_cx + dx, eye_cy, VOID)
                set_pixel(im, eye_cx + dx, eye_cy + 1, VOID)
                set_pixel(im, eye_cx + dx, eye_cy - 1, PEACH)
            set_pixel(im, eye_cx + 1, eye_cy, WHITE)

        elif eye_state == "sparkle":
            # 4-point crosshair glint star
            for dy in range(-5, 6):
                set_pixel(im, eye_cx, eye_cy + dy, WHITE)
            for dx in range(-5, 6):
                set_pixel(im, eye_cx + dx, eye_cy, WHITE)
            for d in (-2, 2):
                set_pixel(im, eye_cx + d, eye_cy + d, PEACH)
                set_pixel(im, eye_cx + d, eye_cy - d, PEACH)

        elif eye_state == "wink":
            # Left side open, right side shut
            for dx in range(-5, 1):
                set_pixel(im, eye_cx + dx, eye_cy, VOID)
                set_pixel(im, eye_cx + dx, eye_cy - 1, WHITE)
            for dx in range(0, 6):
                set_pixel(im, eye_cx + dx, eye_cy, INK)

        elif eye_state == "worried":
            # Drooping, small contracted pupil
            for dy in range(-2, 3):
                for dx in range(-2, 3):
                    if dx * dx + dy * dy <= 4:
                        set_pixel(im, eye_cx + dx, eye_cy + dy + 1, VOID)
            set_pixel(im, eye_cx - 1, eye_cy, WHITE)

        elif eye_state == "sad":
            # Drooping crescent aperture
            for dx in range(-5, 6):
                arc_y = int(abs(dx) * 0.6)
                set_pixel(im, eye_cx + dx, eye_cy + arc_y, VOID)
                set_pixel(im, eye_cx + dx, eye_cy + arc_y - 1, PEACH_DIM)

        elif eye_state == "glitch":
            # Tracking line slip with cyan frost chromatic offset
            for dy in (-3, 0, 3):
                for dx in range(-6, 7):
                    set_pixel(im, eye_cx + dx + (dy % 2), eye_cy + dy, FROST)
                    set_pixel(im, eye_cx + dx - (dy % 2), eye_cy + dy + 1, PEACH)

    else: # off
        # Solid brass aperture blades closed tight
        set_pixel(im, eye_cx, eye_cy, INK)
        set_pixel(im, eye_cx + 1, eye_cy, STEEL_LT)

    # 3. Mechanical Shutter Eyelids & Brow Plate
    # Shutter Eyelids (Upper and Lower Brass Flaps)
    if eye_state == "squint":
        # Top eyelid shutter drops 4px
        for dy in range(-8, -3):
            for dx in range(-8, 9):
                if dx * dx + dy * dy <= 64:
                    set_pixel(im, eye_cx + dx, eye_cy + dy, BRASS)
        # Bottom shutter raises 3px
        for dy in range(4, 9):
            for dx in range(-8, 9):
                if dx * dx + dy * dy <= 64:
                    set_pixel(im, eye_cx + dx, eye_cy + dy, BRASS_LO)
    elif eye_state == "happy":
        # Bottom shutter raises in crescent
        for dy in range(2, 9):
            for dx in range(-8, 9):
                if dx * dx + dy * dy <= 64:
                    set_pixel(im, eye_cx + dx, eye_cy + dy, BRASS)
    elif eye_state == "sad":
        # Top shutter angles down heavily
        for dy in range(-8, 1):
            for dx in range(-8, 9):
                if dx * dx + dy * dy <= 64 and (dy < -2 or dx > 0):
                    set_pixel(im, eye_cx + dx, eye_cy + dy, BRASS_LO)

    # Articulated Mechanical Brow Plate (mounted above eye, x: 30..52, y: 24..27)
    brow_tilt = 0
    if eye_state in ("squint", "suspicious"):
        brow_tilt = 2 # Angled skeptical brow
    elif eye_state in ("worried", "sad"):
        brow_tilt = -2 # Angled sad brow
    elif eye_state == "panic":
        brow_tilt = -3 # Raised high brow

    for bx in range(31 + ox, 52 + ox):
        rel_x = bx - (41 + ox)
        by = 25 + oy + int((rel_x * brow_tilt) * 0.15)
        set_pixel(im, bx, by - 1, INK)
        set_pixel(im, bx, by, STEEL_SPEC if rel_x < 0 else STEEL_HI)
        set_pixel(im, bx, by + 1, INK)

    # ==========================================================================
    # D. CHATTERBOX VOCODER ACOUSTIC LOWER JAW
    # Located under eye: y: 49..54. Jaw clacks down when open!
    # ==========================================================================
    jaw_offset_y = jaw_open * 2 # 0, 2, or 4 px drop
    jaw_y_start = 49 + oy + jaw_offset_y

    # Acoustic grill cutout box (x: 32..50, y: jaw_y_start..jaw_y_start+4)
    for jy in range(jaw_y_start, jaw_y_start + 5):
        for jx in range(33 + ox, 50 + ox):
            if jx in (33 + ox, 49 + ox) or jy in (jaw_y_start, jaw_y_start + 4):
                set_pixel(im, jx, jy, INK)
            else:
                set_pixel(im, jx, jy, VOID)

    # Speaker tooth louvers / peach glow during speech
    for lx in range(35 + ox, 48 + ox, 3):
        for ly in range(jaw_y_start + 1, jaw_y_start + 4):
            if jaw_open > 0:
                set_pixel(im, lx, ly, PEACH)
                set_pixel(im, lx + 1, ly, PEACH_LO)
            else:
                set_pixel(im, lx, ly, STEEL_LT)
                set_pixel(im, lx + 1, ly, INK)

    # Spring hinge on side of jaw
    set_pixel(im, 31 + ox, 50 + oy, BRASS)
    set_pixel(im, 51 + ox, 50 + oy, BRASS)

    # ==========================================================================
    # E. ARTICULATED ROBOT ARMS & BRASS CALIPER CLAWS
    # Claptrap-spirit little robotic arms with 3-finger calipers!
    # ==========================================================================
    # Left Shoulder Joint: [20 + ox, 35 + oy]
    # Right Shoulder Joint: [62 + ox, 35 + oy]
    for sx, sy in [(20 + ox, 35 + oy), (62 + ox, 35 + oy)]:
        set_pixel(im, sx, sy, INK)
        set_pixel(im, sx + 1, sy, STEEL_SPEC)
        set_pixel(im, sx, sy + 1, STEEL_HI)

    if arm_pose == "counter":
        # Resting comfortably on the counter ledge (classic Claptrap counter idle)
        # Left Arm: shoulder -> elbow (15, 45) -> wrist (18, 56) -> claw (22, 62)
        l_arm = [
            (19, 36), (18, 38), (17, 40), (16, 42), (16, 45), # Upper arm
            (17, 48), (18, 51), (19, 54), (20, 57),             # Forearm
            (21, 60), (22, 61), (23, 62)                        # Wrist
        ]
        for ax, ay in l_arm:
            set_pixel(im, ax + ox, ay + oy, STEEL_HI)
            set_pixel(im, ax + 1 + ox, ay + oy, INK)
        # Left 3-Finger Brass Caliper resting on counter
        set_pixel(im, 24 + ox, 62 + oy, BRASS_HI)
        set_pixel(im, 25 + ox, 61 + oy, BRASS)
        set_pixel(im, 25 + ox, 63 + oy, BRASS_LO)
        set_pixel(im, 26 + ox, 62 + oy, INK)

        # Right Arm: shoulder -> elbow (67, 45) -> wrist (64, 56) -> claw (60, 62)
        r_arm = [
            (63, 36), (64, 38), (65, 40), (66, 42), (66, 45), # Upper arm
            (65, 48), (64, 51), (63, 54), (62, 57),             # Forearm
            (61, 60), (60, 61), (59, 62)                        # Wrist
        ]
        for ax, ay in r_arm:
            set_pixel(im, ax + ox, ay + oy, STEEL_HI)
            set_pixel(im, ax - 1 + ox, ay + oy, INK)
        # Right 3-Finger Brass Caliper
        set_pixel(im, 58 + ox, 62 + oy, BRASS_HI)
        set_pixel(im, 57 + ox, 61 + oy, BRASS)
        set_pixel(im, 57 + ox, 63 + oy, BRASS_LO)
        set_pixel(im, 56 + ox, 62 + oy, INK)

    elif arm_pose == "panic":
        # Claptrap panic! Both arms thrown up in the air flailing wildly
        # Left Arm: elbow up high (10, 24) -> claw (6, 14)
        l_panic = [
            (19, 34), (17, 32), (15, 29), (13, 26), (11, 23),
            (9, 20), (8, 17), (7, 14)
        ]
        for ax, ay in l_panic:
            set_pixel(im, ax + ox, ay + oy, STEEL_SPEC)
            set_pixel(im, ax + 1 + ox, ay + oy, INK)
        # Wide open panicked splayed claw
        set_pixel(im, 5 + ox, 12 + oy, BRASS_HI)
        set_pixel(im, 7 + ox, 11 + oy, BRASS_HI)
        set_pixel(im, 9 + ox, 13 + oy, BRASS_HI)

        # Right Arm: elbow up high (72, 24) -> claw (76, 14)
        r_panic = [
            (63, 34), (65, 32), (67, 29), (69, 26), (71, 23),
            (73, 20), (74, 17), (75, 14)
        ]
        for ax, ay in r_panic:
            set_pixel(im, ax + ox, ay + oy, STEEL_SPEC)
            set_pixel(im, ax - 1 + ox, ay + oy, INK)
        # Wide open panicked splayed claw
        set_pixel(im, 77 + ox, 12 + oy, BRASS_HI)
        set_pixel(im, 75 + ox, 11 + oy, BRASS_HI)
        set_pixel(im, 73 + ox, 13 + oy, BRASS_HI)

    elif arm_pose == "wave":
        # Left arm on counter, right arm waving enthusiastically
        l_arm = [
            (19, 36), (18, 38), (17, 40), (16, 42), (16, 45),
            (17, 48), (18, 51), (19, 54), (20, 57), (21, 60), (22, 61), (23, 62)
        ]
        for ax, ay in l_arm:
            set_pixel(im, ax + ox, ay + oy, STEEL_HI)
            set_pixel(im, ax + 1 + ox, ay + oy, INK)
        set_pixel(im, 24 + ox, 62 + oy, BRASS_HI)

        # Right arm waving up high (68, 22) -> (72, 16)
        r_wave = [
            (63, 35), (65, 33), (67, 30), (69, 27), (70, 24),
            (71, 20), (72, 17)
        ]
        for ax, ay in r_wave:
            set_pixel(im, ax + ox, ay + oy, STEEL_SPEC)
            set_pixel(im, ax - 1 + ox, ay + oy, INK)
        set_pixel(im, 73 + ox, 15 + oy, BRASS_HI)
        set_pixel(im, 74 + ox, 16 + oy, BRASS)
        set_pixel(im, 72 + ox, 14 + oy, BRASS_HI)

    elif arm_pose == "point":
        # Left arm on hip, right arm pointing straight forward/down at canisters
        l_hip = [
            (19, 37), (17, 39), (15, 42), (15, 45), (17, 48), (20, 50)
        ]
        for ax, ay in l_hip:
            set_pixel(im, ax + ox, ay + oy, STEEL_HI)
            set_pixel(im, ax + 1 + ox, ay + oy, INK)
        set_pixel(im, 21 + ox, 50 + oy, BRASS_HI)

        # Right arm pointing straight at viewer/canister (65..76, 40..46)
        r_point = [
            (63, 36), (66, 38), (69, 40), (72, 42), (75, 43)
        ]
        for ax, ay in r_point:
            set_pixel(im, ax + ox, ay + oy, STEEL_SPEC)
            set_pixel(im, ax + ox, ay + 1 + oy, INK)
        # Pointing claw finger extended
        set_pixel(im, 77 + ox, 43 + oy, BRASS_HI)
        set_pixel(im, 78 + ox, 43 + oy, BRASS_HI)
        set_pixel(im, 79 + ox, 43 + oy, INK)

    elif arm_pose == "shrug":
        # Comical shrug! Both elbows tucked, hands palms-up at shoulders
        for ax, ay in [(18, 38), (16, 41), (15, 44), (16, 46), (18, 45), (20, 43)]:
            set_pixel(im, ax + ox, ay + oy, STEEL_HI)
        set_pixel(im, 21 + ox, 41 + oy, BRASS_HI)
        set_pixel(im, 22 + ox, 40 + oy, BRASS_HI)

        for ax, ay in [(64, 38), (66, 41), (67, 44), (66, 46), (64, 45), (62, 43)]:
            set_pixel(im, ax + ox, ay + oy, STEEL_HI)
        set_pixel(im, 61 + ox, 41 + oy, BRASS_HI)
        set_pixel(im, 60 + ox, 40 + oy, BRASS_HI)

    # ==========================================================================
    # F. BASE GIMBAL & HYDRAULIC ACCORDION NECK
    # Connected to dispensary counter window (x: 35..49, y: 65..75)
    # ==========================================================================
    for ny in range(65 + oy, 76):
        # Ribbed gooseneck hydraulic neck
        nw = 12
        for nx in range(42 - nw // 2, 42 + nw // 2):
            if nx in (42 - nw // 2, 42 + nw // 2 - 1) or ny % 3 == 0:
                set_pixel(im, nx, ny, INK)
            elif ny % 3 == 1:
                set_pixel(im, nx, ny, STEEL_SPEC)
            else:
                set_pixel(im, nx, ny, STEEL_HI)

    return im

# ------------------------------------------------------------------------------
# 2. GENERATE ALL 10 EXPRESSION SHEETS & REVIEW ASSETS
# ------------------------------------------------------------------------------
def main():
    os.makedirs("assets/dose", exist_ok=True)
    os.makedirs("assets/dose_review", exist_ok=True)

    print("=== Crafting Comical Claptrap-Spirit DOSE Robot ===")

    # 1. Neutral Base Production Sprite (assets/dose/head.png, 84x76)
    dose_neutral = build_claptrap_dose("neutral", arm_pose="counter", jaw_open=0, gauge_psi="normal")
    dose_neutral.save("assets/dose/head.png")
    print("Saved assets/dose/head.png (84x76)")

    # 2. Build 10 Emotional States Suite
    expressions = [
        ("1. NEUTRAL",    "neutral",    "counter", 0, "normal"),
        ("2. EXCITED",    "happy",      "wave",    1, "high"),
        ("3. PANIC",      "panic",      "panic",   2, "danger"),
        ("4. SKEPTICAL",  "squint",     "point",   0, "normal"),
        ("5. RARE STAR",  "sparkle",    "wave",    2, "danger"),
        ("6. WINK PUNCH", "wink",       "point",   1, "high"),
        ("7. WORRIED",    "worried",    "shrug",   1, "high"),
        ("8. SAD DEJECT", "sad",        "counter", 0, "zero"),
        ("9. GLITCH",     "glitch",     "panic",   2, "danger"),
        ("10. POWER DOWN","off",        "counter", 0, "zero"),
    ]

    # Composite Grid Showcase (2 columns x 5 rows at 4x scale)
    card_w = 84 * 4
    card_h = 76 * 4
    grid_img = Image.new("RGBA", (card_w * 2 + 60, card_h * 5 + 180), WALL)
    draw_g = ImageDraw.Draw(grid_img)
    draw_g.text((20, 15), "DOSE CHARACTER OVERHAUL: COMICAL CLAPTRAP-SPIRIT DISPENSARY AUTOMATON", fill=CREAM)
    draw_g.text((20, 35), "Asymmetrical Chassis · Cyclops Ocular Unit · Spring Reflector · Steam Gauge · Articulated Claws", fill=STEEL_LT)

    for i, (title, eye, arms, jaw, psi) in enumerate(expressions):
        col = i % 2
        row = i // 2
        px = 20 + col * (card_w + 20)
        py = 65 + row * (card_h + 24)

        char_im = build_claptrap_dose(eye, arm_pose=arms, jaw_open=jaw, gauge_psi=psi)
        scaled = char_im.resize((card_w, card_h), Image.NEAREST)

        draw_g.rectangle([px - 1, py - 1, px + card_w, py + card_h], outline=INK)
        grid_img.paste(scaled, (px, py), scaled)
        draw_g.text((px, py - 14), title, fill=PEACH)

    grid_img.save("assets/dose_review/claptrap_dose_expressions_showcase.png")
    print("Saved assets/dose_review/claptrap_dose_expressions_showcase.png")

    # 3. Direct Side-by-Side Comparison: Generic Square vs Comical Claptrap DOSE
    # Load old generic square
    old_head = Image.open("assets/dose_review/dx01_head_showcase.png").crop((20, 65, 20 + 72 * 4, 65 + 56 * 4))
    new_head = dose_neutral.resize((84 * 4, 76 * 4), Image.NEAREST)

    comp_w = old_head.width + new_head.width + 80
    comp_h = max(old_head.height, new_head.height) + 120
    comp_img = Image.new("RGBA", (comp_w, comp_h), WALL)
    dc = ImageDraw.Draw(comp_img)
    dc.text((20, 15), "DESIGN COMPARISON: PREVIOUS GENERIC SQUARE VS NEW COMICAL CLAPTRAP-SPIRIT DOSE", fill=CREAM)
    dc.text((20, 35), "Transforming DOSE from a generic flat monitor head into a quirky, satirical dispensary character", fill=STEEL_LT)

    # Old
    dc.text((20, 60), "BEFORE: Generic Square / Flat Monitor", fill=PEACH_DIM)
    dc.rectangle([19, 79, 20 + old_head.width, 80 + old_head.height], outline=INK)
    comp_img.paste(old_head, (20, 80), old_head)

    # New
    new_x = 40 + old_head.width
    dc.text((new_x, 60), "AFTER: Comical Claptrap-Spirit Satirical Automaton", fill=PEACH)
    dc.rectangle([new_x - 1, 79, new_x + new_head.width, 80 + new_head.height], outline=INK)
    comp_img.paste(new_head, (new_x, 80), new_head)

    comp_img.save("assets/dose_review/dose_claptrap_vs_generic_comparison.png")
    print("Saved assets/dose_review/dose_claptrap_vs_generic_comparison.png")

    # 4. Animated GIF 1: Idle Breathing & Spring Wobble (dose_blink.gif)
    idle_frames = []
    # 16 frame loop with subtle spring sway, blinking cyclops shutter, and needle twitch
    for t in range(16):
        sway_x = int(math.sin(t * math.pi / 8) * 1.2)
        sway_y = int(math.cos(t * math.pi / 8) * 0.8)
        # Blink shutter on frame 7..8
        eye = "squint" if t in (7, 8) else "neutral"
        psi = "high" if t in (12, 13) else "normal"
        f = build_claptrap_dose(eye, arm_pose="counter", jaw_open=0, gauge_psi=psi, wobble_x=sway_x, wobble_y=sway_y)
        f_scaled = f.resize((84 * 3, 76 * 3), Image.NEAREST)
        idle_frames.append((f_scaled, 110))

    gif_imgs = [fr[0] for fr in idle_frames]
    gif_durs = [fr[1] for fr in idle_frames]
    gif_imgs[0].save(
        "assets/dose_review/dose_blink.gif",
        save_all=True,
        append_images=gif_imgs[1:],
        duration=gif_durs,
        loop=0
    )
    print("Saved assets/dose_review/dose_blink.gif")

    # 5. Animated GIF 2: Speech & Vocoder Clatter (dose_talk.gif)
    talk_frames = []
    pattern = [
        (1, "neutral", "counter", "normal", 0),
        (2, "happy",   "wave",    "high",   1),
        (0, "happy",   "wave",    "normal", 0),
        (2, "neutral", "point",   "high",  -1),
        (1, "squint",  "point",   "normal", 0),
        (0, "neutral", "counter", "normal", 0),
        (2, "happy",   "wave",    "danger", 1),
        (1, "neutral", "counter", "high",   0)
    ]
    for jaw, eye, arm, psi, wx in pattern:
        f = build_claptrap_dose(eye, arm_pose=arm, jaw_open=jaw, gauge_psi=psi, wobble_x=wx, wobble_y=0)
        f_scaled = f.resize((84 * 3, 76 * 3), Image.NEAREST)
        talk_frames.append((f_scaled, 120))

    t_imgs = [fr[0] for fr in talk_frames]
    t_durs = [fr[1] for fr in talk_frames]
    t_imgs[0].save(
        "assets/dose_review/dose_talk.gif",
        save_all=True,
        append_images=t_imgs[1:],
        duration=t_durs,
        loop=0
    )
    print("Saved assets/dose_review/dose_talk.gif")

    # 6. Animated GIF 3: Claptrap Panic Flail (dose_panic.gif)
    panic_frames = []
    for t in range(12):
        px = int(math.sin(t * math.pi / 3) * 2.5)
        py = int(abs(math.cos(t * math.pi / 3)) * -2)
        f = build_claptrap_dose("panic", arm_pose="panic", jaw_open=2, gauge_psi="danger", wobble_x=px, wobble_y=py)
        f_scaled = f.resize((84 * 3, 76 * 3), Image.NEAREST)
        panic_frames.append((f_scaled, 80))

    p_imgs = [fr[0] for fr in panic_frames]
    p_durs = [fr[1] for fr in panic_frames]
    p_imgs[0].save(
        "assets/dose_review/dose_panic.gif",
        save_all=True,
        append_images=p_imgs[1:],
        duration=p_durs,
        loop=0
    )
    print("Saved assets/dose_review/dose_panic.gif")

    # 7. Update Model Sheet Anchor (assets/dose/dx00_model_sheet.png, 225x400)
    # Load model sheet, clear old head area, paste new comical DOSE into counter window
    model_sheet = Image.open("assets/dose/dx00_model_sheet.png").copy()
    mpix = model_sheet.load()

    # Clear old head region in counter window (x: 20..108, y: 45..115)
    for y in range(48, 118):
        for x in range(24, 108):
            # Restore dark interior counter wall background using locked palette
            mpix[x, y] = WALL if y % 2 == 0 else INK

    # Paste new comical DOSE into counter window at (24, 44)
    dose_in_window = build_claptrap_dose("neutral", arm_pose="counter", jaw_open=0, gauge_psi="normal")
    model_sheet.paste(dose_in_window, (24, 44), dose_in_window)
    model_sheet.save("assets/dose/dx00_model_sheet.png")
    print("Updated assets/dose/dx00_model_sheet.png with Comical Claptrap DOSE")

    # Update DX-00 showcase
    sw_w = 225 * 1 + 225 * 2 + 225 * 4 + 80
    sw_h = 400 * 4 + 100
    sc_dx00 = Image.new("RGBA", (sw_w, sw_h), WALL)
    d0 = ImageDraw.Draw(sc_dx00)
    d0.text((20, 15), "DX-00 REVISION 3: DOSE DISPENSARY MACHINE WITH COMICAL CLAPTRAP-SPIRIT BOT", fill=CREAM)
    d0.text((20, 35), "Asymmetrical Comical Robot · Clean 16-Bit Sign Typography · Dr. Vey (Woman Scientist) · Lamson Tubes", fill=STEEL_LT)

    cx = 20
    for s in (1, 2, 4):
        scaled = model_sheet.resize((225 * s, 400 * s), Image.NEAREST)
        y = 70
        d0.rectangle([cx - 1, y - 1, cx + 225 * s, y + 400 * s], outline=INK)
        sc_dx00.paste(scaled, (cx, y), scaled)
        d0.text((cx, y + 400 * s + 8), f"Scale {s}x ({225*s}x{400*s} px)", fill=PEACH)
        cx += 225 * s + 20
    sc_dx00.save("assets/dose_review/dx00_model_sheet_showcase.png")
    print("Saved assets/dose_review/dx00_model_sheet_showcase.png")

    print("\n=== Comical DOSE Crafting Complete! ===")

if __name__ == "__main__":
    main()
