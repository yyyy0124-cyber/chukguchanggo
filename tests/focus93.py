"""Check the deployed UI contract with private, isolated browser contexts."""
import os
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
import shutil, json
from datetime import datetime, timedelta
from verify55 import path_for,root

def serve(route):
    u=urlsplit(route.request.url)
    if u.netloc!='cc.test':return route.abort()
    f=path_for(u.path)
    if f.is_dir():f=f/'index.html'
    if f.is_file() and f.is_relative_to(root):return route.fulfill(path=f)
    return route.fulfill(status=404,body='')

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    for w in (390,1280):
        ctx=b.new_context(viewport=dict(width=w,height=880),timezone_id='Asia/Seoul',service_workers='block',reduced_motion='reduce',is_mobile=w<700,has_touch=w<700)
        p=ctx.new_page()
        p.set_default_timeout(12000)
        p.route('**/*',serve)
        feed=json.loads((root/'pulse/lineups.json').read_text(encoding='utf8'))
        game=next(r for k,r in feed.items() if k.isdigit() and r.get('state')=='pre' and r.get('kr'))
        matchday=game['t'][:10]
        p.clock.set_fixed_time((datetime.fromisoformat(game['t'])-timedelta(minutes=90)).isoformat()+'+09:00')
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e.stack)[:400]))
        base='https://cc.test'
        def visit(path):
            response=p.goto(base+path,wait_until='domcontentloaded',timeout=35000)
            assert response.ok,response.status
        def shot(key):
            p.wait_for_timeout(350)
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),key
            print(key,w,p.url,flush=True)
        visit('/')
        p.wait_for_selector('#my-home',state='attached')
        assert p.locator('#my-home').is_hidden()
        assert p.locator('#personal93').is_hidden()
        p.evaluate("""()=>{localStorage.setItem('cc.favoritePlayers.v1',JSON.stringify(['lee-kang-in','hwang-in-beom','kim-min-jae']));localStorage.setItem('cc.favoriteClubs.v1','["man-utd"]')}""")
        visit('/')
        assert p.locator('#my-home').is_hidden()
        visit('/?favorites=1')
        p.wait_for_selector('#personal93 .club93')
        assert p.locator('#personal93 .club93').count()==4
        p.evaluate('document.querySelector("#personal93").scrollIntoView()')
        shot('home')
        visit('/players/today/')
        p.wait_for_function("document.querySelector('#board93 .tabs93 button:last-child')?.textContent==='전체 32'")
        for i in [1,2,3,0]:
            p.locator('#board93 .tabs93 button').nth(i).click()
            assert p.locator('#board93 .tabs93 button').nth(i).get_attribute('aria-pressed')=='true'
            if i==3:
                p.locator('#board93 > button').first.click()
                assert p.locator('#board93 .row93').count()==32
        shot('players')
        visit('/live/?date='+matchday)
        p.wait_for_selector('#games39 .alarm93')
        el=p.locator('#games39 .alarm93').first
        el.click()
        p.wait_for_selector('dialog.notify93[open]')
        assert p.locator('dialog.notify93 input').last.is_disabled()
        p.select_option('dialog.notify93 select','10')
        p.locator('dialog.notify93 input').nth(7).check()
        shot('alerts')
        p.locator('.actions93 button').last.click()
        assert p.evaluate("JSON.parse(localStorage.getItem('cc.events93')).prefs.quiet")
        visit('/live/?date='+matchday)
        p.wait_for_selector('#games39 .alarm93[aria-pressed=true]')
        p.locator('#games39 .alarm93[aria-pressed=true]').first.click()
        assert p.locator('dialog.notify93 select').input_value()=='10'
        p.locator('.actions93 button').first.click()
        assert p.evaluate("!Object.keys(JSON.parse(localStorage.getItem('cc.events93')).games).length")
        assert not errors,errors
        ctx.close()
    b.close()
