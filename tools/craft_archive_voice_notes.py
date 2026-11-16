#!/usr/bin/env python3
"""
tools/craft_archive_voice_notes.py
Unique 32x32 Audio Log Cassette Tape Sprites for Dr. Vey's Voice Notes
Author: Antigravity / Gemini for Mathew Budnik (Into the Deep)

Crafts 15 distinct, retro-industrial submersible micro-cassette audio log sprites:
1. note_intake.png - Medical Intake log, diver suit mint accent
2. note_deck_three.png - Deck Three darkness, lantern yellow glint
3. note_the_door.png - Door Six warning, hazard diagonal stripes
4. note_first_clear.png - Station pumps online, seafoam water valve
5. note_sentinel.png - Warden security shift log, siren red optic
6. note_hive_mother.png - Eel tank incubation log, biohazard emerald
7. note_prism_core.png - Reactor lens telemetry, cyan prism facet
8. note_dread_maw.png - Maw containment log, jagged bite slashes
9. note_pyroclast.png - Boiler thermal overrun, scorched magma orange
10. note_vector.png - Substation live wiring, high-voltage lightning
11. note_rime_stalker.png - Cold storage breach, sub-zero frost crystals
12. note_below_six.png - Unmapped abyss descent, void purple glyph
13. note_ten_dives.png - Dose mess hall cup, stained coffee ring
14. note_seven_days.png - Seven-day dive streak, carved gold tallies
15. note_thirty_dives.png - 30-dive survivor milestone, golden star badge
"""

import os
from PIL import Image

PROJECT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
NOTES_DIR = os.path.join(PROJECT_DIR, "assets", "icons", "notes")
BRAIN_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074"

os.makedirs(NOTES_DIR, exist_ok=True)
os.makedirs(BRAIN_DIR, exist_ok=True)

