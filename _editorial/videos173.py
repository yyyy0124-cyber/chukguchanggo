"""Build shareable local watch pages from verified channel data. Runs offline."""
from datetime import datetime
from html import escape as h
import argparse
import json
from pathlib import Path
import re
import subprocess
from urllib.parse import quote

from youtube78 import CHANNEL,TABS
from discovery173 import video_route

SITE='https://chukguchanggo.com'
VID=r'[A-Za-z0-9_-]{11}'
SHELVES={'videos':('long','롱폼'),'shorts':('shorts','쇼츠')}
SHIELD="""<script>try{if(JSON.parse(localStorage.getItem('cc.spoiler.v1'))?.on)document.documentElement.setAttribute('data-shield173','')}catch{}</script>"""


def read(path):
    return json.loads(Path(path).read_bytes())


def catalog():
    # Reuse the gallery's reviewed pairs, entity aliases and kickoff checks.
    js="""
    const {catalog,topic}=require('./insights/videos103.js')
    const {classify,data}=require('./_editorial/video140.cjs')
    const feed=require('./news/youtube.json'),db=data()
    feed.links140=classify(feed,{},db)
    const rows=catalog(feed,db.meta)
    process.stdout.write(JSON.stringify(rows.map(({id,topic,tags,games,fullId,shortIds,articles})=>
     ({id,topic,tags,games,fullId,shortIds,articles:articles.filter(a=>a.match&&games.some(g=>a.match===g.id&&a.time===g.time))}))))
    """
    return {v['id']:v for v in json.loads(subprocess.check_output(['node','-e',js],timeout=15))}


def items(feed,context):
    if feed.get('channel')!=CHANNEL:raise ValueError('Unexpected YouTube channel')
    result={}
    for tab,(kind,label) in SHELVES.items():
        for raw in feed[tab]+feed.get('archive140',{}).get(tab,[]):
            vid=raw['id']
            if not re.fullmatch(VID,vid) or vid in result or not raw.get('title','').strip():
                raise ValueError('Invalid video '+str(vid))
            stamp=feed.get('links140',{}).get(vid,{}).get('published')
            if stamp and (not re.fullmatch(r'\d{4}-\d\d-\d\dT\d\d:\d\d',stamp) or not datetime.fromisoformat(stamp)):
                raise ValueError('Invalid KST date for '+vid)
            duration=raw.get('duration','')
            if duration and not re.fullmatch(r'(?:\d{1,2}:)?\d{1,2}:[0-5]\d',duration):
                raise ValueError('Invalid duration for '+vid)
            item=dict(id=vid,kind=kind,label=label,path=video_route(vid),title=raw['title'],
                      duration=duration,stamp=stamp,topic=label,tags=[],shortIds=[],fullId='',games=[],articles=[])
            item.update(context.get(vid,{}))
            result[vid]=item
    return result


def time_html(item):
    stamp=item['stamp']
    if not stamp:return ''
    return f'<time datetime="{stamp}:00+09:00">{stamp[:10].replace("-",".")}</time>'


def poster(item):
    return 'https://i.ytimg.com/vi/'+item['id']+'/hqdefault.jpg'


def jsonld(data):
    text=json.dumps(data,ensure_ascii=False,separators=(',',':'))
    return '<script type="application/ld+json">'+text.replace('<',r'\u003c')+'</script>'


