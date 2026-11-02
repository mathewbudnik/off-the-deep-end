#!/usr/bin/env python3
"""
generate_augment_icons.py - Handcrafted 24x24 Pixel Art Augment Icons for Daily Lab

Generates crisp, high-contrast, authentic 16-bit pixel art icons for all 41 missing
augments in Daily Lab, adhering 100% to ART-GUARDRAILS.md:
  - Exact 24x24 RGBA PNGs
  - Binary alpha: 0 (transparent background) or 255 (solid pixels)
  - 1px dark navy boundary outline (#0B0A1F)
  - Clear, read-at-a-glance silhouette and rich value contrast
"""

import os
import json
from PIL import Image, ImageDraw

ICONS_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "assets", "icons"))
MANIFEST_PATH = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "assets", "manifest.json"))

# Core Palette Constants
NAVY = (11, 10, 31, 255)        # 1px outline (#0B0A1F)
MINT = (124, 245, 208, 255)     # Hero suit main (#7CF5D0)
TEAL = (63, 201, 164, 255)      # Hero shade (#3FC9A4)
MINT_HI = (217, 255, 243, 255)  # Hero highlight (#D9FFF3)
LAVENDER = (185, 164, 255, 255) # Hero tank (#B9A4FF)
PURPLE_DK = (110, 60, 160, 255) # Dark purple
PEACH = (255, 181, 154, 255)    # Hope peach (#FFB59A)
ORANGE = (255, 140, 40, 255)    # Hope soft orange (#FFB36B)
GOLD = (255, 215, 50, 255)      # Coin gold
GOLD_DK = (190, 145, 25, 255)   # Shaded gold
YELLOW = (244, 224, 77, 255)    # Danger tell / warning yellow (#F4E04D)
CYAN = (0, 229, 255, 255)       # Electric cyan
CYAN_DK = (0, 140, 180, 255)    # Deep cyan
RED = (235, 45, 65, 255)        # Crimson red
RED_DK = (140, 20, 35, 255)     # Deep blood red
VIOLET = (138, 63, 208, 255)    # Mutant violet (#8A3FD0)
PLUM = (77, 24, 133, 255)       # Mutant plum (#4D1885)
COBALT = (46, 79, 216, 255)     # Electric cobalt (#2E4FD8)
BONE = (205, 191, 174, 255)     # Bone ivory (#CDBFAE)
BONE_HI = (245, 240, 230, 255)  # Bone highlight
WHITE = (255, 255, 255, 255)    # Pure white glint
STEEL = (175, 185, 200, 255)    # Polished steel
STEEL_DK = (90, 100, 120, 255)  # Dark iron

def create_icon():
    return Image.new("RGBA", (24, 24), (0, 0, 0, 0))

def apply_guardrails(im):
    """Enforces binary alpha and adds 1px navy outline around all solid pixels."""
    w, h = im.size
    pixels = im.load()
    
    # Pass 1: Binarize alpha
    for y in range(h):
        for x in range(w):
            r, g, b, a = pixels[x, y]
            if a < 100:
                pixels[x, y] = (0, 0, 0, 0)
            else:
                pixels[x, y] = (r, g, b, 255)
                
    # Pass 2: Detect boundary pixels (opaque pixel adjacent to transparent or edge)
    # and add a 1px NAVY border
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    out_pix = out.load()
    
    # First stamp navy outline into neighbors of opaque pixels
    for y in range(h):
        for x in range(w):
            if pixels[x, y][3] == 255:
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        nx, ny = x + dx, y + dy
                        if 0 <= nx < w and 0 <= ny < h:
                            if pixels[nx, ny][3] == 0:
                                out_pix[nx, ny] = NAVY
                                
    # Overlay the original opaque pixels
    for y in range(h):
        for x in range(w):
            if pixels[x, y][3] == 255:
                out_pix[x, y] = pixels[x, y]
                
    return out

# ==============================================================================
# 41 HANDCRAFTED ICON RENDERERS
# ==============================================================================

def draw_twitch_finger():
    im = create_icon()
    d = ImageDraw.Draw(im)
    # Pointing robotic gauntlet finger
    d.rectangle([6, 12, 16, 18], fill=STEEL_DK)
    d.rectangle([8, 14, 14, 16], fill=GOLD_DK)
    # Extended index finger
    d.polygon([(11, 13), (17, 7), (19, 9), (13, 15)], fill=STEEL)
    d.line([(12, 12), (18, 6)], fill=WHITE)
    # Electric spark at tip
    d.point([(20, 5), (19, 4), (21, 6)], fill=CYAN)
    d.point([(20, 4)], fill=WHITE)
    return apply_guardrails(im)

