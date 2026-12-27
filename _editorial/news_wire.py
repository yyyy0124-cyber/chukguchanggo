"""Fetch public RSS metadata. Only links from known news hosts are probed."""
import concurrent.futures as futures
import datetime as dt
import email.utils
import html
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

OUTPUT = Path('news/wire.json')
HOUR = 3600000
SOURCES = {
    'world': ('intl', '해외축구', '해외축구'),
    'league': ('domestic', 'K리그', 'K리그'),
    'abroad': ('korean', '해외파', '축구 (손흥민 OR 이강인 OR 김민재 OR 황희찬 OR 오현규)'),
    'market': ('transfer', '이적시장', '해외축구 (이적 OR 영입 OR 임대 OR 재계약 OR 방출)'),
    'market_kr': ('transfer', '국내 이적', 'K리그 (이적 OR 영입 OR 임대 OR 재계약 OR 우선지명)'),
    'market_reports': ('transfer', '이적 협상', '축구 (이적설 OR 영입설 OR 이적료 OR 메디컬) (협상 OR 제안 OR 합의 OR 관심)'),
    'market_abroad': ('transfer', '해외파 이적', '해외파 축구 (이적 OR 임대 OR 이적설 OR 재계약 OR 영입)'),
    'korea': ('national', '한국 대표팀', None),
    'clubs': ('intl', '유럽 구단', '축구 (아스널 OR 리버풀 OR 맨시티 OR 레알 마드리드 OR 바르셀로나)'),
    'players': ('intl', '해외 선수', '축구 (음바페 OR 홀란드 OR 케인 OR 비니시우스 OR 벨링엄)'),
    'yna': ('intl', '연합뉴스', 'https://www.yna.co.kr/rss/sports.xml'),
}
HOSTS = {'news.google.com', 'www.yna.co.kr'}
PUBLISHERS = HOSTS | {
    'www.theguardian.com', 'as.com', 'sport.sky.it', 'www.skysports.com',
    'www.sportmediaset.mediaset.it', 'www.fourfourtwo.co.kr', 'mobile.newsis.com',
    'www.footballist.co.kr', 'www.interfootball.co.kr', 'sports.khan.co.kr'
}
HEADERS = {'User-Agent': 'ChukguchanggoNews/1.0 (+https://chukguchanggo.com/about.html)'}
MINUTE = 60000
# The UI considers a feed stale at 30 min. Leave room for the 5 min poll,
# retries, a new runner taking over, and publication to Pages.
INTERVAL = 20 * MINUTE
RETRY = 15 * MINUTE
SCHEDULE_GAP = 30 * MINUTE
STABLE_RUNS = 3
MARKET_SLOT = '18,38,58 * * * *'
MARKET = {k for k in SOURCES if k == 'market' or k.startswith('market_')}


def due(wire, now):
    # A transfer sweep must never hide a missed general feed.
    for key in SOURCES:
        source = wire.get('sources', {}).get(key, {})
        if 0 <= now - (source.get('lastOK') or 0) < INTERVAL:
            continue
        # A single unavailable publisher should not cause a full crawl every five minutes.
        if not 0 <= now - (source.get('lastAttempt') or 0) < RETRY:
            return True
    return False


def recovery_plan(before, now, event, schedule, args):
    backup = '--backup' in args
    watchdog = '--watchdog' in args
    regular = (before.get('scheduledStreak', 0) >= STABLE_RUNS and
               0 <= now - (before.get('lastScheduled') or 0) < SCHEDULE_GAP)
    scope = mode(before, now, schedule, backup or watchdog or '--if-due' in args)
    if regular and scope == 'skip' and backup:
        return 'stop', False
    watch = not backup and event != 'schedule' and (not regular or due(before, now))
    return scope, watch


def mode(before, now, schedule, recovery=False):
    stale = due(before, now)
    if recovery and not stale:
        return 'skip'
    if schedule == MARKET_SLOT and not stale:
        return 'market'
    return 'full'


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def trusted(url, hosts=HOSTS):
    try:
        u = urllib.parse.urlsplit(url)
        return (u.scheme == 'https' and u.netloc in hosts and len(url) <= 2048
                and not re.search(r'[\s\\\x00-\x1f]', url) and len(u.path) > 1
                and (u.hostname != 'news.google.com' or u.path.startswith(('/rss/articles/', '/articles/'))))
    except ValueError:
        return False


def request(url, method='GET'):
    r = urllib.request.Request(url, headers=HEADERS, method=method)
    return urllib.request.build_opener(NoRedirect).open(r, timeout=7 if method == 'GET' else 4)


