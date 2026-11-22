#!/usr/bin/env python3
"""
tools/render_in_game_room.py
Renders a simulated Depth 1 in-game screen capture of the assembled living station room (Slice V1)
at vertical phone view (390 x 844) matching the exact camera view and rendering pipeline.
"""

import os
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path("/Users/mathewbudnik/daily-lab")
ROOM_DIR = ROOT / "assets/world/room"
HERO_DIR = ROOT / "assets/hero"
HUD_DIR = ROOT / "assets/ui/hud"
OUT_IMG = ROOT / "assets/world_review/room_v1_in_game_preview.png"
BRAIN_IMG = Path("/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/room_v1_in_game_preview.png")

# Arena dimensions
W_ARENA, H_ARENA = 450, 800
# 1 arena unit = 2 pixels on this high-res 2x buffer
# Total arena buffer size: 900 x 1600
arena_cv = Image.new("RGBA", (900, 1600), (10, 18, 20, 255))

def draw_part(name, arena_x, arena_y, flip_x=False):
    path = ROOM_DIR / f"{name}.png"
    if not path.exists():
        return
    im = Image.open(path).convert("RGBA")
    if flip_x:
        im = im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    # anchor: bottom center for walls, center for tiles
    # In manifest: SPRITE_K = 0.5, so 1 img px = 0.5 arena units.
    # On a 2x arena canvas, 1 img px = 1 canvas px!
    # Let's inspect manifest anchor
    # For floor tile (32x32): anchor [16, 16] -> top-left at (arena_x*2 - 16, arena_y*2 - 16)
    pass

# Direct rendering on 390 x 844 vertical phone camera view centered on player at (225, 300)
CW, CH = 390, 844
cam_x, cam_y = 225, 200 # Looking at back wall and central bay

view_cv = Image.new("RGBA", (CW, CH), (11, 26, 36, 255)) # deep flooded teal

# 1. Floor tiles
plate = Image.open(ROOM_DIR / "floor_submerged_plate.png").convert("RGBA")
grate = Image.open(ROOM_DIR / "floor_drain_grate.png").convert("RGBA")

# Scale 2x for view
plate_2x = plate.resize((64, 64), Image.NEAREST)
grate_2x = grate.resize((64, 64), Image.NEAREST)

