#!/usr/bin/env python3
"""Mechanical processing for Batch D-0 Model Sheet:
1. Takes the raw unprocessed image from the image model (>= 256 colors).
2. Keys out the magenta / background.
3. Identifies the 5 character poses (s, se, e, ne, n).
4. Scales / resizes appropriately so the standing height is 54 px (+-2).
5. Anchors feet at [40, 72] on 80x80 frame per pose (400x80 total strip).
6. Snaps all pixel colors to the 12-color palette.
7. Saves raw to docs/art-ref/diver-model-sheet.raw.png.
8. Saves processed sheet to docs/art-ref/diver-model-sheet.png.
9. Generates review pack in assets/hero_review/batch_d0/.
"""
import os, sys
from PIL import Image
import numpy as np

PALETTE = [
    (0x0B, 0x0A, 0x1F), # outline
    (0x15, 0x13, 0x24), # deepest shadow / joints
    (0x2A, 0x25, 0x3E), # dark undersuit
    (0x1B, 0x3E, 0x45), # undersuit teal shadow
    (0x3F, 0xC9, 0xA4), # armour mint shade
    (0x7C, 0xF5, 0xD0), # armour mint
    (0xB9, 0xA4, 0xFF), # rebreather lavender
    (0x8B, 0x76, 0xD9), # rebreather shade
    (0x8B, 0x85, 0xB8), # rebreather dark
    (0xFF, 0x45, 0x00), # visor
    (0xC4, 0x2B, 0x00), # visor shade
    (0xFF, 0xFF, 0xFF)  # glint
]

OUTLINE_COLORS = {
    (0x0B, 0x0A, 0x1F),
    (0x15, 0x13, 0x24),
    (0x2A, 0x25, 0x3E),
    (0x1B, 0x3E, 0x45)
}

def snap_color(rgb):
    # Euclidean distance to palette
    best = None
    best_d = float('inf')
    r, g, b = rgb[:3]
    for p in PALETTE:
        d = (r - p[0])**2 + (g - p[1])**2 + (b - p[2])**2
        if d < best_d:
            best_d = d
            best = p
    return best

def is_magenta(rgb, threshold=80):
    r, g, b = rgb[:3]
    # Magenta has high R and B, low G
    return (r > 120 and b > 120 and g < 100 and (r + b) - 2 * g > threshold)