# -------------------------------------------------------------------------
# BASE CASSETTE GENERATOR
# -------------------------------------------------------------------------
def render_cassette(cfg):
    im = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    pix = im.load()

    INK = (7, 6, 15, 255)
    WHITE = (255, 255, 255, 255)
    SPOOL_CREAM = (240, 238, 225, 255)
    TAPE_BROWN = (42, 28, 20, 255)
    TAPE_DARK = (24, 16, 12, 255)
    SCREW_SILVER = (200, 210, 220, 255)

    shell_d = cfg.get("shell_dark", (35, 38, 48, 255))
    shell_m = cfg.get("shell_mid", (55, 60, 75, 255))
    shell_l = cfg.get("shell_light", (95, 102, 122, 255))
    label_bg = cfg.get("label_bg", (230, 225, 210, 255))
    label_txt = cfg.get("label_txt", (35, 40, 50, 255))
    accent = cfg.get("accent", (255, 195, 30, 255))

    # 1. Cassette Outer Contour (x: 3..28, y: 5..26)
    for y in range(5, 27):
        for x in range(3, 29):
            pix[x, y] = INK

    # 2. Main Shell Body (x: 4..27, y: 6..25)
    for y in range(6, 26):
        for x in range(4, 28):
            pix[x, y] = shell_m

    # Top highlight & bottom bevel
    for x in range(4, 28):
        pix[x, 6] = shell_l
        pix[x, 25] = shell_d
    for y in range(6, 26):
        pix[4, y] = shell_l
        pix[27, y] = shell_d

    # 3. Corner Assembly Screws
    for sx, sy in [(5, 7), (26, 7), (5, 24), (26, 24)]:
        pix[sx, sy] = SCREW_SILVER

    # 4. Center Label Area (x: 6..25, y: 8..13)
    for y in range(8, 14):
        for x in range(6, 26):
            pix[x, y] = label_bg

    # Label border line
    for x in range(6, 26):
        pix[x, 8] = label_txt
        pix[x, 13] = label_txt

    # Simulated handwriting ticks on label
    for x in [8, 9, 11, 12, 14, 15, 17, 18, 20]:
        pix[x, 10] = label_txt
    for x in [8, 10, 11, 13, 15, 16]:
        pix[x, 11] = label_txt

    # 5. Spool Window & Spools (x: 7..24, y: 15..21)
    for y in range(15, 22):
        for x in range(7, 25):
            pix[x, y] = INK

    # Magnetic Tape Ribbon inside window
    for y in range(16, 21):
        for x in range(8, 24):
            pix[x, y] = TAPE_BROWN
    for x in range(13, 19):
        pix[x, 18] = TAPE_DARK

    # Left Spool (center at 11, 18)
    for dy in range(-2, 3):
        for dx in range(-2, 3):
            if abs(dx) + abs(dy) <= 3:
                pix[11 + dx, 18 + dy] = SPOOL_CREAM
    pix[11, 18] = INK
    pix[10, 18] = WHITE; pix[12, 18] = INK; pix[11, 17] = WHITE; pix[11, 19] = INK # Teeth

    # Right Spool (center at 20, 18)
    for dy in range(-2, 3):
        for dx in range(-2, 3):
            if abs(dx) + abs(dy) <= 3:
                pix[20 + dx, 18 + dy] = SPOOL_CREAM
    pix[20, 18] = INK
    pix[19, 18] = WHITE; pix[21, 18] = INK; pix[20, 17] = WHITE; pix[20, 19] = INK # Teeth

    # 6. Bottom Head Opening Trapezoid (x: 8..23, y: 22..25)
    for y in range(22, 26):
        x_min = 8 + (y - 22)
        x_max = 23 - (y - 22)
        for x in range(x_min, x_max + 1):
            pix[x, y] = shell_d
        pix[x_min, y] = INK
        pix[x_max, y] = INK
    # Pressure pad & guide roller holes
    pix[15, 23] = INK; pix[16, 23] = INK
    pix[11, 23] = SCREW_SILVER; pix[20, 23] = SCREW_SILVER

    # 7. Unique Note Sigil / Custom Details
    sid = cfg.get("id", "")
    if sid == "intake":
        # Diver suit mint indicator on label
        pix[22, 9] = (124, 245, 208, 255); pix[23, 9] = (124, 245, 208, 255)
        pix[22, 10] = (124, 245, 208, 255); pix[23, 10] = (124, 245, 208, 255)
    elif sid == "deck_three":
        # Lantern light yellow dot in dark shell
        pix[23, 9] = (255, 230, 80, 255); pix[24, 9] = (255, 230, 80, 255)
        pix[23, 10] = (255, 140, 20, 255)
    elif sid == "the_door":
        # Hazard stripes across top of label
        for hx in [7, 9, 11, 13, 15, 17, 19, 21, 23]:
            pix[hx, 9] = (255, 200, 0, 255)
            pix[hx + 1, 9] = INK
    elif sid == "first_clear":
        # Water droplets on label
        pix[22, 9] = (80, 200, 255, 255); pix[23, 10] = (80, 200, 255, 255)
        pix[24, 9] = (40, 160, 240, 255)
    elif sid == "sentinel":
        # Red warden optic eye
        pix[22, 9] = (255, 45, 45, 255); pix[23, 9] = WHITE; pix[24, 9] = (255, 45, 45, 255)
        pix[23, 10] = (180, 20, 20, 255)
    elif sid == "hive_mother":
        # Biohazard emerald dot & tentacle slash
        pix[23, 9] = (80, 240, 120, 255); pix[22, 10] = (80, 240, 120, 255); pix[24, 11] = (40, 180, 80, 255)
    elif sid == "prism_core":
        # Cyan geometric prism diamond
        pix[23, 9] = (0, 240, 255, 255); pix[22, 10] = (140, 255, 255, 255); pix[24, 10] = (0, 180, 220, 255); pix[23, 11] = (0, 240, 255, 255)
    elif sid == "dread_maw":
        # Jagged blood slashes
        pix[22, 9] = (220, 30, 30, 255); pix[23, 10] = (160, 20, 20, 255); pix[24, 11] = (220, 30, 30, 255)
    elif sid == "pyroclast":
        # Scorched thermal orange mark
        pix[22, 9] = (255, 100, 10, 255); pix[23, 9] = (255, 200, 40, 255); pix[23, 10] = (200, 40, 0, 255)
    elif sid == "vector":
        # High-voltage lightning bolt
        pix[24, 9] = (255, 230, 40, 255); pix[23, 10] = (255, 230, 40, 255); pix[22, 11] = (255, 180, 0, 255); pix[23, 11] = (255, 230, 40, 255)
    elif sid == "rime_stalker":
        # Sub-zero frost crystal
        pix[23, 9] = (180, 240, 255, 255); pix[22, 10] = (220, 250, 255, 255); pix[24, 10] = (140, 210, 245, 255); pix[23, 11] = (180, 240, 255, 255)
    elif sid == "below_six":
        # Void purple depth arrow
        pix[23, 9] = (190, 120, 255, 255); pix[23, 10] = (190, 120, 255, 255); pix[22, 11] = (140, 70, 220, 255); pix[24, 11] = (140, 70, 220, 255)
    elif sid == "ten_dives":
        # Coffee cup stain ring on label
        pix[21, 9] = (145, 95, 45, 255); pix[22, 9] = (145, 95, 45, 255); pix[23, 9] = (145, 95, 45, 255)
        pix[21, 10] = (145, 95, 45, 255); pix[23, 10] = (145, 95, 45, 255)
        pix[21, 11] = (145, 95, 45, 255); pix[22, 11] = (145, 95, 45, 255); pix[23, 11] = (145, 95, 45, 255)
    elif sid == "seven_days":
        # 7 gold streak tallies
        for tx in range(18, 25):
            pix[tx, 9] = (255, 215, 0, 255)
    elif sid == "thirty_dives":
        # Golden survivor star
        pix[23, 9] = (255, 220, 50, 255)
        pix[22, 10] = (255, 200, 30, 255); pix[23, 10] = WHITE; pix[24, 10] = (255, 200, 30, 255)
        pix[23, 11] = (255, 170, 10, 255)

    # 8. Strict binary alpha pass
    out = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    op = out.load()
    for y in range(32):
        for x in range(32):
            r, g, b, a = pix[x, y]
            op[x, y] = (0, 0, 0, 0) if a < 128 else (r, g, b, 255)

    return out

