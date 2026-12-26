"""Exercise reviewed, paid, changed and explicitly unlisted fixtures without external traffic."""
import json,os,shutil
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from verify55 import root,path_for

def check(browser):
    base='https://cc.test'
    key='p126demo'
    player='lee-han-beom'
    t='2026-12-26T21:30'
    pair='클럽 브뤼헤 vs 스포르팅 샤를루아'
    checked='2026-12-25T21:35'
    games=json.loads(path_for('/teams/data41/subscriptions/index.json').read_bytes())
    games.update(day='2026-12-25',events={key:[t,games['players'][player],'','벨기에 프로리그','',pair,'/match/?player='+player+'&date=2026-12-26']})
    check=dict(t=t,title=pair,checked=checked,window=24,status='not_found',providers=['spotv','tvn'])
    listings=dict(matches={},reviews={key:check})
    def route(r):
        u=urlsplit(r.request.url)
        if u.netloc!='cc.test':return r.abort()
        if u.path in ['/teams/data41/subscriptions/index.json','/teams/data41/subscriptions/home.json']:return r.fulfill(json=games)
        if u.path=='/watch/listings.json':return r.fulfill(json=listings)
        f=path_for(u.path)
        if f.is_dir():f=f/'index.html'
        if f.is_file() and f.is_relative_to(root):return r.fulfill(path=f)
        return r.abort()
    p=browser.new_page(viewport={'width':390,'height':860},service_workers='block',timezone_id='Asia/Seoul')
    p.route('**/*',route)
    p.set_default_timeout(8500)
    p.clock.set_fixed_time('2026-12-25T21:40:00+09:00')
    q=p.locator
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)[:140]))
    def shot(tag,selector):
        for w in (320,390,1400):
            p.set_viewport_size(dict(width=w,height=860))
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),tag
            if os.getenv('WATCH_CAPTURE'):
                q(selector).first.screenshot(path=Path(os.environ['WATCH_CAPTURE'])/(tag+str(w)+'.png'))
    p.goto(base+'/watch/?view=week')
    q('.tv-tag').wait_for()
    assert '확인 중' in q('.tv-tag').first.inner_text()
    assert not q('.review126,.plan136').count()
    q('[data-watch-for]').click()
    assert q('[data-watch-for]').get_attribute('aria-pressed')=='true'
    shot('checking','.tv-game')
    listings['matches'][key]=[t,'official','spotv','https://www.spotvnow.co.kr/football/schedule',checked,pair,'paid']
    p.reload()
    q('.tvChanges126 a').wait_for()
    assert '유료' in q('.tvChanges126 a').inner_text()
    q('#tv-status').select_option('paid')
    assert q('.tv-game .tv-go').get_attribute('href')==listings['matches'][key][3]
    shot('paid','.tv-game')
    p.goto(base+'/')
    q('.krRight .krBrand').first.wait_for()
    assert not q('.tvChanges126 a').count()
    shot('home','#kr121')
    p.goto(base+'/watch/?view=week')
    q('[data-watch-for]').click()
    assert q('[data-watch-for]').get_attribute('aria-pressed')=='false'
    listings['matches'][key]=[t,'unlisted','spotv','https://www.spotvnow.co.kr/football/schedule',checked,pair]
    p.reload()
    q('#tv-status').select_option('unlisted')
    q('.tv-game').wait_for()
    assert not q('.tv-game .tv-go').count()
    assert not q('.tvChanges126 a').count()
    assert not errors,errors
    p.close()
    print('Broadcast review states, alerts, fees, source links and home marks passed')

if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
        check(b)
        b.close()
