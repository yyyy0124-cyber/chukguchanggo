#!/usr/bin/env bash
set -euo pipefail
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
git add -- news/wire.json news/youtube.json news/feed34.json news/blog.json
git commit -m 'Refresh football headlines and source status'
if ! git push origin HEAD:main; then
  git fetch --no-tags --depth=2 origin main
  # Never replay an older snapshot across new data, filters or collector changes.
  if ! git diff --quiet HEAD^ FETCH_HEAD -- news/wire.json news/youtube.json news/feed34.json news/blog.json news-filters.js _editorial/news_wire.py _editorial/youtube78.py _editorial/video140.cjs insights/videos103.js _editorial/blog94.py _editorial/publish_news.sh .github/workflows/news.yml; then
    echo '::warning::News changed during collection. Preserving remote snapshot.'
    exit 1
  fi
  snapshot=$(git rev-parse HEAD)
  git checkout --detach FETCH_HEAD
  git cherry-pick "$snapshot"
  git push origin HEAD:main
fi
