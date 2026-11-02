#!/usr/bin/env python3
"""
generate_future_boss_sprites.py
Generates the complete pixel art suite for:
1. The Warden (Sentinel Strain) Action Sheets:
   - boss_warden_charge.png (64x64, 4f)
   - boss_warden_stunned.png (64x64, 4f)
   - boss_warden_pound.png (64x64, 6f)
2. The Lens (Prism Core Strain) Attack Sheets:
   - boss_lens_sweep.png (64x64, 4f)
   - boss_lens_fan.png (64x64, 4f)
3. Boss 4: The Dread Maw (Abyssal Angler Leviathan - Deep Trench Apex):
   - boss_dread_maw_idle.png (64x64, 4f)
   - boss_dread_maw_snap.png (64x64, 6f)
   - fx_lure_vortex.png (64x64, 6f)
   - fx_abyssal_snap.png (96x96, 6f)
4. Boss 5: The Pyroclast (Thermal Furnace / Hydrothermal Vent Engine):
   - boss_pyroclast_idle.png (64x64, 4f)
   - boss_pyroclast_vent.png (64x64, 6f)
   - fx_geyser_eruption.png (48x64, 6f)
   - fx_steam_blast.png (96x96, 6f)
5. Boss 6: The Vector (Nanite Hive Queen / Cyber Matriarch):
   - boss_vector_idle.png (64x64, 4f)
   - boss_vector_cast.png (64x64, 6f)
   - fx_nanite_mortar.png (48x48, 6f)
   - fx_filament_grid.png (64x64, 6f)
6. Boss 7: The Rime Stalker (Cryo Trench Phantom / Permafrost Wraith):
   - boss_rime_stalker_idle.png (64x64, 4f)
   - boss_rime_stalker_slash.png (64x64, 6f)
   - fx_glacier_spike.png (48x64, 6f)
   - fx_phase_mist.png (48x48, 6f)

Guardrails:
- Strictly 32-color palette from src/render/palette.js
- 100% Binary Alpha (0 or 255)
- Zero procedural antialiasing or blur
"""

import os
import math
import json
from PIL import Image, ImageDraw

REPO_ROOT = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
ASSETS_DIR = os.path.join(REPO_ROOT, "assets")
MUTANTS_DIR = os.path.join(ASSETS_DIR, "mutants")
BOSS_DIR = os.path.join(ASSETS_DIR, "boss")
MANIFEST_PATH = os.path.join(ASSETS_DIR, "manifest.json")

os.makedirs(MUTANTS_DIR, exist_ok=True)
os.makedirs(BOSS_DIR, exist_ok=True)

# Strict 32-color palette definitions
P = {
    "ink": (7, 6, 15, 255),            # #07060F
    "white": (255, 255, 255, 255),      # #FFFFFF
    "abyss": (11, 10, 31, 255),        # #0B0A1F
    "deep": (21, 19, 58, 255),         # #15133A
    "plate": (35, 32, 85, 255),        # #232055
    "edge": (47, 43, 107, 255),        # #2F2B6B
    "sheen": (58, 76, 143, 255),       # #3A4C8F
    "hero_main": (124, 245, 208, 255), # #7CF5D0
    "hero_shade": (63, 201, 164, 255), # #3FC9A4
    "hero_hi": (217, 255, 243, 255),   # #D9FFF3
    "danger": (244, 224, 77, 255),     # #F4E04D
    "crit": (255, 224, 58, 255),       # #FFE03A
    "siren": (255, 64, 88, 255),       # #FF4058
    "plasma": (255, 138, 26, 255),     # #FF8A1A
    "orange": (255, 179, 107, 255),    # #FFB36B
    "peach": (255, 181, 154, 255),     # #FFB59A
    "pink": (255, 158, 199, 255),      # #FF9EC7
    "radiation": (168, 255, 62, 255),  # #A8FF3E
    "nanites": (192, 107, 255, 255),   # #C06BFF
    "cryo": (127, 230, 255, 255),      # #7FE6FF
    "gravity": (77, 123, 255, 255),    # #4D7BFF
    "rare": (62, 193, 255, 255),       # #3EC1FF
    "m_grey": (94, 107, 138, 255),     # #5E6B8A
    "m_bone": (205, 191, 174, 255),    # #CDBFAE
    "m_purple": (111, 90, 134, 255),   # #6F5A86
    "m_dark": (77, 63, 99, 255),       # #4D3F63
    "m_rust": (176, 143, 138, 255),    # #B08F8A
    "m_slate": (156, 147, 181, 255),   # #9C93B5
    "done": (91, 227, 138, 255),       # #5BE38A
    "term_text": (201, 184, 255, 255), # #C9B8FF
    "trans": (0, 0, 0, 0)
}

def set_px(draw, x, y, col):
    draw.point((x, y), fill=col)

def outline_rect(draw, x0, y0, x1, y1, border_col, fill_col=None):
    if fill_col:
        draw.rectangle([x0 + 1, y0 + 1, x1 - 1, y1 - 1], fill=fill_col)
    draw.rectangle([x0, y0, x1, y1], outline=border_col)

def outline_ellipse(draw, x0, y0, x1, y1, border_col, fill_col=None):
    if fill_col:
        draw.ellipse([x0 + 1, y0 + 1, x1 - 1, y1 - 1], fill=fill_col)
    draw.ellipse([x0, y0, x1, y1], outline=border_col)

