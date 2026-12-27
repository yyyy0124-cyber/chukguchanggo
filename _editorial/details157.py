"""Fetch selected completed fixtures into a local cache. Never touch the live feed."""
from concurrent.futures import ThreadPoolExecutor
import json, time, re, subprocess
from pathlib import Path
from matchday import player_rows, SIDES
from reports127 import numbers, ACTIVE
from update_leagues import page, stamp

def extract(data, player, game):
    key=game['id']
    pid=player['pid']
    if not key.isdigit() or game['status'] not in ACTIVE or type(game.get('home')) is not bool:return {}
    meta=data['general']
    status=data['header']['status']
    if not status.get('finished') or any(status.get(k) or meta.get(k) for k in ('cancelled','abandoned','postponed')):return {}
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
    return {k:v for k,v in values.items() if k not in ('minutes','rating','goals','assists')}

def collect(people,folder,limit,recent=None):
    folder.mkdir(exist_ok=True,parents=True)
    fixtures={}
    for player in people:
        for g in player['games']:
            if g['status'] in ACTIVE and g['id'].isdigit() and g.get('kickoff') and g.get('opponentId'):
                fixtures.setdefault(g['id'],[]).append((player,g))
    order=[]
    for p in people:
        games=[g for g in p['games'] if g['status'] in ACTIVE][:recent]
        ids=[g['id'] for g in games if g['id'] in fixtures and
             'defensiveActions' not in g['stats'] and not (folder/(g['id']+'.json')).exists()]
        order.extend(enumerate(ids))
    keys=list(dict.fromkeys(k for _,k in sorted(order,key=lambda pair:pair[0])))[:limit]
    def fetch(key):
        try:
            data=page('/match/'+key,'m'+key,deadline=time.monotonic()+12)
            records=[]
            for p,g in fixtures[key]:
                values=extract(data,p,g)
                if values:
                    records.append([p['pid'],g['kickoff'],g['team'],g['opponentId'],g['score'],g['stats']['minutes'],values])
            (folder/(key+'.json')).write_text(json.dumps(records,ensure_ascii=False),encoding='utf8')
            return len(records)
        except (ValueError,TypeError,KeyError,IndexError,OSError,subprocess.SubprocessError):
            return -1
    with ThreadPoolExecutor(2) as pool:
        good=bad=0
        for start in range(0,len(keys),2):
            batch=list(pool.map(fetch,keys[start:start+2]))
            good+=sum(max(n,0) for n in batch)
            bad=bad+len(batch) if all(n<0 for n in batch) else 0
            if bad>=6:break
            if start%20==0:print(start+len(batch),'checked,',good,'verified',flush=True)
            time.sleep(.65)
        print('Verified',good,'appearances',flush=True)

def apply(people,folder):
    added=0
    for p in people:
        for g in p['games']:
            if g['status'] not in ACTIVE or not g['id'].isdigit():continue
            file=folder/(g['id']+'.json')
            if not file.exists():continue
            identity=[p['pid'],g.get('kickoff'),g['team'],g.get('opponentId'),g['score'],g['stats'].get('minutes')]
            for row in json.loads(file.read_bytes()):
                if row[:-1]!=identity:continue
                current=g['stats']
                merged=numbers({**row[-1],**current,'status':g['status']},[])
                if current.items()<merged.items():
                    g['stats']=merged
                    g['statsSource']='https://www.fotmob.com/match/'+g['id']
                    added+=1
    return added

if __name__=='__main__':
    import argparse
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder',type=Path)
    parser.add_argument('--limit',type=int,default=32)
    parser.add_argument('--recent',type=int,help='Only inspect the most recent N appearances per player')
    parser.add_argument('--apply',action='store_true')
    args=parser.parse_args()
    book=Path('records/archive135.json')
    data=json.loads(book.read_bytes())
    if args.apply:
        from records99 import write,compact
        print('Added',apply(data['players'],args.folder))
        write(book,compact(data)+'\n')
    else:collect(data['players'],args.folder,args.limit,args.recent)
