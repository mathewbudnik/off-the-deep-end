#!/usr/bin/env python3
"""
Autonomous Midnight Build Loop Runner for Into the Deep / Daily Lab.
Waits for the Claude weekly limit reset at 1:00 AM (America/Chicago),
polls until credits are verified active, and runs the 5-task rework roadmap
with Claude Code CLI non-interactively, verifying tests after every step.
"""

import os
import sys
import time
import subprocess
import datetime
from pathlib import Path

# Paths
DAILY_LAB_DIR = Path("/Users/mathewbudnik/Library/Application Support/Claude/scratch-workspaces/0edefd68-116f-4f02-bef2-d9c366ddfdf5/a8dc5f46-e6d2-4022-9f2e-7da5ca701e3f/scratch-2026-10-21-223dc0/daily-lab")
LOG_FILE = DAILY_LAB_DIR / "docs" / "OVERNIGHT-EXECUTION.log"
PID_FILE = DAILY_LAB_DIR / "docs" / "autonomous_runner.pid"
CLAUDE_BIN = Path(os.path.expanduser("~/.local/bin/claude"))

# Node environment setup
NODE_BIN_DIR = os.path.expanduser("~/.nvm/versions/node/v24.14.0/bin")
LOCAL_BIN_DIR = os.path.expanduser("~/.local/bin")
ENV = os.environ.copy()
ENV["PATH"] = f"{NODE_BIN_DIR}:{LOCAL_BIN_DIR}:{ENV.get('PATH', '')}"

def log(msg: str):
    timestamp = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    formatted = f"[{timestamp}] {msg}"
    print(formatted, flush=True)

