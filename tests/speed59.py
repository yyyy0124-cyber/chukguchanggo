"""Verify the first screen budget, deferred UI, shared requests and local diagnostics."""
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
    p.wait_for_selector('#focus24 .person42')
    p.wait_for_selector('#lead42 .feature img')
    assert p.locator('#lead42').count()==1
    assert p.locator('#speed59-run').count()==0
    assert p.evaluate("sessionStorage.getItem('cc.homeSpeed59')") is None
    assert not errors,errors
    lazy=['/transfer/market33.js','/edition26.js','/magazine-rotation.js','/home-imagery.js']
    assert not any(requests[x] for x in lazy+['/community.css','/board-categories.js','/community-security-config.js'])
    assert sum(n for path,n in requests.items() if path.endswith('.js'))<=41
    assert sum(n for path,n in requests.items() if path.endswith('.css'))<=22
    for i in [2,1]:
        p.click('#slide42 button:last-child' if i==2 else '#slide42 button:first-of-type')
        p.wait_for_function('i=>document.querySelectorAll("#lead42 .press a")[i-1].getAttribute("aria-hidden")==="false"',arg=i)
    p.click('#games42 button:nth-child(4)')
    p.wait_for_selector('#hub47 select')
    p.evaluate('()=>ccFan51.calendar().then(()=>true)')
    assert requests['/teams/data41/season47/calendar.json']==1
    p.click('#games42 button:nth-child(2)')
    p.wait_for_selector('#league-choices img[src]')
    p.click('#moreHome42 button:nth-child(2)')
    p.wait_for_selector('#sg-mag-grid.mag-rotation',state='attached')
    p.click('#moreHome42 button:nth-child(3)')
    p.wait_for_selector('#sg-tools-grid img[src*="editorial-v1"]',state='attached')
    p.click('#moreHome42 button:nth-child(2)')
    for name in ['intl','domestic','national','transfer','home','intl']:
        p.locator('#main-navigation [data-nav="'+name+'"]:visible,#sg-bottomnav [data-nav="'+name+'"]:visible').first.click()
        p.wait_for_selector('[data-view="'+name+'"]:not([hidden])',state='attached')
        if name!='home':
            p.wait_for_selector('[data-view="'+name+'"] .hub26',state='attached')
    assert p.locator('#market33').count()==1
    for x in lazy+['/discovery-index.json','/players/overseas.json','/pulse/cups.json']:
        assert requests[x]==1,(x,requests[x])
    assert not errors,errors
    offline.add('/transfer/market33.js')
    with p.expect_event('requestfailed',predicate=lambda r:urlsplit(r.url).path=='/transfer/market33.js'):
        p.goto(base+'/?cold=1#transfer')
    p.wait_for_function("document.querySelector('[data-view=transfer]').hidden===false")
    p.wait_for_function("document.querySelector('script[src*=\"market33.js\"]')===null")
    offline.clear()
    p.evaluate("window.dispatchEvent(new Event('online'))")
    p.wait_for_selector('#market33',state='attached')
    assert p.locator('#market33').count()==1
    print('Initial budget, carousel, on-demand sections, shared calendar, deep link and recovery passed')
    p.goto(base+'/ops/#speed59')
    with ctx.expect_page() as opened:
        p.click('.run59')
    sample=opened.value
    sample.wait_for_selector('#speed59-run')
    sample.get_by_text('결과 보기',exact=True).click()
    sample.wait_for_selector('#sample59:not([hidden])')
    assert len(sample.locator('#timing59 b').all_text_contents())==4
    assert 'JSON' in sample.inner_text('#counts59')
    assert p.locator('#sample59').is_hidden()
    for w in [320,375,768,1366]:
        sample.set_viewport_size({'width':w,'height':812})
        sample.locator('#speed59').evaluate('el=>el.scrollIntoView()')
        assert sample.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
        if os.getenv('CC_UI_PREVIEW') and w in (375,1366):
            sample.screenshot(path=os.path.join(os.environ['CC_UI_PREVIEW'],'speed'+str(w)+'.png'))
    sample.click('#erase59')
    assert sample.locator('#sample59').is_hidden()
    assert sample.evaluate("sessionStorage.getItem('cc.homeSpeed59')") is None
    assert not errors,errors
    print('Speed panel, tab isolation and result deletion passed')
    browser.close()
