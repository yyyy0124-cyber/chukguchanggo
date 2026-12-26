"""Keep the ten-match comparison supplement tied to the atlas's verified appearances."""
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import time
from update_leagues import compact, page, stamp, TODAY, retired_fixture

POOL=Path('players/atlas/pool.json')
DEST=Path('records/international139.json')

def anchor(p):
    return [p['profile']['team'],p['recent'],[p['profile'].get('ratings',{}).get(str(row[-1])) for row in p['recent']]]

def build(p,data):
    team=p['profile']['team']
    if p.get('kr') or not p['recent'] or str(data['id'])!=p['id'] or data['primaryTeam']['teamId']!=team:
        raise ValueError('player identity or team')
    verified=[]
    games=[]
    seen=set()
    def rating(value):
        number=float(value or 0)
        return number if 0<number<=10 else None
    for m in data['recentMatches']:
        if m['teamId']!=team or retired_fixture(m):continue
        mid=m['id']
        if type(mid)!=int or mid in seen:raise ValueError('match identity')
        seen.add(mid)
        day=stamp(m['matchDate']['utcTime'])[:10]
        score=[m['homeScore'],m['awayScore']]
        if type(m['isHomeTeam'])!=bool:raise ValueError('venue')
        if not m['isHomeTeam']:score.reverse()
        minutes=m['minutesPlayed']
        if day>TODAY or not all(type(x)==int and x>=0 for x in [*score,minutes]) or not m['opponentTeamName']:
            raise ValueError('incomplete match')
        opponent=m['opponentTeamName']
        rate=rating((m.get('ratingProps') or {}).get('rating'))
        goals,assists=m.get('goals'),m.get('assists')
        if m['playedInMatch']:
            verified.append([day,opponent,score,minutes,goals,assists,mid,rate])
        if not isinstance(m.get('leagueName'),str) or 'friendl' in m['leagueName'].lower():continue
        if not m['playedInMatch'] and minutes:raise ValueError('invalid appearance')
        role=('교체' if m.get('subbedIn') else '선발') if m['playedInMatch'] else ('벤치' if m.get('onBench') else '미출전')
        if not all(v is None or type(v)==int and v>=0 for v in (goals,assists,m.get('yellowCards'),m.get('redCards'))):
            raise ValueError('invalid match stat')
        games.append([day,mid,opponent,m['leagueName'],'–'.join(map(str,score)),role,minutes,goals,assists,rate,m.get('yellowCards'),m.get('redCards')])
    latest=sorted(verified,reverse=True)[:5]
    if [r[:-1] for r in latest]!=p['recent']:raise ValueError('recent results differ')
    marker=anchor(p)
    if [r[-1] for r in latest]!=list(map(rating,marker[-1])):raise ValueError('recent ratings differ')
    games=sorted(games,reverse=True)[:10]
    if not games or len({g[0] for g in games})!=len(games):raise ValueError('ambiguous match dates')
    return {'anchor':marker,'games':games}

def sync(players,current,fetch=page,limit=6):
    # A cache hit means no network work at all for the frequent lineup job.
    result=dict(current)
    due=[p for p in players if not p.get('kr') and p.get('recent') and p['id'].isdigit()
         and current.get(p['id'],{}).get('anchor')!=anchor(p)]
    deadline=time.monotonic()+10
    def collect(p):
        key=p['id']
        if time.monotonic()>=deadline:return
        try:
            data=fetch('/players/'+key,'p'+key,deadline=deadline)['data']
            return build(p,data)
        except Exception as exc:
            print('Comparison retained',key,type(exc).__name__)
    with ThreadPoolExecutor(max_workers=3) as pool:
        for p,row in zip(due[:limit],pool.map(collect,due[:limit])):
            if row:result[p['id']]=row
    return result

if __name__=='__main__':
    current=json.loads(DEST.read_bytes()) if DEST.exists() else {}
    players=json.loads(POOL.read_bytes())['players']
    result=sync(players,current)
    if result!=current:DEST.write_bytes((compact(result)+'\n').encode())
    print('Updated comparison histories',sum(current.get(k)!=v for k,v in result.items()))