TASKS = [
    {
        "id": 1,
        "title": "Task 1: Directional Shooting System Rework (src/world.js)",
        "prompt": (
            "Task 1: Directional Shooting System Rework in src/world.js.\n"
            "Read CLAUDE.md and docs/CLAUDE-GAMEPLAY-REWORK-HANDOFF.md Section 3.2.\n"
            "Replace auto-targeting in fireAtTarget and autoFire with Paradigm 2:\n"
            "1. Player dart continuously fires along the diver's swimming heading (world.moveFacing or movement angle).\n"
            "2. Apply smart front-arc magnetism (+/- 25 degrees): if an enemy center is within 25 degrees of the forward travel heading, curve dart velocity toward that enemy.\n"
            "3. If no enemy within the 25-degree forward cone, fire straight forward. Darts never auto-aim behind or sideways away from movement.\n"
            "4. Ensure all unit tests in tests/world.test.js pass (maintain headless test compatibility).\n"
            "5. Run: export PATH=\"$HOME/.nvm/versions/node/v24.14.0/bin:$PATH\" && node --test && node tools/verify_build.mjs\n"
            "6. When green, commit with git: git commit -am \"feat(combat): implement paradigm 2 directional shooting with front-arc magnetism\"\n"
            "7. Append a summary entry to docs/agent-handoff.md."
        )
    },
    {
        "id": 2,
        "title": "Task 2: Eliminate Floating Mutation Dots (src/render/hero.js)",
        "prompt": (
            "Task 2: Eliminate Floating Mutation Dots in src/render/hero.js.\n"
            "Read CLAUDE.md and docs/CLAUDE-GAMEPLAY-REWORK-HANDOFF.md Section 7.2.\n"
            "1. In src/render/hero.js, delete the fallback DOT_COLOUR circle rendering (ctx.arc(p.x + DOT_AT[slot][0], ...)) that renders floating detached dots around the hero.\n"
            "2. Wire suit evolution stages (assets/hero/hero_s0_*, and suit stage evolution assets) and weapon overlay (assets/hero/hero_weapon_dartgun.png, hero_muzzle_spark.png).\n"
            "3. Ensure the protagonist default skin remains strictly the Seafoam Diver (skin = \"diver\").\n"
            "4. Verify with: export PATH=\"$HOME/.nvm/versions/node/v24.14.0/bin:$PATH\" && node --test && node tools/verify_build.mjs\n"
            "5. Commit with git: git commit -am \"refactor(render): eliminate floating mutation dots and wire suit evolution stages\"\n"
            "6. Append a summary entry to docs/agent-handoff.md."
        )
    },
    {
        "id": 3,
        "title": "Task 3: Opening 3-Card Slot-Reel Draft (src/ui/lab.js)",
        "prompt": (
            "Task 3: Opening 3-Card Slot-Reel Draft in src/ui/lab.js.\n"
            "Read CLAUDE.md and docs/CLAUDE-GAMEPLAY-REWORK-HANDOFF.md Section 5.\n"
            "1. Replace the 12-card math store in src/ui/lab.js with the opening 3-card rolling reel.\n"
            "2. Wire rising WebAudio pitch clicks (audio.playReelTick) as cards spin, and sequential lock chimes (audio.playReelLock) as cards lock left-to-right.\n"
            "3. The 3 cards represent Offer A (Primary Element starter), Offer B (Kinetic/Crowd starter), Offer C (Defensive/Mobility starter).\n"
            "4. Tapping a card immediately equips it and transitions straight into Floor 1 (1-tap start).\n"
            "5. Verify with: export PATH=\"$HOME/.nvm/versions/node/v24.14.0/bin:$PATH\" && node --test && node tools/verify_build.mjs\n"
            "6. Commit with git: git commit -am \"feat(ui): implement opening 3-card slot-reel draft with instant launch\"\n"
            "7. Append a summary entry to docs/agent-handoff.md."
        )
    },
    {
        "id": 4,
        "title": "Task 4: Encounter Density & Burst Spawning (src/waves.js, src/world.js)",
        "prompt": (
            "Task 4: Encounter Density & Burst Spawning in src/waves.js and src/world.js.\n"
            "Read CLAUDE.md and docs/CLAUDE-GAMEPLAY-REWORK-HANDOFF.md Section 4 and Section 7.3.\n"
            "1. Eliminate the empty arena feeling: open Floor 1 on frame 0 with an immediate burst pack of 4–5 swarmers rushing from the bulkheads.\n"
            "2. Align collision geometry to Section 4.1 table:\n"
            "   - Player hurtbox: radius 9px (centered at feet), pushbox radius 8px.\n"
            "   - Player dart attack capsule: 18x6px.\n"
            "   - Swarmer hurtbox: 10px, pushbox: 9px.\n"
            "   - Runner hurtbox: 8px, pushbox: 7px.\n"
            "   - Lunger hurtbox: 14px, pushbox: 12px, cone: 26px.\n"
            "3. Verify with: export PATH=\"$HOME/.nvm/versions/node/v24.14.0/bin:$PATH\" && node --test && node tools/verify_build.mjs\n"
            "4. Commit with git: git commit -am \"feat(waves): add burst swarmer pack on floor 1 start and tune hitboxes\"\n"
            "5. Append a summary entry to docs/agent-handoff.md."
        )
    },
    {
        "id": 5,
        "title": "Task 5: Daily Autopsy Screen (src/ui/result.js)",
        "prompt": (
            "Task 5: Daily Autopsy Screen in src/ui/result.js.\n"
            "Read CLAUDE.md and docs/CLAUDE-GAMEPLAY-REWORK-HANDOFF.md Section 1.1 and Section 9.\n"
            "1. In src/ui/result.js, implement the Daily Autopsy Screen on defeat:\n"
            "   - Display classified briefing autopsy: reveals today's boss strain, intended elemental counter, and what the player drafted.\n"
            "2. On run victory, generate the clean spoiler-free emoji share card (INTO THE DEEP #SEED DIVE SOLVED).\n"
            "3. Verify with: export PATH=\"$HOME/.nvm/versions/node/v24.14.0/bin:$PATH\" && node --test && node tools/verify_build.mjs\n"
            "4. Commit with git: git commit -am \"feat(ui): implement daily autopsy screen and spoiler-free share card\"\n"
            "5. Append a summary entry to docs/agent-handoff.md."
        )
    }
]

def check_rate_limit() -> bool:
    """Returns True if rate limited, False if ready to run."""
    try:
        res = subprocess.run(
            [str(CLAUDE_BIN), "-p", "healthcheck"],
            cwd=str(DAILY_LAB_DIR),
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            timeout=30,
            env=ENV
        )
        combined = (res.stdout + res.stderr).lower()
        if "weekly limit" in combined or "rate limit" in combined:
            return True
        return False
    except Exception as e:
        log(f"Probe exception: {e}")
        return True

def run_tests() -> bool:
    """Runs node --test and node tools/verify_build.mjs."""
    try:
        t_res = subprocess.run(["node", "--test"], cwd=str(DAILY_LAB_DIR), env=ENV, capture_output=True, text=True)
        if t_res.returncode != 0:
            log(f"Unit tests failed:\n{t_res.stderr or t_res.stdout}")
            return False
        
        v_res = subprocess.run(["node", "tools/verify_build.mjs"], cwd=str(DAILY_LAB_DIR), env=ENV, capture_output=True, text=True)
        if v_res.returncode != 0:
            log(f"Simulation gate failed:\n{v_res.stderr or v_res.stdout}")
            return False
            
        return True
    except Exception as e:
        log(f"Error executing test harness: {e}")
        return False

