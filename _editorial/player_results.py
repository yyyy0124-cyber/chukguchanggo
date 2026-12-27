"""Publish verified finals to the two player catalogues used by the site."""
import json
import re
from copy import deepcopy
from pathlib import Path

from korean126 import TEAMS, LEAGUES, evidence_link
from matchday import clubids, compact, fixtures, read, roster, TARGET
from season161 import successor, valid_season
from update_leagues import installed_calendar

PRIMARY = Path('players/overseas.json')
ATLAS = Path('players/atlas/pool.json')
PLAYED = ('선발', '교체', '출전')
ROLES = {'선발':'선발', '교체 출전':'교체', '출전':'출전',
         '벤치 미출전':'벤치', '명단 제외':'명단 제외'}
FIELDS = ('minutes','goals','assists','rating')
# MLS's player feed includes playoff appearances. Keep editorial regular-season
# totals for that competition rather than mixing the two.
LEAGUES = {'라리가':87, '분데스리가':54, '프리메이라리가':61, '벨기에 프로리그':40,
           '튀르키예 쉬페르리그':71, 'EFL 챔피언십':48, '스코틀랜드 프리미어십':64,
           '덴마크 수페르리가':46, '스위스 슈퍼리그':69, '세르비아 수페르리가':182,
           '2. Bundesliga':146, 'Liga Portugal':61, 'Süper Lig':71, '3. Liga':208,
           'Premier League 2':9084, 'Bundesliga':54}


def league_totals(p, snapshot, atlas):
    """Replace a verified season total, never increment it on a replay."""
    if not snapshot or not p.get('season'):return
    season=snapshot.get('season','')
    if not re.fullmatch(r'\d{4}/\d{4}',season):return
    changed=p['season'] not in (season,season[:5]+season[-2:])
    league=LEAGUES.get(p['league'])
    if atlas and p['league']=='Bundesliga':
        # The German and Austrian feeds share the display name Bundesliga.
        league={'10011':38,'8149':54}.get(str(p['profile']['team']))
    if not league or league!=snapshot.get('id') or snapshot['date']<p['checked']:return
    apps,starts,goals,assists,minutes=snapshot['totals']
    if not all(type(x) is int and x>=0 for x in snapshot['totals']):return
    if starts>apps or minutes>apps*160:return
    prev=p['stats'][0] if atlas else p['starts']+p['subs']
    if changed:
        # A fresh player total is allowed to reset only after this club plays
        # in the verified new league calendar. The previous ledger is retained.
        code=str(league)
        old=re.sub(r'^(\d{4})/(\d\d)$',r'\1/20\2',p['season'])
        if not valid_season(code,old) or season!=successor(code,old):return
        comp=installed_calendar().get(code)
        if not comp or comp['season']!=season:return
        games=[t for t,a,b,result,_ in comp['games'] if result and t[:10]<=snapshot['date']
               and snapshot.get('team') in (str(a),str(b))]
        if not games or not 0<apps<=len(games):return
        p['season']=season if atlas else season[:5]+season[-2:]
    elif prev is not None and apps<prev:return
    if atlas:
        p['stats']=[apps,goals,assists,minutes]
        p['profile']['starts']=starts
    else:
        p.update(starts=starts,subs=apps-starts,goals=goals,assists=assists,minutes=minutes)
    p['checked']=snapshot['date']


def performance(record, side, pid, role):
    rows=[s for s in record['stats'] if s[1]==pid]
    if len(rows)>1 or rows and (rows[0][0]!=side or len(rows[0])<10):raise ValueError('선수 통계 불일치')
    if role not in PLAYED:
        if rows and any(rows[0][i] for i in (3,4,8,9)):raise ValueError('미출전 통계 불일치')
        return (0,0,0,None)
    if not rows:return (None,)*4
    m,g,a,r=(rows[0][i] for i in (4,8,9,3))
    if any(x is not None and (type(x)!=int or not 0<=x<=160) for x in (m,g,a)):
        raise ValueError('출전 기록 범위')
    if (g or 0)+(a or 0)>record['score'][side]:raise ValueError('공격포인트 불일치')
    if r and (type(r) not in (int,float) or not 0<r<=10):raise ValueError('평점 범위')
    return m,g,a,r or None


