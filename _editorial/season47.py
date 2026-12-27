"""Daily competition schedules, leaderboards and registered Korean player careers."""
import concurrent.futures as futures
import gzip,json,re,subprocess
from pathlib import Path
from datetime import date
from update_leagues import CODES,MAP,TODAY,compact,page,stamp,recent_form,retired_fixture
import season161 as seasons
import update_leagues as feeds
import cups172

ROOT=Path('teams/data41/season47')
METRICS=('goals','goal_assist','_goals_and_goal_assist','rating','clean_sheet')

def read(path):
    return json.loads(Path(path).read_text())

def stats(url,key):
    b=subprocess.check_output(['curl','-fsS','--max-time','18','--compressed',url])
    return json.loads(gzip.decompress(b) if b.startswith(b'\x1f\x8b') else b)

def league(k,teams,fetch,readstats,old,data=None):
    data=data or fetch('/leagues/'+k+'/overview','l'+k)
    if k=='130':
        from update_leagues import validate_mls
        validate_mls(data)
    season=seasons.validate_header(k,data,old.get('season'))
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
        if a not in teams or b not in teams:raise ValueError('unknown team')
        t=stamp(status['utcTime'])
        score=status['scoreStr'].replace(' ','') if status.get('finished') else ''
        if not str(mid).isdigit() or a==b or (score and not re.fullmatch(r'\d{1,2}-\d{1,2}',score)):
            raise ValueError('invalid game')
        if str(mid) in games:raise ValueError('duplicate fixture')
        games[str(mid)]=[t,int(a),int(b),score,int(mid)]
    if not games:raise ValueError('empty schedule')
    if old.get('season')==season:
        for t,a,b,score,mid in old['games']:
            if score and (str(mid) not in games or games[str(mid)][1:4]!=[a,b,score]):
                raise ValueError('completed game changed')
    calendar=dict(base,games=sorted(games.values()),teams=teams,interruptions=interruptions,tentative=tentative)
    if not any(row[3] for row in games.values()):
        return calendar,dict(base,boards=[[] for _ in METRICS])
    try:
        boards=[]
        # A league can publish its new calendar while still serving old top scorers.
        tournament=next(s['TournamentId'] for s in data['stats']['seasonStatLinks']
                        if s['Name']==season and str(s['TemplateId'])==k)
        for i,name in enumerate(METRICS):
            src=next(s for s in data['stats']['players'] if s['fetchAllUrl'].endswith('/'+name+'.json'))
            url=src['fetchAllUrl']
            if not re.fullmatch(r'https://data\.fotmob\.com/stats/'+k+r'/season/\d+/'+name+r'\.json',url):
                raise ValueError('unexpected stats URL')
            if url.split('/')[-2]!=str(tournament):raise ValueError('leaderboard season mismatch')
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

def career(pid,team,fetch,prior=None):
    d=fetch('/players/'+pid,'p'+pid)['data']
    if str(d['id'])!=pid or str(d['primaryTeam']['teamId'])!=str(team):raise ValueError('player mismatch')
    rows=[]
    from season106 import CLUB_IDS as clubs,collect
    for row in d['careerHistory']['careerItems']['senior']['seasonEntries'][:8]:
        if row['teamId'] not in clubs:continue
        row=cups172.season_entry(pid,row)
        rows.append([row['seasonName'],row['team']]+[int(row[x]) if str(row.get(x)).isdigit() else None for x in ('appearances','goals','assists')])
    if int(team) not in clubs:raise ValueError('review new team')
    if not rows:raise ValueError('empty career')
    moves=[]
    for v in d.get('transfers') or []:
        if not (v.get('transferDate') and v.get('fromClub') and v.get('toClub')):continue
        if date.fromisoformat(v['transferDate']).isoformat()<=TODAY:
            moves.append([v['transferDate'],v['fromClub'],v['toClub'],bool(v.get('onLoan'))])
    form=[[v['minutesPlayed'],v['goals'],v['assists']] for v in d.get('recentMatches',[])
          if not retired_fixture(v) and str(v['teamId'])==str(team) and v.get('playedInMatch') and
          all(isinstance(v.get(k),int) and v[k]>=0 for k in ('minutesPlayed','goals','assists'))][:5]
    # Today's live fixtures must first go through the verified player result feed.
    history=[g for g in recent_form(d,int(team),12)['games'] if g['date']<TODAY][:10]
    try:ledger=collect(d,team,prior)
    except (KeyError,ValueError,TypeError,IndexError) as e:
        print('::warning::Retained prior match history',pid,str(e)[:70])
        ledger=None
    return dict(day=TODAY,id=pid,rows=rows,form=form,moves=sorted(moves,reverse=True)[:6],
                history=dict(id=pid,team=str(team),games=history),ledger=ledger)