def head(item,description):
    url=SITE+item['path']
    name=item['title']
    image=poster(item)
    embed='https://www.youtube-nocookie.com/embed/'+item['id']
    schema={'@context':'https://schema.org','@type':'VideoObject' if item['stamp'] else 'WebPage',
            'url':url,'name':name,'description':description,'thumbnailUrl':[image],'inLanguage':'ko',
            'publisher':{'@type':'Organization','name':'축구창고','url':SITE+'/'}}
    if item['stamp']:
        schema.update(embedUrl=embed,uploadDate=item['stamp']+':00+09:00')
        if item['duration']:
            seconds=sum(int(n)*60**i for i,n in enumerate(reversed(item['duration'].split(':'))))
            if seconds:schema['duration']='PT'+str(seconds)+'S'
    title=name+' | 축구창고 '+item['label']
    return f"""<!doctype html>
<html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{h(title)}</title><meta name="description" content="{h(description)}">
<link rel="canonical" href="{url}"><meta property="og:url" content="{url}">
<meta property="og:type" content="video.other"><meta property="og:site_name" content="축구창고">
<meta property="og:locale" content="ko_KR"><meta property="og:title" content="{h(title)}">
<meta property="og:description" content="{h(description)}"><meta property="og:image" content="{image}">
<meta property="og:image:alt" content="{h(name)}"><meta property="og:video" content="{embed}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="{image}">
<meta name="twitter:title" content="{h(title)}"><meta name="twitter:description" content="{h(description)}">
{jsonld(schema)}
{SHIELD}
<link rel="stylesheet" href="/site-frame.css?v=69"><link rel="stylesheet" href="/videos/watch173.css?v=173">
<script defer src="/front-stories.js?v=69"></script><script defer src="/videos/watch173.js?v=173"></script>
</head>"""


def anchor(url,label):
    return f'<a href="{h(url)}">{h(label)}</a>'


def section(title,rows):
    links=''.join(f'<li>{row}</li>' for row in rows)
    return f'<section><h2>{h(title)}</h2><ul>{links}</ul></section>' if links else ''


def more(item):
    clock=time_html(item)
    return (f'<a class="next173" href="{item["path"]}"><img width="112" height="63" src="{poster(item)}" '
            f'referrerpolicy="no-referrer" loading="lazy" alt=""><span><small>{item["label"]} {clock}</small>'
            f'{h(item["title"])}</span></a>')


def related(item,videos,notes,mag,archive):
    pairs=[videos[mid] for mid in [item['fullId'],*item['shortIds']] if mid in videos]
    parts=[section('본편' if item['fullId'] else '관련 쇼츠',[more(v) for v in pairs])]
    games=[]
    for game in item['games']:
        mid=game['id']
        if not re.fullmatch(r'\d{1,15}',mid):continue
        row=archive.get(mid)
        if row and row[0]==game['time']:
            games.append(anchor('/records/matches/'+mid+'/',row[1]))
        elif not row and game.get('route')=='calendar':
            games.append(anchor('/match/?fixture='+mid,game['time'][:10]+' 경기 기록'))
        elif not row and game.get('route')=='player' and re.fullmatch('[a-z0-9-]+',game.get('player','')):
            games.append(anchor('/players/analysis/?player='+game['player']+'&game='+mid,game['time'][:10]+' 선수 분석'))
    parts.append(section('경기 기록',games))
    stories={a['url']:a['title'] for a in item['articles'] if re.fullmatch(r'/news/[a-z0-9-]+/',a['url'])}
    slug=notes.get(item['id'],notes.get(item['fullId'],['','']))[1]
    url='/mag/'+slug+'/'
    if url in mag:stories[url]=mag[url]
    parts.append(section('함께 읽기',[anchor(path,title) for path,title in list(stories.items())[:4]]))
    if not pairs:
        # Use older entries so an unrelated upload does not change every page.
        topic=[v for v in videos.values() if v['topic']==item['topic'] and v['id']!=item['id'] and v['stamp']]
        others=[v for v in topic if item['stamp'] and v['stamp']<=item['stamp']]
        if not others:others=sorted(topic,key=lambda v:v['stamp'])[:2]
        others.sort(key=lambda v:v['stamp'],reverse=True)
        parts.append(section('같은 주제의 영상',[more(v) for v in others[:2]]))
    return ''.join(parts)