def draw_eagle_eyeballs():
    im = create_icon()
    d = ImageDraw.Draw(im)
    # Circular bionic eye socket
    d.ellipse([4, 4, 19, 19], fill=STEEL_DK)
    d.ellipse([6, 6, 17, 17], fill=STEEL)
    # Cyan glowing iris
    d.ellipse([8, 8, 15, 15], fill=CYAN)
    # Dark pupil with white glint
    d.ellipse([10, 10, 13, 13], fill=NAVY)
    d.point([(10, 9), (11, 9)], fill=WHITE)
    # Gold reticle crosshairs
    d.line([(11, 4), (11, 7)], fill=YELLOW)
    d.line([(11, 16), (11, 19)], fill=YELLOW)
    d.line([(4, 11), (7, 11)], fill=YELLOW)
    d.line([(16, 11), (19, 11)], fill=YELLOW)
    return apply_guardrails(im)

def draw_fang_multiplier():
    im = create_icon()
    d = ImageDraw.Draw(im)
    # Two curved beast fangs
    d.polygon([(6, 6), (9, 6), (7, 18)], fill=BONE)
    d.line([(7, 7), (7, 16)], fill=BONE_HI)
    d.polygon([(14, 6), (17, 6), (16, 18)], fill=BONE)
    d.line([(15, 7), (15, 16)], fill=BONE_HI)
    # Upper jaw bone gums
    d.rectangle([5, 4, 18, 7], fill=VIOLET)
    return apply_guardrails(im)

def draw_beefcake_gland():
    im = create_icon()
    d = ImageDraw.Draw(im)
    # Bulky muscular organ with steel brackets
    d.ellipse([5, 6, 18, 18], fill=RED)
    d.ellipse([7, 8, 16, 16], fill=RED_DK)
    d.rectangle([4, 11, 19, 13], fill=STEEL)
    d.rectangle([10, 4, 13, 9], fill=STEEL)
    d.point([(11, 6), (12, 12)], fill=GOLD)
    return apply_guardrails(im)

def draw_fizzy_legs():
    im = create_icon()
    d = ImageDraw.Draw(im)
    # Heavy diver boot
    d.rectangle([6, 6, 12, 14], fill=TEAL)
    d.line([(7, 7), (7, 13)], fill=MINT)
    d.rectangle([6, 14, 17, 18], fill=MINT)
    d.rectangle([5, 17, 18, 19], fill=STEEL_DK)
    # Effervescent bubbles rising
    d.ellipse([14, 6, 17, 9], fill=CYAN)
    d.point([(15, 7)], fill=WHITE)
    d.ellipse([16, 11, 18, 13], fill=CYAN)
    d.point([(12, 4)], fill=WHITE)
    return apply_guardrails(im)

def draw_spare_guts():
    im = create_icon()
    d = ImageDraw.Draw(im)
    # Coiled pressure tubing
    d.ellipse([4, 5, 19, 18], fill=LAVENDER)
    d.ellipse([7, 8, 16, 15], fill=(0, 0, 0, 0)) # hollow center
    d.rectangle([10, 4, 13, 7], fill=GOLD)
    d.rectangle([10, 16, 13, 19], fill=GOLD)
    d.point([(6, 11), (17, 11)], fill=MINT)
    return apply_guardrails(im)

def draw_daisy_zapper():
    im = create_icon()
    d = ImageDraw.Draw(im)
    # Tesla coil base
    d.rectangle([6, 16, 17, 19], fill=STEEL_DK)
    d.rectangle([8, 14, 15, 16], fill=GOLD_DK)
    # Central coil cylinder with copper wire
    d.rectangle([9, 8, 14, 14], fill=ORANGE)
    d.line([(9, 9), (14, 9)], fill=GOLD)
    d.line([(9, 11), (14, 11)], fill=GOLD)
    d.line([(9, 13), (14, 13)], fill=GOLD)
    # Top electrode sphere
    d.ellipse([8, 4, 15, 8], fill=STEEL)
    d.point([(10, 5)], fill=WHITE)
    # Electric lightning sparks
    d.point([(5, 6), (6, 5), (17, 4), (19, 6)], fill=CYAN)
    d.point([(18, 5)], fill=WHITE)
    return apply_guardrails(im)

