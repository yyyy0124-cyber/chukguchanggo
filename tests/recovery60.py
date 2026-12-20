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
        p.click('.more42')
        p.click('#directory65 a[href$="#'+name+'"]')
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
    assert p.locator('#transfer-news-list').count()==1
    tab('national')
    hub('national')
    offline.clear()
    tab('transfer')
    p.wait_for_selector('#market33',state='attached')
    assert not p.locator('.load60').count() and requests[market]==3
    assert not errors,errors
    print('Magazine recovery, failed stylesheet and tab re-entry passed')
    # A generic white masthead rule once made the unlinked names white on white.
    for path in ['/#transfer','/transfer/']:
        p.goto(base+path)
        p.wait_for_selector('#market33 .dealName33')
        for theme in ['light','dark']:
            p.evaluate('t=>document.documentElement.dataset.theme=t',theme)
            for width in [320,390,1366]:
                p.set_viewport_size({'width':width,'height':812})
                for mode in ['구단 발표','협상 보도','이적설']:
                    p.locator('#market33 [data-mode="'+mode+'"]').click()
                    cards=p.locator('#market33 article')
                    if mode=='구단 발표':assert cards.count()
                    bad=cards.evaluate_all("""cards=>{
                      function luminance(col){
                        const [r,g,b]=col.match(/[0-9.]+/g).map(n=>n/255).map(n=>n<=0.04045?n/12.92:((n+0.055)/1.055)**2.4)
                        return .2126*r+.7152*g+.0722*b
                      }
                      return cards.filter(card=>{
                        const name=card.querySelector('.dealName33 a,.dealName33:not(:has(a))')
                        if(!name?.innerText.trim()||!name.getClientRects().length)return true
                        const bg=luminance(getComputedStyle(card).backgroundColor)
                        const fg=luminance(getComputedStyle(name).color)
                        return (Math.max(bg,fg)+.05)/(Math.min(bg,fg)+.05)<4.5||
                          card.scrollWidth>card.clientWidth+1||card.getBoundingClientRect().right>innerWidth+1
                      }).map(c=>c.innerText.slice(0,35))
                    }""")
                    assert not bad,(path,theme,width,mode,bad)
        p.locator('#market33 [data-mode="구단 발표"]').click()
        first=p.locator('#market33 article').first
        first.locator('summary').click()
        assert first.locator('.track41').is_visible()
        assert first.locator('.dealFoot33>a').get_attribute('href').startswith('https://')
    assert not errors,errors
    print('Transfer player name contrast, responsive cards and evidence passed')
    browser.close()
