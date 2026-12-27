"""Render crawlable records from the same verified feeds as the live site. Run from the repository root."""
import json, re, html
from pathlib import Path
from datetime import datetime, timezone, timedelta
from collections import defaultdict
from korean126 import TEAMS, evidence_link, localize

BASE='https://chukguchanggo.com'
ROOT=Path('records')
TODAY=datetime.now(timezone(timedelta(hours=9))).date().isoformat()
CLUBS={
    **TEAMS, 'Blackburn Rovers':TEAMS['Blackburn'],
    'Seattle Sounders FC':'시애틀 사운더스','Alanyaspor':'알라니아스포르','Norwich City':'노리치 시티',
    'Olympiacos':'올림피아코스','Bordeaux':'보르도','Union Berlin':'우니온 베를린','VfB Stuttgart':'슈투트가르트',
    'Freiburg':'프라이부르크','Bayern München II':'바이에른 뮌헨 II','Karlsruher SC':'카를스루에',
    'Nantes':'낭트','Hibernian':'하이버니언','St. Mirren':'세인트 미렌','Austria Wien':'아우스트리아 빈',
    'St. Louis City 2':'세인트루이스 시티 2','St. Louis City':'세인트루이스 시티','Minnesota United':'미네소타 유나이티드',
    'Grasshopper':'그라스호퍼','Darmstadt':'다름슈타트','Arouca':'아로카','Hannover 96':'하노버 96',
    'Wehen Wiesbaden':'베헨 비스바덴','Kaiserslautern':'카이저슬라우테른','Brentford':'브렌트퍼드',
    'Saarbrücken':'자르브뤼켄','Los Angeles FC':'LAFC','Tottenham Hotspur':'토트넘','Atlético Madrid':'아틀레티코 마드리드',
    'Paris Saint-Germain':'파리 생제르맹','Mallorca':'마요르카','Valencia':'발렌시아','Bayern München':'바이에른 뮌헨',
    'Napoli':'나폴리','Fenerbahçe':'페네르바체','Schalke 04':'샬케 04','Wolverhampton Wanderers':'울버햄프턴',
    'RB Leipzig':'라이프치히','FC Porto':'FC 포르투','Feyenoord':'페예노르트','FK Crvena Zvezda':'츠르베나 즈베즈다',
    'Rubin Kazan':'루빈 카잔','Westerlo':'베스테를로','Coventry City':'코번트리 시티','Portsmouth':'포츠머스',
    'Queens Park Rangers':'퀸스 파크 레인저스','Beşiktaş':'베식타시','Genk':'헹크','Celtic':'셀틱',
    'Mainz 05':'마인츠 05','Holstein Kiel':'홀슈타인 킬','Stoke City':'스토크 시티','Club Brugge':'클럽 브뤼헤',
    'FC Midtjylland':'미트윌란','Swansea City':'스완지 시티','Rangers':'레인저스','Girona':'지로나',
    'FC Andorra':'FC 안도라','Girona B':'지로나 B','Birmingham City':'버밍엄 시티','Gent':'헨트',
    'Borussia Mönchengladbach':'묀헨글라트바흐','1. FC Nürnberg':'뉘른베르크','Nürnberg II':'뉘른베르크 II',
    'FC Köln II':'쾰른 II','Augsburg':'아우크스부르크','Nacional':'나시오날','Hamburger SV':'함부르크',
    'Lille':'릴','1. FC Köln':'쾰른'
}
def read(path):
    return json.loads(Path(path).read_text(encoding='utf8'))
def compact(v):
    return json.dumps(v,ensure_ascii=False,separators=(',',':'))
def h(v):
    return html.escape(str(v)) if v is not None else '–'
def write(path,text):
    path=Path(path)
    if path.is_file() and path.read_text(encoding='utf8')==text:return False
    path.parent.mkdir(exist_ok=True,parents=True)
    path.write_bytes(text.encode())
    return True
def recent(player,extra):
    games={}
    for g in extra+(player.get('form') or {}).get('games',[]):
        if not re.fullmatch(r'\d{4}-\d\d-\d\d',g['date']) or g['date']>TODAY:continue
        games[g['date']]=g
    return [games[k] for k in sorted(games,reverse=True)[:10]]
