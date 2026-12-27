"""Static global profiles. Run from the repository root after refreshing the atlas.

python -B _editorial/atlas173.py          # normal build, standard library only
python -B _editorial/atlas173.py --check  # verify committed pages
python -B _editorial/atlas173.py --cards  # optional local name cards (Playwright)
"""
import argparse
from datetime import date
from functools import lru_cache
from html import escape
import json
from pathlib import Path
import re

from records99 import BASE, CLUBS, read

ROOT=Path('players/atlas')
LEAGUE={'Premier League':'프리미어리그','Bundesliga':'분데스리가','LaLiga':'라리가',
        'Ligue 1':'리그 1','Serie A':'세리에 A','Major League Soccer':'MLS',
        'Süper Lig':'튀르키예 쉬페르리그','Saudi Pro League':'사우디 프로리그'}
POSITIONS={'GK':'골키퍼','DF':'수비수','MF':'미드필더','FW':'공격수'}
FOOT={'left':'왼발','right':'오른발','both':'양발'}
PALETTE={
    'man-city':'#90d7f2 #192452','bournemouth':'#de2942 #151c26','aston-villa':'#8d273e #b9e9ff',
    'hull-city':'#ffac08 #161622','everton':'#1444b5 #fff','man-utd':'#ed2834 #fff',
    'leeds':'#fff #1958ac','leverkusen':'#1b2029 #ff5953','bayern-munich':'#e62341 #fff',
    'werder-bremen':'#079155 #fff','leipzig':'#fff #d20e35','frankfurt':'#202126 #eee',
    'augsburg':'#fff #ba2232','barcelona':'#253e88 #ffd658','real-madrid':'#fff #322a79',
    'racing-santander':'#fff #17644a','athletic-club':'#d72b3b #fff','roma':'#982039 #ffbb36',
    'monza':'#de2846 #fff','atalanta':'#1250af #fff','inter':'#1152bd #fff','lazio':'#a3defe #152247',
    'ac-milan':'#c31c2a #fff','marseille':'#fff #176dbe','lens':'#ffd333 #af1219','paris-fc':'#233463 #fff',
    'rennes':'#e1263a #fff','nice':'#131a27 #f86a69','toulouse':'#582f93 #fff','psg':'#1d2d57 #fff',
    'chelsea':'#1749bf #fff','liverpool':'#cd1935 #fff','arsenal':'#e22333 #fff','napoli':'#1578bc #fff',
    '9752':'#882537 #94e1ff','960720':'#ffbbda #342533','101918':'#fae02a #2052b2'
}

def h(value):
    return escape(str(value)) if value is not None else '–'

def path(pid):
    return f'/players/atlas/{pid}/'

def numeric(value):
    return re.fullmatch(r'[1-9]\d{0,14}',str(value))

def league(p):
    return LEAGUE.get(p['league'],p['league'])

def season(year):
    return re.sub(r'^(\d{4})/20(\d\d)$',r'\1/\2',year)

def compact(values):
    return ' · '.join(h(v) for v in values if v not in (None,''))

def jersey(main,ink,number):
    """Original shirt silhouette. No fabricated player portrait or club sponsor."""
    return f'''<svg class="kit173" viewBox="0 0 178 176" aria-hidden="true" fill="none">
    <path fill="{main}" d="M67 9C79 17 99 17 111 9L145 20 174 62 146 82 134 68V165Q89 174 44 165V68L32 82 4 62 33 20Z"/>
    <path d="M35 20Q52 35 44 68M143 20Q126 35 134 68M45 158Q89 166 133 158" stroke="#041b2b" opacity=".17" stroke-width="2"/>
    <path fill="#000" opacity=".07" d="M46 62L59 108 54 166 44 165ZM132 62L119 108 124 166 134 165Z"/>
    <path d="M64 10Q89 38 114 10M6 59L34 79M172 59L144 79" stroke="{ink}" stroke-width="6"/>
    <text x="89" y="115" text-anchor="middle" fill="{ink}" font-family="Arial,sans-serif" font-weight="900" font-size="{48 if len(str(number))>2 else 64}">{h(number)}</text></svg>'''