def status_text(game):
    status=game['status']
    if status=='벤치':return '벤치 · 미출전'
    if status not in PLAYED:return status
    if status=='교체':status='교체 출전'
    if game['minutes'] is not None:status+=' '+str(game['minutes'])+'분'
    return ' · '.join([status]+[str(game[k])+unit for k,unit in [('goals','골'),('assists','도움')] if game[k]])


def latest(p,game):
    last=p.get('latest') or {}
    same=last.get('date')==game['date'] and last.get('opponent')==game['opponent'] and last.get('score')==game['score']
    result=dict(last) if same else {}
    result.update({k:game[k] for k in ('date','opponent','score','competition')})
    result.update(status=status_text(game),source=result.get('source') or game['source'])
    review=result.get('review') or {}
    if review.get('date')!=game['date'] or review.get('opponent')!=game['opponent']:
        review=dict(date=game['date'],opponent=game['opponent'],source=game['source'],summary='')
    review.update(rating=game['rating'])
    if game['status'] in PLAYED:review['fotmob']=review.get('fotmob') or game['source']
    else:review['fotmob']=None
    result['review']=review
    p['latest']=result


def apply_final(p, key, record, who, atlas):
    side,pid,_,_,_,label=who
    role=ROLES.get(label)
    if not role or record.get('state')!='post':return
    day=record['t'][:10]
    games=p['form']['games']
    same=next((x for x in games if x['date']==day),None)
    if not same and len(games)>=5 and day<games[-1]['date']:return
    if same and same.get('key') and str(same['key'])!=key:raise ValueError('같은 날 다른 경기')
    if not re.fullmatch(r'/matches/[a-zA-Z0-9/-]+#'+key,record['u']):raise ValueError('경기 주소 불일치')
    if not record['league'] or re.search('friendl|친선',record['league'],re.I):return
    score=record['score'][::-1] if side else record['score']
    if len(score)!=2 or any(type(n)!=int or not 0<=n<100 for n in score):raise ValueError('점수 범위')
    sheet=evidence_link(record,pid,label)
    source=sheet or 'https://www.fotmob.com'+record['u']
    game=dict(same or {})
    if same and same['status'] in ('선발','교체') and role=='출전':role=same['status']
    game.update(date=day,opponent=game.get('opponent') or record['names'][1-side],
                competition=game.get('competition') or record['league'],
                score='–'.join(map(str,score)),status=role)
    for field,value in zip(FIELDS,performance(record,side,pid,role)):
        if value is None and same and same['status'] in PLAYED and role in PLAYED:
            value=same.get(field)
        game[field]=value
    if not same or game!=same or sheet or (atlas and not game.get('source')):
        game.update(key=key,source=source)
    games[:]=sorted([game]+[x for x in games if x['date']!=day],key=lambda x:x['date'],reverse=True)[:5]
    if atlas:
        recent=p['recent']
        prev=next((x for x in recent if str(x[6])==key),None)
        if prev or role in PLAYED:
            recent[:]=[x for x in recent if str(x[6])!=key]
            if role in PLAYED and game['minutes'] is not None:
                recent.append([day,prev[1] if prev else game['opponent'],score,game['minutes'],game['goals'],game['assists'],int(key)])
            recent[:]=sorted(recent,key=lambda x:x[0],reverse=True)[:5]
        ratings=p['profile']['ratings']
        if game['rating'] is not None:ratings[key]=str(game['rating'])
        elif role not in PLAYED:ratings.pop(key,None)
    elif games[0] is game and (p.get('latest') or {}).get('date','')<=day:
        latest(p,dict(game,source=source))


