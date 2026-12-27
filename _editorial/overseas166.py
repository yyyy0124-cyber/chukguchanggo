"""Standings and club results outside the main league feeds. Run from the repository root."""
import concurrent.futures as cf
from datetime import datetime
from pathlib import Path
import json
import re

# Club ID, route, league ID. The reserve team must never resolve to Brentford's first team.
CLUBS={
    '158085':('arouca','61'), '8262':('darmstadt','146'), '4678':('alanyaspor','71'),
    '8271':('saarbrucken','208'), '10011':('austria-wien','38'),
    '2054260':('brentford-u21','9084'), '8295':('karlsruhe','146')
}
SLUGS={tid:v[0] for tid,v in CLUBS.items()}
OUT=Path('teams/data41/overseas166.json')
PULSE=Path('pulse')

def standings(raw,code):
    info=raw['details']
    season=info['selectedSeason']
    if (str(info['id'])!=code or season!=info['latestSeason'] or not re.fullmatch(r'\d{4}/\d{4}',season)
            or int(season[5:])!=int(season[:4])+1):
        raise ValueError('League season mismatch')
    tables=[t['data']['table']['all'] for t in raw['table'] if str(t['data']['leagueId'])==code]
    if len(tables)!=1 or len(tables[0])<4:raise ValueError('No unique league table')
    rows=[]
    for v in tables[0]:
        tid=str(v['id'])
        goals=list(map(int,v['scoresStr'].split('-')))
        rank,n,w,d,l,gd,pts=[v[k] for k in ('idx','played','wins','draws','losses','goalConDiff','pts')]
        if (not tid.isdigit() or not v['name'] or len(goals)!=2 or v.get('ongoing') or
            any(type(x)!=int for x in (rank,n,w,d,l,gd,pts)) or min(w,d,l)<0 or n!=w+d+l or
            gd!=goals[0]-goals[1] or not v.get('deduction') and pts!=3*w+d):
            raise ValueError('Inconsistent standings')
        rows.append([rank,tid,v['name'],n,w,d,l,gd,pts,*goals])
    if len({x[1] for x in rows})!=len(rows) or sorted(x[0] for x in rows)!=list(range(1,len(rows)+1)):
        raise ValueError('Incomplete standings')
    return season,sorted(rows)

def full_table(rows,labels,aliases):
    """Keep the club card and the searchable table on one verified league snapshot."""
    table=[[rank,tid,labels.get(tid) or name,*stats] for rank,tid,name,*stats in rows]
    links={}
    for _,tid,*_ in table:
        slug=SLUGS.get(tid) or (aliases.get(tid) or [None,None])[1]
        if slug and re.fullmatch('[a-z0-9-]+',slug) and (Path('teams')/slug/'index.html').is_file():
            links[tid]=slug
    return dict(table=table,links=links)

def confirmed(tid,game,saved):
    """A match page uses the home team's score first, even for an away result."""
    pair=[game['other'],tid] if game['away'] else [tid,game['other']]
    goals=game['score'][::-1] if game['away'] else game['score']
    return (saved.get('state')=='post' and saved.get('t')==game['t'] and saved.get('score')==goals
            and [saved.get('a'),saved.get('b')]==pair and saved.get('u','').endswith('#'+game['id']))

def archived(tid,game):
    path=PULSE/'history'/(game['id']+'.json')
    return path.is_file() and confirmed(tid,game,json.loads(path.read_bytes()))

def league_confirms(tid,game,matches):
    from update_leagues import stamp
    found=[m for m in matches if str(m.get('id'))==game['id']]
    if len(found)!=1:return False
    match=found[0]
    status=match['status']
    if status.get('finished') is not True or any(status.get(k) for k in (
            'cancelled','abandoned','postponed','matchTimeTbd','matchDateTbd')):return False
    score=re.fullmatch(r'(\d{1,2})\s*[-–:]\s*(\d{1,2})',status.get('scoreStr') or '')
    if not score:return False
    return confirmed(tid,game,dict(state='post',t=stamp(status['utcTime']),u=match['pageUrl'],
        a=str(match['home']['id']),b=str(match['away']['id']),score=list(map(int,score.groups()))))