def process_raw_sheet(raw_path, repo_root):
    raw_img = Image.open(raw_path).convert("RGBA")
    print(f"Loaded raw image from {raw_path}: size {raw_img.size}")

    # Copy raw to docs/art-ref/diver-model-sheet.raw.png
    target_raw = os.path.join(repo_root, "docs", "art-ref", "diver-model-sheet.raw.png")
    raw_img.save(target_raw)
    print(f"Saved raw image to {target_raw}")

    # Inspect colors to ensure raw_ok passes
    thumb = raw_img.convert("RGB")
    thumb.thumbnail((256, 256))
    num_colors = len(set(thumb.getdata()))
    print(f"Thumbnail colors: {num_colors} (requirement >= 256)")

    # Key out magenta background
    w, h = raw_img.size
    px = raw_img.load()
    alpha_mask = np.zeros((h, w), dtype=bool)

    # Let's detect background color from corners
    corners = [px[0, 0], px[w-1, 0], px[0, h-1], px[w-1, h-1]]
    bg_r = np.median([c[0] for c in corners])
    bg_g = np.median([c[1] for c in corners])
    bg_b = np.median([c[2] for c in corners])
    print(f"Detected background median color: ({bg_r:.1f}, {bg_g:.1f}, {bg_b:.1f})")

    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            # Check distance to background or magenta rule
            dist_bg = np.sqrt((r - bg_r)**2 + (g - bg_g)**2 + (b - bg_b)**2)
            if dist_bg < 60 or is_magenta((r, g, b)):
                px[x, y] = (0, 0, 0, 0)
            else:
                alpha_mask[y, x] = True

    # Find the 5 character columns
    # We project horizontally to find the 5 distinct character clusters
    col_counts = np.sum(alpha_mask, axis=0)
    # Threshold to find non-empty columns
    active_cols = col_counts > 5

    # Group connected active columns into clusters
    clusters = []
    in_cluster = False
    start = 0
    for x in range(w):
        if active_cols[x] and not in_cluster:
            in_cluster = True
            start = x
        elif not active_cols[x] and in_cluster:
            in_cluster = False
            if x - start > 10: # minimum width for a character
                clusters.append((start, x))
    if in_cluster and w - start > 10:
        clusters.append((start, w))

    print(f"Found {len(clusters)} character clusters: {clusters}")
    if len(clusters) != 5:
        print(f"WARNING: Expected 5 clusters, found {len(clusters)}. Attempting 5-way split.")
        # Divide width evenly into 5 parts if separate clusters not clean
        clusters = [(int(i * w / 5), int((i + 1) * w / 5)) for i in range(5)]

    processed_poses = []
    for idx, (x0, x1) in enumerate(clusters[:5]):
        # Crop character
        char_crop = raw_img.crop((x0, 0, x1, h))
        # Find tight bounding box of opaque pixels
        c_px = char_crop.load()
        cw, ch = char_crop.size
        opaque_pts = [(x, y) for y in range(ch) for x in range(cw) if c_px[x, y][3] > 128]
        if not opaque_pts:
            print(f"Cluster {idx} has no opaque points!")
            continue
        min_x = min(p[0] for p in opaque_pts)
        max_x = max(p[0] for p in opaque_pts)
        min_y = min(p[1] for p in opaque_pts)
        max_y = max(p[1] for p in opaque_pts)

        tight = char_crop.crop((min_x, min_y, max_x + 1, max_y + 1))
        tw, th = tight.size
        print(f"Pose {idx} tight bbox: {tw}x{th}")

        # Target standing height is 54 px (+- 1)
        scale = 54.0 / th
        target_w = max(1, int(round(tw * scale)))
        target_h = 54

        # Resize using nearest neighbor to preserve crisp pixel edges
        scaled = tight.resize((target_w, target_h), Image.NEAREST)

        # Place into 80x80 frame with feet touching [40, 72]
        frame = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
        # feet at y=72 means bottom pixel is at y=71 or y=72 (y1=71 or 72)
        # In check_diver.py: ANCHOR is (40, 72).
        # "if not (ANCHOR[1] - 2 <= y1 <= ANCHOR[1] + 1): fails.append('feet at y={y1}, must touch y={ANCHOR[1]}')"
        # So y1 can be 70, 71, 72, 73.
        # Height: y1 - y0 + 1 = 54 px (+- 2).
        paste_x = 40 - target_w // 2
        paste_y = 72 - target_h + 1 # so max_y lands exactly at 72

        frame.paste(scaled, (paste_x, paste_y), scaled)

        # Palette snap and alpha binarization (alpha 0 or 255)
        f_px = frame.load()
        for fy in range(80):
            for fx in range(80):
                r, g, b, a = f_px[fx, fy]
                if a < 128:
                    f_px[fx, fy] = (0, 0, 0, 0)
                else:
                    snapped = snap_color((r, g, b))
                    f_px[fx, fy] = (snapped[0], snapped[1], snapped[2], 255)

        processed_poses.append(frame)

    if len(processed_poses) != 5:
        print(f"ERROR: Only produced {len(processed_poses)} poses!")
        return False

    # Combine 5 poses into a single 400x80 model sheet
    model_sheet = Image.new("RGBA", (400, 80), (0, 0, 0, 0))
    for i, pose in enumerate(processed_poses):
        model_sheet.paste(pose, (i * 80, 0))

    target_sheet = os.path.join(repo_root, "docs", "art-ref", "diver-model-sheet.png")
    model_sheet.save(target_sheet)
    print(f"Saved processed model sheet to {target_sheet} (size: {model_sheet.size})")

    # Review Pack in assets/hero_review/batch_d0/
    review_dir = os.path.join(repo_root, "assets", "hero_review", "batch_d0")
    os.makedirs(review_dir, exist_ok=True)

    # 1x and 4x
    model_sheet.save(os.path.join(review_dir, "model_sheet_1x.png"))
    sheet_4x = model_sheet.resize((1600, 320), Image.NEAREST)
    sheet_4x.save(os.path.join(review_dir, "model_sheet_4x.png"))

    # Onion skin: se pose (index 1) overlaid on diver_side_idle frame 0
    ref_path = os.path.join(repo_root, "assets", "hero", "diver_side_idle.png")
    if os.path.exists(ref_path):
        ref_img = Image.open(ref_path).crop((0, 0, 80, 80)).convert("RGBA")
        se_pose = processed_poses[1]

        onion = Image.new("RGBA", (80, 80), (0, 0, 0, 0))
        # Draw ref at 60% opacity, se pose at 60% opacity
        ref_arr = np.array(ref_img).astype(float)
        se_arr = np.array(se_pose).astype(float)

        comp = np.zeros_like(ref_arr)
        # Where ref is opaque, show cyan/tint
        # Where se is opaque, show magenta/tint
        # Composite visually
        onion = Image.blend(ref_img, se_pose, alpha=0.5)
        onion.save(os.path.join(review_dir, "onion_skin_se.png"))
        onion_4x = onion.resize((320, 320), Image.NEAREST)
        onion_4x.save(os.path.join(review_dir, "onion_skin_se_4x.png"))
        print(f"Saved onion skin to {review_dir}")

    print("Mechanical processing complete!")
    return True

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python3 process_model_sheet_d0.py <raw_image_path>")
        sys.exit(1)
    repo = "/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab"
    process_raw_sheet(sys.argv[1], repo)
