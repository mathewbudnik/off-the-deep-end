#!/usr/bin/env python3
"""
Assemble V0 Vertical Scene Mockup (390 x 844 phone resolution)
Combining all 22 processed room modules, flooded deck floor, environmental lighting,
and the hero diver holding the master plasma rifle.
Per docs/2026-11-18-visual-overhaul-plan.md Section 3 & 4.
"""

from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path("/Users/mathewbudnik/daily-lab")
ROOM_DIR = ROOT / "assets/world/room"
HERO_DIR = ROOT / "assets/hero"
HUD_DIR = ROOT / "assets/ui/hud"
OUT_IMG = ROOT / "assets/world_review/room_v0_vertical_mockup.png"
BRAIN_IMG = Path("/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/room_v0_vertical_mockup.png")

W, H = 390, 844
# 1 art pixel = 2 screen pixels (crisp 2x scaling)
mockup = Image.new("RGBA", (W, H), (11, 26, 36, 255)) # deep flooded teal
draw = ImageDraw.Draw(mockup)

# -------------------------------------------------------------
# 1. FLOODED DECK FLOOR (TILED)
# -------------------------------------------------------------
floor_tile = Image.open(ROOM_DIR / "floor_submerged_plate.png").convert("RGBA")
grate_tile = Image.open(ROOM_DIR / "floor_drain_grate.png").convert("RGBA")

# 2x scaled for 390x844 canvas
ft_2x = floor_tile.resize((floor_tile.width * 2, floor_tile.height * 2), Image.Resampling.NEAREST)
gt_2x = grate_tile.resize((grate_tile.width * 2, grate_tile.height * 2), Image.Resampling.NEAREST)

# Tile floor across arena (y: 120 to 800)
for y in range(120, H - 40, ft_2x.height):
    for x in range(0, W, ft_2x.width):
        mockup.paste(ft_2x, (x, y), ft_2x)

# Central drainage canal
drain_x = (W - gt_2x.width) // 2
for y in range(180, H - 60, gt_2x.height):
    mockup.paste(gt_2x, (drain_x, y), gt_2x)

# -------------------------------------------------------------
# 2. BACK WALL (NORTH PERIMETER: y = 70 to 200)
# -------------------------------------------------------------
# Wall components (scaled 2x)
def get_part(name, scale=2, flip_x=False):
    im = Image.open(ROOM_DIR / f"{name}.png").convert("RGBA")
    if flip_x:
        im = im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    return im.resize((im.width * scale, im.height * scale), Image.Resampling.NEAREST)

wall_panel_01 = get_part("wall_panel_01")
wall_panel_02 = get_part("wall_panel_02")
wall_panel_03 = get_part("wall_panel_03")
blast_door = get_part("wall_blast_door")
term_01 = get_part("wall_terminal_01")
term_02 = get_part("wall_terminal_02")
pipe_vert = get_part("wall_pipe_vertical")
pipe_junc = get_part("wall_pipe_junction")
sign_haz = get_part("wall_sign_hazard")

# Assemble back wall row across y = 70
by = 72
# Left section
mockup.paste(pipe_vert, (0, by + 32), pipe_vert)
mockup.paste(wall_panel_01, (pipe_vert.width, by), wall_panel_01)
mockup.paste(term_01, (pipe_vert.width + wall_panel_01.width - 12, by + 32), term_01)

