"""Incrementally enrich squad records. Keep the directory independent of profile availability."""
from concurrent.futures import ThreadPoolExecutor
from datetime import date, timedelta
from pathlib import Path
import json
import re
import time

from update_leagues import TODAY, compact, page

ROOT = Path('teams/data41')
OUT = ROOT/'players75'
LEAGUES = ('kor.1','kor.2','eng.1','esp.1','ger.1','ita.1','fra.1','other')

def read(path):
    return json.loads(Path(path).read_text('utf8'))

def integer(n):
    return int(n) if re.fullmatch(r'\d{1,4}',str(n)) else None

def parse(pid, tid, data):
    if (str(data['id']) != pid or data.get('isCoach') or
        str(data['primaryTeam']['teamId']) != tid):
        raise ValueError('wrong player or team')
    rows, moves = [], []
    senior=((data.get('careerHistory') or {}).get('careerItems') or {}).get('senior') or {}
    for r in senior.get('seasonEntries') or []:
        if not r.get('team') or not re.fullmatch(r'\d{4}(/\d{2,4})?',str(r.get('seasonName'))):
            continue
        rows.append([r['seasonName'],r['team'],*[integer(r.get(k)) for k in ('appearances','goals','assists')]])
    for r in data.get('transfers') or []:
        day=r.get('transferDate')
        if day and r.get('fromClub') and r.get('toClub') and date.fromisoformat(day).isoformat()<=TODAY:
            moves.append([day,r['fromClub'],r['toClub'],bool(r.get('onLoan'))])
    if not rows and not moves:
        return None
    info={x.get('title'):x.get('value') or {} for x in data.get('playerInformation') or []}
    height=integer(info.get('Height',{}).get('numberValue'))
    foot=next((v.get('key') for v in info.values() if v.get('key') in ('left','right','both')),None)
    return dict(id=pid,team=tid,day=TODAY,rows=rows[:10],moves=sorted(moves,reverse=True)[:10],
                height=height if height and 120<=height<=230 else None,foot=foot)

def run(limit=12, seconds=25, fetch=page):
    OUT.mkdir(exist_ok=True,parents=True)
    registry={}
    first=[]
    for code in LEAGUES:
        for team in read(ROOT/(code+'.json')).values():
            ranked=sorted((r for r in team['roster'] if r[0]!='coach' and str(r[4]).isdigit()),
                          key=lambda r: (r[5][0] or 0,r[5][2] or 0),reverse=True)
            if ranked:first.append(str(ranked[0][4]))
            for row in ranked:registry[str(row[4])]=str(team['id'])
    known=read(ROOT/'season47/careers.json')
    covered={str(x['id']) for x in known.values()}
    featured=[]
    for p in read('players/atlas/pool.json')['players']:
        if p.get('profile',{}).get('team'):
            registry.setdefault(str(p['id']),str(p['profile']['team']))
            featured.append(str(p['id']))
    paths=[OUT/(str(i)+'.json') for i in range(16)]
    shards=[read(p) if p.exists() else {} for p in paths]
    old={k:v for shard in shards for k,v in shard.items()}
    # Keep failed attempts out of the next batch without overwriting verified rows.
    retry=OUT/'retry.json'
    skipped=read(retry) if retry.exists() else {}
    skipped={k:d for k,d in skipped.items() if d>=TODAY}
    order=dict.fromkeys(featured+first+list(registry))
    cutoff=(date.fromisoformat(TODAY)-timedelta(days=14)).isoformat()
    def checked(k):
        v=old.get(k,{})
        return v.get('day','') if v.get('team')==registry[k] else ''
    due=[k for k in order if k in registry and k not in covered and k not in skipped and checked(k)<cutoff]
    due.sort(key=checked)
    deadline=time.monotonic()+seconds
    def collect(k):
        if time.monotonic()>deadline:return None
        try:
            return parse(k,registry[k],fetch('/players/'+k,'p'+k)['data']) or False
        except Exception as exc:
            print('Profile retained',k,type(exc).__name__,flush=True)
            return False
    changed=set()
    picks=due[:limit]
    with ThreadPoolExecutor(3) as pool:
        for k,r in zip(picks,pool.map(collect,picks)):
            if r is None:continue
            if not r:
                skipped[k]=TODAY
                continue
            i=int(k)%16
            shards[i][k]=r
            changed.add(i)
    for i in changed:paths[i].write_text(compact(shards[i])+'\n',encoding='utf8')
    if skipped or retry.exists():retry.write_text(compact(skipped)+'\n',encoding='utf8')
    print('Player histories',sum(map(len,shards)),'additional,',len(covered),'existing')

if __name__=='__main__':run()
