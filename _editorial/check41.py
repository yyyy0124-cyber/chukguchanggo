"""Read-only checks shared by the collector and the operations page."""
from datetime import datetime
from pathlib import Path
import json,os,re
from matchday import KST, fixtures, read, roster, moment, clubids, age, compact
from player_results import ROLES

def season_break(player, form, team, now):
    """MLS cumulative totals include playoffs. Never roll a regular-season check forward."""
    league=form.get('league') or {}
    if (player.get('league')!='MLS' or league.get('id')!=130 or league.get('team')!=team
            or not team or player.get('season')!=league.get('season')
            or not 0<=age(now,form.get('at'))<=540):return False
    games=(player.get('form') or {}).get('games') or []
    fixtures=player.get('fixtures') or []
    if not games or not fixtures:return False
    last=games[0]
    if not last.get('competition','').startswith('MLS컵 플레이오프'):return False
    if not last['date']<=player['checked']<=now.date().isoformat():return False
    if any(row[0]>last['date'] for row in form.get('rows',{}).values()):return False
    first=min(fixtures,key=lambda v:v.get('kickoff',''))
    return first.get('competition')=='프리시즌' and first.get('kickoff','')[:10]>now.date().isoformat()

def check(now=None):
    now=now or datetime.now(KST)
    feed=read('pulse/lineups.json')
    meta=feed['_meta']
    reviews=read(Path(__file__).with_name('appearance_reviews.json'))
    games=fixtures()
    games.update({k:g for k,g in meta['extra'].items() if k not in games})
    ids=read('_editorial/korean_ids.json')
    primary=read('players/overseas.json')['players']
    other=[p for p in read('players/atlas/pool.json')['players'] if p['kr']]
    reg=roster()
    profiles={**{ids[p['id']][0]:p for p in primary if p['id'] in ids},
              **{str(p['id']):p for p in other}}
    flags=[]
    breaks=[]
    def warn(label,key):
        row=[label,str(key)[:50]]
        if row not in flags:flags.append(row)
    if len(reg)!=32 or len(primary)!=21 or len(other)!=11:warn('선수 명단 수',len(reg))
    coverage=read('players/coverage.json')['players']
    if {p['id'] for p in coverage}!={p['id'] for p in other}:warn('뉴스·중계 대상 불일치',len(coverage))
    for p in other:
        info=next((v for v in coverage if v['id']==p['id']),{})
        if info.get('team')!=p['profile']['team']:warn('소속팀 변경',p['name'])
        p['fixtures']=info.get('fixtures',[])
    upcoming={}
    covered={(g[0],tid) for g in games.values() for tid in clubids(g)}
    for k,g in games.items():
        if g[5]:continue
        for tid in clubids(g):
            upcoming.setdefault(tid,[]).append((g[0],k))
    names=set()
    for p in primary+other:
        k=p['id'];name=p['name']
        if k in names:warn('중복 선수',name)
        names.add(k)
        pid=ids.get(k,[k])[0]
        actual=reg.get(pid)
        if not actual or not actual[1].isdigit():warn('소속팀 매핑',name)
        if k in ids and ids[k][1]!=p['club']:warn('소속팀 변경',name)
        registration=p.get('registration',{})
        if registration.get('status') in ('pending','out_of_contract'):
            if p.get('fixtures') or p.get('profile',{}).get('next'):warn('소속 미확정 선수 일정',name)
            if registration['status']=='pending':warn('소속팀 변경 확인',name)
            continue
        if pid not in meta.get('form',{}):warn('선수 수집 누락',name)
        if actual and meta.get('registrations',{}).get(pid,{}).get('team',actual[1])!=actual[1]:warn('소속팀 변경 확인',name)
        form=meta.get('form',{}).get(pid,{})
        if season_break(p,form,actual[1] if actual else None,now):
            breaks.append(name)
        elif (now.date()-datetime.fromisoformat(p['checked']).date()).days not in range(3):
            warn('선수 기록 확인일',name)
        last=p.get('latest');recent=(p.get('form') or {}).get('games') or []
        if last and recent and any(last.get(f)!=recent[0].get(f) for f in ['date','opponent','score']):warn('최근 결과 불일치',name)
        if any((a['date']<=b['date']) for a,b in zip(recent,recent[1:])):warn('경기 기록 날짜 순서',name)
        for r in recent:
            if r.get('status') in ('미출전','명단 제외','벤치','결장') and any(r.get(f) for f in ('minutes','rating','goals','assists')):
                warn('미출전 기록 대조',name)
            key=str(r.get('key') or '') or next((key for key,v in form.get('rows',{}).items() if v[0]==r['date']),None)
            match=feed.get(key,{})
            if match.get('state')=='post' and match['t'][:10]==r['date']:
                row=next((x for x in match['stats'] if x[1]==pid),None)
                who=next((x for x in match['kr'] if x[1]==pid),None)
                if who and who[-1] in ('선발','교체 출전','벤치 미출전','명단 제외'):
                    if (who[-1] in ('선발','교체 출전'))!=(r.get('status') in ('선발','교체')):warn('경기·선수 출전 대조',name)
                    score=match['score'][::-1] if who[0] else match['score']
                    if list(map(int,re.findall(r'\d+',r['score'])))!=score:warn('경기·선수 점수 대조',name)
                if row:
                    for i,f,label in [(3,'rating','평점'),(4,'minutes','시간'),(8,'goals','골'),(9,'assists','도움')]:
                        if row[i]!=None and r.get(f)!=row[i]:warn('경기·선수 '+label+' 대조',name)
            if not re.fullmatch(r'\d{1,2}\s*[-–:]\s*\d{1,2}',r['score']):warn('점수 형식',name)
            if r.get('minutes') is not None and not 0<=r['minutes']<=150:warn('출전 시간',name)
        seen=set()
        for f in p.get('fixtures',[]):
            at=f.get('kickoff','')
            try:
                if not at.endswith('+09:00'):raise ValueError()
                t=datetime.fromisoformat(at)
            except ValueError:
                warn('경기 시간대',name);continue
            if actual:
                candidates=upcoming.get(actual[1],[])
                date_matches=[time for time,key in candidates if abs((moment(time)-t).total_seconds())<18*3600]
                if len(date_matches)==1 and date_matches[0]!=at[:16]:warn('대회·선수 일정 시각 대조',name)
                if str(f.get('key','')) in games:
                    game=games[str(f['key'])]
                    if actual[1] not in clubids(game) or game[0]!=at[:16]:warn('경기 ID·일정 불일치',name)
            if t in seen:warn('중복 일정',name)
            if actual and -7200<=(now-t).total_seconds()<=18000 and (at[:16],actual[1]) not in covered:
                warn('해외파 실시간 일정 누락',name)
            if (now-t).total_seconds()>12*3600 and not (last and last['date']==at[:10] and last['opponent']==f.get('opponent')):
                warn('결과 갱신 지연',name)
            seen.add(t)
    for k,g in games.items():
        minutes=(now-moment(g[0])).total_seconds()/60
        r=feed.get(k)
        if not r:
            if -120<=minutes<=300:warn('경기 누락',k)
            continue
        if list(g[:4])!=[r[x] for x in ('t','a','b','c')]:warn('경기 시간·구단 불일치',k)
        if g[1]==g[2] or not all(clubids(g)):warn('홈·원정 매핑',k)
        if g[5] and list(map(int,re.findall(r'\d+',str(g[5]))[:2]))!=r['score']:warn('최종 점수 불일치',k)
        if r['state']!='pre' and (not r['complete'] or len(r['score'])!=2 or any(type(n)!=int or not 0<=n<100 for n in r['score'])):warn('점수·득점 기록 대조',k)
        if r['state']!='post' and -120<=minutes<=300 and not 0<=age(now,r.get('checked'))<15:warn('15분 이상 갱신 지연',k)
        if minutes>20 and r['state']=='pre':warn('경기 시작 미확인',k)
        if minutes>300 and r['state']=='in':warn('종료 미확인',k)
        for row in r['stats']:
            if len(row)>13 and row[11]!=None and row[7]!=None and row[11]>row[7]:warn('터치 수 불일치',k)
            if len(row)>13 and row[12]!=None and row[13]!=None and row[12]>row[13]:warn('패스 수 불일치',k)
        for side,pid,name,club,slug,role in r['kr']:
            if club=='대한민국' and clubids(g)[side]=='7804' and pid in reg and slug==reg[pid][3]:
                continue
            if pid not in reg or reg[pid][1]!=clubids(g)[side]:
                warn('선수·팀 불일치',name);continue
            if r['state']!='post' or re.search('friendl|친선',r.get('league',''),re.I):continue
            proof=reviews.get(k,{}).get('players',{}).get(pid)
            if proof and (proof.get('team')!=clubids(g)[side] or proof.get('date')!=r['t'][:10]
                          or proof.get('role')!=role or reviews[k].get('score')!=r['score']):
                warn('공식 명단과 경기 기록 불일치',name+' · '+k)
            if role in ('벤치 미출전','명단 제외') and any(
                    stat[:2]==[side,pid] and any(stat[i] for i in (4,8,9)) for stat in r['stats']):
                warn('미출전 선수 기록 확인',name+' · '+k)
            if role not in ROLES:
                warn('경기 종료 후 출전 미확인',name);continue
            games5=profiles.get(pid,{}).get('form',{}).get('games',[])
            game=next((x for x in games5 if str(x.get('key'))==k),None)
            if game and game['date']!=r['t'][:10]:warn('선수 경기 날짜 불일치',name)
            if not game:game=next((x for x in games5 if x['date']==r['t'][:10]),None)
            if not game:
                if len(games5)<5 or r['t'][:10]>=games5[-1]['date']:warn('선수 최근 경기 반영 누락',name)
                continue
            if game.get('key') and str(game['key'])!=k:warn('선수 최근 경기 ID 불일치',name)
            if ROLES[role]!=game.get('status') and not (role=='출전' and game.get('status') in ('교체','선발')):
                warn('경기·선수 출전 대조',name)
            expected=r['score'][::-1] if side else r['score']
            if list(map(int,re.findall(r'\d+',game['score'])))!=expected:warn('경기·선수 점수 대조',name)
            # Backfilled cup matches may not be present in the player profile feed.
            stat=next((x for x in r['stats'] if x[:2]==[side,pid]),None)
            if stat and role in ('선발','교체 출전','출전'):
                for i,f,label in [(3,'rating','평점'),(4,'minutes','시간'),(8,'goals','골'),(9,'assists','도움')]:
                    if stat[i] is not None and game.get(f)!=stat[i]:
                        warn('경기·선수 '+label+' 대조',name)
    for k in meta['retry']:warn('경기 재시도',k)
    if age(now,meta.get('discovered'))>480:warn('선수 일정 수집 지연','8시간 초과')
    for key,v in meta.get('form',{}).items():
        if meta.get('registrations',{}).get(key,{}).get('status') in ('out_of_contract','pending'):continue
        if age(now,v.get('at'))>540:warn('선수 수집 지연',v['name'])
    for label,who in flags:print('::warning::',label,who)
    return dict(at=now.isoformat(timespec='minutes'),players=len(reg),matches=len(feed)-1,fixtures=len(games),checked=meta['discovered'],flags=flags,seasonBreak=breaks)

if __name__=='__main__':
    from audit_stamp56 import snapshot
    path=Path('pulse/quality41.json')
    report=check()
    old=read(path) if path.exists() else {}
    updated=snapshot(report,old,os.getenv('GITHUB_EVENT_NAME'))
    if updated is not None:
        path.write_text(compact(updated)+'\n')
    print('Audit:',report['players'],'players,',report['matches'],'matches,',len(report['flags']),'flags')
