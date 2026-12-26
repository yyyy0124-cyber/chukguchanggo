"""Player selection, totals, link state, screen sizes and local PNG rendering."""
import os,shutil,struct
from pathlib import Path
from urllib.parse import parse_qs,urlsplit
from playwright.sync_api import sync_playwright
from menu138 import serve
from verify55 import root

def validate_collection():
    import sys
    sys.path[:0]=[str(root),str(root/'_editorial')]
    from _editorial.compare139 import build,sync
    player=dict(id='139',profile=dict(team=10,ratings={'1':'8.0'}),recent=[['2025-01-01','상대',[2,1],90,1,0,1]])
    sample=dict(id=1,teamId=10,homeScore=1,awayScore=2,isHomeTeam=False,opponentTeamName='상대',playedInMatch=True,
                matchDate=dict(utcTime='2024-12-31T15:01:00Z'),leagueName='Test',minutesPlayed=90,goals=1,assists=0,ratingProps=dict(rating='8.0'))
    data=dict(id=139,primaryTeam=dict(teamId=10),recentMatches=[sample])
    row=build(player,data)
    assert row['games'][0][0]=='2025-01-01' and row['games'][0][4]=='2–1'
    for bad in (dict(data,id=140),dict(data,primaryTeam=dict(teamId=20)),dict(data,recentMatches=[dict(sample,minutesPlayed=89)]),
                dict(data,recentMatches=[dict(sample,ratingProps=dict(rating='5.0'))])):
        try:build(player,bad)
        except ValueError:pass
        else:raise AssertionError('mismatched identity or appearance accepted')
    calls=[]
    def offline(*args,**kwargs):
        calls.append(args[0])
        raise TimeoutError()
    current={'139':row}
    assert sync([player],current,fetch=offline)==current and not calls
    assert sync([dict(player,profile=dict(team=99))],current,fetch=offline)==current and len(calls)==1

