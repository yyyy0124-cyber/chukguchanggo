"""Recheck discrepancies off the live path. Never infer an appearance from a season count."""
from datetime import datetime, timedelta
from pathlib import Path
import re
import subprocess
import time

from contracts159 import eligible
from cups172 import season_entry
from matchday import SIDES, participation, player_rows, roster
from season106 import FILE, ROOT, count, period, put, read
from season161 import publish
from update_leagues import KST, page, retired_fixture, stamp

STATE=Path('_editorial/reconcile163.json')
CAREERS=ROOT/'careers.json'
ACTIVE=('선발','교체','교체 출전','출전')
ERRORS=(ValueError,TypeError,KeyError,IndexError,AttributeError,OSError,subprocess.SubprocessError)


def current(person, supplement):
    extra=supplement.get('extra',{}) if str(supplement.get('pid'))==person['id'] else {}
    scope=[person['season'],person['team']]
    games=dict(person['games'])
    for mid,row in extra.items():
        day=row[0][:10]
        if supplement.get('dates',{}).get(mid)==day and (mid not in games or games[mid][0][:10]==day):
            games[mid]=row
    return {mid:g for mid,g in games.items() if g[1:3]==scope}


def stats(rows):
    played=[g for g in rows.values() if g[9] in ACTIVE]
    return [len(played),*[sum(g[i] for g in played) if all(g[i] is not None for g in played)
                          else None for i in (11,12)]]


def values(row):
    return [count(row.get(k)) for k in ('appearances','goals','assists')]


def profile(data,person,career):
    pid,team=person['id'],person['team']
    if str(data['id'])!=pid or str(data['primaryTeam']['teamId'])!=team or career['id']!=pid:
        raise ValueError('changed registration')
    entries=data['careerHistory']['careerItems']['senior']['seasonEntries']
    row,=[r for r in entries if str(r['teamId'])==team and r['seasonName']==person['season']]
    row=season_entry(pid,row)
    target,=[r for r in career['rows'] if r[:2]==[person['season'],row['team']]]
    total=values(row)
    parts=[[r['leagueName'],*values(r)] for r in row.get('tournamentStats') or []
           if not r.get('isFriendly') and not retired_fixture(r)]
    if not parts or total[0] is None or any(not name or apps is None for name,apps,*_ in parts):
        raise ValueError('incomplete season')
    if any(total[i] is not None and sum(x[i+1] or 0 for x in parts)!=total[i] for i in range(3)):
        raise ValueError('different competition coverage')
    return total,parts,target


def fixtures(data,person,rows,now,registration=None):
    team=person['team']
    if str(data['details']['id'])!=team:raise ValueError('wrong club calendar')
    days={g[0][:10] for g in rows.values()}
    result={}
    for f in data['fixtures']['allFixtures']['fixtures']:
        s=f['status']
        if s.get('finished') is not True or any(s.get(k) for k in ('cancelled','postponed','abandoned','awarded')):continue
        t=stamp(s['utcTime'])
        if t>=now.isoformat()[:16] or t[:10] in days or period(t,person['annual'],team)!=person['season']:continue
        if registration and not (registration.get('since') or '')<=t[:10]<=(registration.get('until') or '9999-12-31'):continue
        mid=str(f['id'])
        if not mid.isdigit() or mid in rows or not f['pageUrl'].endswith('#'+mid):continue
        league=f['tournament']
        if (retired_fixture(league) or 'friend' in league['name'].lower()
                or str(league['leagueId'])=='489' or not str(league['leagueId']).isdigit()):continue
        ids=[str(f[k]['id']) for k in ('home','away')]
        score=[count(f[k]['score'],99) for k in ('home','away')]
        if ids.count(team)!=1 or None in score or not all(x.isdigit() for x in ids):continue
        result[mid]=(t,ids,score,str(league['leagueId']))
    return dict(sorted(result.items(),key=lambda pair:pair[1][0],reverse=True))


def recover(person,mid,expected,d):
    """Require two matching fixture headers and direct evidence of participation."""
    meta=d['general']
    status=d['header']['status']
    if status.get('finished') is not True or retired_fixture(meta):return False
    if any(status.get(k) or meta.get(k) for k in ('cancelled','postponed','abandoned','awarded',
                                                  'homeTeamIsNationalTeam','awayTeamIsNationalTeam')):return False
    t,ids,score,league=expected
    if str(meta['matchId'])!=mid or stamp(meta['matchTimeUTCDate'])!=t:return False
    if [str(meta[x]['id']) for x in SIDES]!=ids or league not in (str(meta['leagueId']),str(meta.get('parentLeagueId'))):return False
    if not re.fullmatch(fr'{score[0]}\s*[-–:]\s*{score[1]}',status.get('scoreStr','')):return False
    pid,team=person['id'],person['team']
    side=ids.index(team)
    c=d['content']
    members=[p for p in (c.get('playerStats') or {}).values() if str(p.get('id'))==pid]
    if len(members)!=1 or str(members[0].get('teamId'))!=team:return False
    rows=player_rows(c,ids,{pid})
    stat=next((s for s in rows if s[0]==side and s[1]==pid),None)
    if not stat:return False
    if not stat[4] or (stat[8] or 0)+(stat[9] or 0)>score[side]:return False
    lineup=c.get('lineup') or {}
    verified=lineup.get('lineupType')=='standard'
    kr,_=participation(c,ids,{pid:(pid,team,'','')},verified,rows,'post')
    role=kr[0][5]
    if (role not in ACTIVE or mid in person['games'] or period(t,person['annual'],team)!=person['season']
            or any(g[0][:10]==t[:10] and g[2]==team for g in person['games'].values())):return False
    put(person,mid,t,person['season'],team,ids[1-side],meta[SIDES[1-side]]['name'],meta['leagueName'],
        side==0,*score,role,stat[4],stat[8],stat[9],stat[3])
    return mid in person['games']


