#!/usr/bin/env python3
import os
from PIL import Image, ImageDraw

RAW_PATH = "assets/world_review/raw_breach_sheet.jpg"
im = Image.open(RAW_PATH).convert("RGB")

cols = [(25, 338), (361, 677), (699, 1015), (1037, 1351)]

def is_mag(r, g, b):
    return (r > 160 and b > 160 and g < 110) or (r > 190 and b > 190 and g < 140)

def snap_palette(r, g, b, a):
    if a < 128:
        return (0, 0, 0, 0)
    # Dark void inside breach (#07060F)
    if r < 24 and g < 24 and b < 32:
        return (7, 6, 15, 255)
    # Torn metal lips / rim highlight (#3A4C8F)
    if (b > 115 and b > r * 1.3 and b > g * 1.1) or (r < 75 and g < 100 and b > 130):
        return (58, 76, 143, 255)
    # Exposed pipe ends / conduits (#4D3F63)
    if (r > 60 and b > 80 and g < 75) or (r > 70 and g < 80 and b > 70):
        return (77, 63, 99, 255)
    # Rivet / seam highlight (#9A96BE)
    if r > 110 and g > 110 and b > 140:
        return (154, 150, 190, 255)
    # Wall plates (#2F2B6B and #232055)
    lum = 0.299 * r + 0.587 * g + 0.114 * b
    if lum > 65:
        return (47, 43, 107, 255) # #2F2B6B
    else:
        return (35, 32, 85, 255)  # #232055

print("Test script ready.")