def draw_needle_nose():
    im = create_icon()
    d = ImageDraw.Draw(im)
    # Piercing dart pointing diagonal up-right
    d.polygon([(4, 18), (6, 15), (18, 6), (19, 4), (17, 5), (8, 17)], fill=STEEL)
    d.line([(6, 16), (17, 5)], fill=WHITE)
    d.polygon([(18, 6), (20, 3), (17, 5)], fill=GOLD)
    # Rear fins
    d.polygon([(3, 16), (5, 19), (6, 16)], fill=MINT)
    d.polygon([(5, 19), (7, 21), (8, 18)], fill=MINT)
    return apply_guardrails(im)

def draw_boing_bullets():
    im = create_icon()
    d = ImageDraw.Draw(im)
    # Compressed kinetic spring
    d.line([(6, 17), (17, 17)], fill=ORANGE)
    d.line([(17, 17), (7, 13)], fill=GOLD)
    d.line([(7, 13), (16, 10)], fill=ORANGE)
    d.line([(16, 10), (8, 7)], fill=GOLD)
    d.line([(8, 7), (17, 5)], fill=ORANGE)
    # Kinetic impact shock waves
    d.arc([3, 3, 20, 20], start=220, end=320, fill=YELLOW)
    return apply_guardrails(im)

def draw_smoldering_spit():
    im = create_icon()
    d = ImageDraw.Draw(im)
    # Volcanic obsidian vent nozzle
    d.polygon([(5, 18), (8, 9), (15, 9), (18, 18)], fill=STEEL_DK)
    # Magma crack in nozzle
    d.line([(11, 17), (12, 12), (10, 10)], fill=RED)
    d.point([(11, 14)], fill=ORANGE)
    # Erupting fireball / embers
    d.ellipse([9, 4, 14, 8], fill=ORANGE)
    d.point([(11, 5), (12, 6)], fill=YELLOW)
    d.point([(15, 4), (8, 3), (12, 2)], fill=YELLOW)
    return apply_guardrails(im)

def draw_pocket_boom():
    im = create_icon()
    d = ImageDraw.Draw(im)
    # Round naval depth charge bomb
    d.ellipse([5, 6, 18, 19], fill=GOLD_DK)
    d.ellipse([7, 8, 16, 17], fill=GOLD)
    # Armored rim seam
    d.line([(5, 12), (18, 12)], fill=STEEL_DK)
    # Top neck & burning fuse
    d.rectangle([10, 4, 13, 6], fill=STEEL)
    d.line([(12, 4), (15, 2)], fill=ORANGE)
    d.point([(16, 2)], fill=YELLOW)
    d.point([(17, 1)], fill=WHITE)
    return apply_guardrails(im)

def draw_skid_marks():
    im = create_icon()
    d = ImageDraw.Draw(im)
    # Two burning boot tread streaks
    d.line([(6, 18), (10, 5)], fill=ORANGE)
    d.line([(7, 18), (11, 5)], fill=RED)
    d.line([(13, 18), (17, 5)], fill=ORANGE)
    d.line([(14, 18), (18, 5)], fill=RED)
    # Embers
    d.point([(9, 8), (16, 9), (12, 12)], fill=YELLOW)
    d.point([(10, 7)], fill=WHITE)
    return apply_guardrails(im)

def draw_bloodlust_meter():
    im = create_icon()
    d = ImageDraw.Draw(im)
    # Circular gauge casing
    d.ellipse([4, 4, 19, 19], fill=GOLD_DK)
    d.ellipse([6, 6, 17, 17], fill=WHITE)
    # Red danger zone in upper right
    d.chord([6, 6, 17, 17], start=270, end=360, fill=RED)
    # Center needle peg pointing to red
    d.ellipse([10, 10, 13, 13], fill=NAVY)
    d.line([(11, 11), (15, 7)], fill=RED)
    d.point([(16, 6)], fill=RED_DK)
    return apply_guardrails(im)

def draw_desperado_dose():
    im = create_icon()
    d = ImageDraw.Draw(im)
    # Auto-injector syringe diagonal
    d.rectangle([7, 9, 15, 14], fill=WHITE)
    d.rectangle([8, 10, 14, 13], fill=RED)
    d.line([(9, 11), (13, 11)], fill=PEACH)
    # Steel plunger and needle
    d.rectangle([4, 10, 7, 13], fill=STEEL)
    d.line([(15, 11), (20, 11)], fill=STEEL)
    d.point([(20, 11)], fill=WHITE)
    return apply_guardrails(im)