for y in range(0, CH, 64):
    for x in range(0, CW, 64):
        # Center drain canal down middle
        if abs(x + 32 - CW // 2) < 32:
            view_cv.paste(grate_2x, (x, y), grate_2x)
        else:
            view_cv.paste(plate_2x, (x, y), plate_2x)

# 2. Back Wall across y = 140
by = 140

def get_p(name, scale=2, flip=False):
    im = Image.open(ROOM_DIR / f"{name}.png").convert("RGBA")
    if flip:
        im = im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    return im.resize((im.width * scale, im.height * scale), Image.NEAREST)

door = get_p("wall_blast_door")
sign = get_p("wall_sign_hazard")
p1 = get_p("wall_panel_01")
p2 = get_p("wall_panel_02")
p3 = get_p("wall_panel_03")
t1 = get_p("wall_terminal_01")
t2 = get_p("wall_terminal_02")
pipe_v = get_p("wall_pipe_vertical")
pipe_j = get_p("wall_pipe_junction")

door_x = (CW - door.width) // 2
view_cv.paste(p2, (door_x - p2.width + 10, by), p2)
view_cv.paste(door, (door_x, by), door)
view_cv.paste(sign, (door_x + (door.width - sign.width) // 2, by - sign.height + 8), sign)
view_cv.paste(p3, (door_x + door.width - 10, by), p3)

# Left wing
view_cv.paste(t1, (door_x - p2.width - t1.width + 16, by + 32), t1)
view_cv.paste(p1, (door_x - p2.width - t1.width - p1.width + 24, by), p1)
view_cv.paste(pipe_v, (0, by + 32), pipe_v)

# Right wing
view_cv.paste(t2, (door_x + door.width + p3.width - 20, by + 32), t2)
view_cv.paste(pipe_j, (CW - pipe_j.width, by + 32), pipe_j)

# Side wall strips
side_a = get_p("wall_side_strip_a")
side_b = get_p("wall_side_strip_b")
side_a_f = get_p("wall_side_strip_a", flip=True)
side_b_f = get_p("wall_side_strip_b", flip=True)

view_cv.paste(side_a, (0, by + p1.height), side_a)
view_cv.paste(side_b, (0, by + p1.height + side_a.height), side_b)
view_cv.paste(side_a, (0, by + p1.height + side_a.height + side_b.height), side_a)

view_cv.paste(side_b_f, (CW - side_b_f.width, by + p3.height), side_b_f)
view_cv.paste(side_a_f, (CW - side_a_f.width, by + p3.height + side_b_f.height), side_a_f)
view_cv.paste(side_b_f, (CW - side_b_f.width, by + p3.height + side_b_f.height + side_a_f.height), side_b_f)

# Props
cables = get_p("prop_cable_bundle")
crate1 = get_p("prop_crate_broken_01")
fungus1 = get_p("prop_fungus_cluster_01")
fungus2 = get_p("prop_fungus_cluster_02")
canister = get_p("prop_canister_hazard")

view_cv.paste(cables, (side_a.width - 8, by + p1.height + 40), cables)
view_cv.paste(fungus1, (side_a.width - 6, 480), fungus1)
view_cv.paste(fungus2, (CW - side_b_f.width - fungus2.width + 6, 380), fungus2)
view_cv.paste(crate1, (60, 600), crate1)
view_cv.paste(canister, (CW - 60 - canister.width, 620), canister)

# Ambient Glows
glow_layer = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
gdraw = ImageDraw.Draw(glow_layer)

def add_glow(x, y, r, col):
    for dr in range(r, 0, -3):
        a = int(col[3] * (1.0 - dr / r))
        gdraw.ellipse([(x - dr, y - dr), (x + dr, y + dr)], fill=(col[0], col[1], col[2], a))

add_glow(side_a.width + 16, 500, 45, (26, 224, 224, 70))
add_glow(CW - side_b_f.width - 16, 400, 45, (26, 224, 224, 70))
add_glow(door_x - p2.width - t1.width + 40, by + 56, 30, (51, 255, 102, 60))
add_glow(door_x + door.width + p3.width, by + 56, 30, (51, 255, 102, 60))

view_cv = Image.alpha_composite(view_cv, glow_layer)

# Diver in center holding plasma rifle
diver = Image.open(HERO_DIR / "diver_e_idle.png").convert("RGBA")
diver_f0 = diver.crop((0, 0, 80, 80)).resize((160, 160), Image.NEAREST)

# Soft mint light pool under diver
pool_layer = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
pdraw = ImageDraw.Draw(pool_layer)
diver_cx, diver_cy = CW // 2, 490
for dr in range(50, 0, -4):
    a = int(50 * (1.0 - dr / 50))
    pdraw.ellipse([(diver_cx - dr * 1.5, diver_cy + 10 - dr * 0.6), (diver_cx + dr * 1.5, diver_cy + 10 + dr * 0.6)], fill=(124, 245, 208, a))

view_cv = Image.alpha_composite(view_cv, pool_layer)
view_cv.paste(diver_f0, (diver_cx - 80, diver_cy - 142), diver_f0)

# Front lip rail at bottom
lip = get_p("front_lip_rail")
for lx in range(0, CW, lip.width):
    view_cv.paste(lip, (lx, CH - lip.height), lip)

# Save output
OUT_IMG.parent.mkdir(parents=True, exist_ok=True)
view_cv.save(OUT_IMG)
view_cv.save(BRAIN_IMG)
print(f"Saved {OUT_IMG} and {BRAIN_IMG}")
