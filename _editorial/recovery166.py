"""Repair recent final reports during quiet scheduled passes. No live collector calls."""
import argparse
from copy import deepcopy
from datetime import datetime, timedelta
import json
from pathlib import Path
import re
import subprocess
import time

import matchday as m
from match_window import live_pass

STATE=Path('_editorial/recovery166.json')
WINDOW=timedelta(days=14)
DELAYS=(1,3,12,24)
MAX_BATCH=3


def missing(row):
    """Look for actual gaps. Optional shots, ratings and xG may never be supplied."""
    gaps=[]
    for name,side in zip(('homeXI','awayXI'),m.verified_sides(row)):
        if not side:gaps.append(name)
    if not row.get('complete') or any(e[3] in m.GOALS and not m.goal_name(e[4]) for e in row['events']):
        gaps.append('goals')
    stats={(s[0],s[1]):s for s in row['stats']}
    if {v[0] for v in stats.values() if any(i is not None for i in v[5:8])}!={0,1}:
        gaps.append('stats')
    for side,pid,_,_,_,role in row['kr']:
        stat=stats.get((side,pid))
        if role in (*m.PENDING,'출전') or (role in m.PLAYED and
                (not stat or any(len(stat)<=i or stat[i] is None for i in (4,7,8,9)))):
            gaps.append('performance')
            break
    return gaps


def eligible(key,r,now):
    if (not key.isdigit() or r.get('state')!='post' or r.get('source')!='FotMob'
            or r.get('fastSource') or m.retired_cup(r.get('c')) or m.retired_cup(r.get('league'))
            or not re.fullmatch(r'/matches/[a-zA-Z0-9/-]+#'+key,r.get('u',''))
            or len(r.get('names',[]))!=2 or len(r.get('score',[]))!=2
            or any(type(n) is not int or not 0<=n<100 for n in r['score'])):return False
    return timedelta(minutes=90)<=now-m.moment(r['t'])<=WINDOW


def identity(row):
    return [row[k] for k in ('t','a','b','c','u','score')]


def candidate(key,before,data):
    """Reuse all live parser checks, but use the participants recorded on match day."""
    status=data['header']['status']
    if status.get('finished') is not True or any(status.get(k) or data['general'].get(k)
            for k in ('matchTimeTbd','awarded')):raise ValueError('Not a verified final')
    fixture=identity(before)
    ids=m.clubids(fixture)
    players={pid:[name,ids[side],club,slug] for side,pid,name,club,slug,_ in before['kr']}
    fresh=m.parse(key,fixture,data,players)
    if not fresh or fresh['state']!='post' or identity(fresh)!=fixture:raise ValueError('Final mismatch')
    m.apply_review(key,fresh,m.read(Path(__file__).with_name('appearance_reviews.json')))
    # The regular parser deduplicates provider entries. A conflicting double entry
    # is not enough evidence for backfilling a previously missing performance.
    stats=[str(s.get('id')) for s in (data['content'].get('playerStats') or {}).values()]
    if len(stats)!=len(set(stats)):raise ValueError('Ambiguous player')
    return fresh


def enrich(key,old,fresh):
    """Add absent evidence only. A recovery is not a result or appearance correction."""
    if (not fresh or fresh.get('state')!='post' or identity(fresh)!=identity(old)
            or not old['u'].endswith('#'+key)):raise ValueError('Different final')
    out=deepcopy(old)
    sides=m.verified_sides(old)
    updated=m.verified_sides(fresh)
    if not all(sides) and sum(map(bool,updated))>sum(map(bool,sides)):
        # Never combine teams from separate reads, or drop an official side.
        if any(side and side!=new for side,new in zip(sides,updated)):raise ValueError('Changed XI')
        out.pop('partialXI',None)
        out['l' if all(updated) else 'partialXI']=updated
        if fresh.get('xiUrl'):out.update(xiUrl=fresh['xiUrl'],xiChecked=fresh['xiChecked'],at=fresh['xiChecked'])
    roles={tuple(p[:2]):p[5] for p in fresh['kr']}
    for p in out['kr']:
        role=roles.get(tuple(p[:2]))
        if role in m.PENDING or not role:continue
        if p[5] in m.PENDING or p[5]=='출전' and role in ('선발','교체 출전'):
            p[5]=role
        elif p[5]!=role and not (role=='출전' and p[5] in m.PLAYED):
            raise ValueError('Conflicting role')
    existing={s[1]:s for s in out['stats']}
    if len(existing)!=len(out['stats']):raise ValueError('Ambiguous previous stats')
    for stat in fresh['stats']:
        side,pid=stat[:2]
        if (stat[8] or 0)+(stat[9] or 0)>out['score'][side]:raise ValueError('Impossible involvement')
        if any(p[1]==pid and (p[0]!=side or p[5] not in m.PLAYED and stat[4]) for p in out['kr']):
            raise ValueError('Conflicting appearance')
        previous=existing.get(pid)
        if previous is None:out['stats'].append(stat)
        elif previous[0]!=side:raise ValueError('Changed side')
        elif not m.fill_stat_gaps(previous,stat):raise ValueError('Changed statistics')
    if not out.get('shots') and fresh.get('shots'):out['shots']=fresh['shots']
    if fresh['complete'] and not out.get('complete'):
        # A partial timeline deliberately omits goals. Keep all disciplinary
        # events and substitutions that were already verified.
        goals=[e for e in fresh['events'] if e[3] in m.GOALS]
        other=[e for e in out['events'] if e[3] not in m.GOALS]
        if not any(e[3] in m.GOALS for e in out['events']):
            out.update(complete=True,events=sorted(goals+other,key=lambda e:e[:2]))
            out.pop('verifiedGoals',None)
    elif fresh['complete'] and not out.get('goalSource'):
        for event in out['events']:
            if event[3] not in m.GOALS or m.goal_name(event[4]):continue
            hits=[e for e in fresh['events'] if e[:4]==event[:4] and m.goal_name(e[4])]
            if len(hits)==1 and sum(e[:4]==event[:4] for e in out['events'])==1:event[4]=hits[0][4]
    return out


