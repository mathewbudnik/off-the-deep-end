#!/usr/bin/env python3
"""
craft_missing_combat_sprites.py
Generates pixel-perfect 16-bit arcade combat sprites for augments missing dedicated in-game visuals:
1. hero/shot_hook.png (24x10, 2 frames) - Rusty Hook barbed iron harpoon dart
2. fx/fx_hook_impact.png (32x32, 4 frames) - Rusty Hook arterial rupture tear strike
3. hero/shot_drool.png (18x8, 2 frames) - Toxic Drool bubbling radioactive venom globule
4. hero/shot_spit.png (20x8, 2 frames) - Smoldering Spit incandescent plasma fire dart
5. fx/fx_spit_impact.png (32x32, 4 frames) - Smoldering Spit plasma incendiary splash
6. hero/shot_frost.png (20x8, 2 frames) - Frostbite Fang razor cryo icicle spike dart
7. fx/fx_frost_impact.png (32x32, 4 frames) - Frostbite Fang crystalline hoarfrost splinter flash
8. hero/shot_bounce.png (16x8, 2 frames) - Boing Bullets kinetic brass rebounding slug

Guarantees 100% compliance with Art Guardrails:
- Binary alpha only (0 or 255)
- Exact dimension integrity: width == frameW * frames, height == frameH
- Strict cassette-futurist palette colors (no unauthorized enemy yellow #F4E04D on player effects)
"""

import os
from PIL import Image

ASSETS_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets")

# Palette constants
INK = (7, 6, 15, 255)         # #07060F near black
FLASH = (255, 255, 255, 255)  # #FFFFFF core hit flash
WHITE = (242, 247, 240, 255)  # #F2F7F0 off white
MINT = (124, 245, 208, 255)   # #7CF5D0 hero mint
MINT_HI = (217, 255, 243, 255)# #D9FFF3
MINT_SH = (63, 201, 164, 255) # #3FC9A4

# Rupture / Blood
RUPTURE = (194, 24, 58, 255)  # #C2183A
RED = (255, 45, 85, 255)      # #FF2D55
CRIMSON = (155, 27, 48, 255)  # #9B1B30
RUST = (210, 107, 53, 255)    # #D26B35
BRASS = (210, 145, 60, 255)   # #D2913C
AMBER = (255, 179, 107, 255)  # #FFB36B

# Plasma / Fire
PLASMA = (255, 107, 53, 255)  # #FF6B35
FIRE = (255, 138, 26, 255)    # #FF8A1A
CRIT_Y = (255, 224, 58, 255)  # #FFE03A

# Radiation / Toxin
RAD = (168, 255, 62, 255)     # #A8FF3E
ACID = (46, 111, 64, 255)     # #2E6F40
RAD_HI = (215, 255, 120, 255) # bright radioactive tint

# Cryo / Ice
CRYO = (127, 230, 255, 255)   # #7FE6FF
CRYO_DEEP = (27, 46, 74, 255) # #1B2E4A
ICE_HI = (210, 248, 255, 255) # ice gleam

STEEL = (154, 150, 190, 255)  # #9A96BE
STEEL_DK = (70, 75, 120, 255) # #464B78
CLEAR = (0, 0, 0, 0)

def create_sprite(w, h):
    return Image.new("RGBA", (w, h), CLEAR)

def set_px(img, x, y, col):
    if 0 <= x < img.width and 0 <= y < img.height:
        img.putpixel((x, y), col)

def draw_rect(img, x0, y0, x1, y1, col):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            set_px(img, x, y, col)

