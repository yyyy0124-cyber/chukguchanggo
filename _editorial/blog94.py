"""Collect only the titles and permalinks from the club's public Naver RSS feed."""
import json
import re
from datetime import timedelta, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path
from urllib.request import urlopen
from xml.etree import ElementTree

TARGET = Path('news/blog.json')
KST = timezone(timedelta(hours=9))


def posts(raw):
    if len(raw) > 4_000_000 or b'<!DOCTYPE' in raw.upper():
        raise ValueError('Unexpected blog document')
    items = {}
    for item in ElementTree.fromstring(raw).findall('./channel/item'):
        link = item.findtext('link', '').split('?')[0]
        title = ' '.join(item.findtext('title', '').split())
        if not re.fullmatch(r'https://blog\.naver\.com/48975_/\d+', link) or not 2 <= len(title) <= 180:
            continue
        try:
            stamp = parsedate_to_datetime(item.findtext('pubDate', ''))
            if not stamp.tzinfo:
                continue
        except (ValueError, TypeError, OverflowError):
            continue
        items[link] = dict(title=title, url=link, published=stamp.astimezone(KST).isoformat())
    return sorted(items.values(), key=lambda x: x['published'], reverse=True)[:50]


def main():
    with urlopen('https://rss.blog.naver.com/48975_.xml', timeout=8) as response:
        rows = posts(response.read(4_000_001))
    previous = json.loads(TARGET.read_text('utf8')) if TARGET.exists() else []
    if not rows or (previous and (rows[0]['published'] < previous[0]['published']
                                  or len(rows) < min(5, len(previous)))):
        raise ValueError('Partial or stale feed')
    if previous != rows:
        tmp = TARGET.with_suffix('.tmp')
        tmp.write_text(json.dumps(rows, ensure_ascii=False, indent=2)+'\n', encoding='utf8')
        tmp.replace(TARGET)
    print('Naver posts:', len(rows))


if __name__ == '__main__':
    main()
