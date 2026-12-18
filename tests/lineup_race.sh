#!/usr/bin/env bash
# Replay the Dec 19 collector/backup race against a disposable local remote.
set -euo pipefail
workflow="$(cd "$(dirname "$0")/.." && pwd)/.github/workflows/lineups.yml"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cd "$tmp"
sed -n '/- name: Save verified changes/,/- name: Update club records/{s/^          //p;}' "$workflow" > save.sh
test -s save.sh
git init -q --bare -b main upstream
git init -q -b main job
cd job
git config user.name test
git config user.email test@example.invalid
git remote add origin "$tmp/upstream"
mkdir -p pulse players/atlas _editorial
touch players/overseas.json players/atlas/pool.json pulse/quality41.json
echo pre > pulse/lineups.json
echo 'assert open("pulse/lineups.json").read().strip()=="backup"
open("pulse/lineups.json","a").write("fresh\n")' > _editorial/matchday.py
touch _editorial/player_results.py
echo 'assert open("pulse/lineups.json").read().split()==["backup","fresh"]' > _editorial/check41.py
git add .
git commit -qm base
git push -q origin main
git checkout -q --detach
echo backup > pulse/lineups.json
echo keep > unrelated
git add .
git commit -qm backup
git push -q origin HEAD:main
git checkout -q --detach HEAD^
echo stale > pulse/lineups.json
bash ../save.sh
git fetch -q origin main
test "$(git show FETCH_HEAD:unrelated)" = keep
test "$(git show FETCH_HEAD:pulse/lineups.json)" = $'backup\nfresh'
