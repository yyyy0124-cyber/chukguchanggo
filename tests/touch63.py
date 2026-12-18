"""Mobile navigation and touch regression checks with a touch-enabled browser."""
import os,shutil
from collections import Counter
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from verify55 import root,path_for

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    ctx=browser.new_context(is_mobile=True,has_touch=True,viewport={'width':375,'height':812},timezone_id='Asia/Seoul',service_workers='block')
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
    def visit(path):
        p.goto(base+path)
        p.wait_for_selector('#sg-bottomnav a')
        p.wait_for_selector('#main-navigation .more42')
    def layout(width,height=700):
        p.set_viewport_size({'width':width,'height':height})
        p.wait_for_timeout(90)
        issues=p.evaluate("""()=>{
            const rect=s=>document.querySelector(s).getBoundingClientRect()
            const nav=rect('#main-navigation'),footer=rect('#sg-bottomnav'),issues=[]
            if(document.documentElement.scrollWidth>innerWidth)issues.push('overflow')
            if(scrollY===0&&rect('#gsearch').left<nav.right-1)issues.push('search overlap')
            if(footer.bottom>innerHeight+1||footer.height<44)issues.push('bottom bar')
            const targets='#sg-bottomnav a,#main-navigation .more42,#cc-head :is(#cfg-btn,#settings-toggle),.menu42[open] :is(a,button),#slide42 button,.dots38 button,#my-home .my-bar button,.switch42 button,.day38 .bar38 button,.cc-related a,.filters34 button,.switch39 button,.tools39 button,.fx-controls button,#topics50 button'
            for(const b of document.querySelectorAll(targets)){
                const r=b.getBoundingClientRect()
                if(!r.height)continue
                if(r.width<43.9||r.height<43.9)issues.push([b.innerText,r.width,r.height])
                if(b.closest('#sg-bottomnav')&&!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))issues.push('blocked '+b.innerText)
            }
            return issues
        }""")
        assert not issues,(p.url,width,issues)
    visit('/')
    p.wait_for_selector('#focus24 .person42')
    for w in [320,375,390,600,760]:layout(w)
    layout(320)
    p.tap('#sg-bottomnav [data-nav=matches]')
    p.wait_for_function("document.activeElement.id==='match-centre'")
    p.wait_for_timeout(180)
    assert p.evaluate("""()=>{
        const top=document.querySelector('#match-centre').getBoundingClientRect().top
        return top>=document.querySelector('#main-navigation').getBoundingClientRect().bottom&&top<=95
    }""")
    assert p.locator('#sg-bottomnav [data-nav=matches]').get_attribute('aria-current')=='page'
    layout(700,340)
    p.tap('.more42')
    p.wait_for_selector('dialog.menu42[open]')
    p.locator('.menu42 .short42 a').last.scroll_into_view_if_needed()
    assert p.locator(".menu42 button").evaluate("el=>{const r=el.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight}")
    p.tap('.menu42 button')
    p.tap('.more42')
    assert p.locator('.menu42').evaluate('el=>el.scrollTop===0')
    p.keyboard.press('Escape')
    assert p.locator('.menu42').is_hidden()
    print('Home controls, schedule anchor, landscape menu and Escape passed')
    layout(375)
    visit('/news/')
    p.tap('#feed34 [data-type=korean]')
    p.evaluate("window.keep63=true;scrollTo({top:document.body.scrollHeight,behavior:'instant'})")
    current=p.locator('#sg-bottomnav a[data-return63]')
    current.wait_for()
    assert current.get_attribute('data-nav')=='news'
    current.tap()
    p.wait_for_function('scrollY===0')
    assert p.evaluate('window.keep63') and p.locator('#feed34 [data-type=korean]').get_attribute('aria-pressed')=='true'
    assert not current.count()
    p.tap('#sg-bottomnav [data-nav=players]')
    p.wait_for_url(base+'/players/korean/')
    for w in [320,390,600]:
        layout(w)
        assert p.locator('.cc-related').first.evaluate('n=>n.scrollWidth<=n.clientWidth+1')
    for path in ['/tools/','/live/','/players/schedule/','/my/']:
        visit(path)
        layout(320)
        layout(390)
        if path=='/players/schedule/':
            p.evaluate("scrollTo({top:document.body.scrollHeight,behavior:'instant'})")
            p.tap('#sg-bottomnav [data-nav=players]')
            p.wait_for_url(base+'/players/korean/')
    p.set_viewport_size({'width':1366,'height':812})
    assert p.locator('#sg-bottomnav').is_hidden()
    assert not errors,errors
    print('Return to top, preserved news filter, subpage routes and mobile menus passed')
    browser.close()
