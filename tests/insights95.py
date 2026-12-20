"""Search, reporting and in-article placement with all external requests blocked."""
import os, shutil
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from verify55 import root, path_for

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    page=browser.new_page(viewport={'width':390,'height':844},timezone_id='Asia/Seoul',service_workers='block')
    page.set_default_timeout(10000)
    base='https://cc.test'
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    offline=set()
    def route(r):
        u=urlsplit(r.request.url)
        if u.netloc!='cc.test' or u.path in offline:return r.abort()
        f=path_for(u.path)
        if f.is_dir():f=f/'index.html'
        if f.is_file() and f.is_relative_to(root):return r.fulfill(path=f)
        return r.fulfill(status=404,body='')
    page.route('**/*',route)
    def events():
        return page.evaluate("()=>Array.from(window.dataLayer||[]).filter(x=>x[0]==='event'&&/^(cc95_|search_)/.test(x[1])).map(x=>[x[1],x[2]])")
    def names():
        return [x[0] for x in events()]
    def capture(name,selector):
        if os.getenv('CC_UI_PREVIEW'):
            page.locator(selector).screenshot(path=os.path.join(os.environ['CC_UI_PREVIEW'],name+'.png'))
    page.goto(base+'/watch/?ref=hidden95',referer='https://search.naver.com/search.naver?query=hidden95')
    assert 'cc95_entry_naver' in names() and 'cc95_view_watch' in names(),events()
    assert 'hidden95' not in str(events())
    page.goto(base+'/?test=hidden95')
    box=page.locator('#gsearch')
    box.fill('xqz95중계hidden95')
    link=page.locator('#gs-out a[href="/watch/"]')
    link.wait_for()
    capture('search95','#gs-out')
    page.wait_for_function("window.dataLayer.some(x=>x[1]==='cc95_miss_broadcast')")
    page.evaluate("document.addEventListener('click',e=>e.preventDefault(),true)")
    link.click()
    assert names().count('cc95_miss_broadcast')==1 and 'cc95_recover' in names(),events()
    assert 'hidden95' not in str(events()),events()
    box.fill('맨유')
    page.locator('#gs-out .discovery-result a').first.click()
    page.wait_for_timeout(840)
    assert names().count('cc95_hit')==names().count('cc95_pick')==1,events()
    box.fill('xxx95qzzz')
    box.press('Escape')
    page.wait_for_timeout(840)
    assert 'cc95_miss_other' not in names()
    before=events()
    page.evaluate("Object.defineProperty(navigator,'globalPrivacyControl',{value:true})")
    box.fill('xqz95중계hidden95')
    link.click()
    assert events()==before
    offline.add('/teams/data41/kor.1.json')
    page.goto(base+'/my/')
    box.fill('xqz95중계hidden95')
    page.locator('#gs-out button.retry62').wait_for()
    page.wait_for_timeout(840)
    assert 'cc95_miss_broadcast' not in names()
    offline.clear()
    print('Finder recovery, immediate click, privacy, referrer, close and partial data passed',flush=True)
    article='/news/2026-12-16/'
    page.goto(base+article)
    assert not page.locator('.articleAd43').count()
    script=(root/'news/match28.js').read_text(encoding='utf8').replace("const slot=''","const slot='1234567890'")
    page.evaluate("""()=>{
        const article=document.querySelector('main>article')
        window.adsbygoogle=[]
        window.IntersectionObserver=class {
          constructor(cb){this.cb=cb}
          observe(el){window.reach95=()=>this.cb([{isIntersecting:true}])}
          disconnect(){}
        }
        article.innerHTML='<h1>기사</h1><p>짧은 글</p><h2>첫 문단</h2><p>마지막</p>'
    }""")
    page.add_script_tag(content=script)
    assert not page.locator('.articleAd43').count()
    page.evaluate("""()=>{document.querySelector('main>article').innerHTML='<h1>기사</h1><p>'+'가'.repeat(260)+'</p><h2>중간</h2><p>'+'가'.repeat(260)+'</p>'}""")
    page.add_script_tag(content=script)
    assert not page.locator('.articleAd43').count()
    page.evaluate("""()=>{document.querySelector('main>article').innerHTML='<h1>기사</h1><p>'+'가'.repeat(420)+'<a href="/">바로가기</a></p><h2>중간</h2><p>'+'가'.repeat(400)+'</p>'}""")
    page.add_script_tag(content=script)
    assert not page.locator('.articleAd43').count()
    page.evaluate("""()=>{document.querySelector('main>article').innerHTML='<h1>기사</h1>'+[420,90,380,110].map((n,i)=>'<h2>제목'+i+'</h2><p>'+'가'.repeat(n)+'</p>').join('')}""")
    page.add_script_tag(content=script)
    page.add_script_tag(content=script)
    assert page.locator('.articleAd43').count()==1 and page.inner_text('.articleAd43 + h2')=='제목2'
    assert page.evaluate('adsbygoogle.length')==0
    page.evaluate('reach95()')
    assert page.evaluate('adsbygoogle.length')==1
    assert not errors,errors
    print('Empty slot, short article, midpoint, duplicate guard and deferred request passed')
    for private in [False,True]:
        if private:page.add_init_script("Object.defineProperty(navigator,'doNotTrack',{value:'1'})")
        for path in ['/privacy.html','/player-photos/']:
            page.goto(base+path+'?ref=hidden95',referer=base+'/live/?test=hidden95')
            config=page.evaluate("()=>Array.from(window.dataLayer||[]).filter(x=>x[0]==='config').map(x=>x[2])")
            assert len(config)==int(not private) and 'hidden95' not in str(config),config
            assert page.locator('script[src*="googletagmanager.com"]').count()==int(not private)
    assert not errors,errors
    print('Information page analytics with and without Do Not Track passed')
    browser.close()