def probe(url):
    if not trusted(url, PUBLISHERS):
        return 0
    try:
        with request(url, 'HEAD') as res:
            return res.status
    except urllib.error.HTTPError as e:
        return e.code
    except (OSError, ValueError):
        return 0


def parse(data, key, now):
    if len(data) > 2500000 or re.search(br'<!ENTITY|<!DOCTYPE', data, re.I):
        raise ValueError('unsafe or oversized XML')
    channel = ET.fromstring(data).find('channel')
    if channel is None:
        raise ValueError('invalid RSS')
    rows = []
    for item in channel.findall('item')[:100]:
        def field(tag):
            return html.unescape((item.findtext(tag) or '').strip())
        try:
            pub = email.utils.parsedate_to_datetime(field('pubDate'))
            if not pub.tzinfo:
                continue
            ms = int(pub.timestamp()*1000)
        except (ValueError, TypeError, OverflowError):
            continue
        title, url = field('title'), field('link')
        if not trusted(url) or not title or len(title) > 500 or not now-72*HOUR <= ms <= now+300000:
            continue
        source = field('source') or SOURCES[key][1]
        if title.endswith(' - '+source):
            title = title[:-len(source)-3].strip()
        rows.append(dict(title=title, url=url, ms=ms, source=source[:90], key=key,
                         category=field('category')[:100], summary=re.sub('<[^>]*>', ' ', field('description'))[:400]))
    return rows


def fetch(key, now):
    q = SOURCES[key][2]
    if key == 'korea':
        q = subprocess.check_output(['node', '-p', "require('./news-filters.js').nationalQuery"],
                                    text=True, timeout=5).strip()
    url = q if q.startswith('https://') else 'https://news.google.com/rss/search?' + urllib.parse.urlencode(
        dict(q=q+' when:3d', hl='ko', gl='KR', ceid='KR:ko'))
    with request(url) as res:
        return parse(res.read(2500001), key, now)


def filtered(rows):
    # The collector and both browser entry points share the same exclusion rules.
    js = """
    const f=require('./news-filters.js'),rows=JSON.parse(require('fs').readFileSync(0,'utf8'))
    process.stdout.write(JSON.stringify(rows.filter(x=>f.football(x)).map(x=>{
      const tags=f.classify(x)
      const kind=f.section(null, tags)
      return [kind,x]
    })))
    """
    value = subprocess.run(['node','-e',js],input=json.dumps(rows),capture_output=True,text=True,check=True,timeout=30)
    return json.loads(value.stdout)


def published():
    desk = json.loads(Path('news/feed34.json').read_text())
    players = json.loads(Path('players/overseas.json').read_text())['players']
    links = [row[3] for row in desk] + [n['url'] for p in players for n in p['news']]
    return list(dict.fromkeys(u for u in links if trusted(u, PUBLISHERS)))