def check(browser):
    page=browser.new_page(viewport={'width':390,'height':844},timezone_id='Asia/Seoul',service_workers='block',reduced_motion='reduce')
    page.set_default_timeout(9500)
    page.add_init_script("""(()=>{
      Object.defineProperty(navigator,'clipboard',{value:{writeText:async url=>window.copied139=url}})
      Object.defineProperty(navigator,'canShare',{value:({files})=>files[0].type==='image/png'})
      Object.defineProperty(navigator,'share',{value:async o=>window.shared139=[o.url,o.files[0].size]})
    })()""")
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)[:180]))
    page.route('**/*',serve)
    base='https://cc.test/players/compare/'
    page.goto(base)
    q=page.locator
    snap=os.getenv('CAPTURE139')
    def capture(name):
        if snap:page.screenshot(path=Path(snap)/('player-'+name+'.png'),animations='disabled')
    def ready(n):
        page.wait_for_function("""n=>document.querySelectorAll('#season thead th').length===n+1&&
            !document.querySelector('#save139').disabled""",arg=n)
    def ids():return q('#bios select').evaluate_all('a=>a.map(b=>b.value)')
    def fit(w):
        page.set_viewport_size({'width':w,'height':844})
        assert page.evaluate("""()=>{
           const table=document.querySelector('#season table')
           return document.documentElement.scrollWidth<=innerWidth&&table.getBoundingClientRect().right<=innerWidth&&
             [...document.querySelectorAll('#comparison button,#comparison select')].filter(e=>e.offsetWidth)
             .every(e=>e.offsetWidth>=44&&e.offsetHeight>=44)
        }"""),(w,page.evaluate("""[...document.querySelectorAll('#comparison button,#comparison select')].filter(e=>e.offsetWidth&&(e.offsetWidth<44||e.offsetHeight<44)).map(e=>[e.outerHTML.slice(0,100),e.offsetWidth,e.offsetHeight])"""))
    ready(2)
    pair=['son-heung-min','lee-kang-in']
    assert ids()==pair
    assert q('#third option[value="son-heung-min"]').is_disabled()
    q('#third').select_option('kim-min-jae')
    ready(3)
    assert ids()==pair+['kim-min-jae']
    fit(320)
    q('#fourth').select_option('hwang-hee-chan')
    ready(4)
    four=pair+['kim-min-jae','hwang-hee-chan']
    assert ids()==four and not q('#extra139 select').count()
    q('[data-count="10"]').click()
    ready(4)
    assert q('.trendBars46 button').count()==10
    q('[data-rate="1"]').click()
    ready(4)
    assert '최근 10경기 · 90분당' in q('#season h2').inner_text()
    assert q('#chart39 svg g.side3').count()==1
    assert '선발 비율' in q('#peer99').inner_text()
    for w in (320,390,1366):
        fit(w)
        page.evaluate('window.scrollTo(0,0)')
        capture(str(w))
        q('#season').evaluate("el=>el.scrollIntoView({block:'start',behavior:'instant'})")
        capture(str(w)+'-table')
    q('#copy').click()
    page.wait_for_function("window.copied139===location.href")
    params=parse_qs(urlsplit(page.url).query)
    assert [params[k][0] for k in ('left','right','third','fourth')]==four
    assert params['mode']==['recent10'] and params['rate']==['90']
    q('#share139').click()
    page.wait_for_function('window.shared139&&window.shared139[0]===location.href&&window.shared139[1]>5000')
    with page.expect_download() as info:q('#save139').click()
    file=info.value
    blob=file.path().read_bytes()
    assert blob[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>II',blob[16:24])==(1200,1116)
    if snap:file.save_as(Path(snap)/'player-card.png')
    q('#swap').click()
    ready(4)
    assert ids()==[four[1],four[0],*four[2:]]
    page.go_back()
    ready(4)
    assert ids()==four and '90분당' in q('#season h2').inner_text()
    q('#bios button').nth(1).click()
    ready(3)
    assert ids()==[four[0],*four[2:]]
    q('#position99').select_option('DF')
    ready(3)
    assert q('#bios .bioTop139 span').all_inner_texts()==['수비수']*3
    q('[data-count="0"]').click()
    q('[data-rate="0"]').click()
    ready(3)
    assert q('#peer99 table').count()==1
    q('#presets48 button').filter(has_text='홀란').click()
    ready(2)
    assert ids()==['737066','701154']
    q('[data-count="10"]').click()
    ready(2)
    assert q('#season thead th small').all_inner_texts()==['팀 10경기','팀 10경기']
    assert q('#season th small').count()==2
    fit(320)
    page.evaluate("""()=>{
      localStorage.setItem('cc.spoiler.v1','{"on":true}')
      document.dispatchEvent(new CustomEvent('cc-spoiler',{detail:true}))
    }""")
    assert not q('#stats table').count() and not q('#save139').is_visible()
    q('#reveal139').click()
    ready(2)
    page.reload()
    q('#reveal139').wait_for()
    assert not q('.trend46').count()
    page.evaluate("localStorage.removeItem('cc.spoiler.v1')")
    page.goto(base+'?left=lee-kang-in&right=lee-kang-in&third=bad&fourth=son-heung-min&mode=90')
    ready(2)
    assert ids()==pair[::-1] and '90분당' in q('#season h2').inner_text()
    assert 'fourth' not in page.url and 'third' not in page.url
    page.route('**/records/players/*/games135.json',lambda r:r.abort())
    page.goto(base+'?left=son-heung-min&right=lee-kang-in&mode=recent10')
    ready(2)
    assert '팀 5경기' in q('#season thead').inner_text()
    assert not errors,errors
    page.close()
    print('2–4 players, periods, per 90, positions, deep links, PNG, share, spoiler controls and missing archives passed')

if __name__=='__main__':
    validate_collection()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
        check(browser)
        browser.close()
