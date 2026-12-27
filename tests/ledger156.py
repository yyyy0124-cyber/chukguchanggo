"""Exercise both player record routes offline, with the same source as search."""
import os, json, shutil
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from verify55 import root, path_for

records=root/'records'
people=json.loads((records/'archive135.json').read_bytes())['players']
clubs=json.loads((records/'finder105.json').read_bytes())['clubHistory']
for player in people:
    key=player['id']
    assert clubs[key]=={g['id']:g['club'] for g in player['games'] if g.get('club')}
    for section in ('players','appearances'):
        html=(records/section/key/'index.html').read_text(encoding='utf8')
        assert '/records/ledger156.js?' in html and '/records/ledger156.css?' in html

def serve(route):
    u=urlsplit(route.request.url)
    if u.netloc!='cc.test':return route.abort()
    if offline and u.path.endswith('/games135.json'):return route.fulfill(status=503,body='')
    f=path_for(u.path)
    if f.is_dir():f=f/'index.html'
    if f.is_relative_to(root) and f.is_file():return route.fulfill(path=f)
    return route.fulfill(status=404,body='')

offline=False
errors=[]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    p=b.new_page(timezone_id='Asia/Seoul',service_workers='block',reduced_motion='reduce')
    p.route('**/*',serve)
    p.on('pageerror',lambda err:errors.append(str(err)))
    p.set_default_timeout(8500)
    q=p.locator
    base='https://cc.test/records/'
    cards=q('.game156')
    def check(rows,key):
        while q('.more156').is_visible():q('.more156').click()
        hrefs=cards.evaluate_all('links=>links.map(a=>a.getAttribute("href"))')
        assert hrefs==['/players/analysis/?player='+key+'&game='+g['id'] for g in rows],key
        assert q('.plot156 i').count()==sum(0<(g['stats'].get('rating') or 0)<=10 for g in rows)
    for player in people:
        key=player['id']
        p.goto(base+'players/'+key+'/',wait_until='domcontentloaded')
        q('#ledger156').wait_for()
        check(player['games'],key)
    print('Verified',sum(len(v['games']) for v in people),'analysis links across',len(people),'players',flush=True)
    key='kim-min-su'
    games=next(v['games'] for v in people if v['id']==key)
    p.goto(base+'appearances/'+key+'/')
    cards.first.wait_for()
    for width in (320,390,768,1440):
        p.set_viewport_size({'width':width,'height':860})
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        assert q('#ledger156').evaluate('el=>el.scrollWidth<=el.clientWidth+1')
        assert q('.filters156 select').evaluate_all('items=>items.every(el=>el.offsetHeight>=44)')
    def select(key,value):q('#ledger156 select[name='+key+']').select_option(value)
    row=next(g for g in games if g['id']=='5794016')
    for name,value in [('role','선발'),('season',row['season']),('month',row['date'][:7]),
                       ('opponent',row['opponent']),('competition',row['competition'])]:
        select(name,value)
    p.reload()
    cards.first.wait_for()
    assert '8.5' in cards.first.inner_text() and '73분' in cards.first.inner_text()
    select('role','결장')
    assert not cards.count() and '조건에 맞는 경기' in q('#ledger156').inner_text()
    q('.title156 button').click()
    select('role','결장')
    check([g for g in games if g['status'] in ('명단 제외','벤치 미출전')],key)
    q('.title156 button').click()
    q('.detail157 input').check()
    check([g for g in games if any(field in g['stats'] for field in ('touches','shots','passes','defensiveActions','chances'))],key)
    assert 'detail=1' in p.url
    q('.title156 button').click()
    assert not q('.detail157 input').is_checked()
    select('month','2026-12')
    cards.first.click()
    p.wait_for_function("document.querySelector('#game127')?.value==='5794016'")
    p.go_back()
    q('#ledger156').wait_for()
    assert q('select[name=month]').input_value()=='2026-12'
    p.evaluate("localStorage.setItem('cc.spoiler.v1',JSON.stringify({on:true}))")
    p.goto(base+'players/'+key+'/')
    q('.reveal99').wait_for()
    assert not q('#ledger156').is_visible()
    q('.reveal99').click()
    cards.first.wait_for()
    p.evaluate("localStorage.removeItem('cc.spoiler.v1')")
    offline=True
    p.goto(base+'players/'+key+'/')
    retry=p.get_by_text('전체 경기 다시 불러오기',exact=True)
    retry.wait_for()
    assert q('.game99').first.is_visible()
    offline=False
    retry.click()
    cards.first.wait_for()
    assert not errors,errors
    b.close()
print('Player filters, restore, empty results, deep links, spoiler and retry passed')