def protect_finals(tid,old,fixtures,league_ids,matches=()):
    # Matching season totals cannot detect swapped results or a missing cup tie.
    # An amended final kickoff needs independent confirmation from the match feed.
    previous=old.get('leagueGames',[])
    if any(g['id'] not in league_ids for g in previous):raise ValueError('Missing league result')
    rolling=None
    for game in [*previous,*old['recent']]:
        current=fixtures.get(game['id'])
        if not current or current['state']!='final' or any(
                current[k]!=game[k] for k in ('other','away','score')):
            raise ValueError('Missing or inconsistent final')
        if current['t']==game['t'] or archived(tid,current):continue
        if game['id'] in league_ids and league_confirms(tid,current,matches):continue
        if rolling is None:
            path=PULSE/'lineups.json'
            rolling=json.loads(path.read_bytes()) if path.is_file() else {}
        if not confirmed(tid,current,rolling.get(game['id'],{})):
            raise ValueError('Unconfirmed final kickoff')

def snapshot(tid,raw,board,labels,today,old=None,matches=()):
    from update_leagues import stamp,retired_cup
    from player_calendar159 import COMPETITIONS
    info=raw['details']
    season,rows=board
    code=CLUBS[tid][1]
    if (str(info['id'])!=tid or str(info['primaryLeagueId'])!=code or info['latestSeason']!=season
        or info.get('gender')!='male' and not (code=='9084' and info.get('gender')=='' and info.get('name')=='Brentford U21')):
        raise ValueError('Wrong club, competition or season')
    row=next(r for r in rows if r[1]==tid)
    if old and (old['id']!=tid or old['day']>today or old['season']>season or
                old['season']==season and old['line'][3]>row[3]):raise ValueError('Older table')
    fixtures={}
    league_ids=set()
    tally=[0,0,0,0,0]
    published={g['id']:g for g in old['upcoming']+old.get('retained',[])} if old and old['season']==season else {}
    for game in raw['fixtures']['allFixtures']['fixtures']:
        key=str(game['id'])
        code2=str(game['tournament'].get('leagueId') or '')
        if retired_cup(code2) or retired_cup(game['tournament'].get('name')):continue
        status=game['status']
        previous=published.get(key)
        if not status.get('utcTime'):
            if not previous or not any(status.get(k) for k in ('cancelled','abandoned','postponed')):continue
            # A withdrawal can be published without a new date. Cancel the
            # existing UID on the last verified date, never at a guessed time.
            status=dict(status,utcTime=previous['t'][:10])
        pair=[str(game[k]['id']) for k in ('home','away')]
        if not key.isdigit() or tid not in pair or pair[0]==pair[1] or not all(k.isdigit() for k in pair):
            raise ValueError('Unverified club fixture')
        if key in fixtures:raise ValueError('Duplicate fixture')
        away=pair[1]==tid
        other=game['home' if away else 'away']
        oid=str(other['id'])
        if previous and (previous['other'],previous['away'])!=(oid,away):
            raise ValueError('Changed club fixture participants')
        at=status['utcTime']
        only=bool(re.fullmatch(r'\d{4}-\d\d-\d\d',at))
        if only:datetime.fromisoformat(at)
        when=at if only else stamp(at)
        state=('cancelled' if status.get('cancelled') or status.get('abandoned') else
               'postponed' if status.get('postponed') else 'final' if status.get('finished') else
               'pending' if status.get('matchDateTbd') else 'tbd' if only or status.get('matchTimeTbd') else
               'live' if status.get('started') else '')
        score=None
        if state=='final':
            if when[:10]>today:raise ValueError('Future result')
            score=[game[k].get('score') for k in ('home','away')]
            if not all(type(n)==int and 0<=n<=99 for n in score):raise ValueError('Incomplete result')
            if away:score.reverse()
            if code2==code:
                league_ids.add(key)
                f,a=score
                tally[0 if f>a else 1 if f==a else 2]+=1
                tally[3]+=f;tally[4]+=a
        elif state and state!='live':when=when[:10]
        name=labels.get(oid) or other['name']
        cups={'186':'포르투갈컵','209':'DFB 포칼','142':'EFL 트로피','187':'포르투갈 리그컵'}
        fixtures[key]=dict(id=key,t=when,other=oid,name=name,away=away,state=state,score=score,
                           competition=cups.get(code2) or COMPETITIONS.get(code2,game['tournament']['name']))
    if tally!=row[4:7]+row[9:11]:raise ValueError('League results and table differ')
    if old and old['season']==season:protect_finals(tid,old,fixtures,league_ids,matches)
    ordered=sorted(fixtures.values(),key=lambda g:g['t'])
    recent=[g for g in ordered if g['state']=='final'][-5:][::-1]
    for g in recent:
        if archived(tid,g):g['history']=True
    future=[g for g in ordered if g['state']!='final' and g['t'][:10]>=today]
    upcoming=future[:8]
    # A newly inserted cup tie can push a previously subscribed match out of
    # the eight visible cards. Keep it only while the provider still lists it.
    retained=[g for g in future[8:] if g['id'] in published]
    start=max(0,min(row[0]-3,len(rows)-5))
    nearby=[[x[0],x[1],labels.get(x[1]) or x[2],x[3],x[7],x[8]] for x in rows[start:start+5]]
    return dict(id=tid,season=season,league=code,day=today,line=row,nearby=nearby,total=len(rows),
                recent=recent,upcoming=upcoming,leagueGames=[g for g in ordered if g['id'] in league_ids],
                **({'retained':retained} if retained else {}))

