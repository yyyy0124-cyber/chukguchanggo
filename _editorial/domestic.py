"""Separate domestic cups from round-robin tables. Preserve verified results per season."""
import concurrent.futures as cf
import datetime as dt
import json
from pathlib import Path
import re
from cup_reports import outcome
from update_leagues import KST, MAP, CUP_NAMES, compact, page, retired_cup, stamp

CUPS = (132, 133, 138, 209, 141, 9551)
OUT = Path('teams/data41/domestic.json')


def parse(key, data, names, previous):
    if retired_cup(key):
        raise ValueError('Unsupported cup')
    details = data['details']
    season = str(details['selectedSeason'])
    if str(details['id']) != key or not re.fullmatch(r'20\d\d(/20\d\d)?', season):
        raise ValueError('wrong cup or season')
    if season < previous.get('season', ''):
        raise ValueError('old season')
    teams, games, decisions = {}, {}, {}
    interruptions={}; tentative=[]
    past={str(r[4]):r for r in previous.get('games',[])}
    for m in data['fixtures']['allMatches']:
        status = m.get('status') or {}
        mid=str(m.get('id',''))
        phase=next((k for k in ('cancelled','postponed') if status.get(k)),None)
        if phase or status.get('matchDateTbd'):
            prev=past.get(mid)
            when=prev[0] if prev else stamp(status['utcTime']) if status.get('utcTime') else ''
            ids=[str((m.get(side) or {}).get('id','')) for side in ('home','away')]
            if mid.isdigit():interruptions[mid]=[phase or 'pending',when,*ids]
            continue
        if not status.get('utcTime'):continue
        if status.get('matchTimeTbd'):tentative.append(mid)
        mid = str(m.get('id', ''))
        pair = [m.get(s) or {} for s in ('home', 'away')]
        a, b = [str(s.get('id', '')) for s in pair]
        if a == b or not all(i.isdigit() and int(i)>0 for i in (a,b,mid)):
            continue
        if not all(s.get('name') for s in pair):
            continue
        time = stamp(status['utcTime'])
        if status.get('matchTimeTbd'):
            time = time[:10]
        if status.get('matchDateTbd'):
            continue
        score = (status.get('scoreStr') or '').replace(' ', '') if status.get('finished') else ''
        if status.get('finished') and not re.fullmatch(r'\d{1,2}-\d{1,2}', score):
            continue
        for i, side in zip((a,b), pair):
            teams[i] = [names.get(i) or side['name'], MAP.get(i,'')]
        url = m.get('pageUrl') or ''
        if not re.fullmatch(r'/matches/[a-zA-Z0-9/-]+#'+mid, url):
            url = ''
        stage = str(m.get('roundName') or m.get('round') or '')[:48]
        if score:
            info = outcome(status,pair)
            if info:decisions[mid]=info
        games[mid] = [time,a,b,score,mid,stage,url]
    if not games:
        raise ValueError('no dated fixtures')
    if previous.get('season') == season:
        for row in previous['games']:
            mid = row[4]
            if row[3] and (mid not in games or games[mid][1:4] != row[1:4]):
                raise ValueError('missing or changed final score '+mid)
        for mid,decision in previous.get('decisions',{}).items():
            decisions[mid]={**decision,**decisions.get(mid,{})}
    return dict(season=season, teams=teams, games=sorted(games.values()),decisions=decisions,interruptions=interruptions)


def run(fetch=page):
    now = dt.datetime.now(KST).replace(minute=0, second=0, microsecond=0).isoformat(timespec='minutes')
    raw = Path('teams/roster30.js').read_text().split('window.ccClubs30=',1)[1]
    clubs = json.JSONDecoder().raw_decode(raw)[0]
    names = {**CUP_NAMES, **{i:clubs[k]['name'] for i,k in MAP.items() if k in clubs}}
    old = json.loads(OUT.read_text()) if OUT.exists() else {}
    # Drop retired competitions even when the other feeds are already current.
    retired = [key for key in old if retired_cup(key)]
    for key in retired:
        del old[key]
    def collect(key):
        data = fetch('/leagues/'+key+'/overview','l'+key)
        return parse(key, data, names, old.get(key,{}))
    with cf.ThreadPoolExecutor(3) as pool:
        jobs = {k:pool.submit(collect,k) for k in map(str,CUPS) if old.get(k,{}).get('checked','') < now or 'decisions' not in old[k]}
        for key, job in jobs.items():
            try:
                fresh = job.result()
                old[key] = dict(fresh, checked=now)
                print('Cup',key,fresh['season'],len(fresh['games']))
            except Exception as exc:
                print('::warning::Cup retained',key,str(exc)[:100])
    if retired or (jobs and old):
        OUT.parent.mkdir(exist_ok=True, parents=True)
        OUT.write_text(compact(old)+'\n')


if __name__ == '__main__':
    run()
