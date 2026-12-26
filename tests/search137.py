"""Read the published search answers and follow the selected player, month and fee filter."""
import os,shutil,json
from pathlib import Path
from urllib.parse import urlsplit,parse_qs
from playwright.sync_api import sync_playwright
from verify55 import root
from menu138 import serve

def check(browser):
    p=browser.new_page(viewport=dict(width=390,height=844),timezone_id='UTC',service_workers='block',reduced_motion='reduce')
    p.clock.set_fixed_time('2026-12-26T15:00:00+09:00')
    p.set_default_timeout(8500)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)[:210]))
    book=json.loads((root/'teams/data41/subscriptions/index.json').read_text('utf8'))
    # A deterministic kickoff keeps this test independent of the live calendar.
    player='lee-han-beom'
    tid=book['players'][player]
    book['events']={k:v for k,v in book['events'].items() if tid not in v[1:3]}
    when='2026-12-26T21:30'
    book['events']['137001']=[when,tid,'','친선경기','','클럽 브뤼헤 vs 원정팀','/match/?fixture=137001']
    rows={'137001':dict(t=when,state='pre',kr=[[0,'1232253','이한범','클럽 브뤼헤',player,'명단 대기']])}
    def route(r):
        key=urlsplit(r.request.url).path
        if key=='/teams/data41/subscriptions/index.json':return r.fulfill(json=book)
        if key=='/pulse/lineups.json' and '/news/' in p.url:return r.fulfill(json=rows)
        return serve(r)
    p.route('**/*',route)
    q=p.locator
    search=q('#gsearch')
    panel=q('#gs-out')
    hit=panel.locator('.discovery-result a').first
    def query(text,expected):
        search.fill(text)
        p.wait_for_function("window.ccFinder70&&document.querySelector('#gs-out').getAttribute('aria-busy')==='false'")
        hit.wait_for()
        url=hit.get_attribute('href')
        assert url.startswith(expected),(text,url,hit.inner_text())
        assert panel.evaluate('e=>e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().right<=innerWidth+1'),text
        return hit.inner_text()
    short='/videos/shorts/?entity=lee-kang-in'
    week='/records/roundups/week/'
    compare='/players/compare/?left=kim-min-jae&right=lee-kang-in'
    free='/watch/?date=2026-12-26&status=free'
    monthly='/players/season/?player=lee-kang-in&period='
    base='https://cc.test/news/'
    p.goto(base)
    for w in (320,390,1366):
        p.set_viewport_size(dict(width=w,height=844))
        query('황인범 출전시간','/records/appearances/hwang-in-beom/')
        query('김민재 최근 평점','/players/analysis/?player=kim-min-jae')
        query('황희찬 이번 시즌 골','/records/players/hwang-hee-chan/')
        assert '상대 전적' in query('토트넘 아스널 상대전적','/')
        assert '상대 전적' in query('아스널 리버풀 상대전적','/')
        assert '선발 명단 발표 전' in query('이한범 선발','/match/?fixture=137001')
        assert '편' in query('이강인 쇼츠',short)
        panel.locator('[data-scope=video]').click()
        assert hit.get_attribute('href')==short
        query('해외파 주간 결산',week)
        query('김민재 이강인 비교',compare)
        query('오늘 무료 중계',free)
        assert '분' in query('이강인 12월 출전시간',monthly)
        assert parse_qs(urlsplit(hit.get_attribute('href')).query)['month']==['2026-12']
        if os.getenv('CAPTURE138'):p.screenshot(path=Path(os.environ['CAPTURE138'])/f'search-{w}.png')
    p.evaluate("""()=>{localStorage.setItem('cc.spoiler.v1','{"on":true}');document.dispatchEvent(new Event('cc-spoiler'))}""")
    assert '경기 결과 숨김' in hit.inner_text()
    assert '경기 결과 숨김' in query('리버풀 아스널 맞대결','/')
    p.evaluate("localStorage.removeItem('cc.spoiler.v1')")
    p.set_viewport_size(dict(width=390,height=844))
    for term,path,selector in [('이강인 쇼츠',short,'.movie103'),('해외파 주간 결산',week,'main h1'),
        ('김민재 이강인 비교',compare,'#left:enabled'),('오늘 무료 중계',free,'#tv-status'),
        ('이강인 12월 출전시간',monthly,'select#month')]:
        p.goto(base)
        query(term,path)
        href=hit.get_attribute('href')
        hit.click()
        p.wait_for_url('https://cc.test'+href)
        q(selector).first.wait_for()
        if path==compare:assert (q('#left').input_value(),q('#right').input_value())==('kim-min-jae','lee-kang-in')
        if path==monthly:
            assert q('#month').input_value()=='2026-12'
            assert q('#period').input_value()==parse_qs(urlsplit(href).query)['period'][0]
        if path==free:p.wait_for_function("document.querySelector('#tv-status').value==='free'")
        print(term,href,flush=True)
    assert not errors,errors
    p.close()
    print('11 searches at three widths, spoiler protection and filtered destinations passed')

if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
        check(b)
        b.close()