def collect(old, now, getter=fetch, checker=probe, pause=time.sleep, direct=(), market_only=False):
    # Interleave transfer-only runs without marking unrelated feeds as unavailable.
    active = [k for k in SOURCES if not market_only or k in MARKET]
    results, errors = {}, {}
    with futures.ThreadPoolExecutor(max_workers=4) as pool:
        for attempt in range(2):
            pending = {pool.submit(getter,k,now):k for k in active if k not in results}
            if not pending:
                break
            for job in futures.as_completed(pending):
                k = pending[job]
                try:
                    results[k] = job.result()
                except Exception as exc:
                    errors[k] = str(getattr(exc,'code',type(exc).__name__))
            if attempt == 0 and len(results) < len(active):
                pause(3)
    counts = {key:0 for key in SOURCES}
    unique = {}
    for tag, x in filtered([x for k in SOURCES for x in results.get(k,[])]):
        k, url = x['key'], x['url']
        if k == 'korea' and tag != 'national':
            continue
        counts[k] += 1
        kind = tag
        date = dt.datetime.fromtimestamp(x['ms']/1000,dt.timezone.utc).isoformat()
        unique.setdefault(url,[kind,date,x['title'],url,x['source'],k,x['ms']])
    sources = {}
    for k, (_, name, _) in SOURCES.items():
        prev = old.get('sources',{}).get(k,{})
        if k not in active:
            if prev:
                sources[k] = prev
            continue
        ok = k in results
        samples = (prev.get('samples',[])+[int(ok)])[-48:]
        sources[k] = dict(name=name, ok=ok, lastAttempt=now, lastOK=now if ok else prev.get('lastOK'),
                          samples=samples, count=counts[k], retries=int(k in errors),
                          error=None if ok else errors.get(k))
        print(k, 'OK' if ok else errors.get(k), counts[k], 'retry' if k in errors else '')
    # Reclassify cached headlines as well. A previous query label cannot grant admission.
    retained = [dict(title=r[2],url=r[3],source=r[4],row=r[:7]) for r in old.get('rows',[])
                if len(r)>=7 and trusted(r[3]) and r[3] not in unique and now-14*24*HOUR <= r[6] <= now+300000]
    if retained:
        for tag, x in filtered(retained):
            r = x['row']
            r[0] = tag
            unique.setdefault(r[3],r)
    rows = sorted(unique.values(),key=lambda r:-r[6])[:600]
    # A redirect, timeout or denial does not prove a story was deleted.
    links = {row[3]:row[7] for row in old.get('rows',[]) if len(row)>7}
    checks = {r[3]:links[r[3]] for r in rows if r[3] in links}
    direct = [u for u in direct if u not in unique and trusted(u, PUBLISHERS)]
    checks.update({u:old['direct'][u] for u in direct if u in old.get('direct',{})})
    candidates = [r[3] for r in rows if now-checks.get(r[3],{}).get('at',0) >= 6*HOUR]
    candidates.sort(key=lambda u:(checks.get(u,{}).get('miss')!=1,checks.get(u,{}).get('at',0)))
    with futures.ThreadPoolExecutor(max_workers=3) as pool:
        extra = [u for u in direct if now-checks.get(u,{}).get('at',0)>=6*HOUR]
        extra.sort(key=lambda u:checks.get(u,{}).get('at',0))
        urls = candidates[:18]+extra[:6]
        for url, code in zip(urls, pool.map(checker,urls)):
            miss = checks.get(url,{}).get('miss',0)
            if code in (404,410):
                miss = min(2,miss+1)
            elif 200 <= code < 400:
                miss = 0
            checks[url] = dict(at=now,code=code,miss=miss)
    # Do not duplicate long publisher URLs in the serialized link history.
    return dict(version=1, at=now, trigger=os.getenv('GITHUB_EVENT_NAME','local'), sources=sources,
                direct={u:checks[u] for u in direct if u in checks},
                rows=[r+[checks[r[3]]] if r[3] in checks else r for r in rows])


def audit(rows):
    # Store indices only. Review the original story in the same snapshot.
    js = """const f=require('./news-filters.js')
    const rows=JSON.parse(require('fs').readFileSync(0,'utf8'))
    process.stdout.write(JSON.stringify(f.audit(rows)))"""
    result = subprocess.run(['node','-e',js], input=json.dumps(rows), text=True,
                            capture_output=True, timeout=30, check=True)
    return json.loads(result.stdout)


def refresh(before, now, scope, event, **kwargs):
    wire = collect(before, now, market_only=scope == 'market', **kwargs)
    active = MARKET if scope == 'market' else SOURCES
    success = [k for k in active if wire['sources'][k]['ok']]
    if not success or (scope == 'full' and not set(success) - MARKET):
        raise RuntimeError('News collection failed for this sweep. Previous snapshot retained.')
    # A single delayed cron run must not shut down the backup. Neither a
    # market-only sweep nor a manual recovery counts as a scheduled full run.
    last = before.get('lastScheduled') or 0
    streak = before.get('scheduledStreak', 0) if 0 <= now-last < SCHEDULE_GAP else 0
    wire.update(trigger=event, scope=scope, lastScheduled=last, scheduledStreak=streak)
    if event == 'schedule' and scope == 'full':
        wire['lastScheduled'] = now
        wire['scheduledStreak'] = min(STABLE_RUNS, streak+1) if len(success)==len(SOURCES) else 0
    return wire


