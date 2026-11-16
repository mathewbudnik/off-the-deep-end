#!/usr/bin/env python3
"""
deploy_new_cyberpunk_shotgun.py
Deploys the redesigned Cyberpunk Trench Shotgun sprite to assets/hero/hero_weapon_trench_shotgun.png
and synchronizes manifest.json and src/shots.js anchors and muzzle tips.

Options:
  --option a   (Classic Cyberpunk Trench Gun: 56x16, sweeping composite stock, full heat shield)
  --option b   (Heavy Cyberpunk Breacher: 56x22, tactical pistol grip, side-saddle shells, breacher muzzle)
"""

import os
import sys
import json
import re
from PIL import Image

REPO_ROOT = "/Users/mathewbudnik/daily-lab"
ARTIFACT_DIR = "/Users/mathewbudnik/.gemini/antigravity/brain/bf4574fb-efe4-46e7-bc0a-416eb8c04074"

TARGET_PNG = os.path.join(REPO_ROOT, "assets", "hero", "hero_weapon_trench_shotgun.png")
MANIFEST_PATH = os.path.join(REPO_ROOT, "assets", "manifest.json")
SHOTS_PATH = os.path.join(REPO_ROOT, "src", "shots.js")

CONFIGS = {
    "a": {
        "src": os.path.join(ARTIFACT_DIR, "shotgun_candidate1_56px.png"),
        "name": "Weapon: Cyberpunk Trench Shotgun (Classic)",
        "anchor": [20, 10],
        "tip": [54, 10],
        "span": 34
    },
    "b": {
        "src": os.path.join(ARTIFACT_DIR, "shotgun_candidate2_56px.png"),
        "name": "Weapon: Cyberpunk Trench Breacher Shotgun",
        "anchor": [18, 14],
        "tip": [55, 5],
        "span": 34
    }
}

def deploy(choice="b"):
    choice = choice.lower().strip()
    if choice not in CONFIGS:
        choice = "b"
    cfg = CONFIGS[choice]
    
    # 1. Copy sprite
    im = Image.open(cfg["src"])
    im.save(TARGET_PNG)
    w, h = im.size
    print(f"Deployed Option {choice.upper()} to {TARGET_PNG} ({w}x{h})")
    
    # 2. Update manifest.json
    with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
        manifest = json.load(f)
    
    sprites = manifest.setdefault("sprites", {})
    sprites["hero/hero_weapon_trench_shotgun.png"] = {
        "file": "hero/hero_weapon_trench_shotgun.png",
        "name": cfg["name"],
        "frameW": w,
        "frameH": h,
        "frames": 1,
        "anchor": cfg["anchor"]
    }
    
    with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
    print(f"Updated {MANIFEST_PATH}: frameW={w}, frameH={h}, anchor={cfg['anchor']}")
    
    # 3. Update src/shots.js tip and span if needed
    with open(SHOTS_PATH, "r", encoding="utf-8") as f:
        shots_src = f.read()
        
    old_pattern = r'gun:\s*\{\s*sprite:\s*"hero/hero_weapon_trench_shotgun",\s*tip:\s*\[\d+,\s*\d+\],\s*span:\s*\d+\s*\}'
    new_gun_spec = f'gun: {{ sprite: "hero/hero_weapon_trench_shotgun", tip: {cfg["tip"]}, span: {cfg["span"]} }}'
    shots_updated = re.sub(old_pattern, new_gun_spec, shots_src)
    
    with open(SHOTS_PATH, "w", encoding="utf-8") as f:
        f.write(shots_updated)
    print(f"Updated {SHOTS_PATH}: {new_gun_spec}")

if __name__ == "__main__":
    choice = "b"
    for arg in sys.argv[1:]:
        if arg.lower() in ("a", "opt-a", "--option-a", "-a"):
            choice = "a"
        elif arg.lower() in ("b", "opt-b", "--option-b", "-b"):
            choice = "b"
    deploy(choice)
