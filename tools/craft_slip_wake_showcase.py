import math
from PIL import Image, ImageDraw, ImageFont

BASE_DIR = "/Users/mathewbudnik/daily-lab/"
ARTIFACT_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/"

W, H = 840, 480
img = Image.new("RGBA", (W, H), (12, 14, 22, 255))
d = ImageDraw.Draw(img)

# Background subtle grid
for x in range(0, W, 24):
    d.line([(x, 0), (x, H)], fill=(20, 24, 38, 255), width=1)
for y in range(0, H, 24):
    d.line([(0, y), (W, y)], fill=(20, 24, 38, 255), width=1)

# Header banner
d.rectangle([0, 0, W, 52], fill=(18, 10, 24, 255))
d.line([(0, 52), (W, 52)], fill=(220, 35, 75, 255), width=2)
d.text((20, 10), "SLIP WAKE — ARTERIAL POISON HAZARD OVERHAUL", fill=(255, 240, 245, 255))
d.text((20, 30), "VAMPIRE SURVIVORS / BROTATO KITING WEAPON  |  RUPTURE BURST + TOXIN CONTAGION COMBO", fill=(220, 140, 160, 255))

# Left Panel: Icon & Stat Card
card_x, card_y, card_w, card_h = 24, 70, 240, 385
d.rectangle([card_x, card_y, card_x + card_w, card_y + card_h], fill=(16, 18, 28, 255), outline=(60, 40, 65, 255), width=2)
d.rectangle([card_x, card_y, card_x + card_w, card_y + 26], fill=(35, 20, 40, 255))
d.text((card_x + 12, card_y + 6), "ITEM SPECIFICATION [RARE]", fill=(240, 180, 200, 255))

