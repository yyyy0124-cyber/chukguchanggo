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
# The Actions worker pulls main every minute. Keep that outer interval so
# currently running workers also adopt the extra read without a restart.
verify_matches() {
  python3 -B _editorial/player_results.py
  node _editorial/profile133.cjs
  node _editorial/profile133.cjs --check
  node _editorial/consistency133.cjs
  python3 -B _editorial/check41.py
  python3 -B _editorial/guard104.py matches
}
publish_fast() {
  if ! timeout 12 python3 -B _editorial/fast147.py; then
    echo '::warning::Live snapshot unavailable. The primary feed remains active.'
  fi
}
start=$SECONDS
python3 -B _editorial/match_window.py
changed=0
if ! git diff --quiet -- pulse/lineups.json; then
  verify_matches
  changed=1
fi
if [[ "$GITHUB_REF" != refs/heads/main ]]; then exit 0; fi

# Send the checked public rows first. The general site commit and its push
# must not stand between a verified observation and the live scoreboard.
mode=idle
if [[ "$GITHUB_EVENT_NAME" == backup && "${GITHUB_ACTIONS:-}" == true ]]; then
  mode=$(python3 -B _editorial/match_window.py --mode)
  if [[ "$mode" != idle ]]; then publish_fast; fi
fi
if (( changed )); then
  git add -- "${outputs[@]}"
  python3 -B _editorial/live146.py --stage
  slots=$(git diff --cached --name-only -- 'pulse/live146/[0-9][0-9].json')
  snapshots=()
  if [[ -n "$slots" ]]; then mapfile -t snapshots <<< "$slots"; fi
  git -c user.name='github-actions[bot]' -c user.email='41898282+github-actions[bot]@users.noreply.github.com' \
    commit --only -m "Refresh open matches ($GITHUB_EVENT_NAME)" -- "${outputs[@]}" "${snapshots[@]}"
  # If main advanced, discard the local result and fetch again on the next check.
  git push origin HEAD:main
fi

if [[ "$mode" != playing ]]; then exit 0; fi

# Refresh before the midpoint to honor any newer regular or standby update.
# Skip an overrun instead of bunching two provider requests together.
if (( SECONDS < start+28 )); then sleep "$((start+28-SECONDS))"; fi
if (( SECONDS > start+35 )); then exit 0; fi
git fetch --no-tags --depth=1 origin main
git checkout --detach FETCH_HEAD
git diff --cached --quiet
git diff --quiet HEAD -- "${outputs[@]}"
if (( SECONDS < start+30 )); then sleep "$((start+30-SECONDS))"; fi
if (( SECONDS > start+35 )); then exit 0; fi
# The extra result must never be staged on main, including on timeout.
trap restore_outputs EXIT
export GITHUB_STEP_SUMMARY=''
python3 -B _editorial/match_window.py --midpoint
if ! git diff --quiet -- pulse/lineups.json; then
  verify_matches
  publish_fast
fi
