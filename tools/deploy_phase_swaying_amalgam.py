#!/usr/bin/env python3
"""
deploy_phase_swaying_amalgam.py
Deploys the 3-phase color-swaying animation suites for The Amalgam (The Hive Mother):
- Phase 0 (Layer 0, Swarm): Bio-Jade Chrysalis (Deep viridian / emerald chitin + radioactive acid-lime bio-core)
- Phase 1 (Layer 1, Flesh): Chitin Amber Sovereign (Burnished hornet-amber carapace + electric cyan bio-core)
- Phase 2 (Layer 2, Barrier): Hive Rose / Carnal Overdrive (Carmine orchid-rose chitin + molten honey-amber bio-core)

Deploys 7 production animation sheets per phase (21 sheets total) into assets/mutants/
and updates assets/manifest.json with exact 160x160 specs and anchor [80, 80].
"""

import os
import json
from PIL import Image

REPO_ROOT = "/Users/mathewbudnik/daily-lab"
SRC_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/amalgam_authentic"
DST_DIR = os.path.join(REPO_ROOT, "assets", "mutants")
MANIFEST_PATH = os.path.join(REPO_ROOT, "assets", "manifest.json")

# Base colors in the authentic source crops
P_INK = (7, 6, 15)
P_CAV = (11, 10, 31)
P_SHD1 = (21, 19, 58)
P_SHD2 = (35, 32, 85)
P_SHD3 = (47, 43, 107)
P_SHD4 = (58, 76, 143)

P_VIO1 = (77, 63, 99)
P_VIO2 = (111, 90, 134)
P_VIO3 = (139, 118, 217)
P_VIO4 = (185, 164, 255)

P_CYAN1 = (62, 193, 255)
P_CYAN2 = (127, 230, 255)
P_MINT  = (124, 245, 208)
P_PALE  = (217, 255, 243)

P_BONE  = (205, 191, 174)
P_WHITE = (255, 255, 255)

# Phase 0: Bio-Jade Chrysalis
MAP_JADE = {
    P_INK: (7, 6, 15),
    P_CAV: (8, 20, 15),
    P_SHD1: (14, 33, 26),
    P_SHD2: (20, 51, 38),
    P_SHD3: (28, 71, 55),
    P_SHD4: (38, 97, 75),
    P_VIO1: (25, 66, 48),
    P_VIO2: (37, 99, 72),
    P_VIO3: (54, 143, 105),
    P_VIO4: (80, 189, 146),
    P_CYAN1: (140, 255, 0),
    P_CYAN2: (183, 255, 56),
    P_MINT:  (216, 255, 112),
    P_PALE:  (242, 255, 166),
    P_BONE: (205, 210, 190),
    P_WHITE: (255, 255, 255),
}

# Phase 1: Chitin Amber Sovereign
MAP_AMBER = {
    P_INK: (7, 6, 15),
    P_CAV: (18, 14, 8),
    P_SHD1: (31, 24, 13),
    P_SHD2: (51, 37, 18),
    P_SHD3: (74, 53, 25),
    P_SHD4: (97, 67, 30),
    P_VIO1: (97, 67, 30),
    P_VIO2: (140, 94, 40),
    P_VIO3: (191, 130, 54),
    P_VIO4: (232, 166, 77),
    P_CYAN1: (0, 200, 230),
    P_CYAN2: (40, 230, 255),
    P_MINT:  (120, 250, 240),
    P_PALE:  (210, 255, 250),
    P_BONE: (215, 205, 185),
    P_WHITE: (255, 255, 255),
}

# Phase 2: Hive Rose / Carnal Overdrive (Matches suits.js HIVE ROSE)
MAP_ROSE = {
    P_INK: (7, 6, 15),
    P_CAV: (20, 10, 16),
    P_SHD1: (36, 17, 28),
    P_SHD2: (59, 24, 43),
    P_SHD3: (82, 31, 58),
    P_SHD4: (107, 39, 75),
    P_VIO1: (107, 29, 62),
    P_VIO2: (158, 45, 88),
    P_VIO3: (206, 62, 117),
    P_VIO4: (247, 104, 162),
    P_CYAN1: (255, 140, 0),
    P_CYAN2: (255, 190, 40),
    P_MINT:  (255, 225, 90),
    P_PALE:  (255, 245, 180),
    P_BONE: (220, 210, 205),
    P_WHITE: (255, 255, 255),
}

