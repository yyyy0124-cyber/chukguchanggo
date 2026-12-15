"""Exercise the home page with individual scripts, styles and images unavailable."""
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
    held=[]
    block_art=True
    def route(r):
        u=urlsplit(r.request.url)
        if u.netloc!='cc.test':return r.abort()
        requests[u.path]+=1
        if block_art and (u.path.startswith("/assets/match24/") or u.path.endswith("/cover.webp")):return r.abort()
        if u.path=="/edition26.js" and not held:
            held.append(r)
            return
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
    def tab(name):
        p.locator('#main-navigation [data-nav="'+name+'"]:visible,#sg-bottomnav [data-nav="'+name+'"]:visible').first.click()
        p.wait_for_selector('[data-view="'+name+'"]:not([hidden])',state='attached')
    def hub(name):
        p.wait_for_selector('[data-view="'+name+'"] .hub26')
    market='/transfer/market33.js'
    style='/transfer/market33.css'
    offline.add(market)
    p.goto(base+'/')
    frame='#lead42 a.feature .match24-art'
    p.wait_for_selector(frame+'[data-failed]',state='attached')
    assert p.locator(frame+' .art-label').count()==0
    assert p.locator(frame+' img').is_hidden()
    assert p.locator('#lead42 a.feature').get_attribute('href')
    block_art=False
    p.evaluate("window.dispatchEvent(new Event('online'))")
    p.wait_for_selector(frame+' .art-label',state='attached')
    assert p.locator(frame+' img').evaluate('img=>img.naturalWidth>0')
    tab('intl')
    p.wait_for_selector('[data-view=intl] .load60')
    tab('domestic')
    held[0].fulfill(path=path_for('/edition26.js'))
    hub('domestic')
    tab('national')
    hub('national')
    tab('intl')
    hub('intl')
    switch=p.locator('[data-view=intl] .menu26 [data-filter="eng.1"]').first
    switch.click()
    assert requests['/edition26.js']==1 and not requests[market] and not requests[style]
    tab('transfer')
    retry='#transfer-news-section .retry60'
    p.wait_for_selector(retry)
    assert p.locator('#transfer-news-list').count()==1 and not p.locator('#market33').count()
    assert requests[market]==1
    for width in [320,375,768,1366]:
        p.set_viewport_size({'width':width,'height':812})
        box=p.locator(retry).bounding_box()
        assert box['x']>=0 and box['x']+box['width']<=width and box['height']>=44,box
    p.set_viewport_size({'width':375,'height':812})
    offline.clear()
    p.click(retry)
    p.wait_for_selector('#market33',state='attached')
    tab('intl')
    assert switch.get_attribute('aria-pressed')=='true'
    tab('transfer')
    assert p.locator('#market33').count()==1 and not p.locator('.load60').count()
    assert requests[market]==2 and requests[style]==1 and requests['/edition26.js']==1
    print('Cover fallback, slow menu switch, market isolation and manual retry passed')
    tab('home')
    offline.add('/magazine-rotation.js')
    p.click('#moreHome42 button:nth-child(2)')
    p.wait_for_selector('#sg-mag-sec .retry60')
    assert p.locator('#sg-mag-grid a').count()
    offline.clear()
    p.evaluate("window.dispatchEvent(new Event('online'))")
    p.wait_for_selector('#sg-mag-grid.mag-rotation',state='attached')
    assert requests['/magazine-rotation-data.js']==1 and requests['/magazine-rotation.js']==2
    offline.add(style)
    p.goto(base+'/?test=style#transfer')
    p.wait_for_selector(retry)
    tab('national')
    hub('national')
    offline.clear()
    tab('transfer')
    p.wait_for_selector('#market33',state='attached')
    assert not p.locator('.load60').count() and requests[market]==3
    assert not errors,errors
    print('Magazine recovery, failed stylesheet and tab re-entry passed')
    browser.close()