NOTES_SPECS = [
    {"id": "intake", "name": "INTAKE", "shell_dark": (25, 40, 35, 255), "shell_mid": (45, 75, 65, 255), "shell_light": (75, 115, 100, 255), "label_bg": (235, 245, 235, 255), "label_txt": (20, 50, 40, 255)},
    {"id": "deck_three", "name": "DECK THREE", "shell_dark": (18, 20, 25, 255), "shell_mid": (32, 35, 45, 255), "shell_light": (55, 60, 75, 255), "label_bg": (195, 190, 180, 255), "label_txt": (30, 28, 35, 255)},
    {"id": "the_door", "name": "THE DOOR", "shell_dark": (28, 25, 20, 255), "shell_mid": (55, 48, 38, 255), "shell_light": (95, 82, 65, 255), "label_bg": (245, 225, 175, 255), "label_txt": (45, 35, 20, 255)},
    {"id": "first_clear", "name": "FIRST CLEAR", "shell_dark": (18, 32, 42, 255), "shell_mid": (35, 65, 82, 255), "shell_light": (60, 105, 130, 255), "label_bg": (220, 240, 250, 255), "label_txt": (20, 45, 65, 255)},
    {"id": "sentinel", "name": "THE SENTINEL", "shell_dark": (35, 20, 22, 255), "shell_mid": (70, 35, 40, 255), "shell_light": (115, 60, 68, 255), "label_bg": (250, 220, 220, 255), "label_txt": (65, 20, 25, 255)},
    {"id": "hive_mother", "name": "THE HIVE MOTHER", "shell_dark": (18, 35, 24, 255), "shell_mid": (36, 70, 48, 255), "shell_light": (62, 115, 80, 255), "label_bg": (220, 245, 225, 255), "label_txt": (20, 55, 30, 255)},
    {"id": "prism_core", "name": "THE PRISM CORE", "shell_dark": (15, 32, 45, 255), "shell_mid": (28, 65, 90, 255), "shell_light": (50, 110, 145, 255), "label_bg": (215, 245, 255, 255), "label_txt": (15, 50, 75, 255)},
    {"id": "dread_maw", "name": "THE DREAD MAW", "shell_dark": (40, 18, 18, 255), "shell_mid": (75, 32, 32, 255), "shell_light": (125, 55, 55, 255), "label_bg": (245, 215, 215, 255), "label_txt": (70, 20, 20, 255)},
    {"id": "pyroclast", "name": "THE PYROCLAST", "shell_dark": (42, 25, 15, 255), "shell_mid": (85, 48, 25, 255), "shell_light": (135, 80, 40, 255), "label_bg": (255, 230, 205, 255), "label_txt": (75, 35, 15, 255)},
    {"id": "vector", "name": "THE VECTOR", "shell_dark": (35, 32, 18, 255), "shell_mid": (72, 66, 32, 255), "shell_light": (120, 110, 55, 255), "label_bg": (255, 250, 215, 255), "label_txt": (65, 58, 20, 255)},
    {"id": "rime_stalker", "name": "THE RIME STALKER", "shell_dark": (22, 32, 42, 255), "shell_mid": (42, 62, 82, 255), "shell_light": (75, 105, 135, 255), "label_bg": (230, 245, 255, 255), "label_txt": (25, 45, 65, 255)},
    {"id": "below_six", "name": "BELOW SIX", "shell_dark": (28, 18, 38, 255), "shell_mid": (55, 35, 75, 255), "shell_light": (95, 60, 125, 255), "label_bg": (240, 225, 255, 255), "label_txt": (50, 25, 70, 255)},
    {"id": "ten_dives", "name": "TEN DIVES", "shell_dark": (35, 30, 24, 255), "shell_mid": (68, 58, 48, 255), "shell_light": (110, 95, 78, 255), "label_bg": (245, 235, 220, 255), "label_txt": (60, 45, 35, 255)},
    {"id": "seven_days", "name": "SEVEN DAYS", "shell_dark": (38, 32, 18, 255), "shell_mid": (75, 65, 35, 255), "shell_light": (125, 108, 60, 255), "label_bg": (255, 245, 220, 255), "label_txt": (65, 55, 25, 255)},
    {"id": "thirty_dives", "name": "THIRTY DIVES", "shell_dark": (45, 38, 20, 255), "shell_mid": (90, 75, 38, 255), "shell_light": (150, 125, 65, 255), "label_bg": (255, 248, 225, 255), "label_txt": (80, 65, 25, 255)},
]

def main():
    print("=================================================================")
    print("  CRAFTING 15 UNIQUE VOICE NOTE AUDIO CASSETTE SPRITES           ")
    print("=================================================================")
    for spec in NOTES_SPECS:
        # Save both as note_{id}.png and note_strain_{id}.png for strain notes
        im = render_cassette(spec)
        filename = f"icon_note_{spec['id']}.png"
        path = os.path.join(NOTES_DIR, filename)
        im.save(path)
        brain_path = os.path.join(BRAIN_DIR, filename)
        im.save(brain_path)

        # If it's a strain note, also save with prefix strain_ for direct VEY_NOTES lookup
        if spec['id'] in ["sentinel", "hive_mother", "prism_core", "dread_maw", "pyroclast", "vector", "rime_stalker"]:
            strain_fn = f"icon_note_strain_{spec['id']}.png"
            im.save(os.path.join(NOTES_DIR, strain_fn))
            im.save(os.path.join(BRAIN_DIR, strain_fn))

        print(f"  [SAVED] {filename} (32x32)")

if __name__ == "__main__":
    main()
