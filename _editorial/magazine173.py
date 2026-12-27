"""Local magazine layout and social cards. Render from the site's original art.

    python -B _editorial/magazine173.py --cards   # local Playwright Chromium
    python -B _editorial/magazine173.py           # update head and insert artwork
    python -B _editorial/magazine173.py --check   # offline, stdlib only
"""
import argparse
from html import escape, unescape
import json
from pathlib import Path
import re

BASE='https://chukguchanggo.com'
UPDATED='2026-12-27'
# Desk, two-line social headline, alternative text for the editorial photograph.
ART={
 'watch': ('시청 가이드','해외축구 중계','결제 전에 볼 것','거실 TV에 켜진 축구 중계'),
 'boots': ('축구화','같은 사이즈도','착용감은 다르다','잔디 위에 놓인 검은색 축구화'),
 'xg': ('경기 데이터','xG가 더 높은데','왜 졌을까?','골문 앞 잔디 위에 놓인 공'),
 'palace-united-2026': ('프리미어리그','맨유와 팰리스','승점이 같아진 밤','크리스털 팰리스의 장필리프 마테타를 그린 이미지'),
 'gwangju-seoul-e-2026': ('K리그 승강 PO','광주의 잔류를','결정한 두 골','잔류를 기뻐하는 광주 선수들을 그린 이미지'),
 'calendar': ('경기 일정','토요일 밤일까','일요일 새벽일까?','달력 옆에 놓인 두 개의 시계'),
 'coachvoid': ('국가대표','소집 명단부터','선발 발표까지','경기 전 라커룸에 걸린 붉은 유니폼'),
 'dawn': ('시청 가이드','새벽 경기를','기다리는 밤','중계를 앞두고 탁자에 놓인 알람 시계와 컵'),
 'fm': ('풋볼 매니저','FM에서 짠 전술','경기장에선?','선수 위치를 자석으로 표시한 축구 전술판'),
 'fpl': ('판타지 축구','FPL 첫 스쿼드','누구를 담을까?','선수 배치도와 예산을 계산할 계산기'),
 'futsal': ('풋살','구장에 맞는','밑창 고르기','풋살장 바닥에 놓인 운동화의 밑창'),
 'glossary': ('전술 노트','빈 공간이 보이는','축구 전술 용어','훈련용 콘으로 공간을 나눈 축구장'),
 'jersey': ('유니폼','내게 맞는 유니폼','실측표 읽는 법','유니폼 가슴 너비를 재는 줄자'),
 'kangin': ('선수 기록','이강인 출전 소식','기록으로 확인하기','훈련장 앞에 놓인 경기 기록지'),
 'kleague': ('K리그','처음 가는 축구장','예매부터 입장까지','관중 입장을 기다리는 경기장 출입구'),
 'london': ('축구 여행','런던에서 축구를','보러 간다면','런던 기차역 승강장의 여행 가방과 머플러'),
 'rules': ('경기 규칙','판정이 궁금할 때','살펴볼 세 가지','심판의 휘슬과 옐로카드, 레드카드'),
 'seats': ('직관 가이드','축구장 어디에','앉을까?','관중석에서 내려다본 축구장'),
 'stats': ('순위표','같은 승률 60%','승점은 왜 다를까?','두 팀의 기록을 나란히 적은 노트'),
 'ucl': ('챔피언스리그','리그 페이즈에서','16강으로 가는 길','야간 경기를 앞두고 조명이 켜진 경기장'),
 'wchistory': ('월드컵','90분 만에 끝난','결승은 몇 번일까?','빈티지 가죽 축구공과 우승컵'),
}
MATCH={'palace-united-2026':'palace','gwangju-seoul-e-2026':'gwangju'}


def image(slug):
    return '/assets/match24/'+MATCH[slug]+'.webp' if slug in MATCH else '/assets/editorial-v1/'+slug+'.webp'


def card(slug):
    return '/assets/mag173/'+slug+'.jpg'


