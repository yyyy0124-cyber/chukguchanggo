"""Local browser checks for the daily summaries, recommendations and the quiz and prediction mission."""
from pathlib import Path
from urllib.parse import urlsplit
import os,shutil,json
from playwright.sync_api import sync_playwright
from verify55 import root,path_for

def check(browser):
    errors=[]
    offline=set()
    base='https://cc.test'
    outdir=os.environ.get('RETURN_CAPTURE')
    if outdir:Path(outdir).mkdir(parents=True,exist_ok=True)
    def serve(route):
        u=urlsplit(route.request.url)
        if u.netloc!='cc.test' or u.path in offline:return route.abort()
        if u.path=='/teams/data41/season47/calendar.json':
            return route.fulfill(json={'47':{'season':'2026/27','teams':{'1':'홈팀','2':'원정팀'},
                'games':[['2026-12-22T05:00','1','2','','108001']]}})
        f=path_for(u.path)
        if f.is_dir():f=f/'index.html'
        if f.is_file() and f.is_relative_to(root):return route.fulfill(path=f)
        return route.fulfill(status=404,body='')
    page=browser.new_page(viewport={'width':390,'height':860},service_workers='block',timezone_id='Asia/Seoul')
    page.set_default_timeout(7000)
    page.route('**/*',serve)
    page.on('pageerror',lambda error:errors.append(str(error)[:150]))
    def capture(name):
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(name,page.url)
        if outdir:page.screenshot(path=str(Path(outdir)/(name+'.png')))
    q=page.locator
    def tab(view):q('#center nav a[href="?view='+view+'"]').click()
    page.add_init_script("Date.now=()=>Date.parse('2026-12-21T20:00:00+09:00')")
    page.goto(base+'/briefing/')
    q('#daily108 select').wait_for()
    if outdir:
        q('#daily108').evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
        page.wait_for_timeout(300)
        capture('daily')
    q('#daily108 select').select_option(index=1)
    page.evaluate("localStorage.setItem('cc.spoiler.v1',JSON.stringify({on:true}));document.dispatchEvent(new Event('cc-spoiler'))")
    assert q('#daily108 .list108').count()==0
    q('#daily108 button').first.click()
    q('#daily108 select').wait_for()
    page.evaluate("localStorage.removeItem('cc.spoiler.v1')")
    page.goto(base+'/tools/fanquiz/')
    for i in range(5):
        q('#options button').first.click()
        q('#next').click()
    assert '1 / 2' in q('#activity108').inner_text()
    q('#activity108 a[href="/tools/predict/"]').click()
    q('.fixture49 .bar49 button').first.click()
    q('.fixture49 .bar49 button').nth(1).click()
    assert '모두 완료' in q('#activity108').inner_text()
    q('#activity108 a[href^="/my/"]').click()
    q('#activity108 .counts108').wait_for()
    assert '1건' in q('#activity108').inner_text()
    for width in (320,390,1280):
        page.set_viewport_size({'width':width,'height':890})
        page.evaluate("v=>document.documentElement.dataset.theme=v",'dark' if width==320 else 'light')
        q('#activity108').evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
        page.wait_for_timeout(240)
        capture('week'+str(width))
    q('#activity108 button').click()
    assert '지난주 결산' in q('#activity108').inner_text()
    page.set_viewport_size({'width':390,'height':880})
    for path,slot in [('/teams/man-utd/','[data-video-club]'),('/players/lee-kang-in/','[data-video-player]')]:
        page.goto(base+path)
        q(slot).first.wait_for(state='attached')
        q(slot).first.evaluate("e=>e.scrollIntoView()")
        if outdir:
            q(slot+' .movie103').first.wait_for()
            q(slot+' a[href^="https://blog.naver.com/"]').first.wait_for()
            q(slot).first.evaluate("e=>e.scrollIntoView({block:'start',behavior:'instant'})")
            page.wait_for_timeout(250)
            capture('club' if 'teams' in path else 'player')
            page.evaluate("""() => {
                window.events108=[]
                window.gtag=(...args)=>window.events108.push(args)
                document.addEventListener('click',e=>e.preventDefault(),true)
            }""")
            q(slot+' a[href^="https://blog.naver.com/"]').first.click()
            q(slot+' .movie103 a').first.click()
            names=page.evaluate('events108.map(a=>a[1])')
            assert any(k.startswith('cc95_blog_') for k in names),names
            assert any(k.startswith('cc95_yt_') for k in names),names
    page.goto(base+'/mag/kangin/')
    rec=q('.latest108 a[href*="lee-kang-in"]').first
    rec.wait_for()
    rec.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
    capture('archive')
    page.evaluate("localStorage.setItem('cc.spoiler.v1',JSON.stringify({on:true}));document.dispatchEvent(new Event('cc-spoiler'))")
    assert not q('.latest108 a').count()
    page.evaluate("localStorage.removeItem('cc.spoiler.v1')")
    page.goto(base+'/news/')
    page.evaluate('window.events108=[];window.gtag=(...args)=>window.events108.push(args)')
    q('#gsearch').fill('missing108무료중계')
    page.wait_for_function("events108.some(a=>a[1]==='cc95_word_free')")
    assert 'missing108' not in str(page.evaluate('events108'))
    assert not errors,errors
    page.close()
    print('Daily summary, spoiler preference, quiz completion, picks, week view and related media passed')

if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
        check(browser)
        browser.close()
