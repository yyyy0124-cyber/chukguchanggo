"""Verify competition shortcuts, pinning, compact mode, saved state and shared listings."""
from collections import Counter
from pathlib import Path
import os, shutil, json
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from verify55 import path_for, root

requests=Counter()
def serve(r):
    u=urlsplit(r.request.url)
    if u.netloc!='cc.test':return r.abort()
    requests[u.path]+=1
    f=path_for(u.path)
    if u.path=='/teams/data41/season47/calendar.json':
        cal=json.loads(f.read_text(encoding='utf8'))
        for book in cal.values():book['games']=[]
        for i,code in enumerate(['47','54','87','55','53','9080','42','73','130']):
            book=cal[code]
            book['games'].append(['2031-11-30T%02d:00'%(12+i),*list(book['teams'])[:2],'',str(9900300+i)])
        return r.fulfill(json=cal)
    if f.is_dir():f=f/'index.html'
    if f.is_file() and f.is_relative_to(root):return r.fulfill(path=f)
    return r.fulfill(status=404,body='')

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    p=b.new_page(viewport={'width':390,'height':844},timezone_id='Asia/Seoul',service_workers='block',reduced_motion='reduce')
    p.set_default_timeout(7000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)[:150]))
    p.clock.set_fixed_time('2031-11-30T12:30:00+09:00')
    p.route('**/*',serve)
    p.goto('https://cc.test/live/')
    def shot(name):
        if os.getenv('CC_SHOTS'):
            folder=Path(os.environ['CC_SHOTS'])
            folder.mkdir(exist_ok=True,parents=True)
            p.screenshot(path=folder/(name+'.png'))
    p.locator('.jump101 button').first.wait_for()
    assert not p.locator('.dock101:visible').count()
    assert p.locator('.jump101 button').count()==9
    shot('live')
    p.locator('[data-pin="9900300"]').click()
    p.locator('[data-pin="9900301"]').click()
    p.locator('[data-league]').nth(3).click()
    p.reload()
    p.locator('[data-pin="9900300"][aria-pressed=true]').wait_for()
    assert p.locator('[data-league]').nth(3).get_attribute('aria-expanded')=='false'
    p.locator('.jump101 button').nth(3).click()
    assert p.locator('[data-league]').nth(3).get_attribute('aria-expanded')=='true'
    p.locator('.dock101>button').click()
    p.locator('.compare101 .tile38').first.wait_for()
    assert p.locator('#games39 .tile38').count()==2
    p.wait_for_timeout(400)
    shot('multi')
    for width in [320,390,768,1280]:
        p.set_viewport_size({'width':width,'height':844})
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
        assert p.evaluate("[...document.querySelectorAll('.foot101 button,.dock101 button')].every(b=>b.offsetHeight>=44)")
    p.set_viewport_size({'width':390,'height':844})
    p.locator('.dock101>button').click()
    p.locator('[data-pin="9900301"]').click()
    p.evaluate("""()=>{
        const original=ccDay.snapshot
        ccDay.snapshot=(...args)=>new Map([...original(...args),['9900302',{
          t:'2031-11-30T12:00',checked:'2031-11-30T12:30:00+09:00',c:'x87',a:'11',b:'22',
          names:['Azul','Rio'],state:'in',league:'La Liga',clock:'30′',score:[2,1],kr:[],stats:[],events:[]
        }]])
        document.dispatchEvent(new Event('cc-day'))
    }""")
    p.locator('.rail101 .now101').first.wait_for()
    assert p.locator('.rail101 .now101').first.evaluate("el=>getComputedStyle(el.closest('.dock101')).position")=='sticky'
    p.locator('.rail101 .now101').first.click()
    p.wait_for_timeout(300)
    shot('following')
    target=p.locator('[data-match101="9900307"] .tile38')
    target.evaluate("n=>n.scrollIntoView({block:'center',behavior:'instant'})")
    p.wait_for_timeout(350)
    top=target.bounding_box()['y']
    # Require the list to restore its own anchor even without native scroll restoration.
    p.evaluate("history.scrollRestoration='manual'")
    target.click()
    p.wait_for_url('**/match/**')
    p.go_back(wait_until='domcontentloaded')
    target.wait_for()
    p.wait_for_timeout(750)
    print('Return',top,target.bounding_box()['y'],flush=True)
    assert abs(top-target.bounding_box()['y'])<48
    requests.clear()
    p.goto('https://cc.test/players/today/')
    p.wait_for_timeout(1200)
    print('Subscriptions',requests['/teams/data41/subscriptions/index.json'],errors,flush=True)
    assert requests['/teams/data41/subscriptions/index.json']==1
    assert not errors,errors
    b.close()
