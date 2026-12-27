"""Keep the two public YouTube shelves independent, even if one tab is unavailable."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
import json
from pathlib import Path
import re
import subprocess
from urllib.request import Request, urlopen
import xml.etree.ElementTree as ET

CHANNEL = 'UCrnWcWwlBUSvYra46zPqK_w'
ROOT = 'https://www.youtube.com/'
TABS = ('videos', 'shorts')
TARGET = Path(__file__).resolve().parents[1] / 'news' / 'youtube.json'
LIMIT = 60
KST = timezone(timedelta(hours=9))
HEADERS = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36',
           'Accept-Language': 'ko-KR,ko;q=0.9'}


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
    hints = {}
    for entry in ET.fromstring(document).findall('{*}entry'):
        if entry.findtext('{*}channelId') != CHANNEL:
            continue
        item = video(entry.findtext('{*}videoId'), entry.findtext('{*}title'))
        if not item:
            continue
        anchor = entry.find('{*}link')
        link = anchor.get('href') if anchor is not None else None
        for tab, prefix in [('videos', 'watch?v='), ('shorts', 'shorts/')]:
            if link == ROOT+prefix+item['id']:
                rows[tab].append(item)
                # Consume the public description transiently. Store only known IDs
                # and the evidence type, never the full text or outgoing links.
                hints[item['id']] = dict(published=entry.findtext('{*}published', ''),
                                          description=entry.findtext('.//{*}description', '')[:5000])
    if hints:
        rows['hints'] = hints
    return rows


def collect(tab):
    path = 'feeds/videos.xml?channel_id='+CHANNEL if tab == 'rss' else 'channel/'+CHANNEL+'/'+tab+'?hl=ko&gl=KR'
    req = Request(ROOT+path, headers=HEADERS)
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
    # A channel can briefly return the same upload on both tabs. In that
    # case keep the last verified type and never drop it from both archives.
    kept = {tab: previous.get(tab, [])+previous.get('archive140', {}).get(tab, []) for tab in TABS}
    owner = {x['id']: tab for tab in TABS for x in kept[tab]}
    updates = {}
    incoming = {}
    for tab in TABS:
        old = kept[tab]
        fresh = sources.get(tab) or []
        if old and fresh and fresh[0]['id'] in {x['id'] for x in old[1:]} and not any(x['id']==old[0]['id'] for x in fresh):
            fresh = []
        feed = (sources.get('rss') or {}).get(tab, [])
        titles = {x['id']: x['title'] for x in old+feed}
        fresh = [dict(x, title=titles.get(x['id'], x['title'])) for x in fresh]
        lengths = {x['id']: x['duration'] for x in old if x.get('duration')}
        for item in fresh:
            if item['id'] in lengths:item.setdefault('duration', lengths[item['id']])
        if not fresh and feed:
            known = {x['id'] for x in old}
            at = next((i for i,x in enumerate(feed) if x['id'] in known),len(feed))
            # A watch?v= RSS link can represent a Short. An unavailable channel
            # tab is not a reason to move a known clip to the opposite shelf.
            fresh = [x for x in feed[:at] if x['id'] not in owner]
        updates[tab] = fresh
        for item in fresh:
            incoming.setdefault(item['id'], set()).add(tab)
    for vid, types in incoming.items():
        if len(types)==1:
            owner[vid] = next(iter(types))
    for tab in TABS:
        unique = {}
        for item in updates[tab]+kept[tab]:
            if owner.get(item['id']) == tab:
                unique.setdefault(item['id'], item)
        rows = list(unique.values())
        if not rows:
            raise ValueError('Missing '+tab)
        result[tab] = rows[:LIMIT]
        if len(rows)>LIMIT:
            result.setdefault('archive140', {})[tab] = rows[LIMIT:]
    if 'links140' in previous:
        result['links140'] = previous['links140']
    return result


def classify(current, sources):
    request = {'feed': current, 'hints': (sources.get('rss') or {}).get('hints', {})}
    process = subprocess.run(['node', str(TARGET.parents[1]/'_editorial'/'video140.cjs')],
                             input=json.dumps(request, ensure_ascii=False), encoding='utf8',
                             stdout=subprocess.PIPE, timeout=8, check=True)
    current['links140'] = json.loads(process.stdout)
    return current


def watch_metadata(vid):
    """Read public metadata only. A scheduled or private upload is not a release."""
    if not re.fullmatch(r'[\w-]{11}',vid,re.ASCII):return
    try:
        req=Request(ROOT+'watch?v='+vid,headers=HEADERS)
        with urlopen(req,timeout=6) as response:
            html=response.read(4500000).decode('utf8')
        marker=re.search(r'var ytInitialPlayerResponse\s*=\s*',html)
        if not marker:return
        response=json.JSONDecoder().raw_decode(html,marker.end())[0]
        info=response['videoDetails']
        meta=response['microformat']['playerMicroformatRenderer']
        if info.get('isPrivate') or info.get('isUpcoming') or meta.get('isUnlisted'):return
        return {k:info[k] for k in ('videoId','channelId')} | {
            'publishDate':meta['publishDate'],'lengthSeconds':meta.get('lengthSeconds')}
    except (OSError,ValueError,KeyError,TypeError):
        return


def supplement(current, fetch=watch_metadata, limit=4):
    """Bound collection time. Keep the RSS time when a video falls off the feed."""
    if current.get('channel')!=CHANNEL:return
    links=current['links140']
    rows=[v for section in (current,current.get('archive140',{})) for tab in TABS for v in section.get(tab,[])]
    pending=[v for v in rows if not links.get(v['id'],{}).get('published') or not v.get('duration')]
    pending.sort(key=lambda v:bool(links.get(v['id'],{}).get('published')))
    if not pending:return
    batch=pending[:limit]
    with ThreadPoolExecutor(max_workers=4) as pool:
        for item,meta in zip(batch,pool.map(fetch,[v['id'] for v in batch])):
            vid=item['id']
            if not meta or meta.get('videoId')!=vid or meta.get('channelId')!=CHANNEL:continue
            stamp=meta.get('publishDate')
            if not isinstance(stamp,str) or not re.search(r'(?:Z|[+-]\d\d:\d\d)$',stamp):continue
            try:
                published=datetime.fromisoformat(stamp.replace('Z','+00:00')).astimezone(KST)
            except ValueError:continue
            if published>datetime.now(KST):continue
            links.setdefault(vid,{}).setdefault('published',published.isoformat()[:16])
            seconds=str(meta.get('lengthSeconds'))
            if re.fullmatch('[1-9][0-9]{0,5}',seconds) and int(seconds)<360000:
                hours,rest=divmod(int(seconds),3600)
                minutes,sec=divmod(rest,60)
                item.setdefault('duration',(f'{hours}:{minutes:02}' if hours else str(minutes))+f':{sec:02}')


def main():
    previous = json.loads(TARGET.read_text('utf8')) if TARGET.exists() else {}
    keys = (*TABS, 'rss')
    with ThreadPoolExecutor(max_workers=3) as pool:
        sources = dict(zip(keys, pool.map(collect, keys)))
    if not any(sources.values()):
        raise ValueError('YouTube unavailable')
    current = classify(combine(previous, sources), sources)
    supplement(current)
    if current != previous:
        temp = TARGET.with_suffix('.tmp')
        temp.write_text(json.dumps(current, ensure_ascii=False, indent=2)+'\n', encoding='utf8')
        temp.replace(TARGET)
    print('YouTube', *(tab+'='+str(len(current[tab])) for tab in TABS))


if __name__ == '__main__':
    main()
