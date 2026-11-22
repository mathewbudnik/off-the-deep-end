#!/usr/bin/env python3
"""
deploy_authentic_amalgam.py
Deploys the authentic 16-bit Prism-Lens-style pixel art for The Amalgam (Hive Mother)
to production assets in assets/mutants/:
1. mutants/boss_amalgam_idle.png (160x160, 4 frames @ 6 fps, loop: true)
2. mutants/boss_amalgam_move.png (160x160, 6 frames @ 10 fps, loop: true)
3. mutants/boss_amalgam_gulp.png (160x160, 4 frames @ 8 fps, loop: false)
4. mutants/boss_amalgam_burrow.png (160x160, 4 frames @ 8 fps, loop: false)
5. mutants/boss_amalgam_surface.png (160x160, 4 frames @ 8 fps, loop: false)
6. mutants/boss_amalgam_flinch.png (160x160, 2 frames @ 10 fps, loop: false)
7. mutants/boss_amalgam_hop.png (160x160, 3 frames @ 12 fps, loop: false)

Updates assets/manifest.json with frameW: 160, frameH: 160, anchor: [80, 80].
"""

import os
import json
from PIL import Image

REPO_ROOT = "/Users/mathewbudnik/daily-lab"
SRC_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/amalgam_authentic"
DST_DIR = os.path.join(REPO_ROOT, "assets", "mutants")
MANIFEST_PATH = os.path.join(REPO_ROOT, "assets", "manifest.json")

# Authentic 16-color palette
LENS_PALETTE = [
    (7, 6, 15),       # #07060F ink
    (11, 10, 31),     # #0B0A1F deepest cavity
    (21, 19, 58),     # #15133A deep shadow
    (35, 32, 85),     # #232055 armor shadow
    (47, 43, 107),    # #2F2B6B midtone indigo
    (58, 76, 143),    # #3A4C8F highlight indigo
    (77, 63, 99),     # #4D3F63 deep violet
    (111, 90, 134),   # #6F5A86 mid violet
    (139, 118, 217),  # #8B76D9 royal violet
    (185, 164, 255),  # #B9A4FF bright amethyst
    (62, 193, 255),   # #3EC1FF electric cyan
    (127, 230, 255),  # #7FE6FF cyan lure / glow
    (124, 245, 208),  # #7CF5D0 soft mint
    (217, 255, 243),  # #D9FFF3 pale cyan flare
    (205, 191, 174),  # #CDBFAE ivory bone
    (255, 255, 255),  # #FFFFFF glint / spark
]

def closest_color(rgb):
    r, g, b = rgb
    best_dist = float('inf')
    best_c = LENS_PALETTE[0]
    for pr, pg, pb in LENS_PALETTE:
        dr = (r - pr) * 0.3
        dg = (g - pg) * 0.59
        db = (b - pb) * 0.11
        dist = dr*dr + dg*dg + db*db
        if dist < best_dist:
            best_dist = dist
            best_c = (pr, pg, pb)
    return best_c

def clean_sheet(sheet):
    """Ensure 100% binary transparency and exact palette."""
    w, h = sheet.size
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    s_px = sheet.load()
    o_px = out.load()
    for y in range(h):
        for x in range(w):
            r, g, b, a = s_px[x, y]
            if a < 128:
                o_px[x, y] = (0, 0, 0, 0)
            else:
                cr, cg, cb = closest_color((r, g, b))
                o_px[x, y] = (cr, cg, cb, 255)
    return out