def execute_task(task: dict) -> bool:
    log(f"=== Starting {task['title']} ===")
    prompt = task["prompt"]
    
    cmd = [
        str(CLAUDE_BIN),
        "--dangerously-skip-permissions",
        "-p",
        prompt
    ]
    
    log(f"Invoking Claude Code CLI with task prompt...")
    with open(LOG_FILE, "a", encoding="utf-8") as out_f:
        out_f.write(f"\n--- Output from {task['title']} ---\n")
        proc = subprocess.Popen(
            cmd,
            cwd=str(DAILY_LAB_DIR),
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            env=ENV
        )
        for line in proc.stdout:
            out_f.write(line)
            out_f.flush()
        proc.wait()
    
    log(f"Claude process finished with exit code {proc.returncode}")
    
    log("Running verification gates (node --test and verify_build.mjs)...")
    if run_tests():
        log(f"SUCCESS: {task['title']} verified green!")
        return True
    else:
        log(f"WARNING: Verification gate failed after {task['title']}. Running recovery turn...")
        recovery_prompt = (
            f"The previous implementation for {task['title']} failed the verification gate.\n"
            "Please run `node --test` and `node tools/verify_build.mjs` in daily-lab/, identify the regression or failing test, fix it, and verify that all 371+ tests pass and 10/10 simulation runs succeed.\n"
            "Commit the fix cleanly with git when green."
        )
        proc2 = subprocess.run(
            [str(CLAUDE_BIN), "--dangerously-skip-permissions", "-p", recovery_prompt],
            cwd=str(DAILY_LAB_DIR),
            capture_output=True,
            text=True,
            env=ENV
        )
        with open(LOG_FILE, "a", encoding="utf-8") as out_f:
            out_f.write(proc2.stdout + "\n" + proc2.stderr + "\n")
            
        return run_tests()

def main():
    with open(PID_FILE, "w", encoding="utf-8") as f:
        f.write(str(os.getpid()))
    
    log("=======================================================")
    log("  INTO THE DEEP: AUTONOMOUS MIDNIGHT BUILD RUNNER     ")
    log("=======================================================")
    log(f"PID: {os.getpid()} | Target Reset: 1:00 AM CDT")
    
    # Phase 1: Wait until 1:00 AM (America/Chicago)
    # Target timestamp: 1:00:15 AM
    now = datetime.datetime.now()
    target_dt = now.replace(hour=1, minute=0, second=15, microsecond=0)
    if target_dt < now:
        target_dt += datetime.timedelta(days=1)
    
    log(f"Scheduled target time: {target_dt.strftime('%Y-%m-%d %H:%M:%S')}")
    
    while True:
        current = datetime.datetime.now()
        diff = (target_dt - current).total_seconds()
        if diff <= 0:
            break
        
        hours, rem = divmod(diff, 3600)
        minutes, seconds = divmod(rem, 60)
        log(f"Sleeping... {int(hours)}h {int(minutes)}m {int(seconds)}s remaining until 1:00 AM reset.")
        
        # Sleep intervals: 10 mins if > 15m, 1 min if > 2m, 10s otherwise
        if diff > 900:
            time.sleep(600)
        elif diff > 120:
            time.sleep(60)
        else:
            time.sleep(10)
            
    log("Target 1:00 AM reached! Beginning credit reset probe...")
    
    # Phase 2: Probe Claude rate limit until cleared
    probe_count = 0
    while check_rate_limit():
        probe_count += 1
        log(f"Probe #{probe_count}: Rate limit still active. Waiting 30 seconds...")
        time.sleep(30)
        if probe_count > 60: # 30 minutes of probing
            log("WARNING: Rate limit still active after 30 minutes of probing. Retrying every 60s...")
            time.sleep(30)
            
    log("🎉 CREDITS ARE LIVE! Rate limit has reset successfully.")
    log("Starting Autonomous 5-Task Execution Loop now...")
    
    # Phase 3: Execute tasks in sequence
    results = {}
    for task in TASKS:
        success = execute_task(task)
        results[task["title"]] = success
        time.sleep(5)
        
    log("=======================================================")
    log("  OVERNIGHT BUILD LOOP COMPLETE! SUMMARY:             ")
    for title, success in results.items():
        status = "PASSED ✅" if success else "NEEDS REVIEW ⚠️"
        log(f"  - {title}: {status}")
    log("=======================================================")
    
    if os.path.exists(PID_FILE):
        os.remove(PID_FILE)

if __name__ == "__main__":
    main()
