"""Mobile in-app browser simulations, viewport changes and connection recovery."""
import os,shutil
from collections import Counter
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from verify55 import root,path_for

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    ctx=browser.new_context(user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 KAKAOTALK',is_mobile=True,has_touch=True,viewport={'width':375,'height':812},timezone_id='Asia/Seoul',service_workers='block')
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
    p.add_init_script("""Object.defineProperty(visualViewport,'height',{get(){return window.height68||innerHeight}})""")
    p.goto(base+'/')
    p.wait_for_selector('#sg-bottomnav a')
    def rotate(w,h,t,b,s):
        p.set_viewport_size({'width':w,'height':h})
        p.evaluate("""([t,b,s])=>{
          for(const [k,v] of Object.entries({top:t,bottom:b,left:s,right:s}))
            document.documentElement.style.setProperty('--safe68-'+k,v+'px')
          window.dispatchEvent(new Event('resize'))
        }""",[t,b,s])
        p.wait_for_function("""([t,b,s])=>{
          const nav=document.querySelector('#main-navigation .cc-scroll')
          return document.documentElement.scrollWidth<=innerWidth && nav.scrollWidth<=nav.clientWidth+1 &&
            ['.logo','#gsearch','.more42','#sg-bottomnav a:first-child','#sg-bottomnav a:last-of-type','#sg-bottomnav button.quick138'].every(k=>{
              const r=document.querySelector(k).getBoundingClientRect()
              if(innerWidth>760&&k.startsWith("#sg-bottomnav"))return r.width===0
              return r.width>0&&r.top>=t-1&&r.left>=s-1&&r.right<=innerWidth-s+1&&r.bottom<=innerHeight-b+1
            })
        }""",arg=[t,b,s])
    for w,h,t,b,s in [(844,390,0,21,47),(667,320,0,21,36),(932,430,0,21,59),(390,844,47,34,0)]:
        rotate(w,h,t,b,s)
        p.tap('.more42')
        box=p.locator('#directory65[open]').bounding_box()
        assert box['x']>=s and box['x']+box['width']<=w-s+1,box
        assert box['y']>=t and box['y']+box['height']<=h-b+1,box
        p.keyboard.press('Escape')
    p.fill('#gsearch','EPL')
    p.wait_for_selector('.results62 a')
    p.evaluate("window.height68=320;visualViewport.dispatchEvent(new Event('resize'))")
    p.wait_for_function("document.querySelector('#gs-out').getBoundingClientRect().bottom<=320")
    assert p.locator('#sg-bottomnav').is_hidden()
    p.wait_for_selector('.results62 a')
    p.evaluate("window.height68=0;visualViewport.dispatchEvent(new Event('resize'))")
    rotate(667,320,0,21,36)
    p.wait_for_selector('.results62 a')
    p.wait_for_function("""document.querySelector('#gs-out').getBoundingClientRect().bottom
        <=document.querySelector('#sg-bottomnav').getBoundingClientRect().top""")
    p.keyboard.press('Escape')
    p.set_viewport_size({'width':390,'height':844})
    print('Safe areas and keyboard passed')
    held=[]
    pool='**/players/atlas/pool.json*'
    p.route(pool,lambda r:held.append(r))
    p.goto(base+'/players/atlas/')
    p.wait_for_selector('#list34[aria-busy=true] a[href="/players/lee-kang-in/"] b')
    count=requests['/players/overseas.json']
    p.fill('#atlas34 input','이호재')
    korean=p.locator('#atlas34 nav button').nth(1)
    korean.tap()
    held[0].abort()
    p.unroute(pool)
    p.wait_for_selector('.retry68:enabled')
    assert p.locator('#list34 a').all_text_contents()==['이호재']
    p.tap('.retry68')
    p.wait_for_selector('#list34 a[href="/players/atlas/1232390/"] b')
    assert p.input_value('#atlas34 input')=='이호재' and korean.get_attribute('aria-pressed')=='true'
    assert count==requests['/players/overseas.json']
    offline.add('/players/overseas.json')
    p.goto(base+'/players/atlas/')
    p.wait_for_selector('.retry68:enabled')
    p.fill('#atlas34 input','이강인')
    assert p.locator('#list34 a').all_text_contents()==['이강인']
    p.goto(base+'/players/schedule/?view=results&player=lee-kang-in')
    p.wait_for_selector('#fx-error')
    p.wait_for_selector('.retry68:enabled')
    offline.clear()
    online="window.dispatchEvent(new Event('online'))"
    p.evaluate(online)
    p.wait_for_selector('#fx-error',state='hidden')
    p.wait_for_selector('#fixture-catalogue .fx-game')
    assert p.input_value('#fx-pick')=='lee-kang-in'
    offline.add('/discovery-index.json')
    p.goto(base+'/my/')
    p.fill('#gsearch','맨유')
    p.wait_for_selector('#gs-out .retry62')
    offline.clear()
    p.evaluate(online)
    p.wait_for_selector('#gs-out .discovery-result a[href="/teams/man-utd/"]')
    assert p.input_value('#gsearch')=='맨유'
    offline.update(['/news/feed34.json','/players/overseas.json'])
    p.goto(base+'/news/')
    p.wait_for_selector('#retry55:enabled')
    p.tap('#feed34 [data-type=korean]')
    offline.clear()
    p.evaluate(online)
    p.wait_for_selector('#recent-items[aria-busy=false] li')
    assert p.locator('#feed34 [data-type=korean]').get_attribute('aria-pressed')=='true'
    ctx.close()
    print('Partial data, retry and online recovery passed')
    android=browser.new_context(is_mobile=True,has_touch=True,viewport={'width':360,'height':740},
        user_agent='Mozilla/5.0 (Linux; Android 13; Mobile; wv) AppleWebKit/537.36 Version/4.0 Chrome/120.0.0.0 Mobile Safari/537.36 Instagram',
        service_workers='block',timezone_id='Asia/Seoul')
    android.route('**/*',route)
    android.on('page',monitor)
    p=android.new_page()
    p.set_default_timeout(8000)
    p.add_init_script('delete HTMLDialogElement.prototype.showModal;delete AbortSignal.timeout')
    p.goto(base+'/my/')
    p.tap('.more42')
    p.wait_for_selector('.veil68 #directory65[open]')
    p.keyboard.press('Escape')
    assert p.locator('.more42').evaluate('b=>document.activeElement===b')
    p.tap('.more42')
    p.tap('.menu42 .short42 a[href="/live/"]')
    p.wait_for_function("window.ccLineups?.records()._meta")
    assert p.evaluate("typeof AbortSignal.timeout==='function'")
    assert not errors,errors
    print('Embedded browser feature fallbacks passed')
    browser.close()
