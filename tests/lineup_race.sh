#!/usr/bin/env bash
# Replay the Dec 19 collector/backup race with the shared disposable repo.
set -euo pipefail
exec python3 -B "$(dirname "$0")/publish166_test.py" Race.test_lineup_race
