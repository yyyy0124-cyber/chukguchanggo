"""Test shared search against local pages, including recovery and keyboard use."""
import os,shutil
from collections import Counter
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
    p.goto(base+'/')
    box=p.locator('#gsearch')
    out=p.locator('#gs-out')
    links=out.locator('.discovery-result a')
    def query(q):
        box.fill(q)
        links.first.wait_for()
        return links.evaluate_all('aa=>aa.map(a=>a.getAttribute("href"))')
    for term,url in [
        ('ㅅㅎㅁ','/players/son-heung-min/'),('ㅇㄱㅇ','/players/lee-kang-in/'),
        ('ㅁㅇ','/teams/man-utd/'),('아스널','/teams/arsenal/'),
        ('맨시티','/teams/man-city/'),('Heung-Min Son','/players/son-heung-min/'),
        ('손 흥민 중계','/players/schedule/?player=son-heung-min')]:
        assert query(term)[0]==url,term
    assert all(x.startswith(('/mag/','/news/')) for x in query('이강인 기사'))
    assert all(x.startswith('/tools/') for x in query('계산기'))
    tool=out.locator('[data-search-save]').first
    tool.click()
    assert tool.get_attribute('aria-pressed')=='true'
    tool.click()
    assert tool.get_attribute('aria-pressed')=='false'
    query('이강인')
    out.locator('[data-scope=story]').click()
    assert all(u.startswith(('/mag/','/news/')) for u in links.evaluate_all('aa=>aa.map(a=>a.pathname)'))
    query('EPL')
    out.locator('[data-scope=club]').click()
    assert links.count()==8
    while out.locator('.more62').count():
        before=links.count()
        out.locator('.more62').click()
        assert links.count()>before
        assert links.nth(before).evaluate('a=>a===document.activeElement')
    urls=links.evaluate_all('aa=>aa.map(a=>a.pathname)')
    assert len(set(urls))==len(urls)>8 and all(u.startswith('/teams/') for u in urls)
    assert '/teams/man-utd/' in urls and '/teams/arsenal/' in urls
    assert requests['/discovery-index.json']==1
    print('Initials, aliases, schedules, articles, tool saving and pagination passed')
    for w in [320,375,390,600,768,1366]:
        p.set_viewport_size({'width':w,'height':820})
        p.evaluate("w=>document.documentElement.dataset.theme=w===375||w===768?'dark':'light'",w)
        query('일정')
        rect=out.bounding_box()
        assert rect['x']>=0 and rect['x']+rect['width']<=w,(w,rect)
        assert out.evaluate('el=>el.scrollWidth<=el.clientWidth')
        assert out.locator('.filters62 button').evaluate_all('bb=>bb.every(b=>b.offsetHeight>=44)')
    box.fill('없는검색어XYZ')
    assert out.get_by_role('status').is_visible()
    query('이강인')
    box.press('ArrowDown')
    assert links.first.evaluate('a=>a===document.activeElement')
    p.keyboard.press('Escape')
    assert out.is_hidden() and box.evaluate('b=>b===document.activeElement')
    p.evaluate("""localStorage.setItem('cc.recent.v1',JSON.stringify({enabled:false,items:[]}))""")
    p.goto(base+'/my/')
    offline.add('/discovery-index.json')
    box.fill('맨유')
    out.locator('.retry62').wait_for()
    offline.clear()
    out.locator('.retry62').click()
    links.first.wait_for()
    assert links.first.get_attribute('href')=='/teams/man-utd/'
    p.evaluate("document.addEventListener('click',e=>e.preventDefault(),{once:true})")
    box.press('Enter')
    assert p.evaluate("localStorage.getItem('cc.searchRecent.v1')") is None
    assert not errors,errors
    print('Responsive results, keyboard, disabled history and failed index recovery passed')
    browser.close()
