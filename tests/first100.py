"""Delayed home, retry, game invitations, lineup file and quiz replay."""
from pathlib import Path
import os, shutil
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from verify55 import path_for, root

base='https://cc.test'
held=[]
errors=[]
def serve(route):
    u=urlsplit(route.request.url)
    if u.netloc!='cc.test':return route.abort()
    if u.path=='/discovery-index.json' and hold:
        held.append(route)
        return
    if u.path=='/teams/data41/season47/calendar.json' and '/tools/predict/' in route.request.frame.url:
        return route.fulfill(json={'47':{'teams':['왼쪽','오른쪽'],'games':[['2098-12-30T12:30',0,1,'',1234567]]}})
    f=path_for(u.path)
    if f.is_dir():f=f/'index.html'
    if f.is_file() and f.is_relative_to(root):return route.fulfill(path=f)
    return route.fulfill(status=404,body='')

def shot(name,selector=None):
    if os.getenv('CC_SHOTS'):
        path=Path(os.environ['CC_SHOTS'])/(name+'.png')
        (p.locator(selector) if selector else p).screenshot(path=path)

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    p=b.new_page(viewport={'width':320,'height':850},timezone_id='Asia/Seoul',service_workers='block')
    p.set_default_timeout(8000)
    p.route('**/*',serve)
    p.on('pageerror',lambda e:errors.append(str(e)[:160]))
    p.add_init_script("""Object.defineProperty(navigator,'share',{value:async data=>window.shared=data});
        Object.defineProperty(navigator,'canShare',{value:()=>true})""")
    for i,width in enumerate([320,390,1280]):
        p.set_viewport_size({'width':width,'height':850})
        hold=True
        p.evaluate("scrollTo(0,0)")
        if i:p.reload(wait_until='domcontentloaded')
        else:p.goto(base+'/',wait_until='domcontentloaded')
        p.locator('.pending100').wait_for()
        p.wait_for_timeout(450)
        assert len(held)==1,len(held)
        assert not p.locator('#slide42').is_visible()
        assert not p.locator('.press .feature strong').text_content()
        assert not p.locator('.press img,.press .match24-art').count()
        assert not p.locator('.press a[href^="/news/20"]').count()
        assert p.locator('.press').evaluate('el=>el.offsetHeight')>110
        shot('hold'+str(width))
        hold=False
        r=held.pop()
        if i==0:r.fulfill(path=path_for('/discovery-index.json'))
        else:
            if i==1:r.abort()
            else:r.fulfill(path=path_for('/discovery-index.json'),headers={'X-CC-Saved':'1'})
            p.locator('.pending100 button').wait_for()
            assert not p.locator('.press .feature strong').text_content()
            assert not p.locator('#reports91 .stories91 a').count()
            shot('error'+str(width))
            if i==1:p.locator('.pending100 button').click()
            else:p.evaluate("dispatchEvent(new Event('online'))")
        p.locator('.press[data-cover=ready]').wait_for()
        p.locator('#special77 a').first.wait_for(state='attached')
        assert p.locator('#reports91 .stories91 a').count()==4
        assert p.locator('#storyStatus42').text_content()==p.locator('.press .feature strong').text_content()
        assert p.locator('.press .feature').get_attribute('href').startswith('/news/20')
        assert p.locator('#slide42').is_visible()
        assert p.locator('#play100 .games153 a:visible').count()==4
        assert p.locator('#play100 a[href="/tools/my-records/"]').is_visible()
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        shot('play'+str(width),'#play100')
        print('home',width,'OK',flush=True)
    p.set_viewport_size({'width':390,'height':844})
    # A same-tab return can reuse headlines while revalidating. A reload above must remain blank.
    headline=p.locator('.press .feature strong').text_content()
    # Isolate this navigation from deferred index requests on other pages.
    p.goto('about:blank')
    hold=True
    p.goto(base+'/',wait_until='domcontentloaded')
    p.locator('.press[data-cover=ready][aria-busy=true]').wait_for()
    assert p.locator('.press .feature strong').text_content()==headline
    assert not p.locator('.pending100').is_visible()
    p.wait_for_timeout(450)
    assert len(held)==1,[(r.request.url,r.request.frame.url) for r in held]
    hold=False
    held.pop().fulfill(path=path_for('/discovery-index.json'))
    p.locator('.press[data-cover=ready][aria-busy=false]').wait_for()
    p.locator('#kr121[aria-busy=false]').wait_for()
    if p.locator('#kr121 .krMain').count():
        p.locator('#kr121 .krMain').first.click()
        assert p.locator('.krSheet[open] .kGo').get_attribute('href').startswith('/')
        p.keyboard.press('Escape')
    p.goto(base+'/tools/predict/?game=1234567#pick=1')
    box=p.locator('.fixture49').first
    box.wait_for()
    assert '친구의 예측 · 무승부' in box.inner_text()
    assert not p.evaluate("Object.keys(JSON.parse(localStorage['cc.games49.v1']).bets).length")
    box.get_by_role('button',name='홈승',exact=True).click()
    box.get_by_text('이 경기 예측 공유').click()
    assert p.evaluate('shared.url').endswith('?game=1234567#pick=0')
    shot('pick','.fixture49')
    p.goto(base+'/tools/best11/')
    p.locator('#example').click()
    p.locator('#team').fill('공유용 팀 이름')
    p.locator('#share-lineup').click()
    assert p.evaluate("Object.keys(shared).length===1 && shared.files[0].type==='image/png' && shared.files[0].size>1000")
    assert p.evaluate("document.querySelector('#pitch').toDataURL()===document.querySelector('#download').href")
    p.add_init_script("Date.now=()=>Date.parse('2026-12-20T10:00+09:00')")
    p.goto(base+'/tools/fanquiz/')
    for i in range(5):
        p.locator('#options button').first.click()
        p.locator('#next').click()
    record=p.evaluate("localStorage['cc.fanquiz.v1']")
    assert p.locator('#retry100').is_visible()
    if p.locator('#retry100').is_visible():
        p.locator('#retry100').click()
        for i in range(5):
            p.locator('#practice100 button').first.click()
            p.locator('#practice100 button:enabled').last.click()
            if p.locator('#review-list').is_visible():break
        assert '처음 기록' in p.locator('#practice100').inner_text()
        assert p.evaluate("localStorage['cc.fanquiz.v1']")==record
    assert not errors,errors
    print('Game link, PNG and quiz passed')
    b.close()
