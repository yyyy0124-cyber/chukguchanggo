"""Local browser checks for the broadcast guide and personal calendar."""
from pathlib import Path
from urllib.parse import urlsplit
import os,shutil,json
from playwright.sync_api import sync_playwright
from verify55 import root,path_for

def check(browser):
    errors=[]
    offline=set()
    base='https://cc.test'
    dest='/teams/data41/subscriptions/index.json'
    events=json.loads(path_for(dest).read_bytes())
    listings='/watch/listings.json'
    rules=json.loads(path_for(listings).read_bytes())
    mock=False
    name='kim-min-su'
    key='case107'
    t='2026-12-27T02:45'
    pair='홈팀 vs 원정팀'
    row=[t,'official','spotv','https://www.spotvnow.co.kr/football/schedule','2026-12-21T19:00',pair,'free']
    events['events']={key:[t,events['players'][name],'','SPFL','',pair,'/live/',0,'20261220T000000Z']}
    rules['matches']={key:row}
    rules['changes']={key:[t,pair,row[4],'official','spotv',t,'guide','tvn','',t,'2026-12-27T02:30']}
    rules['airtimes']={key:[t,pair,'spotv','2026-12-27T02:30']}
    outdir=os.environ.get('WATCH_CAPTURE')
    if outdir:Path(outdir).mkdir(parents=True,exist_ok=True)
    def serve(route):
        u=urlsplit(route.request.url)
        if u.netloc!='cc.test' or u.path in offline:return route.abort()
        if mock and u.path==dest:return route.fulfill(json=events)
        if mock and u.path==listings:return route.fulfill(json=rules)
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
    page.add_init_script("""localStorage.setItem('cc.favoritePlayers.v1',JSON.stringify(['kim-min-su']))
        Date.now=()=>Date.parse('2026-12-21T20:00:00+09:00')""")
    if outdir:
        page.goto(base+'/players/schedule/?player='+name)
        q('a.watch28[href*="player=kim-min-su"]').first.wait_for()
        page.goto(base+'/watch/?view=week&player='+name)
        q('.tv-game').first.wait_for()
        capture('board')
        q('.tv-game').first.evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})")
        page.wait_for_timeout(250)
        capture('match')
        q('.sleep-btn107').first.click()
        capture('sleep')
        page.keyboard.press('Escape')
    mock=True
    page.goto(base+'/watch/?view=week')
    q('.tv-game .notice107').first.wait_for()
    assert '예상 → 중계 확정' in q('.tv-game .notice107').inner_text()
    assert '방송 시작' in q('.tv-game .notice107').inner_text()
    assert '김민수' in q('.tv-game .favorite107').inner_text()
    assert '무료 중계 1' in q('#tv-free').inner_text()
    q('#tv-free').click()
    assert 'status=free' in page.url and q('.tv-game').count()==1
    q('#tv-changed').click()
    assert 'status=changed' in page.url and q('.tv-game').count()==1
    q('#tv-player').select_option('lee-kang-in')
    assert not q('.tv-game').count()
    q('#tv-player').select_option(name)
    page.reload()
    q('.tv-game').first.wait_for()
    assert q('#tv-player').input_value()==name
    for width in (320,390,1280):
        page.set_viewport_size({'width':width,'height':890})
        page.evaluate("v=>document.documentElement.dataset.theme=v",'dark' if width==320 else 'light')
        capture('test'+str(width))
        q('.sleep-btn107').click()
        dlg=q('dialog.sleep107')
        assert dlg.evaluate('e=>e.clientWidth>=e.scrollWidth-1')
        assert '12/26 19:15' in dlg.locator('output').inner_text()
        dlg.locator('select').first.select_option('480')
        assert '12/26 18:15' in dlg.locator('output').inner_text()
        with page.expect_download() as dl:dlg.locator('button.save107').click()
        assert dl.value.path().read_bytes().count(b'BEGIN:VEVENT')==2
        dlg.locator('select').first.select_option('420')
        page.keyboard.press('Escape')
    page.goto(base+'/my/?date=2026-12-27')
    q('.cal-match .notice107').first.wait_for()
    assert '무료' in q('.cal-match .cal-tv').first.inner_text()
    assert '중계 변경 1건' in q('.cal-changes summary').inner_text()
    q('.cal-match .sleep-btn107').first.click()
    q('dialog.sleep107').wait_for()
    page.keyboard.press('Escape')
    q('.cal-match .favorite107').first.click()
    q('.tv-game').first.wait_for()
    assert 'player='+name in page.url
    offline.add(listings)
    page.reload()
    q('#tv-warn button').wait_for()
    assert not q('.notice107').count()
    offline.clear()
    q('#tv-warn button').click()
    q('.notice107').first.wait_for()
    assert not errors,errors
    page.close()
    print('Player guide, free TV, schedule updates, KST sleep, calendar export and recovery passed')

if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
        check(browser)
        browser.close()