# -------------------------------------------------------------------------
# 1. THE WARDEN ACTIONS: charge, stunned, pound
# -------------------------------------------------------------------------
def make_warden_charge():
    fw, fh, n = 64, 64, 4
    im = Image.new("RGBA", (fw * n, fh), P["trans"])
    d = ImageDraw.Draw(im)
    for f in range(n):
        ox = f * fw
        cx, cy = ox + 32, 34
        # Heavy forward lean (charging rightward)
        lean = 4 + (f % 2) * 2
        # Ground dust / sparks behind
        for i in range(4):
            sx = cx - 18 - f * 3 - i * 4
            sy = 54 + (i * 3) % 5
            set_px(d, sx, sy, P["crit"])
            set_px(d, sx - 1, sy, P["plasma"])
        # Jet thrusters flare
        outline_rect(d, cx - 22, cy - 6, cx - 16, cy + 6, P["ink"], P["m_grey"])
        d.polygon([(cx - 22, cy - 4), (cx - 30 - f * 2, cy), (cx - 22, cy + 4)], fill=P["plasma"])
        d.polygon([(cx - 22, cy - 2), (cx - 26 - f * 2, cy), (cx - 22, cy + 2)], fill=P["crit"])
        # Torso & Heavy Pauldrons lowered
        outline_rect(d, cx - 12 + lean, cy - 14, cx + 16 + lean, cy + 12, P["ink"], P["m_dark"])
        outline_rect(d, cx - 8 + lean, cy - 10, cx + 12 + lean, cy + 8, P["ink"], P["plate"])
        # Massive reinforced ramming shield on front
        outline_rect(d, cx + 14 + lean, cy - 18, cx + 24 + lean, cy + 16, P["ink"], P["m_bone"])
        outline_rect(d, cx + 16 + lean, cy - 12, cx + 22 + lean, cy + 10, P["ink"], P["edge"])
        # Glowing visor
        outline_rect(d, cx + 6 + lean, cy - 6, cx + 14 + lean, cy - 2, P["ink"], P["siren"])
        set_px(d, cx + 12 + lean, cy - 4, P["crit"])
        # Hydraulic legs scuttling
        leg_offset = (f % 2) * 4
        outline_rect(d, cx - 10 + lean, cy + 12, cx - 2 + lean, cy + 24 - leg_offset, P["ink"], P["m_grey"])
        outline_rect(d, cx + 4 + lean, cy + 12, cx + 12 + lean, cy + 24 + leg_offset, P["ink"], P["m_grey"])
    return im

def make_warden_stunned():
    fw, fh, n = 64, 64, 4
    im = Image.new("RGBA", (fw * n, fh), P["trans"])
    d = ImageDraw.Draw(im)
    for f in range(n):
        ox = f * fw
        cx, cy = ox + 32, 38 # Hunched down
        bob = (f % 2)
        # Drop shadow
        outline_ellipse(d, cx - 18, 56, cx + 18, 62, P["ink"], P["abyss"])
        # Venting broken steam puffs
        d.ellipse([cx - 16, cy - 24 - f * 2, cx - 8, cy - 16 - f * 2], fill=P["m_slate"], outline=P["ink"])
        d.ellipse([cx + 8, cy - 26 - f * 2, cx + 18, cy - 18 - f * 2], fill=P["m_slate"], outline=P["ink"])
        # Hunched body
        outline_rect(d, cx - 14, cy - 10 + bob, cx + 14, cy + 12 + bob, P["ink"], P["m_dark"])
        outline_rect(d, cx - 10, cy - 6 + bob, cx + 10, cy + 8 + bob, P["ink"], P["plate"])
        # Slumped head / cracked armor
        outline_rect(d, cx - 8, cy - 18 + bob, cx + 8, cy - 8 + bob, P["ink"], P["m_bone"])
        set_px(d, cx - 2, cy - 14 + bob, P["ink"])
        set_px(d, cx - 1, cy - 13 + bob, P["ink"])
        # Dim dead visor
        outline_rect(d, cx - 4, cy - 12 + bob, cx + 4, cy - 9 + bob, P["ink"], P["m_purple"])
        # Orbiting dizzy stars / sparks (3 stars)
        for i in range(3):
            ang = f * (math.pi / 2) + i * (2 * math.pi / 3)
            sx = cx + int(math.cos(ang) * 16)
            sy = cy - 24 + int(math.sin(ang) * 6)
            set_px(d, sx, sy, P["crit"])
            set_px(d, sx - 1, sy, P["white"])
            set_px(d, sx + 1, sy, P["white"])
            set_px(d, sx, sy - 1, P["white"])
            set_px(d, sx, sy + 1, P["white"])
    return im