def draw_frostbite_fang():
    im = create_icon()
    d = ImageDraw.Draw(im)
    # Glacial icicle crystalline fang
    d.polygon([(9, 4), (14, 4), (16, 10), (12, 19), (7, 11)], fill=CYAN)
    d.polygon([(10, 5), (13, 5), (14, 9), (12, 17)], fill=MINT_HI)
    d.line([(11, 6), (11, 15)], fill=WHITE)
    # Frost sparkles
    d.point([(5, 8), (18, 7), (6, 15), (18, 14)], fill=WHITE)
    return apply_guardrails(im)

def draw_chain_gang_grin():
    im = create_icon()
    d = ImageDraw.Draw(im)
    # Steel mechanical jaw / teeth
    d.rectangle([5, 8, 18, 15], fill=STEEL_DK)
    # White sharp teeth
    for x in (6, 9, 12, 15):
        d.line([(x, 9), (x, 11)], fill=BONE_HI)
        d.line([(x, 12), (x, 14)], fill=BONE_HI)
    # Heavy chain link across jaw
    d.rectangle([3, 11, 7, 13], fill=GOLD)
    d.rectangle([16, 11, 20, 13], fill=GOLD)
    d.line([(7, 11), (16, 11)], fill=CYAN)
    return apply_guardrails(im)

def draw_pilot_light():
    im = create_icon()
    d = ImageDraw.Draw(im)
    # Brass nozzle
    d.rectangle([9, 14, 14, 19], fill=GOLD_DK)
    d.rectangle([10, 12, 13, 14], fill=GOLD)
    # Blue flame core
    d.ellipse([9, 5, 14, 12], fill=COBALT)
    # Cyan / orange teardrop flame
    d.ellipse([10, 4, 13, 10], fill=CYAN)
    d.point([(11, 3)], fill=ORANGE)
    d.point([(11, 2)], fill=YELLOW)
    return apply_guardrails(im)

def draw_overcharged_spleen():
    im = create_icon()
    d = ImageDraw.Draw(im)
    # Violet organ
    d.ellipse([5, 6, 18, 17], fill=VIOLET)
    d.ellipse([7, 8, 16, 15], fill=PLUM)
    # Glowing copper induction wire coils
    d.line([(6, 9), (17, 9)], fill=ORANGE)
    d.line([(6, 12), (17, 12)], fill=GOLD)
    d.line([(6, 15), (17, 15)], fill=ORANGE)
    # Sparks
    d.point([(4, 8), (19, 14)], fill=CYAN)
    return apply_guardrails(im)

def draw_cheetah_glands():
    im = create_icon()
    d = ImageDraw.Draw(im)
    # Aerodynamic cyan propulsion fin
    d.polygon([(5, 17), (19, 6), (17, 18)], fill=CYAN_DK)
    d.polygon([(7, 16), (18, 7), (16, 16)], fill=CYAN)
    # Speed chevrons
    d.line([(6, 8), (10, 8)], fill=YELLOW)
    d.line([(8, 11), (12, 11)], fill=YELLOW)
    d.line([(10, 14), (14, 14)], fill=YELLOW)
    return apply_guardrails(im)

def draw_lucky_tooth():
    im = create_icon()
    d = ImageDraw.Draw(im)
    # Golden molar tooth
    d.polygon([(6, 5), (17, 5), (16, 14), (14, 19), (12, 14), (9, 19), (7, 14)], fill=GOLD)
    d.polygon([(8, 6), (15, 6), (14, 12), (12, 13), (9, 12)], fill=YELLOW)
    # 4-point brilliant star sparkle on left crown
    d.point([(7, 4), (6, 5), (8, 5), (7, 6)], fill=WHITE)
    return apply_guardrails(im)

def draw_revenge_pinata():
    im = create_icon()
    d = ImageDraw.Draw(im)
    # Striped piñata donkey/creature
    d.rectangle([6, 9, 16, 15], fill=VIOLET)
    d.line([(6, 11), (16, 11)], fill=PEACH)
    d.line([(6, 13), (16, 13)], fill=MINT)
    # Head & ears
    d.rectangle([13, 5, 17, 9], fill=VIOLET)
    d.line([(14, 3), (14, 5)], fill=MINT)
    d.line([(16, 3), (16, 5)], fill=PEACH)
    # Legs
    d.line([(7, 15), (7, 18)], fill=GOLD)
    d.line([(14, 15), (14, 18)], fill=GOLD)
    # Bursting coins/sparks
    d.point([(4, 12), (18, 13), (11, 18)], fill=GOLD)
    return apply_guardrails(im)

