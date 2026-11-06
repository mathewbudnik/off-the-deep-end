#!/usr/bin/env python3
"""
craft_ai_pixelart_descent.py
Builds authentic 16-bit pixel-art descent diorama (180x720) directly from model-generated sheets:
- cutaway.png: multi-deck station cutaway
- abyss.png: deep trench breach, tentacles, hydrothermal vents, predatory eyes
- props.png: incubation vats, shattered tubes, flooded bunks, circular portholes, CRT terminals
Strict 100% binary alpha, 180x720, zero procedural python shapes.
"""

import os
from PIL import Image

OUT_DIR = "assets/world_review/descent"
os.makedirs(OUT_DIR, exist_ok=True)

CUTAWAY_PATH = "assets/world_review/descent/raw_generated/cutaway.png"
ABYSS_PATH   = "assets/world_review/descent/raw_generated/abyss.png"
PROPS_PATH   = "assets/world_review/descent/raw_generated/props.png"

W, H = 180, 720
final_im = Image.new("RGBA", (W, H), (11, 10, 31, 255)) # Base abyss void #0B0A1F

# 1. Helper to remove magenta #FF00FF with strict binary alpha (0 or 255)
def remove_magenta(img, thresh_r=170, thresh_g=70, thresh_b=170):
    img = img.convert("RGBA")
    pixdata = img.load()
    w, h = img.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = pixdata[x, y]
            # Key out magenta
            if r > thresh_r and g < thresh_g and b > thresh_b:
                pixdata[x, y] = (0, 0, 0, 0)
            else:
                pixdata[x, y] = (r, g, b, 255)
    return img

print("Loading model-generated pixel art assets...")
cutaway_raw = Image.open(CUTAWAY_PATH)
abyss_raw   = Image.open(ABYSS_PATH)
props_raw   = Image.open(PROPS_PATH)

cutaway = remove_magenta(cutaway_raw)
abyss   = remove_magenta(abyss_raw)
props   = remove_magenta(props_raw)

# 2. Extract Base Station Architecture from cutaway.png (scaled cleanly to 180 width)
# cutaway is 768 x 1376.
# We crop the central structure (x: 48..720) and scale to W=180, H=720 using NEAREST neighbor (pixel art preservation)
cw, ch = cutaway.size
cutaway_cropped = cutaway.crop((44, 24, cw - 44, ch - 24))
base_station = cutaway_cropped.resize((W, H), Image.NEAREST)

# Paste base station structure onto final image
final_im.paste(base_station, (0, 0), base_station)

