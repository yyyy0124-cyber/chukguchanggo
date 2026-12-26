"""Korean club appearances by Monday-to-Sunday week and calendar month.

Archive dated appearances because player profiles only retain their latest games.
Team and player IDs are checked before merging the longer FotMob feed. A reviewed
profile supersedes an older result even if it corrects a player to a non-starter.
"""
from collections import defaultdict
from datetime import date, timedelta
from calendar import monthrange
from pathlib import Path
import re

from records99 import CLUBS, TODAY, card, compact, h, page, read, write
from reports127 import ACTIVE, LABEL, competition, game_id, game_rows, numbers, url
from korean126 import TEAMS

ROOT = '/records/roundups/'
OUT = Path('records/roundups')
ARCHIVE = OUT/'appearances.json'
TEAM_NAMES = {
    **CLUBS, **TEAMS, 'Basel':'바젤','12 Bingölspor':'12 빙괼스포르','OB':'오덴세',
    'Heart of Midlothian':'하츠', 'Aberdeen':'애버딘','Ajax':'아약스','Anderlecht':'안데를레흐트',
    'Brøndby IF':'브뢴뷔','FC København':'코펜하겐','FC Vaduz':'파두츠',
    'FK Radnik Surdulica':'라드니크 수르둘리차','Gençlerbirliği':'겐츨레르비를리이',
    "Inter Club d'Escaldes":'인테르 에스칼데스','KV Mechelen':'메헬렌',
    'Kasımpaşa':'카슴파샤','Kilmarnock':'킬마녹','Lausanne':'로잔',
    'Lugano':'루가노','Mačva Šabac':'마치바 샤바츠','Motherwell':'마더웰',
    'Pafos FC':'파포스','Paredes':'파레드스','Rapid Wien':'라피트 빈',
    'Sporting CP':'스포르팅','Sporting Charleroi':'샤를루아','Sønderjyske':'쇠네르위스케',
    'Trabzonspor':'트라브존스포르','Vitória de Guimarães':'비토리아 기마랑이스','Vojvodina':'보이보디나'
}
LEAGUES = {'DBU Pokalen':'덴마크컵','프리메이라리가':'포르투갈 프리메이라리가','Open Cup':'미국 오픈컵','League Cup':'리그컵','Cup':'컵대회','Championship':'EFL 챔피언십'}
NATIONAL = re.compile(r'대표팀|국가대표|월드컵|아시안컵|국가 대항|친선|A매치|아시안게임|올림픽|international|world cup|asian cup|friendly|qualifier',re.I)


def dated(value):
    try:
        return isinstance(value,str) and date.fromisoformat(value).isoformat()==value and value<=TODAY
    except ValueError:
        return False


def merge(prior,profile,history,extended,team):
    """Unique by player and KST day, also removing rescheduled copies of a fixture."""
    key=profile['id']
    rows={r['date']:r for r in prior if dated(r['date'])}
    extra={g['date']:g for g in extended if dated(g.get('date'))}
    # Begin on the Monday before the first archived calendar month.
    month=(date.fromisoformat(TODAY).replace(day=1)-timedelta(days=1)).replace(day=1)
    first=(month-timedelta(days=month.weekday())).isoformat()
    for source,current in ((history,False),(profile['games'],True)):
        for g in source:
            stamp=g.get('date')
            if not dated(stamp) or stamp<first and stamp not in rows:continue
            mid=str(g.get('id') or game_id(g) or stamp)
            if not (mid==stamp or re.fullmatch(r'[1-9]\d{0,14}',mid)):continue
            if current or stamp in rows and rows[stamp]['match']==mid:
                rows.pop(stamp,None)
            for day in list(rows):
                if rows[day]['match']==mid:del rows[day]
            status=LABEL.get(g.get('status'),g.get('status'))
            if status not in ACTIVE or g.get('state','post')!='post':continue
            if g.get('complete') is False or g.get('fastSource'):continue
            if not url(g.get('source')) or not g.get('opponent') or not g.get('competition'):continue
            if profile['club'] in ('대한민국','South Korea','Korea Republic') or g.get('national') or NATIONAL.search(str(g['competition'])):continue
            if not re.fullmatch(r'\d{1,2}[–-]\d{1,2}',str(g.get('score',''))):continue
            match=extra.get(stamp,{}) if not current else {}
            # Only use an enriched opponent when it describes the same appearance.
            opponent=match.get('opponent',g['opponent']) if (match.get('score')==g['score'] and match.get('source')==g['source']) else g['opponent']
            comp=competition(g['competition'],team)
            stats=numbers(dict(g.get('stats',g),status=status),[])
            if not stats.get('minutes'):stats.pop('minutes',None)
            if stats.get('goals',0)+stats.get('assists',0)>int(re.split('[–-]',g['score'])[0]):continue
            entry=dict(player=key,name=profile['name'],club=profile['club'],date=stamp,match=mid,
                       opponent=TEAM_NAMES.get(opponent,opponent),competition=LEAGUES.get(comp,comp),
                       status=status,score=g['score'],source=g['source'])
            for field in ('minutes','goals','assists','rating'):
                if field in stats:entry[field]=stats[field]
            rows[stamp]=entry
    return sorted(rows.values(),key=lambda x:x['date'],reverse=True)


