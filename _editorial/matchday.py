"""Collect the match centre and Korean players. Run from the repository root."""
from decimal import Decimal, ROUND_HALF_UP
from contextvars import ContextVar
import concurrent.futures as cf
from datetime import datetime, timedelta
from pathlib import Path
import json, math, os, re, subprocess, sys, time
from lineups import CUPS, TEAM_IDS, TARGET, fixtures as season_fixtures, extract, moment, reviewed_j1
from lineups import league_team_id, season_clubs, season_state
from update_leagues import CODES, KST, compact, page as source_page, retired_cup, retired_fixture, stamp
import tracking97
import contracts159
import coverage101
from korean126 import localize

SIDES = ('homeTeam','awayTeam')
MAX_OPEN_READS=8
MATCH_SECONDS=16
LIVE_INTERVAL=10
GAP_SECONDS=8
_deadline=ContextVar('match_read_deadline',default=None)

def page(url,key):
    return source_page(url,key,deadline=_deadline.get())

def bounded(deadline,call,*args):
    # Covers rechecks and optional player profiles on this worker only.
    token=_deadline.set(deadline)
    try:
        return call(*args)
    finally:
        _deadline.reset(token)

def active_games(games):
    return {k:g for k,g in games.items()
            if not retired_cup(g[3]) and not (len(g)>7 and retired_cup(g[7]))}

def prune_snapshot(data):
    # Backups reuse the last discovery pass even when no new matches are due.
    # Remove fixtures and references together before a watcher or archive sees them.
    removed={k for k,row in data.items() if k.isdigit() and
             (retired_cup(row.get('c')) or retired_cup(row.get('league')))}
    for k in removed:del data[k]
    meta=data.get('_meta',{})
    for field in ('extra','clubGames'):
        if field not in meta:continue
        kept=active_games(meta[field])
        removed.update(meta[field].keys()-kept.keys())
        meta[field]=kept
    if removed:
        for k in removed:meta.get('retry',{}).pop(k,None)
        for player in meta.get('form',{}).values():
            for k in removed:player.get('rows',{}).pop(k,None)

def read(path):
    data=json.loads(Path(path).read_text())
    if Path(path)==TARGET:prune_snapshot(data)
    return data

DOMESTIC = {'132':'잉글랜드 FA컵','133':'잉글랜드 리그컵','138':'스페인 국왕컵',
            '209':'독일 DFB 포칼','141':'코파 이탈리아','9551':'코리아컵'}

def domestic_fixtures(data, translations):
    """Use the same published cup schedule as the home strip and match centre."""
    for code,league in DOMESTIC.items():
        book=data.get(code,{})
        teams=book.get('teams',{})
        for row in book.get('games',[]):
            if len(row)!=7:continue
            t,a,b,score,key,_,path=row
            if key in book.get('interruptions',{}) or a==b or a not in teams or b not in teams:continue
            if not key.isdigit() or not re.fullmatch(r'/matches/[a-zA-Z0-9/-]+#'+key,path):continue
            if not re.fullmatch(r'\d{4}-\d\d-\d\dT\d\d:\d\d',t):continue
            if score and not re.fullmatch(r'\d{1,2}-\d{1,2}',score):continue
            names=[translations.get(n,n) for n in (teams[a][0],teams[b][0])]
            yield key,(t,a,b,'x'+code,path,score,names,league)

def fixtures():
    games=season_fixtures()
    for key,g in domestic_fixtures(read('teams/data41/domestic.json'),read('teams/cup-names.json')):
        games.setdefault(key,g)
    return games

GOALS=('득점','PK 득점','자책골')

def goal_name(name):
    # Older feeds may contain the provider's literal placeholder.
    value=(name or '').strip().upper().replace('&LT;','<').replace('&GT;','>').strip('<> ')
    return '' if value in ('','TBD','TBA','UNKNOWN','UNKNOWN PLAYER','N/A','NA','NULL','UNDEFINED','트브드','미정','?','-','–','—') else name

def event_key(e):
    # An assist is often filled in after the goal. Both names identify a substitution.
    return (*e[:3], 'goal' if e[3] in GOALS else e[3], goal_name(e[4]) if e[3] in GOALS else e[4],
            e[5] if e[3]=='교체' else '')

def goal_changes(before,after):
    """Pair exact goals first, then match corrections within the same team's score."""
    if after.get('complete') is False:return []
    old=list(before.get('verifiedGoals',[e for e in before.get('events',[]) if e[3] in GOALS]))
    fresh=[e for e in after.get('events',[]) if e[3] in GOALS]
    changes=[]
    for e in list(fresh):
        prior=next((x for x in old if event_key(x)==event_key(e)),None)
        if prior is None:continue
        old.remove(prior);fresh.remove(e)
        if prior[3]!=e[3]:changes.append(('득점 정정',e))
    for e in fresh:
        # A change to the scorer, minute, or goal type must not count as a second goal.
        same=[x for x in old if x[2]==e[2]]
        if same:
            prior=min(same,key=lambda x:(x[4]!=e[4],abs(e[0]-x[0]),abs(e[1]-x[1])))
            old.remove(prior)
            changes.append(('득점 정정',e))
        else:changes.append((e[3],e))
    return [('득점 취소',e) for e in old]+changes

def assists(row):
    return {event_key(e):e[5] for e in row.get('verifiedGoals',row.get('events',[]))
            if e[3] in GOALS and goal_name(e[5])}

def starters(row):
    # The compact lineup stores shirt number and name. Ignore order and formation.
    return [sorted(side[1]) for side in row['l']]

def changes(before, after, at, retry=None):
    """Record observations, never infer a wall-clock goal time from a match minute."""
    log=list(before.get('observations',[]))
    gap=age(datetime.fromisoformat(at),before.get('checked'))
    def add(kind, minute='', detail=''):
        entry=[at,kind,str(minute),str(detail),round(gap) if before.get('checked') and 0<=gap<=300 else None]
        if not log or log[-1]!=entry:log.append(entry)
    if retry and not after.get('lastAttempt'):add('재시도 성공','',retry)
    if after.get('clockDelayed') and not before.get('clockDelayed'):add('시계 지연')
    elif before.get('clockDelayed') and not after.get('clockDelayed'):add('시계 복구')
    if after.get('l') and not before.get('l'):add('선발 확인')
    elif after.get('l') and starters(before)!=starters(after):add('선발 정정')
    if after['state']=='in' and before.get('state')!='in':add('진행 확인',after.get('clock',''))
    updates=goal_changes(before,after)
    prior_assists=assists(before)
    seen={event_key(e) for e in before.get('events',[])}
    for e in after.get('events',[]):
        if e[3] in GOALS and after.get('complete'):
            prior=prior_assists.get(event_key(e),'')
            # Resolving an unknown scorer does not create a second assist.
            if not prior and e[4] and e[5]:prior=prior_assists.get((*e[:3],'goal','',''),'')
            if prior!=e[5]:
                detail=(prior+' → '+(e[5] or '취소')) if prior else e[5]
                updates.append(('도움 정정' if prior else '도움',e[:4]+[detail,'']))
        if e[3] not in ('교체','퇴장','경고 누적 퇴장') or event_key(e) in seen:continue
        seen.add(event_key(e))
        updates.append((e[3],e))
    for kind,e in sorted(updates,key=lambda pair:pair[1][:2]):
        minute=str(e[0])+('+'+str(e[1]) if e[1] else '')+'′'
        detail=' → '.join(str(p) for p in reversed(e[4:6]) if p) if kind=='교체' else e[4] or ''
        # Short-lived omissions from the provider do not start a second event.
        if kind in ('교체','퇴장','경고 누적 퇴장') and any(x[1:4]==[kind,minute,detail] for x in log):continue
        if kind in GOALS or kind in ('득점 정정','득점 취소'):detail=goal_name(detail)
        add(kind,minute,detail)
    if after['state']=='post' and before.get('state')!='post':add('종료 확인')
    if after['state']==before.get('state')=='post' and before.get('score')!=after.get('score'):
        add('최종 점수 정정','',' → '.join('-'.join(map(str,r['score'])) for r in (before,after)))
    if after['state']==before.get('state')=='post' and after.get('complete') and not before.get('finalChecked') and not after.get('lastAttempt'):
        add('최종 점수 재확인')
    return log[-40:]

def roster():
    ids = read('_editorial/korean_ids.json')
    players = {}
    for p in read('players/overseas.json')['players']:
        link = ids.get(p['id'])
        if not link or link[1]!=p['club']:
            print('::warning::Review player club mapping',p['id'])
            continue
        players[link[0]] = [p['name'],link[2],p['club'],p['id']]
    for p in read('players/atlas/pool.json')['players']:
        if p['kr'] and p['id'].isdigit() and p.get('profile',{}).get('team'):
            players[p['id']] = [p['name'],str(p['profile']['team']),p.get('clubKo') or p['club'],'atlas/'+p['id']]
    if not players: raise ValueError('No player registry')
    return players

def league_id(item):
    for field in ('parentLeagueId','leagueId'):
        value=str(item.get(field))
        if value.isdigit() and int(value)>0:return value
    return ''

def league_snapshot(data, now):
    league=data.get('mainLeague') or {}
    stats={s.get('localizedTitleId'):s.get('value') for s in league.get('stats') or []}
    values=[stats.get(k) for k in ('matches_uppercase','player_started_matches','goals','assists','minutes_played')]
    if not all(type(x) is int and x>=0 for x in values) or not league.get('season'):return
    return dict(id=league.get('leagueId'),team=str(data['primaryTeam']['teamId']),
                season=league['season'],totals=values,date=now.date().isoformat())

