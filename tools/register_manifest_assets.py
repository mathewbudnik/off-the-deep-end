#!/usr/bin/env python3
"""
tools/register_manifest_assets.py
Registers all Score, Board, Boss Strip, and Daily Rule assets into assets/manifest.json:
A1 (Chain HUD), A2 (Nixie), A3 (Ledger), A4 (Burn), A5 (Board), A6 (Run File), A7 (Boss Strip), A8 (Rules).
"""

import json
import os

PROJECT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
MANIFEST_PATH = os.path.join(PROJECT_DIR, "assets", "manifest.json")

NEW_ASSETS = {
    # A1. Chain HUD
    "ui/hud/chain_gauge.png": {
        "file": "ui/hud/chain_gauge.png",
        "name": "UI: HUD Chain Gauge",
        "frameW": 12,
        "frameH": 22,
        "frames": 6,
        "fps": 6,
        "anchor": [6, 11]
    },
    "ui/hud/chain_surge.png": {
        "file": "ui/hud/chain_surge.png",
        "name": "UI: HUD Chain Surge",
        "frameW": 12,
        "frameH": 22,
        "frames": 4,
        "fps": 12,
        "anchor": [6, 11]
    },
    "ui/hud/chain_crack.png": {
        "file": "ui/hud/chain_crack.png",
        "name": "UI: HUD Chain Crack",
        "frameW": 12,
        "frameH": 22,
        "frames": 5,
        "fps": 10,
        "anchor": [6, 11]
    },
    "ui/hud/chain_timer.png": {
        "file": "ui/hud/chain_timer.png",
        "name": "UI: HUD Chain Timer",
        "frameW": 58,
        "frameH": 4,
        "frames": 1,
        "anchor": [29, 2]
    },

    # A2. Nixie Digits
    "ui/font/nixie.png": {
        "file": "ui/font/nixie.png",
        "name": "UI: Nixie Font Digits",
        "frameW": 14,
        "frameH": 24,
        "frames": 14,
        "fps": 14,
        "anchor": [7, 12]
    },
    "ui/font/nixie_off.png": {
        "file": "ui/font/nixie_off.png",
        "name": "UI: Nixie Font Tube Off",
        "frameW": 14,
        "frameH": 24,
        "frames": 1,
        "anchor": [7, 12]
    },
    "ui/font/nixie_flicker.png": {
        "file": "ui/font/nixie_flicker.png",
        "name": "UI: Nixie Font Flicker",
        "frameW": 14,
        "frameH": 24,
        "frames": 3,
        "fps": 12,
        "anchor": [7, 12]
    },

    # A3. Tally Ledger
    "ui/result/ledger.png": {
        "file": "ui/result/ledger.png",
        "name": "UI: Result Ledger Plate",
        "frameW": 300,
        "frameH": 260,
        "frames": 1,
        "anchor": [150, 130]
    },

    # A4. Burn
    "ui/result/burn.png": {
        "file": "ui/result/burn.png",
        "name": "UI: Result Chemical Fire Burn Loop",
        "frameW": 260,
        "frameH": 60,
        "frames": 6,
        "fps": 10,
        "anchor": [130, 30]
    },
    "ui/result/burn_ignite.png": {
        "file": "ui/result/burn_ignite.png",
        "name": "UI: Result Chemical Fire Ignite Flare",
        "frameW": 260,
        "frameH": 60,
        "frames": 4,
        "fps": 12,
        "anchor": [130, 30]
    },

    # A5. Board pieces
    "ui/board/row.png": {
        "file": "ui/board/row.png",
        "name": "UI: Board Row Plate",
        "frameW": 350,
        "frameH": 44,
        "frames": 1,
        "anchor": [175, 22]
    },
    "ui/board/row_you.png": {
        "file": "ui/board/row_you.png",
        "name": "UI: Board Player Row Plate",
        "frameW": 350,
        "frameH": 44,
        "frames": 1,
        "anchor": [175, 22]
    },
    "ui/board/badge_1.png": {
        "file": "ui/board/badge_1.png",
        "name": "UI: Board Rank 1 Gold Badge",
        "frameW": 36,
        "frameH": 36,
        "frames": 1,
        "anchor": [18, 18]
    },
    "ui/board/badge_2.png": {
        "file": "ui/board/badge_2.png",
        "name": "UI: Board Rank 2 Silver Badge",
        "frameW": 36,
        "frameH": 36,
        "frames": 1,
        "anchor": [18, 18]
    },
    "ui/board/badge_3.png": {
        "file": "ui/board/badge_3.png",
        "name": "UI: Board Rank 3 Copper Badge",
        "frameW": 36,
        "frameH": 36,
        "frames": 1,
        "anchor": [18, 18]
    },
    "ui/board/histogram.png": {
        "file": "ui/board/histogram.png",
        "name": "UI: Board Histogram Screen",
        "frameW": 350,
        "frameH": 90,
        "frames": 1,
        "anchor": [175, 45]
    },
    "ui/board/rival_tag.png": {
        "file": "ui/board/rival_tag.png",
        "name": "UI: Board Rival Tag",
        "frameW": 160,
        "frameH": 24,
        "frames": 1,
        "anchor": [80, 12]
    },
    "ui/board/stat_tab.png": {
        "file": "ui/board/stat_tab.png",
        "name": "UI: Board Stat Tab Off",
        "frameW": 70,
        "frameH": 28,
        "frames": 1,
        "anchor": [35, 14]
    },
    "ui/board/stat_tab_on.png": {
        "file": "ui/board/stat_tab_on.png",
        "name": "UI: Board Stat Tab On",
        "frameW": 70,
        "frameH": 28,
        "frames": 1,
        "anchor": [35, 14]
    },

    # A6. Run File
    "ui/board/run_file.png": {
        "file": "ui/board/run_file.png",
        "name": "UI: Board Specimen Run File",
        "frameW": 360,
        "frameH": 600,
        "frames": 1,
        "anchor": [180, 300]
    },
    "ui/board/run_file_watch.png": {
        "file": "ui/board/run_file_watch.png",
        "name": "UI: Board Watch Button",
        "frameW": 200,
        "frameH": 56,
        "frames": 1,
        "anchor": [100, 28]
    },
    "ui/board/run_file_watch_on.png": {
        "file": "ui/board/run_file_watch_on.png",
        "name": "UI: Board Watch Button Pressed",
        "frameW": 200,
        "frameH": 56,
        "frames": 1,
        "anchor": [100, 28]
    },

    # A7. Boss Strip
    "ui/hud/boss_strip_frame.png": {
        "file": "ui/hud/boss_strip_frame.png",
        "name": "UI: Boss Strip Frame",
        "frameW": 61,
        "frameH": 14,
        "frames": 1,
        "anchor": [30, 7]
    },
    "ui/hud/boss_strip_fill.png": {
        "file": "ui/hud/boss_strip_fill.png",
        "name": "UI: Boss Strip Layer Fill",
        "frameW": 59,
        "frameH": 12,
        "frames": 4,
        "fps": 4,
        "anchor": [0, 0]
    },
    "ui/hud/boss_strip_crack.png": {
        "file": "ui/hud/boss_strip_crack.png",
        "name": "UI: Boss Strip Layer Crack",
        "frameW": 59,
        "frameH": 12,
        "frames": 4,
        "fps": 4,
        "anchor": [0, 0]
    },
    "ui/hud/boss_strip_shatter.png": {
        "file": "ui/hud/boss_strip_shatter.png",
        "name": "UI: Boss Strip Break Shatter",
        "frameW": 61,
        "frameH": 14,
        "frames": 5,
        "fps": 15,
        "anchor": [30, 7]
    },
    "ui/hud/boss_strip_glint.png": {
        "file": "ui/hud/boss_strip_glint.png",
        "name": "UI: Boss Strip Active Glint",
        "frameW": 8,
        "frameH": 12,
        "frames": 1,
        "anchor": [4, 6]
    },

    # A8. Daily Rule Stamps
    "ui/rules/volatile.png": {
        "file": "ui/rules/volatile.png",
        "name": "Rule Stamp: Volatile",
        "frameW": 48,
        "frameH": 48,
        "frames": 1,
        "anchor": [24, 24]
    },
    "ui/rules/swarm.png": {
        "file": "ui/rules/swarm.png",
        "name": "Rule Stamp: Swarm",
        "frameW": 48,
        "frameH": 48,
        "frames": 1,
        "anchor": [24, 24]
    },
    "ui/rules/heavy.png": {
        "file": "ui/rules/heavy.png",
        "name": "Rule Stamp: Heavy",
        "frameW": 48,
        "frameH": 48,
        "frames": 1,
        "anchor": [24, 24]
    },
    "ui/rules/dry.png": {
        "file": "ui/rules/dry.png",
        "name": "Rule Stamp: Dry",
        "frameW": 48,
        "frameH": 48,
        "frames": 1,
        "anchor": [24, 24]
    },
    "ui/rules/overclock.png": {
        "file": "ui/rules/overclock.png",
        "name": "Rule Stamp: Overclock",
        "frameW": 48,
        "frameH": 48,
        "frames": 1,
        "anchor": [24, 24]
    },
    "ui/rules/thin_air.png": {
        "file": "ui/rules/thin_air.png",
        "name": "Rule Stamp: Thin Air",
        "frameW": 48,
        "frameH": 48,
        "frames": 1,
        "anchor": [24, 24]
    },
    "ui/rules/contaminated.png": {
        "file": "ui/rules/contaminated.png",
        "name": "Rule Stamp: Contaminated",
        "frameW": 48,
        "frameH": 48,
        "frames": 1,
        "anchor": [24, 24]
    },
    "ui/rules/long_chain.png": {
        "file": "ui/rules/long_chain.png",
        "name": "Rule Stamp: Long Chain",
        "frameW": 48,
        "frameH": 48,
        "frames": 1,
        "anchor": [24, 24]
    },
    "ui/rules/fragile_chain.png": {
        "file": "ui/rules/fragile_chain.png",
        "name": "Rule Stamp: Fragile Chain",
        "frameW": 48,
        "frameH": 48,
        "frames": 1,
        "anchor": [24, 24]
    },
    "ui/rules/no_rerolls.png": {
        "file": "ui/rules/no_rerolls.png",
        "name": "Rule Stamp: No Rerolls",
        "frameW": 48,
        "frameH": 48,
        "frames": 1,
        "anchor": [24, 24]
    }
}

def main():
    with open(MANIFEST_PATH, "r") as f:
        data = json.load(f)

    # Determine if manifest uses "sprites" dict or root dict
    target = data.get("sprites", data)

    added = 0
    updated = 0
    for key, spec in NEW_ASSETS.items():
        if key in target:
            target[key] = spec
            updated += 1
        else:
            target[key] = spec
            added += 1

    with open(MANIFEST_PATH, "w") as f:
        json.dump(data, f, indent=2)

    print(f"Manifest updated cleanly: {added} added, {updated} updated. Total entries: {len(target)}.")

if __name__ == "__main__":
    main()
