"""Isolated reporting, navigation and resume checks. No data sent to analytics."""
import os,shutil
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from verify55 import root,path_for

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    page=browser.new_page(viewport={'width':375,'height':850},timezone_id='Asia/Seoul',service_workers='block')
    page.set_default_timeout(5000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)[:160]))
    base='https://cc.test'
    def route(r):
        u=urlsplit(r.request.url)
        if u.netloc!='cc.test':return r.abort()
        if u.path=='/mag/xg/':
            return r.fulfill(content_type='text/html; charset=utf-8',body='<!doctype html><title>기대 득점과 실제 득점의 차이를 읽는 방법 | 축구창고</title><script defer src="/recent.js"></script><main style="height:4400px">Article</main>')
        f=path_for(u.path)
        if f.is_dir():f=f/'index.html'
        if f.is_file() and f.is_relative_to(root):return r.fulfill(path=f)
        return r.fulfill(status=404,body='')
    page.route('**/*',route)
    def events():
        return page.evaluate("()=>window.dataLayer.filter(x=>x[0]==='event'&&x[1].startsWith('cc57_')).map(x=>x[1])")
    def capture(name):
        if os.getenv('CC_UI_PREVIEW'):
            page.screenshot(path=os.path.join(os.environ['CC_UI_PREVIEW'],name+'.png'))
    page.goto(base+'/mag/xg/')
    page.evaluate("scrollTo(0,1700)")
    page.wait_for_function("JSON.parse(localStorage.getItem('cc.recent.v1')).items[0].progress>0")
    page.goto(base+'/?utm_content=untrusted57')
    page.wait_for_selector('#continue57 a')
    assert page.locator('#continue57 a').get_attribute('href')=='/mag/xg/#continue-reading'
    assert events().count('cc57_open_home')==1,events()
    assert 'cc57_visit_first' in events(),events()
    page.locator('#continue57').scroll_into_view_if_needed()
    page.wait_for_function("window.dataLayer.some(x=>x[1]==='cc57_resume_show')")
    capture('resume57')
    for w in [320,375,768,1366]:
        page.set_viewport_size({'width':w,'height':850})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.click('#continue57 a')
    page.wait_for_url('**/mag/xg/#continue-reading')
    page.wait_for_function('scrollY>1000')
    page.goto(base+'/')
    assert not any(x.startswith('cc57_visit_') for x in events()),events()
    page.click('#continue57 button')
    assert not page.locator('#continue57').is_visible()
    assert page.evaluate("JSON.parse(localStorage.getItem('cc.recent.v1')).items.length===1")
    page.click('.more42')
    page.click('#directory65 a[href$="#intl"]')
    page.click('.more42')
    page.click('#directory65 a[href$="#intl"]')
    page.click('.more42')
    page.click('#directory65 a[href$="#domestic"]')
    names=events()
    for name in ['open_intl','next_home','next_intl','open_domestic','menu_domestic']:
        assert names.count('cc57_'+name)==1,(name,names)
    assert names.count('cc57_menu_intl')==2
    page.evaluate("window.dispatchEvent(new Event('pagehide'));window.dispatchEvent(new Event('pagehide'))")
    assert events().count('cc57_brief_domestic')==1,events()
    page.evaluate("""localStorage.setItem('cc.recent.v1',JSON.stringify({enabled:false,items:[]}))
      localStorage.setItem('cc.visitDay40','2026-01-01')""")
    page.goto(base+'/?utm_content=untrusted57')
    assert not page.locator('#continue57').is_visible()
    assert page.evaluate("localStorage.getItem('cc.visitDay40')===null")
    assert not any(x.startswith('cc57_visit_') for x in events())
    assert page.evaluate("""!JSON.stringify(window.dataLayer.filter(x=>x[0]==='event'&&x[1].startsWith('cc57_'))).includes('untrusted57')""")
    print('Home navigation, history opt-out and reading restore passed')
    page.evaluate('''localStorage.setItem("cc.recent.v1",JSON.stringify({enabled:true,items:[]}))
      localStorage.setItem("cc.visitDay40",new Date(Date.now()+32400000-86400000).toISOString().slice(0,10))''')
    page.goto(base+'/')
    assert events().count('cc57_visit_next_day')==1
    page.evaluate('''window.dispatchEvent(new Event('pageshow'))
      window.dispatchEvent(new Event('pageshow'))''')
    assert events().count('cc57_open_home')==1
    browser.close()
