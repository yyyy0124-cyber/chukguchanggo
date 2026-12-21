"""Exercise the public finder in a local browser with all third-party traffic blocked."""
from collections import Counter
from pathlib import Path
from urllib.parse import urlsplit
import os,shutil
from playwright.sync_api import sync_playwright
from verify55 import root,path_for

def check(browser):
    errors=[]
    offline=set()
    requests=Counter()
    base='https://cc.test'
    outdir=os.environ.get('FINDER_CAPTURE')
    if outdir:Path(outdir).mkdir(parents=True,exist_ok=True)
    def serve(route):
        u=urlsplit(route.request.url)
        if u.netloc!='cc.test' or u.path in offline:return route.abort()
        requests[u.path]+=1
        f=path_for(u.path)
        if f.is_dir():f=f/'index.html'
        if f.is_file() and f.is_relative_to(root):return route.fulfill(path=f)
        return route.fulfill(status=404,body='')
    page=browser.new_page(viewport={'width':390,'height':860},service_workers='block',timezone_id='Asia/Seoul')
    page.set_default_timeout(10000)
    page.route('**/*',serve)
    page.on('pageerror',lambda error:errors.append(str(error)[:150]))
    page.goto(base+'/news/',wait_until='domcontentloaded')
    box=page.locator('#gsearch')
    panel=page.locator('#gs-out')
    top=panel.locator('.discovery-result a').first
    def query(name,path=None):
        box.fill(name)
        page.wait_for_function("window.ccFinder70 && document.querySelector('#gs-out').getAttribute('aria-busy')==='false'")
        top.wait_for()
        if path:assert top.get_attribute('href')==path,(name,top.inner_text(),top.get_attribute('href'))
        return top.inner_text()
    def capture(name):
        page.wait_for_timeout(260)
        assert panel.evaluate('el=>el.scrollWidth<=el.clientWidth+1')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        if outdir:page.screenshot(path=Path(outdir)/(name+'.png'))
    assert requests['/records/finder105.json']==0
    player='/records/appearances/son-heung-min/'
    duel='/records/duels/arsenal--man-utd/'
    assert '경기별 출전 기록' in query('손흥민 경기 기록',player)
    capture('player')
    assert '분' in query('황인범 출전시간','/records/appearances/hwang-in-beom/')
    assert '상대 전적' in query('아스널 맨유 상대 전적',duel)
    capture('duel')
    query('맨유 vs 아스날',duel)
    query('Manchester United Arsenal H2H',duel)
    query('쏘니 기록',player)
    query('이강인 월별 기록','/players/season/?player=lee-kang-in')
    query('황인범 이적 전후','/players/season/?player=hwang-in-beom')
    query('ㅅㅎㅁ 경기 기록',player)
    assert '검색 결과' in query('손흥밍 기록',player)
    assert '경기 출전' in query('손흥민 최근 5경기',player)
    query('아스널 일정','/records/schedule/arsenal/')
    query('이강인 오늘 경기 몇시','/players/schedule/?player=lee-kang-in')
    capture('today')
    page.evaluate("localStorage.setItem('cc.spoiler.v1',JSON.stringify({on:true}));document.dispatchEvent(new CustomEvent('cc-spoiler',{detail:true}))")
    assert '결과 숨김' in query('아스널 맨유 상대전적',duel)
    assert '결과 숨김' in query('황인범 출전시간')
    page.evaluate("localStorage.removeItem('cc.spoiler.v1')")
    for width in (320,390,1280):
        page.set_viewport_size({'width':width,'height':880})
        page.evaluate("v=>document.documentElement.dataset.theme=v",'dark' if width==320 else 'light')
        query('이강인')
        panel.locator('[data-scope="record"]').click()
        paths=panel.locator('.discovery-result a').evaluate_all('aa=>aa.map(a=>a.pathname+a.search)')
        assert '/players/season/?player=lee-kang-in' in paths
        assert all(x.startswith('/records/') or x=='/players/season/?player=lee-kang-in' for x in paths)
        capture('filter'+str(width))
    for name in ('손흥민 경기 기록','Son Heung-Min 기록'):
        query(name,player)
        page.evaluate("document.addEventListener('click',e=>e.preventDefault(),{once:true})")
        box.press('Enter')
    box.fill('')
    panel.locator('.frequent105 button').first.wait_for()
    capture('frequent')
    panel.locator('.frequent105 button').first.click()
    assert box.input_value()=='손흥민'
    box.fill('')
    panel.get_by_text('전체 삭제',exact=True).click()
    assert not page.evaluate("localStorage.getItem('cc.searchPlayers.v1')")
    page.evaluate("localStorage.setItem('cc.recent.v1',JSON.stringify({enabled:false,items:[]}))")
    query('손흥민 경기 기록',player)
    top.click()
    page.wait_for_url(base+player)
    assert not page.evaluate("localStorage.getItem('cc.searchPlayers.v1')")
    # Hold the records response so that the profile can be drawn first.
    page.goto(base+'/news/')
    held=[]
    page.route('**/records/finder105.json',lambda route:held.append(route))
    box.fill('손흥민 경기 기록')
    top.wait_for()
    box.press('Enter')
    for _ in range(80):
        if held:break
        page.wait_for_timeout(50)
    assert held and page.url==base+'/news/'
    held[0].fulfill(path=root/'records/finder105.json')
    page.wait_for_url(base+player)
    page.unroute('**/records/finder105.json')
    offline.add('/records/finder105.json')
    page.goto(base+'/my/')
    query('손흥민','/players/son-heung-min/')
    panel.locator('.retry62').wait_for()
    offline.clear()
    panel.locator('.retry62').click()
    query('손흥민 경기 기록',player)
    assert not errors,errors
    page.close()
    print('Search answers, aliases, privacy, filters, keyboard and recovery passed')

if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
        check(browser)
        browser.close()