def collect_league(key,old,directory,fetch,readstats):
    # Standings and calendar come from one response, including on a season boundary.
    data=fetch('/leagues/'+key+'/overview','l'+key)
    rows=seasons.validate_source(key,data,old.get('season'))
    code=next((code for code,n in CODES.items() if str(n)==key),None)
    if code:
        names={}
        for row in rows:
            tid=str(row['id'])
            name=directory.get(tid) or feeds.CUP_NAMES.get(tid) or row.get('name')
            if not name or not isinstance(name,str) or not name.strip():raise ValueError('missing club name')
            names[tid]=name.strip()
        feed=feeds.league(code,data,names)[1]
    else:
        feed=feeds.competition(int(key),data)
        names={i:r[0] for i,r in feed['teams'].items()}
    calendar,board=league(key,names,fetch,readstats,old,data)
    seasons.validate_change(key,old,calendar)
    return calendar,board,feed


def refresh_leagues(cal,rank,fetch,readstats,force=False):
    state=seasons.state()
    cups=read(seasons.CUPS)
    groups={str(n):code for code,n in CODES.items()}
    groups.update({k:None for k in ('42','73','130','223')})
    directory={i:name for key,league in cal.items() if key in groups for i,name in league['teams'].items()}
    clubs=json.JSONDecoder().raw_decode(Path('teams/roster30.js').read_text().split('window.ccClubs30=',1)[1])[0]
    directory.update({i:clubs[slug]['name'] for i,slug in MAP.items() if slug in clubs})
    def due(key):
        old=cal.get(key,{})
        return (force or not old or old.get('day')!=TODAY or rank.get(key,{}).get('day')!=TODAY
                or rank.get(key,{}).get('season')!=old['season'] or
                (not groups[key] and cups[key]['season']!=old['season']))
    pending={k for k in groups if due(k)}
    if not pending:return
    if pending & seasons.KOREA:pending.update(seasons.KOREA)
    candidates={}
    with futures.ThreadPoolExecutor(4) as pool:
        jobs={key:pool.submit(collect_league,key,cal.get(key,{}),directory,fetch,readstats) for key in sorted(pending)}
        for key,job in jobs.items():
            try:
                current,leaders,feed=job.result()
                code=groups[key]
                prior=state[code] if code else cups[key]
                old=cal.get(key,{})
                if prior.get('season',old.get('season'))!=old.get('season') or prior.get('day','')>TODAY:
                    raise ValueError('inconsistent previous standings')
                if code and old.get('season')==current['season']:
                    if any(feed['table'][team][1]<line[1] for team,line in prior['table'].items()):
                        raise ValueError('older standings')
                elif not code:feeds.validate_transition(int(key),prior,feed)
                if not leaders:
                    if rank.get(key,{}).get('season')==current['season']:leaders=rank[key]
                    else:leaders=dict(season=current['season'],day='',boards=[[] for _ in METRICS])
                candidates[key]=(current,leaders,feed)
            except Exception as exc:
                print('::warning::Retained season data',key,str(exc)[:120])
    return install(candidates,cal,rank,state,cups,groups)


