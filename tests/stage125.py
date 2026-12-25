"""Local-only feature checks for foreign coverage, conversion and player alerts."""
import os,shutil,json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from verify55 import path_for,root

base='https://cc.test'
out=os.getenv('CC_SHOTS')
errors=[]
def route(r):
    u=urlsplit(r.request.url)
    if u.netloc!='cc.test':return r.abort()
    f=path_for(u.path)
    if f.is_dir():f=f/'index.html'
    if f.is_file() and f.is_relative_to(root):return r.fulfill(path=f)
    return r.fulfill(status=404,body='')

def shot(name,sel):
    if out:p.locator(sel).screenshot(path=Path(out)/(name+'.png'))

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    p=b.new_page(viewport={'width':390,'height':844},timezone_id='Asia/Seoul',service_workers='block')
    p.route('**/*',route)
    p.set_default_timeout(6000)
    p.on('pageerror',lambda e:errors.append(e.stack[:180]))
    fixture=json.loads((root/'transfer/records.json').read_text(encoding='utf8'))
    p.clock.set_fixed_time(fixture['checked'])
    def fits():
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),p.url
    p.goto(base+'/news/')
    p.wait_for_selector('#brief125 summary')
    assert not p.locator('#brief125').evaluate('d=>d.open')
    p.locator('.filters34 [data-type=transfer]').click()
    p.wait_for_selector('#brief125 article')
    assert p.locator('#brief125 article').count()<=3
    if p.locator('.outcome125').count():assert p.locator('.outcome125 a').count()>=2
    assert p.locator('#brief125 article a[href^="https://"]').count()
    assert p.locator('#brief125 article a[href^="/transfer/player/"]').count()
    for w in [390,1440,320]:
        p.set_viewport_size(dict(width=w,height=855))
        fits()
        shot('brief'+str(w),'#brief125')
    more=p.locator('#brief125 article details summary')
    if more.count():
        more.first.click()
        assert p.locator('#brief125 article details[open] p').first.is_visible()
    p.locator('#nr-query').fill('일치하지않는검색어')
    p.wait_for_selector('#brief125',state='hidden')
    p.goto(base+'/transfer/player/?name=카를로스+발레바&from=브라이턴')
    p.wait_for_selector('.quoted8')
    assert '기본액 약' in p.locator('.quoted8').first.inner_text()
    shot('fee320','.quoted8')
    fits()
    p.evaluate("localStorage.setItem('cc.favoriteAtlas.v1',JSON.stringify(['949673']))")
    p.goto(base+'/players/today/#player-alerts')
    p.wait_for_selector('.roster125 label')
    assert p.locator('.roster125 input').count()==32
    assert not p.locator('.roster125 input:checked').count()
    assert p.locator('.choices93 input').last.is_disabled()
    p.locator('.picker125 button').click()
    assert p.locator('.roster125 input[value="949673"]').is_checked()
    p.locator('.roster125 input[value="lee-kang-in"]').check()
    for w in [320,390,1440]:
        p.set_viewport_size(dict(width=w,height=855))
        fits()
        assert p.locator('.notify93').evaluate('d=>d.scrollWidth<=d.clientWidth')
        shot('notify'+str(w),'.notify93')
    p.locator('.actions93 button').last.click()
    p.wait_for_selector('.notify93',state='hidden')
    saved="JSON.parse(localStorage.getItem('cc.events93'))"
    assert len(p.evaluate(saved+'.players'))==2
    p.evaluate("localStorage.removeItem('cc.favoriteAtlas.v1')")
    p.goto(base+'/')
    p.wait_for_function('()=>!!window.ccNotify93')
    p.evaluate("""()=>{
      const t=new Date(Date.now()+32400000).toISOString().slice(0,16)
      const row={names:['서울','부산'],state:'in',t,c:'eng.1',score:[0,0],
         checked:new Date().toISOString(),kr:[[0,'949673','정우영','','atlas/949673','선발']],
         stats:[[0,'949673','A',7,1,0,0,0,0,0]]}
      window.demo125=row
      ccDay.snapshot=()=>new Map([['101010',row]])
      document.dispatchEvent(new Event('cc-day'))
    }""")
    p.wait_for_function("()=>"+saved+".playerGames?.['101010']?.ready")
    p.evaluate("""()=>{
      demo125.stats[0][8]=1
      demo125.score=[1,0]
      document.dispatchEvent(new Event('cc-day'))
    }""")
    p.wait_for_selector('.tray93 a:has-text("정우영 득점")')
    p.evaluate("document.dispatchEvent(new Event('cc-day'))")
    assert p.locator('.tray93 a:has-text("정우영 득점")').count()==1
    p.goto(base+'/live/')
    p.wait_for_function("()=>document.querySelector('#player-alerts').textContent.includes('2명')")
    for w in [1440,390,320]:
        p.set_viewport_size(dict(width=w,height=855))
        fits()
        shot('hero'+str(w),'.hero39')
    p.locator('#player-alerts').click()
    p.wait_for_selector('.roster125 input:checked')
    p.locator('.actions93 button').first.click()
    assert not p.evaluate(saved+'.players')
    assert not errors,errors
    b.close()
    print('news, profile conversion, player alerts, home loading, removal and responsive layouts passed')