def write(file,data):
    text=m.compact(data)+'\n'
    if file.exists() and file.read_text(encoding='utf8')==text:return
    file.parent.mkdir(exist_ok=True,parents=True)
    tmp=file.with_suffix('.tmp')
    tmp.write_text(text,encoding='utf8')
    tmp.replace(file)


def request(key,row,folder):
    # A failed git push may replay the batch in this runner. Replay evidence,
    # not a merged row, and only against the same match and the same players.
    path=folder/(key+'.json')
    token=[identity(row),row['kr']]
    if path.is_file():
        memo=m.read(path)
        if memo['token']!=token:return 'conflict',None
        return memo['result'],memo['row']
    try:
        data=m.source_page('/match/'+key,'m'+key,deadline=time.monotonic()+6)
        result,record='ok',candidate(key,row,data)
    except (TypeError,ValueError,KeyError,IndexError,AttributeError):
        result,record='conflict',None
    except (OSError,subprocess.SubprocessError):
        result,record='failed',None
    write(path,dict(token=token,result=result,row=record))
    return result,record


def quiet(data,now):
    if live_pass(data,now)!='idle':return False
    # Leave headroom for the next live collector, including its pre-kickoff arm.
    return not any(k.isdigit() and r.get('state')=='pre'
                   and -timedelta(minutes=5)<=m.moment(r['t'])-now<=timedelta(minutes=5)
                   for k,r in data.items())


def run(now,folder=None,*,feed=m.TARGET,state=STATE,limit=MAX_BATCH):
    """No folder means an offline audit. Only a normal idle run may request new data."""
    now=now.astimezone(m.KST)
    stamp=now.isoformat(timespec='minutes')
    data=json.loads(feed.read_bytes())
    if folder and not quiet(data,now):return None
    previous=m.read(state) if state.exists() else {}
    if previous.get('checked','')>stamp:return None
    pending={}
    restored={k:v for k,v in previous.get('restored',{}).items()
              if v['at']>=(now-WINDOW).isoformat(timespec='minutes')}
    rows={k:r for k,r in data.items() if k.isdigit()}
    history=feed.parent/'history'
    for file in history.glob('[0-9]*.json'):
        if file.stem.isdigit() and file.stem not in rows:rows[file.stem]=m.read(file)
    due=[]
    for key,row in rows.items():
        if not eligible(key,row,now) or key in data['_meta'].get('statuses159',{}):continue
        gaps=missing(row)
        before=previous.get('pending',{}).get(key,{})
        if before.get('identity')!=identity(row):before={}
        if not gaps:
            if before:restored[key]=dict(at=stamp,names=row['names'])
            continue
        restored.pop(key,None)
        item=pending[key]=dict(attempts=0,last='',next='',status='waiting')
        item.update(before)
        item.update(missing=gaps,identity=identity(row),t=row['t'],names=row['names'])
        if (folder and item['attempts']<=len(DELAYS) and item['next']<=stamp
                and m.age(now,row.get('checked'))>=20):
            due.append(key)
    due.sort(key=lambda k:(pending[k]['attempts'],not rows[k]['kr'],pending[k]['last'],rows[k]['t']))
    changed=set()
    for key in due[:min(MAX_BATCH,max(0,limit))]:
        row=rows[key]
        item=pending[key]
        result,fresh=request(key,row,folder)
        if fresh:
            try:
                updated=enrich(key,row,fresh)
                result='unavailable'
                if updated!=row:
                    updated['checked']=stamp
                    if m.verified_sides(updated)!=m.verified_sides(row) and not updated.get('xiUrl'):
                        updated['at']=stamp
                    item['missing']=missing(updated)
                    result='partial'
                    if key in data:
                        data[key]=updated
                        changed.add(key)
                    else:write(history/(key+'.json'),updated)
                    if not item['missing']:
                        restored[key]=dict(at=stamp,names=row['names'])
                        del pending[key]
                        continue
            except ValueError:result='conflict'
        attempt=item['attempts']+1
        item.update(attempts=attempt,last=stamp,status=result)
        if attempt>len(DELAYS):
            item.update(status='exhausted',next='')
        else:item['next']=(now+timedelta(hours=DELAYS[attempt-1])).isoformat(timespec='minutes')
    if changed:
        m.sync_form(data,m.roster(),changed)
        write(feed,data)
    status=dict(version=1,checked=stamp,pending=dict(sorted(pending.items())),restored=dict(sorted(restored.items())))
    if (previous.get('pending')==status['pending'] and previous.get('restored')==status['restored']
            and m.age(now,previous.get('checked'))<360):return previous
    write(state,status)
    return status


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    mode=parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--audit',action='store_true')
    mode.add_argument('--refresh',type=Path,metavar='RUNNER_CACHE')
    args=parser.parse_args()
    summary=run(datetime.now(m.KST),args.refresh)
    if summary:
        print('Final report checks:',len(summary['pending']),'awaiting evidence,',len(summary['restored']),'restored')
        for mid,item in summary['pending'].items():
            if item['status'] in ('conflict','exhausted','failed'):
                print('::warning::Final report',mid,item['status'],','.join(item['missing']))
    else:print('Final report checks deferred')
