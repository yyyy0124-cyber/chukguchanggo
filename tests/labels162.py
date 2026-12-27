"""Club labels must agree across the season filters, games and archived scorecards."""
import json, os, shutil, sys
from playwright.sync_api import sync_playwright
from menu138 import serve
from verify55 import root

sys.path.insert(0,str(root/'_editorial'))
from korean126 import localize

def read(path):
    return json.loads((root/path).read_bytes())

cases=[
    ('kim-min-su','8548',{'8597':'킬마녹','9927':'마더웰','7758':'야블로네츠'}),
    ('yang-min-hyeok','10001',{'1773':'OH 뢰번','9986':'스포르팅 샤를루아','6702':'로멀'}),
]
aliases=['Kilmarnock','Motherwell','머더웰','Blackburn','블랙번','Sporting Charleroi','샤를루아',
         'OH Leuven','Oud-Heverlee Leuven','Wrexham','Wolves','Motherwell U21','OH Leuven B','LAFC']
expected=['킬마녹','마더웰','마더웰','블랙번 로버스','블랙번 로버스','스포르팅 샤를루아','스포르팅 샤를루아',
          'OH 뢰번','OH 뢰번','렉섬','울버햄프턴','Motherwell U21','OH Leuven B','LAFC']

def check(browser):
    assert localize(dict(names=aliases))['names']==expected
    data=read('records/season135.json')
    assert all(k.isdecimal() and isinstance(v,str) and v for k,v in data['opponents'].items())
    errors=[]
    p=browser.new_page(service_workers='block',reduced_motion='reduce',timezone_id='Asia/Seoul')
    p.set_default_timeout(9000)
    p.on('pageerror',lambda error:errors.append(str(error)[:220]))
    p.route('**/*',serve)
    q=p.locator
    base='https://cc.test'
    for player,club,rivals in cases:
        url=base+f'/players/season/?player={player}&period={club}@2026/2027'
        p.goto(url)
        q('#oid').wait_for()
        assert p.evaluate('names=>names.map(window.ccKo44)',aliases)==expected
        for oid,name in rivals.items():
            assert q(f'#oid option[value="{oid}"]').text_content()==name
            q('#oid').select_option(oid)
            rows=q('.log a b').all_text_contents()
            assert rows and all(text.startswith(name+' ') for text in rows),(oid,rows)
        q('#oid').select_option('')
        for width in (1366,390,320):
            p.set_viewport_size(dict(width=width,height=880))
            p.evaluate('document.fonts.ready')
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(player,width)
            assert q('.log a b').evaluate_all('rows=>rows.every(n=>n.scrollWidth<=n.clientWidth+1)'),(player,width)
    p.goto(base+'/players/analysis/?player=yang-min-hyeok&game=5811808')
    p.wait_for_function("document.title.includes('스포르팅 샤를루아')")
    p.goto(base+'/records/')
    card=q('.entry99[href="/records/matches/5794006/"]')
    assert '애버딘 vs 셀틱' in card.text_content() and card.locator('small').count()==1
    p.goto(base+'/records/matches/5794006/')
    assert q('#book99 header h1').text_content()=='애버딘 vs 셀틱'
    assert q('.score99 > b').all_text_contents()==['애버딘','셀틱']
    # A stale supplement must not label unrelated games or create an analysis link.
    data['players']['yang-min-hyeok']['dates']['5811851']='2000-01-01'
    data['opponents']['1773']='다른 팀'
    p.route('**/records/season135.json',lambda route:route.fulfill(json=data))
    p.goto(base+'/players/season/?player=yang-min-hyeok&period=10001@2026/2027&oid=1773')
    q('#oid').wait_for()
    assert '다른 팀' not in q('#center').text_content()
    assert q('.log a[href$="/5811851"] b').text_content()=='OH 뢰번 ↗'
    assert not errors,errors
    p.close()
    print('Verified club names in player and match records, season layouts at 1366, 390 and 320px, and stale-data fallback.')

if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
        check(browser)
        browser.close()