def reconcile(ledger,careers,extras,prior,now,fetch,limit=4,match_limit=4,registrations=None):
    saved={}
    queue=[]
    for key,p in ledger.items():
        rows=current(p,extras.get(key,{}))
        scope=p['team']+'@'+p['season']
        total=p['totals'].get(scope)
        who=dict(pid=p['id'],team=p['team'],season=p['season'])
        old=prior.get(key,{})
        if any(old.get(k)!=v for k,v in who.items()):old={}
        if registrations is not None:
            registration=registrations.get(p['id'])
            if (not registration or registration['slug']!=key or registration['club']!=p['team']
                    or not eligible(registration,p['team'],now.date().isoformat())):
                if old:saved[key]=old
                continue
        if not total or stats(rows)==total:
            if old.get('seasonTotal')==total and old.get('competitions'):
                saved[key]=dict(who,seasonTotal=total,competitions=old['competitions'],checked=old['checked'])
            continue
        if old:saved[key]=old
        last=max((g[0] for g in rows.values() if g[9] in ACTIVE),default='')
        earlier=last==old.get('last')
        if earlier and old.get('retry','')>now.isoformat():continue
        queue.append((earlier,old.get('checked',''),key,who,last,rows,scope))
    for same,_,key,state,last,rows,scope in sorted(queue)[:limit]:
        p=ledger[key]
        old=saved.get(key,{})
        attempts=old.get('attempts',0)+1 if same else 1
        recent=last and last>=(now-timedelta(days=2)).isoformat()[:16]
        minutes=(30,90,240,720)[min(attempts-1,3)] if recent else 1440
        state.update(attempts=attempts,last=last,checked=now.isoformat(timespec='minutes'),
                     retry=(now+timedelta(minutes=minutes)).isoformat(timespec='minutes'))
        saved[key]={**old,**state}
        try:
            d=fetch('/players/'+p['id'],'p'+p['id'])['data']
            total,parts,target=profile(d,p,careers[key])
            state.update(seasonTotal=total,competitions=parts)
            saved[key]=state
            if total[0]>stats(rows)[0] and match_limit:
                team=p['team']
                dates=fixtures(fetch('/teams/'+team+'/fixtures','team'+team),p,rows,now,
                               (registrations or {}).get(p['id']))
                checked=old.get('reviewed',[]) if same else []
                pending=[mid for mid in dates if mid not in checked] or list(dates)
                state.update(missing=list(dates),reviewed=[m for m in dates if m not in pending])
                for mid in pending[:match_limit]:
                    match_limit-=1
                    try:
                        verified=recover(p,mid,dates[mid],fetch('/match/'+mid,'m'+mid))
                    except ERRORS as exc:
                        print('::warning::Missing fixture evidence',mid,type(exc).__name__)
                        continue
                    if verified:
                        rows[mid]=p['games'][mid]
                        state['missing'].remove(mid)
                        if stats(rows)[0]>=total[0]:break
                    else:state['reviewed'].append(mid)
            # Do not promote an isolated season update. Require independent match
            # agreement and a matching previous row in both published snapshots.
            if total==stats(rows) and target[2:]==p['totals'][scope] and total[0]>=p['totals'][scope][0]:
                p['totals'][scope]=total
                target[2:]=total
                for field in ('attempts','last','retry','missing','reviewed'):state.pop(field,None)
        except ERRORS as exc:
            print('::warning::Retaining season evidence',key,type(exc).__name__)
    return saved


def run(fetch=None,limit=4,match_limit=4):
    ledger=read(FILE)
    careers=read(CAREERS)
    extras=read('records/season135.json')['players']
    prior=read(STATE)['players'] if STATE.exists() else {}
    deadline=time.monotonic()+35
    cache={}
    def bounded(url,key):
        if key not in cache:cache[key]=page(url,key,deadline=min(deadline,time.monotonic()+8))
        return cache[key]
    raw=read('pulse/lineups.json')['_meta'].get('registrations',{})
    registered={pid:dict(raw.get(pid,{}),slug=slug.removeprefix('atlas/'),club=team)
                for pid,(_,team,_,slug) in roster().items()}
    saved=reconcile(ledger,careers,extras,prior,datetime.now(KST),fetch or bounded,limit,match_limit,registered)
    for person in ledger.values():
        person['games']=dict(sorted(person['games'].items(),key=lambda kv:(kv[1][0],kv[0]),reverse=True))
    docs={path:doc for path,doc in ((FILE,ledger),(CAREERS,careers),(STATE,dict(players=saved)))
          if not path.exists() or read(path)!=doc}
    publish(docs)
    print('Unresolved player season totals:',sum('retry' in v for v in saved.values()))


if __name__=='__main__':run()
