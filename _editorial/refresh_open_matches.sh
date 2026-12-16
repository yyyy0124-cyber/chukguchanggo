#!/usr/bin/env bash
# Run only on a clean Actions checkout. Never publish other changes with a score.
set -euo pipefail
case "${1:-}" in
  backup|standby) export GITHUB_EVENT_NAME="$1" ;;
  *) exit 2 ;;
esac
git diff --quiet HEAD -- pulse/lineups.json pulse/quality41.json
python3 -B _editorial/match_window.py
if git diff --quiet -- pulse/lineups.json; then exit 0; fi
python3 -B _editorial/check41.py
if [[ "$GITHUB_REF" != refs/heads/main ]]; then exit 0; fi
git -c user.name='github-actions[bot]' -c user.email='41898282+github-actions[bot]@users.noreply.github.com' \
  commit --only -m "Refresh open matches ($GITHUB_EVENT_NAME)" -- pulse/lineups.json pulse/quality41.json
# If main advanced, discard the local result and fetch again on the next check.
git push origin HEAD:main