def meta(p,club,role):
    pid=p['id']
    url=BASE+path(pid)
    title=f"{p['name']} · {club} {role} 기록 | 축구창고"
    subtitle=compact((season(p['season']),league(p)))
    desc=f"{p['name']}({p['alias']})의 {subtitle} 출전 시간과 골, 도움을 확인하세요. 최근 출전 경기와 이전 시즌의 구단별 기록을 함께 볼 수 있습니다."
    image=url+'share.png' if (ROOT/pid/'share.png').is_file() else BASE+'/og-image-v2.png'
    entity={'@type':'Person','@id':url+'#player','name':p['name'],'alternateName':p['alias'],
            'url':url,'jobTitle':'축구 선수','memberOf':{'@type':'SportsTeam','name':club,'sport':'축구'}}
    if p.get('slug'):entity['memberOf']['url']=BASE+'/teams/'+p['slug']+'/'
    crumbs=[('축구창고','/'),('선수 찾기','/players/atlas/'),(p['name'],path(pid))]
    schema=[{'@context':'https://schema.org','@type':'ProfilePage','url':url,'name':title,
             'inLanguage':'ko-KR','dateModified':p['checked'],'image':image,'mainEntity':entity},
            {'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[
                dict({'@type':'ListItem'},position=i,name=n,item=BASE+route)
                for i,(n,route) in enumerate(crumbs,1)]}]
    data=json.dumps(schema,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
    return f'''<title>{h(title)}</title>
<meta name="description" content="{h(desc)}"><meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="{url}">
<meta property="og:type" content="profile"><meta property="og:site_name" content="축구창고"><meta property="og:locale" content="ko_KR">
<meta property="og:url" content="{url}"><meta property="og:title" content="{h(title)}"><meta property="og:description" content="{h(desc)}">
<meta property="og:image" content="{image}"><meta property="og:image:alt" content="{h(p['name'])} 선수 도감">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{h(title)}">
<meta name="twitter:description" content="{h(desc)}"><meta name="twitter:image" content="{image}">
<script type="application/ld+json">{data}</script>'''

@lru_cache(maxsize=16)
def careers(index):
    return read(f'teams/data41/players75/{index}.json')

def history(p,names):
    pid=p['id']
    profile=careers(int(pid)%16).get(pid)
    if not profile or profile['id']!=pid or str(profile['team'])!=str(p['profile']['team']):return ''
    years=[]
    body=''
    # This season's club totals can lag the league feed. Keep only older seasons.
    for year,team,apps,goals,assists in profile['rows']:
        if year[:4]>=p['season'][:4] or not numeric(apps):continue
        if year not in years:years.append(year)
        if len(years)>4:break
        body+=f'<tr><th scope="row"><small>{h(season(year))}</small>{h(names.get(team,team))}</th><td>{h(apps)}</td><td>{h(goals)}</td><td>{h(assists)}</td></tr>'
    if not body:return ''
    return f'''<section><h2>지난 시즌</h2><p class="sub173">성인팀 대회 합산</p><table aria-label="지난 시즌 구단별 출전, 골, 도움">
<thead><tr><th scope="col">시즌 · 구단</th><th scope="col">출전</th><th scope="col">골</th><th scope="col">도움</th></tr></thead>
<tbody>{body}</tbody></table></section>'''

def finished_score(key,fixture,feed):
    # match/games.json may retain the pre-match row after a result is archived.
    record=feed.get(key)
    history=Path('pulse/history')/(key+'.json')
    if not record and history.is_file():record=read(history)
    if not record:return fixture[3]
    if (record.get('state')!='post' or not record.get('complete') or record.get('fastSource')
            or record.get('source')!='FotMob' or record.get('u')!=fixture[6]
            or [record.get(k) for k in ('t','a','b','c')]!=fixture[:3]+fixture[4:5]):return
    if fixture[3] and fixture[3]!=record.get('score'):return
    return record.get('score')

def match_path(mid,p,day,scores,games,archive,feed):
    """Use an on-site destination only for the same two sides, day and score."""
    key=str(mid)
    fixture=games.get(key)
    if not numeric(key) or not fixture or not p.get('slug') or p['slug'] not in fixture[1:3]:return
    if not fixture[0].startswith(day):return
    if scores is not None:
        score=finished_score(key,fixture,feed)
        if not score or score!=(scores if fixture[1]==p['slug'] else scores[::-1]):return
    elif fixture[3]:return
    if key in archive and archive[key][0]==fixture[0] and (Path('records/matches')/key/'index.html').is_file():
        return '/records/matches/'+key+'/'
    return '/match/?game='+key

def destination(mid,href,body):
    if href:return f'<a href="{href}">{body}<span aria-hidden="true">›</span></a>'
    if not numeric(mid):return '<div>'+body+'</div>'
    return f'<a href="https://www.fotmob.com/match/{mid}" rel="noopener noreferrer" target="_blank">{body}<span aria-label="풋몹에서 보기">↗</span></a>'

def fixtures(p,names,games,archive,feed):
    recent=''
    for day,opp,score,minutes,goals,assists,mid in p['recent']:
        href=match_path(mid,p,day,score,games,archive,feed)
        gf,ga=score
        state=('won' if gf>ga else 'lost' if gf<ga else 'draw') if None not in score else 'draw'
        result='–' if None in score else f'{h(gf)}–{h(ga)}'
        rating=p['profile'].get('ratings',{}).get(str(mid))
        note=compact([f'{minutes}분' if minutes is not None else None,f'{goals}골' if goals else None,
                      f'{assists}도움' if assists else None])
        body=f'''<span class="score173 {state}">{result}</span>
<span class="rival173"><time datetime="{h(day)}">{day.replace('-','.')}</time><strong>{h(names.get(opp,opp))}</strong></span>
<span class="line173"><b>{note}</b><small>평점 {h(rating)}</small></span>'''
        recent+='<li>'+destination(mid,href,body)+'</li>'
    if not recent:return ''
    return f'''<section class="recent173"><h2>최근 출전 경기</h2>
<p class="sub173">소속팀 점수 먼저 · 풋몹 평점</p><ul>{recent}</ul></section>'''

def next_match(p,names,games,archive,feed):
    match=p['profile'].get('next')
    if not match:return ''
    stamp,home,away,mid=match
    if stamp[:10]<p['checked'] or p['club'] not in (home,away):return ''
    if any(str(x[-1])==str(mid) for x in p['recent']):return ''
    if str(mid) in games and (games[str(mid)][3] or games[str(mid)][0]!=stamp):return ''
    if feed.get(str(mid),{}).get('state') in ('in','post'):return ''
    href=match_path(mid,p,stamp,None,games,archive,feed)
    opponent=away if home==p['club'] else home
    side='홈' if home==p['club'] else '원정'
    day=date.fromisoformat(stamp[:10])
    label=f"{day.month}.{day.day} ({'월화수목금토일'[day.weekday()]}) {stamp[11:16]}"
    body=f'<span><small>{side} 경기</small><b>{h(names.get(opponent,opponent))}전</b></span><time datetime="{h(stamp)}:00+09:00">{label}</time>'
    return '<section class="next173"><h2>소속팀 다음 경기</h2><p class="sub173">한국시간</p>'+destination(mid,href,body)+'</section>'

def related(p,players,clubs):
    same=[r for r in players if r['id']!=p['id']]
    def proximity(r):
        return (r['profile']['team']!=p['profile']['team'],r['league']!=p['league'],
                r['profile']['pos']!=p['profile']['pos'],r['name'])
    body=''
    for r in sorted(same,key=proximity)[:3]:
        name=h(r['name'])
        role=POSITIONS.get(r['profile']['pos'])
        body+=f'''<li><a href="{path(r['id'])}"><b>{name}</b><small>{compact([clubs[r['id']],role])}</small></a>
<a href="/players/atlas/?compare={p['id']},{r['id']}" aria-label="{h(p['name'])}, {name} 비교">비교</a></li>'''
    return '<section class="peers173"><h2>함께 볼 선수</h2><ul>'+body+'</ul></section>' if body else ''

def page(p,players,clubs,names,games,archive,feed,shell):
    pid=p['id']
    club=clubs[pid]
    bio=p['profile']
    role=POSITIONS.get(bio.get('pos'),'축구 선수')
    shirt=PALETTE.get(p.get('slug') or str(bio['team']),'#f7e6b1 #143b33').split()
    number=bio.get('no')
    info=compact([role,str(number)+'번' if number else '',str(bio['height'])+'cm' if bio.get('height') else '',FOOT.get(bio.get('foot'))])
    apps,goals,assists,minutes=p['stats']
    stats=[('출전',apps),('선발',bio.get('starts')),('출전 시간',minutes),('골',goals),('도움',assists)]
    values=''
    for label,n in stats:
        unit='<small>분</small>' if label=='출전 시간' and n is not None else ''
        values+=f'<div><dt>{label}</dt><dd>{n:,}{unit}</dd></div>' if type(n) is int else f'<div><dt>{label}</dt><dd>–</dd></div>'
    team_link=f'<a href="/teams/{p["slug"]}/?tab=squad&amp;member={pid}">구단 선수단 ›</a>' if p.get('slug') else ''
    season_label=compact([season(p['season']),league(p)])
    return f'''<!doctype html>
<html lang="ko"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1, viewport-fit=cover">
{meta(p,club,role)}
{shell}
<link rel="stylesheet" href="/players/atlas/player173.css?v=173">
<script defer src="/players/atlas/player173.js?v=173"></script>
</head><body class="cc-site cc-sub">
<nav id="cc-fallback" data-section="players" aria-label="바로가기"><a href="/">축구창고 홈</a> <a href="/players/atlas/">선수 찾기</a></nav>
<script src="/site-frame.js?v=69"></script>
<main id="world173" data-player="{pid}" data-checked="{p['checked']}">
<nav class="crumb173" aria-label="선수 도감"><a href="/players/atlas/">‹ 선수 찾기</a>
<button type="button" hidden>공유</button><span role="status"></span></nav>
<header class="hero173"><div class="head173">
<div><strong>{h(club)}</strong>
<h1>{h(p['name'])}</h1><p lang="en">{h(p['alias'])}</p><p>{info}</p></div>
{jersey(*shirt,number or '')}</div>
<div class="season173"><h2>{season_label or '시즌 기록'}</h2><dl>{values}</dl></div></header>
<nav class="actions173" aria-label="기록 더 보기"><a href="/players/atlas/?pick={pid}">다른 선수와 비교</a>{team_link}
<a href="/players/atlas/?player={pid}">전체 이력 ›</a></nav>
<div class="grid173">
<div>{fixtures(p,names,games,archive,feed)}
<div data-video-player="{pid}"></div>{related(p,players,clubs)}</div>
<div>{next_match(p,names,games,archive,feed)}{history(p,names)}</div></div>
<p class="credit173"><time datetime="{p['checked']}">{p['checked']} 기준</time><a href="https://www.fotmob.com/players/{pid}" target="_blank" rel="noopener noreferrer">풋몹 선수 기록 ↗</a></p>
</main>
<footer><a href="/about.html">소개</a><a href="/contact.html">문의</a><a href="/privacy.html">개인정보처리방침</a><a href="/terms.html">이용약관</a></footer>
</body></html>
'''

def build(check=False,cards=False):
    pool=read(ROOT/'pool.json')['players']
    players=[p for p in pool if not p['kr']]
    if len(pool)!=len({p['id'] for p in pool}) or not players or not all(numeric(p['id']) for p in pool):
        raise ValueError('Check player IDs')
    names={**CLUBS,**read('teams/cup-names.json'),**read('_editorial/atlas173_names.json')}
    teams=read('teams/data41/subscriptions/index.json')['teams']
    games=read('match/games.json')
    archive=read('records/archive.json')
    feed=read('pulse/lineups.json')
    directory=(ROOT/'index.html').read_text('utf8')
    # Keep analytics, icons and the common frame in sync with the directory.
    shell=directory[directory.index('<script async src="https://www.googletagmanager.com/'):directory.index('<link rel="stylesheet" href="/club-mark.css')]
    clubs={}
    for p in players:
        pid=p['id']
        if not numeric(pid) or p.get('slug') and not re.fullmatch('[a-z0-9-]+',p['slug']):raise ValueError('Invalid player route')
        date.fromisoformat(p['checked'])
        team=teams.get(str(p['profile']['team']))
        if p.get('slug') and (not team or team[1]!=p['slug']):raise ValueError('Check current team '+pid)
        clubs[pid]=team[0] if team else p.get('clubKo') or names.get(p['club'],p['club'])
        names[p['club']]=clubs[pid]
    if cards:
        from atlas_cards173 import render
        render(pool)
    changed=[]
    pending={}
    for p in players:
        target=ROOT/p['id']/'index.html'
        text=page(p,players,clubs,names,games,archive,feed,shell.strip())
        old=target.read_text('utf8') if target.is_file() else ''
        if old==text:continue
        if old:
            stamp=re.search(r'<main id="world173" data-player="(\d+)" data-checked="([0-9-]+)">',old)
            if not stamp or stamp[1]!=p['id'] or stamp[2]>p['checked']:raise ValueError('Refusing stale or unrelated profile '+p['id'])
        changed.append(str(target))
        pending[target]=text
    # Keep crawlable links for every profile even when the full squad list is loaded in batches.
    section='<noscript id="global173"><h2>해외 리그 선수</h2><ul>'+''.join(
          f'<li><a href="{path(p["id"])}">{h(p["name"])}</a></li>' for p in players)+'</ul></noscript>'
    updated=re.sub(r'<noscript id="global173">.*?</noscript>\n?', '',directory,flags=re.S)
    updated=updated.replace('</section></main>',section+'\n</section></main>')
    if updated.count(section)!=1:raise ValueError('Check atlas directory template')
    if updated!=directory:
        pending[ROOT/'index.html']=updated
        changed.append(str(ROOT/'index.html'))
    if check and changed:raise ValueError('Stale atlas pages: '+', '.join(changed))
    for target,text in pending.items():
        target.parent.mkdir(parents=True,exist_ok=True)
        target.write_bytes(text.encode('utf8'))
    print(f'Global atlas: {len(players)} profiles, {len(changed)} files updated')

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    mode=parser.add_mutually_exclusive_group()
    mode.add_argument('--check',action='store_true')
    mode.add_argument('--cards',action='store_true')
    args=parser.parse_args()
    build(args.check,args.cards)