def render(item,videos,notes,mag,archive):
    vid=item['id']
    title=item['title']
    short=item['kind']=='shorts'
    youtube='https://www.youtube.com/'+('shorts/' if short else 'watch?v=')+vid
    topic=item['topic']
    info=[time_html(item),h(item['duration'])]
    meta=' · '.join(x for x in info if x)
    intro=notes.get(vid,[''])[0]
    description=intro or f'{title} | 축구창고 {topic} · {item["label"]}'
    tagline=anchor('/videos/series/?series='+quote(topic),topic)
    tags=[]
    for tag in item['tags']:
        url=tag['url']
        if re.fullmatch(r'atlas/\d+',tag['id']):url='/players/'+tag['id']+'/'
        if re.fullmatch(r'/(?:teams|players(?:/atlas)?)/[a-z0-9-]+/',url):
            tags.append(anchor(url,tag['title']))
    sidebar=related(item,videos,notes,mag,archive)
    summary=f'<p class="intro173">{h(intro)}</p>' if intro else ''
    return head(item,description)+f"""
<body class="cc-site cc-sub">
<nav id="cc-fallback" data-section="news" aria-label="바로가기"><a href="/">축구창고 홈</a> <a href="/videos/">영상 모음</a></nav>
<main class="watch173 {item['kind']}" data-video="{vid}">
<nav aria-label="영상 탐색"><a href="/videos/">전체 영상</a> <span>›</span> <a href="/videos/{item['kind']}/">{item['label']}</a></nav>
<div class="shield173"><p>경기 결과가 포함될 수 있어요.</p><button type="button">이 영상만 보기</button></div>
<article>
<div class="screen173"><a href="{youtube}" target="_blank" rel="noopener noreferrer" aria-label="{h(title)} 재생">
<img src="{poster(item)}" srcset="https://i.ytimg.com/vi/{vid}/maxresdefault.jpg 1x" referrerpolicy="no-referrer" fetchpriority="high" alt="">
<span aria-hidden="true"></span></a></div>
<div class="copy173"><div class="stamp173">{tagline}<span>{meta}</span></div>
<h1>{h(title)}</h1>{summary}
<div class="actions173"><a href="{youtube}" target="_blank" rel="noopener noreferrer">YouTube에서 보기 ↗</a>
<button type="button" hidden>링크 복사</button><span role="status"></span></div>
<div class="tags173">{''.join(tags)}</div></div>
<aside aria-label="관련 콘텐츠">{sidebar}</aside>
</article>
<footer><a href="/videos/">전체 영상</a> · <a href="/privacy.html">개인정보처리방침</a> · <a href="/contact.html">기록 정정 요청</a></footer>
</main><script src="/site-frame.js?v=69"></script></body></html>
"""


def shelf(source,rows):
    # Ordinary crawlable links remain usable while the interactive library loads.
    links=''.join(f'<a class="link103" href="{v["path"]}"><div><strong>{h(v["title"])}</strong> '
                  f'{time_html(v)}</div><span aria-hidden="true">›</span></a>\n' for v in rows)
    html=f'<section class="card103" id="static173"><h2>{rows[0]["label"]} 전체 목록</h2>\n{links}</section>'
    if SHIELD not in source:source=source.replace('</head>',SHIELD+'</head>')
    if 'id="static173"' in source:
        return re.sub(r'<section class="card103" id="static173">.*?</section>',lambda _:html,source,count=1,flags=re.S)
    start='<section class="card103 guide110">'
    if start not in source:raise ValueError('Missing library guide')
    return source.replace(start,html+'\n'+start)


def build(check=False):
    videos=items(read('news/youtube.json'),catalog())
    notes=read('_editorial/video_notes173.json')
    mag={u:title for u,title,*_ in read('records/links103.json')['articles'] if re.fullmatch('/mag/[a-z0-9-]+/',u)}
    archive=read('records/archive.json')
    pages={Path(v['path'][1:])/'index.html':render(v,videos,notes,mag,archive) for v in videos.values()}
    for kind,_ in SHELVES.values():
        path=Path('videos')/kind/'index.html'
        pages[path]=shelf(path.read_text('utf8'),[v for v in videos.values() if v['kind']==kind])
    changed=[p for p,html in pages.items() if not p.is_file() or p.read_text('utf8')!=html]
    if check and changed:raise ValueError('Stale video pages: '+', '.join(map(str,changed[:5])))
    for path in changed:
        path.parent.mkdir(parents=True,exist_ok=True)
        temp=path.with_suffix('.tmp')
        temp.write_bytes(pages[path].encode())
        temp.replace(path)
    print('Video pages',len(videos),'dated',sum(bool(v['stamp']) for v in videos.values()),'changed',len(changed))


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--check',action='store_true')
    build(parser.parse_args().check)