def desk_rows(previous, wire):
    """Keep hand-picked links and refresh a bounded, verified fallback in Korea time."""
    now = wire['at']
    excluded = {i for i, *_ in wire.get('quality', {}).get('review', [])}
    manual = [r for r in previous if r[5:6] != ['wire']]
    seen = {r[3] for r in manual}
    titles = {r[2] for r in manual}
    groups = {}
    for i, row in enumerate(wire['rows']):
        if i in excluded or len(row)<8:continue
        topic, _, title, url, source, key, stamp, probe = row[:8]
        if topic not in ('intl','korean','domestic','national','transfer'):continue
        if not re.search('[가-힣]',title) or re.search('[\u200b-\u200f]',title):continue
        if topic=='domestic' and not re.search('K리그|프로축구|코리아컵|K[1-4]리그|KFA|한국프로축구',title,re.I):continue
        if topic=='transfer' and not re.search('이적|영입|임대|재계약|계약|러브콜|방출|협상|오퍼',title):continue
        if not title or not source or url in seen or title in titles or not trusted(url):continue
        if not now-48*HOUR <= stamp <= now or not wire['sources'].get(key,{}).get('ok'):continue
        if not isinstance(probe,dict) or probe.get('miss') or probe.get('code') not in (200,301,302,303,307,308,405):continue
        if not now-24*HOUR <= probe.get('at',0) <= now:continue
        if len(groups.get(topic,[]))>=2:continue
        date = dt.datetime.fromtimestamp(stamp/1000,dt.timezone(dt.timedelta(hours=9))).date()
        groups.setdefault(topic,[]).append([topic,str(date),title,url,source,'wire'])
        seen.add(url)
        titles.add(title)
    if len(groups)<2:return previous
    picked = [rows[i] for i in range(2) for rows in groups.values() if len(rows)>i]
    if any(r[5:6]==['wire'] and r[1]>max(x[1] for x in picked) for r in previous):return previous
    return picked+manual


def update_desk(wire):
    path = Path('news/feed34.json')
    current = json.loads(path.read_text(encoding='utf8'))
    rows = desk_rows(current,wire)
    if current != rows:
        path.write_text(json.dumps(rows, ensure_ascii=False, separators=(',',':'))+'\n',encoding='utf8')
        print('News desk refreshed:',len(rows),'links')


def covered(before, candidate):
    """A transfer sweep alone cannot supersede fresher general news."""
    return (before['at'] >= candidate['at'] and bool(before.get('rows'))
            and bool(candidate.get('sources'))
            and all(key in before['sources'] and
                    (before['sources'][key].get('lastOK') or 0) >= (source.get('lastOK') or 0)
                    for key, source in candidate['sources'].items()))


def main():
    before = json.loads(OUTPUT.read_text()) if OUTPUT.exists() else {}
    if len(sys.argv) == 3 and sys.argv[1] == '--covered':
        candidate = json.loads(subprocess.check_output(['git', 'show', sys.argv[2]+':news/wire.json']))
        return 0 if covered(before, candidate) else 1
    now = int(time.time()*1000)
    backup = '--backup' in sys.argv
    event = 'backup' if backup else os.getenv('GITHUB_EVENT_NAME','local')
    scope, watch = recovery_plan(before, now, event, os.getenv('CC_SCHEDULE'), sys.argv)
    if scope == 'stop':
        print('Scheduled full collection resumed.')
        return 3
    if watch and os.getenv('GITHUB_OUTPUT'):
        with open(os.environ['GITHUB_OUTPUT'], 'a') as f:
            print('watch=true', file=f)
    if scope == 'skip':
        print('No feeds due for refresh. No write.')
        return 0
    wire = refresh(before, now, scope, event, direct=published())
    if '--watchdog' in sys.argv:
        wire['recovery'] = 'watchdog'
    wire['quality'] = quality = audit(wire['rows'])
    print('Quality audit', quality['checked'], 'categories', quality['category'],
          'name candidates', quality['names'], 'publishers', quality['outlets'])
    if quality['review']:
        print('::warning::Review headline rows (zero-based)', quality['review'][:20])
    print('Stories',len(wire['rows']),'Links checked',sum(len(r)>7 for r in wire['rows'])+len(wire['direct']))
    failed = [k for k,v in wire['sources'].items() if not v['ok']]
    if failed:
        print('::warning::Unavailable feeds:', ', '.join(failed))
    if os.getenv('GITHUB_STEP_SUMMARY'):
        stamp = dt.datetime.fromtimestamp(now/1000, dt.timezone(dt.timedelta(hours=9)))
        new = len({r[3] for r in wire['rows']} - {r[3] for r in before.get('rows', [])})
        with open(os.environ['GITHUB_STEP_SUMMARY'], 'a') as f:
            print(f'{stamp:%Y-%m-%d %H:%M} KST · {event} · {scope} · 신규 {new}건 · '
                  f'수집 실패 {", ".join(failed) or "없음"}\n', file=f)
    if scope != 'market':update_desk(wire)
    OUTPUT.write_text(json.dumps(wire,ensure_ascii=False,separators=(',',':'))+'\n')


if __name__ == '__main__':
    sys.exit(main())
