"""Persistent match ledger. Imported by season47; never fetch a player a second time."""
from pathlib import Path
import json,re
from datetime import date
from update_leagues import TODAY,stamp,compact,retired_cup,retired_fixture,MLS_CONFERENCES,MLS_SEASON
from records99 import CLUBS,final
from cups172 import season_entry

# Previously verified European and North American clubs of the current registry.
CLUB_IDS={2054260,10188,9987,9925,9773,10235,8687,8638,8683,10189,8602,178475,10194,
           9788,8165,94943,8459,130394,8548,7732,494050,1784557,8658,8271,8262,
           8406,8350,9937,8149,10269,8358,8264,10214,10011,8342,8113,8295,9830,
           10251,9800,9906,9847,8661,10267,10001,8669,8462,10172,158085,9904,
           8196,1346404,1427963,207242,9956,9991,9905,9977,8150,10003,4678,9850,
           9827,867280,8586,9823,9875,8695}
ROOT=Path('teams/data41/season47')
FILE=ROOT/'ledger106.json'
# These clubs play a calendar year even when continental cups span two years.
MLS_TEAMS=set.union(*MLS_CONFERENCES.values())
CALENDAR=MLS_TEAMS|{'1346404','109373','1897657','46038','92630'}
CLUB_NAMES={**CLUBS,'Jeonbuk Hyundai Motors FC':'전북 현대','FC Seoul':'FC 서울',
            'Pohang Steelers':'포항 스틸러스','Yongin FC':'용인 FC','Brentford U21':'브렌트퍼드 U21'}
LABELS={'MLS':'MLS','Premier League':'프리미어리그','LaLiga':'라리가','Bundesliga':'분데스리가',
 '2. Bundesliga':'독일 2부','3. Liga':'독일 3부','Liga Portugal':'포르투갈 1부','Championship':'잉글랜드 2부',
 'Süper Lig':'튀르키예 1부','Premiership':'스코틀랜드 1부','Superligaen':'덴마크 1부',
 'First Division A':'벨기에 1부','DFB Pokal':'독일컵','Europa League':'유로파리그',
 'Conference League':'콘퍼런스리그','Champions League':'챔피언스리그','Taça de Portugal':'포르투갈컵',
 'Scottish Cup':'스코틀랜드컵','Swiss Cup':'스위스컵','Super Cup':'슈퍼컵','League Cup':'리그컵',
 'FA Cup':'FA컵','EFL Cup':'리그컵','Belgian Cup':'벨기에컵','Open Cup':'미국 오픈컵',
 'CONCACAF Champions Cup':'북중미 챔피언스컵','Leagues Cup':'리그스컵','Turkish Cup':'튀르키예컵',
 'DBU Pokalen':'덴마크컵','Super Liga':'세르비아 1부','Super League':'스위스 1부',
 'Premier League 2':'프리미어리그 2','K League 1':'K리그1','Cup':'컵대회','Major League Soccer':'MLS',
 'Taca de Portugal':'포르투갈컵','EFL Trophy':'EFL 트로피','LaLiga2':'스페인 2부','Ligue 1':'리그 1',
 'K League 2':'K리그2','Eredivisie':'에레디비시','AFC Champions League Elite':'아시아 챔피언스리그 엘리트',
 'AFC Champions League Two':'아시아 챔피언스리그 2'}
ROLES={'선발':'선발','교체 출전':'교체','교체':'교체','출전':'출전','명단 제외':'명단 제외','벤치 미출전':'벤치','벤치':'벤치'}

# Reviewed FotMob matchFacts.events at https://www.fotmob.com/match/{id}.
# Low-coverage player cards report zero despite the named goalscorer. Keep
# event IDs and minutes so the two corrections can be independently checked.
GOAL_EVENTS={
    '5960584':('1238478','2026-08-16T01:00','9956','4036',False,5,0,[(14310472,90)]),
    '6062261':('1238478','2026-10-18T00:00','9956','7935',False,8,0,[(14590466,71),(14590472,78)]),
}

def reviewed_goals(pid,mid,row):
    evidence=GOAL_EVENTS.get(mid)
    if (evidence and evidence[:-1]==(pid,row[0],row[2],row[3],*row[6:9])
            and row[5]=='스위스컵' and row[9] in ('교체','선발','출전') and row[11] in (None,0)):
        row[11]=len(evidence[-1])

def read(path):
    return json.loads(Path(path).read_bytes())

def period(day,calendar,team=None):
    d=date.fromisoformat(day[:10])
    # Keep the single-year Sprint and the following cross-year season separate,
    # including when an older match reappears in a later player's feed.
    if team in MLS_TEAMS:calendar=day[:10]<MLS_SEASON+'-07-01'
    if calendar:return str(d.year)
    y=d.year-int(d.month<7)
    return f'{y}/{y+1}'

def count(v,limit=999):
    return int(v) if str(v).isdigit() and 0<=int(v)<=limit else None

def score(v):
    try:
        n=float(v)
        if 0<n<=10:return round(n,1)
    except (TypeError,ValueError):pass
    return None

def competition(label,tid):
    if label=='Bundesliga' and tid=='10011':return '오스트리아 1부'
    if label.endswith(' Qualification'):return competition(label.removesuffix(' Qualification'),tid)+' 예선'
    return LABELS.get(label,label)

def calendar_team(tid,entries):
    if tid in CALENDAR:return True
    years=[v['seasonName'] for v in entries if str(v['teamId'])==tid]
    if not years:return False
    return '/' not in years[0] and not any('/' in y for y in years[:3])