def update(feed, schedule, registry, primary, pool):
    people={p['id']:p for p in primary}
    people.update({'atlas/'+p['id']:p for p in pool if p['kr']})
    # Translate display text only. Retain competition IDs and raw roster fields used for matching.
    for slug,p in people.items():
        if not slug.startswith('atlas/'):continue
        for game in p.get('form',{}).get('games',[]):
            if game.get('opponent') in TEAMS:game['opponent']=TEAMS[game['opponent']]
            if game.get('competition') in LEAGUES:game['competition']=LEAGUES[game['competition']]
    meta=feed['_meta']
    for pid,(name,tid,club,slug) in registry.items():
        p=people.get(slug)
        form=meta.get('form',{}).get(pid,{})
        if p and form.get('slug')==slug and form.get('club')==club:
            snap=form.get('league')
            if snap and snap.get('team')==tid:league_totals(p,snap,slug.startswith('atlas/'))
    for key,r in sorted(feed.items(),key=lambda x:x[1].get('t','')):
        if not key.isdigit() or r.get('state')!='post' or not r.get('kr'):continue
        g=schedule.get(key)
        if not g or list(g[:4])!=[r[i] for i in ('t','a','b','c')]:continue
        for who in r['kr']:
            side,pid,name,club,slug,label=who
            if side not in (0,1) or registry.get(pid)!=[name,clubids(g)[side],club,slug]:continue
            p=people.get(slug)
            if not p or p['name']!=name or (p.get('clubKo') or p['club'])!=club:continue
            try:apply_final(p,key,r,who,slug.startswith('atlas/'))
            except ValueError as exc:print('::warning::',key,name,exc)


def save(path,doc,before):
    if doc==before:return
    if path==ATLAS:body=compact(doc)
    else:
        # Keep the editor's indentation and compact one-line form rows.
        body=json.dumps(doc,ensure_ascii=False,indent=2)
        def rows(m):
            return '"games": [\n'+',\n'.join('          '+compact(x) for x in json.loads(m[1]))+'\n        ]'
        body=re.sub(r'"games": (\[\n.*?\n        \])',rows,body,flags=re.S)
    if json.loads(body)!=doc:raise ValueError('Player serialization failed')
    tmp=path.with_suffix('.tmp')
    tmp.write_text(body+'\n',encoding='utf8')
    tmp.replace(path)


def absences(previous, feed, registry):
    """Retain documented absences, not estimates of an injury's duration."""
    result = dict(previous)
    for key, game in feed.items():
        if not key.isdigit() or game.get('state') != 'post' or 'out' not in game:
            continue
        names = game.get('names') or []
        if len(names) != 2:
            continue
        result.pop(key, None)  # A corrected line-up supersedes an earlier report.
        for side, pid, _, reason, *_ in game['out']:
            if side not in (0, 1) or pid not in registry or reason not in ('부상', '징계', '대표팀 차출', '휴식'):
                continue
            if any(p[1] == pid and p[4] for p in game.get('stats', [])):
                continue
            if any(p[1] == pid and p[5] in ('선발', '교체 출전', '출전', '벤치 미출전') for p in game.get('kr', [])):
                continue
            result.setdefault(key, {})[pid] = [game['t'][:10], names[1-side], reason]
    return dict(sorted(result.items()))


def run():
    feed=read(TARGET)
    files=[PRIMARY,ATLAS]
    docs=[read(path) for path in files]
    original=deepcopy(docs)
    registry = roster()
    update(feed,{**feed['_meta']['extra'],**fixtures()},registry,*(d['players'] for d in docs))
    path = TARGET.parent/'history'/'absences94.json'
    previous = read(path) if path.exists() else {}
    current = absences(previous, feed, registry)
    if current != previous:
        path.parent.mkdir(exist_ok=True)
        tmp = path.with_suffix('.tmp')
        tmp.write_text(compact(current)+'\n', encoding='utf8')
        tmp.replace(path)
    for path,doc,before in zip(files,docs,original):
        changed=[x['name'] for x,y in zip(doc['players'],before['players']) if x!=y]
        if changed:print('선수 기록 동기화',path,', '.join(changed))
        save(path,doc,before)


if __name__=='__main__':run()
