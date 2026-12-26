"""Local fixture guide, real notification controls and tab locking. No external requests."""
import json,os,shutil
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from verify55 import path_for,root

html="""<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="/site-frame.css">
<link rel="stylesheet" href="/pulse/focus93.css">
<body class="cc-site"><script>window.ccDay={snapshot:()=>new Map()}</script>
<script src="/pulse/alerts93.js"></script>
<script src="/pulse/notify93.js"></script>"""
at='2030-03-15T20:00'
t='2030-03-15T18:30'
pair='서울 vs 수원'
snapshot={'players':{'test-name':'1'},'teams':{'1':['서울','seoul'],'2':['수원','suwon']},
          'events':{'123':[at,'1','2','league','',pair,'/match/?game=123']}}
fixture=[at,'guide','spotv','https://my-team-calendar.com/fixture',t,pair]
state={'matches':{'123':fixture}}
failures=[]
cached=False

def route(r):
    u=urlsplit(r.request.url)
    if u.netloc!='cc.test':
        failures.append(u.netloc)
        return r.abort()
    if u.path=='/empty':
        return r.fulfill(content_type='text/html',body=html+'<main id="hub39"></main><script src="/pulse/broadcast.js"></script>')
    if u.path in ('/','/profile'):
        return r.fulfill(content_type='text/html',body=html+('<script src="/pulse/broadcast.js"></script>' if u.path=='/' else ''))
    if u.path.endswith('/subscriptions/index.json'):return r.fulfill(json=snapshot)
    if u.path=='/watch/listings.json':
        return r.fulfill(json=state,headers={'X-CC-Saved':'1'} if cached else {})
    f=path_for(u.path)
    if f.is_relative_to(root) and f.is_file():return r.fulfill(path=f)
    return r.abort()

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    ctx=browser.new_context(service_workers='block',timezone_id='Asia/Seoul')
    ctx.route('**/*',route)
    ctx.add_init_script("""window.permissionRequests=0
    if(window.Notification)Notification.requestPermission=()=>{permissionRequests++;return Promise.resolve("denied")}""")
    pages=[ctx.new_page(),ctx.new_page()]
    for i,p in enumerate(pages):
        p.set_default_timeout(12000)
        p.on('pageerror',lambda e:failures.append(str(e)))
        p.clock.set_fixed_time(t+':00+09:00')
        p.goto('https://cc.test/'+('profile' if i==0 else ''))
        p.evaluate("""()=>{
          window.notices=[]
          new MutationObserver(batch=>{
            for(const record of batch)for(const node of record.addedNodes){
              const a=record.target.matches('.tvChanges126')&&node.querySelector?.('a')
              if(a)notices.push([a.textContent,a.getAttribute('href')])
            }
          }).observe(document.body,{childList:true,subtree:true})
        }""")
    p=pages[0]
    def load(both=True):
        for tab in pages if both else pages[1:]:
            tab.evaluate('async data=>{await ccBroadcast.load(data)}',snapshot)
    def notices():
        return [item for tab in pages for item in tab.evaluate('notices')]
    def check_setting():
        return p.get_by_label('중계 확정·변경',exact=False)
    def edit_match():
        p.evaluate("t=>ccNotify93.open('123',{t,names:['서울','수원']})",at)
    def save():
        p.locator('.actions93 button').last.click()
        p.locator('.notify93').wait_for(state='hidden')

    load(False)
    assert not notices() and not p.evaluate("localStorage.getItem('cc.broadcast152')")
    # Starting from a profile needs a guide only after the visitor elects to receive updates.
    p.evaluate("ccNotify93.openPlayer('test-name','홍길동')")
    assert not check_setting().is_checked()
    assert not p.evaluate("window.ccBroadcast||localStorage.getItem('cc.events93')")
    for box in p.locator('.choices93 input').all():
        if box.is_checked():box.uncheck()
    check_setting().check()
    for w in (320,390,1440):
        p.set_viewport_size({'width':w,'height':850})
        assert p.locator('.notify93').evaluate("""d=>{
            const b=d.getBoundingClientRect()
            return b.left>=0&&b.right<=innerWidth+1&&d.scrollWidth<=d.clientWidth+1
        }""")
        if os.getenv('ALERT_SHOTS'):
            p.locator('.notify93').screenshot(path=Path(os.getenv('ALERT_SHOTS'))/('alert'+str(w)+'.png'))
    save()
    p.wait_for_function("JSON.parse(localStorage.getItem('cc.broadcast152'))?.['123']")
    assert p.evaluate('ccNotify93.settings().prefs.kinds.length===0')
    assert not notices()
    edit_match()
    assert check_setting().is_checked()
    save()
    fixture[1:4]=['official','spotv','https://www.spotvnow.co.kr/football/schedule']
    fixture.append('paid')
    cached=True
    load()
    assert not notices()
    cached=False
    load()
    load()
    [(text,href)]=notices()
    assert 'SPOTV NOW' in text and '중계 확정' in text
    assert href=='/watch/?date=2030-03-15#tv-event-123'
    # A separate direct watch takes precedence. Removing it does not replay this change.
    toggle="""()=>ccBroadcast.toggleWatch({id:'123',t:'2030-03-15T20:00',pair:'서울 vs 수원',info:ccBroadcast.current.guide.get('123')})"""
    assert p.evaluate(toggle)
    fixture[-1]='free'
    load()
    assert len(notices())==2
    assert p.evaluate(toggle)
    load()
    assert len(notices())==2
    # A hidden tab must not consume a change and leave the reader unaware.
    second=pages[1]
    second.evaluate("Object.defineProperty(document,'hidden',{configurable:true,value:true})")
    fixture[-1]='paid'
    load(False)
    assert len(notices())==2
    second.evaluate("""async()=>{
      delete document.hidden
      document.dispatchEvent(new Event('visibilitychange'))
      await navigator.locks.request('cc-tvChanges126',()=>{})
    }""")
    assert len(notices())==3
    load()
    assert len(notices())==3
    # An empty filtered board should still look up a subscribed match.
    empty=ctx.new_page()
    empty.set_default_timeout(12000)
    empty.clock.set_fixed_time(t+':00+09:00')
    reads=[]
    empty.on('request',lambda r:reads.append(urlsplit(r.url).path))
    empty.goto('https://cc.test/empty')
    empty.wait_for_function("!!window.ccBroadcast.current?.guide.get('123')")
    assert reads.count('/watch/listings.json')==1 and not empty.locator('a.tile38').count()
    edit_match()
    check_setting().uncheck()
    p.get_by_label('선발 명단 발표',exact=True).check()
    save()
    fixture[-1]='free'
    load()
    assert len(notices())==3
    assert not p.evaluate("localStorage.getItem('cc.broadcast152')")
    reads.clear()
    empty.reload(wait_until='networkidle')
    assert '/watch/listings.json' not in reads
    assert all(not tab.evaluate('permissionRequests') for tab in pages+[empty])
    assert not failures,failures
    browser.close()
    print('Broadcast-only consent, late guide load, two tabs, direct watch overlap, cached listing and opt-out passed')
