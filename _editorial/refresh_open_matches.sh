#!/usr/bin/env bash
# Run only on a clean Actions checkout. Never publish other changes with a score.
set -euo pipefail
case "${1:-}" in
  backup|standby) export GITHUB_EVENT_NAME="$1" ;;
  partial)
    [[ "${CC_PREVIEW_LIVE:-}" == 1 && "${GITHUB_EVENT_NAME:-}" == backup &&
       "${GITHUB_ACTIONS:-}" == true && "${GITHUB_REF:-}" == refs/heads/main && $# -gt 1 ]] || exit 2
    ;;
  *) exit 2 ;;
esac
outputs=(pulse/lineups.json pulse/quality41.json players/overseas.json players/atlas/pool.json pulse/history/absences94.json)
mapfile -t profiles < <(node _editorial/profile133.cjs --paths)
(( ${#profiles[@]} > 0 ))
outputs+=("${profiles[@]}")
verify_matches() {
  python3 -B _editorial/player_results.py
  node _editorial/profile133.cjs
  # These checks read the completed match and profile files independently.
  # Wait for every result before publishing or restoring the temporary feed.
  local pid failed=0
  local -a checks=()
  node _editorial/profile133.cjs --check & checks+=("$!")
  node _editorial/consistency133.cjs & checks+=("$!")
  python3 -B _editorial/check41.py & checks+=("$!")
  python3 -B _editorial/guard104.py matches & checks+=("$!")
  for pid in "${checks[@]}"; do
    wait "$pid" || failed=1
  done
  return "$failed"
}
if [[ "$1" == partial ]]; then
  shift
  # This runs synchronously inside the collector. Nothing here is staged.
  # Save the prior tick, which can be newer than HEAD on the extra passes.
  saved=$(mktemp)
  tar -cf "$saved" -- "${outputs[@]}"
  trap 'tar -xf "$saved" && rm -f -- "$saved"' EXIT
  export GITHUB_STEP_SUMMARY=''
  cat >pulse/lineups.json
  verify_matches
  timeout 8 python3 -B _editorial/fast147.py --partial "$@"
  exit 0
fi
if [[ "$GITHUB_EVENT_NAME" == backup && "${GITHUB_ACTIONS:-}" == true && "${GITHUB_REF:-}" == refs/heads/main ]]; then
  export CC_PREVIEW_LIVE=1
fi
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
# currently running workers also adopt the extra reads without a restart.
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
  source _editorial/publish166.sh
  git add -- "${outputs[@]}"
  python3 -B _editorial/live146.py --stage
  slots=$(git diff --cached --name-only -- 'pulse/live146/[0-9][0-9].json')
  snapshots=()
  if [[ -n "$slots" ]]; then mapfile -t snapshots <<< "$slots"; fi
  git -c user.name='github-actions[bot]' -c user.email='41898282+github-actions[bot]@users.noreply.github.com' \
    commit --only -m "Refresh open matches ($GITHUB_EVENT_NAME)" -- "${outputs[@]}" "${snapshots[@]}"
  # On overlapping output, poll the newer base. During play use the next
  # 10-second read rather than restarting the entire collection window.
  pass=${CC_MATCH_RETRY166:-1}
  rc=0
  rebuild166 "$GITHUB_EVENT_NAME" "$pass" _editorial pulse players teams/data41 watch/listings.json || rc=$?
  if (( rc == 4 )); then
    if [[ "$mode" != playing ]]; then
      export CC_MATCH_RETRY166=$((pass + 1))
      exec bash _editorial/refresh_open_matches.sh "$GITHUB_EVENT_NAME"
    fi
  elif (( rc != 0 )); then
    exit 1
  fi
fi

# Give a new sparse checkout time to cache the ring before kickoff. Never
# delay a live publish, or turn a cache miss into a failed schedule refresh.
if [[ "$mode" == idle && "${CC_PREVIEW_LIVE:-}" == 1 ]] && (( SECONDS < start+40 )); then
  timeout 12 python3 -B _editorial/fast147.py --warm || echo '::warning::Live cache warm-up skipped.'
fi
if [[ "$mode" != playing ]]; then exit 0; fi

# Keep each 10s deadline relative to the minute start. Fetch the current
# main once before the extra reads, then carry forward the last verified
# response for clock, score corrections, retries and half-time transitions.
if (( SECONDS < start+8 )); then sleep "$((start+8-SECONDS))"; fi
git fetch --no-tags --depth=1 origin main
git checkout --detach FETCH_HEAD
git diff --cached --quiet
git diff --quiet HEAD -- "${outputs[@]}"
# Only the regular pass stages files on main. Restore on success or failure.
trap restore_outputs EXIT
export GITHUB_STEP_SUMMARY=''
for offset in 10 20 30 40 50; do
  due=$((start+offset))
  if (( SECONDS < due )); then sleep "$((due-SECONDS))"; fi
  # Never catch up by sending a burst of requests after a slow response.
  if (( SECONDS > due+2 )); then continue; fi
  before=$(git hash-object pulse/lineups.json)
  python3 -B _editorial/match_window.py --midpoint
  after=$(git hash-object pulse/lineups.json)
  if [[ "$before" != "$after" ]]; then
    verify_matches
    publish_fast
  fi
  # No extra requests during a break, even if play stopped mid-loop.
  if [[ "$(python3 -B _editorial/match_window.py --mode)" != playing ]]; then break; fi
done
