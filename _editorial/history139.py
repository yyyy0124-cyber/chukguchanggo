"""Import completed seasons, preserving FotMob IDs, home order and Korean kickoff time."""
from pathlib import Path
from datetime import date
from concurrent.futures import ThreadPoolExecutor
import json,re
from update_leagues import page,stamp

SIZES={'47':20,'87':20,'54':18,'55':20,'53':18}
OUT=Path('records/history139.json')

def parse(code,season,data):
    info=data['details']
    if str(info['id'])!=code or info['selectedSeason']!=season:
        raise ValueError((code,season,'wrong competition or season'))
    n=SIZES[code]
    pairs=set()
    teams=set()
    games={}
    awarded=[]
    for row in data['fixtures']['allMatches']:
        state=row['status']
        if not state.get('finished') or any(state.get(k) for k in ('cancelled','postponed','matchDateTbd','matchTimeTbd')):
            continue
        score=str(state.get('scoreStr','')).replace(' ','')
        if not re.fullmatch(r'\d{1,2}-\d{1,2}',score):continue
        when=stamp(state['utcTime'])
        a,b,mid=int(row['home']['id']),int(row['away']['id']),int(row['id'])
        if min(a,b,mid)<1 or a==b or not season[:4]+'-07'<=when[:7]<=season[-4:]+'-06':
            raise ValueError((code,season,mid))
        if mid in games or mid in awarded or (a,b) in pairs:raise ValueError(('duplicate',mid))
        if state.get('awarded'):awarded.append(mid)
        else:games[mid]=[when,a,b,score,mid]
        pairs.add((a,b));teams.update((a,b))
    if len(teams)!=n or len(pairs)!=n*(n-1):
        raise ValueError((code,season,len(teams),len(games),'incomplete season'))
    return sorted(games.values()),awarded

def collect(args):
    code,year=args
    season=str(year)+'/'+str(year+1)
    path='/leagues/'+code+'/overview?season='+season.replace('/','%2F')
    data=page(path,'league-'+code+'-'+str(year))
    games,awarded=parse(code,season,data)
    print(code,season,len(games),flush=True)
    return code,dict(season=season,source='https://www.fotmob.com'+path,games=games,awarded=awarded)

def build():
    latest=date.today()
    year=latest.year-(1 if latest.month>=7 else 2)
    output={code:[] for code in SIZES}
    with ThreadPoolExecutor(max_workers=3) as pool:
        for code,row in pool.map(collect,[(k,y) for k in SIZES for y in (year,year-1)]):
            output[code].append(row)
    tmp=OUT.with_suffix('.tmp')
    tmp.write_bytes((json.dumps(output,separators=(',',':'))+'\n').encode())
    tmp.replace(OUT)

if __name__=='__main__':build()
