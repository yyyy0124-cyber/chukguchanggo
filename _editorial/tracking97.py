"""Cross-check the team calendars independently of players' next-match cards."""
import concurrent.futures as cf
import re
import json
from urllib.request import urlopen
from datetime import datetime
from update_leagues import stamp, KST, retired_fixture, retired_cup
from contracts159 import evidence

KOREA='7804'
CHANNELS={'ger.1':'bundesliga','eng.1':'premierleague','esp.1':'laliga',
          'ita.1':'seriea','130':'mls','223':'jleagueinternational'}

def official_video(content,code):
    if code not in CHANNELS:return
    info=(content.get('matchFacts') or {}).get('highlights') or content.get('highlights')
    if not isinstance(info,dict):return
    found=re.fullmatch(r'https://www\.youtube\.com/watch\?v=([\w-]{11})',str(info.get('url')),re.ASCII)
    if not found:return
    video=found[1]
    try:
        with urlopen('https://www.youtube.com/oembed?format=json&url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3D'+video,timeout=4) as response:
            data=json.loads(response.read(32768))
        if str(data.get('author_url')).lower()=='https://www.youtube.com/@'+CHANNELS[code]:return video
    except (ValueError,OSError,AttributeError):pass
BLOCKED=('cancelled','postponed','abandoned','matchDateTbd','matchTimeTbd')

def registration(pid,person,data,previous,now=None):
    team=data.get('primaryTeam') or {}
    tid=str(team.get('teamId',''))
    # A partial response must never release a player. A complete profile can
    # explicitly withdraw its primary club during the transfer window.
    if (str(data.get('id'))==pid and data.get('primaryTeam','missing') is None
            and 'careerHistory' in data and 'transfers' in data):
        return dict(team=person[1],loan=None,changed=False,unattached=True)
    if str(data.get('id'))!=pid or not tid.isdigit() or int(tid)<=0:
        raise ValueError('Player identity or club unavailable')
    loan=team.get('onLoan')
    loan=loan if type(loan) is bool else None
    if tid!=person[1]:
        print('::warning::소속팀 변경 확인 필요',person[0],person[1],'→',tid,'임대' if loan else '')
    elif previous and loan is not None and previous.get('loan') not in (None,loan):
        print('::warning::임대 상태 변경',person[0],'임대' if loan else '임대 종료')
    if loan is None and (previous or {}).get('team') == tid:
        loan=previous.get('loan')
    details=evidence(pid,data,previous,(now or datetime.now(KST)).date().isoformat())
    return {'team':tid,'loan':loan,'changed':tid!=person[1],**details}

def schedule(tid,team,now,statuses=None,provisional=None):
    if str(team['details']['id'])!=tid:raise ValueError('Team mismatch')
    rows=team['fixtures']['allFixtures']['fixtures']
    if not isinstance(rows,list) or not rows:raise ValueError('No team calendar')
    found,blocked={},set()
    for e in rows:
        k=str(e.get('id',''))
        ids=[str((e.get(s) or {}).get('id','')) for s in ('home','away')]
        if not k.isdigit() or tid not in ids or ids[0]==ids[1] or not all(re.fullmatch('[1-9][0-9]*',n) for n in ids):continue
        status=e.get('status') or {}
        league=e.get('tournament') or {}
        if retired_fixture(league) or retired_cup(league.get('name')):continue
        code=next((str(league[x]) for x in ('parentLeagueId','leagueId') if re.fullmatch('[1-9][0-9]*',str(league.get(x)))),None)
        names=[e[s].get('name') for s in ('home','away')]
        labels=all(isinstance(n,str) and n.strip() for n in names+[league.get('name')])
        date_only=bool(re.fullmatch(r'\d{4}-\d\d-\d\d',str(status.get('utcTime'))))
        if date_only or any(status.get(i) for i in BLOCKED):
            if status.get('utcTime'):
                try:
                    local=status['utcTime'] if date_only else stamp(status['utcTime'])
                    at=datetime.fromisoformat(local).replace(tzinfo=KST)
                except (ValueError,TypeError,AttributeError):continue
                if not -3<=(at.date()-now.date()).days<=30:continue
                # Some competitions have no season feed. Keep the date and both
                # identities without publishing the provider's placeholder time.
                if provisional is not None and code and labels:
                    item=[at.date().isoformat(),*ids,code,names,league['name']]
                    if provisional.setdefault(k,item)!=item:provisional[k]=None
            blocked.add(k)
            if statuses is not None:
                statuses[k]=('cancelled' if status.get('cancelled') else 'postponed' if status.get('postponed')
                             else 'pending' if status.get('abandoned') or status.get('matchDateTbd') else 'tbd')
            continue
        url=e.get('pageUrl') or ''
        if not code or not re.fullmatch(r'/matches/[a-zA-Z0-9/-]+#'+k,url):continue
        try:
            t=stamp(status['utcTime'])
            dt=datetime.fromisoformat(t).replace(tzinfo=KST)
        except (KeyError,ValueError,TypeError,AttributeError):continue
        if not -72*3600<=(dt-now).total_seconds()<=30*86400:continue
        if not labels:continue
        row=[t,*ids,'x'+code,url,[],names,league['name']]
        if k in found and found[k][:4]!=row[:4]:blocked.add(k)
        found[k]=row
    return found,blocked