def draw_fountain_fangs():
    im = create_icon()
    d = ImageDraw.Draw(im)
    # Vampire fangs
    d.polygon([(6, 5), (9, 5), (8, 15)], fill=BONE)
    d.line([(7, 6), (7, 13)], fill=BONE_HI)
    d.polygon([(14, 5), (17, 5), (15, 15)], fill=BONE)
    d.line([(15, 6), (15, 13)], fill=BONE_HI)
    # Dripping crimson elixir droplets
    d.ellipse([7, 16, 9, 18], fill=RED)
    d.point([(8, 17)], fill=PEACH)
    d.ellipse([14, 16, 16, 18], fill=RED)
    d.point([(15, 17)], fill=PEACH)
    return apply_guardrails(im)

def draw_quake_boots():
    im = create_icon()
    d = ImageDraw.Draw(im)
    # Heavy armored diver boot stomping
    d.rectangle([7, 6, 13, 13], fill=STEEL_DK)
    d.rectangle([6, 13, 17, 17], fill=STEEL)
    d.line([(5, 17), (18, 17)], fill=GOLD_DK)
    # Ground fissure cracks
    d.line([(4, 19), (8, 18), (11, 20), (16, 18), (20, 20)], fill=YELLOW)
    return apply_guardrails(im)

def draw_mirage_mojo():
    im = create_icon()
    d = ImageDraw.Draw(im)
    # Holographic decoy diver
    d.ellipse([8, 4, 15, 11], fill=CYAN_DK)
    d.rectangle([7, 11, 16, 17], fill=CYAN_DK)
    # Cyan scanline bands
    for y in (5, 7, 9, 12, 14, 16):
        d.line([(6, y), (17, y)], fill=CYAN)
    d.point([(11, 8)], fill=WHITE)
    return apply_guardrails(im)

def draw_hoarders_hunger():
    im = create_icon()
    d = ImageDraw.Draw(im)
    # Mimic chest / toothy coin mouth
    d.rectangle([5, 8, 18, 18], fill=STEEL_DK)
    d.rectangle([6, 9, 17, 17], fill=PLUM)
    # Gold coins overflowing
    d.ellipse([7, 7, 12, 11], fill=GOLD)
    d.ellipse([11, 6, 16, 10], fill=GOLD)
    d.point([(9, 8), (13, 7)], fill=WHITE)
    # Bone needle teeth along mouth edge
    d.point([(7, 12), (10, 12), (13, 12), (16, 12)], fill=BONE_HI)
    d.point([(8, 15), (11, 15), (14, 15)], fill=BONE_HI)
    return apply_guardrails(im)

def draw_veterans_itch():
    im = create_icon()
    d = ImageDraw.Draw(im)
    # Armored gauntlet
    d.rectangle([6, 8, 17, 17], fill=STEEL)
    d.line([(7, 9), (16, 9)], fill=WHITE)
    # Three golden rank chevron stripes
    d.line([(8, 11), (11, 14), (15, 11)], fill=GOLD)
    d.line([(8, 13), (11, 16), (15, 13)], fill=GOLD)
    return apply_guardrails(im)

def draw_glass_cannon_heart():
    im = create_icon()
    d = ImageDraw.Draw(im)
    # Faceted ruby crystal heart
    d.polygon([(11, 5), (6, 5), (4, 9), (11, 19), (18, 9), (16, 5)], fill=RED)
    d.polygon([(11, 7), (7, 7), (6, 10), (11, 16)], fill=RED_DK)
    d.polygon([(11, 7), (15, 7), (16, 10), (11, 16)], fill=PEACH)
    # Lightning fissure crack down the middle
    d.line([(11, 5), (12, 8), (10, 11), (12, 14), (11, 18)], fill=WHITE)
    return apply_guardrails(im)

def draw_bullet_hose_gland():
    im = create_icon()
    d = ImageDraw.Draw(im)
    # 6-barrel rotary minigun cylinder
    d.ellipse([5, 5, 18, 18], fill=STEEL)
    d.ellipse([7, 7, 16, 16], fill=STEEL_DK)
    # Central axle
    d.ellipse([10, 10, 13, 13], fill=GOLD_DK)
    # 6 bore holes
    holes = [(11, 6), (15, 8), (15, 14), (11, 16), (7, 14), (7, 8)]
    for hx, hy in holes:
        d.ellipse([hx-1, hy-1, hx+1, hy+1], fill=NAVY)
    # Muzzle flare sparks
    d.point([(17, 6), (18, 7)], fill=YELLOW)
    return apply_guardrails(im)