def discover(pid, person, now, data=None):
    if data is None:data=page('/players/'+pid,'p'+pid)['data']
    if str(data['id'])!=pid or str(data['primaryTeam']['teamId'])!=person[1]:
        raise ValueError('Player or team mismatch')
    extra={}; form={}
    def add(k,t,a,b,code,path,names,league):
        if (not k.isdigit() or not code.isdigit() or person[1] not in [a,b] or
            not re.fullmatch(r'/matches/[\w/-]+#'+k,path or '',re.ASCII)):return
        if -96 < (moment(t)-now).total_seconds()/3600 <= 30*24:
            extra[k]=[t,a,b,'x'+code,path,[],names,league]
    n=data.get('nextMatch') or {}
    s=n.get('status') or {}
    if not retired_fixture(n) and s.get('utcTime') and not any(s.get(c) for c in ('postponed','cancelled','matchDateTbd','matchTimeTbd')):
        add(str(n['matchId']),stamp(s['utcTime']),str(n['homeId']),str(n['awayId']),league_id(n),n.get('matchUrl'),[n['homeName'],n['awayName']],n['leagueName'])
    for m in data.get('recentMatches') or []:
        if retired_fixture(m) or str(m['teamId'])!=person[1]:continue
        when=stamp(m['matchDate']['utcTime'])
        if (m.get('playedInMatch') and 0<(now-moment(when)).total_seconds()<=35*86400
            and 'friendly' not in m['leagueName'].lower() and 'friendlies' not in m['leagueName'].lower()
            and all(number(m.get(k),160)!=None for k in ['minutesPlayed','goals','assists'])):
            form[str(m['id'])]=[when[:10],m['minutesPlayed'],m['goals'],m['assists']]
        teams=[person[1],str(m['opponentTeamId'])]
        names=[m['teamName'],m['opponentTeamName']]
        if not m['isHomeTeam']:teams.reverse();names.reverse()
        add(str(m['id']),stamp(m['matchDate']['utcTime']),*teams,str(m['leagueId']),m.get('matchPageUrl'),names,m['leagueName'])
    return extra,form

def discover_profile(pid,person,now,previous=None):
    data=page('/players/'+pid,'p'+pid)['data']
    registration=tracking97.registration(pid,person,data,previous,now)
    prior=previous if previous and previous.get('team')==person[1] else None
    state=contracts159.resolve(pid,person[1],registration,now.date().isoformat(),prior)
    registration['status']=state['status']
    if state.get('until'):registration['until']=state['until']
    if state['status']!='active':return {},{},None,registration
    if registration['team']!=person[1]:return {},{},None,registration
    extra,form=discover(pid,person,now,data)
    return extra,form,league_snapshot(data,now),registration

def club_match(tid,fixture,entries):
    if retired_fixture(fixture):return
    side={'홈':0,'원정':1}.get(fixture.get('venue'))
    if side is None:return
    candidates={}
    for entry in entries:
        status=entry.get('status') or {}
        if not status.get('utcTime') or any(status.get(x) for x in
                ('cancelled','postponed','abandoned','matchDateTbd','matchTimeTbd')):continue
        t=stamp(status['utcTime'])
        if t!=fixture['kickoff'][:16]:continue
        teams=[entry.get(i) or {} for i in ('home','away')]
        ids=[str(i.get('id')) for i in teams]
        if ids[side]!=tid or ids[0]==ids[1] or not all(i.isdigit() and int(i)>0 for i in ids):continue
        league=entry.get('tournament') or {}
        if retired_fixture(league) or retired_cup(league.get('name')):continue
        code=league_id(league)
        k=str(entry.get('id'))
        path=entry.get('pageUrl') or ''
        if str(fixture.get('key')).isdigit() and str(fixture['key'])!=k:continue
        if not code or not k.isdigit() or not re.fullmatch(r'/matches/[a-zA-Z0-9/-]+#'+k,path):continue
        candidates[k]=[t,*ids,'x'+code,path,[],[x['name'] for x in teams],league['name']]
    if len(candidates)==1:return next(iter(candidates.items()))

def pending_fixtures(now,games,players,backup=False,blocked=()):
    # The player feed can skip a cup tie, especially when nextMatch rolls over.
    covered={(g[0],tid) for g in games.values() for tid in clubids(g)}
    clubs={person[3]:person[1] for person in players.values()}
    lookup={}
    for file,prefix in [('overseas',''),('coverage','atlas/')]:
        for p in read('players/'+file+'.json')['players']:
            tid=clubs.get(prefix+str(p['id']))
            if not tid or not tid.isdigit():continue
            for f in p.get('fixtures',[]):
                if retired_fixture(f):continue
                if str(f.get('key','')) in blocked or any(f.get(flag) for flag in
                        ('cancelled','postponed','abandoned','matchDateTbd','matchTimeTbd')):continue
                t=f.get('kickoff','')[:16]
                if not t or (t,tid) in covered:continue
                minutes=(now-moment(t)).total_seconds()/60
                if not (-120<=minutes<=300 if backup else -4320<=minutes<=2160):continue
                lookup.setdefault(tid,{})[t]=f
    return lookup