# -----------------------------------------------------------------------------
# 1. hero/shot_hook.png (24x10, 2 frames -> 48x10)
# Barbed rusted-iron harpoon dart with jagged flukes and trailing arterial wake
# -----------------------------------------------------------------------------
def craft_shot_hook():
    fw, fh = 24, 10
    img = create_sprite(fw * 2, fh)

    for f in range(2):
        ox = f * fw
        # Harpoon flying right (+X)
        # Main spearhead tip
        set_px(img, ox + 22, 4, INK)
        set_px(img, ox + 22, 5, INK)
        set_px(img, ox + 21, 4, FLASH)
        set_px(img, ox + 21, 5, WHITE)

        # Spear head wedge
        for x in range(17, 21):
            y_span = (21 - x) // 2 + 1
            for dy in range(-y_span, y_span + 1):
                y = 4 + dy if dy <= 0 else 5 + (dy - 1)
                if dy == -y_span or dy == y_span:
                    set_px(img, ox + x, y, INK)
                else:
                    col = WHITE if dy == 0 and x >= 19 else (BRASS if (x + y + f) % 2 == 0 else RUST)
                    set_px(img, ox + x, y, col)

        # Barbed reverse flukes (hook flukes pointing back)
        # Upper fluke
        set_px(img, ox + 18, 1, INK)
        set_px(img, ox + 17, 1, INK)
        set_px(img, ox + 16, 2, INK)
        set_px(img, ox + 15, 2, INK)
        set_px(img, ox + 17, 2, BRASS)
        set_px(img, ox + 16, 3, RUST)

        # Lower fluke
        set_px(img, ox + 18, 8, INK)
        set_px(img, ox + 17, 8, INK)
        set_px(img, ox + 16, 7, INK)
        set_px(img, ox + 15, 7, INK)
        set_px(img, ox + 17, 7, BRASS)
        set_px(img, ox + 16, 6, RUST)

        # Shaft (heavy iron bar, pitted rust)
        for x in range(7, 17):
            set_px(img, ox + x, 3, INK)
            set_px(img, ox + x, 6, INK)
            # Pitted iron pattern
            c4 = STEEL_DK if (x + f) % 3 == 0 else (RUST if (x * 3) % 4 == 0 else STEEL)
            c5 = RUST if (x + f) % 2 == 0 else (STEEL_DK if x % 3 == 1 else STEEL)
            set_px(img, ox + x, 4, c4)
            set_px(img, ox + x, 5, c5)

        # Shaft tail cap
        set_px(img, ox + 6, 3, INK)
        set_px(img, ox + 6, 4, BRASS)
        set_px(img, ox + 6, 5, BRASS)
        set_px(img, ox + 6, 6, INK)
        set_px(img, ox + 5, 4, INK)
        set_px(img, ox + 5, 5, INK)

        # Trailing arterial wake / cavitation bubbles
        if f == 0:
            set_px(img, ox + 4, 4, RED)
            set_px(img, ox + 3, 5, RUPTURE)
            set_px(img, ox + 2, 4, CRIMSON)
            set_px(img, ox + 1, 3, RED)
            set_px(img, ox + 0, 5, RUPTURE)
        else:
            set_px(img, ox + 4, 5, RED)
            set_px(img, ox + 3, 4, RUPTURE)
            set_px(img, ox + 2, 5, RED)
            set_px(img, ox + 1, 6, CRIMSON)
            set_px(img, ox + 0, 4, RUPTURE)

    out_path = os.path.join(ASSETS_DIR, "hero", "shot_hook.png")
    img.save(out_path)
    print(f"Created {out_path} ({img.size})")