def make_warden_pound():
    fw, fh, n = 64, 64, 6
    im = Image.new("RGBA", (fw * n, fh), P["trans"])
    d = ImageDraw.Draw(im)
    for f in range(n):
        ox = f * fw
        cx, cy = ox + 32, 34
        if f < 3: # Windup: rearing up, arms high overhead
            rise = f * 4
            outline_ellipse(d, cx - 16, 56, cx + 16, 62, P["ink"], P["abyss"])
            # Torso raised
            outline_rect(d, cx - 14, cy - 12 - rise, cx + 14, cy + 10 - rise, P["ink"], P["m_dark"])
            outline_rect(d, cx - 10, cy - 8 - rise, cx + 10, cy + 6 - rise, P["ink"], P["plate"])
            # Massive hydraulic fists held high
            outline_rect(d, cx - 22, cy - 24 - rise, cx - 12, cy - 12 - rise, P["ink"], P["m_bone"])
            outline_rect(d, cx + 12, cy - 24 - rise, cx + 22, cy - 12 - rise, P["ink"], P["m_bone"])
            # Yellow charge sparks
            if f >= 1:
                set_px(d, cx - 17, cy - 26 - rise, P["danger"])
                set_px(d, cx + 17, cy - 26 - rise, P["danger"])
        else: # Slam impact: crouched down slamming deck, seismic cracks
            crouch = 6 - (f - 3) * 2
            outline_ellipse(d, cx - 22, 54, cx + 22, 62, P["ink"], P["abyss"])
            # Body slammed down
            outline_rect(d, cx - 16, cy - 4 + crouch, cx + 16, cy + 16 + crouch, P["ink"], P["m_dark"])
            # Fists embedded in deck
            outline_rect(d, cx - 24, cy + 10 + crouch, cx - 12, cy + 22 + crouch, P["ink"], P["m_bone"])
            outline_rect(d, cx + 12, cy + 10 + crouch, cx + 24, cy + 22 + crouch, P["ink"], P["m_bone"])
            # Expanding shock cracks on deck
            crack_len = (f - 2) * 7
            for sign in [-1, 1]:
                d.line([(cx + sign * 18, 56), (cx + sign * (18 + crack_len), 56 + (f % 2) * 2)], fill=P["danger"], width=2)
                set_px(d, cx + sign * (18 + crack_len), 54, P["crit"])
                set_px(d, cx + sign * (18 + crack_len), 58, P["crit"])
    return im

# -------------------------------------------------------------------------
# 2. THE LENS ACTIONS: sweep, fan
# -------------------------------------------------------------------------
def make_lens_sweep():
    fw, fh, n = 64, 64, 4
    im = Image.new("RGBA", (fw * n, fh), P["trans"])
    d = ImageDraw.Draw(im)
    for f in range(n):
        ox = f * fw
        cx, cy = ox + 32, 32 + int(math.sin(f * math.pi / 2) * 2)
        # Prismatic aura pulse
        r_outer = 22 + (f % 2) * 2
        d.ellipse([cx - r_outer, cy - r_outer, cx + r_outer, cy + r_outer], outline=P["nanites"])
        d.ellipse([cx - r_outer + 2, cy - r_outer + 2, cx + r_outer - 2, cy + r_outer - 2], outline=P["cryo"])
        # Polyhedral rotating crystal core
        ang = f * (math.pi / 4)
        pts = []
        for i in range(8):
            a = ang + i * (math.pi / 4)
            r = 16 if (i % 2 == 0) else 12
            pts.append((cx + int(math.cos(a) * r), cy + int(math.sin(a) * r)))
        d.polygon(pts, fill=P["rare"], outline=P["ink"])
        # Inner focus aperture glowing white-hot
        outline_rect(d, cx - 4, cy - 4, cx + 4, cy + 4, P["ink"], P["white"])
        # Concentrated forward laser needle
        d.line([(cx + 6, cy), (cx + 28, cy)], fill=P["crit"], width=2)
        set_px(d, cx + 29, cy, P["white"])
    return im

def make_lens_fan():
    fw, fh, n = 64, 64, 4
    im = Image.new("RGBA", (fw * n, fh), P["trans"])
    d = ImageDraw.Draw(im)
    for f in range(n):
        ox = f * fw
        cx, cy = ox + 32, 32 + int(math.cos(f * math.pi / 2) * 2)
        # Core expanding
        outline_ellipse(d, cx - 18, cy - 18, cx + 18, cy + 18, P["ink"], P["rare"])
        outline_ellipse(d, cx - 10, cy - 10, cx + 10, cy + 10, P["ink"], P["white"])
        # Orbiting / launching crystal needles (5 needles spreading in a fan)
        spread = 12 + f * 4
        for ang_deg in [-45, -22, 0, 22, 45]:
            rad = math.radians(ang_deg)
            nx = cx + int(math.cos(rad) * spread)
            ny = cy + int(math.sin(rad) * spread)
            outline_rect(d, nx - 2, ny - 2, nx + 2, ny + 2, P["ink"], P["cryo"])
            set_px(d, nx, ny, P["white"])
    return im