def collect(players):
    old=read(ARCHIVE) if ARCHIVE.exists() else {}
    archive=read('teams/data41/season47/form99.json')
    ids=read('_editorial/korean_ids.json')
    profiles={x['id']:x for x in read('players/overseas.json')['players']+
              [x for x in read('players/atlas/pool.json')['players'] if x['kr']]}
    names=read('records/analysis102/players.json')
    for p in players:
        key=p['id']
        who=profiles[key]
        team=str(ids[key][2] if key in ids else who['profile']['team'])
        raw=archive.get(key,{})
        pid=ids[key][0] if key in ids else key
        games=game_rows(who,raw,str(pid),team)
        old[key]=merge(old.get(key,[]),p,games,names.get(key,{}).get('games',[]),team)
    write(ARCHIVE,compact(old)+'\n')
    return [g for items in old.values() for g in items]


def intervals(games):
    periods=defaultdict(list)
    for g in games:
        d=date.fromisoformat(g['date'])
        periods['week',d-timedelta(days=d.weekday())].append(g)
        periods['month',d.replace(day=1)].append(g)
    return periods


def period(kind,start):
    weekly=kind=='week'
    end=start+timedelta(days=6) if weekly else start.replace(day=monthrange(start.year,start.month)[1])
    label=f'{start.year}년 {start.month}월'
    if weekly:label+=f' {start.day}일~'+(f'{end.year}년 ' if end.year!=start.year else '')+(f'{end.month}월 ' if end.month!=start.month else '')+f'{end.day}일'
    return ROOT+kind+'/'+start.isoformat()[:10 if weekly else 7]+'/',label,end


def total(rows,key,unit):
    values=[r[key] for r in rows if key in r]
    if not values:return '미확인'
    count=sum(values)
    if not count and len(values)<len(rows):return '미확인'
    return str(count)+unit+(' 이상' if len(values)<len(rows) else '')


def volume(rows):
    return sum((r.get('goals') or 0)+(r.get('assists') or 0) for r in rows)


def by_player(rows):
    group=defaultdict(list)
    for row in rows:group[row['player']].append(row)
    return sorted(group.values(),key=lambda games:(-volume(games),-len(games),-sum(g.get('minutes',0) for g in games),games[0]['name']))


def mark(r):
    values=[r['status']]
    if 'minutes' in r:values.append(str(r['minutes'])+'분')
    if r.get('goals'):values.append(str(r['goals'])+'골')
    if r.get('assists'):values.append(str(r['assists'])+'도움')
    if r.get('rating'):values.append(f"평점 {r['rating']:.1f}")
    return ' · '.join(values)


