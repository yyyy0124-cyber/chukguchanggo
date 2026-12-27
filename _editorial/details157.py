"""Fetch selected completed fixtures into a local cache. Never touch the live feed."""
from concurrent.futures import ThreadPoolExecutor
from datetime import date,timedelta
import json, time, re, subprocess
from pathlib import Path
from matchday import player_rows, SIDES
from reports127 import numbers, ACTIVE
from update_leagues import page, stamp, TODAY

STATE=Path('_editorial/details161.json')
CORE=('touches','completed','passes','chances','tackles','defensiveActions')

def needs(game):
    # Some providers omit shooting metrics entirely. Never treat a missing
    # shot or xG as zero, or request an otherwise complete game every day.
    return (game['status'] in ACTIVE and game['id'].isdigit() and game.get('kickoff')
            and game.get('opponentId') and type(game.get('home')) is bool
            and type(game['stats'].get('minutes')) is int
            and any(k not in game['stats'] for k in CORE))

def extract(data, player, game):
    key=game['id']
    pid=player['pid']
    if not key.isdigit() or game['status'] not in ACTIVE or type(game.get('home')) is not bool:return {}
    meta=data['general']
    status=data['header']['status']
    if status.get('finished') is not True or any(status.get(k) or meta.get(k) for k in ('cancelled','abandoned','postponed')):return {}
    if str(meta['matchId'])!=key or stamp(meta['matchTimeUTCDate'])!=game['kickoff'][:16]:return {}
    ids=[str(meta[s]['id']) for s in SIDES]
    side=int(not game['home'])
    if ids[side]!=game['team'] or ids[1-side]!=game['opponentId'] or ids[0]==ids[1]:return {}
    score=re.fullmatch(r'(\d+)\s*[-–:]\s*(\d+)',status.get('scoreStr',''))
    if not score or '–'.join([score[1+side],score[2-side]])!=game['score']:return {}
    stats=data['content'].get('playerStats') or {}
    candidates=[v for v in stats.values() if str(v.get('id'))==pid]
    if len(candidates)!=1 or str(candidates[0].get('teamId'))!=ids[side]:return {}
    rows=player_rows({'playerStats':{pid:candidates[0]}},ids,{pid})
    if len(rows)!=1:return {}
    values=numbers({'status':game['status']},rows[0])
    if values.get('minutes')!=game['stats'].get('minutes'):return {}
    if any(game['stats'].get(k,v)!=v for k,v in values.items() if k!='rating'):return {}
    return {k:v for k,v in values.items() if k not in ('minutes','goals','assists') and k not in game['stats']}

def pending(people,folder,recent=None,skip=()):
    fixtures={}
    for player in people:
        for g in player['games']:
            if needs(g):
                fixtures.setdefault(g['id'],[]).append((player,g))
    order=[]
    for p in people:
        games=[g for g in p['games'] if g['status'] in ACTIVE][:recent]
        ids=[g['id'] for g in games if g['id'] in fixtures and g['id'] not in skip and
             not (folder/(g['id']+'.json')).exists()]
        order.extend(enumerate(ids))
    return {k:fixtures[k] for _,k in sorted(order,key=lambda pair:pair[0])}

def collect(people,folder,limit,recent=None,*,skip=(),workers=2):
    folder.mkdir(exist_ok=True,parents=True)
    fixtures=pending(people,folder,recent,skip)
    keys=list(fixtures)[:max(0,limit)]
    def fetch(key):
        try:
            data=page('/match/'+key,'m'+key,deadline=time.monotonic()+12)
            records=[]
            for p,g in fixtures[key]:
                values=extract(data,p,g)
                if values:
                    records.append([p['pid'],g['kickoff'],g['team'],g['opponentId'],g['score'],g['stats']['minutes'],values])
            tmp=folder/(key+'.tmp')
            tmp.write_text(json.dumps(records,ensure_ascii=False),encoding='utf8')
            tmp.replace(folder/(key+'.json'))
            return len(records)
        except (ValueError,TypeError,KeyError,IndexError,AttributeError,OSError,subprocess.SubprocessError):
            return -1
    attempts={}
    workers=max(1,min(workers,4))
    with ThreadPoolExecutor(workers) as pool:
        good=bad=0
        for start in range(0,len(keys),workers):
            chunk=keys[start:start+workers]
            batch=list(pool.map(fetch,chunk))
            attempts.update(zip(chunk,batch))
            good+=sum(max(n,0) for n in batch)
            bad=bad+len(batch) if all(n<0 for n in batch) else 0
            if bad>=6:break
            if start%20==0:print(start+len(batch),'checked,',good,'verified',flush=True)
            if start+len(chunk)<len(keys):time.sleep(.65)
        print('Verified',good,'appearances',flush=True)
    return attempts

