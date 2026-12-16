"""Store competition facts separately from standings and load reports on demand."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import time
from datetime import datetime
import json
import re
from matchday import extract, timeline
from update_leagues import KST, stamp, compact, page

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
    if result.get('shootout'):
        kicks=[e for e in raw if e.get('isPenaltyShootoutEvent') and type(e.get('isHome'))==bool]
        if mid in ('6003676','1000025099','6615124','1000017556'):
            print('Shootout fields',mid,compact(st)[:430],compact(d['header'].get('teams'))[:500],list(facts.get('events') or {}),list(facts),compact(kicks[-1:])[:460])
        goals=[0,0]
        for e in kicks:
            if e.get('type')=='Goal':goals[int(not e['isHome'])]+=1
        if len(kicks)>=6 and goals[0]!=goals[1] and all(e.get('type') in ('Goal','MissedPenalty','PenaltyMissed') for e in kicks):
            result.setdefault('pens',goals)
        for k in ('penaltyScore','penalties','penScore','penaltyShootout'):
            for source in (meta,st,st.get('reason') or {},facts,facts.get('events') or {}):
                x=pair(source.get(k))
                if x and x[0]!=x[1]:result['pens']=x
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
    retry_file=ROOT/'retry.json'
    retry=json.loads(retry_file.read_text()) if retry_file.exists() else {}
    day=datetime.now(KST).date().isoformat()
    retry={mid:t for mid,t in retry.items() if t==day}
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
            if mid not in retry and (mid not in rows or (rows[mid].get('shootout') and not rows[mid].get('pens'))):
                queue.append((key,g))
    def priority(job):
        k,g=job
        return (g[4] in snapshots[k],g[4] in data[k].get('decisions',{}),g[0])
    queue.sort(key=priority,reverse=True)
    # Fair rotation among competitions, plus recent games. Bound extra work per collector run.
    picks=[]
    for key in data:
        picks.extend([x for x in queue if x[0]==key][:3])
    picks.extend(x for x in queue if x not in picks)
    deadline=time.monotonic()+65
    def collect(job):
        if time.monotonic()>deadline:return False
        key,g=job
        try:
            return report(key,g,fetch(g[6],'m'+g[4]))
        except Exception as ex:
            print('Cup detail skipped',g[4],str(ex)[:90])
    with ThreadPoolExecutor(4) as pool:
        for (key,g),rec in zip(picks[:36],pool.map(collect,picks[:36])):
            if rec is False:continue
            if rec:
                snapshots[key][g[4]]=rec
                if rec.get('pens') or not rec.get('shootout'):continue
            retry[g[4]]=day
    if retry or retry_file.exists():retry_file.write_text(compact(retry)+'\n')
    for key,rows in snapshots.items():
        path=ROOT/(key+'.json')
        if rows or path.exists():path.write_text(compact(rows)+'\n')
    print('Cup reports',sum(map(len,snapshots.values())),'pending at start',len(queue))