def seasons(rows):
    groups=defaultdict(list)
    for year,club,*stats in rows:groups[year].append((club,stats))
    for year,entries in groups.items():
        totals=[sum(v) if all(type(n)==int and n>=0 for n in v) else None for v in zip(*(e[1] for e in entries))]
        yield year,' · '.join(CLUBS.get(x[0],x[0]) for x in entries),totals
def final(r):
    return (r.get('state')=='post' and r.get('complete') and not r.get('fastSource')
            and len(r.get('score',[]))==2 and all(type(n)==int and n>=0 for n in r['score'])
            and len(r.get('names',[]))==2 and r['t'][:10]<=TODAY)
def score(a):return '–'.join(map(str,a))
def card(path,label,note):
    return f'<a class="entry99" href="{path}"><span>{h(label)}<small>{h(note)}</small></span><b aria-hidden="true">›</b></a>'
def page(path,title,desc,body,entity=None,indexable=True):
    extra='' if indexable else '<meta name="robots" content="noindex,follow">'
    if path=='/records/':
        extra+='<link rel="stylesheet" href="/records/hub138.css?v=138"><script defer src="/records/hub138.js?v=138"></script>'
    if path.startswith(('/records/players/','/records/appearances/')):
        extra+='<link rel="stylesheet" href="/records/ledger156.css?v=157"><script defer src="/records/ledger156.js?v=157"></script>'
    if path.startswith('/records/roundups/'):
        extra+='<link rel="stylesheet" href="/records/roundups/period132.css?v=140">'
    if path.startswith(('/records/players/','/records/duels/')):
        extra+='<link rel="stylesheet" href="/records/detail132.css?v=132">'
    url=BASE+path
    info={'@context':'https://schema.org','@type':'WebPage','url':url,'name':title,'description':desc}
    if entity:info['mainEntity']=entity
    kind='article' if entity and entity.get('@type')=='Article' else 'website'
    data=compact(info).replace('<',r'\u003c')
    title=h(title+' | 축구창고')
    return write('.'+path+'index.html',f'''<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{title}</title><meta name="description" content="{h(desc)}"><link rel="canonical" href="{url}">
<meta property="og:title" content="{title}"><meta property="og:description" content="{h(desc)}"><meta property="og:url" content="{url}"><meta property="og:type" content="{kind}"><meta property="og:image" content="{BASE}/og-image-v2.png">
<script type="application/ld+json">{data}</script>
<link rel="stylesheet" href="/site-frame.css?v=69"><link rel="stylesheet" href="/records/book.css?v=99">{extra}
<script src="/records/book.js?v={162 if path=='/records/' else 99}"></script><script defer src="/front-stories.js?v=69"></script></head>
<body class="cc-site cc-sub"><nav id="cc-fallback" aria-label="바로가기" data-section="players"><a href="/">축구창고 홈</a> <a href="/players/korean/">해외파</a></nav>
<main id="book99"><nav><a href="/records/">기록실</a><a href="/players/compare/">선수 비교</a><a href="/briefing/">브리핑</a></nav>
{body}
<footer><a href="/">축구창고 홈</a> · <a href="/contact.html">기록 정정 요청</a></footer></main>
<script src="/site-frame.js?v=69"></script></body></html>
''')
def player_page(p,career,games,related,reports,scopes=None):
    from records132 import career_section
    key=str(p['id'])
    name=p['name']
    club=p.get('clubKo') or p['club']
    path='/records/players/'+key+'/'
    profile='/players/'+('atlas/' if key.isdigit() else '')+key+'/'
    series=list(seasons(career['rows']))
    latest=series[0][0]
    title=f'{name} {latest} 시즌 기록 · 출전, 골, 도움'
    desc=f'{name}({club})의 {latest} 시즌 출전 수와 골, 도움, 경기당 공격포인트를 정리했습니다. '
    if len(series)>1:
        desc+=f'최근 {len(series)}시즌의 기록을 한눈에 비교할 수 있습니다.'
    elif games:
        desc+='최근 공식전에서 뛴 시간과 풋몹 평점도 살펴보세요.'
    body=f'<header><small>{h(club)} · {h(p.get("pos") or p.get("profile",{}).get("pos"))}</small><h1>{h(name)} 시즌 기록</h1><a href="{profile}">선수 정보와 경기 일정 ›</a></header>'
    body+='<div data-results>'
    if scopes:
        labels=[('all','공식전 전체'),('league','정규리그'),('cup','컵대회')]
        body+=f'<section class="current163"><h2>{h(club)} · {h(scopes["period"].split("@")[1])}</h2>'
        for scope,label in labels:
            nums=scopes[scope]['numbers']
            line=' · '.join(str(n)+unit for n,unit in zip(nums,['경기','골','도움']) if n is not None)
            body+=card(f'/players/season/?player={key}&amp;scope={scope}',label,line or '기록 미확인')
        body+='</section>'
    body+=career_section(career,series)
    if reports:
        game=reports[0]
        body+=card(f'/players/analysis/?player={key}&amp;game={h(game["id"])}',name+' 경기 분석',game['date']+' · '+game['opponent'])
    body+='<section><h2>시즌별 추이</h2><p>같은 시즌에 여러 구단에서 뛴 경우 기록을 합산했습니다.</p>'
    for i,label in enumerate(['출전','득점','도움']):
        maximum=max([v[i] or 0 for _,_,v in series]+[1])
        body+=f'<details class="bars99"{" open" if not i else ""}><summary>{label}</summary>'
        for year,clubs,totals in series:
            n=totals[i]
            body+=f'<div><b>{h(year)}</b><span><i style="width:{100*(n or 0)/maximum:.2f}%"></i></span><strong>{h(n)}</strong><small>{h(clubs)}</small></div>'
        body+='</details>'
    body+=f'<p>{h(career["day"])} 기준 · 진행 중인 시즌 포함 · 미제공 기록은 –로 표시합니다.</p></section>'
    body+='<section id="recent99"><h2>최근 공식전</h2><div class="switch99"></div>'
    for n in [5,10]:
        rows=games[:n]
        if n==10 and len(rows)<=5:continue
        played=[g for g in rows if g['status'] in ('선발','교체','출전')]
        def total(field):
            return sum(g[field] for g in played) if all(type(g.get(field))==int for g in played) else '–'
        rated=[g['rating'] for g in played if isinstance(g.get('rating'),(int,float)) and 0<g['rating']<=10]
        rating=f'{sum(rated)/len(rated):.2f}' if rated else '–'
        body+=f'<div data-period="{len(rows)}"><h3>최근 {len(rows)}경기 중 {len(played)}경기 출전</h3><p>{total("minutes")}분 · {total("goals")}골 · {total("assists")}도움 · 평균 평점 {rating} ({len(rated)}경기)</p>'
        for g in rows:
            minute=g.get('minutes')
            width=min(100,100*(minute or 0)/90)
            opponent=CLUBS.get(g['opponent'],g['opponent'])
            body+=f'<div class="game99"><small>{h(g["date"][5:].replace("-","."))}</small><span><b>{h(opponent)}</b><small>{h(g["status"])} · {h(minute)}분</small></span><strong>{h(g.get("rating") or None)}</strong><i style="width:{width:.1f}%"></i></div>'
        body+='</div>'
    body+='<p>한국시간 기준 · 막대는 90분 대비 출전 시간입니다. 평점이 없는 경기는 평균에서 제외합니다.</p></section></div>'
    body+=card('/players/season/?player='+key,name+' 시즌별 경기 내역','월별 출전 시간 · 상대별 성적 · 감독 교체 전후')
    if games:body+=card('/records/appearances/'+key+'/',name+' 경기별 출전 기록','상대와 대회별로 보기')
    if related:body+='<section><h2>출전 명단과 경기 기록</h2>'+''.join(related[:5])+'</section>'
    body+=f'<a href="https://www.fotmob.com/players/{career["id"]}" rel="noopener noreferrer">풋몹 선수 기록 ↗</a>'
    return path,page(path,title,desc,body,{'@type':'Person','name':name,'url':BASE+profile})