def install(candidates,cal,rank,state,cups,groups):
    # A promotion cannot leave a club playing in both divisions even if one request failed.
    if any(k in candidates and candidates[k][0]['season']!=cal[k]['season'] for k in seasons.KOREA):
        pair=[candidates[k][0] for k in seasons.KOREA if k in candidates]
        if (len(pair)!=2 or pair[0]['season']!=pair[1]['season'] or
                pair[0]['teams'].keys() & pair[1]['teams'].keys() or
                sum(len(v['teams']) for v in pair)<sum(len(cal[k]['teams']) for k in seasons.KOREA)-1):
            for k in seasons.KOREA:candidates.pop(k,None)
            print('::warning::K League transition waits for consistent K1 and K2 calendars')
    calendars=dict(cal);leaders=dict(rank);tables=dict(state);competitions=dict(cups)
    docs={}
    for key,(current,board,feed) in candidates.items():
        code=groups[key]
        prior=state[code] if code else cups[key]
        old=cal.get(key)
        if old and old['season']!=current['season']:
            path=seasons.ARCHIVE/(seasons.archive_name(key,old['season'])+'.json')
            snapshot={'calendar':old,'leaders':rank[key],('state' if code else 'cup'):prior}
            if snapshot['leaders']['season']!=old['season']:raise ValueError('previous leaderboard mismatch')
            if path.exists() and read(path)!=snapshot:raise ValueError('refusing to overwrite '+path.name)
            docs[path]=snapshot
        calendars[key]=current
        leaders[key]=board
        if code:
            # Keep newly completed games eligible for the regular match report collector.
            retry=[mid for mid,g in feed['games'].items() if g[3] and
                   (mid in prior.get('retry',[]) or not prior['games'].get(mid,[0,0,0,[]])[3])]
            if retry:feed['retry']=retry
            tables[code]=feed
        else:competitions[key]=feed
    changes=seasons.moves(cal,calendars)
    if changes:print('Season club changes (previous, current)',compact(changes))
    docs[seasons.ARCHIVE/'index.json']=seasons.archive_index(docs)
    docs.update({ROOT/'calendar.json':calendars,ROOT/'leaders.json':leaders,seasons.STATE:tables,seasons.CUPS:competitions})
    seasons.publish(docs)
    cal.update(calendars);rank.update(leaders)
    return changes


def run(fetch=page,readstats=stats):
    ROOT.mkdir(exist_ok=True,parents=True)
    paths=[ROOT/(name+'.json') for name in ('calendar','leaders','careers')]
    cal,rank,people=[read(p) if p.exists() else {} for p in paths]
    refresh_leagues(cal,rank,fetch,readstats)
    registered={key:(str(pid),team) for key,(pid,_,team) in read('_editorial/korean_ids.json').items()}
    extra={str(p['id']):(str(p['id']),p['profile']['team']) for p in read('players/atlas/pool.json')['players'] if p.get('kr')}
    if len(registered)!=21 or len(extra)!=11:raise ValueError('review roster')
    registered.update(extra)
    import season106
    ledger=read(season106.FILE) if season106.FILE.exists() else {}
    ledger={k:v for k,v in ledger.items() if k in registered and v['id']==str(registered[k][0])}
    history_path=ROOT/'form99.json'
    history=read(history_path) if history_path.exists() else {}
    history={k:v for k,v in history.items() if k in registered and (v['id'],v['team'])==tuple(map(str,registered[k]))}
    people={k:v for k,v in people.items() if k in registered and v['id']==registered[k][0]}
    with futures.ThreadPoolExecutor(4) as pool:
        jobs={k:pool.submit(career,*v,fetch,ledger.get(k)) for k,v in registered.items()
              if people.get(k,{}).get('day')!=TODAY or k not in history or ledger.get(k,{}).get("day")!=TODAY or ledger.get(k,{}).get("team")!=str(v[1])}
        for k,job in jobs.items():
            try:
                person=job.result()
                snapshot=person.pop('ledger')
                if snapshot:ledger[k]=snapshot
                latest=person.pop('history')
                if latest['games']:history[k]=latest
                people[k]=person
            except Exception as exc:print('::warning::Retained season data',k,str(exc)[:90])
    cups172.apply(ledger,history)
    for path,doc in zip([paths[2],history_path],[people,dict(sorted(history.items()))]):
        if doc and (not path.exists() or read(path)!=doc):path.write_text(compact(doc)+'\n')
    try:season106.save(ledger)
    except Exception as exc:print('::warning::Retained player match ledger',str(exc)[:100])
    try:
        from highlights52 import weekly
        weekly(ROOT,TODAY,CODES,compact)
    except Exception as exc:
        print('::warning::Retained weekly records',str(exc)[:80])
    print('Schedules, leaderboards, careers:',len(cal),len(rank),len(people))

if __name__=='__main__':run()
