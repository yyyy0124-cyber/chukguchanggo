"""Exercise back navigation with a fresh document and asynchronous results."""
import os,shutil
from collections import Counter
from datetime import datetime, timezone
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from verify55 import root,path_for

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    ctx=browser.new_context(viewport={'width':375,'height':812},timezone_id='Asia/Seoul',service_workers='block')
    ctx.set_default_timeout(8000)
    requests=Counter()
    errors=[]
    offline=set()
    def route(r):
        u=urlsplit(r.request.url)
        if u.netloc!='cc.test':return r.abort()
        requests[u.path]+=1
        if u.path in offline:return r.abort()
        f=path_for(u.path)
        if f.is_dir():f=f/'index.html'
        if f.is_file() and f.is_relative_to(root):return r.fulfill(path=f)
        return r.fulfill(status=404,body='')
    ctx.route('**/*',route)
    def monitor(page):
        page.on('pageerror',lambda e:errors.append(str(e)[:160]))
    ctx.on('page',monitor)
    base='https://cc.test'
    p=ctx.new_page()
    def roundtrip(selector,ready,keyboard=False):
        url=p.url
        link=p.locator(selector).first
        link.wait_for()
        link.evaluate("a=>a.scrollIntoView({block:'center',behavior:'instant'})")
        if keyboard:link.focus()
        top=link.bounding_box()['y']
        href=link.evaluate('a=>a.href')
        if keyboard:link.press('Enter')
        else:link.click()
        p.wait_for_url(href)
        p.go_back()
        p.wait_for_url(url)
        p.wait_for_selector(ready)
        p.wait_for_function("""([selector,top])=>{
            const a=document.querySelector(selector)
            return a&&a.offsetWidth&&Math.abs(a.getBoundingClientRect().top-top)<5
        }""",arg=[selector,top])
        if keyboard:assert link.evaluate('a=>document.activeElement===a')
    # Keep this independent of the date and size of the live news feed.
    published=datetime.now(timezone.utc).isoformat()
    feed=[['korean',published,f'이강인 라리가 {i}라운드 선발 출전',
           f'https://example.org/football/{i}','축구 기록'] for i in range(16)]
    p.route('**/news/feed34.json*',lambda r:r.fulfill(json=feed))
    p.goto(base+'/news/')
    p.wait_for_selector('#recent-items li')
    p.click('#feed34 [data-type=korean]')
    p.click('.action34')
    assert p.locator('#recent-items li').count()==14
    roundtrip('#briefs a','#recent-items[aria-busy=false] li:nth-child(14)',True)
    assert p.locator('#feed34 [data-type=korean]').get_attribute('aria-pressed')=='true'
    assert p.locator('#recent-items li').count()==14
    p.goto(base+'/news/')
    p.wait_for_selector('#recent-items li')
    assert p.locator('#feed34 [data-type=all]').get_attribute('aria-pressed')=='true'
    assert p.locator('#recent-items li').count()==6
    print('News category, expanded rows, keyboard focus and clean new visit passed')

    p.goto(base+'/players/atlas/')
    p.wait_for_selector('#list34 a')
    p.locator('#atlas34 nav button').nth(1).click()
    p.fill('#atlas34 input','이')
    atlas='#list34 a[href="/players/atlas/1232390/"]'
    roundtrip(atlas,atlas)
    assert p.input_value('#atlas34 input')=='이'
    assert p.locator('#atlas34 nav button').nth(1).get_attribute('aria-pressed')=='true'
    p.goto(base+'/teams/')
    p.select_option('#league33','eng.1')
    p.fill('#club-search','맨')
    club='a[data-terms][href="/teams/man-utd/"]'
    roundtrip(club,club)
    assert p.input_value('#league33')=='eng.1' and p.input_value('#club-search')=='맨'
    assert p.locator('a[data-terms][href="/teams/arsenal/"]').is_hidden()
    p.goto(base+'/players/korean/')
    p.wait_for_selector('#order:enabled')
    assert p.locator('#results .rank-row').first.bounding_box()['y'] < p.viewport_size['height']
    if p.viewport_size['width'] < 1024:
        p.click('.extra112 > summary')
        p.wait_for_selector('#trend43 select')
        p.click('.extra112 > summary')
    else:
        p.wait_for_selector('#trend43 select')
    p.select_option('#order','rating')
    # Live summaries change while a profile is open. An unrelated occurrence
    # of the same link must not determine which row is restored on return.
    p.evaluate('''()=>{
        const a=document.createElement('a')
        a.href='/players/oh-hyeon-gyu/'
        a.textContent='오현규'
        a.style.cssText='position:absolute;top:0;left:0'
        document.querySelector('main').prepend(a)
    }''')
    roundtrip('a.rank-row[href="/players/oh-hyeon-gyu/"]','#order:enabled')
    assert p.input_value('#order')=='rating'
    p.goto(base+'/players/schedule/?view=results&player=1232390')
    roundtrip('#fixture-catalogue .game33','#fixture-catalogue .game33')
    assert p.input_value('#fx-pick')=='1232390'
    print('Player search, clubs, ranking order, fixtures and anchor positions passed')

    p.goto(base+'/tools/')
    p.click('#topics50 [data-category="기록"]')
    compare='a.catalog-row[href="/tools/form-compare/"]'
    roundtrip(compare,compare)
    assert p.locator('#topics50 [aria-pressed=true]').get_attribute('data-category')=='기록'
    p.fill('#catalog-search','캘린더')
    calendar='a.catalog-row[href="/tools/club-calendar/"]'
    roundtrip(calendar,calendar)
    assert p.input_value('#catalog-search')=='캘린더'
    p.goto(base+'/')
    p.fill('#gsearch','EPL')
    p.click('#gs-out [data-scope=club]')
    p.click('#gs-out .more62')
    result='#gs-out .discovery-result:nth-child(11) a'
    p.locator(result).first.scroll_into_view_if_needed()
    scroll=p.locator('#gs-out').evaluate('el=>el.scrollTop')
    p.click(result)
    p.wait_for_url('**/teams/*/')
    p.go_back()
    p.wait_for_selector(result)
    # A background fixture update must not close a restored, paginated search.
    p.evaluate("document.dispatchEvent(new Event('cc-fixtures67'))")
    assert p.locator(result).first.is_visible()
    p.evaluate("document.dispatchEvent(new Event('cc-live-tick'))")
    assert p.locator(result).first.is_visible()
    assert p.input_value('#gsearch')=='EPL'
    assert p.locator('#gs-out [data-scope=club]').get_attribute('aria-pressed')=='true'
    assert abs(p.locator('#gs-out').evaluate('el=>el.scrollTop')-scroll)<5
    p.keyboard.press('Escape')
    assert p.locator('#gs-out').is_hidden()
    p.goto(base+'/teams/')
    p.evaluate("""localStorage.setItem('cc.recent.v1',JSON.stringify({enabled:false,items:[]}))""")
    p.fill('#club-search','맨')
    p.click(club)
    p.wait_for_url(base+'/teams/man-utd/')
    p.go_back()
    assert p.evaluate('history.state?.ccReturn66===undefined')
    assert not errors,errors
    print('Tool category, catalog search, global search pagination and history opt-out passed')
    browser.close()