def match_page(key,r,roster,stories):
    # Use the same display names for live and historical sources, leaving the feed intact.
    r=localize(dict(r))
    path='/records/matches/'+key+'/'
    home,away=r['names']
    pair=home+' vs '+away
    date=r['t'].replace('T',' ')
    title=f'{pair} 경기 결과 · {r["league"]} {date[:10]}'
    details=['최종 스코어']+[label for k,label in [('shots','슈팅 수'),('kr','한국 선수 명단')] if r.get(k)]
    desc=f'{r["league"]} {pair} 경기 기록입니다. 한국시간 {date} 킥오프. '+', '.join(details)+' 등 주요 기록을 확인하세요.'
    c=str(r['c'])
    query='day='+key if c.startswith('x') else 'game='+key+('&cup='+c if c.isdigit() else '')
    body=f'<header><small>{h(r["league"])} · {date} 한국시간</small><h1>{h(pair)}</h1><a href="/match/?{h(query)}">경기 상세와 분석 ›</a></header>'
    body+=f'<div data-results><section><h2>경기 종료</h2><div class="score99"><b>{h(home)}</b><strong>{score(r["score"])}</strong><b>{h(away)}</b></div>'
    pens=(r.get('decision') or {}).get('pens')
    if pens:body+=f'<p>승부차기 {h(score(pens))}</p>'
    goals=[e for e in r.get('events',[]) if e[3] in ('득점','PK 득점','자책골')]
    if goals and [sum(e[2]==s for e in goals) for s in [0,1]]==r['score']:
        body+='<h3>득점 흐름</h3>'
        for minute,extra,side,kind,who,*_ in goals:
            when=str(minute)+('+'+str(extra) if extra else '')
            body+=f'<p>{h(when)}분 · {h(r["names"][side])} · <span data-scorer>{h(who)}</span> {h(kind)}</p>'
    if r.get('shots'):
        body+='<p>슈팅 '+score([sum(x[0]==s for x in r['shots']) for s in [0,1]])+'</p>'
    body+='</section>'
    people=[]
    for side,pid,name,club,slug,*role in r.get('kr',[]):
        k=slug.removeprefix('atlas/')
        if k not in roster:continue
        people.append(k)
        stat=next((s for s in r.get('stats',[]) if s[0]==side and str(s[1])==str(pid)),None)
        note=' · '.join([club]+role)
        if stat and stat[4]:
            for i,unit in [(4,'분'),(8,'골'),(9,'도움')]:
                if stat[i] is not None:note+=f' · {stat[i]}{unit}'
        body+=card('/records/players/'+k+'/',name,note)
        sheet=evidence_link(r,pid,role[0]) if role else None
        if sheet:body+=f'<a href="{h(sheet)}" rel="noopener noreferrer">튀르키예축구협회 명단·경기 기록 ↗</a>'
    for story in stories:
        if str(story.get('matchId'))==key and story.get('kickoff')==r['t'] and re.fullmatch('/news/[a-z0-9-]+/',story.get('url','')):
            body+=card(story['url'],story['title'],'축구창고 해설')
    body+=f'</div><a href="https://www.fotmob.com/match/{key}" rel="noopener noreferrer">풋몹 경기 기록 ↗</a>'
    entity={'@type':'SportsEvent','name':pair,'startDate':r['t']+':00+09:00','sport':'축구','homeTeam':{'@type':'SportsTeam','name':home},'awayTeam':{'@type':'SportsTeam','name':away},'url':BASE+path}
    return path,page(path,title,desc,body,entity),[r['t'],pair,r['league'],people]