def collect(data,team,prior,today=TODAY):
    pid=str(data['id'])
    team=str(team)
    if str(data['primaryTeam']['teamId'])!=team:raise ValueError('registration mismatch')
    if prior and prior['id']!=pid:raise ValueError('player changed')
    entries=data['careerHistory']['careerItems']['senior']['seasonEntries']
    # Permit only known club teams, never international sides or all-star matches.
    allowed={str(e['teamId']) for e in entries}|{team}
    annual=calendar_team(team,entries)
    active=period(today,annual,team)
    if team in MLS_TEAMS:annual='/' not in active
    totals=dict((prior or {}).get('totals',{}))
    for e in entries:
        year=e['seasonName']
        if e['teamId'] not in CLUB_IDS or not re.fullmatch(r'20\d\d(?:/20\d\d)?',year):continue
        e=season_entry(pid,e)
        nums=[count(e.get(k)) for k in ('appearances','goals','assists')]
        if nums[0] is not None:totals[str(e['teamId'])+'@'+year]=nums
    obj=dict(id=pid,team=team,season=active,day=today,annual=annual,totals=totals,
             clubs=dict((prior or {}).get('clubs',{})),games=dict((prior or {}).get('games',{})))
    for e in entries:
        if e['teamId'] in CLUB_IDS:
            obj['clubs'][str(e['teamId'])]=CLUB_NAMES.get(e['team'],e['team'])
    added=0
    for g in data.get('recentMatches') or []:
        tid=str(g.get('teamId'))
        if retired_fixture(g) or tid not in allowed or 'friendl' in g['leagueName'].lower():continue
        t=stamp(g['matchDate']['utcTime'])
        if t[:10]>=today:continue  # The match centre verifies same-day games.
        status=('교체' if g.get('subbedIn') else '선발') if g.get('playedInMatch') else ('벤치' if g.get('onBench') else '')
        if not status:continue
        mid=str(g['id'])
        if tid==team:added+=1
        season=period(t,annual if tid==team else calendar_team(tid,entries),tid)
        obj['clubs'][tid]=CLUB_NAMES.get(g['teamName'],g['teamName'])
        put(obj,mid,t,season,tid,str(g['opponentTeamId']),g['opponentTeamName'],g['leagueName'],
            g['isHomeTeam'],g['homeScore'],g['awayScore'],status,g.get('minutesPlayed'),g.get('goals'),
            g.get('assists'),(g.get('ratingProps') or {}).get('rating'))
    if not added and not obj['games'] and not totals:raise ValueError('no verified club history')
    return obj

def put(obj,mid,t,season,tid,oid,opponent,league,home,h,a,status,minutes,goals,assists,rating):
    if (retired_cup(league) or not mid.isdigit() or not oid.isdigit() or tid==oid or not opponent or not league or
        not re.fullmatch(r'20\d\d-\d\d-\d\dT\d\d:\d\d',t) or
        not isinstance(home,bool) or count(h,99) is None or count(a,99) is None or
        status not in ROLES or 'friendl' in league.lower() or '친선' in league):return
    if not home:h,a=a,h
    role=ROLES[status]
    if role in ('벤치','명단 제외'):
        if minutes or goals or assists:return
        minutes=goals=assists=0
        rating=None
    before=obj['games'].get(mid)
    record=[t,season,tid,oid,opponent,competition(league,tid),home,int(h),int(a),role,
            count(minutes,160),count(goals,40),count(assists,40),score(rating)]
    if before:
        if before[2:4]!=record[2:4] or before[6]!=home:return
        if before[9]=='벤치' and role=='명단 제외':return
        if before[9] in ('선발','교체','출전') and role in ('벤치','명단 제외'):return
        if role=='출전' and before[9] in ('선발','교체'):record[9]=before[9]
        for i in range(10,14):
            if record[i] is None:record[i]=before[i]
    reviewed_goals(obj.get('id'),mid,record)
    obj['games'][mid]=record

def merge_final(ledger,rows,team_ids):
    for mid,r in rows.items():
        if not mid.isdigit() or not final(r):continue
        ids=[team_ids.get(str(r[k]),str(r[k])) for k in ('a','b')]
        for side,pid,name,club,slug,status,*_ in r.get('kr',[]):
            key=slug.removeprefix('atlas/')
            p=ledger.get(key)
            if not p or str(pid)!=p['id'] or ids[side]!=p['team'] or status not in ROLES:continue
            stat=next((row for row in r.get('stats',[]) if row[0]==side and str(row[1])==str(pid)),None)
            if not stat and status not in ('벤치 미출전','명단 제외','벤치'):continue
            stat=stat or [None]*10
            t=r['t']
            put(p,mid,t,period(t,p['annual'],ids[side]),ids[side],ids[1-side],r['names'][1-side],r['league'],
                side==0,*r['score'],status,stat[4],stat[8],stat[9],stat[3])

def save(ledger):
    feed=read('teams/data41/subscriptions/index.json')
    ids={slug:tid for tid,(_,slug) in feed['teams'].items() if slug}
    merge_final(ledger,read('pulse/lineups.json'),ids)
    labels=read('teams/cup-names.json')
    for row in ledger.values():
        for game in row['games'].values():
            raw=game[4]
            game[4]=feed['teams'].get(game[3],[None])[0] or labels.get(raw) or CLUB_NAMES.get(raw,raw)
        row['games']=dict(sorted(row['games'].items(),key=lambda kv:(kv[1][0],kv[0]),reverse=True))
    if not ledger or FILE.exists() and read(FILE)==ledger:return
    temp=FILE.with_suffix('.tmp')
    temp.write_bytes((compact(dict(sorted(ledger.items())))+'\n').encode())
    temp.replace(FILE)
