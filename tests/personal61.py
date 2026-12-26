"""Check saved teams, players and competitions across tabs and visits."""
import os,shutil,json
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
    schedule=ctx.new_page()
    schedule.goto(base+'/my/')
    schedule.wait_for_selector('#stage49 h2')
    p.goto(base+'/?favorites=1&select=choose')
    panel=p.locator('#my-panel')
    player=panel.locator('[data-id="son-heung-min"]')
    player.wait_for()
    panel.locator('[data-id="1232390"]').wait_for()
    search=panel.get_by_role('searchbox')
    search.fill('손 흥민')
    assert panel.locator('[data-id]:visible').count()==1
    for w in [320,375,768,1366]:
        p.set_viewport_size({'width':w,'height':812})
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
        for control in ['.finder33','[data-action=selected61]','[data-id="son-heung-min"]']:
            box=panel.locator(control).bounding_box()
            assert box and box['x']>=0 and box['x']+box['width']<=w and box['height']>=44,(w,control,box)
    p.set_viewport_size({'width':375,'height':812})
    player.scroll_into_view_if_needed()
    before=player.bounding_box()['y']
    player.click()
    assert player.get_attribute('aria-pressed')=='true'
    assert player.evaluate('b=>b===document.activeElement')
    assert abs(player.bounding_box()['y']-before)<3
    schedule.wait_for_selector('#stage49 select')
    schedule.close()
    search.fill('')
    panel.locator('[data-action=selected61]').click()
    assert panel.locator('[data-id]:visible').count()==1
    player.click()
    assert panel.locator('.empty61').is_visible()
    panel.locator('[data-action=selected61]').click()
    roster=json.loads(path_for('/players/overseas.json').read_text())['players']
    search.fill(next(a['club'] for a in roster if a['id']=='son-heung-min'))
    player.click()
    search.fill('이호재')
    panel.locator('[data-id="1232390"]').click()
    panel.locator('[data-action=close]').click()
    p.click('#my-home [data-action=teams]')
    search.fill('아스날')
    panel.locator('[data-team-id=arsenal]').click()
    search.fill('')
    panel.locator('[data-action=selected61]').click()
    assert panel.locator('[data-team-id]:visible').count()==1
    panel.locator('[data-action=close]').click()
    p.click('#my-home [data-action=leagues]')
    panel.locator('[data-competition="47"]').click()
    panel.locator('[data-action=close]').click()
    for action in ['personal41','personal41','agenda46']:
        p.locator('#my-home [data-action='+action+']').last.click()
        assert not p.inner_text('#my-home .my-status')
    p.goto(base+'/')
    assert p.locator('#my-home').is_hidden()
    p.goto(base+'/?favorites=1')
    p.wait_for_selector('#my-home .capsule41[href="/players/atlas/1232390/"]')
    assert p.locator('#my-home .capsule41').count()==3
    assert p.locator('#my-home .leagueLink51').count()==1
    assert p.locator('#my-home .scope46 button').last.get_attribute('aria-pressed')=='true'
    print('Favorite search, focus, empty tab sync and selection persistence passed')
    p.goto(base+'/my/')
    scope=p.locator('#stage49 select')
    scope.wait_for()
    for w in [320,375,390,600,768,1366]:
        p.set_viewport_size({'width':w,'height':812})
        assert p.evaluate('''()=>{
            const edge=document.querySelector('#main-navigation').getBoundingClientRect().right
            return document.documentElement.scrollWidth<=innerWidth &&
                ['#gsearch','#settings-toggle'].every(s=>document.querySelector(s).getBoundingClientRect().left>=edge-1)
        }'''),w
    p.set_viewport_size({'width':375,'height':812})
    scope.select_option('only')
    selected=p.locator('#stage49 button[aria-pressed=true]')
    p.click('#stage49 button:has-text("결과")')
    p.reload()
    assert scope.input_value()=='only' and selected.inner_text().startswith('결과')
    p.goto(base+'/my/?league=47')
    assert scope.input_value()=='47' and selected.inner_text().startswith('예정')
    p.goto(base+'/my/')
    assert scope.input_value()=='only' and selected.inner_text().startswith('결과')
    p.click('#stage49 button:has-text("보기 초기화")')
    assert scope.input_value()=='' and selected.inner_text().startswith('예정')
    assert p.evaluate("localStorage.getItem('cc.scheduleView61')") is None
    assert p.locator('#stage49 .picks51 a').count()==4
    p.evaluate("localStorage.setItem('cc.scheduleView61','broken')")
    p.reload()
    assert scope.input_value()=='' and selected.inner_text().startswith('예정')
    assert not errors,errors
    print('Saved schedule, deep link precedence, reset and invalid preference recovery passed')
    browser.close()
