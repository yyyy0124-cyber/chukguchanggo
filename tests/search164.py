"""The shared search bar and its actual destinations, including keyboard navigation."""
import os,shutil,json
from urllib.parse import urlsplit,unquote
from playwright.sync_api import sync_playwright
from menu138 import serve
from verify55 import root

base='https://cc.test'
kick='2026-12-29T05:45'
first,second='hwang-in-beom','song-min-kyu'
clubs=['FC 포르투','CD 나시오날']
book=json.loads((root/'teams/data41/subscriptions/index.json').read_bytes())
book['players'].update({first:'9773',second:'10214'})
book['teams'].update({'9773':[clubs[0],'porto'],'10214':[clubs[1],'nacional']})
book.update(playerUntil={},playerSince={},aliases={},events={'5887722':[kick,'9773','10214','61','',' vs '.join(clubs),'/match/?player='+first+'&date=2026-12-29']})
fixture=dict(t=kick,a='9773',b='10214',c='x61',names=clubs,state='pre',source='FotMob',u='/matches/test#5887722',
             kr=[[0,'623698','황인범',clubs[0],first,'명단 대기'],[1,'927102','송민규',clubs[1],second,'명단 대기']])
videos=dict(channel='UCrnWcWwlBUSvYra46zPqK_w',videos=[],shorts=[
    dict(id='film1234567',title='엄지성 김민수 두 선수의 골 이야기'),
    dict(id='film1234568',title='발렌시아에 맞선 이강인')])
mocks={'/teams/data41/subscriptions/index.json':book,'/news/youtube.json':videos,
       '/pulse/lineups.json':{'5887722':fixture},'/watch/listings.json':dict(matches={},competitions=[])}
def route(r):
    u=urlsplit(r.request.url)
    if u.netloc=='cc.test' and u.path in mocks:return r.fulfill(json=mocks[u.path])
    return serve(r)

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    p=b.new_page(timezone_id='UTC',reduced_motion='reduce',service_workers='block')
    p.clock.set_fixed_time('2026-12-27T13:25:00+09:00')
    p.route('**/*',route)
    p.set_default_timeout(8500)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    box=p.locator('#gsearch')
    panel=p.locator('#gs-out')
    top=panel.locator('.discovery-result a').first
    def query(word):
        box.fill(word)
        p.wait_for_function("window.ccFinder70&&document.querySelector('#gs-out').getAttribute('aria-busy')==='false'")
        top.wait_for()
        assert panel.evaluate('el=>el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().right<=innerWidth+1'),word
        return unquote(top.get_attribute('href'))
    for width in [320,390,1366]:
        p.set_viewport_size(dict(width=width,height=850))
        p.goto(base+'/news/')
        for term in ['황인범 송민규 중계','송민규 황인범 중계','코리안 더비']:
            assert query(term)=='/match/?day=5887722',term
            assert '황인범' in top.inner_text() and '송민규' in top.inner_text()
        assert query('엄지성 김민수')==query('김민수 엄지성')=='/videos/?q=엄지성 김민수'
        assert query('김민수 골 영상')=='/videos/?q=김민수 골'
        assert query('발렌시아 이강인 영상').startswith('/videos/?q=')
        query('황인범 인터뷰 영상')
        assert '관련 경기' in panel.inner_text() and top.get_attribute('data-suggested') is not None
        box.press('Enter')
        assert top.evaluate('a=>a===document.activeElement') and p.url==base+'/news/'
        assert query('프리미어리그 순위')=='/competitions/47/#standings'
        box.press('Enter')
        p.wait_for_function("document.activeElement.id==='standings'")
        table=p.locator('#standings')
        assert table.locator('button').count()>10 and 0<=table.bounding_box()['y']<160
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    assert not errors,errors
    b.close()
    print('Search ranking, duel, clip order, recommendation and table focus passed at 3 widths.')
