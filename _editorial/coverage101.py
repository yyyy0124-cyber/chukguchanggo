"""Look for fixtures omitted by the rolling schedule, without inventing match URLs."""
from datetime import datetime
import concurrent.futures as cf
import re
import tracking97
from update_leagues import KST, CODES

def priority(now,game,clubs):
    return (not clubs.intersection(game[1:3]),game[0]>now.isoformat(timespec='minutes')[:16])

def candidates(now,calendar,games,clubs,clubids,backup=False,blocked=()):
    existing=set()
    for game in games.values():
        existing.update((game[0],side) for side in clubids(game))
    pending={}
    conflicts=set(blocked)
    for code,season in calendar.items():
        if not isinstance(season,dict) or not code.isdigit():continue
        try:
            day=datetime.strptime(season['day'],'%Y-%m-%d').date()
            if not 0<=(now.date()-day).days<=2:continue
            skip=set(season.get('interruptions',{}))|set(map(str,season.get('tentative',[])))
        except (KeyError,ValueError,TypeError):continue
        teams=season.get('teams') or {}
        for row in season.get('games') or ():
            if not isinstance(row,list) or len(row)!=5:continue
            t,home,away,score,key=map(str,row)
            if key in skip or key in conflicts or not re.fullmatch('[1-9][0-9]{1,11}',key):continue
            if home==away or home not in teams or away not in teams:continue
            if not all(re.fullmatch('[1-9][0-9]*',s) for s in (home,away)):continue
            try:age=(now-datetime.strptime(t,'%Y-%m-%dT%H:%M').replace(tzinfo=KST)).total_seconds()/60
            except ValueError:continue
            if not (-120 if backup else -360)<=age<=300:continue
            if key in games:
                g=games[key]
                actual=str(CODES.get(g[3],g[3].removeprefix('x')))
                if (t,home,away,code)!=(g[0],*clubids(g),actual):
                    print('::warning::시즌 일정과 수집 대진 불일치',key)
                continue
            if score and age<0:continue
            if any((t,s) in existing for s in (home,away)):continue
            sign=(t,home,away,'x'+code)
            if key in pending and pending[key]!=sign:conflicts.add(key)
            pending[key]=sign
    keys=sorted(set(pending)-conflicts,key=lambda k:(priority(now,pending[k],clubs),pending[k][0],k))
    return {k:pending[k] for k in keys}

def confirmation_batch(now,cases,clubs):
    # Rotate within each priority group. Otherwise an unavailable opening
    # batch can permanently hide the ninth simultaneous fixture.
    groups={}
    for key,game in cases.items():
        groups.setdefault(priority(now,game,clubs),[]).append((key,game))
    batch=[]
    for rank in sorted(groups):
        group=groups[rank]
        start=int(now.timestamp()//60)%len(group) if len(group)>min(3,8-len(batch)) else 0
        batch.extend((group[start:]+group[:start])[:8-len(batch)])
        if len(batch)==8:break
    return batch

def confirm(now,cases,source,clubs):
    # Limit extra requests on a large cup round. Never fabricate a fixture URL,
    # borrow the opponent's results or infer a kick-off from a local date.
    found={}
    blocked=set()
    batch=confirmation_batch(now,cases,clubs)
    def read(tid):
        data=source('/teams/'+tid+'/fixtures','team'+tid)
        return tracking97.schedule(tid,data['fallback']['team-'+tid],now)
    with cf.ThreadPoolExecutor(3) as pool:
        for alternate in (False,True):
            tasks={}
            owners={}
            for k,(_,a,b,_) in batch:
                if k in found or k in blocked:continue
                tid=(b if b in clubs and a not in clubs else a)
                if alternate:tid=b if tid==a else a
                owners[k]=tid
                if tid not in tasks:tasks[tid]=pool.submit(read,tid)
            for k,tid in owners.items():
                try:rows,skip=tasks[tid].result()
                except Exception as exc:
                    print('::warning::보조 대진표 조회 실패',tid,type(exc).__name__)
                    continue
                row=rows.get(k)
                if k in skip or (row and tuple(row[:4])!=cases[k]):
                    blocked.add(k)
                elif row:
                    found[k]=row
                    print('보조 일정 확인',k,tid)
    for k in cases:
        if k not in found:print('::warning::보조 일정 확인 필요',k)
    return found

def measurement(previous,row,observed,duration_ms):
    """Seconds between successful observations, not an estimate of wall-clock goal time."""
    if row.get('lastAttempt'):return
    if row.get('state')!='in' and previous.get('state')!='in':return
    result={'requestMs':duration_ms}
    try:
        start=datetime.fromisoformat(previous['collectedAt'])
        gap=int((datetime.fromisoformat(observed)-start).total_seconds())
        if 0<=gap<=18000:result['intervalSec']=gap
    except (KeyError,TypeError,ValueError):pass
    return result

def summary(due,result,fail,now):
    lines=[]
    for key in due:
        row=result.get(key,{})
        data=row.get('timing101')
        if not data or key in fail or row.get('lastAttempt'):continue
        if not row.get('collectedAt') or datetime.fromisoformat(row['collectedAt'])<now.replace(microsecond=0):continue
        kinds=[e[1] for e in row.get('observations',[]) if e[0]==row.get('collectedAt')]
        gap=data.get('intervalSec')
        if gap is not None and gap>300:print('::warning::실경기 확인 간격 5분 초과',key,gap)
        lines.append(f"| {key} | {data['requestMs']} | {gap if gap is not None else '첫 확인'} | {', '.join(kinds) or '–'} |")
    if not lines:return []
    return ['','### 실경기 수집 간격','같은 경기에서 성공한 두 조회의 간격입니다. 실제 득점 시각과의 차이는 아닙니다.',
            '| 경기 ID | 수집 소요(ms) | 확인 간격(초) | 새로 확인한 변화 |','|---|---:|---:|---|',*lines]