def finished_since_snapshot(tid,old,current):
    # A daily snapshot taken before kickoff should not wait until tomorrow.
    for game in old.get('upcoming',[]):
        row=current.get(game['id'],{})
        if row.get('state')!='post' or not row.get('u','').endswith('#'+game['id']):continue
        pair=[game['other'],tid] if game['away'] else [tid,game['other']]
        if [row.get('a'),row.get('b')]==pair and len(row.get('score') or [])==2:
            return True
    return False

def refresh(fetch=None,today=None,out=OUT,force=False):
    from update_leagues import KST,compact,page
    from player_calendar159 import OPPONENTS
    fetch=fetch or page
    today=today or datetime.now(KST).date().isoformat()
    data=json.loads(out.read_bytes()) if out.is_file() else {}
    pulse=PULSE/'lineups.json'
    current=json.loads(pulse.read_bytes()) if pulse.is_file() else {}
    todo={tid for tid,(slug,_) in CLUBS.items() if force or not data.get(slug,{}).get('table') or data.get(slug,{}).get('day')!=today
          or finished_since_snapshot(tid,data[slug],current)}
    if not todo:return data
    aliases=json.loads(Path('teams/data41/subscriptions/index.json').read_bytes())['teams']
    labels={**OPPONENTS,**{k:v[0] for k,v in aliases.items()}}
    labels.update(json.loads(Path(__file__).with_name('club_names166.json').read_bytes()))
    def table(code):
        raw=fetch('/leagues/'+code+'/overview','l'+code)
        return standings(raw,code),(raw.get('fixtures') or {}).get('allMatches') or ()
    def team(tid):
        return fetch('/teams/'+tid+'/fixtures','team'+tid)['fallback']['team-'+tid]
    updated=0
    with cf.ThreadPoolExecutor(3) as pool:
        tables={k:pool.submit(table,k) for k in sorted({CLUBS[t][1] for t in todo})}
        teams={t:pool.submit(team,t) for t in sorted(todo)}
        for tid,task in teams.items():
            slug,code=CLUBS[tid]
            try:
                board,matches=tables[code].result()
                updated_club=snapshot(tid,task.result(),board,labels,today,data.get(slug),matches)
                updated_club.update(full_table(board[1],labels,aliases))
                data[slug]=updated_club
                updated+=1
            except Exception as exc:
                print('::warning::Retaining last verified club snapshot',slug,type(exc).__name__,str(exc)[:85])
    if updated:
        tmp=out.with_suffix('.tmp')
        tmp.write_bytes((compact(dict(sorted(data.items())))+'\n').encode())
        tmp.replace(out)
    print('Overseas club pages:',updated,'updated,',len(todo)-updated,'retained')
    return data

if __name__=='__main__':refresh()