PHASES = [
    ("", "Phase 0 (Layer 0 Swarm - Bio-Jade)", MAP_JADE),
    ("_p1", "Phase 1 (Layer 1 Flesh - Chitin Amber)", MAP_AMBER),
    ("_p2", "Phase 2 (Layer 2 Barrier - Hive Rose)", MAP_ROSE),
]

def remap_pose(im, colormap):
    w, h = im.size
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    s_px = im.load()
    o_px = out.load()
    for y in range(h):
        for x in range(w):
            r, g, b, a = s_px[x, y]
            if a > 0:
                c = (r, g, b)
                nc = colormap.get(c, c)
                o_px[x, y] = (nc[0], nc[1], nc[2], 255)
    return out

def offset_frame(base, dx=0, dy=0):
    w, h = base.size
    frame = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    frame.paste(base, (dx, dy), base)
    return frame

def pulse_iris(frame, white_core=False, accent_colors=[]):
    if not white_core:
        return frame
    f = frame.copy()
    px = f.load()
    for y in range(78, 83):
        for x in range(78, 83):
            if px[x, y][3] > 0 and px[x, y][:3] in accent_colors:
                px[x, y] = (255, 255, 255, 255)
    return f

def build_strip(frames):
    n = len(frames)
    w, h = frames[0].size
    strip = Image.new("RGBA", (w * n, h), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        strip.paste(f, (i * w, 0))
    return strip

def main():
    print("Loading base poses for phase deployment...")
    raw_idle = Image.open(os.path.join(SRC_DIR, "amalgam_idle_clean.png")).convert("RGBA")
    raw_tell = Image.open(os.path.join(SRC_DIR, "amalgam_tell_clean.png")).convert("RGBA")
    raw_gulp = Image.open(os.path.join(SRC_DIR, "amalgam_gulp_clean.png")).convert("RGBA")
    raw_burrow = Image.open(os.path.join(SRC_DIR, "amalgam_burrow_clean.png")).convert("RGBA")

    with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
        manifest = json.load(f)

    for prefix, phase_name, colormap in PHASES:
        print(f"\nDeploying {phase_name} with prefix '{prefix}'...")
        idle_base = remap_pose(raw_idle, colormap)
        tell_base = remap_pose(raw_tell, colormap)
        gulp_base = remap_pose(raw_gulp, colormap)
        burrow_base = remap_pose(raw_burrow, colormap)

        accents = [colormap[P_CYAN1], colormap[P_CYAN2], colormap[P_MINT], colormap[P_PALE]]

        # 1. Idle (4 frames @ 6 fps, loop: true)
        idle_frames = [
            offset_frame(idle_base, 0, 0),
            pulse_iris(offset_frame(idle_base, 0, -2), white_core=True, accent_colors=accents),
            pulse_iris(offset_frame(idle_base, 0, -3), white_core=True, accent_colors=accents),
            offset_frame(idle_base, 0, -1),
        ]
        idle_sheet = build_strip(idle_frames)
        idle_rel = f"mutants/boss_amalgam{prefix}_idle.png"
        idle_path = os.path.join(REPO_ROOT, "assets", idle_rel)
        idle_sheet.save(idle_path)
        manifest["sprites"][idle_rel] = {
            "file": idle_rel,
            "name": f"The Amalgam {phase_name} Idle",
            "frameW": 160, "frameH": 160, "frames": 4, "anchor": [80, 80], "fps": 6, "loop": True
        }

        # 2. Move (6 frames @ 10 fps, loop: true)
        move_frames = [
            offset_frame(idle_base, 0, 0),
            offset_frame(idle_base, 1, -2),
            offset_frame(idle_base, 2, -4),
            offset_frame(idle_base, 1, -3),
            offset_frame(idle_base, 0, -1),
            offset_frame(idle_base, -1, 1),
        ]
        move_sheet = build_strip(move_frames)
        move_rel = f"mutants/boss_amalgam{prefix}_move.png"
        move_path = os.path.join(REPO_ROOT, "assets", move_rel)
        move_sheet.save(move_path)
        manifest["sprites"][move_rel] = {
            "file": move_rel,
            "name": f"The Amalgam {phase_name} Move",
            "frameW": 160, "frameH": 160, "frames": 6, "anchor": [80, 80], "fps": 10, "loop": True
        }

        # 3. Gulp (4 frames @ 8 fps, loop: false)
        gulp_frames = [
            offset_frame(tell_base, 0, 0),
            offset_frame(gulp_base, 0, -2),
            offset_frame(gulp_base, 4, -1),
            offset_frame(tell_base, 1, 0),
        ]
        gulp_sheet = build_strip(gulp_frames)
        gulp_rel = f"mutants/boss_amalgam{prefix}_gulp.png"
        gulp_path = os.path.join(REPO_ROOT, "assets", gulp_rel)
        gulp_sheet.save(gulp_path)
        manifest["sprites"][gulp_rel] = {
            "file": gulp_rel,
            "name": f"The Amalgam {phase_name} Maw Inhale",
            "frameW": 160, "frameH": 160, "frames": 4, "anchor": [80, 80], "fps": 8, "loop": False
        }

        # 4. Burrow (4 frames @ 8 fps, loop: false)
        burrow_frames = [
            offset_frame(idle_base, 0, 0),
            offset_frame(burrow_base, 0, 0),
            offset_frame(burrow_base, 0, 24),
            offset_frame(burrow_base, 0, 56),
        ]
        burrow_sheet = build_strip(burrow_frames)
        burrow_rel = f"mutants/boss_amalgam{prefix}_burrow.png"
        burrow_path = os.path.join(REPO_ROOT, "assets", burrow_rel)
        burrow_sheet.save(burrow_path)
        manifest["sprites"][burrow_rel] = {
            "file": burrow_rel,
            "name": f"The Amalgam {phase_name} Subterranean Sink",
            "frameW": 160, "frameH": 160, "frames": 4, "anchor": [80, 80], "fps": 8, "loop": False
        }

        # 5. Surface (4 frames @ 8 fps, loop: false)
        surface_frames = [
            offset_frame(burrow_base, 0, 48),
            offset_frame(burrow_base, 0, 12),
            offset_frame(tell_base, 0, -4),
            offset_frame(idle_base, 0, 0),
        ]
        surface_sheet = build_strip(surface_frames)
        surface_rel = f"mutants/boss_amalgam{prefix}_surface.png"
        surface_path = os.path.join(REPO_ROOT, "assets", surface_rel)
        surface_sheet.save(surface_path)
        manifest["sprites"][surface_rel] = {
            "file": surface_rel,
            "name": f"The Amalgam {phase_name} Deck Eruption",
            "frameW": 160, "frameH": 160, "frames": 4, "anchor": [80, 80], "fps": 8, "loop": False
        }

        # 6. Flinch (2 frames @ 10 fps, loop: false)
        flinch_frames = [
            offset_frame(tell_base, -3, -5),
            offset_frame(idle_base, -1, -2),
        ]
        flinch_sheet = build_strip(flinch_frames)
        flinch_rel = f"mutants/boss_amalgam{prefix}_flinch.png"
        flinch_path = os.path.join(REPO_ROOT, "assets", flinch_rel)
        flinch_sheet.save(flinch_path)
        manifest["sprites"][flinch_rel] = {
            "file": flinch_rel,
            "name": f"The Amalgam {phase_name} Stagger Flinch",
            "frameW": 160, "frameH": 160, "frames": 2, "anchor": [80, 80], "fps": 10, "loop": False
        }

        # 7. Hop (3 frames @ 12 fps, loop: false)
        hop_frames = [
            offset_frame(idle_base, 0, 3),
            offset_frame(tell_base, 6, -4),
            offset_frame(idle_base, 2, -1),
        ]
        hop_sheet = build_strip(hop_frames)
        hop_rel = f"mutants/boss_amalgam{prefix}_hop.png"
        hop_path = os.path.join(REPO_ROOT, "assets", hop_rel)
        hop_sheet.save(hop_path)
        manifest["sprites"][hop_rel] = {
            "file": hop_rel,
            "name": f"The Amalgam {phase_name} Sideways Hop",
            "frameW": 160, "frameH": 160, "frames": 3, "anchor": [80, 80], "fps": 12, "loop": False
        }

    with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)

    print("\nAll 21 phase sheets deployed and manifest.json updated successfully!")

if __name__ == "__main__":
    main()