# Center blast door
door_x = (W - blast_door.width) // 2
mockup.paste(wall_panel_02, (door_x - wall_panel_02.width + 10, by), wall_panel_02)
mockup.paste(blast_door, (door_x, by), blast_door)
mockup.paste(sign_haz, (door_x + (blast_door.width - sign_haz.width) // 2, by - sign_haz.height + 8), sign_haz)

# Right section
mockup.paste(wall_panel_03, (door_x + blast_door.width - 10, by), wall_panel_03)
mockup.paste(term_02, (door_x + blast_door.width + 12, by + 32), term_02)
mockup.paste(pipe_junc, (W - pipe_junc.width, by + 32), pipe_junc)

# -------------------------------------------------------------
# 3. SIDE WALL STRIPS (WEST & EAST BOUNDARIES)
# -------------------------------------------------------------
side_a = get_part("wall_side_strip_a")
side_b = get_part("wall_side_strip_b")
side_a_flip = get_part("wall_side_strip_a", flip_x=True)
side_b_flip = get_part("wall_side_strip_b", flip_x=True)

# Run down left edge
mockup.paste(side_a, (0, by + wall_panel_01.height), side_a)
mockup.paste(side_b, (0, by + wall_panel_01.height + side_a.height), side_b)
mockup.paste(side_a, (0, by + wall_panel_01.height + side_a.height + side_b.height), side_a)
mockup.paste(side_b, (0, by + wall_panel_01.height + side_a.height * 2 + side_b.height), side_b)

# Run down right edge
mockup.paste(side_a_flip, (W - side_a_flip.width, by + wall_panel_03.height), side_a_flip)
mockup.paste(side_b_flip, (W - side_b_flip.width, by + wall_panel_03.height + side_a_flip.height), side_b_flip)
mockup.paste(side_a_flip, (W - side_a_flip.width, by + wall_panel_03.height + side_a_flip.height + side_b_flip.height), side_a_flip)
mockup.paste(side_b_flip, (W - side_b_flip.width, by + wall_panel_03.height + side_a_flip.height * 2 + side_b_flip.height), side_b_flip)

# -------------------------------------------------------------
# 4. PROPS & DRESSINGS
# -------------------------------------------------------------
cable_bundle = get_part("prop_cable_bundle")
canister = get_part("prop_canister_hazard")
crate_1 = get_part("prop_crate_broken_01")
crate_2 = get_part("prop_crate_broken_02")
fungus_1 = get_part("prop_fungus_cluster_01")
fungus_2 = get_part("prop_fungus_cluster_02")
fungus_3 = get_part("prop_fungus_cluster_03")

# Cable bundle leading from left conduit into flooded deck
mockup.paste(cable_bundle, (side_a.width - 10, by + wall_panel_01.height + 40), cable_bundle)

# Submerged crates and canister
mockup.paste(crate_1, (58, 540), crate_1)
mockup.paste(crate_2, (W - 58 - crate_2.width, 360), crate_2)
mockup.paste(canister, (W - 50 - canister.width, 580), canister)

# Cyan fungi clusters (growing along walls and floor grates)
mockup.paste(fungus_1, (side_a.width - 6, 440), fungus_1)
mockup.paste(fungus_2, (W - side_a_flip.width - fungus_2.width + 6, 260), fungus_2)
mockup.paste(fungus_3, (84, 690), fungus_3)

# -------------------------------------------------------------
# 5. AMBIENT LIGHTING GLOW PASS (FUNGUS & CRT TERMINALS)
# -------------------------------------------------------------
# Create additive light layer
light_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
light_draw = ImageDraw.Draw(light_layer)

def add_glow(x, y, r, color):
    # Radial soft glow
    for dr in range(r, 0, -4):
        alpha = int(color[3] * (1.0 - dr / r))
        light_draw.ellipse([(x - dr, y - dr), (x + dr, y + dr)], fill=(color[0], color[1], color[2], alpha))

# Cyan fungi glows (#1AE0E0)
add_glow(side_a.width + 20, 468, 50, (26, 224, 224, 65))
add_glow(W - side_a_flip.width - 20, 286, 45, (26, 224, 224, 65))
add_glow(110, 718, 50, (26, 224, 224, 65))

# CRT green monitor glows (#33FF66)
add_glow(pipe_vert.width + wall_panel_01.width + 16, by + 56, 35, (51, 255, 102, 55))
add_glow(door_x + blast_door.width + 36, by + 56, 35, (51, 255, 102, 55))

# Composite glow
mockup = Image.alpha_composite(mockup, light_layer)

# -------------------------------------------------------------
# 6. HERO DIVER WITH MASTER PLASMA RIFLE & LIGHT POOL
# -------------------------------------------------------------
# Soft mint light pool under diver feet
diver_x = W // 2
diver_y = 480

hero_pool = Image.new("RGBA", (W, H), (0, 0, 0, 0))
hp_draw = ImageDraw.Draw(hero_pool)
# Mint light pool (#7CF5D0)
for dr in range(60, 0, -4):
    alpha = int(45 * (1.0 - dr / 60))
    hp_draw.ellipse([(diver_x - dr * 1.4, diver_y + 10 - dr * 0.6), (diver_x + dr * 1.4, diver_y + 10 + dr * 0.6)], fill=(124, 245, 208, alpha))
mockup = Image.alpha_composite(mockup, hero_pool)

# Diver sprite (e idle frame 0, 80x80)
diver_path = HERO_DIR / "diver_e_idle.png"
rifle_path = HERO_DIR / "hero_weapon_plasma_rifle.png"

if diver_path.exists():
    diver_sheet = Image.open(diver_path).convert("RGBA")
    # Frame 0 is first 80x80
    diver_f0 = diver_sheet.crop((0, 0, 80, 80))
    # Scale 2x -> 160x160
    diver_2x = diver_f0.resize((160, 160), Image.Resampling.NEAREST)
    
    # Feet anchor [40, 71] -> [80, 142] in 160x160
    dx = diver_x - 80
    dy = diver_y - 142
    mockup.paste(diver_2x, (dx, dy), diver_2x)

    # Master plasma rifle (56x25), anchor [14, 12], scaled 2x -> 112x50
    if rifle_path.exists():
        rifle = Image.open(rifle_path).convert("RGBA")
        rifle_2x = rifle.resize((rifle.width * 2, rifle.height * 2), Image.Resampling.NEAREST)
        # Mount to diver grip slot [58, 32] * 2 = [116, 64]
        # In-engine GRIP_TORSO clamps weapon rendering to [dx + 64, dy + 70]
        rx = dx + 64
        ry = dy + 70
        mockup.paste(rifle_2x, (rx, ry), rifle_2x)

# -------------------------------------------------------------
# 7. FRONT LIP RAIL & CATWALK SHADOW (BOTTOM FRAME)
# -------------------------------------------------------------
lip_rail = get_part("front_lip_rail")
lip_y = H - lip_rail.height
# Tile across bottom
for x in range(0, W, lip_rail.width):
    mockup.paste(lip_rail, (x, lip_y), lip_rail)

# Drop shadow above rail
shadow = Image.new("RGBA", (W, 24), (0, 0, 0, 0))
s_draw = ImageDraw.Draw(shadow)
for sy in range(24):
    alpha = int(140 * (sy / 24.0))
    s_draw.line([(0, sy), (W, sy)], fill=(10, 9, 21, alpha))
mockup.paste(shadow, (0, lip_y - 24), shadow)

# -------------------------------------------------------------
# 8. V4 HUD CORNER PANELS (TOP OVERLAY)
# -------------------------------------------------------------
# Top-left panel: 5 hearts, level badge
hud_tl = Image.new("RGBA", (170, 72), (15, 21, 30, 240))
htl_draw = ImageDraw.Draw(hud_tl)
htl_draw.rectangle([(0, 0), (169, 71)], outline=(62, 75, 94, 255), width=2)
# Rivets
for rx, ry in [(4, 4), (165, 4), (4, 67), (165, 67)]:
    htl_draw.rectangle([(rx, ry), (rx + 1, ry + 1)], fill=(130, 146, 168, 255))

# Hearts (4 full, 1 empty)
for hi in range(5):
    hx = 14 + hi * 22
    col = (232, 45, 58, 255) if hi < 4 else (60, 25, 30, 255)
    htl_draw.rectangle([(hx, 10), (hx + 16, 22)], fill=col, outline=(10, 9, 21, 255))
    if hi < 4:
        htl_draw.point((hx + 3, 12), fill=(255, 200, 200, 255))

htl_draw.text((128, 11), "4/5", fill=(244, 241, 232, 255))

# Level badge & XP bar
htl_draw.rectangle([(14, 30), (52, 46)], fill=(27, 56, 62, 255), outline=(10, 9, 21, 255))
htl_draw.text((18, 32), "LV 07", fill=(124, 245, 208, 255))
htl_draw.rectangle([(58, 34), (156, 42)], fill=(21, 27, 38, 255), outline=(10, 9, 21, 255))
htl_draw.rectangle([(60, 36), (130, 40)], fill=(124, 245, 208, 255))

# Weapon & Multiplier
htl_draw.text((16, 52), "PLASMA RIFLE", fill=(248, 138, 26, 255))
htl_draw.text((120, 52), "x2.5", fill=(248, 204, 82, 255))

mockup.paste(hud_tl, (10, 10), hud_tl)

# Top-right panel: Depth, Clock, Score, Segments
hud_tr = Image.new("RGBA", (170, 72), (15, 21, 30, 240))
htr_draw = ImageDraw.Draw(hud_tr)
htr_draw.rectangle([(0, 0), (169, 71)], outline=(62, 75, 94, 255), width=2)
for rx, ry in [(4, 4), (165, 4), (4, 67), (165, 67)]:
    htr_draw.rectangle([(rx, ry), (rx + 1, ry + 1)], fill=(130, 146, 168, 255))

htr_draw.text((14, 10), "DEPTH 1", fill=(244, 241, 232, 255))
htr_draw.text((118, 10), "0:48", fill=(130, 146, 168, 255))

# 6 Depth pips
for di in range(6):
    dx = 14 + di * 24
    col = (248, 204, 82, 255) if di == 0 else (43, 53, 68, 255)
    htr_draw.rectangle([(dx, 28), (dx + 18, 36)], fill=col, outline=(10, 9, 21, 255))

htr_draw.text((14, 46), "SCORE", fill=(130, 146, 168, 255))
htr_draw.text((70, 42), "18,420", fill=(248, 204, 82, 255))

mockup.paste(hud_tr, (W - 10 - hud_tr.width, 10), hud_tr)

# Save master mockup
mockup.save(OUT_IMG)
mockup.save(BRAIN_IMG)
print(f"Master V0 Mockup saved to {OUT_IMG} and {BRAIN_IMG}")