# -----------------------------------------------------------------------------
# 2. fx/fx_hook_impact.png (32x32, 4 frames -> 128x32)
# Barbed hook arterial rupture strike / kinetic laceration spall
# -----------------------------------------------------------------------------
def craft_fx_hook_impact():
    fw, fh = 32, 32
    img = create_sprite(fw * 4, fh)

    # Frame 0: Violent kinetic puncture flash
    f0 = 0
    ox = f0 * fw
    # Center flash
    draw_rect(img, ox + 14, 14, ox + 17, 17, FLASH)
    # Iron hook bite tips
    set_px(img, ox + 13, 13, BRASS)
    set_px(img, ox + 18, 13, BRASS)
    set_px(img, ox + 13, 18, BRASS)
    set_px(img, ox + 18, 18, BRASS)
    for p in [(12,12), (19,12), (12,19), (19,19), (15,12), (16,12), (15,19), (16,19), (12,15), (12,16), (19,15), (19,16)]:
        set_px(img, ox + p[0], p[1], INK)
    # Kinetic shock sparks
    for sp in [(10,15), (21,16), (15,9), (16,22)]:
        set_px(img, ox + sp[0], sp[1], WHITE)

    # Frame 1: Tearing double-gash laceration + arterial blood blowout
    f1 = 1
    ox = f1 * fw
    # Primary curved tear gash (upper left to lower right)
    for (x, y) in [(10, 8), (11, 9), (12, 10), (13, 12), (14, 14), (15, 15), (17, 17), (18, 19), (20, 21), (21, 23)]:
        set_px(img, ox + x, y, RED)
        set_px(img, ox + x - 1, y, INK)
        set_px(img, ox + x + 1, y, RUPTURE)
    # Secondary counter-gash (tearing hook exit)
    for (x, y) in [(22, 10), (20, 12), (18, 13), (15, 15), (13, 18), (11, 20), (9, 22)]:
        set_px(img, ox + x, y, RED)
        set_px(img, ox + x, y - 1, INK)
        set_px(img, ox + x, y + 1, CRIMSON)
    # Core impact burst
    draw_rect(img, ox + 14, 14, ox + 16, 16, FLASH)
    # Flying jagged iron rust spalls
    set_px(img, ox + 24, 14, RUST)
    set_px(img, ox + 25, 14, INK)
    set_px(img, ox + 7, 16, BRASS)
    set_px(img, ox + 6, 16, INK)

    # Frame 2: Arterial droplets spraying outward, tear deepening
    f2 = 2
    ox = f2 * fw
    # Gash wound in body
    for (x, y) in [(12, 11), (13, 12), (14, 14), (15, 15), (17, 17), (18, 18)]:
        set_px(img, ox + x, y, CRIMSON)
        set_px(img, ox + x - 1, y, INK)
    # Splattering droplets radiating
    droplets = [
        (6, 6, RED), (5, 7, RUPTURE), (25, 7, RED), (26, 8, CRIMSON),
        (26, 23, RED), (27, 24, RUPTURE), (5, 24, RED), (6, 25, CRIMSON),
        (15, 4, RED), (16, 3, RUPTURE), (15, 27, RED), (16, 28, CRIMSON),
        (3, 15, RED), (28, 16, RED)
    ]
    for dx, dy, col in droplets:
        set_px(img, ox + dx, dy, col)
        set_px(img, ox + dx + 1, dy, INK)

    # Frame 3: Dissipating droplets & residual wound contour
    f3 = 3
    ox = f3 * fw
    # Residue wound
    set_px(img, ox + 14, 14, CRIMSON)
    set_px(img, ox + 15, 15, CRIMSON)
    set_px(img, ox + 16, 16, CRIMSON)
    # Outer mist dots
    for (x, y) in [(4, 4), (27, 5), (28, 25), (4, 26), (15, 2), (16, 29), (2, 15), (29, 16)]:
        set_px(img, ox + x, y, RUPTURE)

    out_path = os.path.join(ASSETS_DIR, "fx", "fx_hook_impact.png")
    img.save(out_path)
    print(f"Created {out_path} ({img.size})")