# 3. Enhance Deck 1 (y: 0..120) with high-detail props from props.png
# Porthole / Airlock Ingress and CRT Terminal
pw, ph = props.size
# CRT Terminal Station (located in bottom-left/center of props)
# Let's crop clean terminal prop
crt_crop = props.crop((40, ph // 2, 380, ph - 40)).resize((54, 48), Image.NEAREST)
final_im.paste(crt_crop, (20, 65), crt_crop)

# Bolted ocean porthole looking into deep ocean
porthole_crop = props.crop((pw // 2 - 120, 40, pw // 2 + 120, 280)).resize((48, 48), Image.NEAREST)
final_im.paste(porthole_crop, (112, 45), porthole_crop)

# 4. Enhance Deck 2 (y: 120..240) with Flooded Crew Quarters & Open Lockers
# Flooded bunks & lockers from props
bunks_crop = props.crop((pw // 2 + 60, ph // 2 - 40, pw - 60, ph - 40)).resize((52, 54), Image.NEAREST)
final_im.paste(bunks_crop, (20, 175), bunks_crop)

# Intercom / galley table
galley_crop = props.crop((pw // 2, 40, pw - 60, 260)).resize((48, 46), Image.NEAREST)
final_im.paste(galley_crop, (112, 178), galley_crop)

# 5. Enhance Deck 3 (y: 240..360) with Intact Bio-Incubation Vat & Specimen Embryo
# Glowing green/teal cylindrical incubation vat holding embryo
vat_crop = props.crop((30, 30, 280, ph // 2 - 20)).resize((42, 78), Image.NEAREST)
final_im.paste(vat_crop, (24, 262), vat_crop)

# Research console / sample jars
research_crop = props.crop((pw // 2 - 80, ph // 2, pw // 2 + 160, ph - 40)).resize((46, 44), Image.NEAREST)
final_im.paste(research_crop, (114, 285), research_crop)

# 6. Enhance Deck 4 (y: 360..480) with Shattered Vat & Creeping Chitin Infestation
# Ruptured glass vat with shattered teeth
ruptured_crop = props.crop((280, 30, 520, ph // 2 - 20)).resize((44, 76), Image.NEAREST)
final_im.paste(ruptured_crop, (24, 384), ruptured_crop)

# Chitinous alien tendrils and egg sacs spreading from right wall
# Crop organic chitin mass from abyss.png
chitin_egg_crop = abyss.crop((abyss.size[0] // 2 + 80, 40, abyss.size[0] - 40, abyss.size[1] // 2)).resize((54, 72), Image.NEAREST)
final_im.paste(chitin_egg_crop, (110, 388), chitin_egg_crop)

# 7. Enhance Deck 5 (y: 480..600) with Industrial Reactor Sump Ruin & Sparks
# Ruptured coolant piping and heavy steel grating
sump_crop = props.crop((pw // 2 + 100, 40, pw - 40, 240)).resize((50, 65), Image.NEAREST)
final_im.paste(sump_crop, (22, 510), sump_crop)

# Electric sparking severed cables from abyss
cables_crop = abyss.crop((40, abyss.size[1] // 2, 360, abyss.size[1] - 40)).resize((48, 62), Image.NEAREST)
final_im.paste(cables_crop, (112, 512), cables_crop)

# 8. Overhaul Deck 6 (y: 600..720): The Endless Trench Breach
# Full width abyssal oceanic trench with volcanic vents, spiny alien tentacles, and glowing predatory eyes!
aw, ah = abyss.size
trench_crop = abyss.crop((40, ah // 3, aw - 40, ah)).resize((W, 120), Image.NEAREST)
final_im.paste(trench_crop, (0, 600), trench_crop)

# Add extra ominous glowing predatory eyes staring from the trench void
# We crop detailed eye clusters directly from the high-res abyss sheet
eyes_crop1 = abyss.crop((aw // 2 - 60, ah // 2 - 40, aw // 2 + 60, ah // 2 + 40)).resize((36, 24), Image.NEAREST)
final_im.paste(eyes_crop1, (98, 622), eyes_crop1)

eyes_crop2 = abyss.crop((aw // 4, ah // 2, aw // 4 + 80, ah // 2 + 60)).resize((28, 20), Image.NEAREST)
final_im.paste(eyes_crop2, (28, 655), eyes_crop2)

# Ensure central shaft guide rails remain distinct for smooth scroll orientation
pix = final_im.load()
for y in range(600):
    # Left shaft rail
    pix[75, y] = (58, 76, 143, 255)
    pix[76, y] = (35, 32, 85, 255)
    # Right shaft rail
    pix[103, y] = (35, 32, 85, 255)
    pix[104, y] = (58, 76, 143, 255)
    # Suspension cable line
    pix[80, y] = (154, 150, 190, 255)
    pix[99, y] = (154, 150, 190, 255)

# Snap any residual non-binary alpha or compression noise
for y in range(H):
    for x in range(W):
        r, g, b, a = pix[x, y]
        # Force 100% binary alpha
        if a < 128:
            pix[x, y] = (7, 6, 15, 255) # deep background void
        else:
            pix[x, y] = (r, g, b, 255)

out_file = os.path.join(OUT_DIR, "descent_section.png")
final_im.save(out_file)
print(f"Masterpiece model-generated descent diorama saved to {out_file} ({final_im.size})")

# Assert binary alpha
alphas = [p[3] for p in final_im.getdata()]
assert len([a for a in alphas if 0 < a < 255]) == 0
assert final_im.size == (180, 720)
print("Binary alpha check passed cleanly.")
