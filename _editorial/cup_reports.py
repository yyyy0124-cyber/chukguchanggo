"""Store competition facts separately from standings and load reports on demand."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import time
import json
import re
from matchday import extract, timeline
from update_leagues import stamp, compact, page

ROOT = Path('teams/data41/cup-reports')
LABELS = {'BallPossesion':'점유율','expected_goals':'기대 득점','total_shots':'슈팅',
          'ShotsOnTarget':'유효 슈팅','big_chance':'결정적 기회','corners':'코너킥',
          'yellow_cards':'경고','red_cards':'퇴장'}

def pair(value):
    if isinstance(value,(list,tuple)) and len(value)==2:
        value='-'.join(map(str,value))
    if isinstance(value,str) and re.fullmatch(r'\d{1,2}\s*[-:]\s*\d{1,2}',value):
        return list(map(int,re.findall(r'\d+',value)))

def outcome(st,sides):
    code=str((st.get('reason') or {}).get('short','')).upper()
    info={}
    if code in ('AET','ET'):info['extra']=True
    if code in ('PEN','PENS','AP','PEN.'):info['shootout']=True
    for raw in [st.get('penalties'),st.get('penaltyScoreStr'),st.get('penScoreStr')]+[
            [s.get(field) for s in sides] for field in ('penScore','penalties','penaltyScore')]:
        score=pair(raw)
        if score and score[0]!=score[1] and pair(st.get('scoreStr')):
            info.update(shootout=True,pens=score)
            break
    return info

def report(key,g,d):
    t,a,b,score,mid,stage,path=g
    meta=d['general']
    st=d['header']['status']
    if (str(meta['matchId'])!=mid or [str(meta[s]['id']) for s in ('homeTeam','awayTeam')]!=[a,b]
        or key not in {str(meta.get(k)) for k in ('leagueId','parentLeagueId')}
        or stamp(meta['matchTimeUTCDate'])!=t or not st.get('finished') or pair(st.get('scoreStr'))!=pair(score)
        or any(st.get(k) for k in ('cancelled','abandoned','postponed'))):
        raise ValueError('different fixture or score')
    content=d['content']
    result=outcome(st,d['header'].get('teams') or [])
    periods=(content.get('stats') or {}).get('Periods') or {}
    stats={}
    for section in (periods.get('All') or {}).get('stats') or []:
        for item in section.get('stats') or []:
            v=item.get('stats') or []
            if item.get('key') in LABELS and len(v)==2 and all(re.fullmatch(r'\d+(?:\.\d+)?',str(x)) for x in v):
                stats[LABELS[item['key']]]=v
    if stats:result['stats']=stats
    events,complete=timeline(content,pair(score))
    if events:result['events']=events
    facts=content.get('matchFacts') or {}
    raw=(facts.get('events') or {}).get('events') or []
    if any(e.get('type')=='Half' and e.get('time')==120 for e in raw) or any(e[0]>90 for e in events):
        result['extra']=True
    if result.get('extra') and complete:
        ninety=[0,0]
        for minute,_,side,kind,*rest in events:
            if minute<=90 and kind in ('득점','자책골','PK 득점'):ninety[side]+=1
        if ninety[0]==ninety[1]:result['regular']=ninety
    lineup=extract(mid,[t,a,b,'x'+key,path,score],d)
    if isinstance(lineup,dict):result['lineup']=lineup['l']
    return dict(result,fixture=g[:4])

def update(data,fetch=page):
    ROOT.mkdir(parents=True,exist_ok=True)
    snapshots={}
    queue=[]
    for key,cup in data.items():
        path=ROOT/(key+'.json')
        saved=json.loads(path.read_text()) if path.exists() else {}
        rows=snapshots[key]={}
        for g in cup['games']:
            mid=g[4]
            if not g[3] or not re.fullmatch('/matches/[a-zA-Z0-9/-]+#'+mid,g[6]):continue
            if saved.get(mid,{}).get('fixture')==g[:4]:
                rows[mid]=saved[mid]
            else:
                queue.append((key,g))
    queue.sort(key=lambda x:x[1][0],reverse=True)
    # Fair rotation among competitions, plus recent games. Bound extra work per collector run.
    picks=[]
    for key in data:
        picks.extend([x for x in queue if x[0]==key][:3])
    picks.extend(x for x in queue if x not in picks)
    deadline=time.monotonic()+65
    def collect(job):
        if time.monotonic()>deadline:return
        key,g=job
        try:
            return report(key,g,fetch(g[6],'m'+g[4]))
        except Exception as ex:
            print('Cup detail skipped',g[4],str(ex)[:90])
    with ThreadPoolExecutor(4) as pool:
        for (key,g),rec in zip(picks[:36],pool.map(collect,picks[:36])):
            if rec:snapshots[key][g[4]]=rec
    for key,rows in snapshots.items():
        path=ROOT/(key+'.json')
        if rows or path.exists():path.write_text(compact(rows)+'\n')
    print('Cup reports',sum(map(len,snapshots.values())),'pending at start',len(queue))
