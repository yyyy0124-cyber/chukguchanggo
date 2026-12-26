"""Local-only feature checks for profile alerts, consent and the calendar manager."""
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
    p.clock.set_fixed_time('2026-12-26T14:35:00+09:00')
    get=lambda k:p.evaluate("k=>JSON.parse(localStorage.getItem(k))",k)
    q=p.locator
    def fits():
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"),p.url
    def step(path):
        p.goto(base+path)
        print(path,flush=True)
    events='cc.events93'
    # A favorite alone cannot opt someone into notifications.
    step('/players/lee-kang-in/')
    q('[data-save-player="lee-kang-in"]').click()
    assert not get(events)
    q('[data-alert-player="lee-kang-in"]').click()
    q('.notify93[open]').wait_for()
    assert '이강인' in q('#alertTitle93').inner_text()
    assert q('.choices93 input').last.is_disabled()
    assert not get(events)
    q('.actions93 button').first.click()
    assert not get(events)
    q('[data-alert-player="lee-kang-in"]').click()
    q('.choices93 select').select_option('10')
    q('.actions93 button').last.click()
    assert get(events)['players']==['lee-kang-in']
    assert get(events)['prefs']['lead']==10
    assert q('[data-alert-player="lee-kang-in"]').get_attribute('aria-pressed')=='true'
    for w in [320,390,1440]:
        p.set_viewport_size(dict(width=w,height=885))
        fits()
        shot('profile'+str(w),'.cc-fav')
    step('/players/atlas/433677/')
    q('[data-save-player="433677"]').click()
    assert get('cc.favoriteAtlas.v1')==['433677']
    assert get(events)['players']==['lee-kang-in']
    q('[data-alert-player="433677"]').click()
    assert '황의조' in q('#alertTitle93').inner_text()
    for w in [1440,390,320]:
        p.set_viewport_size(dict(width=w,height=885))
        fits()
        shot('dialog'+str(w),'.notify93')
    q('.actions93 button').last.click()
    assert get(events)['players']==['lee-kang-in','433677']
    assert get(events)['prefs']['lead']==10
    q('[data-save-player="433677"]').click()
    assert get('cc.favoriteAtlas.v1')==[]
    assert get(events)['players']==['lee-kang-in','433677']
    shot('atlas320','.cc-fav')
    p.evaluate("""()=>{
      const d=JSON.parse(localStorage.getItem('cc.events93'))
      d.games['123']={names:['서울','수원'],t:'2026-12-27T10:00',url:'/match/?game=123',seen:['xi']}
      localStorage.setItem('cc.events93',JSON.stringify(d))
      localStorage.setItem('cc.matchAlerts.v1',JSON.stringify({'124':{title:'부산 vs 대전',kick:Date.parse('2026-12-27T10:00+09:00'),lead:60}}))
      localStorage.setItem('cc.tvChanges126',JSON.stringify({'125':{pair:'울산 vs 포항',t:'2026-12-27T10:00'}}))
    }""")
    step('/my/#alerts128')
    q('[data-alert-item=p433677] a:has-text("황의조")').wait_for()
    assert q('.alertRow128').count()==5
    # Results follow the favorite list, not the players receiving notifications.
    q('#players128 .result128').first.wait_for()
    assert set(q('#players128 .name128').all_text_contents())=={'이강인'}
    assert '?player=lee-kang-in&game=' in q('#players128 a.go128').first.get_attribute('href')
    p.evaluate("()=>{localStorage.setItem('cc.spoiler.v1', JSON.stringify({on:true}));document.dispatchEvent(new Event('cc-spoiler'))}")
    q('#players128 .result128').first.wait_for()
    assert not q('#players128 .match128 b').count()
    q('#players128 .tabs128 button').nth(1).click()
    assert not q('#players128 .article128').count() and '스포일러' in q('#players128').inner_text()
    p.evaluate("()=>{localStorage.removeItem('cc.spoiler.v1');document.dispatchEvent(new Event('cc-spoiler'))}")
    q('#players128 .tabs128 button').first.click()
    q('#players128 .result128').first.wait_for()
    for w in [1440,390,320]:
        p.set_viewport_size(dict(width=w,height=885))
        fits()
        shot('my'+str(w),'#alerts128')
    q('[data-alert-item=s124] select').select_option('30')
    assert get('cc.matchAlerts.v1')['124']['lead']==30
    q('[data-alert-item=b125] button').click()
    assert get('cc.tvChanges126')=={}
    q('[data-alert-item=s124] button').click()
    assert get('cc.matchAlerts.v1')=={}
    previous=get(events)
    q('[data-alert-item=p433677] button').click()
    q('.actions93 button').first.click()
    assert get(events)['players']==['lee-kang-in']
    assert get(events)['playerSince']==previous['playerSince']
    assert get(events)['games']==previous['games']
    q('[data-alert-item=g123] button').click()
    assert '서울' in q('.notify93').inner_text()
    q('.actions93 button').first.click()
    assert get(events)['games']=={}
    assert get(events)['players']==['lee-kang-in']
    q('[data-add-players]').click()
    q('.roster125 input:checked').wait_for()
    assert q('.roster125 input:checked').count()==1
    q('.actions93 button').first.click()
    assert not get(events).get('players')
    assert get('cc.favoritePlayers.v1')==['lee-kang-in']
    assert q('.alertRow128').count()==0
    step('/players/korean/?edit=1')
    q('[data-save-player="son-heung-min"]').click()
    q('.cc-fav-status [data-alert-player="son-heung-min"]').click()
    assert '손흥민' in q('#alertTitle93').inner_text()
    assert not get(events).get('players')
    q('.actions93 button').last.click()
    assert get(events)['players']==['son-heung-min']
    step('/?favorites=1&select=choose')
    q('[data-action=star][data-id="kim-min-jae"]').first.click()
    assert get(events)['players']==['son-heung-min']
    q('.my-status [data-alert-player="kim-min-jae"]').wait_for()
    shot('home128','.my-status')
    q('.my-status [data-alert-player="kim-min-jae"]').click()
    assert '김민재' in q('#alertTitle93').inner_text()
    q('.actions93 button').last.click()
    assert get(events)['players']==['son-heung-min','kim-min-jae']
    assert not errors,errors
    print('Player alerts, explicit consent, favorite independence, calendar management and responsive widths passed')
    b.close()