def apply(people,folder):
    added=0
    for p in people:
        for g in p['games']:
            if g['status'] not in ACTIVE or not g['id'].isdigit():continue
            file=folder/(g['id']+'.json')
            if not file.exists():continue
            identity=[p['pid'],g.get('kickoff'),g['team'],g.get('opponentId'),g['score'],g['stats'].get('minutes')]
            try: rows=json.loads(file.read_bytes())
            except (OSError,ValueError):continue
            if not isinstance(rows,list):continue
            hits=[r[-1] for r in rows if isinstance(r,list) and r[:-1]==identity and isinstance(r[-1],dict)]
            if len(hits)!=1:continue
            current=g['stats']
            details={k:v for k,v in hits[0].items() if k not in ('minutes','goals','assists')}
            merged=numbers({**details,**current,'status':g['status']},[])
            if current.items()<merged.items():
                g['stats']=merged
                g['statsSource']='https://www.fotmob.com/match/'+g['id']
                added+=1
    return added

def cooldown(people,attempts,prior,today):
    """Retry missing statistics later. An outage must not block other games indefinitely."""
    remaining={g['id'] for p in people for g in p['games'] if needs(g)}
    retry={k:v for k,v in prior.items() if k in remaining and v>today}
    for key,count in attempts.items():
        if key not in remaining:continue
        days=2 if count<0 else 30
        retry[key]=(date.fromisoformat(today)+timedelta(days=days)).isoformat()
    return {'day':today,'retry':dict(sorted(retry.items()))}

def refresh(book,folder,limit=8,recent=None,*,state=STATE,today=TODAY):
    """One small batch per Korean day, even if the record job runs many times."""
    from records99 import write,compact
    prior=json.loads(state.read_bytes()) if state.exists() else {}
    if prior.get('day','')>=today or limit<=0:return 0
    data=json.loads(book.read_bytes())
    people=data['players']
    folder=folder/today
    retry=prior.get('retry',{})
    skip={k for k,v in retry.items() if v>today}
    # Workflow push retries can revisit the same day with a fresh checkout.
    # Reuse the temporary files, but check each row against the new snapshot.
    journal=folder/'attempts.json'
    if journal.is_file():
        attempts=json.loads(journal.read_bytes())
    else:
        attempts=collect(people,folder,min(limit,8),recent,skip=skip)
        if attempts:write(journal,compact(attempts)+'\n')
    added=apply(people,folder)
    if added:write(book,compact(data)+'\n')
    if added or attempts:
        write(state,compact(cooldown(people,attempts,retry,today))+'\n')
    return added

if __name__=='__main__':
    import argparse
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder',type=Path)
    parser.add_argument('--limit',type=int,default=32)
    parser.add_argument('--recent',type=int,help='Only inspect the most recent N appearances per player')
    mode=parser.add_mutually_exclusive_group()
    mode.add_argument('--apply',action='store_true')
    mode.add_argument('--refresh',action='store_true',help='Check and merge at most 8 missing fixtures once per Korean day')
    args=parser.parse_args()
    book=Path('records/archive135.json')
    if args.refresh:
        print('Added',refresh(book,args.folder,args.limit,args.recent))
        raise SystemExit
    data=json.loads(book.read_bytes())
    if args.apply:
        from records99 import write,compact
        print('Added',apply(data['players'],args.folder))
        write(book,compact(data)+'\n')
    else:collect(data['players'],args.folder,args.limit,args.recent)