# -----------------------------------------------------------------------------
# 3. hero/shot_drool.png (18x8, 2 frames -> 36x8)
# Viscous bubbling radioactive emerald venom globule
# -----------------------------------------------------------------------------
def craft_shot_drool():
    fw, fh = 18, 8
    img = create_sprite(fw * 2, fh)

    for f in range(2):
        ox = f * fw
        # Rounded venom head dome at (ox + 16, 3..4)
        set_px(img, ox + 17, 3, INK)
        set_px(img, ox + 17, 4, INK)
        set_px(img, ox + 16, 2, INK)
        set_px(img, ox + 16, 5, INK)
        set_px(img, ox + 16, 3, RAD_HI)
        set_px(img, ox + 16, 4, RAD)

        # Core globule (x=11..15)
        for x in range(11, 16):
            set_px(img, ox + x, 1, INK)
            set_px(img, ox + x, 6, INK)
            set_px(img, ox + x, 2, RAD_HI if f == 0 and x == 14 else RAD)
            set_px(img, ox + x, 3, FLASH if x in (13, 14) else MINT)
            set_px(img, ox + x, 4, FLASH if x in (12, 13) else MINT)
            set_px(img, ox + x, 5, ACID)

        # Neck pinch (x=7..10)
        for x in range(7, 11):
            y_top = 2 if f == 0 else 3
            y_bot = 5 if f == 0 else 4
            set_px(img, ox + x, y_top - 1, INK)
            set_px(img, ox + x, y_bot + 1, INK)
            for y in range(y_top, y_bot + 1):
                col = RAD if y == y_top else ACID
                set_px(img, ox + x, y, col)

        # Trailing droplet string & detaching droplets (x=0..6)
        if f == 0:
            set_px(img, ox + 5, 3, INK)
            set_px(img, ox + 5, 4, RAD)
            set_px(img, ox + 5, 5, INK)
            set_px(img, ox + 4, 4, RAD)
            set_px(img, ox + 2, 4, RAD_HI)
            set_px(img, ox + 2, 5, INK)
            set_px(img, ox + 1, 4, ACID)
            set_px(img, ox + 0, 3, RAD)
        else:
            set_px(img, ox + 6, 3, RAD)
            set_px(img, ox + 6, 4, INK)
            set_px(img, ox + 4, 3, INK)
            set_px(img, ox + 4, 4, RAD_HI)
            set_px(img, ox + 4, 5, INK)
            set_px(img, ox + 3, 4, RAD)
            set_px(img, ox + 1, 5, RAD)
            set_px(img, ox + 0, 4, ACID)

    out_path = os.path.join(ASSETS_DIR, "hero", "shot_drool.png")
    img.save(out_path)
    print(f"Created {out_path} ({img.size})")

# -----------------------------------------------------------------------------
# 4. hero/shot_spit.png (20x8, 2 frames -> 40x8)
# Incandescent plasma spitfire projectile with trailing flame embers
# -----------------------------------------------------------------------------
def craft_shot_spit():
    fw, fh = 20, 8
    img = create_sprite(fw * 2, fh)

    for f in range(2):
        ox = f * fw
        # Conical piercing flame tip at (ox + 18, 3..4)
        set_px(img, ox + 19, 3, INK)
        set_px(img, ox + 19, 4, INK)
        set_px(img, ox + 18, 3, FLASH)
        set_px(img, ox + 18, 4, FLASH)
        set_px(img, ox + 18, 2, INK)
        set_px(img, ox + 18, 5, INK)

        # Blazing incandescent core (x=12..17)
        for x in range(12, 18):
            set_px(img, ox + x, 1, INK)
            set_px(img, ox + x, 6, INK)
            set_px(img, ox + x, 2, AMBER)
            set_px(img, ox + x, 3, FLASH if x >= 14 else CRIT_Y)
            set_px(img, ox + x, 4, FLASH if x >= 14 else CRIT_Y)
            set_px(img, ox + x, 5, PLASMA)

        # Sputtering flame tongues and embers (x=0..11)
        for x in range(8, 12):
            set_px(img, ox + x, 2, INK)
            set_px(img, ox + x, 3, PLASMA)
            set_px(img, ox + x, 4, FIRE)
            set_px(img, ox + x, 5, INK)

        if f == 0:
            set_px(img, ox + 7, 2, FIRE)
            set_px(img, ox + 6, 2, INK)
            set_px(img, ox + 6, 4, PLASMA)
            set_px(img, ox + 5, 4, AMBER)
            set_px(img, ox + 4, 3, FIRE)
            set_px(img, ox + 2, 4, CRIT_Y)
            set_px(img, ox + 1, 3, PLASMA)
            set_px(img, ox + 0, 5, FIRE)
        else:
            set_px(img, ox + 7, 5, FIRE)
            set_px(img, ox + 6, 5, INK)
            set_px(img, ox + 6, 3, PLASMA)
            set_px(img, ox + 5, 3, AMBER)
            set_px(img, ox + 4, 4, FIRE)
            set_px(img, ox + 3, 2, CRIT_Y)
            set_px(img, ox + 1, 4, PLASMA)
            set_px(img, ox + 0, 3, FIRE)

    out_path = os.path.join(ASSETS_DIR, "hero", "shot_spit.png")
    img.save(out_path)
    print(f"Created {out_path} ({img.size})")

