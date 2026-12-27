"""Local browser coverage for the briefing, league pages and two-way video links."""
import json
import os
import shutil
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from verify55 import path_for, root

errors=[]
channel='UCrnWcWwlBUSvYra46zPqK_w'
feed={'channel':channel,'videos':[dict(id='123456789ab',title='김민재와 맨유',duration='8:01')],
      'shorts':[dict(id='987654321ab',title='김민재가 막은 슛')]}
origin='https://cc.test'
def serve(route):
    u=urlsplit(route.request.url)
    if u.netloc!='cc.test':return route.abort()
    if u.path=='/news/youtube.json':return route.fulfill(json=feed)
    f=path_for(u.path)
    if f.is_dir():f=f/'index.html'
    if f.is_file() and f.is_relative_to(root):return route.fulfill(path=f)
    return route.fulfill(status=404,body='')

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    p=b.new_page(viewport={'width':320,'height':840},timezone_id='Asia/Seoul',service_workers='block')
    p.on('pageerror',lambda e:errors.append(str(e)[:160]))
    p.route('**/*',serve)
    p.set_default_timeout(10000)
    def visit(path,selector):
        p.goto(origin+path,wait_until='domcontentloaded')
        p.wait_for_selector(selector)
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),path

    def hide(value):
        p.evaluate("""on=>{
           localStorage.setItem('cc.spoiler.v1',JSON.stringify({on}))
           document.dispatchEvent(new CustomEvent('cc-spoiler',{detail:on}))
        }""",value)

    visit('/competitions/','.tiles103')
    assert p.locator('#body103 a[href^="/competitions/"]').count()==24
    for code in ('61','146','208','71','38','9084'):
        assert p.locator('#body103 a[href="/competitions/'+code+'/"]').count()==1
    visit('/competitions/47/','button.rank103')
    assert p.locator('button.rank103').count()==20
    p.locator('button.rank103').nth(1).click()
    assert '?team=' in p.url
    p.locator('.filters103 button').click()
    hide(True)
    assert p.locator('.table103').is_hidden()
    hide(False)
    assert p.locator('.table103').is_visible()
    visit('/competitions/132/','.rounds103 a')
    p.locator('#body103 summary').click()
    assert p.locator('#body103 details .row103').count()>1
    visit('/competitions/groups/','.scenario103')
    assert '729가지' in p.inner_text('.scenario103')
    for s in p.locator('.pairs103 select').all():s.select_option('D')
    assert p.locator('.scenario103 .row103').nth(1).inner_text().endswith('1가지')
    visit('/briefing/','#brief103 .totals103')
    p.locator('#brief103 button',has_text='저녁').click()
    assert '오늘 밤' in p.inner_text('#brief103')
    p.wait_for_function("()=>localStorage.getItem('cc.brief103')")
    p.reload()
    p.wait_for_selector('#brief103 .totals103')
    assert '지난 방문' in p.inner_text('#brief103')
    visit('/?favorites=1','#brief103 .totals103')
    p.evaluate("ccHistory.change('clear')")
    assert p.evaluate("localStorage.getItem('cc.brief103')===null")
    p.evaluate("ccHistory.change('toggle')")
    visit('/briefing/','#brief103 .totals103')
    assert p.evaluate("localStorage.getItem('cc.brief103')===null")
    assert '지난 방문' not in p.inner_text('#brief103')
    visit('/videos/','.movie103')
    assert p.locator('.movie103').count()==2
    p.fill('.filters103 input','맨유')
    assert p.locator('.movie103').count()==1
    p.locator('.tags103 a[href="/players/kim-min-jae/"]').click()
    p.wait_for_selector('[data-video-player]',state='attached')
    p.locator('[data-video-player]').first.evaluate('e=>e.scrollIntoView()')
    p.wait_for_selector('[data-video-player] .movie103')
    hide(True)
    assert not p.locator('.movie103:visible').count()
    hide(False)
    p.locator('[data-video-player] .link103').last.click()
    p.wait_for_selector('#body103 .movie103')
    assert p.locator('.movie103').count()==2
    for mode,n in [('long',1),('shorts',1),('series',2)]:
        visit('/videos/'+mode+'/','.movie103')
        assert p.locator('.movie103').count()==n
    assert not errors,errors
    print('Competition pages, group outcomes, local briefing, video links and result hiding passed')
    b.close()