def build_strip(frames):
    n = len(frames)
    w, h = frames[0].size
    strip = Image.new("RGBA", (w * n, h), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        strip.paste(f, (i * w, 0))
    return clean_sheet(strip)

def offset_frame(base, dx=0, dy=0):
    w, h = base.size
    frame = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    frame.paste(base, (dx, dy), base)
    return frame

def pulse_iris(frame, white_core=False):
    if not white_core:
        return frame
    f = frame.copy()
    # At center (80, 80), flare central eye pixel to pure white
    px = f.load()
    for y in range(78, 83):
        for x in range(78, 83):
            if px[x, y][3] > 0 and px[x, y][:3] in [(127, 230, 255), (62, 193, 255), (124, 245, 208)]:
                px[x, y] = (255, 255, 255, 255)
    return f

def main():
    print("Loading authentic Amalgam base poses...")
    idle_base = Image.open(os.path.join(SRC_DIR, "amalgam_idle_clean.png")).convert("RGBA")
    tell_base = Image.open(os.path.join(SRC_DIR, "amalgam_tell_clean.png")).convert("RGBA")
    gulp_base = Image.open(os.path.join(SRC_DIR, "amalgam_gulp_clean.png")).convert("RGBA")
    burrow_base = Image.open(os.path.join(SRC_DIR, "amalgam_burrow_clean.png")).convert("RGBA")

    # 1. Idle: 4 frames @ 6 fps, hover dy=[0, -2, -3, -1], central iris pulse
    idle_frames = [
        offset_frame(idle_base, 0, 0),
        pulse_iris(offset_frame(idle_base, 0, -2), white_core=True),
        pulse_iris(offset_frame(idle_base, 0, -3), white_core=True),
        offset_frame(idle_base, 0, -1),
    ]
    idle_sheet = build_strip(idle_frames)
    idle_path = os.path.join(DST_DIR, "boss_amalgam_idle.png")
    idle_sheet.save(idle_path)
    print("Saved:", idle_path, idle_sheet.size)

    # 2. Move: 6 frames @ 10 fps, propulsion undulation dy=[0, -2, -4, -3, -1, 1], dx=[0, 1, 2, 1, 0, -1]
    move_frames = [
        offset_frame(idle_base, 0, 0),
        offset_frame(idle_base, 1, -2),
        offset_frame(idle_base, 2, -4),
        offset_frame(idle_base, 1, -3),
        offset_frame(idle_base, 0, -1),
        offset_frame(idle_base, -1, 1),
    ]
    move_sheet = build_strip(move_frames)
    move_path = os.path.join(DST_DIR, "boss_amalgam_move.png")
    move_sheet.save(move_path)
    print("Saved:", move_path, move_sheet.size)

    # 3. Gulp: 4 frames @ 8 fps (unhinge tell -> wide bloom vortex -> snap crunch -> recover)
    gulp_frames = [
        offset_frame(tell_base, 0, 0),
        offset_frame(gulp_base, 0, -2),
        offset_frame(gulp_base, 4, -1),
        offset_frame(tell_base, 1, 0),
    ]
    gulp_sheet = build_strip(gulp_frames)
    gulp_path = os.path.join(DST_DIR, "boss_amalgam_gulp.png")
    gulp_sheet.save(gulp_path)
    print("Saved:", gulp_path, gulp_sheet.size)

    # 4. Burrow: 4 frames @ 8 fps (poised -> spire lock -> sink tip -> submerge)
    burrow_frames = [
        offset_frame(idle_base, 0, 0),
        offset_frame(burrow_base, 0, 0),
        offset_frame(burrow_base, 0, 24),
        offset_frame(burrow_base, 0, 56),
    ]
    burrow_sheet = build_strip(burrow_frames)
    burrow_path = os.path.join(DST_DIR, "boss_amalgam_burrow.png")
    burrow_sheet.save(burrow_path)
    print("Saved:", burrow_path, burrow_sheet.size)

    # 5. Surface: 4 frames @ 8 fps (erupting spire -> bursting up -> bloom stun -> settle)
    surface_frames = [
        offset_frame(burrow_base, 0, 48),
        offset_frame(burrow_base, 0, 12),
        offset_frame(tell_base, 0, -4),
        offset_frame(idle_base, 0, 0),
    ]
    surface_sheet = build_strip(surface_frames)
    surface_path = os.path.join(DST_DIR, "boss_amalgam_surface.png")
    surface_sheet.save(surface_path)
    print("Saved:", surface_path, surface_sheet.size)

    # 6. Flinch: 2 frames @ 10 fps (recoil stagger -> stabilize)
    flinch_frames = [
        offset_frame(tell_base, -3, -5),
        offset_frame(idle_base, -1, -2),
    ]
    flinch_sheet = build_strip(flinch_frames)
    flinch_path = os.path.join(DST_DIR, "boss_amalgam_flinch.png")
    flinch_sheet.save(flinch_path)
    print("Saved:", flinch_path, flinch_sheet.size)

    # 7. Hop: 3 frames @ 12 fps (compress -> lunge -> decelerate)
    hop_frames = [
        offset_frame(idle_base, 0, 3),
        offset_frame(tell_base, 6, -4),
        offset_frame(idle_base, 2, -1),
    ]
    hop_sheet = build_strip(hop_frames)
    hop_path = os.path.join(DST_DIR, "boss_amalgam_hop.png")
    hop_sheet.save(hop_path)
    print("Saved:", hop_path, hop_sheet.size)

    # Update manifest.json
    with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
        manifest = json.load(f)

    manifest["sprites"]["mutants/boss_amalgam_idle.png"] = {
        "file": "mutants/boss_amalgam_idle.png",
        "name": "The Amalgam Chitin Sovereign Hive Core Idle",
        "frameW": 160,
        "frameH": 160,
        "frames": 4,
        "anchor": [80, 80],
        "fps": 6,
        "loop": True
    }

    manifest["sprites"]["mutants/boss_amalgam_move.png"] = {
        "file": "mutants/boss_amalgam_move.png",
        "name": "The Amalgam Chitin Sovereign Propulsion Move",
        "frameW": 160,
        "frameH": 160,
        "frames": 6,
        "anchor": [80, 80],
        "fps": 10,
        "loop": True
    }

    manifest["sprites"]["mutants/boss_amalgam_gulp.png"] = {
        "file": "mutants/boss_amalgam_gulp.png",
        "name": "The Amalgam Iris Bloom & Maw Inhale",
        "frameW": 160,
        "frameH": 160,
        "frames": 4,
        "anchor": [80, 80],
        "fps": 8,
        "loop": False
    }

    manifest["sprites"]["mutants/boss_amalgam_burrow.png"] = {
        "file": "mutants/boss_amalgam_burrow.png",
        "name": "The Amalgam Spire Convergence & Subterranean Sink",
        "frameW": 160,
        "frameH": 160,
        "frames": 4,
        "anchor": [80, 80],
        "fps": 8,
        "loop": False
    }

    manifest["sprites"]["mutants/boss_amalgam_surface.png"] = {
        "file": "mutants/boss_amalgam_surface.png",
        "name": "The Amalgam Deck Eruption & Stunned Punish Window",
        "frameW": 160,
        "frameH": 160,
        "frames": 4,
        "anchor": [80, 80],
        "fps": 8,
        "loop": False
    }

    manifest["sprites"]["mutants/boss_amalgam_flinch.png"] = {
        "file": "mutants/boss_amalgam_flinch.png",
        "name": "The Amalgam Stagger Flinch",
        "frameW": 160,
        "frameH": 160,
        "frames": 2,
        "anchor": [80, 80],
        "fps": 10,
        "loop": False
    }

    manifest["sprites"]["mutants/boss_amalgam_hop.png"] = {
        "file": "mutants/boss_amalgam_hop.png",
        "name": "The Amalgam Bio-Magnetic Sideways Hop",
        "frameW": 160,
        "frameH": 160,
        "frames": 3,
        "anchor": [80, 80],
        "fps": 12,
        "loop": False
    }

    with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
    print("Updated manifest.json with 160x160 authentic Amalgam specs!")

if __name__ == "__main__":
    main()
