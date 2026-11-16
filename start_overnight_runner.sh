#!/bin/bash
# Starts the Autonomous Midnight Build Runner in the background with caffeinate to prevent Mac sleep.

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LOG_FILE="$SCRIPT_DIR/docs/OVERNIGHT-EXECUTION.log"

echo "Starting Autonomous Midnight Build Runner..."
echo "Preventing system sleep with caffeinate..."
echo "Logs will be written to: $LOG_FILE"

nohup /usr/bin/caffeinate -dimsu /usr/bin/python3 "$SCRIPT_DIR/tools/autonomous_midnight_runner.py" >> "$LOG_FILE" 2>&1 &
RUNNER_PID=$!

echo "Runner started in background with PID: $RUNNER_PID"
echo "You can safely go to sleep! In 3 hours (1:00 AM CDT), Claude will wake up and build all 5 tasks."
