"""Collect confirmed starting XIs for the published fixtures. All times KST."""
from datetime import datetime
import json
from pathlib import Path
import re
from update_leagues import CODES, KST, MAP, page, stamp
from season161 import state as season_state

TARGET = Path('pulse/lineups.json')
TEAM_IDS = {v: k for k, v in MAP.items()}
SOURCES = {'enetpulse','optaSdapi','optaSdapiLegacyIntegration','opta','statsperform'}
CUPS = {'42','73','130','223'}


def league_team_id(slug):
    # Newly promoted sides may not have a static club page yet. Keep the
    # original provider ID, never infer it by matching translated names.
    if slug in TEAM_IDS:return TEAM_IDS[slug]
    match=re.fullmatch(r'club-([1-9]\d*)',str(slug))
    return match[1] if match and match[1] not in MAP else ''


def season_clubs(clubs,state):
    """Overlay membership without changing archived rosters or club links."""
    names={'eng.1':'프리미어리그','esp.1':'라리가','ger.1':'분데스리가','ita.1':'세리에 A',
           'fra.1':'리그 1','kor.1':'K리그1','kor.2':'K리그2'}
    current=dict(clubs)
    for code,league in state.items():
        for slug,(tid,name) in league.get('members',{}).items():
            if not name or slug not in league['table'] or str(tid)!=league_team_id(slug):
                raise ValueError('Season membership mismatch')
            club=clubs.get(slug) or {'name':name}
            current[slug]=dict(club,code=code,league=names[code])
    return current


def fixtures():
    state = season_state()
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


def verified_side(team):
    starters=team.get('starters')
    if not isinstance(starters,list) or len(starters)!=11:return None
    seen=set()
    players=[]
    for p in starters:
        if not isinstance(p,dict) or not isinstance(p.get('name'),str):return None
        pid=str(p.get('id',''))
        name=' '.join(p['name'].split())
        number=str(p.get('shirtNumber') or '')
        if not re.fullmatch('[1-9][0-9]*',pid) or pid in seen or not 1<=len(name)<=90 or not re.fullmatch('[0-9]{0,3}',number):
            return None
        seen.add(pid)
        players.append([number,name])
    if any(isinstance(p,dict) and str(p.get('id')) in seen for p in team.get('subs') or []):return None
    shape=team.get('formation') or ''
    if not isinstance(shape,str) or not re.fullmatch('[1-6](?:-[1-6]){1,5}',shape) or sum(map(int,shape.split('-'))) != 10:
        shape=''
    return [shape,players],seen


def extract(key, fixture, data):
    t,a,b,code,_,_ = fixture
    meta = data['general']
    status = data['header']['status']
    if any(status.get(k) or meta.get(k) for k in ('cancelled','postponed','abandoned','matchDateTbd')):
        return 'withdraw'
    if str(meta['matchId']) != key or stamp(meta['matchTimeUTCDate']) != t:
        return None
    if str(CODES.get(code,code.removeprefix('x'))) not in {str(meta.get(k)) for k in ('leagueId','parentLeagueId')}:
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
        expected = str(club if code in CUPS or code.startswith('x') else league_team_id(club))
        if not expected or str(meta[side]['id']) != expected:
            return None
        # The provider can publish only one team's sheet initially. Never
        # accept a conflicting team ID, or infer the other side's lineup.
        if not team:
            teams.append(None)
            continue
        if not isinstance(team,dict) or str(team.get('id')) != expected:return None
        verified=verified_side(team)
        if not verified:
            teams.append(None)
            continue
        players,ids=verified
        if seen & ids:return None
        seen.update(ids)
        teams.append(players)
    if not any(teams):return None
    # Legacy readers expect l to contain exactly 22 validated starters.
    row=dict(t=t,a=a,b=b,c=code,source='FotMob')
    row['l' if all(teams) else 'partialXI']=teams
    return row


def reviewed_j1(key, fixture, now, entries=None):
    """Verified match-specific starters only; never interpret a last XI as today's XI."""
    if fixture[3]!='223':return None
    if entries is None:
        entries=json.loads(Path('_editorial/j1_starters.json').read_text())
    row=entries.get(key)
    if not row or [row.get(k) for k in ('kickoff','home','away')]!=list(fixture[:3]):return None
    t=moment(fixture[0])
    path=t.strftime('https://www.jleague.jp/match/j1/%Y/%m%d')
    if not re.fullmatch(re.escape(path)+r'[0-9]{2}/',str(row.get('url'))):return None
    try:checked=datetime.fromisoformat(row['checked'])
    except (KeyError,TypeError,ValueError):return None
    if checked.tzinfo is None or checked>now or not 0<=(t-checked).total_seconds()<=7200:return None
    teams=row.get('starters')
    if not isinstance(teams,list) or len(teams)!=2:return None
    for side in teams:
        if not isinstance(side,list) or len(side)!=11:return None
        if not all(isinstance(x,list) and len(x)==2 and isinstance(x[0],str) and re.fullmatch('[1-9][0-9]{0,2}',x[0])
                   and isinstance(x[1],str) and 0<len(x[1].strip())<=90 for x in side):return None
        if len({x[0] for x in side})!=11 or len({x[1] for x in side})!=11:return None
    return dict(l=[['',side] for side in teams],xiUrl=row['url'],xiChecked=row['checked'])


def collect(key,game):
    path = game[4]
    if not re.fullmatch('/matches/[a-zA-Z0-9/-]+#'+re.escape(key),path):
        raise ValueError('Unexpected fixture URL')
    data = page(path,'m'+key)
    if str(data['general']['matchId']) != key:
        raise ValueError('Unexpected event')
    return extract(key,game,data)


if __name__ == '__main__':
    from matchday import run
    run()
