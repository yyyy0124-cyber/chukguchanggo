"""Exercise real club routes, current rosters, user settings and a failed request offline."""
import json,os,shutil
from playwright.sync_api import sync_playwright
from menu138 import serve
from verify55 import root

def read(path):
    return json.loads((root/path).read_bytes())

clubs=read('teams/data41/overseas166.json')
names=read('records/lookup104.json')['teams']
cal=read('teams/data41/subscriptions/players165.json')
base='https://cc.test'
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    p=b.new_page(timezone_id='UTC',reduced_motion='reduce',service_workers='block')
    p.clock.set_fixed_time(cal['day']+'T12:00:00+09:00')
    p.route('**/*',serve)
    p.set_default_timeout(9000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    q=p.locator
    def ready():
        q('#overview166[aria-busy="false"]').wait_for()
        assert not q('#retry166').count()
    def layout():
        assert p.evaluate("""()=>document.documentElement.scrollWidth<=innerWidth+1&&
          document.querySelector('.crumb166').getBoundingClientRect().top>=document.querySelector('header').getBoundingClientRect().bottom-1&&
          [...document.querySelectorAll('#club166 .box166')].every(n=>n.scrollWidth<=n.clientWidth+1)"""),p.url
    p.goto(base+'/teams/?league=players')
    for slug,d in clubs.items():
        anchor=q('a[href="/teams/'+slug+'/"][data-rank="'+str(d['line'][0])+'"]')
        anchor.wait_for()
        assert names[slug] in anchor.inner_text()
        assert p.evaluate("slug=>window.ccClubs30[slug].rank",slug)==[d['line'][i] for i in (0,3,8,7)]
    p.goto(base+'/news/')
    for slug in clubs:
        q('#gsearch').fill(names[slug])
        q('#gs-out .discovery-result a[href="/teams/'+slug+'/"]').first.wait_for()
    for slug,d in clubs.items():
        url='/teams/'+slug+'/'
        p.goto(base+url)
        ready()
        assert q('#club166 h1').inner_text()==names[slug]
        assert str(d['line'][0])+'위' in q('.points166').inner_text()
        assert q('.us166 td').last.inner_text()==str(d['line'][8])
        assert q('.results166 .fixture166').count()==len(d['recent'])
        for i,g in enumerate(d['recent']):
            assert q('.score166').nth(i).inner_text()==' – '.join(map(str,g['score']))
        assert q('.agenda166 .cap166 a').get_attribute('href')=='/records/schedule/'+slug+'/'
        players=q('.player166>a:first-child').evaluate_all("a=>a.map(e=>e.pathname.split('/')[3])")
        for pid in players:
            assert cal['players'].get(pid,d['id'])==d['id']
            assert q('a[href="/records/players/'+pid+'/"]').count()==1
        for width in [320,390,1366]:
            p.set_viewport_size({'width':width,'height':860})
            layout()
        if slug=='arouca':
            star=q('#follow166 button')
            star.focus()
            p.keyboard.press('Enter')
            p.reload()
            ready()
            assert star.get_attribute('aria-pressed')=='true'
            star.click()
        for pid in players:
            p.goto(base+'/players/atlas/'+pid+'/')
            q('a[href="'+url+'"]').first.wait_for()
    p.goto(base+'/teams/?club=2054260')
    p.wait_for_url(base+'/teams/brentford-u21/')
    ready()
    p.evaluate("localStorage.setItem('cc.spoiler.v1',JSON.stringify({on:true}))")
    p.reload()
    ready()
    assert not q('.score166,.points166').count()
    q('#show166').focus()
    p.keyboard.press('Enter')
    q('.points166').wait_for()
    assert q('#standings table').evaluate('t=>document.activeElement===t')
    p.evaluate("localStorage.removeItem('cc.spoiler.v1')")
    p.route('**/teams/data41/overseas166.json',lambda r:r.abort())
    p.goto(base+'/teams/arouca/')
    q('#retry166').wait_for()
    p.wait_for_function("document.querySelector('#overview166').getAttribute('aria-busy')==='false'")
    p.unroute('**/teams/data41/overseas166.json')
    q('#retry166').click()
    q('.points166').wait_for()
    ready()
    assert not errors,errors
    b.close()
    print('Verified',len(clubs),'clubs, player links, search, saved clubs, spoilers, retry and 320-1366px layout')
