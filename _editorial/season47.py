"""Daily competition schedules, leaderboards and registered Korean player careers."""
import concurrent.futures as futures
import gzip,json,re,subprocess
from pathlib import Path
from datetime import date
from update_leagues import CODES,MAP,TODAY,compact,page,stamp,recent_form

ROOT=Path('teams/data41/season47')
METRICS=('goals','goal_assist','_goals_and_goal_assist','rating','clean_sheet')

def read(path):
    return json.loads(Path(path).read_text())

def stats(url,key):
    b=subprocess.check_output(['curl','-fsS','--max-time','18','--compressed',url])
    return json.loads(gzip.decompress(b) if b.startswith(b'\x1f\x8b') else b)

def league(k,teams,fetch,readstats,old):
    data=fetch('/leagues/'+k+'/overview','l'+k)
    info=data['details']
    season=info['selectedSeason']
    if str(info['id'])!=k or not re.fullmatch(r'\d{4}(/\d{4})?',season) or season!=info['latestSeason']:
        raise ValueError('competition mismatch')
    base={'season':season,'day':TODAY}
    games={}
    interruptions={}; tentative=[]
    past={str(r[4]):r for r in old.get('games',[])}
    for m in data['fixtures']['allMatches']:
        status=m['status']
        mid=str(m.get('id',''))
        phase=next((k for k in ('cancelled','postponed') if status.get(k)),None)
        if phase or status.get('matchDateTbd'):
            prev=past.get(mid)
            when=prev[0] if prev else stamp(status['utcTime']) if status.get('utcTime') else ''
            ids=[str((m.get(side) or {}).get('id','')) for side in ('home','away')]
            if mid.isdigit():interruptions[mid]=[phase or 'pending',when,*ids]
            continue
        if not status.get('utcTime'):continue
        if status.get('matchTimeTbd'):tentative.append(mid)
        mid=m['id']
        a,b=[str(m[x]['id']) for x in ('home','away')]
        if a not in teams or b not in teams:continue
        t=stamp(status['utcTime'])
        score=status['scoreStr'].replace(' ','') if status.get('finished') else ''
        if not str(mid).isdigit() or a==b or (score and not re.fullmatch(r'\d{1,2}-\d{1,2}',score)):
            raise ValueError('invalid game')
        games[str(mid)]=[t,int(a),int(b),score,int(mid)]
    if not games:raise ValueError('empty schedule')
    if old.get('season')==season:
        for t,a,b,score,mid in old['games']:
            if score and (str(mid) not in games or games[str(mid)][1:4]!=[a,b,score]):
                raise ValueError('completed game changed')
    calendar=dict(base,games=sorted(games.values()),teams=teams,interruptions=interruptions,tentative=tentative)
    try:
        boards=[]
        for i,name in enumerate(METRICS):
            src=next(s for s in data['stats']['players'] if s['fetchAllUrl'].endswith('/'+name+'.json'))
            url=src['fetchAllUrl']
            if not re.fullmatch(r'https://data\.fotmob\.com/stats/'+k+r'/season/\d+/'+name+r'\.json',url):
                raise ValueError('unexpected stats URL')
            result=readstats(url,'l'+k+'r'+str(i))['TopLists'][0]
            if result['StatName']!=name:raise ValueError('unexpected stat')
            rows=[]
            for p in result['StatList']:
                val,pid=p['StatValue'],p['ParticiantId']
                # Rank solely by the selected total and include ties at the cutoff.
                rank=rows[-1][0] if rows and val==rows[-1][1] else len(rows)+1
                if rank>20:break
                if name=='rating':
                    if not 0<val<=10:raise ValueError('invalid rating')
                elif not 0<val==int(val):raise ValueError('invalid total')
                if not (str(pid).isdigit() and rank>0 and p['ParticipantName']):
                    raise ValueError('invalid player')
                if rows and val>rows[-1][1]:
                    raise ValueError('invalid ranking')
                rows.append([rank,round(val,2) if name=="rating" else int(val),pid,p['ParticipantName'],teams.get(str(p['TeamId']),p['TeamName'])])
            if not rows or rows[0][1]!=src['topThree'][0]['value']:raise ValueError('leaders differ')
            boards.append(rows)
        return calendar,dict(base,boards=boards)
    except Exception as exc:
        print('::warning::Retained previous leaders',k,str(exc)[:90])
        return calendar,None