# Load & draw 4x Icon
icon = Image.open(BASE_DIR + "assets/icons/icon_slip-wake.png").convert("RGBA")
icon_4x = icon.resize((96, 96), Image.Resampling.NEAREST)
d.rectangle([card_x + (card_w - 96) // 2 - 4, card_y + 36, card_x + (card_w - 96) // 2 + 100, card_y + 136], fill=(8, 8, 14, 255), outline=(220, 35, 75, 255), width=1)
img.paste(icon_4x, (card_x + (card_w - 96) // 2, card_y + 40), icon_4x)

# Stats block
sy = card_y + 148
stats = [
    ("NAME", "Slip Wake", (255, 255, 255, 255)),
    ("RARITY", "Rare Passive (SW)", (210, 100, 230, 255)),
    ("HITBOX RADIUS", "34px -> 42px -> 50px", (255, 120, 150, 255)),
    ("TRAIL DURATION", "2.6s -> 3.2s -> 3.8s", (255, 200, 120, 255)),
    ("DEPOSITION STEP", "14px (No gaps, solid wall)", (140, 220, 255, 255)),
    ("RUPTURE BUILDUP", "80 / 120 / 175 / sec", (255, 60, 90, 255)),
    ("RUPTURE BURST", "35% Max HP / 5% Boss Layer", (255, 100, 120, 255)),
    ("TOXIN BUILDUP", "80 / 120 / 175 / sec", (60, 255, 130, 255)),
    ("TOXIN TRIGGER", "6s @ 250% DPS + 50 Puff", (120, 255, 170, 255)),
    ("BASE DPS", "24 -> 38 -> 55 / sec", (255, 220, 100, 255)),
]
for label, val, col in stats:
    d.text((card_x + 10, sy), label, fill=(130, 140, 160, 255))
    d.text((card_x + 10, sy + 11), val, fill=col)
    sy += 23

# Right Panel: 4-Frame Wake Animation Breakdown
anim_x, anim_y, anim_w, anim_h = 280, 70, 536, 150
d.rectangle([anim_x, anim_y, anim_x + anim_w, anim_y + anim_h], fill=(16, 18, 28, 255), outline=(50, 45, 65, 255), width=2)
d.rectangle([anim_x, anim_y, anim_x + anim_w, anim_y + 24], fill=(35, 20, 40, 255))
d.text((anim_x + 12, anim_y + 5), "DYNAMIC HAZARD SPRITE SHEET (assets/fx/slip_wake.png)", fill=(240, 180, 200, 255))

wake_sheet = Image.open(BASE_DIR + "assets/fx/slip_wake.png").convert("RGBA")
frame_labels = [
    "F0: Cavitation Surge",
    "F1: Arterial Churn Pool",
    "F2: Popping Rings",
    "F3: Dissipating Wisps"
]
for f in range(4):
    fw = 64
    frame_crop = wake_sheet.crop((f * fw, 0, (f + 1) * fw, fw))
    # Draw frame preview scaled 1.5x to 96x96
    frame_scaled = frame_crop.resize((96, 96), Image.Resampling.NEAREST)
    fx_pos = anim_x + 16 + f * 128
    fy_pos = anim_y + 34
    
    # Backdrop circle for contrast
    d.rectangle([fx_pos - 2, fy_pos - 2, fx_pos + 98, fy_pos + 98], fill=(8, 8, 14, 255), outline=(50, 50, 70, 255))
    img.paste(frame_scaled, (fx_pos, fy_pos), frame_scaled)
    d.text((fx_pos - 4, fy_pos + 102), frame_labels[f], fill=(180, 190, 210, 255))

# Bottom-Right Panel: In-Game Combat Arena Simulation
sim_x, sim_y, sim_w, sim_h = 280, 235, 536, 220
d.rectangle([sim_x, sim_y, sim_x + sim_w, sim_y + sim_h], fill=(10, 12, 18, 255), outline=(50, 45, 65, 255), width=2)
d.rectangle([sim_x, sim_y, sim_x + sim_w, sim_y + 24], fill=(25, 20, 35, 255))
d.text((sim_x + 12, sim_y + 5), "IN-GAME COMBAT SIMULATION — POISON-RED WAKE KITING", fill=(255, 120, 150, 255))

# Draw simulated continuous wake trail
# Diver swimming diagonally from bottom-left to top-right
path = [
    (sim_x + 60, sim_y + 170, 3, 0.2),
    (sim_x + 120, sim_y + 160, 2, 0.4),
    (sim_x + 180, sim_y + 140, 2, 0.6),
    (sim_x + 240, sim_y + 115, 1, 0.8),
    (sim_x + 300, sim_y + 90, 1, 0.9),
    (sim_x + 360, sim_y + 70, 0, 1.0),
]

for px, py, f_idx, k in path:
    r = int(34 * (0.8 + 0.2 * k))
    # Soft under-glow
    d.ellipse([px - r, py - r, px + r, py + r], fill=(255, 34, 80, int(70 * k)))
    frame_crop = wake_sheet.crop((f_idx * 64, 0, (f_idx + 1) * 64, 64))
    frame_draw = frame_crop.resize((r * 2, r * 2), Image.Resampling.NEAREST)
    img.paste(frame_draw, (px - r, py - r), frame_draw)

# Diver sprite position at end of path
dx, dy = sim_x + 420, sim_y + 58
d.ellipse([dx - 12, dy - 12, dx + 12, dy + 12], fill=(60, 180, 240, 255), outline=(255, 255, 255, 255), width=2)
d.text((dx - 16, dy - 24), "DIVER", fill=(120, 220, 255, 255))
d.line([(dx, dy), (dx + 25, dy - 10)], fill=(120, 220, 255, 255), width=2) # swim vector

# Swarmer 1 inside wake: taking massive rupture burst!
ex1, ey1 = sim_x + 240, sim_y + 115
d.ellipse([ex1 - 10, ey1 - 10, ex1 + 10, ey1 + 10], fill=(220, 50, 50, 255), outline=(255, 255, 255, 255), width=2)
# Rupture burst effect
d.text((ex1 - 32, ey1 - 28), "RUPTURE BURST!", fill=(255, 60, 90, 255))
d.text((ex1 - 18, ey1 - 16), "-35% HP", fill=(255, 220, 80, 255))

# Swarmer 2 inside wake: suffering Toxin DoT + Contagion Puff!
ex2, ey2 = sim_x + 180, sim_y + 140
d.ellipse([ex2 - 10, ey2 - 10, ex2 + 10, ey2 + 10], fill=(50, 180, 80, 255), outline=(100, 255, 120, 255), width=2)
d.text((ex2 - 34, ey2 + 14), "TOXIN PUFF + DoT", fill=(50, 255, 120, 255))
d.text((ex2 - 20, ey2 + 25), "6s Poison", fill=(160, 255, 180, 255))

# Swarmer 3 entering wake
ex3, ey3 = sim_x + 300, sim_y + 140
d.ellipse([ex3 - 9, ey3 - 9, ex3 + 9, ey3 + 9], fill=(160, 80, 80, 255), outline=(200, 120, 120, 255), width=1)
d.text((ex3 - 15, ey3 + 12), "SWARM", fill=(200, 200, 200, 255))

# Legend
d.rectangle([sim_x + 10, sim_y + sim_h - 26, sim_x + sim_w - 10, sim_y + sim_h - 6], fill=(16, 18, 24, 255))
d.text((sim_x + 18, sim_y + sim_h - 22), "HAZARD WALL: Solid continuous 68-100px arterial hazard path  •  Bleeds & poisons packs in 1.2s", fill=(220, 200, 140, 255))

out_path = ARTIFACT_DIR + "slip_wake_overhaul_showcase.png"
img.save(out_path)
print(f"Showcase saved to {out_path}")
