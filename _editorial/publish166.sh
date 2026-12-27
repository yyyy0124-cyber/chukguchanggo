#!/usr/bin/env bash
# Sourced on an Actions checkout after committing one validated batch.
# A failed push is not necessarily a lost race. Verify the tip before
# retrying, including a push whose success was never acknowledged.
collection166() {
  local marker=''
  case "$2" in
    refresh|retry|transport|superseded) marker='::warning::' ;;
    failed) marker='::error::' ;;
  esac
  echo "${marker}collection166 $1 $2"
  if [[ -n "${GITHUB_STEP_SUMMARY:-}" ]]; then
    echo "collection166 $1 $2" >> "$GITHUB_STEP_SUMMARY"
  fi
}

# Return 4 only after switching to a newer base needing a fresh collection.
# All other failures stop this batch. Never rebase or combine generated JSON.
publish166() {
  local group=$1 attempt base head tip changed path
  shift
  local -a outside=()
  [[ "${GITHUB_REF:-}" == refs/heads/main && $# -gt 0 ]] || return 1
  git diff --cached --quiet || return 1
  # Each group declares the paths it reads or writes. Never retry a
  # commit containing files outside that set. Keep argv bounded even
  # for the thousands of generated record pages.
  for path in "$@"; do outside+=(":(exclude,literal)$path"); done
  git diff --quiet HEAD^ HEAD -- . "${outside[@]}" || return 1
  python3 -B _editorial/outputs166.py "$group" || return 1
  for attempt in 1 2 3; do
    head=$(git rev-parse HEAD) || return 1
    base=$(git rev-parse HEAD^) || return 1
    tip=''
    # The independent news runner and its backup can finish together.
    # Check before writing without slowing the live match path.
    if [[ "$group" == news && "$attempt" == 1 ]] && git fetch --no-tags --depth=2 origin main; then
      tip=$(git rev-parse FETCH_HEAD) || return 1
    fi
    if [[ -z "$tip" || "$tip" == "$base" ]]; then
      if git push --no-force --no-follow-tags origin HEAD:main; then
        collection166 "$group" published
        return 0
      fi
      tip=''
      if git fetch --no-tags --depth=2 origin main; then
        tip=$(git rev-parse FETCH_HEAD) || return 1
      fi
    fi
    if [[ -n "$tip" ]]; then
      if [[ "$head" == "$tip" ]] || git merge-base --is-ancestor "$head" "$tip"; then
        git checkout --detach "$tip" || return 1
        collection166 "$group" published
        return 0
      fi
      if [[ "$base" != "$tip" ]]; then
        changed=0
        git diff --quiet "$base" "$tip" -- "$@" \
          _editorial/publish166.sh _editorial/outputs166.py _editorial/guard104.py || changed=$?
        (( changed < 2 )) || return 1
        git checkout --detach "$tip" || return 1
        if (( changed )); then
          collection166 "$group" refresh
          return 4
        fi
        # Only unrelated paths changed. Replay exactly the checked commit
        # on the new parent without rerunning costly network requests.
        if (( attempt == 3 )); then break; fi
        collection166 "$group" retry
        git -c user.name='github-actions[bot]' -c user.email='41898282+github-actions[bot]@users.noreply.github.com' \
          cherry-pick "$head" || return 1
        continue
      fi
    fi
    if (( attempt < 3 )); then
      collection166 "$group" transport
      sleep "$attempt"
    fi
  done
  return 1
}

# Call from the normal three-pass collectors. Only a checked-out conflict
# requests another pass. A persistent transport failure is already retried.
rebuild166() {
  local group=$1 pass=$2 rc
  shift 2
  if publish166 "$group" "$@"; then return 0; else rc=$?; fi
  if (( rc == 4 && pass < 3 )); then return 4; fi
  collection166 "$group" failed
  return 1
}