def scan(now,players,source,statuses=None,provisional=None):
    clubs={p[1] for p in players.values()}|{KOREA}
    def read(tid):
        team=source('/teams/'+tid+'/fixtures','team'+tid)['fallback']['team-'+tid]
        states,dates={},{}
        return (*schedule(tid,team,now,states,dates),states,dates)
    rows,blocked,failed={},set(),set()
    with cf.ThreadPoolExecutor(4) as pool:
        jobs={tid:pool.submit(read,tid) for tid in sorted(clubs)}
        for tid,job in jobs.items():
            try:data,skip,states,dates=job.result()
            except Exception as exc:
                print('::warning::구단 일정 재확인 필요',tid,type(exc).__name__)
                failed.add(tid)
                continue
            blocked.update(skip)
            if statuses is not None:
                for k,v in states.items():
                    statuses[k]=v if statuses.get(k,v)==v else 'pending'
            if provisional is not None:
                for k,v in dates.items():
                    if provisional.setdefault(k,v)!=v:provisional[k]=None
            for key,g in data.items():
                if key in rows and rows[key][:4]!=g[:4]:blocked.add(key)
                rows[key]=g
    for k in blocked:
        if k in rows and statuses is not None:statuses[k]='pending'
        if provisional is not None and (k in rows or not provisional.get(k)):provisional.pop(k,None)
        rows.pop(k,None)
    return rows,blocked,failed

def retain_unconfirmed(meta,now,games,team_rows,states,provisional):
    """A missing club entry is not evidence that an old kickoff was restored."""
    today=now.date().isoformat()
    for k,old_state in meta.get('statuses159',{}).items():
        if k in team_rows or k in states:continue
        saved=meta.get('provisional165',{}).get(k)
        source=games.get(k)
        if source and source[5]:continue
        day=saved[0] if saved else source[0][:10] if source else ''
        if day<today:continue
        states[k]=old_state
        if saved:provisional[k]=saved

def reconcile(games,extra,team_rows,blocked,ids):
    # Canonical season IDs and verified results always win. Never duplicate one
    # fixture under a second ID or attach it to another team's score.
    occupied={(g[0],*ids(g)) for g in games.values()}
    for key in blocked:
        extra.pop(key,None)
    for key,g in team_rows.items():
        if key in blocked or key in games or (g[0],*ids(g)) in occupied:continue
        prior=extra.get(key)
        if prior and prior[1:3]!=g[1:3]:
            print('::warning::경기 구단 불일치',key)
            continue
        extra[key]=g
    unique={}
    for key,g in sorted(extra.items(),key=lambda x:x[0] not in team_rows):
        signature=(g[0],*ids(g))
        if key in games or signature in occupied:continue
        unique[key]=g
        occupied.add(signature)
    return unique
