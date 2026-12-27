#!/usr/bin/env bash
set -euo pipefail
source _editorial/publish166.sh
outputs=(news/wire.json news/youtube.json news/feed34.json news/blog.json)
inputs=(_editorial/videos173.py _editorial/video_notes173.json _editorial/discovery173.py
  news-filters.js _editorial/news_wire.py _editorial/youtube78.py _editorial/video140.cjs
  insights/videos103.js _editorial/blog94.py _editorial/publish_news.sh .github/workflows/news.yml
  players/overseas.json records/links103.json records/archive.json records/lookup104.json
  records/archive135.json teams/data41/season47/calendar.json)
git diff --cached --quiet
git diff --quiet HEAD -- "${outputs[@]}"
for pass in 1 2 3; do
  python3 -B _editorial/news_wire.py "$@"
  if [[ "$GITHUB_REF" != refs/heads/main ]] || git diff --quiet -- news/wire.json news/feed34.json; then exit 0; fi
  # Video updates share this scheduled run. A failed channel lookup must never block news.
  if ! timeout 25 python3 -B _editorial/youtube78.py; then
    echo '::warning::YouTube unavailable. Keeping the last verified video shelves.'
  fi
  if ! timeout 12 python3 -B _editorial/blog94.py; then
    echo '::warning::Keeping the last Naver blog snapshot.'
  fi
  git config user.name 'github-actions[bot]'
  git config user.email '41898282+github-actions[bot]@users.noreply.github.com'
  python3 -B _editorial/guard104.py news
  generated=()
  if ! git diff --quiet HEAD -- news/youtube.json; then
    python3 -B _editorial/videos173.py
    python3 -B _editorial/discovery173.py --videos
    generated=(videos sitemap.xml)
  fi
  git add -- "${outputs[@]}" "${generated[@]}"
  git commit -m 'Refresh football headlines and source status'
  snapshot=$(git rev-parse HEAD)
  if publish166 news "${outputs[@]}" "${generated[@]}" "${inputs[@]}"; then exit 0; else rc=$?; fi
  if (( rc != 4 )); then break; fi
  # A newer market-only sweep may still need the general news. Compare
  # each publisher's last successful check before retiring a losing run.
  if python3 -B _editorial/news_wire.py --covered "$snapshot"; then
    collection166 news superseded
    exit 0
  fi
done
collection166 news failed
exit 1