def narrative(groups,weekly):
    # Lead with concrete fixtures. Monthly copy shows how a player's tally developed.
    lines=[]
    for games in groups:
        events=sorted((r for r in games if volume([r])),key=lambda r:r['date'])
        if not events:continue
        chosen=sorted(events,key=lambda r:(-volume([r]),r['date']))[0]
        name=chosen['name']
        subject=name+('은' if (ord(name[-1])-44032)%28 else '는')
        if not weekly and len(events)>1:
            opponents=', '.join(r['opponent']+'전' for r in events)
            points=' '.join(total(events,key,unit) for key,unit in [('goals','골'),('assists','도움')] if any(r.get(key) for r in events))
            if not lines:
                lines.append(f"{subject} {len(games)}경기에 나서 {points}을 기록했다. 공격포인트를 올린 경기는 {opponents}이었다.")
            elif all(r.get('goals') for r in events):
                lines.append(f"{subject} {opponents}에서 모두 골을 넣었다.")
            else:
                lines.append(f"{subject} {opponents}에서 {points}을 보탰다.")
        else:
            r=chosen
            when=date.fromisoformat(r['date'])
            intro=f"{subject} {when.month}월 {when.day}일 {r['opponent']}전에 "
            action={'선발':'선발로 나서','교체':'교체로 들어가','출전':'출전해'}[r['status']]
            if r.get('goals') and r.get('assists'):result=f"{r['goals']}골 {r['assists']}도움을 기록했다."
            elif r.get('goals'):result='골을 넣었다.' if r['goals']==1 else f"{r['goals']}골을 넣었다."
            else:result='도움을 올렸다.' if r['assists']==1 else f"{r['assists']}도움을 올렸다."
            if lines and r['status']=='선발':
                intro=f"{when.month}월 {when.day}일 {r['opponent']}전에서는 "
                actor=name+('이' if (ord(name[-1])-44032)%28 else '가')
                lines.append(intro+actor+' '+result)
            else:lines.append(intro+action+' '+result)
        if len(lines)==2:break
    if not lines:
        top=max((r for games in groups for r in games),key=lambda r:r.get('rating',0))
        if top.get('rating'):
            lines.append(f"평점이 가장 높았던 선수는 {top['name']}({top['club']}). {top['opponent']}전에서 평점 {top['rating']:.1f}점을 받았다.")
    if weekly:
        starters=sum(r['status']=='선발' for games in groups for r in games)
        subs=sum(r['status']=='교체' for games in groups for r in games)
        if starters and subs:lines.append(f"선발 출전은 {starters}회, 교체 출전은 {subs}회였다.")
    else:
        regulars=sum(sum(g['status']=='선발' for g in games)>=3 for games in groups)
        if regulars:lines.append(f'세 차례 이상 선발로 뛴 선수는 {regulars}명이다.')
    return ' '.join(lines)


def destination(r,links):
    key,mid=r['player'],r['match']
    if (key,mid) in links:return '/players/analysis/?player='+key+'&game='+mid
    if mid.isdigit() and Path('records/matches',mid,'index.html').exists():return '/records/matches/'+mid+'/'
    return r['source']


def particle(name,a,b):
    return name+(a if '가'<=name[-1]<='힣' and (ord(name[-1])-44032)%28 else b)


