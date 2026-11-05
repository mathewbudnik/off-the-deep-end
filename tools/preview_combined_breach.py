#!/usr/bin/env python3
import os
from PIL import Image, ImageDraw

BREACH_PATH = "assets/hope/breach_top.png"
WATERFALL_PATH = "assets/world_review/waterfall_strip_test.png"

breach_img = Image.open(BREACH_PATH)
waterfall_img = Image.open(WATERFALL_PATH)

# Breach frame 3 (open hole): x=96*3..96*4, y=0..48
f3_breach = breach_img.crop((96 * 3, 0, 96 * 4, 48))

# Compose on arena deck tile background
# Arena deck: 120 x 100 px
deck = Image.new("RGBA", (140, 110), (35, 32, 85, 255))
d_draw = ImageDraw.Draw(deck)
for x in range(0, 140, 32):
    d_draw.line([(x, 0), (x, 110)], fill=(47, 43, 107), width=1)
for y in range(0, 110, 32):
    d_draw.line([(0, y), (140, y)], fill=(47, 43, 107), width=1)

# In drawBreach:
# x_pos = 70 (center of deck)
# y_pos = 10 (wall line)
# breach anchor is [48, 4] -> drawn at x_pos - 48 = 22, y_pos - 4 = 6
# waterfall anchor is [24, 0] -> drawn at x_pos - 24 = 46, y_pos - 0 = 10

composite_frames = []
for wf_i in range(6):
    frame = deck.copy()
    # 1. Breach hole
    frame.paste(f3_breach, (22, 6), f3_breach)
    # 2. Waterfall frame
    wf = waterfall_img.crop((wf_i * 48, 0, (wf_i + 1) * 48, 80))
    frame.paste(wf, (46, 10), wf)
    composite_frames.append(frame)

# Save side-by-side composite
comp_sheet = Image.new("RGBA", (140 * 6, 110), (15, 14, 38, 255))
for i, cf in enumerate(composite_frames):
    comp_sheet.paste(cf, (i * 140, 0))

comp_sheet.save("assets/world_review/breach_waterfall_in_game_composite.png")
# Also 2x scale
comp_2x = comp_sheet.resize((comp_sheet.width * 2, comp_sheet.height * 2), Image.NEAREST)
comp_2x.save("assets/world_review/breach_waterfall_in_game_composite_2x.png")

# Also save animated GIF for dynamic review!
composite_frames_2x = [f.resize((f.width * 2, f.height * 2), Image.NEAREST) for f in composite_frames]
composite_frames_2x[0].save(
    "assets/world_review/breach_waterfall_preview.gif",
    save_all=True,
    append_images=composite_frames_2x[1:],
    duration=100, # 10 fps
    loop=0
)

print("Saved combined in-game composite previews & animated GIF.")