def missing_fixtures(now,games,players,backup=False,blocked=(),source=None):
    lookup=pending_fixtures(now,games,players,backup,blocked)
    extra={}
    if not lookup:return extra
    # A slow club must not consume all of the backup window by itself.
    ids=list(lookup)
    if backup and len(ids)>4:
        start=int(now.timestamp()//60)%len(ids)
        ids=ids[start:]+ids[:start]
    with cf.ThreadPoolExecutor(4) as pool:
        tasks={tid:pool.submit(source or page,'/teams/'+tid+'/fixtures','team'+tid) for tid in ids}
    for tid,pending in lookup.items():
        try:
            team=tasks[tid].result()['fallback']['team-'+tid]
            if str(team['details']['id'])!=tid:raise ValueError('Team mismatch')
            for t,f in pending.items():
                match=club_match(tid,f,team['fixtures']['allFixtures']['fixtures'])
                if not match or match[0] in games:
                    print('::warning::Unmatched player fixture',tid,t)
                    continue
                extra[match[0]]=match[1]
        except Exception as exc:
            print('::warning::Club schedule unavailable',tid,type(exc).__name__)
    return extra

def calendar_gaps(now,games,clubs,backup=False,blocked=()):
    # A season fixture is a reason to watch, never sufficient to publish a match.
    try:
        calendar={k:v for k,v in read('teams/data41/season47/calendar.json').items() if not retired_cup(k)}
        return coverage101.candidates(now,calendar,games,clubs,clubids,backup,blocked)
    except (OSError,ValueError,TypeError,AttributeError,KeyError,IndexError) as exc:
        print('::warning::시즌 대진표 교차 확인 실패',type(exc).__name__)
        return {}

def schedule_gaps(now,games,players,backup=False,blocked=()):
    deadline=time.monotonic()+GAP_SECONDS if backup else None
    clubs={p[1] for p in players.values()}|{tracking97.KOREA}
    cases=calendar_gaps(now,games,clubs,backup,blocked)
    def read_team(url,key):
        # Reserve time for the opponent when both player and calendar feeds
        # point to the same unresponsive club. All workers share the outer cap.
        until=min(deadline,time.monotonic()+GAP_SECONDS/3) if backup and cases else deadline
        return bounded(until,page,url,key)
    extra=missing_fixtures(now,games,players,backup,blocked,read_team)
    try:
        current={**games,**extra}
        if cases and extra:cases=calendar_gaps(now,current,clubs,backup,blocked)
        if cases:
            verified=coverage101.confirm(now,cases,read_team,clubs)
            extra.update(tracking97.reconcile(current,{},verified,set(blocked),clubids))
    except (OSError,ValueError,TypeError,AttributeError,KeyError,IndexError) as exc:
        print('::warning::시즌 대진표 교차 확인 실패',type(exc).__name__)
    return active_games(extra)

def visuals(c,ids,t):
    shots=[]
    for x in (c.get('shotmap') or {}).get('shots') or []:
        tid=str(x.get('teamId'))
        if tid not in ids or x.get('isOwnGoal') or 'shootout' in str(x.get('period')).lower():continue
        a,b,m=number(x.get('x'),105),number(x.get('y'),68),number(x.get('min'),150)
        if None in (a,b,m):continue
        shots.append([ids.index(tid),round(a,1),round(b,1),m,text(x.get('playerName')),int(x.get('eventType')=='Goal'),number(x.get('minAdded'),40) or 0])
    stats=[]
    for team in (c.get('matchFacts') or {}).get('teamForm') or []:
        results=sorted((stamp(f['date']['utcTime']),f['resultString']) for f in team if f.get('resultString') in ('W','D','L') and (f.get('date') or {}).get('utcTime'))
        stats.append(''.join(v for date,v in results if date<t)[-5:])
    meetings={}
    for m in (c.get('h2h') or {}).get('matches') or []:
        status=m.get('status') or {}
        if not status.get('finished') or not status.get('utcTime') or status.get('awarded'):continue
        date=stamp(status['utcTime'])
        sides=[str((m.get(k) or {}).get('id')) for k in ('home','away')]
        goals=re.fullmatch(r'(\d+)\s*-\s*(\d+)',str(status.get('scoreStr')))
        if date>=t or set(sides)!=set(ids) or not goals:continue
        meetings[date]=[int(goals[1+sides.index(i)]) for i in ids]
    return dict(shots=shots,form=stats if len(stats)==2 else [],h2h=[meetings[d] for d in sorted(meetings,reverse=True)[:5]])

def clubids(g):
    return list(g[1:3]) if g[3] in CUPS or g[3].startswith('x') else [league_team_id(k) for k in g[1:3]]

def number(v,hi=999):
    return v if type(v) in (int,float) and math.isfinite(v) and 0<=v<=hi else None

def text(v):
    return ' '.join(str(v or '').split())[:85]

def timeline(c,score):
    events=[]; total=[0,0]; used={}
    for e in (((c.get('matchFacts') or {}).get('events') or {}).get('events') or []):
        if e.get('isPenaltyShootoutEvent') or type(e.get('isHome'))!=bool:continue
        if any(e.get(k) is True for k in ('isCancelled','cancelled','isOverturned','isGoalDisallowed')):continue
        side=int(not e['isHome']); minute=number(e.get('time'),150)
        if minute is None:continue
        added=number(e.get('overloadTime'),40) or 0
        kind=e.get('type'); name=text((e.get('player') or {}).get('name')); other=''
        if kind=='Goal':
            label='자책골' if e.get('ownGoal') else 'PK 득점' if e.get('goalDescription')=='Penalty' else '득점'
            if not e.get('ownGoal'):other=goal_name(text(e.get('assistInput')))
        elif kind=='Card':
            label={'Yellow':'경고','Red':'퇴장','YellowRed':'경고 누적 퇴장'}.get(e.get('card'))
        elif kind=='Substitution' and len(e.get('swap') or [])==2:
            label='교체'; name,other=[text(x.get('name')) for x in e['swap']]
        else:continue
        if not label or (not name and kind!='Goal'):continue
        if kind=='Goal':name=goal_name(name)
        token=(minute,added,side,label,name,other)
        key=event_key(token)
        if key in used:
            if kind=='Goal' and other:used[key][5]=other
            continue
        used[key]=list(token)
        if kind=='Goal':total[side]+=1
        events.append(used[key])
    events.sort(key=lambda v:v[:2])
    if total!=score:
        events=[e for e in events if e[3] not in ('득점','PK 득점','자책골')]
    return events, total==score

def player_rows(c,ids,tracked=()):
    rows=[]; seen=set()
    for p in (c.get('playerStats') or {}).values():
        tid=str(p.get('teamId'));pid=str(p.get('id'))
        if tid not in ids or not pid.isdigit() or pid in seen or not text(p.get('name')):continue
        stats={v.get('key'):v.get('stat') or {} for group in p.get('stats') or [] for v in (group.get('stats') or {}).values() if isinstance(v,dict)}
        def val(key,hi=999):return number(stats.get(key,{}).get('value'),hi)
        minutes=val('minutes_played',160)
        rating=val('rating_title',10)
        passes=val('accurate_passes'); attempts=number(stats.get('accurate_passes',{}).get('total'))
        pct=round(100*passes/attempts) if attempts and passes!=None and passes<=attempts else None
        if minutes is None and not rating:continue
        seen.add(pid)
        rows.append([ids.index(tid),pid,text(p['name']),float(Decimal(str(rating)).quantize(Decimal('0.1'),rounding=ROUND_HALF_UP)) if rating else None,minutes,pct,val('total_shots'),val('touches'),val('goals',40),val('assists',40),val('expected_goals',40),val('touches_opp_box'),passes,attempts])
        if pid in tracked:
            # Optional trailing columns for tracked players only. Absence is not zero.
            accurate=stats.get('shot_accuracy',{})
            on_target=val('ShotsOnTarget',90)
            if on_target is None and accurate.get('type')=='fractionWithPercentage':
                on_target=val('shot_accuracy',90)
            shots=rows[-1][6]
            if shots is None or on_target is not None and on_target>shots:on_target=None
            chances=val('chances_created',90)
            extra=[on_target,chances,val('defensive_actions'),val('matchstats.headers.tackles'),
                   val('interceptions'),val('clearances'),val('recoveries')]
            if any(v is not None for v in extra):
                while len(extra)>2 and extra[-1] is None:extra.pop()
                rows[-1].extend(extra)
    return sorted(rows,key=lambda row:(row[0],-(row[3] or 0),row[2]))

def participation(c,ids,players,confirmed,rows,state):
    lineup=c.get('lineup') or {}
    result=[];absent=[]
    swaps={(int(not e['isHome']),str(e['swap'][0].get('id'))) for e in (((c.get('matchFacts') or {}).get('events') or {}).get('events') or [])
           if e.get('type')=='Substitution' and type(e.get('isHome')) is bool and len(e.get('swap') or [])==2
           and not any(e.get(k) for k in ('cancelled','isCancelled','isOverturned','isPenaltyShootoutEvent'))}
    for i,side in enumerate(SIDES):
        team=lineup.get(side) or {}
        if str(team.get('id'))!=ids[i]:team={}
        verified=confirmed[i] if isinstance(confirmed,(list,tuple)) else confirmed
        def members(group):
            return {str(p['id']) for p in team.get(group) or [] if isinstance(p,dict) and re.fullmatch('[1-9][0-9]*',str(p.get('id','')))} if verified else set()
        starts=members('starters'); bench=members('subs')
        if starts & bench:raise ValueError('Overlapping squads')
        for p in team.get('unavailable') or []:
            info=p.get('unavailability') or {};pid=str(p.get('id'))
            kind={'injury':'부상','suspension':'징계','internationalDuty':'대표팀 차출','rest':'휴식','rested':'휴식'}.get(info.get('type'))
            if kind and pid not in starts|bench and pid.isdigit() and text(p.get('name')):
                absent.append([i,pid,text(p['name']),kind,text(info.get('expectedReturn')),text(info.get('lastUpdated'))[:10]])
        for pid,(name,tid,club,slug) in players.items():
            stat=next((r for r in rows if r[1]==pid and r[0]==i),None)
            reason=next((x[3] for x in absent if x[1]==pid),None)
            if ids[i]==tracking97.KOREA:
                if pid not in starts|bench and not stat and not reason:continue
                club='대한민국'
            elif tid!=ids[i]:continue
            if pid in starts:label='선발'
            elif (i,pid) in swaps or stat and stat[4]:label='교체 출전' if pid in bench or (i,pid) in swaps else '출전'
            elif state=='post' and stat and (stat[3] or any(stat[8:10])):label='출전 미확인'
            elif pid in bench:label='벤치 미출전' if state=='post' else '벤치'
            # A starter list alone says nothing about the bench. A missing
            # incoming substitute is also evidence that this roster is partial.
            elif (verified and len(bench)>=5 and len(bench)==len(team['subs'])
                  and all(player in bench for side,player in swaps if side==i)):label='명단 제외'
            elif reason:label=reason
            else:label='명단 대기' if state=='pre' else '출전 미확인'
            result.append([i,pid,name,club,slug,label])
    return result,absent

def parse(k,g,d,players):
    t,a,b,code,path,score=g[:6]; ids=clubids(g)
    meta=d['general']; status=d['header']['status']; c=d['content']
    if str(meta['matchId'])!=k or [str(meta[s]['id']) for s in SIDES]!=ids or ids[0]==ids[1]:raise ValueError('Fixture identity')
    if any(status.get(i) or meta.get(i) for i in ('cancelled','postponed','abandoned','matchDateTbd')):return None
    if stamp(meta['matchTimeUTCDate'])!=t or str(CODES.get(code,code.removeprefix('x'))) not in {str(meta.get(i)) for i in ('leagueId','parentLeagueId')}:raise ValueError('Kickoff or league changed')
    state='post' if status.get('finished') else 'in' if status.get('started') else 'pre'
    live=status.get('liveTime') or {}
    clock=text(live.get('short') if isinstance(live,dict) else '') if state=='in' else ''
    goals=[];events=[];rows=[];ok=True
    if state!='pre':
        found=re.match(r'^(\d{1,2})\s*[-–:]\s*(\d{1,2})(?:\s|$)',str(status.get('scoreStr') or ''))
        if not found:raise ValueError('Missing score')
        goals=list(map(int,found.groups()))
        if score and goals!=list(map(int,re.findall(r'\d+',str(score))[:2])):raise ValueError('Score mismatch')
        events,ok=timeline(c,goals)
        rows=player_rows(c,ids,players)
    elif score:raise ValueError('Result regressed')
    xi=extract(k,g[:6],d)
    sides=verified_sides(xi or {})
    kr,absent=participation(c,ids,players,sides,rows,state)
    rec=dict(t=t,a=a,b=b,c=code,u=path,source='FotMob',state=state,score=goals,clock=clock,events=events,complete=ok,stats=rows,kr=kr,out=absent)
    # The shootout is not part of the match score or goals timeline.
    if state=='post' and (status.get('reason') or {}).get('short','').upper() in ('PEN','PENS','AP','PEN.','AET','ET'):
        from cup_reports import outcome
        rec['decision']=outcome(status,d['header'].get('teams') or [])
    elif state=='in' and clock.upper() in ('PEN','PENS','PEN.'):
        pair=live.get('penalties')
        if isinstance(pair,list) and len(pair)==2 and all(type(n)==int and 0<=n<100 for n in pair):
            rec['livePens']=pair
    # Only use differences between provider-local timestamps, never their timezone.
    # This is a recheck hint. No score or displayed minute is extrapolated.
    halves=status.get('halfs')
    if state=='in' and isinstance(halves,dict) and not halves.get('secondHalfEnded'):
        try:
            start=lambda key:datetime.strptime(halves[key],'%d.%m.%Y %H:%M:%S')
            phase=match_clock(clock)
            # FotMob can encode first-half stoppage as a plain 47th minute.
            period=live.get('basePeriod') if isinstance(live,dict) else None
            if halves.get('secondHalfStarted'):
                rec['period']=2
                if period==90 and phase and 90<phase[0]<=115 and not phase[1] and not halves.get('firstExtraHalfStarted'):
                    rec['clock']=f'90+{phase[0]-90}′'
                gap=(start('secondHalfStarted')-start('firstHalfStarted')).total_seconds()/60
                if 45<=gap<=150:rec['_periodOffset']=gap-45
            elif halves.get('firstHalfStarted') and not halves.get('firstHalfEnded'):
                rec['_periodOffset']=0
                if period==45 and phase and 45<phase[0]<=75 and not phase[1]:
                    rec['clock']=f'45+{phase[0]-45}′'
            elif clock=='HT' and period==45 and halves.get('firstHalfEnded'):
                duration=(start('firstHalfEnded')-start('firstHalfStarted')).total_seconds()
                if 2700<=duration<=4500:rec['firstHalfEndMinute']=math.ceil(duration/60)
            if '_periodOffset' in rec and isinstance(live,dict):
                precise=re.fullmatch(r'(\d{1,2}):([0-5]\d)',str(live.get('long')))
                second=bool(halves.get('secondHalfStarted'))
                if precise and match_clock(clock)==(int(precise[1])+1,0) and (int(precise[1])>=45)==second:
                    base=start('secondHalfStarted' if second else 'firstHalfStarted')
                    rec['_phaseSample']=(base,60*(int(precise[1])-(45 if second else 0))+int(precise[2]))
        except (KeyError,TypeError,ValueError):pass
    try:
        rec.update({k:v for k,v in visuals(c,ids,t).items() if v and (state=='pre')!=(k=='shots')})
    except (TypeError,KeyError,ValueError,AttributeError):
        print('::warning::Missing optional visualization',k)
    if xi:rec['l' if all(sides) else 'partialXI']=sides
    elif state=='pre':
        info=c.get('lineup') or {}
        if isinstance(info,dict):
            counts=[len((info.get(s) or {}).get('starters') or []) for s in SIDES]
            print('XI pending',k,'provider',text(info.get('source'))[:25],'format',text(info.get('lineupType'))[:25],'starters',counts)
    if len(g)>6:rec.update(names=g[6],league=g[7])
    return rec

def verified_sides(row):
    return row.get('l') or row.get('partialXI') or [None,None]

def match_clock(value):
    clean=re.sub(r"[\s\u200e\u200f'’′]",'',value or '')
    m=re.fullmatch(r'(\d{1,3})(?:\+(\d{1,2}))?',clean)
    return (int(m[1]),int(m[2] or 0)) if m else None

def clock_issue(now,prev,row):
    if row.get('state')=='pre' and row.get('t') and 2<=(now-moment(row['t'])).total_seconds()/60<=20:
        return 'kickoff'
    if row.get('state')!='in':return ''
    cur=match_clock(row.get('clock'))
    prior=match_clock(prev.get('clock')) if prev.get('state')=='in' else None
    if not cur:
        if row.get('clock')=='HT' and prior and prior[0]>45:
            end=row.get('firstHalfEndMinute',0)
            # Recover an already blocked legacy row only with a verified break.
            if not (prev.get('clockDelayed') and prev.get('period')!=2 and not prior[1]
                    and prior[0]<=end<=75 and prev.get('score')==row.get('score')
                    and prev.get('checked') and prev.get('t')
                    and 0<=(datetime.fromisoformat(prev['checked'])-moment(prev['t'])).total_seconds()<=60*(end+1)):
                return 'backwards'
        if row.get('clock')=='HT' and prev.get('clock')=='HT':
            since=prev.get('htSince') or prev.get('checked')
            if since and age(now,since)>=15:return 'break'
        clock=(row.get('clock') or '').strip().upper()
        return 'missing' if clock in ('','-','--','–','—','--:--','?','<TBD>','TBD') else ''
    if prev.get('clock')=='HT' and cur[0]<=45:return 'backwards'
    if prior and cur<prior:return 'backwards'
    if prior==cur and age(now,prev.get('clockSince') or prev.get('checked'))>=1.5:return 'stopped'
    if '_periodOffset' in row and cur[0]<90 and not cur[1]:
        elapsed=(now-moment(row['t'])).total_seconds()/60
        if elapsed-row['_periodOffset']-cur[0]>=4:return 'lag'
    return ''

def confirmed_opening_goal(previous,first,recheck):
    # A corrected kickoff can put both live reads behind the stored clock.
    # Require a matching goal timeline, not a score inferred from the clock.
    prior=match_clock(previous.get('clock'))
    if not prior or prior[0]>45 or previous.get('score')!=[0,0]:return False
    if first.get('score') not in ([1,0],[0,1]) or first['score']!=recheck.get('score'):return False
    def goal(row):
        clock=match_clock(row.get('clock'))
        if not row.get('complete') or not clock or clock>=prior:return
        goals=[e[:4] for e in row.get('events',[]) if e[3] in ('득점','PK 득점','자책골')]
        if len(goals)==1 and goals[0][2]==row['score'].index(1) and tuple(goals[0][:2])<=clock:
            return goals[0]
    event=goal(first)
    return bool(event and event==goal(recheck))

def agrees_with_phase(now,row,sample):
    # Nîmes kicked off 4:43 late. Only corroborate a short schedule offset
    # with the provider's precise clock; never calculate a display minute.
    if not sample or '_periodOffset' not in row:return False
    base,seconds=sample
    elapsed=(now-moment(row['t'])).total_seconds()/60
    if not 4<=elapsed-row['_periodOffset']-match_clock(row['clock'])[0]<=10:return False
    # Provider timestamps lack a zone. Require minute/second alignment
    # within the hour on both reads; a mismatch keeps the normal warning.
    seen=base+timedelta(seconds=seconds)
    diff=(now.minute-seen.minute)*60+now.second-seen.second
    return -30<=(diff+1800)%3600-1800<=60

def refresh_clock(k,g,players,previous,rec,now):
    sample=rec.pop('_phaseSample',None)
    reason=clock_issue(now,previous,rec)
    if reason:
        aligned=reason=='lag' and agrees_with_phase(now,rec,sample)
        retry_sample=None
        print('Clock recheck',k,reason,previous.get('clock'),rec.get('clock'))
        # Request one independent snapshot. Never extrapolate the minute or infer a goal.
        url=g[4].split('#')[0]+'?check='+str(int(now.timestamp()))+'#'+k
        try:
            updated=parse(k,g,page(url,'m'+k),players)
        except Exception as exc:
            print('Clock recheck unavailable',k,type(exc).__name__)
            updated=None
        if updated and updated['state']=='post':return updated
        if updated and updated['state']=='in':
            retry_sample=updated.pop('_phaseSample',None)
            if reason=='backwards' and confirmed_opening_goal(previous,rec,updated):
                # Keep the last verified minute and retain the delay warning.
                # Do not roll back cards, substitutions, or player statistics.
                kept=dict(previous,clockDelayed=True,score=updated['score'])
                kept.pop('lastAttempt',None)
                kept['events']=sorted(previous.get('events',[])+[
                    e for e in updated['events'] if e[3] in ('득점','PK 득점','자책골')],key=lambda e:e[:2])
                return kept
            old=match_clock(rec.get('clock'))
            new=match_clock(updated.get('clock'))
            # Compare the retry with both the stored clock and the first response.
            phase=updated.get('clock')
            if phase=='HT' and old and old[0]>45:pass
            elif rec.get('clock')=='HT' and new and new[0]<=45:pass
            elif (old and new==old and rec.get('complete') and not updated.get('complete')
                  and rec.get('score')==updated.get('score')):pass
            elif not old or (new and new>=old) or phase in ('HT','ET','PEN'):
                # A fresh goal can disappear on a different cached response.
                # If the stored score would not trigger the usual VAR check,
                # verify the conflicting live reads before accepting the drop.
                if (reason in ('stopped','lag') and rec.get('complete')
                        and any(n<p for n,p in zip(updated['score'],rec['score']))
                        and not any(n<p for n,p in zip(updated['score'],previous.get('score',[])))):
                    verify_reduction(k,g,players,rec,updated,now)
                rec=updated
        reason=clock_issue(now,previous,rec)
        if (reason=='lag' and aligned and rec is updated and retry_sample
                and retry_sample[0]==sample[0] and retry_sample[1]>=sample[1]
                and agrees_with_phase(now,rec,retry_sample)):
            reason=''
        if reason in ('backwards','missing') and previous.get('state')=='in':
            return dict(previous,clockDelayed=True,lastAttempt=now.isoformat(timespec='minutes'))
        if reason=='missing':rec['clock']=''
        if reason:rec['clockDelayed']=True
    rec.pop('_periodOffset',None)
    if rec.get('clock')=='HT':
        since=(previous.get('htSince') or previous.get('checked')) if previous.get('clock')=='HT' else None
        rec['htSince']=since or now.isoformat(timespec='minutes')
    if rec.get('state')=='in' and match_clock(rec.get('clock')):
        same=previous.get('state')=='in' and match_clock(previous.get('clock'))==match_clock(rec['clock'])
        rec['clockSince']=(previous.get('clockSince') or previous.get('checked')) if same else now.isoformat(timespec='seconds')
    return rec

def appearance(k,g,score,side,pid,data):
    ids=clubids(g)
    if str(data['id'])!=pid or (ids[side]!=tracking97.KOREA and str(data['primaryTeam']['teamId'])!=ids[side]):return
    for entry in data.get('recentMatches') or []:
        if str(entry['id'])!=k or entry.get('playedInMatch') is not True:continue
        if (str(entry['teamId'])!=ids[side] or str(entry['opponentTeamId'])!=ids[1-side]
            or entry.get('isHomeTeam') is not (side==0)
            or stamp(entry['matchDate']['utcTime'])!=g[0]
            or [entry.get('homeScore'),entry.get('awayScore')]!=score):continue
        minutes,goals,assists=[entry.get(x) for x in ('minutesPlayed','goals','assists')]
        if not all(type(n) is int for n in (minutes,goals,assists)):continue
        if not number(minutes,160) or any(number(v,score[side]) is None for v in (goals,assists)):continue
        if goals+assists>score[side]:continue
        # Only supplement confirmed totals. Zero is the provider's missing rating.
        rating=(entry.get('ratingProps') or {}).get('rating')
        if isinstance(rating,str) and re.fullmatch(r'\d{1,2}(?:\.\d+)?',rating):rating=float(rating)
        rating=number(rating,10) or None
        return [side,pid,text(data['name']),rating,minutes,None,None,None,goals,assists,None,None,None,None]

PLAYED=('선발','교체 출전','출전')
PENDING=('출전 미확인','명단 대기')

def apply_reviewed_xi(row,proof):
    # A lower-division visitor may have eleven named starters but no provider
    # IDs. Use the separately reviewed federation sheet for display only.
    # Never manufacture IDs or infer participation from these names.
    if (not proof or row['c']!='x151' or row.get('state')!='post' or row.get('l')
            or row.get('source')!='FotMob' or not re.fullmatch(
                r'https://www\.tff\.org/Default\.aspx\?(?:macID=\d+&pageID=29|macId=\d+&pageId=528)',proof.get('url',''))):return
    try:
        if stamp(proof['localKickoff'])!=row['t'] or datetime.fromisoformat(proof['checked'])<moment(row['t']):return
    except (KeyError,ValueError,TypeError):return
    sides=proof.get('sides')
    if not isinstance(sides,list) or len(sides)!=2:return
    seen=set()
    for i,side in enumerate(sides):
        if not isinstance(side,list) or len(side)!=2:return
        shape,players=side
        if not isinstance(shape,str) or not re.fullmatch('[1-6](?:-[1-6]){1,5}',shape) or sum(map(int,shape.split('-')))!=10:return
        if not isinstance(players,list) or len(players)!=11:return
        numbers=set()
        for item in players:
            if (not isinstance(item,list) or len(item)!=2 or not isinstance(item[0],str)
                    or not re.fullmatch('[1-9][0-9]{0,2}',item[0]) or item[0] in numbers
                    or not isinstance(item[1],str) or not 1<=len(item[1].strip())<=90 or item[1] in seen):return
            numbers.add(item[0]);seen.add(item[1])
        known=verified_sides(row)[i]
        if known and known!=side:return
    row.pop('partialXI',None)
    row.update(l=sides,xiUrl=proof['url'],xiChecked=proof['checked'],at=proof['checked'])

def apply_review(key,row,reviews):
    """Use a reviewed match sheet, never a guess based on a headline or XI alone."""
    review=reviews.get(key)
    if not review or row.get('state')!='post':return
    fixture=[row.get(f) for f in ('t','a','b','c')]
    if (fixture!=[review.get(f) for f in ('kickoff','home','away','competition')]
            or row.get('score')!=review.get('score') or not row.get('u','').endswith('#'+key)):return
    apply_reviewed_xi(row,review.get('lineup'))
    teams=clubids(fixture)
    for player in row.get('kr',[]):
        side,pid=player[:2]
        proof=review['players'].get(pid)
        if not proof or proof.get('team')!=teams[side]:continue
        if (proof.get('source')!='튀르키예축구협회' or proof.get('role') not in ('벤치 미출전','명단 제외')
                or proof.get('date')!=fixture[0][:10]
                or not re.fullmatch(r'https://www\.tff\.org/Default\.aspx\?macId=[1-9]\d*&pageId=528',proof.get('url',''))):continue
        if player[5] not in (*PENDING,proof['role']) or any(
                v[:2]==[side,pid] and (any(v[3:5]) or any(v[8:10])) for v in row.get('stats',[])):
            print('::warning::Conflicting match sheet',key,pid)
            continue
        player[5]=proof['role']
        row.setdefault('krEvidence',{})[pid]={f:proof[f] for f in ('source','url','role','date')}

    # The federation and live feed can round a goal to different minutes.
    # Keep the observation log intact. Only reconcile an exact scoring event.
    if not row.get('complete'):return
    goals=[e for e in row.get('events',[]) if e[3] in ('득점','PK 득점','자책골')]
    if [sum(e[2]==side for e in goals) for side in (0,1)]!=row['score']:return
    for change in review.get('goalMinutes',[]):
        url=change.get('source')
        if not url or not any(x['url']==url for x in row.get('krEvidence',{}).values()):continue
        old,new=change['fromMinute'],change['minute']
        if not (1<=new<=120 and abs(new-old)==1):continue
        hits=[e for e in goals if e[:5]==[old,0,change['side'],'득점',change['scorer']]]
        if len(hits)==1:
            hits[0][0]=new
            row['events'].sort(key=lambda e:(e[0],e[1] or 0))
            row['goalSource']=url

def fill_stat_gaps(target,other):
    """Fill only absent columns when both rows describe one consistent performance."""
    if target[:2]!=other[:2] or any(a is not None and b is not None and a!=b
                                   for a,b in zip(target[3:],other[3:])):return False
    target.extend([None]*(len(other)-len(target)))
    for i,value in enumerate(other[3:],3):
        if target[i] is None:target[i]=value
    return True

def retain_final_players(previous,rec):
    """An incomplete repeat read must not erase confirmed individual appearances."""
    if previous.get('state')!='post' or previous.get('score')!=rec['score']:return
    if any(previous.get(key)!=rec.get(key) for key in ('t','a','b','c','u')):return
    # Final pages can temporarily shrink to a single player or drop detail
    # columns. Never discard recovered rows for the same final on that basis.
    rows={s[1]:s for s in rec.get('stats',[])}
    for old in previous.get('stats',[]):
        cur=rows.get(old[1])
        if cur is not None:fill_stat_gaps(cur,old)
        elif not any(p[1]==old[1] for p in rec['kr']):rec['stats'].append(old.copy())
    prior={(p[0],p[1]):p[5] for p in previous.get('kr',[])}
    for p in rec['kr']:
        role=prior.get((p[0],p[1]))
        if not role:continue
        if p[5] in PENDING and role not in PLAYED and any(
                v[:2]==p[:2] and (any(v[3:5]) or any(v[8:10])) for v in rec['stats']):continue
        if p[5] in PENDING or (p[5]=='출전' and role in ('선발','교체 출전')):
            p[5]=role
        if role not in PLAYED:continue
        old=next((v for v in previous.get('stats',[]) if v[:2]==p[:2]),None)
        if not old:continue
        if p[5] not in PLAYED and old[4]:
            print('::warning::Retaining verified appearance over conflicting roster',rec.get('t'),p[1])
            p[5]=role
        cur=next((v for v in rec['stats'] if v[:2]==p[:2]),None)
        if not cur and p[5] in PLAYED:
            rec['stats'].append(old.copy())

def schedule_score(game):
    return list(map(int,re.findall(r'\d+',str(game[5]))[:2]))

def final_needs_check(game,row):
    score=schedule_score(game)
    return (not row.get('finalChecked') or row.get('complete') is False
            or len(score)==2 and row.get('score')!=score)

def verify_reduction(k,g,players,previous,rec,now):
    """Confirm a lower score or a revision to an already published result."""
    if previous.get('state') not in ('in','post') or rec['state'] not in ('in','post'):return
    final=previous['state']=='post'
    if final and previous.get('complete') and not rec['complete']:
        raise ValueError('Incomplete repeat of a confirmed final')
    correction=final and previous.get('score')!=rec['score']
    if correction and schedule_score(g)!=rec['score']:
        raise ValueError('Final score correction awaiting schedule confirmation')
    # In a partial response an assist can vanish even when the goals add up.
    # Keep it during play. At full time require the second read to agree.
    old=assists(previous)
    removed=[e for e in rec.get('events',[]) if e[3] in GOALS and not e[5] and event_key(e) in old]
    if rec['state']=='in':
        for e in removed:
            if e[3]!='자책골':e[5]=old[event_key(e)]
        removed=[]
    if not (removed or correction or any(n<p for n,p in zip(rec['score'],previous.get('score',[])))):return
    url=g[4].split('#')[0]+'?review='+str(int(now.timestamp()))+'#'+k
    other=parse(k,g,page(url,'m'+k),players)
    if (not other or other['state']!=rec['state'] or other['score']!=rec['score']
            or not rec['complete'] or not other['complete']
            or goal_changes(rec,other) or any(event_key(e) in assists(other) for e in removed)):
        raise ValueError('Score correction awaiting confirmation')

def fetch(k,g,players,previous,now=None):
    if not re.fullmatch('/matches/[a-zA-Z0-9/-]+#'+k,g[4]) or not k.isdigit():
        raise ValueError('Unexpected match URL')
    now=now or datetime.now(KST)
    url=g[4]
    # The plain page can still serve a predicted XI or an outdated final.
    if active_game(now,g) and ((previous or {}).get('state')!='post' or final_needs_check(g,previous)):
        seconds=LIVE_INTERVAL if previous and (playing_now(now,previous) or awaiting_kickoff(now,previous)) else 60
        url=url.split('#')[0]+'?live='+str(int(now.timestamp()//seconds))+'#'+k
    try:
        data=page(url,'m'+k)
    except Exception:
        if url==g[4]:raise
        data=page(g[4],'m'+k)
    rec=parse(k,g,data,players)
    if not rec:
        if previous and previous.get('state')=='post':
            raise ValueError('Cannot withdraw a verified final result')
        if previous and previous.get('state')=='in':
            raise ValueError('Active fixture withdrawal awaiting schedule confirmation')
        return None
    if rec['state'] in ('pre','in'):
        rec=refresh_clock(k,g,players,previous or {},rec,now)
    if previous:
        verify_reduction(k,g,players,previous,rec,now)
        if previous.get('state')=='post' and rec['state']!='post' or previous.get('state')=='in' and rec['state']=='pre':
            raise ValueError('Regressed match state')
        if previous.get('state')=='post' and previous.get('score')==rec['score'] and previous.get('decision',{}).get('pens') and not rec.get('decision',{}).get('pens'):
            rec['decision']=previous['decision']
        if not rec.get('l') and any(verified_sides(previous)):
            before=verified_sides(previous)
            current=verified_sides(rec)
            # A full XI pair must have passed the same snapshot's cross-team checks.
            sides=before if all(before) or not any(current) or (
                previous.get('state')=='post' and any(a and not b for a,b in zip(before,current))) else current
            rec.pop('partialXI',None)
            rec['l' if all(sides) else 'partialXI']=sides
            if previous.get('xiUrl'):
                rec.update(xiUrl=previous['xiUrl'],xiChecked=previous.get('xiChecked'))
            prior={x[1]:x for x in previous.get('kr',[])}
            for x in rec['kr']:
                if sides is before and before[x[0]] and x[1] in prior:
                    prior_label=prior[x[1]][5]
                    if prior_label=='선발' or (x[5] in PENDING and prior_label not in ('벤치','명단 대기')):
                        x[5]=prior_label
                    elif x[5] in PENDING and prior_label=='벤치' and rec['state']!='post':x[5]='벤치'
                    elif x[5]=='출전' and prior_label in ('벤치','교체 출전'):x[5]='교체 출전'
        if previous.get('state')==rec['state']=='in':
            # Some refreshes contain cards but omit the substitution block and
            # minutes. A player who came on cannot return to the unused bench.
            subs={tuple(p[:2]) for p in previous.get('kr',[]) if p[5]=='교체 출전'}
            facts=(data.get('content') or {}).get('matchFacts') or {}
            for event in (facts.get('events') or {}).get('events') or []:
                if event.get('type')!='Substitution' or type(event.get('isHome')) is not bool:continue
                if not any(event.get(k) for k in ('cancelled','isCancelled','isOverturned')):continue
                swap=event.get('swap') or []
                if swap:subs.discard((int(not event['isHome']),str(swap[0].get('id'))))
            for p in rec['kr']:
                if tuple(p[:2]) in subs and p[5] in (*PENDING,'벤치','출전'):
                    p[5]='교체 출전'
        if not rec.get('complete') and previous.get('score')==rec['score'] and rec['state']=='in':
            # A new card may arrive ahead of the existing goals timeline.
            # Retain verified goals while keeping the feed marked incomplete.
            goals=[e for e in previous.get('events',[]) if e[3] in GOALS]
            if goals and not any(e[3] in GOALS for e in rec['events']):
                rec['events']=sorted(rec['events']+goals,key=lambda e:e[:2])
        if previous.get('score')==rec['score'] and rec['state']!='pre':
            if previous.get('shots') and not rec.get('shots'):rec['shots']=previous['shots']
            for field in ('stats','events'):
                if previous.get(field) and not rec[field]:
                    if field=='stats' and rec['state']=='post' and previous['state']=='in':
                        # In-play ratings and minutes are provisional until the final.
                        rec[field]=[s for s in previous[field] if s[1] not in players]
                    else:rec[field]=previous[field]
    if rec['state']=='post':
        if (previous or {}).get('highlight97'):rec['highlight97']=previous['highlight97']
        elif (now-moment(g[0])).total_seconds()>=6600 and (_deadline.get() is None or time.monotonic()+4<_deadline.get()):
            video=tracking97.official_video(data.get('content') or {},g[3])
            if video:rec['highlight97']=video
        retain_final_players(previous or {},rec)
        for player in rec.get('kr',[]):
            side,pid=player[:2]
            status=player[5]
            if status not in (*PLAYED,*PENDING,'벤치 미출전','명단 제외'):continue
            stat=next((s for s in rec['stats'] if s[:2]==[side,pid]),None)
            final_before=(previous or {}).get('state')=='post'
            if final_before and status in PLAYED and stat and all(stat[i] is not None for i in (3,4,8,9)):continue
            try:
                data=page('/players/'+pid,'p'+pid)['data']
                row=appearance(k,g,rec['score'],side,pid,data)
                league=league_snapshot(data,now) if row else None
                if league and str(league['id'])==str(CODES.get(g[3],g[3].removeprefix('x'))):
                    rec.setdefault('_leagues',{})[pid]=league
                # A player profile may be the first complete source after a cup
                # match. Missing minutes never establish an absence.
                if row and status not in PLAYED:
                    player[5]='교체 출전' if status=='벤치 미출전' else '출전'
                if row and not stat:rec['stats'].append(row)
                elif row:
                    for index in (3,4,8,9):
                        if stat[index] is None:stat[index]=row[index]
            except Exception as exc:
                print('::warning::Player stats unavailable',pid,k,type(exc).__name__)
            if final_before and stat:
                prior=next((s for s in previous['stats'] if s[:2]==[side,pid]),None)
                if prior:
                    for i in (3,4,8,9):
                        if stat[i] is None:stat[i]=prior[i]
    return rec

def final_interval(row, elapsed):
    """Recheck the first ratings promptly, then allow for later corrections."""
    if not row.get('kr'):return 180 if elapsed<=1440 else None
    minutes={(v[0],v[1]) for v in row.get('stats',[]) if v[4] is not None}
    if any(p[5] in (*PENDING,'출전') or (p[5] in PLAYED and (p[0],p[1]) not in minutes) for p in row['kr']):
        if elapsed<=300:return 10
        if elapsed<=720:return 30
        if elapsed<=1440:return 90
        if elapsed<=5760:return 360
    if elapsed<=240:return 15
    if elapsed<=480:return 60
    if elapsed<=1440:return 180
    if elapsed<=4320:return 720

def sync_form(records,players,only=None):
    # Key weekly/monthly totals by match ID so repeated finals cannot add twice.
    form=records['_meta'].get('form',{})
    for key,r in records.items():
        if not key.isdigit() or r.get('state')!='post' or (only is not None and key not in only):continue
        leagues=r.pop('_leagues',{})
        for side,pid,name,club,slug,role in r.get('kr',[]):
            entry=form.get(pid)
            if not entry or entry.get('slug')!=slug or entry.get('club')!=club:continue
            if players.get(pid)!=[name,clubids([r[i] for i in ('t','a','b','c')])[side],club,slug]:continue
            if pid in leagues:entry['league']=leagues[pid]
            if re.search('friendl|친선',r.get('league',''),re.I):continue
            if role in ('벤치 미출전','명단 제외'):
                entry['rows'].pop(key,None)
            elif role in ('선발','교체 출전','출전'):
                row=next((s for s in r['stats'] if s[:2]==[side,pid]),None)
                if row and all(type(row[i]) is int and 0<=row[i]<=160 for i in (4,8,9)) and row[8]+row[9]<=r['score'][side]:
                    entry['rows'][key]=[r['t'][:10],row[4],row[8],row[9]]

def age(now,iso):
    try:
        return (now-datetime.fromisoformat(iso)).total_seconds()/60
    except (TypeError,ValueError):
        return 999999

def active_game(now, game):
    return -120 <= (now-moment(game[0])).total_seconds()/60 <= 300

def focused(game,clubs):
    return bool(clubs and set(clubids(game)).intersection(clubs))

def collection_order(now,due,clubs=(),previous=None):
    # Start live reads before pending XIs, finished matches and backfills.
    def priority(k):
        game=due[k]
        row=(previous or {}).get(k,{})
        if not active_game(now,game):phase=3
        elif row.get('state')=='post':phase=2
        elif row.get('state')=='in' or moment(game[0])<=now:phase=0
        else:phase=1
        # When more games are live than there are workers, start delayed feeds
        # and missing or older observations first within each priority group.
        delayed=bool(row.get('clockDelayed') or row.get('lastAttempt'))
        return phase,not focused(game,clubs),not delayed,-age(now,row.get('checked'))
    return sorted(due,key=priority)

def read_match(k,g,players,previous,now,started):
    requested=time.monotonic()
    deadline=requested+MATCH_SECONDS if active_game(now,g) else None
    for attempt in range(2):
        try:
            call_time=now+timedelta(seconds=(time.monotonic() if attempt else requested)-started)
            data=bounded(deadline,fetch,k,g,players,previous,call_time)
            finished=time.monotonic()
            observed=now+timedelta(seconds=finished-started)
            return data,observed.isoformat(timespec='milliseconds'),round((finished-requested)*1000),attempt
        except Exception:
            if attempt or (deadline and deadline-time.monotonic()<1.2):raise
            time.sleep(1)

def lineup_pending(now,game,row,clubs):
    # Only the tracked side matters. The other team may have published its XI first.
    if not clubs or row.get('state')!='pre':return False
    to_start=(moment(game[0])-now).total_seconds()/60
    if not 0<to_start<=75:return False
    sides=verified_sides(row)
    return any(tid in clubs and (not sides[i] or not any(str(p[0])==str(i) for p in row.get('kr',[])))
               for i,tid in enumerate(clubids(game)))


def all_active_failed(now,due,fail):
    active={k for k,g in due.items() if active_game(now,g)}
    return bool(active) and active.issubset(fail)

def retry_delay(now, game):
    # A failed pre-match attempt must not block retries once the match window opens.
    if 0<=(now-moment(game[0])).total_seconds()<=18000:return 1
    return 5 if active_game(now,game) else 90

def playing_now(now,row):
    # Only confirmed, running games qualify for the additional read.
    return (row.get('state')=='in' and row.get('t') and row.get('clock')!='HT' and
            not row.get('lastAttempt') and not row.get('clockDelayed') and
            0<=(now-moment(row['t'])).total_seconds()<=18000)

def awaiting_kickoff(now,row,*,arm=False):
    # Arm the loop one minute early if the minute boundary falls just
    # before kickoff. Only start additional provider reads at kickoff.
    if row.get('state')!='pre' or not row.get('t') or row.get('lastAttempt') or row.get('clockDelayed'):
        return False
    elapsed=(now-moment(row['t'])).total_seconds()
    return (-60 if arm else 0)<=elapsed<600

def midpoint_due(now,row):
    if awaiting_kickoff(now,row):return True
    if not playing_now(now,row) or not row.get('collectedAt'):return False
    # Schedule start-to-start. Older rows have second precision. Account
    # for request duration and runner jitter without immediate retries.
    elapsed=60*age(now,row['collectedAt'])
    latency=(row.get('timing101') or {}).get('requestMs',0)
    seconds=max(0,min(latency/1000,MATCH_SECONDS)) if isinstance(latency,(int,float)) else 0
    return 4<=elapsed<300 and elapsed+seconds>=LIVE_INTERVAL-2

def refresh_due(now,game,row,limit=5,clubs=(),*,backup=False):
    if not row:return True
    # A full collector can write to main partway through the same minute.
    # The worker's first tick must use the same seconds clock as its other
    # five ticks, including when a new minute began only a few seconds ago.
    if backup and playing_now(now,row) and 0<=age(now,row.get('collectedAt'))<5:
        return midpoint_due(now,row)
    minutes=age(now,row.get('lastAttempt') or row.get('checked'))
    since_start=(now-moment(game[0])).total_seconds()/60
    # Shorten only the active backup interval, not the schedule watchdog.
    live=row.get('state')=='in' or (row.get('state')=='pre' and 0<=since_start<=300)
    if limit==5 and (live or row.get('clockDelayed') or lineup_pending(now,game,row,clubs)):limit=1
    if minutes<0 or minutes>=limit:return True
    return row.get('state')=='pre' and 0<=since_start<minutes

def overseas_audit(now,games,result,players,blocked=()):
    # A missing row is different from a player explicitly left out of the squad.
    report={'해외파 일정 미확인(구단 ID)':[], '해외파 경기 누락':[], '해외파 기록 누락':[],
            '해외파 명단 확인 대기':[], '해외파 실시간 확인 3분 지연':[]}
    if not players:return report
    report['해외파 일정 미확인(구단 ID)']=sorted(pending_fixtures(now,games,players,True,blocked))
    clubs={p[1] for p in players.values()}
    for k,g in games.items():
        if not active_game(now,g) or not focused(g,clubs):continue
        elapsed=(now-moment(g[0])).total_seconds()/60
        row=result.get(k,{})
        if tuple(row.get(f) for f in ('t','a','b','c'))!=tuple(g[:4]):
            report['해외파 경기 누락'].append(k)
            continue
        teams=clubids(g)
        expected={(teams.index(p[1]),str(pid)) for pid,p in players.items() if p[1] in teams}
        found={(p[0],str(p[1])) for p in row.get('kr',[])}
        if expected-found:report['해외파 기록 누락'].append(k)
        if row.get('state')=='post':continue
        if -20<=elapsed<=150 and any(not verified_sides(row)[side] for side,_ in expected):
            report['해외파 명단 확인 대기'].append(k)
        if elapsed>=0 and age(now,row.get('checked'))>=3:
            report['해외파 실시간 확인 3분 지연'].append(k)
    return report

def audit(now,games,result,fail,players,due,errors,blocked=()):
    missing=[]; late=[]; incomplete=[]; overdue=[]
    stopped=[];partial=[]
    for k,g in games.items():
        mins=(now-moment(g[0])).total_seconds()/60
        rec=result.get(k)
        if not -120<=mins<=300:continue
        if k in due or k in fail:
            row=rec or {}
            print('Match check',k,os.getenv('GITHUB_EVENT_NAME','local'),
                  'retained' if k in fail else 'checked' if rec else 'withdrawn',
                  row.get('state','–'),'XI',sum(bool(s) for s in verified_sides(row)),'clock',row.get('clock',''),
                  'snapshot',row.get('checked','–'))
        if not rec:missing.append(k);continue
        if rec.get('clockDelayed'):stopped.append(k)
        if rec.get('partialXI'):partial.append(k)
        if rec.get('state')=='post':continue
        if not 0<=age(now,rec.get('checked'))<15:late.append(k)
        if mins>=20 and rec.get('state')=='pre':overdue.append(k)
        if -20<=mins<=150 and not any(verified_sides(rec)):incomplete.append(k)
    report={'경기 누락':missing,'15분 이상 지연':late,'시작 확인 대기':overdue,'명단 미제공':incomplete,'재시도':list(fail),'선수 조회 오류':errors}
    report.update({'경기 시계 정체':stopped,'한 팀 선발 확인':partial})
    report.update(overseas_audit(now,games,result,players,blocked))
    lines=['## 축구창고 경기 수집',now.strftime('%Y-%m-%d %H:%M KST')+' · '+os.getenv('GITHUB_EVENT_NAME','local'),
           f'대상 선수 {len(players)}명 · 전체 일정 {len(games)}경기 · 이번 조회 {len(due)}경기','', '| 점검 | 건수 | 대상 ID |','|---|---:|---|']
    for label,keys in report.items():
        ids=', '.join(str(k) for k in keys[:15] if str(k).isdigit()) or '–'
        lines.append(f'| {label} | {len(keys)} | {ids} |')
        if keys:print('::warning::',label,ids)
    lines.extend(coverage101.summary(due,result,fail,now))
    if os.getenv('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'],'a') as output:output.write('\n'.join(lines)+'\n')
    return report

def ready_first(tasks,preview=None):
    # Keep normal replies together. After the first batch, release every
    # newly finished group while the remaining requests are still running.
    if preview is None or len(tasks)<2:
        yield from tasks.items()
        return
    left=dict(tasks)
    ready=[]
    while len(left)>1:
        done,_=cf.wait(left.values(),return_when=cf.FIRST_COMPLETED)
        if not ready:
            done,_=cf.wait(left.values(),timeout=.75)
        for k in list(left):
            if left[k] in done:
                ready.append(k)
                yield k,left.pop(k)
        if left and any(not task.done() for task in left.values()):
            preview(ready.copy())
    yield from left.items()

def preview_live(now,original,result,ready):
    # Only promote healthy in-play rows from the same confirmed fixture.
    # Finals, XI changes for upcoming games and retries stay on the full pass.
    partial=json.loads(original)
    confirmed=False
    pending=[]
    for k,previous in partial.items():
        if not k.isdigit() or previous.get('state')!='in':continue
        row=result.get(k,{})
        if (k in ready and playing_now(now,row) and row.get('collectedAt')
                and row.get('collectedAt')!=previous.get('collectedAt')
                and all(previous.get(x)==row.get(x) for x in ('t','a','b','c'))):
            partial[k]=row
            confirmed=True
        else:pending.append(k)
    if not confirmed or not pending:return
    # The helper uses the same validation as a full update. It restores
    # every file before returning, even if the optional publication fails.
    try:
        subprocess.run(['bash','_editorial/refresh_open_matches.sh','partial',*pending],
                       input=(compact(partial)+'\n').encode(),check=True)
    except (OSError,subprocess.CalledProcessError) as exc:
        print('::warning::Early snapshot unavailable, continuing full pass:',type(exc).__name__)

def finished_rows(data):
    # Keep the participants as recorded on match day, before roster pruning.
    return {k:dict(r) for k,r in data.items() if k.isdigit() and r.get('state')=='post'}

def archive_final(key,row):
    """Write a complete file before retiring a result from the rolling feed."""
    def verified(r):
        return (isinstance(r,dict) and r.get('state')=='post' and r.get('source')=='FotMob'
                and str(r.get('u','')).endswith('#'+key) and str(r['u']).startswith('/matches/')
                and isinstance(r.get('score'),list) and len(r['score'])==2
                and all(type(n)==int and 0<=n<100 for n in r['score'])
                and all(isinstance(r.get(k),list) for k in ('names','events','stats','kr','out'))
                and len(r['names'])==2 and all(r.get(k) for k in ('t','a','b','c')))
    if not key.isdigit() or not verified(row):
        raise ValueError('Invalid final record '+key)
    archive=TARGET.parent/'history'/(key+'.json')
    archive.parent.mkdir(exist_ok=True)
    if archive.exists():
        try:prior=json.loads(archive.read_bytes())
        except (ValueError,UnicodeError):prior=None
        if verified(prior):
            if any(prior[k]!=row[k] for k in ('t','a','b','c','score')):
                raise ValueError('Conflicting final record '+key)
            # Never replace a richer snapshot with a partial retry.
            def coverage(r):
                return (bool(r.get('complete')),sum(map(bool,verified_sides(r))),
                        len(r['stats']),len(r['events']),len(r['kr']))
            gains=[a-b for a,b in zip(coverage(row),coverage(prior))]
            if min(gains)<0 or max(gains)==0:return
    temp=archive.with_suffix('.tmp')
    temp.write_text(compact(row)+'\n',encoding='utf8')
    temp.replace(archive)

def run(now=None,only=None,supplement=None,*,midpoint=False,backup=False):
    if midpoint and only is None:raise ValueError('Midpoint requires explicit live fixtures')
    started=time.monotonic()
    now=now or datetime.now(KST)
    at=now.isoformat(timespec='minutes')
    games=fixtures()
    players=roster()
    original=TARGET.read_text()
    old=json.loads(original)
    prune_snapshot(old)
    finished=finished_rows(old) if only is None and not midpoint else {}
    if supplement:supplement=active_games(supplement)
    reviews=read(Path(__file__).with_name('appearance_reviews.json'))
    meta=old.get('_meta',{})
    clubs={p[1] for p in players.values()}|{tracking97.KOREA}
    extra={k:v for k,v in meta.get('extra',{}).items() if clubs.intersection(v[1:3])}
    form={k:v for k,v in meta.get('form',{}).items() if k in players}
    registrations={k:v for k,v in meta.get('registrations',{}).items() if k in players}
    upcoming=meta.get('clubGames',{})
    blocked=set(meta.get('statuses159',{}))
    for k,r in list(old.items()):
        if not k.isdigit():continue
        if r['c'].startswith('x') and k not in games and not clubs.intersection([r['a'],r['b']]):del old[k];continue
        r['kr']=[x for x in r['kr'] if x[1] in players]
        for x in r['kr']:
            if x[5]=='교체 미출전':x[5]='벤치 미출전'
        if only is None or k in only:
            apply_review(k,r,reviews)
            localize(r)
    retry=meta.get('retry',{})
    errors=[]
    discovered=meta.get('discovered')
    if only is None and (age(now,discovered)>=360 or not form or not registrations):
        add={}
        with cf.ThreadPoolExecutor(3) as pool:
            tasks={pid:pool.submit(discover_profile,pid,p,now,registrations.get(pid)) for pid,p in players.items()}
            for pid,task in tasks.items():
                try:
                    more,rows,league,registrations[pid]=task.result()
                    reg=registrations[pid]
                    if reg['status']!='active' or reg['team']!=players[pid][1]:
                        if reg['status']=='pending':errors.append(pid)
                        continue
                    add.update(more)
                    form[pid]=dict(rows=rows,at=at,name=players[pid][0],slug=players[pid][3],club=players[pid][2])
                    if league:form[pid]['league']=league
                except Exception as exc:
                    print('::warning::Player',pid,str(exc)[:90]);errors.append(pid)
        scan_players={pid:[p[0],registrations.get(pid,{}).get('team',p[1]),*p[2:]] for pid,p in players.items()
                      if registrations.get(pid,{}).get('status','active')=='active'}
        states,provisional={},{}
        team_rows,blocked,failed=tracking97.scan(now,scan_players,page,states,provisional)
        # A moved league or cup match can arrive before the season feed.
        # Suppress the disputed kickoff until both sources agree on the ID.
        for key,g in team_rows.items():
            if (key in games and g[0]>at[:16] and not games[key][5]
                    and (games[key][0]!=g[0] or clubids(games[key])!=g[1:3])):
                blocked.add(key)
                states[key]='pending'
        tracking97.retain_unconfirmed(meta,now,games,team_rows,states,provisional)
        if failed:
            for key,state in meta.get('statuses159',{}).items():
                if key not in team_rows:states.setdefault(key,state)
        blocked.update(states)
        meta['statuses159']={key:states.get(key,'pending') for key in sorted(blocked)}
        meta['provisional165']=provisional
        team_rows=active_games(team_rows)
        extra={k:v for k,v in extra.items() if moment(v[0])>now-timedelta(days=5) and (v[0]<=at[:16] or failed.intersection(v[1:3]) or errors)}
        extra.update({k:v for k,v in add.items() if k not in games})
        extra=tracking97.reconcile(games,extra,team_rows,blocked,clubids)
        # A failed team request cannot withdraw the last verified future fixture.
        pending={k:g for k,g in upcoming.items() if failed.intersection(g[1:3]) and k not in blocked}
        upcoming={k:g for k,g in {**pending,**team_rows}.items() if k not in blocked and k in games and g[0]>at[:16]
                  and games[k][0]==g[0] and clubids(games[k])==g[1:3]}
        discovered=at if not errors and not failed else (now-timedelta(hours=5)).isoformat(timespec='minutes')
    if only is None:extra.update(schedule_gaps(now,{**extra,**games},players,blocked=blocked))
    elif supplement:extra.update(supplement)
    for k in blocked:extra.pop(k,None)
    for k,v in extra.items():games.setdefault(k,v)
    cups=read('pulse/cups.json')
    teams=json.JSONDecoder().raw_decode(Path('teams/roster30.js').read_text().split('window.ccClubs30=',1)[1])[0]
    teams=season_clubs(teams,season_state())
    known={p[1]:p[2] for p in players.values()}
    known[tracking97.KOREA]='대한민국'
    active_players={pid:p for pid,p in players.items()
                    if contracts159.eligible(registrations.get(pid,{}),p[1],now.date().isoformat())}
    for key,row in old.items():
        if key.isdigit() and row.get('state')=='pre':
            row['kr']=[r for r in row.get('kr',[]) if r[1] in active_players]
    kor=read('players/overseas.json')['players']
    words={(p['club'],f.get('kickoff','')[:16]):(f.get('opponent'),f.get('competition')) for p in kor for f in p.get('fixtures',[]) if not retired_fixture(f)}
    def label(g,r):
        code=g[3]
        if code in CUPS:
            r['names']=[cups[code]['teams'][s][0] for s in g[1:3]]
            r['league']={'42':'챔피언스리그','73':'유로파리그','130':'MLS','223':'J1리그'}[code]
        elif code in CODES:
            r['names']=[teams[s].get('short') or teams[s]['name'] for s in g[1:3]]
            r['league']=teams[g[1]]['league']
        else:
            r['names']=[known.get(tid,n) for tid,n in zip(g[1:3],g[6])]
            for i,n in enumerate(r['names']):
                if (n,g[0]) in words:
                    opp,league=words[n,g[0]]
                    if opp and g[2-i] not in known:r['names'][1-i]=opp
                    if league:r['league']=league
    result={k:v for k,v in old.items() if k.isdigit() and k not in games and v.get('state')=='post' and (now-moment(v['t'])).total_seconds()<=5*86400}
    if only is not None:
        # A fallback may never prune unrelated matches, refresh players or change
        # the discovery timestamp. The normal scheduled run owns housekeeping.
        old=read(TARGET)
        result={k:r for k,r in old.items() if k.isdigit() and k not in only}
    due={};fail={} if only is None else {k:v for k,v in retry.items() if k not in only}
    for k,g in games.items():
        if only is not None and k not in only:continue
        delta=(now-moment(g[0])).total_seconds()/60
        if delta>5*1440:continue
        prev=old.get(k)
        if prev and tuple(prev.get(x) for x in ('t','a','b','c'))==tuple(g[:4]):result[k]=prev
        else:prev=None
        if midpoint:
            if not prev or not midpoint_due(now,prev) or k in retry:continue
        elif only is not None and prev:
            if prev.get('state')=='post':
                if not final_needs_check(g,prev) or age(now,prev.get('checked'))<5:continue
            elif not refresh_due(now,g,prev,clubs=clubs,backup=backup):continue
        # Large cup rounds need live coverage, not a burst of historical requests.
        if g[3].removeprefix('x') in DOMESTIC and not clubs.intersection(g[1:3]):
            if delta < -120 or (delta>300 and not prev):continue
        if not -4320<=delta<=5760:continue
        if not prev and delta>4320:continue
        elapsed=age(now,(prev or {}).get('checked') or (prev or {}).get('at'))
        if prev and prev.get('state')=='post':
            # Revisit a recent ambiguous appearance once, including records from the old validator.
            repair=not any(verified_sides(prev)) and not prev.get('xiRechecked') and any(
                x[5] in ('출전','출전 미확인') for x in prev.get('kr',[]))
            interval=5 if final_needs_check(g,prev) and delta<=300 else final_interval(prev,delta)
            if interval is None or (elapsed<interval and not repair):continue
        elif delta < -120 and elapsed<360:continue
        elif delta>300 and elapsed<120:continue
        wait=1 if lineup_pending(now,g,prev or {'state':'pre'},clubs) else retry_delay(now,g)
        if k in retry and 0<=age(now,retry[k])<wait:
            fail[k]=retry[k];continue
        due[k]=g
    opened=sum(active_game(now,g) for g in due.values())
    with cf.ThreadPoolExecutor(min(MAX_OPEN_READS,max(4,opened))) as pool:
        tasks={k:pool.submit(read_match,k,due[k],active_players,result.get(k),now,started)
               for k in collection_order(now,due,clubs,result)}
        preview=None
        if (backup or midpoint) and os.getenv('CC_PREVIEW_LIVE')=='1':
            def preview(ready):
                preview_live(now,original,result,ready)
        for k,task in ready_first(tasks,preview):
            try:
                r,observed,duration_ms,retried=task.result()
                seen_at=datetime.fromisoformat(observed).isoformat(timespec='minutes')
                if not r:
                    result.pop(k,None);continue
                g=due[k];label(g,r)
                apply_review(k,r,reviews)
                localize(r)
                previous=result.get(k,{})
                delta=(now-moment(g[0])).total_seconds()/60
                if r['state']=='pre' and delta>20:raise ValueError('Waiting for kickoff update')
                if r['state']=='in' and delta>300:raise ValueError('Stale live status')
                if not r['complete']:print('::warning::Unconfirmed goal log',k)
                if g[3]=='223' and (not r.get('l') or r.get('xiUrl')):
                    official=reviewed_j1(k,g,now)
                    if official:
                        r.pop('partialXI',None)
                        r.update(official)
                    elif r.get('xiUrl'):
                        for field in ('l','xiUrl','xiChecked'):r.pop(field,None)
                if r.get('xiChecked'):r['at']=r['xiChecked']
                elif verified_sides(previous)==verified_sides(r) and previous.get('at') and not previous.get('xiUrl'):r['at']=previous['at']
                else:r['at']=seen_at
                if -120<=delta<0 and r['state']=='pre' and previous.get('checked') and all(previous.get(i)==v for i,v in r.items()) and 0<=age(now,previous['checked'])<5 and not lineup_pending(now,g,previous,clubs):
                    continue
                # A later statistics refresh must not reset the spoiler window.
                if r['state']=='post':
                    if not any(verified_sides(r)) and r.get('kr'):r['xiRechecked']=True
                    if previous.get('finishedAt'):
                        r['finishedAt']=previous['finishedAt']
                    elif previous.get('state')!='post' and 0<=delta<=300:
                        r['finishedAt']=seen_at
                if r['state']==previous.get('state')=='post' and r['complete'] and not r.get('lastAttempt'):
                    r['finalChecked']=seen_at if final_needs_check(g,previous) else previous['finalChecked']
                if not r['complete']:
                    r['verifiedGoals']=previous.get('verifiedGoals',[e for e in previous.get('events',[]) if e[3] in GOALS])
                elif not r.get('lastAttempt'):
                    r.pop('verifiedGoals',None)
                if not r.get('lastAttempt') and (r['state']=='in' or previous.get('state')=='in'):
                    r['collectedAt']=observed
                    r['timing101']=coverage101.measurement(previous,r,observed,duration_ms)
                elif previous.get('timing101') and previous.get('collectedAt'):
                    r['timing101']=previous['timing101']
                    r['collectedAt']=previous['collectedAt']
                history=changes(previous,r,observed,retry.get(k) or (at if retried else None))
                if history:r['observations']=history
                result[k]=dict(r,checked=previous.get('checked',seen_at) if r.get('lastAttempt') else seen_at)
            except Exception as exc:
                print('::warning::Match',k,str(exc)[:105]);fail[k]=at
    # Removal from the live roster must not discard past appearances.
    for k,original_row in finished.items():
        if k not in result:
            row=old.get(k)
            archive_final(k,row if row and len(row['kr'])>=len(original_row['kr']) else original_row)
    result['_meta']=dict(extra=extra,discovered=discovered,retry=fail,form=form) if only is None else dict(old['_meta'],retry=fail)
    if registrations:result['_meta']['registrations']=registrations
    if meta.get('statuses159'):result['_meta']['statuses159']=meta['statuses159']
    if meta.get('provisional165'):result['_meta']['provisional165']=meta['provisional165']
    if upcoming:result['_meta']['clubGames']=upcoming
    if only is not None and supplement:
        result['_meta']['extra']={**old['_meta'].get('extra',{}),**supplement}
    sync_form(result,players,only)
    if len(games)<len(CODES)+len(CUPS) or not all(any(g[3]==n for g in games.values()) for n in list(CODES)+list(CUPS)):
        raise ValueError('Partial schedule')
    audit(now,games,result,fail,active_players,due,errors,blocked)
    # Ignore ordering alone, including when a backup visits just two rows.
    if json.loads(original)!=result:
        temp=TARGET.with_suffix('.tmp')
        temp.write_text(compact(result)+'\n')
        temp.replace(TARGET)
    print('Players',len(players),'fixtures',len(games),'checked',len(due),'saved',len(result)-1,'retry',len(fail))
    # Do not report a successful collection if every active match failed but
    # unrelated backfills succeeded. The workflow retries the verified snapshot.
    if all_active_failed(now,due,fail) or (due and all(k in fail for k in due)) or len(errors)==len(players):
        raise RuntimeError('Provider unavailable, retained verified data')
    return result

if __name__=='__main__':run()