def draw_crit_cathedral():
    im = create_icon()
    d = ImageDraw.Draw(im)
    # Gothic pointed arch frame in dark gold
    d.polygon([(11, 3), (5, 9), (5, 19), (17, 19), (17, 9)], fill=GOLD_DK)
    d.polygon([(11, 5), (7, 10), (7, 18), (15, 18), (15, 10)], fill=NAVY)
    # Glowing stained-glass ocular lens inside
    d.ellipse([8, 10, 14, 16], fill=COBALT)
    d.ellipse([9, 11, 13, 15], fill=CYAN)
    d.point([(11, 13)], fill=WHITE)
    return apply_guardrails(im)

def draw_wrecking_skull():
    im = create_icon()
    d = ImageDraw.Draw(im)
    # Massive curved battle ram horns
    # Left horn
    d.polygon([(6, 9), (4, 7), (2, 4), (4, 3), (7, 6)], fill=GOLD_DK)
    d.polygon([(2, 4), (1, 6), (2, 9), (4, 11), (5, 9)], fill=ORANGE)
    d.point([(2, 4), (3, 3)], fill=WHITE)
    d.point([(2, 7), (3, 10)], fill=BONE)

    # Right horn
    d.polygon([(17, 9), (19, 7), (21, 4), (19, 3), (16, 6)], fill=GOLD_DK)
    d.polygon([(21, 4), (22, 6), (21, 9), (19, 11), (18, 9)], fill=ORANGE)
    d.point([(21, 4), (20, 3)], fill=WHITE)
    d.point([(21, 7), (20, 10)], fill=BONE)

    # Skull Cranium
    d.rectangle([7, 5, 16, 12], fill=BONE)
    d.rectangle([8, 4, 15, 4], fill=BONE_HI)
    d.point([(9, 4), (10, 4), (13, 4)], fill=WHITE)

    # Shading & Cranium Battle Crack
    d.rectangle([7, 10, 16, 12], fill=STEEL_DK)
    d.line([(10, 5), (11, 7), (10, 9)], fill=NAVY)

    # Brow band with gold rivets
    d.rectangle([6, 11, 17, 12], fill=STEEL)
    d.point([(7, 11), (11, 11), (16, 11)], fill=GOLD)

    # Glowing Radioactive Eye Sockets
    d.rectangle([7, 13, 10, 15], fill=NAVY)
    d.rectangle([13, 13, 16, 15], fill=NAVY)
    d.point([(8, 14), (9, 14)], fill=TEAL)
    d.point([(14, 14), (15, 14)], fill=TEAL)
    d.point([(8, 14), (14, 14)], fill=WHITE)

    # Nose cavity
    d.point([(11, 15), (12, 15)], fill=NAVY)

    # Battering Ram Jaw / Serrated Teeth Plates
    d.rectangle([8, 16, 15, 19], fill=BONE)
    d.line([(8, 18), (15, 18)], fill=NAVY)
    d.point([(9, 17), (11, 17), (13, 17)], fill=WHITE) # upper teeth
    d.point([(9, 19), (11, 19), (13, 19)], fill=WHITE) # lower teeth
    d.point([(8, 19), (15, 19)], fill=STEEL_DK)
    return apply_guardrails(im)

def draw_ricochet_rapture():
    im = create_icon()
    d = ImageDraw.Draw(im)
    # Deflector shields
    d.line([(5, 7), (9, 11)], fill=CYAN)
    d.line([(14, 12), (18, 16)], fill=CYAN)
    # Ricocheting zig-zag projectile path
    d.line([(4, 17), (7, 9), (16, 14), (19, 5)], fill=GOLD)
    d.point([(19, 5)], fill=WHITE)
    d.point([(7, 9), (16, 14)], fill=YELLOW)
    return apply_guardrails(im)

def draw_skewer_storm():
    im = create_icon()
    d = ImageDraw.Draw(im)
    # Triple barbed trident harpoons
    # Center spear
    d.line([(11, 4), (11, 19)], fill=STEEL)
    d.polygon([(11, 3), (9, 7), (13, 7)], fill=WHITE)
    # Left spear
    d.line([(6, 7), (6, 18)], fill=STEEL_DK)
    d.polygon([(6, 6), (4, 9), (8, 9)], fill=STEEL)
    # Right spear
    d.line([(16, 7), (16, 18)], fill=STEEL_DK)
    d.polygon([(16, 6), (14, 9), (18, 9)], fill=STEEL)
    return apply_guardrails(im)

def draw_volcano_burp():
    im = create_icon()
    d = ImageDraw.Draw(im)
    # Submarine volcanic caldera
    d.polygon([(4, 19), (8, 11), (15, 11), (19, 19)], fill=STEEL_DK)
    # Caldera crater rim
    d.ellipse([7, 10, 16, 13], fill=RED_DK)
    # Erupting magma & rocks
    d.ellipse([9, 6, 14, 10], fill=ORANGE)
    d.point([(11, 7)], fill=YELLOW)
    d.point([(7, 5), (15, 4), (11, 3)], fill=YELLOW)
    d.point([(8, 4), (14, 3)], fill=RED)
    return apply_guardrails(im)

