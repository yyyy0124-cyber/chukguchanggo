"""Video query order, verified tags, filters, deep links and empty-state match suggestions."""
import os,shutil
from urllib.parse import urlsplit,quote
from playwright.sync_api import sync_playwright
from menu138 import serve

base='https://cc.test/videos/'
pair='VRwJH7BlCk0'
opponent='8jnh6-3Xe7M'
feed=dict(channel='UCrnWcWwlBUSvYra46zPqK_w',videos=[dict(id='film1234567',title='이강인의 어시스트')],
    shorts=[dict(id=pair,title='엄지성 경기만 보고 자려 했는데 김민수가 또 넣었다!'),
            dict(id=opponent,title='골대 때리고 선제골까지 만든 이강인, 왜 0골 0도움일까?')],
    archive140=dict(shorts=[dict(id='09SvmJvt2fw',title='김민수의 두 번째 골')]),
    links140={opponent:dict(description=['valencia','atletico'],game=dict(id='5868161',time='2026-12-13T22:00'))})
meta=dict(players={'eom-ji-sung':'엄지성','kim-min-su':'김민수','lee-kang-in':'이강인'},
          clubs={'valencia':['발렌시아','발렌시아'],'atletico':['아틀레티코 마드리드','아틀레티코']},
          news157=[['lee-kang-in','5868161','2026-12-13T22:00','아틀레티코 마드리드','발렌시아','2–2','atletico',True,0,0]])
records=dict(appearances={'eom-ji-sung':[
    ['5837029','2026-12-27T00:00','울버햄프턴','챔피언십','선발',90,8.1,0,1,'999'],
    ['5837014','2026-12-19T21:30','프레스턴 노스 엔드','챔피언십','선발',90,9.0,1,0,'888']]})

def route(r):
    u=urlsplit(r.request.url)
    if u.netloc!='cc.test':return r.abort()
    for path,value in [('/news/youtube.json',feed),('/records/links103.json',meta),('/records/finder105.json',records)]:
        if u.path==path:return r.fulfill(json=value)
    return serve(r)

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    p=b.new_page(timezone_id='Asia/Seoul',service_workers='block',reduced_motion='reduce')
    p.route('**/*',route)
    p.set_default_timeout(8500)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    q=p.locator
    field=q('.filters103 input')
    def movies():
        return q('.play103').evaluate_all('links=>links.map(a=>a.href.slice(-11))')
    for width in (320,390,1366):
        p.set_viewport_size(dict(width=width,height=840))
        p.goto(base+'?q='+quote('이강인 발렌시아'))
        q('.play103').first.wait_for()
        assert movies()==[opponent],movies()
        for term in ('엄지성 김민수','김민수엄지성','김민수 · 엄지성 영상'):
            field.fill(term)
            assert movies()==[pair]
        field.fill('김민수 골 영상')
        assert movies()==[pair,'09SvmJvt2fw']
        q('.menu103').get_by_text('쇼츠',exact=True).click()
        q('.play103').first.wait_for()
        assert field.input_value()=='김민수 골 영상' and len(movies())==2
        field.fill('엄지성 골')
        assert not movies()
        suggestion=q('#body103 a[href*="player=eom-ji-sung"]')
        assert suggestion.count()==1 and suggestion.get_attribute('href').endswith('&game=5837014')
        assert '관련 경기 기록' in suggestion.inner_text()
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        field.fill('엄지성 해왕성')
        assert not movies() and not suggestion.count()
        field.fill('발랜시아전 이강인')
        assert movies()==[opponent]
    assert not errors,errors
    b.close()
    print('Mobile and desktop video searches, tags, filters and game suggestions passed.')
