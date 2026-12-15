"""Collect confirmed starting XIs for the published fixtures. All times KST."""
import concurrent.futures as cf
from datetime import datetime, timedelta
import json
from pathlib import Path
import re
import sys
from update_leagues import CODES, KST, MAP, compact, page, stamp

TARGET = Path('pulse/lineups.json')
TEAM_IDS = {v: k for k, v in MAP.items()}
SOURCES = {'enetpulse','optaSdapi','opta','statsperform'}
CUPS = {'42','73','130','223'}


def fixtures():
    prefix = 'window.ccSeason34='
    raw = Path('pulse/state.js').read_text().strip()
    if not raw.startswith(prefix):
        raise ValueError('Unexpected state')
    state = json.loads(raw[len(prefix):].rstrip(';'))
    cups = json.loads(Path('pulse/cups.json').read_text())
    if set(state) != set(CODES) or set(cups) != CUPS:
        raise ValueError('Incomplete schedule')
    games = {}
    for code, league in state.items():
        for key, (t,a,b,score,comp,_,path) in league['games'].items():
            if comp == code and key.isdigit():
                games[key] = (t,a,b,code,path,score)
    for code, league in cups.items():
        for t,a,b,score,_,path in league['games']:
            key = path.split('#')[-1]
            if key.isdigit() and a in league['teams'] and b in league['teams']:
                games[key] = (t,a,b,code,path,score)
    return games


def moment(t):
    return datetime.strptime(t,'%Y-%m-%dT%H:%M').replace(tzinfo=KST)


def extract(key, fixture, data):
    t,a,b,code,_,_ = fixture
    meta = data['general']
    status = data['header']['status']
    if any(status.get(k) or meta.get(k) for k in ('cancelled','postponed','abandoned','matchDateTbd')):
        return 'withdraw'
    if str(meta['matchId']) != key or stamp(meta['matchTimeUTCDate']) != t:
        return None
    if str(CODES.get(code,code)) not in {str(meta.get(k)) for k in ('leagueId','parentLeagueId')}:
        return None
    line = data['content'].get('lineup') or {}
    # Fixtures can include both predicted squads and the last starting eleven.
    if line.get('lineupType') != 'standard' or line.get('source') not in SOURCES:
        return None
    if str(line.get('matchId')) != key or any(line.get(k) for k in ('predicted','isPredicted','isProbable')):
        return None
    teams = []
    seen = set()
    for side,club in [('homeTeam',a),('awayTeam',b)]:
        team = line.get(side) or {}
        expected = str(club if code in CUPS else TEAM_IDS.get(club,''))
        if not expected or str(team.get('id')) != expected or str(meta[side]['id']) != expected:
            return None
        starters = team.get('starters') or []
        if len(starters) != 11:
            return None
        players = []
        for player in starters:
            pid = str(player.get('id',''))
            name = ' '.join((player.get('name') or '').split())
            number = str(player.get('shirtNumber') or '')
            if not pid.isdigit() or int(pid)<=0 or pid in seen or not 1<=len(name)<=90 or not re.fullmatch('[0-9]{0,3}',number):
                return None
            seen.add(pid)
            players.append([number,name])
        formation = team.get('formation') or ''
        if not re.fullmatch('[1-6](?:-[1-6]){1,5}',formation) or sum(map(int,formation.split('-'))) != 10:
            formation = ''
        teams.append([formation,players])
    return dict(t=t,a=a,b=b,c=code,l=teams,source='FotMob')


def collect(key,game):
    path = game[4]
    if not re.fullmatch('/matches/[a-zA-Z0-9/-]+#'+re.escape(key),path):
        raise ValueError('Unexpected fixture URL')
    data = page(path,'m'+key)
    if str(data['general']['matchId']) != key:
        raise ValueError('Unexpected event')
    return extract(key,game,data)


def refresh(now=None):
    now = now or datetime.now(KST)
    old = json.loads(TARGET.read_text()) if TARGET.exists() else {}
    games = fixtures()
    result = {k:v for k,v in old.items() if k in games and tuple(v[x] for x in ('t','a','b','c')) == games[k][:4] and now-moment(v['t']) < timedelta(days=4)}
    due = {}
    for key,game in games.items():
        delta = (now-moment(game[0])).total_seconds()/60
        if -120<=delta<=180 and not (key in result and (game[5] or delta>25)):
            due[key] = game
    errors = 0
    with cf.ThreadPoolExecutor(max_workers=4) as pool:
        jobs = {k:pool.submit(collect,k,g) for k,g in due.items()}
        for key,job in jobs.items():
            try:
                record = job.result()
                if record=='withdraw':
                    result.pop(key,None)
                elif record and result.get(key,{}).get('l')!=record['l']:
                    result[key] = dict(record,at=now.isoformat(timespec='minutes'))
            except Exception as err:
                errors += 1
                print('Fetch failed',key,str(err)[:100],file=sys.stderr)
    if due and errors==len(due):
        raise RuntimeError('All lineup requests failed')
    if result!=old or not TARGET.exists():
        temp = TARGET.with_suffix('.tmp')
        temp.write_text(compact(result)+'\n')
        temp.replace(TARGET)
    print('Checked',len(due),'stored',len(result),'errors',errors)
    return result


if __name__ == '__main__':
    refresh()
