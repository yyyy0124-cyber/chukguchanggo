"""Check and publish a league calendar, standings and leaders as one generation."""
import json
import os
import re
import tempfile
from collections import Counter
from datetime import datetime, timedelta
from pathlib import Path

ROOT=Path('teams/data41/season47')
ARCHIVE=ROOT/'archive'
STATE=Path('pulse/state.js')
CUPS=Path('pulse/cups.json')
PREFIX='window.ccSeason34='
KOREA={'9080','9116'}
EUROPE={'47','87','54','55','53'}
SIZES={'47':20,'87':20,'54':18,'55':20,'53':18,'223':20,'42':36,'73':36}
SPRINT='2027'


def require(condition,message):
    if not condition:raise ValueError(message)


def valid_season(key,season):
    parts=season.split('/')
    if not all(re.fullmatch('20[0-9]{2}',v) for v in parts):return False
    single=key in KOREA or key=='130' and parts[0]<=SPRINT and len(parts)==1
    if single:return len(parts)==1
    return (len(parts)==2 and int(parts[0])+1==int(parts[1])
            and (key!='130' or parts[0]>=SPRINT))


def successor(key,old):
    require(valid_season(key,old),'invalid previous season')
    if key=='130' and old==SPRINT:return f'{old}/{int(old)+1}'
    year=int(old[:4])+1
    if key in KOREA or key=='130' and year<=int(SPRINT):return str(year)
    return f'{year}/{year+1}'


def validate_header(key,data,prior=None):
    info=data['details']
    season=str(info['selectedSeason'])
    require(str(info['id'])==key and season==str(info['latestSeason']) and valid_season(key,season),
            'invalid competition or stale season')
    if prior and prior!=season:
        require(season==successor(key,prior),'refused skipped or reversed season')
    return season


def player_season(value,prior,team,current,today):
    if not re.fullmatch(r'20\d\d(?:/20\d\d)?',value):return False
    y=int(value[:4])
    if '/' in value and value!=f'{y}/{y+1}':return False
    if prior and (y,'/' in value)<(int(prior[:4]),'/' in prior):return False
    if current:
        # Keep the last complete player record until real statistics appear.
        if value!=current['season']:return value==prior
        return team in current['teams']
    return int(today[:4])-1<=y<=int(today[:4])+1


def divisions(key,data):
    parent=data['table'][0]['data']
    parts=parent.get('tables') or [parent]
    if key in KOREA and parent.get('composite') and len(parts)>1:
        # The first table stops before the final split. Use the two continuing tables.
        ids=lambda group:[str(r['id']) for r in group['table']['all']]
        require(sorted(ids(parts[0]))==sorted(i for group in parts[1:] for i in ids(group)),'incomplete split groups')
        return parts[1:]
    return parts[:2] if key=='130' else [parent]


def validate_source(key,data,prior=None):
    """Compare independent table and fixture evidence before accepting any new membership."""
    season=validate_header(key,data,prior)
    rows=[row for group in divisions(key,data) for row in group['table']['all']]
    clubs={str(r['id']) for r in rows}
    n=len(clubs)
    require(n==len(rows) and all(re.fullmatch('[1-9][0-9]*',tid) for tid in clubs),'duplicate/invalid team')
    if key in SIZES:require(n==SIZES[key],'incomplete league')
    elif key in KOREA:require(10<=n<=22,'unexpected Korean league size')
    elif key=='130':require(30<=n<=40,'incomplete MLS')
    year=int(season[:4])
    start=datetime(year,1 if '/' not in season else 7,1).date()
    end=start.replace(year=year+1)
    seen=set()
    games=Counter()
    results={tid:[] for tid in clubs}
    for m in data['fixtures']['allMatches']:
        mid=str(m['id'])
        require(mid.isdigit() and mid not in seen and re.fullmatch('/matches/[a-zA-Z0-9/-]+#'+mid,m['pageUrl']),
                'invalid or duplicate fixture')
        seen.add(mid)
        a,b=(str(m[side]['id']) for side in ('home','away'))
        require(a!=b and a in clubs and b in clubs,'unknown fixture participants')
        status=m['status']
        if status.get('utcTime'):
            utc=datetime.fromisoformat(status['utcTime'].replace('Z','+00:00'))
            require(utc.tzinfo is not None and start-timedelta(days=1)<=utc.date()<end,'fixture outside season')
        else:
            require(not status.get('finished') and any(status.get(k) for k in ('cancelled','postponed','matchDateTbd')),
                    'fixture without date')
        # Exclude promotion play-offs and knockout matches from the league table.
        rnd=m.get('round')
        if rnd and not str(rnd).isdigit() and rnd!='regular':continue
        games[a,b]+=1
        if status.get('finished'):
            require(not status.get('cancelled') and not status.get('postponed')
                    and re.fullmatch(r'\d{1,2} - \d{1,2}',status.get('scoreStr') or ''),'invalid final')
            h,v=map(int,status['scoreStr'].split(' - '))
            results[a].append((h,v))
            results[b].append((v,h))
    totals=Counter()
    for (a,b),times in games.items():totals[a]+=times;totals[b]+=times
    if key in EUROPE or key=='223':
        require(len(games)==n*(n-1) and max(games.values())==1,'incomplete home/away schedule')
    elif key in KOREA:
        require(all(games[a,b] for a in clubs for b in clubs if a!=b),'incomplete Korean league schedule')
    elif key in {'42','73'}:
        require(all(totals[t]==8 for t in clubs),'incomplete league phase')
    elif key=='130' and season!=SPRINT:
        require(len(set(totals.values()))==1 and len(totals)==n and min(totals.values())>=n-1,
                'incomplete MLS season')
    for row in rows:
        played=results[str(row['id'])]
        gf=sum(h for h,v in played)
        ga=sum(v for h,v in played)
        w=sum(h>v for h,v in played)
        d=sum(h==v for h,v in played)
        require((row['played'],row['wins'],row['draws'],row['losses'],row['goalConDiff'])==
                (len(played),w,d,len(played)-w-d,gf-ga),'standings and results differ')
        if row.get('scoresStr'):
            require(list(map(int,row['scoresStr'].split('-')))==[gf,ga],'goals differ')
        if not row.get('deduction'):
            require(row['pts']==3*w+d,'points differ')
    return rows