def career(pid,team,fetch):
    d=fetch('/players/'+pid,'p'+pid)['data']
    if str(d['id'])!=pid or str(d['primaryTeam']['teamId'])!=str(team):raise ValueError('player mismatch')
    rows=[]
    # Previously verified European and North American clubs of the current registry.
    clubs={2054260,10188,9987,9925,9773,10235,8687,8638,8683,10189,8602,178475,10194,
           9788,8165,94943,8459,130394,8548,7732,494050,1784557,8658,8271,8262,
           8406,8350,9937,8149,10269,8358,8264,10214,10011,8342,8113,8295,9830,
           10251,9800,9906,9847,8661,10267,10001,8669,8462,10172,158085,9904,
           8196,1346404,1427963,207242,9956,9991,9905,9977,8150,10003,4678,9850,
           9827,867280,8586,9823,9875,8695}
    for row in d['careerHistory']['careerItems']['senior']['seasonEntries'][:8]:
        if row['teamId'] not in clubs:continue
        rows.append([row['seasonName'],row['team']]+[int(row[x]) if str(row.get(x)).isdigit() else None for x in ('appearances','goals','assists')])
    if int(team) not in clubs:raise ValueError('review new team')
    if not rows:raise ValueError('empty career')
    moves=[]
    for v in d.get('transfers') or []:
        if not (v.get('transferDate') and v.get('fromClub') and v.get('toClub')):continue
        if date.fromisoformat(v['transferDate']).isoformat()<=TODAY:
            moves.append([v['transferDate'],v['fromClub'],v['toClub'],bool(v.get('onLoan'))])
    form=[[v['minutesPlayed'],v['goals'],v['assists']] for v in d.get('recentMatches',[])
          if str(v['teamId'])==str(team) and v.get('playedInMatch') and
          all(isinstance(v.get(k),int) and v[k]>=0 for k in ('minutesPlayed','goals','assists'))][:5]
    # Today's live fixtures must first go through the verified player result feed.
    history=[g for g in recent_form(d,int(team),12)['games'] if g['date']<TODAY][:10]
    return dict(day=TODAY,id=pid,rows=rows,form=form,moves=sorted(moves,reverse=True)[:6],
                history=dict(id=pid,team=str(team),games=history))

def run(fetch=page,readstats=stats):
    ROOT.mkdir(exist_ok=True,parents=True)
    paths=[ROOT/(name+'.json') for name in ('calendar','leaders','careers')]
    cal,rank,people=[read(p) if p.exists() else {} for p in paths]
    clubs=json.JSONDecoder().raw_decode(Path('teams/roster30.js').read_text().split('window.ccClubs30=',1)[1])[0]
    groups={str(n):{tid:clubs[slug]['name'] for tid,slug in MAP.items() if clubs.get(slug,{}).get('code')==code} for code,n in CODES.items()}
    groups.update({k:{tid:pair[0] for tid,pair in v['teams'].items()} for k,v in read('pulse/cups.json').items() if k in ('42','73','130','223')})
    registered={key:(str(pid),team) for key,(pid,_,team) in read('_editorial/korean_ids.json').items()}
    extra={str(p['id']):(str(p['id']),p['profile']['team']) for p in read('players/atlas/pool.json')['players'] if p.get('kr')}
    if len(registered)!=21 or len(extra)!=11:raise ValueError('review roster')
    registered.update(extra)
    history_path=ROOT/'form99.json'
    history=read(history_path) if history_path.exists() else {}
    history={k:v for k,v in history.items() if k in registered and (v['id'],v['team'])==tuple(map(str,registered[k]))}
    people={k:v for k,v in people.items() if k in registered and v['id']==registered[k][0]}
    with futures.ThreadPoolExecutor(4) as pool:
        jobs={k:pool.submit(league,k,teams,fetch,readstats,cal.get(k,{})) for k,teams in groups.items()
              if any(obj.get(k,{}).get('day')!=TODAY for obj in (cal,rank))}
        jobs.update({k:pool.submit(career,*v,fetch) for k,v in registered.items() if people.get(k,{}).get('day')!=TODAY or k not in history})
        for k,job in jobs.items():
            try:
                if k in groups:
                    cal[k],board=job.result()
                    if board:rank[k]=board
                else:
                    person=job.result()
                    latest=person.pop('history')
                    if latest['games']:history[k]=latest
                    people[k]=person
            except Exception as exc:print('::warning::Retained season data',k,str(exc)[:90])
    for path,doc in zip(paths+[history_path],[cal,rank,people,dict(sorted(history.items()))]):
        if doc and (not path.exists() or read(path)!=doc):path.write_text(compact(doc)+'\n')
    try:
        from highlights52 import weekly
        weekly(ROOT,TODAY,CODES,compact)
    except Exception as exc:
        print('::warning::Retained weekly records',str(exc)[:80])
    print('Schedules, leaderboards, careers:',len(cal),len(rank),len(people))

if __name__=='__main__':run()
