"""Generate permanent entry points. Match, standings and video data stay dynamic."""
from pathlib import Path
import json
import html

root = Path(__file__).resolve().parents[1]
base = 'https://chukguchanggo.com'
names = json.loads((root/'teams/data41/subscriptions/index.json').read_text(encoding='utf8'))['leagues']
codes = '47 87 54 55 53 9080 9116 42 73 130 223 132 133 138 209 141 134 9551'.split()
urls = []


def page(path, title, desc, section, mode, links, code=''):
    urls.append(path)
    url = base+path
    schema = json.dumps(dict({'@context':'https://schema.org','@type':'CollectionPage'}, url=url, name=title, description=desc), ensure_ascii=False)
    nav = ''.join(f'<a href="{href}"'+(' aria-current="page"' if href == path else '')+'>'+html.escape(label)+'</a>' for href, label in links)
    scripts = ['insights/hub103']
    if mode == 'league':
        scripts += ['teams/roster30','tables28','pulse/state','pulse/lineups','pulse/day','pulse/project48','pulse/fan51']
    scripts.append('insights/videos103' if section == 'videos' else 'insights/competitions103')
    versions = {'insights/hub103':132,'insights/videos103':140} if section=='videos' else {}
    tags = '\n'.join(f'<script defer src="/{name}.js?v={versions.get(name,103)}"></script>' for name in scripts)
    library = '\n<link rel="stylesheet" href="/videos/library138.css?v=138">' if section=='videos' else ''
    dst = root/path.strip('/')/'index.html'
    dst.parent.mkdir(exist_ok=True,parents=True)
    dst.write_bytes(f'''<!doctype html>
<html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{title} | 축구창고</title><meta name="description" content="{desc}">
<link rel="canonical" href="{url}"><meta property="og:url" content="{url}">
<meta property="og:title" content="{title}"><meta property="og:description" content="{desc}">
<meta property="og:image" content="{base}/og-image-v2.png"><meta property="og:type" content="website">
<script type="application/ld+json">{schema}</script>
<link rel="stylesheet" href="/site-frame.css?v=69"><link rel="stylesheet" href="/insights/hub103.css?v={versions.get('insights/hub103',103)}">{library}
<script defer src="/front-stories.js?v=69"></script>
{tags}
</head><body class="cc-site cc-sub">
<nav id="cc-fallback" data-section="{'news' if section=='videos' else 'matches'}" aria-label="바로가기"><a href="/">축구창고 홈</a> <a href="/briefing/">오늘의 브리핑</a></nav>
<main class="hub103" id="center103" data-mode="{mode}" data-code="{code}">
<header class="hero103"><a href="/{section}/">{'축구창고 영상' if section=='videos' else '리그·대회 정보센터'}</a>
<h1>{title}</h1><p>{desc}</p></header>
<nav class="menu103" aria-label="관련 메뉴">{nav}</nav>
<div id="body103"><p role="status">자료를 불러오고 있어요.</p></div>
<footer><a href="/">축구창고 홈</a> · <a href="/contact.html">기록 정정 요청</a></footer>
</main><script src="/site-frame.js?v=69"></script></body></html>
'''.encode())


league_nav = [('/competitions/','대회 목록'),('/live/','실시간 경기'),('/stats/','선수 순위'),('/competitions/groups/','조별리그 계산')]
page('/competitions/','리그·대회 정보센터','리그 순위와 남은 일정, 컵대회 대진표와 역대 우승팀을 찾아보세요.','competitions','directory',league_nav)
for code in codes:
    cup = code in codes[11:]
    title = names[code]
    page('/competitions/'+code+'/',title+(' 대진표와 역대 우승팀' if cup else ' 순위와 잔여 일정'),
         title+(' 라운드별 대진과 경기 결과, 시즌별 우승 기록을 확인하세요.' if cup else ' 구단별 승점과 남은 상대, 홈·원정 일정을 비교해 보세요.'),
         'competitions','cup' if cup else 'league',league_nav,code)
page('/competitions/groups/','국가대표 조별리그 경우의 수','네 팀의 경기 결과를 넣고, 조 2위 안에 들려면 어느 경기에서 승점이 필요한지 살펴보세요.','competitions','groups',league_nav)
video_nav = [('/videos/','전체 영상'),('/videos/long/','롱폼'),('/videos/shorts/','쇼츠'),('/videos/series/','시리즈')]
for (path,label),mode,desc in zip(video_nav,['all','long','shorts','series'],[
        '롱폼과 쇼츠를 한곳에서 보고, 영상에 나온 선수와 구단의 기록을 확인하세요.',
        '경기 분석부터 구단의 역사까지, 축구창고의 긴 영상을 모았습니다.',
        '경기장의 짧은 순간과 그 뒤에 숨은 이야기를 만나보세요.',
        '축구창고 영상을 주제별로 이어 보고 관련 기사도 읽어보세요.']):
    page(path,'축구창고 '+label,desc,'videos',mode,video_nav)
sitemap=root/'sitemap.xml'
text=sitemap.read_text(encoding='utf8')
extra=''.join('<url><loc>'+base+url+'</loc></url>\n' for url in urls if '<loc>'+base+url+'</loc>' not in text)
if extra:
    sitemap.write_bytes(text.replace('</urlset>',extra+'</urlset>').encode())
