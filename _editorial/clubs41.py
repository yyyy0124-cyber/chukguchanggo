"""Build club sections from a validated team page, with one file per league."""
from matchday import cf, read, TEAM_IDS, KST, datetime, stamp, page, Path, compact, text, json, number
import os
ROOT=Path('teams/data41')
TODAY=datetime.now(KST).date().isoformat()
METRICS=['Goals per match','Goals conceded per match','Average possession','Clean sheets','Expected goals','xG conceded','Shots on target per match','Accurate passes per match']
def summary(tid,people):
    data=page('/teams/'+tid+'/squad','t'+tid)['fallback']['team-'+tid]
    if str(data['details']['id'])!=tid or data['squad'].get('isNationalTeam'):raise ValueError('Team mismatch')
    squad=[];seen=set()
    for g in data['squad']['squad']:
        for p in g['members']:
            pid=str(p['id'])
            if pid in seen or not pid.isdigit() or not p.get('name'):continue
            seen.add(pid)
            info=p.get('injury')
            status=text(info.get('expectedReturn')) or '확인 중' if info else ''
            stats=[number(p.get(k)) for k in ('goals','assists','rating','ycards','rcards')]
            if not stats[2] or stats[2]>10 or p.get('excludeFromRanking'):stats[2]=None
            reason=''
            if isinstance(info,dict):
                reason={'suspension':'징계','internationalDuty':'대표팀 차출','injury':'부상'}.get(info.get('type'),'')
            squad.append([g['title'],number(p.get('shirtNumber')),people.get(pid,text(p['name'])),status,pid,stats,reason])
    if len(squad)<11:raise ValueError('Incomplete squad')
    stats={}
    for row in (data.get('stats') or {}).get('teams') or []:
        q=row.get('participant') or {}
        if str(q.get('teamId'))==tid and row.get('header') in METRICS:stats[row['header']]=number(q.get('value'),10000)
    transfers=[]
    for mode,group in enumerate(('Players in','Players out')):
        moves=(((data.get('transfers') or {}).get('data') or {}).get(group) or [])
        for p in moves:
            if str(p.get('fromClubId' if mode else 'toClubId'))!=tid or not p.get('transferDate'):continue
            dt=stamp(p['transferDate'])[:10]
            if dt>TODAY:continue
            transfers.append([dt,mode,text(p['name']),text(p.get('toClub' if mode else 'fromClub'))])
    return dict(id=tid,day=TODAY,roster=squad,stats=[stats.get(k) for k in METRICS],moves=sorted(transfers,reverse=True)[:8])
def run():
    clubs=json.JSONDecoder().raw_decode(Path('teams/roster30.js').read_text().split('window.ccClubs30=',1)[1])[0]
    ids=read('_editorial/korean_ids.json')
    people={ids[p['id']][0]:p['name'] for p in read('players/overseas.json')['players'] if p['id'] in ids}
    people.update({p['id']:p['name'] for p in read('players/atlas/pool.json')['players'] if p['kr']})
    groups={}
    for slug,c in clubs.items():
        key=c['code'] if slug in TEAM_IDS else 'other'
        tid=TEAM_IDS.get(slug) or next((ids[p][2] for p in c['players'] if p in ids),None)
        if tid and tid.isdigit():groups.setdefault(key,{})[slug]=tid
    ROOT.mkdir(exist_ok=True)
    failed=[]
    with cf.ThreadPoolExecutor(5) as pool:
        for key,group in groups.items():
            path=ROOT/(key+'.json')
            old=read(path) if path.exists() else {}
            jobs={k:pool.submit(summary,tid,people) for k,tid in group.items()
                  if old.get(k,{}).get('day')!=TODAY or not all(len(p)>=7 for p in old[k]['roster'])}
            for k,job in jobs.items():
                try:old[k]=job.result()
                except Exception as exc:
                    failed.append(k);print('::warning::Club data retained',k,str(exc)[:90])
            if jobs and old:path.write_text(compact(old)+'\n')
            print(key,len(old),'squads;',sum(len(v['roster']) for v in old.values()),'people;',sum(bool(v['moves']) for v in old.values()),'transfers;',sum(any(v['stats']) for v in old.values()),'team stats')
    if len(failed)>20:raise ValueError('Club data provider unavailable')
if __name__=='__main__':
    try:
        import domestic
        domestic.run()
        if domestic.OUT.exists():
            import cup_reports
            # Reuse completed matches and defer unavailable reports until the next day.
            data=read(domestic.OUT)
            cup_reports.update(data)
            domestic.OUT.write_text(compact(data)+'\n')
    except Exception as exc:
        print('::warning::Domestic cup snapshots retained',str(exc)[:100])
    run()
    try:
        import season47
        season47.run()
    except Exception as exc:
        print('::warning::Season snapshots retained',str(exc)[:100])

    try:
        import overseas166
        overseas166.refresh()
    except Exception as exc:
        print('::warning::Overseas club snapshots retained',str(exc)[:100])
    # Build subscriptions from the same set of club snapshots we publish.
    import club_calendar
    club_calendar.run()
    try:
        import players75
        players75.run()
    except Exception as exc:
        print('::warning::Player histories retained',str(exc)[:100])
