"""Check both sets of primary links, menu destinations, and route changes."""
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
    def layout(w):
        p.set_viewport_size({'width':w,'height':812})
        p.wait_for_selector('#main-navigation .more42')
        info=p.evaluate("""()=>{
            const nav=document.querySelector('#main-navigation .cc-scroll')
            const top=[...nav.querySelectorAll('a[data-nav]')].filter(a=>a.offsetWidth)
            const bottom=[...document.querySelectorAll('#sg-bottomnav a')].filter(a=>a.offsetWidth)
            const all=top.concat(bottom)
            const bad=all.filter(a=>a.scrollWidth>a.clientWidth+1||a.offsetHeight<44)
            return [top.length,bottom.length,new Set(all.map(a=>a.href)).size,
                bad.map(a=>a.innerText),nav.scrollWidth<=nav.clientWidth+1,
                document.documentElement.scrollWidth<=innerWidth]
        }""")
        assert info==([0,5] if w<=760 else [5,0])+[5,[],True,True],(p.url,w,info)
    def directory(current):
        p.click('.more42')
        p.wait_for_selector('#directory65[open]')
        assert p.locator('#directory65 [aria-current]').all_inner_texts()==[current]
        urls=p.locator('#directory65 a').evaluate_all('aa=>aa.map(a=>a.href)')
        assert len(urls)==len(set(urls))==24
        assert all(base+path in urls for path in ['/watch/','/videos/','/briefing/','/competitions/'])
        assert all(x.startswith(base+'/') and (path_for(urlsplit(x).path)/'index.html').is_file() for x in urls)
        assert p.locator('#directory65').evaluate("""el=>el.scrollWidth<=el.clientWidth+1&&
            [...el.querySelectorAll('a')].every(a=>a.offsetHeight>=44&&a.scrollWidth<=a.clientWidth+1)""")
    p.goto(base+'/')
    for w in [320,375,760,761,768,1001,1366]:
        layout(w)
        directory('홈')
        p.keyboard.press('Escape')
        assert p.locator('.menu42').is_hidden()
        assert p.evaluate("document.activeElement.matches('.more42')")
    layout(375)
    directory('홈')
    p.click('#directory65 a[href$="#intl"]')
    p.wait_for_selector('[data-view=intl]:not([hidden])',state='attached')
    directory('해외축구')
    p.click('#directory65 a[href$="#matches"]')
    p.wait_for_function("document.activeElement.id==='match-centre'")
    directory('일정·순위')
    p.click('#directory65 a[href="/players/schedule/"]')
    p.wait_for_url(base+'/players/schedule/')
    layout(320)
    assert p.locator('main .cc-related a[href="/players/compare/"]').count()==1
    assert not p.locator('main .mr-hub').count()
    directory('해외파 일정')
    p.click('#directory65 a[href="/transfer/"]')
    p.wait_for_selector('#market33 .mtitle33')
    assert p.locator('main a[href="/teams/"]').count()==1
    layout(1366)
    directory('이적 검색')
    p.click('#directory65 a[href="/my/"]')
    p.wait_for_url(base+'/my/')
    directory('내 일정')
    p.click('#directory65 a[href="/?favorites=1"]')
    p.wait_for_url(base+'/?favorites=1')
    directory('관심 목록')
    p.click('#directory65 a[href$="#intl"]')
    p.wait_for_selector('[data-view=intl]:not([hidden])',state='attached')
    directory('해외축구')
    assert not errors,errors
    browser.close()
print('65: primary navigation, directory links, keyboard focus and subpage shortcuts passed')