# -----------------------------------------------------------------------------
# 5. fx/fx_spit_impact.png (32x32, 4 frames -> 128x32)
# Plasma incendiary splash detonation
# -----------------------------------------------------------------------------
def craft_fx_spit_impact():
    fw, fh = 32, 32
    img = create_sprite(fw * 4, fh)

    # Frame 0: Blazing solar thermal impact flash
    f0 = 0
    ox = f0 * fw
    draw_rect(img, ox + 13, 13, ox + 18, 18, FLASH)
    for p in [(12,14), (12,17), (19,14), (19,17), (14,12), (17,12), (14,19), (17,19)]:
        set_px(img, ox + p[0], p[1], CRIT_Y)
    for p in [(11,13), (20,13), (11,18), (20,18), (13,11), (18,11), (13,20), (18,20)]:
        set_px(img, ox + p[0], p[1], INK)
    # Radiating fire sparks
    for sp in [(10,10), (21,10), (10,21), (21,21)]:
        set_px(img, ox + sp[0], sp[1], PLASMA)

    # Frame 1: Expanding flame burst with thermal shock corona
    f1 = 1
    ox = f1 * fw
    draw_rect(img, ox + 14, 14, ox + 17, 17, FLASH)
    for (x, y) in [
        (12,13), (13,12), (18,12), (19,13), (12,18), (13,19), (18,19), (19,18),
        (11,15), (11,16), (20,15), (20,16), (15,11), (16,11), (15,20), (16,20)
    ]:
        set_px(img, ox + x, y, CRIT_Y)
    # Splashing incendiary flame blobs
    for bx, by in [(9, 9), (22, 9), (9, 22), (22, 22), (15, 7), (16, 7), (15, 24), (16, 24), (7, 15), (24, 16)]:
        set_px(img, ox + bx, by, PLASMA)
        set_px(img, ox + bx + 1, by, INK)

    # Frame 2: Detaching flame droplets and flickering plasma tongues
    f2 = 2
    ox = f2 * fw
    # Center ring opening up
    for (x, y) in [(13,13), (18,13), (13,18), (18,18)]:
        set_px(img, ox + x, y, INK)
    for (x, y) in [(14,12), (17,12), (14,19), (17,19), (12,14), (12,17), (19,14), (19,17)]:
        set_px(img, ox + x, y, FIRE)
    # Outer flying embers
    embers = [
        (6, 6, AMBER), (25, 6, CRIT_Y), (6, 25, PLASMA), (25, 25, AMBER),
        (15, 4, FIRE), (16, 27, PLASMA), (4, 15, FIRE), (27, 16, AMBER)
    ]
    for ex, ey, col in embers:
        set_px(img, ox + ex, ey, col)
        set_px(img, ox + ex, ey + 1, INK)

    # Frame 3: Dissipating scorch particles
    f3 = 3
    ox = f3 * fw
    for (x, y) in [(5, 5), (26, 5), (5, 26), (26, 26), (15, 2), (16, 29), (2, 15), (29, 16)]:
        set_px(img, ox + x, y, PLASMA)

    out_path = os.path.join(ASSETS_DIR, "fx", "fx_spit_impact.png")
    img.save(out_path)
    print(f"Created {out_path} ({img.size})")