def validate_change(key,old,new):
    """A partial next season or a regression is never a replacement snapshot."""
    season=new['season']
    require(valid_season(key,season) and new['teams'] and new['games'],'empty or invalid calendar')
    ids=set()
    for when,a,b,score,mid in new['games']:
        require(mid not in ids and str(a) in new['teams'] and str(b) in new['teams'] and a!=b,'bad fixture identity')
        ids.add(mid)
    if not old:return
    require(new['day']>=old['day'],'older day')
    if old['season']==season:
        require(old['teams'].keys()==new['teams'].keys(),'membership changed within season')
        now={row[4]:row for row in new['games']}
        require(len(now)>=.8*len(old['games']),'calendar shrank')
        for t,a,b,score,mid in old['games']:
            if score:require(mid in now and now[mid][:4]==[t,a,b,score],'confirmed match changed')
        return
    require(season==successor(key,old['season']),'invalid season transition')
    require(not ids.intersection(g[4] for g in old['games']),'reused match ID')
    require(all(g[3] for g in old['games']) and max(g[0] for g in old['games'])<min(g[0] for g in new['games']),
            'previous season not closed')
    if key in KOREA|EUROPE|{'130','223'}:
        require(len(old['teams'].keys() & new['teams'].keys())>=len(old['teams'])*.5,'unrelated participant set')
    if key=='130' and old['season']=='2026':
        require(old['teams'].keys()==new['teams'].keys(),'unverified Sprint conference change')


def moves(before,after):
    def membership(doc):
        result={}
        for code in sorted((EUROPE|KOREA|{'223','130'})&doc.keys()):
            for team in doc[code]['teams']:
                require(team not in result,'club assigned to two divisions')
                result[team]=code
        return result
    prior,current=membership(before),membership(after)
    return {i:[prior.get(i),current.get(i)] for i in sorted(prior.keys()|current.keys()) if prior.get(i)!=current.get(i)}


def state():
    value=STATE.read_text(encoding='utf8')
    require(value.startswith(PREFIX),'unexpected standings format')
    return json.loads(value[len(PREFIX):].strip().rstrip(';'))


def archive_name(key,season):
    require(key.isdigit() and valid_season(key,season),'bad archive key')
    return key+'-'+season.replace('/','-')


def archive_index(entries):
    paths={p.stem:p for p in ARCHIVE.glob('[0-9]*.json')}
    paths.update({p.stem:p for p in entries if p.parent==ARCHIVE and p.stem[0].isdigit()})
    result={}
    for stem,p in sorted(paths.items()):
        saved=entries[p] if p in entries else json.loads(p.read_bytes())
        source=saved['calendar']
        require(stem==archive_name(stem.split('-')[0],source['season']),'archive mismatch')
        result[stem]=[g[4] for g in source['games']]
    return result


def publish(docs):
    """Prepare all bytes first, roll back on write error. CI stages the complete set once."""
    prepared={}
    original={}
    installed=[]
    try:
        for path,obj in docs.items():
            text=json.dumps(obj,ensure_ascii=False,separators=(',',':'))
            if path==STATE:text=PREFIX+text+';'
            raw=(text+('' if path==CUPS else '\n')).encode('utf8')
            current=path.read_bytes() if path.is_file() else None
            if raw==current:continue
            path.parent.mkdir(exist_ok=True,parents=True)
            original[path]=current
            with tempfile.NamedTemporaryFile(dir=path.parent,delete=False) as f:
                prepared[path]=Path(f.name)
                f.write(raw)
        for path,tmp in prepared.items():
            os.replace(tmp,path)
            installed.append(path)
    except Exception:
        for path in reversed(installed):
            if original[path] is None:path.unlink(missing_ok=True)
            else:path.write_bytes(original[path])
        raise
    finally:
        for tmp in prepared.values():tmp.unlink(missing_ok=True)