def linked_finals(current,matches,stories):
    # Older reports predate matchId. Follow their published links too.
    rows=dict(current)
    for story in stories:
        if not re.fullmatch('/news/[a-z0-9-]+/',story.get('url','')):continue
        page=Path(story['url'].strip('/'))/'index.html'
        if not page.is_file():continue
        for key in re.findall(r'href="/match/\?(?:day|game)=(\d+)(?=["&])',page.read_text(encoding='utf8')):
            if key in rows or (key in matches and (ROOT/'matches'/key/'index.html').is_file()):continue
            path=Path('pulse/history')/(key+'.json')
            if path.is_file():
                row=read(path)
                if final(row) and row.get('u','').endswith('#'+key):rows[key]=localize(row)
    return rows

def build():
    from analysis102 import build as build_analysis
    from links103 import build as build_links
    build_analysis()
    build_links()
    core=read('players/overseas.json')['players']
    extra=[p for p in read('players/atlas/pool.json')['players'] if p.get('kr')]
    careers=read('teams/data41/season47/careers.json')
    old=read('teams/data41/season47/form99.json')
    teams={k:str(v[2]) for k,v in read('_editorial/korean_ids.json').items()}
    teams.update({str(p['id']):str(p['profile']['team']) for p in extra})
    roster={str(p['id']):p for p in core+extra if str(p['id']) in careers}
    stories=[s for s in read('discovery-index.json') if s.get('kind')=='brief']
    current=read('pulse/lineups.json')
    matches=read(ROOT/'archive.json') if (ROOT/'archive.json').exists() else {}
    changed=set()
    for key,r in linked_finals(current,matches,stories).items():
        if not key.isdigit() or not final(r) or not (r.get('kr') or r.get('shots') or r.get('events')):continue
        path,dirty,summary=match_page(key,r,roster,stories)
        matches[key]=summary
        if dirty:changed.add(path)
    write(ROOT/'archive.json',compact(matches)+'\n')
    from reports127 import build as build_reports
    build_reports(current)
    from roundups132 import build as build_roundups
    changed.update(build_roundups())
    reports={p['id']:p['games'] for p in read(ROOT/'reports127.json')['players']}
    related=defaultdict(list)
    listing=''
    for k,(t,pair,league,people) in sorted(matches.items(),key=lambda kv:kv[1][0],reverse=True):
        a=card('/records/matches/'+k+'/',pair,t[:10]+' · '+league)
        for pid in people:related[pid].append(a)
        listing+=a
    hub='<header><small>축구창고</small><h1>축구 기록실</h1><p>해외파의 시즌별 기록과 종료된 경기의 주요 장면을 모았습니다.</p></header><section id="players"><h2>해외파 시즌 기록</h2><div class="players99">'
    scoped=read('records/season135.json')['players']
    for key,p in sorted(roster.items(),key=lambda item:item[1]['name']):
        hist=old.get(key,{})
        past=hist.get('games',[]) if hist.get('id')==careers[key]['id'] and hist.get('team')==teams.get(key) else []
        games=recent(p,past)
        path,dirty=player_page(p,careers[key],games,related[key],reports.get(key),scoped.get(key,{}).get('scope163'))
        if dirty:changed.add(path)
        hub+=card(path,p['name'],p.get('clubKo') or p['club'])
    hub+='</div></section><section id="matches"><h2>경기별 기록</h2>'+listing+'</section>'
    from search104 import build as build_search
    updates,directory=build_search(current,matches,careers)
    changed.update(updates)
    hub=hub.replace('</header>','<a href="/records/roundups/">주간·월간 결산 ›</a>　<a href="#clubs104">구단 일정과 상대 전적 ›</a></header>')+directory.replace('<section>','<section id="clubs104">')
    if page('/records/','축구 기록실 · 해외파 시즌 기록과 구단별 상대 전적','해외파 선수의 시즌별 출전과 공격포인트, 구단별 경기 일정과 맞대결 성적을 모았습니다. 주간·월간 결산에서 주요 경기를 돌아보세요.',hub):changed.add('/records/')
    sitemap=Path('sitemap.xml').read_text(encoding='utf8')
    lines=[]
    for f in ROOT.rglob('index.html'):
        path='/'+f.parent.as_posix()+'/'
        if 'name="robots" content="noindex' in f.read_text(encoding='utf8'):
            changed.discard(path)
            sitemap=re.sub('<url><loc>'+re.escape(BASE+path)+r'</loc>.*?</url>\n?', '',sitemap)
            continue
        if BASE+path+'</loc>' not in sitemap:changed.add(path)
    for path in sorted(changed):
        entry='<url><loc>'+BASE+path+'</loc><lastmod>'+TODAY+'</lastmod></url>'
        pattern='<url><loc>'+re.escape(BASE+path)+'</loc>.*?</url>'
        if re.search(pattern,sitemap):sitemap=re.sub(pattern,entry,sitemap)
        else:lines.append(entry)
    if lines:sitemap=sitemap.replace('</urlset>','\n'.join(lines)+'\n</urlset>')
    write('sitemap.xml',sitemap)
    print(len(roster),'players,',len(matches),'matches,',len(changed),'pages updated')
if __name__=='__main__':build()