# -------------------------------------------------------------------------
# 3. BOSS 4: THE DREAD MAW (Abyssal Angler Leviathan)
# -------------------------------------------------------------------------
def make_dread_maw_idle():
    fw, fh, n = 64, 64, 4
    im = Image.new("RGBA", (fw * n, fh), P["trans"])
    d = ImageDraw.Draw(im)
    for f in range(n):
        ox = f * fw
        cx, cy = ox + 30, 36 + int(math.sin(f * math.pi / 2) * 2)
        # Dorsal bioluminescent stalk (lure)
        lure_sway = int(math.sin((f + 1) * math.pi / 2) * 3)
        lx, ly = cx + 8 + lure_sway, cy - 24
        d.line([(cx - 4, cy - 12), (cx + 4, cy - 18), (lx, ly)], fill=P["sheen"], width=2)
        outline_ellipse(d, lx - 4, ly - 4, lx + 4, ly + 4, P["ink"], P["cryo"])
        set_px(d, lx, ly, P["white"])
        # Bioluminescent halo
        d.ellipse([lx - 6, ly - 6, lx + 6, ly + 6], outline=P["hero_main"])
        # Massive deep-sea viper body
        outline_ellipse(d, cx - 22, cy - 14, cx + 18, cy + 16, P["ink"], P["m_purple"])
        outline_ellipse(d, cx - 18, cy - 10, cx + 12, cy + 12, P["ink"], P["plate"])
        # Jagged teeth protruding from locked jaw
        for i in range(5):
            tx = cx + 6 + i * 4
            d.line([(tx, cy + 2), (tx + 1, cy - 4)], fill=P["m_bone"], width=1)
            d.line([(tx + 2, cy + 8), (tx + 3, cy + 14)], fill=P["m_bone"], width=1)
        # Deep predatory eye
        outline_rect(d, cx - 2, cy - 8, cx + 4, cy - 3, P["ink"], P["danger"])
        set_px(d, cx + 2, cy - 6, P["ink"])
        # Undulating fin / tail
        tail_bob = (f % 2) * 2
        d.polygon([(cx - 22, cy), (cx - 30, cy - 8 + tail_bob), (cx - 28, cy + 10 - tail_bob)], fill=P["m_dark"], outline=P["ink"])
    return im

def make_dread_maw_snap():
    fw, fh, n = 64, 64, 6
    im = Image.new("RGBA", (fw * n, fh), P["trans"])
    d = ImageDraw.Draw(im)
    for f in range(n):
        ox = f * fw
        cx, cy = ox + 32, 34
        if f < 3: # Jaw opens ultra-wide 140 degrees
            open_amt = (f + 1) * 8
            # Upper skull tilted up
            d.polygon([(cx - 16, cy - 4), (cx + 8, cy - 12 - open_amt), (cx + 26, cy - 8 - open_amt), (cx + 6, cy - 2)], fill=P["m_purple"], outline=P["ink"])
            # Lower jaw dropped down
            d.polygon([(cx - 16, cy + 4), (cx + 8, cy + 12 + open_amt), (cx + 26, cy + 8 + open_amt), (cx + 6, cy + 2)], fill=P["m_purple"], outline=P["ink"])
            # Rows of lethal fangs
            for tx in range(cx + 8, cx + 24, 4):
                d.line([(tx, cy - 8 - open_amt), (tx + 2, cy - 2)], fill=P["m_bone"], width=1)
                d.line([(tx, cy + 8 + open_amt), (tx + 2, cy + 2)], fill=P["m_bone"], width=1)
            # Glowing dark void inside gullet
            outline_ellipse(d, cx - 6, cy - 6, cx + 10, cy + 6, P["ink"], P["siren"])
        else: # Snap shut violent impact with cavitation shock
            d.polygon([(cx - 18, cy - 12), (cx + 28, cy - 4), (cx + 28, cy + 4), (cx - 18, cy + 12)], fill=P["m_purple"], outline=P["ink"])
            # Fangs interlocked tightly
            for tx in range(cx + 8, cx + 26, 4):
                d.line([(tx, cy - 6), (tx + 2, cy + 6)], fill=P["m_bone"], width=2)
            # Shockwave ring burst from crunch
            shock_r = (f - 2) * 9
            d.ellipse([cx + 24 - shock_r, cy - shock_r, cx + 24 + shock_r, cy + shock_r], outline=P["white"])
            d.ellipse([cx + 24 - shock_r + 2, cy - shock_r + 2, cx + 24 + shock_r - 2, cy + shock_r - 2], outline=P["cryo"])
    return im

def make_fx_lure_vortex():
    fw, fh, n = 64, 64, 6
    im = Image.new("RGBA", (fw * n, fh), P["trans"])
    d = ImageDraw.Draw(im)
    for f in range(n):
        ox = f * fw
        cx, cy = ox + 32, 32
        # Rotating gravitational vortex spirals
        base_ang = f * (math.pi / 3)
        # Suction ring
        d.ellipse([cx - 24, cy - 24, cx + 24, cy + 24], outline=P["edge"])
        # Spiral arms (3 arms)
        for arm in range(3):
            arm_a = base_ang + arm * (2 * math.pi / 3)
            pts = []
            for step in range(12):
                r = 24 - step * 1.8
                a = arm_a + step * 0.35
                pts.append((cx + int(math.cos(a) * r), cy + int(math.sin(a) * r)))
            d.line(pts, fill=P["gravity"] if arm % 2 == 0 else P["nanites"], width=2)
        # Pulsing center gravity well
        core_r = 6 + (f % 2) * 2
        outline_ellipse(d, cx - core_r, cy - core_r, cx + core_r, cy + core_r, P["ink"], P["cryo"])
        set_px(d, cx, cy, P["white"])
    return im

