#!/usr/bin/env python3
import os
from PIL import Image

p1 = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/wall_pieces_nursery_a_sheet_1793851726744.jpg"
p3 = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074/wall_pieces_nursery_a_sheet_v3_1793851795693.jpg"

im1 = Image.open(p1)
im3 = Image.open(p3)

os.makedirs("assets/world_review/d3_comp", exist_ok=True)
# Save Sheet 1 units
im1.crop((54, 226, 347, 547)).save("assets/world_review/d3_comp/s1_u0.png")
im1.crop((367, 226, 651, 547)).save("assets/world_review/d3_comp/s1_u1.png")
im1.crop((670, 226, 964, 547)).save("assets/world_review/d3_comp/s1_u2.png")
im1.crop((986, 226, 1353, 547)).save("assets/world_review/d3_comp/s1_u3.png")

# Save Sheet 3 units
im3.crop((26, 226, 321, 547)).save("assets/world_review/d3_comp/s3_u0.png")
im3.crop((344, 226, 642, 547)).save("assets/world_review/d3_comp/s3_u1.png")
im3.crop((660, 226, 946, 547)).save("assets/world_review/d3_comp/s3_u2.png")
im3.crop((963, 226, 1350, 547)).save("assets/world_review/d3_comp/s3_u3.png")

print("Saved comparisons.")