# -----------------------------------------------------------------------------
# 6. hero/shot_frost.png (20x8, 2 frames -> 40x8)
# Razor cryo icicle spike dart with cold mist trail
# -----------------------------------------------------------------------------
def craft_shot_frost():
    fw, fh = 20, 8
    img = create_sprite(fw * 2, fh)

    for f in range(2):
        ox = f * fw
        # Needle-sharp crystal point (ox + 18..19, 3..4)
        set_px(img, ox + 19, 3, INK)
        set_px(img, ox + 19, 4, INK)
        set_px(img, ox + 18, 3, FLASH)
        set_px(img, ox + 18, 4, ICE_HI)

        # Faceted cryo diamond crystal body (x=11..17)
        for x in range(11, 18):
            y_span = min(3, (x - 10))
            set_px(img, ox + x, 3 - y_span, INK)
            set_px(img, ox + x, 4 + y_span, INK)
            for y in range(4 - y_span, 4 + y_span):
                if y == 3:
                    set_px(img, ox + x, y, FLASH if x >= 15 else ICE_HI)
                elif y == 4:
                    set_px(img, ox + x, y, CRYO if (x + f) % 2 == 0 else ICE_HI)
                elif y < 3:
                    set_px(img, ox + x, y, CRYO)
                else:
                    set_px(img, ox + x, y, CRYO_DEEP)

        # Cryo facet trailing shaft & cold mist (x=0..10)
        for x in range(7, 11):
            set_px(img, ox + x, 2, INK)
            set_px(img, ox + x, 3, CRYO)
            set_px(img, ox + x, 4, CRYO_DEEP)
            set_px(img, ox + x, 5, INK)

        if f == 0:
            set_px(img, ox + 6, 2, CRYO)
            set_px(img, ox + 5, 2, INK)
            set_px(img, ox + 5, 4, ICE_HI)
            set_px(img, ox + 3, 3, CRYO)
            set_px(img, ox + 2, 4, CRYO_DEEP)
            set_px(img, ox + 1, 2, CRYO)
            set_px(img, ox + 0, 4, ICE_HI)
        else:
            set_px(img, ox + 6, 5, CRYO)
            set_px(img, ox + 5, 5, INK)
            set_px(img, ox + 5, 3, ICE_HI)
            set_px(img, ox + 3, 4, CRYO)
            set_px(img, ox + 2, 3, CRYO_DEEP)
            set_px(img, ox + 1, 5, CRYO)
            set_px(img, ox + 0, 3, ICE_HI)

    out_path = os.path.join(ASSETS_DIR, "hero", "shot_frost.png")
    img.save(out_path)
    print(f"Created {out_path} ({img.size})")

# -----------------------------------------------------------------------------
# 7. fx/fx_frost_impact.png (32x32, 4 frames -> 128x32)
# Crystalline hoarfrost splinter flash on hit
# -----------------------------------------------------------------------------
def craft_fx_frost_impact():
    fw, fh = 32, 32
    img = create_sprite(fw * 4, fh)

    # Frame 0: Glacial needle impact flash
    f0 = 0
    ox = f0 * fw
    draw_rect(img, ox + 14, 14, ox + 17, 17, FLASH)
    # Radiating cardinal ice points
    for p in [(15,11), (16,11), (15,20), (16,20), (11,15), (11,16), (20,15), (20,16)]:
        set_px(img, ox + p[0], p[1], ICE_HI)
    for p in [(14,10), (17,10), (14,21), (17,21), (10,14), (10,17), (21,14), (21,17)]:
        set_px(img, ox + p[0], p[1], INK)

    # Frame 1: 4 faceted crystal shards bursting radially outward
    f1 = 1
    ox = f1 * fw
    # Hollow center ring
    draw_rect(img, ox + 14, 14, ox + 17, 17, INK)
    set_px(img, ox + 15, 15, ICE_HI)
    set_px(img, ox + 16, 16, ICE_HI)
    # 4 outward ice needles
    shards = [
        # Up-right shard
        [(19,12), (20,11), (21,10), (22,9)],
        # Up-left shard
        [(12,12), (11,11), (10,10), (9,9)],
        # Down-right shard
        [(19,19), (20,20), (21,21), (22,22)],
        # Down-left shard
        [(12,19), (11,20), (10,21), (9,22)],
    ]
    for pts in shards:
        for i, (sx, sy) in enumerate(pts):
            col = FLASH if i == len(pts)-1 else (ICE_HI if i == len(pts)-2 else CRYO)
            set_px(img, ox + sx, sy, col)
            set_px(img, ox + sx + 1, sy, INK)

    # Frame 2: Crystal shards fragmenting into ice dust
    f2 = 2
    ox = f2 * fw
    ice_dust = [
        (7, 7, ICE_HI), (8, 6, CRYO), (24, 7, ICE_HI), (25, 6, CRYO),
        (7, 24, CRYO), (8, 25, ICE_HI), (24, 24, CRYO), (25, 25, ICE_HI),
        (15, 5, CRYO), (16, 26, CRYO), (5, 15, ICE_HI), (26, 16, ICE_HI)
    ]
    for dx, dy, col in ice_dust:
        set_px(img, ox + dx, dy, col)
        set_px(img, ox + dx, dy + 1, INK)

    # Frame 3: Dissipating sub-zero vapor
    f3 = 3
    ox = f3 * fw
    for (x, y) in [(5, 5), (26, 5), (5, 26), (26, 26), (15, 2), (16, 29), (2, 15), (29, 16)]:
        set_px(img, ox + x, y, CRYO)

    out_path = os.path.join(ASSETS_DIR, "fx", "fx_frost_impact.png")
    img.save(out_path)
    print(f"Created {out_path} ({img.size})")