def make_fx_abyssal_snap():
    fw, fh, n = 96, 96, 6
    im = Image.new("RGBA", (fw * n, fh), P["trans"])
    d = ImageDraw.Draw(im)
    for f in range(n):
        ox = f * fw
        cx, cy = ox + 48, 48
        # Expanding conical jaw shockwave
        r = 16 + f * 12
        span_ang = 70 # 140 degree total cone
        # Cone lines
        left_a = math.radians(-span_ang)
        right_a = math.radians(span_ang)
        d.line([(cx, cy), (cx + int(math.cos(left_a) * r), cy + int(math.sin(left_a) * r))], fill=P["danger"], width=2)
        d.line([(cx, cy), (cx + int(math.cos(right_a) * r), cy + int(math.sin(right_a) * r))], fill=P["danger"], width=2)
        # Teeth shock arc
        d.arc([cx - r, cy - r, cx + r, cy + r], -span_ang, span_ang, fill=P["white"], width=3)
        # Cavitation bubbles
        for i in range(6):
            ang = math.radians(-span_ang + i * 28)
            bx = cx + int(math.cos(ang) * (r - 6))
            by = cy + int(math.sin(ang) * (r - 6))
            outline_ellipse(d, bx - 3, by - 3, bx + 3, by + 3, P["ink"], P["cryo"])
    return im

# -------------------------------------------------------------------------
# 4. BOSS 5: THE PYROCLAST (Thermal Furnace / Volcanic Core)
# -------------------------------------------------------------------------
def make_pyroclast_idle():
    fw, fh, n = 64, 64, 4
    im = Image.new("RGBA", (fw * n, fh), P["trans"])
    d = ImageDraw.Draw(im)
    for f in range(n):
        ox = f * fw
        cx, cy = ox + 32, 36 + int(math.sin(f * math.pi / 2) * 1.5)
        # Volcanic basalt body (faceted boulder / chimney)
        outline_ellipse(d, cx - 22, cy - 16, cx + 22, cy + 18, P["ink"], P["m_rust"])
        outline_ellipse(d, cx - 18, cy - 12, cx + 18, cy + 14, P["ink"], P["m_dark"])
        # Chimney exhaust stacks on top
        outline_rect(d, cx - 12, cy - 24, cx - 6, cy - 14, P["ink"], P["plate"])
        outline_rect(d, cx + 6, cy - 24, cx + 12, cy - 14, P["ink"], P["plate"])
        # Heat glow from stacks
        set_px(d, cx - 9, cy - 26, P["crit"])
        set_px(d, cx + 9, cy - 26, P["crit"])
        # Magma fissures along torso
        d.line([(cx - 10, cy - 4), (cx, cy + 2), (cx + 10, cy - 2)], fill=P["plasma"], width=2)
        d.line([(cx - 6, cy + 6), (cx + 4, cy + 8)], fill=P["crit"], width=1)
        # Fire core eye
        outline_rect(d, cx - 4, cy - 8, cx + 4, cy - 3, P["ink"], P["siren"])
        set_px(d, cx, cy - 6, P["white"])
    return im

def make_pyroclast_vent():
    fw, fh, n = 64, 64, 6
    im = Image.new("RGBA", (fw * n, fh), P["trans"])
    d = ImageDraw.Draw(im)
    for f in range(n):
        ox = f * fw
        cx, cy = ox + 32, 34
        # Magma fissures glowing white-hot
        outline_ellipse(d, cx - 22, cy - 16, cx + 22, cy + 18, P["ink"], P["plasma"])
        d.line([(cx - 12, cy - 4), (cx, cy + 4), (cx + 12, cy - 2)], fill=P["white"], width=3)
        # Chimneys erupting superheated plumes
        plume_h = 10 + f * 5
        outline_rect(d, cx - 14, cy - 16 - plume_h, cx - 4, cy - 16, P["ink"], P["crit"])
        outline_rect(d, cx + 4, cy - 16 - plume_h, cx + 14, cy - 16, P["ink"], P["crit"])
        d.ellipse([cx - 16, cy - 20 - plume_h, cx - 2, cy - 10 - plume_h], fill=P["orange"], outline=P["ink"])
        d.ellipse([cx + 2, cy - 20 - plume_h, cx + 16, cy - 10 - plume_h], fill=P["orange"], outline=P["ink"])
    return im

def make_fx_geyser_eruption():
    fw, fh, n = 48, 64, 6
    im = Image.new("RGBA", (fw * n, fh), P["trans"])
    d = ImageDraw.Draw(im)
    for f in range(n):
        ox = f * fw
        cx = ox + 24
        # Ground fissure base
        outline_ellipse(d, cx - 14, 52, cx + 14, 60, P["ink"], P["plasma"])
        # Erupting magma/steam column
        h = 12 + f * 8
        d.rectangle([cx - 8, 56 - h, cx + 8, 56], fill=P["plasma"])
        d.rectangle([cx - 4, 56 - h, cx + 4, 56], fill=P["crit"])
        d.rectangle([cx - 2, 56 - h, cx + 2, 56], fill=P["white"])
        # Spray bubbles
        for i in range(4):
            sx = cx - 10 + i * 6 + ((f + i) % 3) * 2
            sy = 56 - h - 4 - ((f * 2) % 6)
            outline_ellipse(d, sx - 3, sy - 3, sx + 3, sy + 3, P["ink"], P["orange"])
    return im