def draw_phase_stomp():
    im = create_icon()
    d = ImageDraw.Draw(im)
    # Concentric quantum rift rings
    d.ellipse([4, 6, 19, 17], outline=LAVENDER)
    d.ellipse([6, 8, 17, 15], outline=CYAN)
    # Dimensional warp boot
    d.rectangle([9, 7, 14, 13], fill=MINT)
    d.rectangle([8, 13, 15, 16], fill=TEAL)
    d.point([(11, 11)], fill=WHITE)
    return apply_guardrails(im)

def draw_level_up_lunacy():
    im = create_icon()
    d = ImageDraw.Draw(im)
    # Ascending double helix arrow
    d.line([(6, 18), (17, 18)], fill=MINT)
    d.line([(6, 14), (17, 14)], fill=CYAN)
    d.line([(6, 10), (17, 10)], fill=YELLOW)
    # Ascending arrow tip
    d.polygon([(11, 3), (6, 8), (16, 8)], fill=GOLD)
    d.point([(11, 4), (11, 5)], fill=WHITE)
    return apply_guardrails(im)

def draw_kill_spree_fever():
    im = create_icon()
    d = ImageDraw.Draw(im)
    # Demonic horned skull
    d.polygon([(7, 8), (16, 8), (15, 16), (8, 16)], fill=BONE)
    # Deep eye sockets
    d.point([(9, 11), (14, 11)], fill=RED)
    # Raging pyre flames encircling head
    d.point([(11, 3), (12, 4), (10, 5)], fill=ORANGE)
    d.point([(6, 5), (17, 5), (11, 2)], fill=YELLOW)
    d.line([(6, 6), (7, 8)], fill=RED)
    d.line([(17, 6), (16, 8)], fill=RED)
    return apply_guardrails(im)

def draw_last_gasp_glory():
    im = create_icon()
    d = ImageDraw.Draw(im)
    # Radiating golden starburst aura
    d.ellipse([4, 4, 19, 19], fill=GOLD_DK)
    d.ellipse([6, 6, 17, 17], fill=GOLD)
    # Heroic diver gauntlet raised in center
    d.rectangle([9, 9, 14, 16], fill=MINT)
    d.rectangle([8, 8, 15, 11], fill=TEAL)
    d.point([(11, 10)], fill=WHITE)
    return apply_guardrails(im)

def draw_echo_of_violence():
    im = create_icon()
    d = ImageDraw.Draw(im)
    # Dual spectral hands
    # Hand 1 (spectral violet)
    d.polygon([(5, 16), (8, 9), (13, 9), (10, 16)], fill=VIOLET)
    # Hand 2 (spectral cyan, offset)
    d.polygon([(9, 13), (12, 6), (17, 6), (14, 13)], fill=CYAN)
    d.line([(13, 7), (16, 7)], fill=WHITE)
    # Impact shockwaves
    d.point([(18, 5), (19, 7)], fill=YELLOW)
    return apply_guardrails(im)

def draw_midas_apocalypse():
    im = create_icon()
    d = ImageDraw.Draw(im)
    # Molten golden globe
    d.ellipse([5, 5, 18, 18], fill=GOLD_DK)
    d.ellipse([7, 7, 16, 16], fill=GOLD)
    # Molten fissure cracks
    d.line([(7, 11), (16, 11)], fill=ORANGE)
    d.line([(11, 7), (11, 16)], fill=ORANGE)
    d.point([(11, 11)], fill=WHITE)
    # Raining gold coins
    d.point([(4, 4), (19, 4), (4, 19), (19, 19)], fill=YELLOW)
    return apply_guardrails(im)

def draw_shadow_legion():
    im = create_icon()
    d = ImageDraw.Draw(im)
    # Trio of shadowy phantom divers
    # Flanking left
    d.ellipse([4, 7, 9, 14], fill=PLUM)
    d.point([(7, 9)], fill=CYAN)
    # Flanking right
    d.ellipse([14, 7, 19, 14], fill=PLUM)
    d.point([(16, 9)], fill=CYAN)
    # Main center shadow
    d.ellipse([8, 4, 15, 16], fill=NAVY)
    d.ellipse([9, 5, 14, 15], fill=VIOLET)
    d.point([(11, 8)], fill=CYAN)
    d.point([(12, 8)], fill=WHITE)
    return apply_guardrails(im)

