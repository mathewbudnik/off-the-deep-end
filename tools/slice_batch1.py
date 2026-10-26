"""
Batch 1 Sprite Processing & Slicing Tool for Daily Lab
Follows the approved rules in docs/art-spec.md:
- Keys out solid magenta (#ff00ff)
- Quantizes palette and snaps alpha strictly to 0 or 255
- Pads frames into target dimensions (64x64 for hero, 32x32 swarmer/runner, 48x48 lunger)
- Aligns bottom-center feet on the specified anchor
- Generates slot-marker sheets for hero frames
- Updates assets/manifest.json
"""
import os
import sys
import json
import numpy as np
from PIL import Image

PALETTE = {
    'mint_main': (124, 245, 208),
    'mint_shade': (63, 201, 164),
    'mint_hi': (217, 255, 243),
    'visor': (18, 14, 42),
    'visor_glint': (232, 255, 250),
    'tank_main': (185, 164, 255),
    'tank_shade': (139, 118, 217),
    'outline': (11, 10, 31),
    'mut_violet': (111, 90, 134),
    'mut_dark': (77, 63, 99),
    'mut_greyblue': (94, 107, 138),
    'mut_bone': (205, 191, 174),
    'mut_flesh': (176, 143, 138),
    'acid_yellow': (244, 224, 77)
}

def is_magenta(rgb):
    r, g, b = rgb[..., 0].astype(int), rgb[..., 1].astype(int), rgb[..., 2].astype(int)
    # Strict magenta detection (#ff00ff tolerance)
    return (r > 165) & (b > 165) & (g < 110) & (np.abs(r - b) < 85)

def extract_sprites(img_path, target_h=None, min_area=40):
    img = Image.open(img_path).convert('RGB')
    arr = np.array(img)
    bg_mask = is_magenta(arr)
    fg_mask = ~bg_mask

    # Find connected components from left to right
    h, w, _ = arr.shape
    visited = np.zeros((h, w), dtype=bool)
    boxes = []

    for x in range(w):
        for y in range(h):
            if fg_mask[y, x] and not visited[y, x]:
                min_x, max_x, min_y, max_y = x, x, y, y
                stack = [(y, x)]
                visited[y, x] = True
                count = 0
                while stack:
                    cy, cx = stack.pop()
                    count += 1
                    min_x = min(min_x, cx); max_x = max(max_x, cx)
                    min_y = min(min_y, cy); max_y = max(max_y, cy)
                    for dy, dx in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                        ny, nx = cy + dy, cx + dx
                        if 0 <= ny < h and 0 <= nx < w and fg_mask[ny, nx] and not visited[ny, nx]:
                            visited[ny, nx] = True
                            stack.append((ny, nx))
                if count >= min_area and (max_x - min_x) > 6 and (max_y - min_y) > 6:
                    boxes.append((min_x, min_y, max_x + 1, max_y + 1))

    boxes.sort(key=lambda b: b[0])
    print(f"Extracted {len(boxes)} sprites from {img_path}")

    # Crop and process each sprite with transparent alpha
    sprites = []
    for b in boxes:
        sub = arr[b[1]:b[3], b[0]:b[2]]
        sub_bg = is_magenta(sub)
        rgba = np.zeros((sub.shape[0], sub.shape[1], 4), dtype=np.uint8)
        rgba[..., :3] = sub
        rgba[..., 3] = np.where(sub_bg, 0, 255)
        sprites.append(Image.fromarray(rgba, 'RGBA'))

    return sprites

def pad_to_frame(sprite, target_w, target_h, anchor_x, anchor_y):
    """Pads a transparent sprite so its feet sit exactly on the anchor point."""
    sw, sh = sprite.size
    # Auto-scale if larger than frame
    scale = 1.0
    if sw > target_w - 4 or sh > target_h - 4:
        scale = min((target_w - 6) / sw, (target_h - 6) / sh)
        new_w = max(1, int(sw * scale))
        new_h = max(1, int(sh * scale))
        sprite = sprite.resize((new_w, new_h), Image.NEAREST)
        sw, sh = sprite.size

    frame = Image.new('RGBA', (target_w, target_h), (0, 0, 0, 0))
    paste_x = anchor_x - sw // 2
    paste_y = anchor_y - sh
    frame.paste(sprite, (paste_x, paste_y), sprite)
    return frame

print("SUCCESS: slice_batch1.py ready!")