def make_fx_steam_blast():
    fw, fh, n = 96, 96, 6
    im = Image.new("RGBA", (fw * n, fh), P["trans"])
    d = ImageDraw.Draw(im)
    for f in range(n):
        ox = f * fw
        cx, cy = ox + 48, 48
        # Expanding 270 degree steam blast (leaving 90 degree gap at rear/top: 45 to 135 deg)
        r = 14 + f * 11
        # Concussive steam clouds along perimeter
        start_a, end_a = 135, 405 # 270 deg span
        d.arc([cx - r, cy - r, cx + r, cy + r], start_a, end_a, fill=P["white"], width=3)
        d.arc([cx - r + 3, cy - r + 3, cx + r - 3, cy + r - 3], start_a, end_a, fill=P["orange"], width=2)
        # Billowy cloud puffs along the ring
        for a_deg in range(start_a, end_a, 30):
            rad = math.radians(a_deg)
            px = cx + int(math.cos(rad) * r)
            py = cy + int(math.sin(rad) * r)
            outline_ellipse(d, px - 6, py - 6, px + 6, py + 6, P["ink"], P["m_slate"])
    return im

# -------------------------------------------------------------------------
# 5. BOSS 6: THE VECTOR (Nanite Hive Queen)
# -------------------------------------------------------------------------
def make_vector_idle():
    fw, fh, n = 64, 64, 4
    im = Image.new("RGBA", (fw * n, fh), P["trans"])
    d = ImageDraw.Draw(im)
    for f in range(n):
        ox = f * fw
        cx, cy = ox + 32, 32 + int(math.sin(f * math.pi / 2) * 1.5)
        # Arachnid jointed mechanical legs (6 legs)
        for i in range(3):
            leg_sway = int(math.sin((f + i) * math.pi / 2) * 2)
            # Left legs
            d.line([(cx - 8, cy), (cx - 18, cy - 6 + i * 4), (cx - 24, cy + 12 + leg_sway + i * 4)], fill=P["m_grey"], width=2)
            # Right legs
            d.line([(cx + 8, cy), (cx + 18, cy - 6 + i * 4), (cx + 24, cy + 12 - leg_sway + i * 4)], fill=P["m_grey"], width=2)
        # Bulging cyber-organic nanite abdomen (rear)
        outline_ellipse(d, cx - 12, cy - 18, cx + 12, cy, P["ink"], P["nanites"])
        outline_ellipse(d, cx - 8, cy - 14, cx + 8, cy - 4, P["ink"], P["m_dark"])
        # Glowing nanite hive cells
        set_px(d, cx - 3, cy - 10, P["radiation"])
        set_px(d, cx + 3, cy - 10, P["radiation"])
        # Insectoid thorax and head
        outline_rect(d, cx - 8, cy, cx + 8, cy + 14, P["ink"], P["plate"])
        # Compound cybernetic eyes
        outline_rect(d, cx - 6, cy + 4, cx - 2, cy + 8, P["ink"], P["radiation"])
        outline_rect(d, cx + 2, cy + 4, cx + 6, cy + 8, P["ink"], P["radiation"])
    return im

def make_vector_cast():
    fw, fh, n = 64, 64, 6
    im = Image.new("RGBA", (fw * n, fh), P["trans"])
    d = ImageDraw.Draw(im)
    for f in range(n):
        ox = f * fw
        cx, cy = ox + 32, 32
        # Abdomen elevated high, launching mortar pod
        outline_ellipse(d, cx - 14, cy - 24, cx + 14, cy - 6, P["ink"], P["nanites"])
        set_px(d, cx, cy - 26, P["white"])
        # Thorax hunkered down
        outline_rect(d, cx - 10, cy, cx + 10, cy + 16, P["ink"], P["plate"])
        # Electric arcs across antennae
        d.line([(cx - 8, cy - 4), (cx - 16, cy - 14)], fill=P["nanites"], width=2)
        d.line([(cx + 8, cy - 4), (cx + 16, cy - 14)], fill=P["nanites"], width=2)
        if f >= 2:
            set_px(d, cx - 16, cy - 15, P["crit"])
            set_px(d, cx + 16, cy - 15, P["crit"])
    return im

def make_fx_nanite_mortar():
    fw, fh, n = 48, 48, 6
    im = Image.new("RGBA", (fw * n, fh), P["trans"])
    d = ImageDraw.Draw(im)
    for f in range(n):
        ox = f * fw
        cx, cy = ox + 24, 24
        # Pod bursting on deck, expanding acidic corrosive nanite puddle
        r = 6 + f * 3
        outline_ellipse(d, cx - r, cy - int(r * 0.6), cx + r, cy + int(r * 0.6), P["ink"], P["nanites"])
        d.ellipse([cx - r + 3, cy - int(r * 0.4), cx + r - 3, cy + int(r * 0.4)], fill=P["radiation"])
        # Sizzling acid bubbles
        for i in range(3):
            bx = cx - r + 4 + i * 5 + (f % 2) * 2
            by = cy - 2 + (i % 2) * 4
            set_px(d, bx, by, P["white"])
    return im

def make_fx_filament_grid():
    fw, fh, n = 64, 64, 6
    im = Image.new("RGBA", (fw * n, fh), P["trans"])
    d = ImageDraw.Draw(im)
    for f in range(n):
        ox = f * fw
        cx, cy = ox + 32, 32
        # Laser nanite tripwire beam running horizontally with safe gap in center
        # Left segment
        d.line([(ox + 2, cy), (ox + 20, cy)], fill=P["nanites"], width=2)
        d.line([(ox + 2, cy), (ox + 20, cy)], fill=P["white"], width=1)
        # Safe center corridor: ox + 20 to ox + 44 is 24px (12 world units, easily crossed)
        # Right segment
        d.line([(ox + 44, cy), (ox + 62, cy)], fill=P["nanites"], width=2)
        d.line([(ox + 44, cy), (ox + 62, cy)], fill=P["white"], width=1)
        # Anchoring micro-pylons
        outline_rect(d, ox + 2, cy - 4, ox + 6, cy + 4, P["ink"], P["m_grey"])
        outline_rect(d, ox + 58, cy - 4, ox + 62, cy + 4, P["ink"], P["m_grey"])
    return im