def edition(kind,groups,previous):
    # Use named performances and measured playing time. A missing value is
    # never a zero and a partial period never becomes a finished article.
    week=kind=='week'
    lead=groups[0]
    first=lead[0]
    name=first['name']
    def points(games):
        return ' '.join(total(games,k,unit) for k,unit in [('goals','골'),('assists','도움')] if any(g.get(k) for g in games))
    top=points(lead)
    if top:
        other=next((g for g in groups[1:] if volume(g)),None)
        if not week:
            headline=f"{name} {len(lead)}경기 {top}"
            if other:headline+=f", {other[0]['name']} {points(other)}"
        else:
            game=max(lead,key=lambda r:(volume([r]),r['date']))
            headline=f"{name}, {game['opponent']}전 {points([game])}"
            if other:headline+=f" · {other[0]['name']} {points(other)}"
    else:
        rated=[r for g in groups for r in g if r.get('rating')]
        if rated:
            game=max(rated,key=lambda g:g['rating'])
            headline=f"{game['name']}, {game['opponent']}전 평점 {game['rating']:.1f}"
        else:headline=f"해외파 {len(groups)}명의 출전 기록"
    # Separate playing time from the goal leaders to include defenders and keepers.
    timed=[g for g in groups if all(r.get('minutes') for r in g)]
    timed.sort(key=lambda g:(-sum(r['minutes'] for r in g),g[0]['name']))
    lines=[]
    if timed:
        old=defaultdict(list)
        for g in previous:old[g['player']].append(g)
        for games in timed:
            player=games[0]
            if any(r['club']!=player['club'] for r in games):continue
            subject=particle(player['name'],'은','는')
            minutes=sum(r['minutes'] for r in games)
            starts=sum(r['status']=='선발' for r in games)
            before=old.get(player['player'],[])
            usable=before and all(g.get('minutes') and g['club']==player['club'] for g in before)
            if not starts:continue
            if usable and volume(games)==0:
                prev=sum(g['minutes'] for g in before)
                if abs(prev-minutes)<15:continue
                if len(games)==1:
                    match=games[0]
                    when=date.fromisoformat(match['date'])
                    if len(before)==1:
                        lines.append(f"{before[0]['opponent']}전에서 {prev}분을 뛴 {subject} "
                                     f"{when.day}일 {match['opponent']}전에 선발로 나서 {minutes}분을 소화했다.")
                    else:
                        lines.append(f"{subject} {when.day}일 {match['opponent']}전에서 {minutes}분을 뛰었다. "
                                     f"전주에는 {len(before)}경기에 걸쳐 {prev}분을 소화했다." if week else
                                     f"{subject} {match['opponent']}전에 선발로 나서 {minutes}분을 뛰었다.")
                elif starts==len(games):
                    opponents=', '.join(g['opponent']+'전' for g in sorted(games,key=lambda g:g['date']))
                    lines.append(f"{subject} {opponents}에 모두 선발로 나서 총 {minutes}분을 뛰었다.")
                else:
                    lines.append(f"{subject} {len(games)}경기 중 {starts}경기에 선발로 출전했다. "
                                 f"출전 시간은 {'전주' if week else '전월'} {prev}분에서 {minutes}분으로 {'늘었다' if minutes>prev else '줄었다'}.")
                break
        if not lines:
            player=timed[0][0]
            if len(timed[0])>1:
                lines.append(f"{particle(player['name'],'은','는')} {len(timed[0])}경기에 출전해 총 {sum(r['minutes'] for r in timed[0])}분을 뛰었다.")
    return headline,' '.join(lines)


