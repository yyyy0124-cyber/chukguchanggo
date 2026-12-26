#!/usr/bin/env bash
# Run only on a clean Actions checkout. Never publish other changes with a score.
set -euo pipefail
case "${1:-}" in
  backup|standby) export GITHUB_EVENT_NAME="$1" ;;
  *) exit 2 ;;
esac
outputs=(pulse/lineups.json pulse/quality41.json players/overseas.json players/atlas/pool.json pulse/history/absences94.json)
mapfile -t profiles < <(node _editorial/profile133.cjs --paths)
(( ${#profiles[@]} > 0 ))
outputs+=("${profiles[@]}")
git diff --cached --quiet
git diff --quiet HEAD -- "${outputs[@]}"
# Install recovery only after checking for local changes. This covers standby
# and backup, including interruption after adding the first slots to the index.
restore_outputs() {
  git restore --staged --worktree -- "${outputs[@]}"
  python3 -B _editorial/live146.py --restore
}
trap 'if (( $? != 0 )); then restore_outputs; fi' EXIT
trap 'exit 143' TERM
python3 -B _editorial/match_window.py
if git diff --quiet -- pulse/lineups.json; then exit 0; fi
python3 -B _editorial/player_results.py
node _editorial/profile133.cjs
node _editorial/profile133.cjs --check
node _editorial/consistency133.cjs
python3 -B _editorial/check41.py
python3 -B _editorial/guard104.py matches
if [[ "$GITHUB_REF" != refs/heads/main ]]; then exit 0; fi
git add -- "${outputs[@]}"
python3 -B _editorial/live146.py --stage
slots=$(git diff --cached --name-only -- 'pulse/live146/[0-9][0-9].json')
snapshots=()
if [[ -n "$slots" ]]; then mapfile -t snapshots <<< "$slots"; fi
git -c user.name='github-actions[bot]' -c user.email='41898282+github-actions[bot]@users.noreply.github.com' \
  commit --only -m "Refresh open matches ($GITHUB_EVENT_NAME)" -- "${outputs[@]}" "${snapshots[@]}"
# If main advanced, discard the local result and fetch again on the next check.
git push origin HEAD:main