# -------------------------------------------------------------------------
# 6. BOSS 7: THE RIME STALKER (Cryo Trench Phantom)
# -------------------------------------------------------------------------
def make_rime_stalker_idle():
    fw, fh, n = 64, 64, 4
    im = Image.new("RGBA", (fw * n, fh), P["trans"])
    d = ImageDraw.Draw(im)
    for f in range(n):
        ox = f * fw
        cx, cy = ox + 32, 32 + int(math.sin(f * math.pi / 2) * 2)
        # Sub-zero frost aura
        d.ellipse([cx - 20, cy - 20, cx + 20, cy + 20], outline=P["cryo"])
        # Ethereal floating wraith body
        outline_ellipse(d, cx - 14, cy - 16, cx + 14, cy + 16, P["ink"], P["sheen"])
        outline_ellipse(d, cx - 10, cy - 12, cx + 10, cy + 12, P["ink"], P["edge"])
        # Ice crystal ribcage
        for i in range(3):
            d.line([(cx - 8, cy - 4 + i * 5), (cx + 8, cy - 4 + i * 5)], fill=P["cryo"], width=1)
        # Glacial skull / glowing frozen eyes
        outline_rect(d, cx - 6, cy - 14, cx + 6, cy - 6, P["ink"], P["m_bone"])
        set_px(d, cx - 3, cy - 10, P["cryo"])
        set_px(d, cx + 3, cy - 10, P["cryo"])
        set_px(d, cx - 2, cy - 10, P["white"])
        set_px(d, cx + 2, cy - 10, P["white"])
        # Trailing mist wisps at bottom
        for i in range(3):
            d.line([(cx - 6 + i * 6, cy + 16), (cx - 8 + i * 6 + f, cy + 24)], fill=P["cryo"], width=2)
    return im

def make_rime_stalker_slash():
    fw, fh, n = 64, 64, 6
    im = Image.new("RGBA", (fw * n, fh), P["trans"])
    d = ImageDraw.Draw(im)
    for f in range(n):
        ox = f * fw
        cx, cy = ox + 32, 32
        # Body leaning into sweeping crescent scythe slash
        outline_ellipse(d, cx - 14, cy - 14, cx + 14, cy + 14, P["ink"], P["sheen"])
        # Massive ice scythe blade sweeping in an arc
        arc_ang = -60 + f * 30
        rad = math.radians(arc_ang)
        bx = cx + int(math.cos(rad) * 24)
        by = cy + int(math.sin(rad) * 24)
        # Scythe blade
        d.line([(cx, cy), (bx, by)], fill=P["m_bone"], width=2)
        # Ice blade crescent
        d.arc([cx - 26, cy - 26, cx + 26, cy + 26], arc_ang - 30, arc_ang + 30, fill=P["cryo"], width=3)
        set_px(d, bx, by, P["white"])
    return im

def make_fx_glacier_spike():
    fw, fh, n = 48, 64, 6
    im = Image.new("RGBA", (fw * n, fh), P["trans"])
    d = ImageDraw.Draw(im)
    for f in range(n):
        ox = f * fw
        cx = ox + 24
        # Frost ground tell ring
        outline_ellipse(d, cx - 16, 52, cx + 16, 60, P["ink"], P["cryo"])
        # Jagged crystalline ice spear erupting from deck
        h = 10 + f * 9
        # Main crystal spire
        d.polygon([(cx - 8, 56), (cx, 56 - h), (cx + 8, 56)], fill=P["cryo"], outline=P["ink"])
        d.polygon([(cx - 4, 56), (cx, 56 - h), (cx + 4, 56)], fill=P["white"])
        # Flanking jagged secondary crystals
        if f >= 2:
            d.polygon([(cx - 14, 56), (cx - 8, 56 - int(h * 0.6)), (cx - 4, 56)], fill=P["rare"], outline=P["ink"])
            d.polygon([(cx + 4, 56), (cx + 8, 56 - int(h * 0.6)), (cx + 14, 56)], fill=P["rare"], outline=P["ink"])
    return im

def make_fx_phase_mist():
    fw, fh, n = 48, 48, 6
    im = Image.new("RGBA", (fw * n, fh), P["trans"])
    d = ImageDraw.Draw(im)
    for f in range(n):
        ox = f * fw
        cx, cy = ox + 24, 24
        # Expanding nitrogen mist cloud dissipating
        r = 8 + f * 3
        d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=P["cryo"])
        for i in range(4):
            px = cx + int(math.cos(i * math.pi / 2 + f * 0.4) * (r - 4))
            py = cy + int(math.sin(i * math.pi / 2 + f * 0.4) * (r - 4))
            outline_ellipse(d, px - 3, py - 3, px + 3, py + 3, P["ink"], P["m_slate"])
    return im