def render(kind,start,rows,links,previous=(),articles=None):
    weekly=kind=='week'
    path,label,end=period(kind,start)
    scope='주간' if weekly else '월간'
    title=f'{label} 해외파 {scope} 결산'
    latest=max(r['date'] for r in rows)
    groups=by_player(rows)
    ongoing=end.isoformat()>=TODAY
    period_note=latest.replace('-','.')+' 경기까지 반영'
    desc=f'{label} 해외파 선수들이 소속팀 경기에서 남긴 기록입니다. 선발과 교체 출전, 득점과 도움, 상대 팀과 경기별 평점을 선수별로 확인하세요.'
    body=f'<header><small>해외파 {scope} 결산 · 한국시간</small><h1>{label}</h1><p>{"집계 중 · " if ongoing else ""}{period_note}</p><a href="{ROOT}">다른 기간 보기 ›</a></header>'
    body+='<div data-results class="period132"><section><h2>선수들의 한 '+('주' if weekly else '달')+'</h2><div class="counts132">'
    for k,v in [('출전 선수',str(len(groups))+'명'),('출전 횟수',str(len(rows))+'회'),('득점',total(rows,'goals','골')),('도움',total(rows,'assists','도움'))]:
        body+=f'<span>{k}<strong>{v}</strong></span>'
    story=narrative(groups,weekly)
    entity=None
    body+='</div>'
    if not ongoing and story:
        headline,extra=edition(kind,groups,previous)
        title=headline+' | '+title
        desc=story
        body+='<article class="column140"><h3>'+h(headline)+'</h3><p>'+h(story)+'</p>'
        if extra:body+='<p>'+h(extra)+'</p>'
        body+='</article>'
        entity={'@type':'Article','headline':headline,'inLanguage':'ko',
                'author':{'@type':'Organization','name':'축구창고'},
                'articleBody':' '.join(filter(None,[story,extra])),'temporalCoverage':start.isoformat()+'/'+end.isoformat(),
                'mainEntityOfPage':'https://chukguchanggo.com'+path}
        if articles is not None:
            articles.append(dict(kind=kind,url=path,title=headline,period=label,end=end.isoformat(),
                                 players=[g[0]['player'] for g in groups]))
    elif story:body+='<p>'+h(story)+'</p>'
    body+='<small>소속팀에서 출전이 확인된 경기만 집계했습니다. 같은 경기에 한국 선수 두 명이 뛰면 출전 2회로 셉니다. 대표팀 경기와 미출전은 제외했습니다.</small></section>'
    body+='<section><h2>'+('주목할 경기' if weekly else '공격포인트를 올린 경기')+'</h2>'
    notable=sorted((r for r in rows if volume([r]) or weekly),key=lambda g:(volume([g]),g.get('rating',0),g['date']),reverse=True)
    for r in notable[:3 if weekly else 5]:
        dest=destination(r,links)
        note=r['date'][5:].replace('-','.')+' · '+mark(r)
        if dest.startswith('https://'):note+=' · 원문 ↗'
        body+=card(h(dest),r['name']+' · '+r['opponent']+'전',note)
    if not notable:body+='<p>확인된 공격포인트가 없습니다.</p>'
    body+='</section><section><h2>선수별 출전 기록</h2><p>선수 이름을 누르면 출전한 경기가 펼쳐집니다. 스코어는 소속팀 득점이 먼저입니다.</p>'
    for games in groups:
        person=games[0]
        name=person['name']
        games.sort(key=lambda g:g['date'],reverse=True)
        clubs=' · '.join(dict.fromkeys(g['club'] for g in games))
        stats=f'{len(games)}경기 · '+total(games,'minutes','분')+' · '+total(games,'goals','골')+' · '+total(games,'assists','도움')
        body+=f'<details class="list132"><summary><span>{h(name)}<small>{h(clubs)}</small></span><span>{stats}</span></summary>'
        for r in games:
            dest=destination(r,links)
            label=r['date'][5:].replace('-','.')+' · '+r['opponent']+'전 '+r['score']
            note=r['competition']+' · '+mark(r)
            if dest.startswith('https://'):note+=' · 원문 ↗'
            body+=card(h(dest),label,note)
        body+=f'<a href="/records/players/{person["player"]}/">{h(name)} 시즌 기록 ›</a></details>'
    body+='</section></div><p>축구창고에서 수집한 풋몹과 구단 등의 경기 자료를 바탕으로 집계했습니다. 일부 경기는 수집 범위에서 빠질 수 있습니다. 평점과 출전 시간은 확인한 경우에만 표시합니다.</p>'
    body+=card(ROOT,'해외파 결산 모아보기','주간 · 월간')
    return path,page(path,title,desc,body,entity=entity)