# -----------------------------------------------------------------------------
# 8. hero/shot_bounce.png (16x8, 2 frames -> 32x8)
# Kinetic brass rebounding slug
# -----------------------------------------------------------------------------
def craft_shot_bounce():
    fw, fh = 16, 8
    img = create_sprite(fw * 2, fh)

    for f in range(2):
        ox = f * fw
        # Heavy rounded brass nose (ox + 13..15, 2..5)
        set_px(img, ox + 15, 3, INK)
        set_px(img, ox + 15, 4, INK)
        set_px(img, ox + 14, 2, INK)
        set_px(img, ox + 14, 5, INK)
        set_px(img, ox + 14, 3, WHITE)
        set_px(img, ox + 14, 4, BRASS)

        # Cylindrical slug body (x=8..13)
        for x in range(8, 14):
            set_px(img, ox + x, 1, INK)
            set_px(img, ox + x, 6, INK)
            set_px(img, ox + x, 2, AMBER if (x + f) % 2 == 0 else BRASS)
            set_px(img, ox + x, 3, WHITE if x >= 11 else AMBER)
            set_px(img, ox + x, 4, BRASS)
            set_px(img, ox + x, 5, STEEL_DK)

        # Pressurized rubberized rim band (x=10)
        set_px(img, ox + 10, 2, INK)
        set_px(img, ox + 10, 3, STEEL)
        set_px(img, ox + 10, 4, STEEL)
        set_px(img, ox + 10, 5, INK)

        # Rebounding tail cavitation halo (x=0..7)
        set_px(img, ox + 7, 2, INK)
        set_px(img, ox + 7, 3, BRASS)
        set_px(img, ox + 7, 4, BRASS)
        set_px(img, ox + 7, 5, INK)

        if f == 0:
            set_px(img, ox + 5, 2, MINT)
            set_px(img, ox + 4, 3, WHITE)
            set_px(img, ox + 3, 4, MINT)
            set_px(img, ox + 1, 3, BRASS)
        else:
            set_px(img, ox + 5, 5, MINT)
            set_px(img, ox + 4, 4, WHITE)
            set_px(img, ox + 3, 3, MINT)
            set_px(img, ox + 1, 4, BRASS)

    out_path = os.path.join(ASSETS_DIR, "hero", "shot_bounce.png")
    img.save(out_path)
    print(f"Created {out_path} ({img.size})")

if __name__ == "__main__":
    craft_shot_hook()
    craft_fx_hook_impact()
    craft_shot_drool()
    craft_shot_spit()
    craft_fx_spit_impact()
    craft_shot_frost()
    craft_fx_frost_impact()
    craft_shot_bounce()
    print("All 8 missing combat sprites successfully authored!")