# -------------------------------------------------------------------------
# BUILD & MANIFEST REGISTRATION
# -------------------------------------------------------------------------
SPECS = [
    # Warden
    ("mutants/boss_warden_charge.png", MUTANTS_DIR, make_warden_charge, 64, 64, 4, [32, 34], 10, "Boss Warden Charge Rush"),
    ("mutants/boss_warden_stunned.png", MUTANTS_DIR, make_warden_stunned, 64, 64, 4, [32, 38], 6, "Boss Warden Stunned Exposed"),
    ("mutants/boss_warden_pound.png", MUTANTS_DIR, make_warden_pound, 64, 64, 6, [32, 34], 8, "Boss Warden Ground Pound Windup & Slam"),
    # Lens
    ("mutants/boss_lens_sweep.png", MUTANTS_DIR, make_lens_sweep, 64, 64, 4, [32, 32], 8, "Boss Lens Prismatic Beam Sweep"),
    ("mutants/boss_lens_fan.png", MUTANTS_DIR, make_lens_fan, 64, 64, 4, [32, 32], 8, "Boss Lens Crystal Needle Fan Discharge"),
    # Dread Maw
    ("mutants/boss_dread_maw_idle.png", MUTANTS_DIR, make_dread_maw_idle, 64, 64, 4, [32, 36], 6, "Boss Dread Maw Abyssal Angler Idle"),
    ("mutants/boss_dread_maw_snap.png", MUTANTS_DIR, make_dread_maw_snap, 64, 64, 6, [32, 34], 10, "Boss Dread Maw Apex Chomp Snap"),
    ("boss/fx_lure_vortex.png", BOSS_DIR, make_fx_lure_vortex, 64, 64, 6, [32, 32], 8, "Bioluminescent Lure Gravitational Vortex"),
    ("boss/fx_abyssal_snap.png", BOSS_DIR, make_fx_abyssal_snap, 96, 96, 6, [48, 48], 12, "Abyssal Jaws Cavitation Chomp Shockwave"),
    # Pyroclast
    ("mutants/boss_pyroclast_idle.png", MUTANTS_DIR, make_pyroclast_idle, 64, 64, 4, [32, 36], 6, "Boss Pyroclast Geothermal Reactor Idle"),
    ("mutants/boss_pyroclast_vent.png", MUTANTS_DIR, make_pyroclast_vent, 64, 64, 6, [32, 34], 10, "Boss Pyroclast Concussive Vent Blast"),
    ("boss/fx_geyser_eruption.png", BOSS_DIR, make_fx_geyser_eruption, 48, 64, 6, [24, 56], 10, "Submarine Hydrothermal Geyser Eruption"),
    ("boss/fx_steam_blast.png", BOSS_DIR, make_fx_steam_blast, 96, 96, 6, [48, 48], 10, "Superheated Steam Pressure Wave (270deg)"),
    # Vector
    ("mutants/boss_vector_idle.png", MUTANTS_DIR, make_vector_idle, 64, 64, 4, [32, 32], 6, "Boss Vector Nanite Queen Matriarch Idle"),
    ("mutants/boss_vector_cast.png", MUTANTS_DIR, make_vector_cast, 64, 64, 6, [32, 32], 10, "Boss Vector Nanite Artillery Launch"),
    ("boss/fx_nanite_mortar.png", BOSS_DIR, make_fx_nanite_mortar, 48, 48, 6, [24, 24], 10, "Corrosive Nanite Acid Mortar Splash Pool"),
    ("boss/fx_filament_grid.png", BOSS_DIR, make_fx_filament_grid, 64, 64, 6, [32, 32], 10, "Electrified Nanite Tripwire Filament Grid"),
    # Rime Stalker
    ("mutants/boss_rime_stalker_idle.png", MUTANTS_DIR, make_rime_stalker_idle, 64, 64, 4, [32, 32], 6, "Boss Rime Stalker Cryo Phantom Idle"),
    ("mutants/boss_rime_stalker_slash.png", MUTANTS_DIR, make_rime_stalker_slash, 64, 64, 6, [32, 32], 10, "Boss Rime Stalker Glacial Scythe Cleave"),
    ("boss/fx_glacier_spike.png", BOSS_DIR, make_fx_glacier_spike, 48, 64, 6, [24, 56], 10, "Permafrost Glacial Spike Eruption"),
    ("boss/fx_phase_mist.png", BOSS_DIR, make_fx_phase_mist, 48, 48, 6, [24, 24], 10, "Sub-zero Phase Mist Vapor Cloud")
]

def main():
    with open(MANIFEST_PATH, "r") as f:
        manifest = json.load(f)

    for rel_path, out_dir, gen_func, fw, fh, n, anchor, fps, name in SPECS:
        img = gen_func()
        # Verify binary alpha
        for p in img.getdata():
            if p[3] not in (0, 255):
                raise ValueError(f"Non-binary alpha detected in {rel_path}!")
        file_path = os.path.join(REPO_ROOT, "assets", rel_path)
        img.save(file_path)
        print(f"Generated {rel_path}: {img.size} ({n}f @ {fps}fps)")
        manifest[rel_path] = {
            "file": rel_path,
            "name": name,
            "frameW": fw,
            "frameH": fh,
            "frames": n,
            "anchor": anchor,
            "fps": fps
        }

    with open(MANIFEST_PATH, "w") as f:
        json.dump(manifest, f, indent=2)
    print("Manifest updated successfully with 21 new boss sprite sheets.")

if __name__ == "__main__":
    main()