def complete_periods(rows, history):
    # Preserve the start of the series. Do not publish partial earlier months
    # simply because a subset of the players has a longer provider history.
    first=min((row['date'] for row in rows),default=TODAY)
    first=(date.fromisoformat(first)-timedelta(days=date.fromisoformat(first).weekday())).isoformat()
    saved=defaultdict(dict)
    for row in rows:saved[row['player']][row['match']]=row
    for p in history['players']:
        who=p['id']
        for game in p['games']:
            if game['date']<first:continue
            mid=game['id']
            prior=saved[who].get(mid,{})
            for alias in game.get('aliases',[]):saved[who].pop(alias,None)
            if game['status'] not in ACTIVE or NATIONAL.search(game['competition']):
                saved[who].pop(mid,None)
                continue
            if not dated(game['date']) or not url(game['source']):continue
            r={k:game[k] for k in ('date','club','opponent','competition','score','status','source')}
            r.update(name=p['name'],player=who,match=mid)
            for k in ('goals','assists','minutes','rating'):
                v=game['stats'].get(k)
                if v is not None and (k!='minutes' or v>0):r[k]=v
            if prior.get('date')==r['date'] and prior.get('score')==r['score']:
                # Keep the Korean name established by the reviewed profile.
                for key in ('opponent','competition'):
                    if re.search('[가-힣]',prior[key]):r[key]=prior[key]
            saved[who][mid]=r
    out={who:sorted(group.values(),key=lambda r:(r['date'],r['match']),reverse=True)
         for who,group in sorted(saved.items())}
    write(ARCHIVE,compact(out)+'\n')
    return [row for group in out.values() for row in group]


def build():
    players=read('records/reports127.json')['players']
    links={(p['id'],g['id']) for p in players for g in p['games']}
    rows=collect(players)
    # Collect the latest weekly and monthly results before freezing their links.
    from archive135 import build as collect_history
    from routes135 import build as build_routes
    history=collect_history()
    links.update(build_routes(history))
    rows=complete_periods(rows,history)
    changed=set()
    index={'week':[],'month':[]}
    periods=intervals(rows)
    articles=[]
    for (kind,start),games in sorted(periods.items(),reverse=True):
        enough=(6,4) if kind=='week' else (25,12)
        if len(games)<enough[0] or len(by_player(games))<enough[1]:continue
        prior=start-timedelta(days=7) if kind=='week' else (start-timedelta(days=1)).replace(day=1)
        previous=periods.get((kind,prior),[])
        if len(previous)<enough[0] or len(by_player(previous))<enough[1]:previous=[]
        path,dirty=render(kind,start,games,links,previous,articles)
        if dirty:changed.add(path)
        _,label,end=period(kind,start)
        index[kind].append((path,label,end,games))
    if not any(index.values()):return changed
    write('records/roundups/articles140.json',compact(articles)+'\n')
    by_url={a['url']:a['title'] for a in articles}
    title='한국 해외파 주간·월간 결산'
    desc='한국 해외파의 소속팀 경기를 매주 월요일부터 일요일까지, 또 달력 한 달 단위로 정리합니다. 선수별 출전 시간과 골, 도움을 경기별 기록과 함께 확인하세요.'
    body=f'<header><small>축구창고 기록실</small><h1>{title}</h1><p>주간은 월요일부터 일요일까지, 월간은 매월 1일부터 말일까지 한국시간으로 집계합니다.</p></header>'
    dates=[r['date'].replace('-','.') for r in rows]
    body+=f'<p>수집 범위 {min(dates)}~{max(dates)} · 대표팀 경기 제외</p><div data-results class="period132">'
    for kind,heading in [('week','주간 결산'),('month','월간 결산')]:
        if not index[kind]:continue
        body+=f'<section><h2>{heading}</h2>'
        for path,label,end,games in index[kind]:
            state='집계 중 · ' if end.isoformat()>=TODAY else ''
            body+=card(path,label+(' · '+by_url[path] if path in by_url else ''),state+str(len(by_player(games)))+'명 출전 · '+total(games,'goals','골')+' · '+total(games,'assists','도움'))
        body+='</section>'
    body+='</div><p>주간은 출전 선수 4명·합계 6회, 월간은 12명·합계 25회부터 결산을 제공합니다. 그 밖의 기록은 <a href="/records/">선수별 기록실</a>에서 확인하세요.</p>'
    if page(ROOT,title,desc,body):changed.add(ROOT)
    return changed


if __name__=='__main__':print(len(build()),'roundup pages updated')
