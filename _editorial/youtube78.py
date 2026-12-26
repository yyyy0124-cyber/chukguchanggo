"""Keep the two public YouTube shelves independent, even if one tab is unavailable."""
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import re
from urllib.request import Request, urlopen
import xml.etree.ElementTree as ET

CHANNEL = 'UCrnWcWwlBUSvYra46zPqK_w'
ROOT = 'https://www.youtube.com/'
TABS = ('videos', 'shorts')
TARGET = Path(__file__).resolve().parents[1] / 'news' / 'youtube.json'
LIMIT = 60


def video(vid, title, duration=None):
    if not re.fullmatch(r'[\w-]{11}', vid or '', re.ASCII) or not isinstance(title, str) or not title.strip():
        return None
    item = dict(id=vid, title=' '.join(title.split())[:180])
    if duration and re.fullmatch(r'(?:\d+:)?\d{1,2}:[0-5]\d', duration):
        item['duration'] = duration
    return item


def shelf(html, tab):
    marker = re.search(r'var ytInitialData\s*=\s*', html)
    if not marker:
        raise ValueError('Missing channel data')
    data = json.JSONDecoder().raw_decode(html, marker.end())[0]
    if data['metadata']['channelMetadataRenderer']['externalId'] != CHANNEL:
        raise ValueError('Different channel')
    tabs = data['contents']['twoColumnBrowseResultsRenderer']['tabs']
    selected = next(x['tabRenderer'] for x in tabs if x.get('tabRenderer', {}).get('selected'))
    if not selected['endpoint']['commandMetadata']['webCommandMetadata']['url'].rstrip('/').endswith('/'+tab):
        raise ValueError('Channel tab redirected')
    items = []
    for row in selected['content']['richGridRenderer']['contents']:
        content = row.get('richItemRenderer', {}).get('content', {})
        if tab == 'videos':
            entry = content.get('lockupViewModel', {})
            if entry.get('contentType') != 'LOCKUP_CONTENT_TYPE_VIDEO':
                continue
            title = entry['metadata']['lockupMetadataViewModel']['title']['content']
            badges = [b.get('thumbnailBadgeViewModel', {}).get('text', '')
                      for o in entry['contentImage']['thumbnailViewModel'].get('overlays', [])
                      for b in o.get('thumbnailBottomOverlayViewModel', {}).get('badges', [])]
            item = video(entry.get('contentId'), title, next((s for s in badges if ':' in s), None))
        else:
            entry = content.get('shortsLockupViewModel')
            if not entry:
                continue
            command = entry['onTap']['innertubeCommand']
            item = video(command['reelWatchEndpoint']['videoId'], entry['overlayMetadata']['primaryText']['content'])
        if item:
            items.append(item)
        if len(items) == LIMIT:
            break
    return items


def rss(document):
    rows = {tab: [] for tab in TABS}
    for entry in ET.fromstring(document).findall('{*}entry'):
        if entry.findtext('{*}channelId') != CHANNEL:
            continue
        item = video(entry.findtext('{*}videoId'), entry.findtext('{*}title'))
        if not item:
            continue
        link = entry.find('{*}link').get('href')
        for tab, prefix in [('videos', 'watch?v='), ('shorts', 'shorts/')]:
            if link == ROOT+prefix+item['id']:
                rows[tab].append(item)
    return rows


def collect(tab):
    path = 'feeds/videos.xml?channel_id='+CHANNEL if tab == 'rss' else 'channel/'+CHANNEL+'/'+tab+'?hl=ko&gl=KR'
    req = Request(ROOT+path, headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36',
                                     'Accept-Language': 'ko-KR,ko;q=0.9'})
    try:
        with urlopen(req, timeout=10) as response:
            text = response.read(6000000).decode('utf8')
        return rss(text) if tab == 'rss' else shelf(text, tab)
    except Exception as err:
        print('YouTube', tab, type(err).__name__)
        return None


def combine(previous, sources):
    result = {'channel': CHANNEL}
    if previous.get('channel') != CHANNEL:
        previous = {}
    for tab in TABS:
        old = previous.get(tab, [])
        other = 'videos' if tab == 'shorts' else 'shorts'
        excluded = {x['id'] for x in (sources.get(other) or previous.get(other, []))}
        fresh = sources.get(tab) or []
        # Reject an older shelf when a cache still lists only the previous batch.
        if old and fresh and fresh[0]['id'] in {x['id'] for x in old[1:]} and not any(x['id']==old[0]['id'] for x in fresh):
            fresh = []
        # If the tab is blocked, only prepend new feed entries, never an older cached list.
        feed = (sources.get('rss') or {}).get(tab, [])
        # Channel pages can rotate experimental titles on each request.
        titles = {x['id']: x['title'] for x in old+feed}
        fresh = [dict(x, title=titles.get(x['id'], x['title'])) for x in fresh]
        if not fresh and feed:
            known = {x['id'] for x in old}
            fresh = feed[:next((i for i,x in enumerate(feed) if x['id'] in known),len(feed))]
        unique = {}
        for item in fresh+old:
            if item['id'] not in excluded:
                unique.setdefault(item['id'], item)
        result[tab] = list(unique.values())[:LIMIT]
        if not result[tab]:
            raise ValueError('Missing '+tab)
    return result


def main():
    previous = json.loads(TARGET.read_text('utf8')) if TARGET.exists() else {}
    keys = (*TABS, 'rss')
    with ThreadPoolExecutor(max_workers=3) as pool:
        sources = dict(zip(keys, pool.map(collect, keys)))
    if not any(sources.values()):
        raise ValueError('YouTube unavailable')
    current = combine(previous, sources)
    if current != previous:
        temp = TARGET.with_suffix('.tmp')
        temp.write_text(json.dumps(current, ensure_ascii=False, indent=2)+'\n', encoding='utf8')
        temp.replace(TARGET)
    print('YouTube', *(tab+'='+str(len(current[tab])) for tab in TABS))


if __name__ == '__main__':
    main()