def draw_immortal_meat_pact():
    im = create_icon()
    d = ImageDraw.Draw(im)
    # Ancient parchment scroll
    d.rectangle([6, 4, 17, 19], fill=BONE)
    d.rectangle([7, 5, 16, 18], fill=BONE_HI)
    # Demonic blood-red pact seal
    d.ellipse([9, 9, 14, 14], fill=RED)
    d.point([(11, 11), (12, 11)], fill=RED_DK)
    d.line([(7, 7), (16, 7)], fill=STEEL_DK)
    d.line([(7, 16), (16, 16)], fill=STEEL_DK)
    return apply_guardrails(im)

ICON_GENERATORS = {
    'twitch-finger': draw_twitch_finger,
    'eagle-eyeballs': draw_eagle_eyeballs,
    'fang-multiplier': draw_fang_multiplier,
    'beefcake-gland': draw_beefcake_gland,
    'fizzy-legs': draw_fizzy_legs,
    'spare-guts': draw_spare_guts,
    'daisy-zapper': draw_daisy_zapper,
    'needle-nose': draw_needle_nose,
    'boing-bullets': draw_boing_bullets,
    'smoldering-spit': draw_smoldering_spit,
    'pocket-boom': draw_pocket_boom,
    'skid-marks': draw_skid_marks,
    'bloodlust-meter': draw_bloodlust_meter,
    'desperado-dose': draw_desperado_dose,
    'frostbite-fang': draw_frostbite_fang,
    'chain-gang-grin': draw_chain_gang_grin,
    'pilot-light': draw_pilot_light,
    'overcharged-spleen': draw_overcharged_spleen,
    'cheetah-glands': draw_cheetah_glands,
    'lucky-tooth': draw_lucky_tooth,
    'revenge-pinata': draw_revenge_pinata,
    'fountain-fangs': draw_fountain_fangs,
    'quake-boots': draw_quake_boots,
    'mirage-mojo': draw_mirage_mojo,
    'hoarders-hunger': draw_hoarders_hunger,
    'veterans-itch': draw_veterans_itch,
    'glass-cannon-heart': draw_glass_cannon_heart,
    'bullet-hose-gland': draw_bullet_hose_gland,
    'crit-cathedral': draw_crit_cathedral,
    'wrecking-skull': draw_wrecking_skull,
    'ricochet-rapture': draw_ricochet_rapture,
    'skewer-storm': draw_skewer_storm,
    'volcano-burp': draw_volcano_burp,
    'phase-stomp': draw_phase_stomp,
    'level-up-lunacy': draw_level_up_lunacy,
    'kill-spree-fever': draw_kill_spree_fever,
    'last-gasp-glory': draw_last_gasp_glory,
    'echo-of-violence': draw_echo_of_violence,
    'midas-apocalypse': draw_midas_apocalypse,
    'shadow-legion': draw_shadow_legion,
    'immortal-meat-pact': draw_immortal_meat_pact,
}

def main():
    os.makedirs(ICONS_DIR, exist_ok=True)
    print(f"Generating {len(ICON_GENERATORS)} augment icons in {ICONS_DIR}...")
    
    # Load manifest.json
    with open(MANIFEST_PATH, "r") as f:
        manifest = json.load(f)
        
    generated = 0
    for augment_id, generator in sorted(ICON_GENERATORS.items()):
        filename = f"icon_{augment_id}.png"
        filepath = os.path.join(ICONS_DIR, filename)
        
        # Draw and save icon
        icon_img = generator()
        icon_img.save(filepath, "PNG")
        
        # Verify guardrails
        assert icon_img.size == (24, 24), f"{filename} wrong size {icon_img.size}"
        alphas = set(icon_img.getchannel("A").getdata())
        assert alphas.issubset({0, 255}), f"{filename} non-binary alpha: {alphas}"
        
        # Register in manifest
        key = f"icons/{filename}"
        manifest["sprites"][key] = {
            "file": f"icons/{filename}",
            "name": f"{augment_id.replace('-', ' ').title()} Icon",
            "frameW": 24,
            "frameH": 24,
            "frames": 1,
            "anchor": [12, 12]
        }
        generated += 1
        print(f"  [OK] {filename} (24x24, binary alpha)")
        
    with open(MANIFEST_PATH, "w") as f:
        json.dump(manifest, f, indent=2)
        
    print(f"\nSuccessfully generated and registered {generated} icons in manifest.json!")

if __name__ == "__main__":
    main()