def render():
    import os
    from playwright.sync_api import sync_playwright
    folder=Path('assets/mag173')
    folder.mkdir(exist_ok=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN'))
        p=browser.new_page(viewport=dict(width=1200,height=630),device_scale_factor=1)
        p.goto(Path('_editorial/card173.html').resolve().as_uri())
        for slug,(label,first,second,_) in ART.items():
            p.evaluate('args=>draw(...args)', ['..'+image(slug),label,first,second,slug in MATCH])
            p.screenshot(type='jpeg',quality=92,path=card(slug)[1:])
        browser.close()

STYLE='<link rel="stylesheet" href="/mag/magazine173.css?v=173">'
LD=re.compile(r'<script type="application/ld\+json">(.*?)</script>',re.S)


def meta_page(slug,source):
    head,body=source.split('</head>',1)
    if STYLE not in head:head=head.rstrip()+'\n'+STYLE+'\n'
    if not slug:
        return head+'</head>'+catalog(body)
    title=unescape(re.search(r'<h1[^>]*>(.*?)</h1>',body)[1])
    url=BASE+'/mag/'+slug+'/'
    alt=ART[slug][-1]
    description=unescape(re.search(r'<meta name="description" content="([^"]+)"',head)[1])
    og=BASE+card(slug)
    sharing={'og:type':'article','og:image':og,'og:image:alt':title,'og:image:width':'1200',
             'og:image:height':'630','og:image:type':'image/jpeg','article:modified_time':UPDATED,
             'twitter:title':title+' | 축구창고','twitter:description':description,
             'twitter:image':og,'twitter:image:alt':title,'twitter:card':'summary_large_image'}
    for key,value in sharing.items():
        attr='name' if key.startswith('twitter:') else 'property'
        tag=f'<meta {attr}="{key}" content="{escape(value,quote=True)}">'
        pattern=r'<meta (?:name|property)="'+re.escape(key)+'"[^>]*>'
        if re.search(pattern,head):head=re.sub(pattern,lambda _:tag,head)
        else:head=head.rstrip()+'\n'+tag+'\n'
    def schema(match):
        data=json.loads(match[1])
        for row in data if isinstance(data,list) else [data]:
            if row.get('@type') not in ('WebPage','Article'):continue
            row.update({'@type':'Article','headline':title,'description':description,'image':og,
                        'url':url,'mainEntityOfPage':url,'dateModified':UPDATED,'inLanguage':'ko-KR'})
            for key in ('author','publisher'):
                row.setdefault(key,{'@type':'Organization','name':'축구창고','url':BASE+'/'})
        text=json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
        return '<script type="application/ld+json">'+text+'</script>'
    head=LD.sub(schema,head)
    if slug not in MATCH:
        figure=(f'<figure class="photo173"><img src="{image(slug)}" width="960" height="640" '
                f'fetchpriority="high" alt="{escape(alt)}"></figure>')
        body=re.sub(r'<figure class="photo173">.*?</figure>','',body,flags=re.S)
        body,n=re.subn(r'(<div class="(?:intro )?cc-title">.*?</div>)',lambda m:m[1]+figure,body,count=1,flags=re.S)
        if n!=1:raise ValueError('Missing title: '+slug)
    return head+'</head>'+body


def catalog(body):
    section='<button type="button" data-category="경기 해설" aria-pressed="false">경기 해설</button>'
    if section not in body:
        body=body.replace('기록·전술</button>','기록·전술</button>'+section)
    seen=set()
    def item(m):
        link,inner=m[1],m[3]
        slug=m[2]
        if slug in seen:raise ValueError('Repeated magazine entry '+slug)
        seen.add(slug)
        if slug in MATCH:link=link.replace('data-category="기록·전술"','data-category="경기 해설"')
        label=inner[inner.index('<span class="article-category">'):]
        priority='fetchpriority="high"' if len(seen)==1 else 'loading="lazy"'
        width,height=(1440,685) if slug in MATCH else (960,640)
        cover=(f'<img class="thumb173" src="{image(slug)}" width="{width}" height="{height}" '
               f'{priority} decoding="async" alt="">')
        return link+cover+label+'</a>'
    body=re.sub(r'(<a class="catalog-row [^"]+"[^>]*href="/mag/([a-z0-9-]+)/"[^>]*>)(.*?)</a>',item,body,flags=re.S)
    if seen!=set(ART):raise ValueError('Incomplete magazine list')
    return body


def build(check):
    changed=[]
    cards=set()
    for slug in ('',*ART):
        path=Path('mag')/slug/'index.html'
        old=path.read_text('utf8')
        new=meta_page(slug,old)
        if new!=old:
            changed.append(str(path))
            if not check:path.write_bytes(new.encode('utf8'))
        if slug:
            photo=Path(image(slug)[1:])
            data=Path(card(slug)[1:]).read_bytes()
            if not photo.is_file() or not data.startswith(b'\xff\xd8') or data in cards:
                raise ValueError('Invalid magazine art: '+slug)
            cards.add(data)
    if changed and check:raise ValueError('Stale magazine pages '+', '.join(changed))
    print(len(cards),'unique magazine covers,',len(changed),'pages updated')


if __name__=='__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('--cards',action='store_true')
    cli.add_argument('--check',action='store_true')
    args=cli.parse_args()
    if args.cards:render()
    else:build(args.check)
