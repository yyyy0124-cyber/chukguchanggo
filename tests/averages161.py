"""Player appearance windows, comparable statistics, mobile layout and spoiler controls."""
import json,os,shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
from menu138 import serve
from verify55 import root


def check(browser):
    p=browser.new_page(service_workers='block',reduced_motion='reduce',timezone_id='Asia/Seoul')
    p.set_default_timeout(9500)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)[:220]))
    p.route('**/*',serve)
    base='https://cc.test/players/'
    q=p.locator
    capture=os.getenv('CAPTURE161')
    def fit(selector,name):
        for width in [1366,390,320]:
            p.set_viewport_size({'width':width,'height':900})
            p.evaluate("w=>document.documentElement.dataset.theme=w===390?'dark':'light'",width)
            p.evaluate('document.fonts.ready')
            area=q(selector)
            area.wait_for()
            assert area.evaluate("""e=>document.documentElement.scrollWidth<=innerWidth+1&&e.scrollWidth<=e.clientWidth+1&&
                [...e.querySelectorAll('th,td')].every(c=>c.scrollWidth<=c.clientWidth+1)"""),(width,name)
            if capture:
                Path(capture).mkdir(parents=True,exist_ok=True)
                area.screenshot(path=str(Path(capture)/(name+str(width)+'.png')),animations='disabled',
                                style='#sg-bottomnav,#cc-head,#main-navigation{visibility:hidden!important}')
    for player,role,key in [('son-heung-min','공격수','shots'),('lee-kang-in','미드필더','chances'),('kim-min-jae','수비수','tackles')]:
        book=json.loads((root/'records/players'/player/'games135.json').read_bytes())
        p.goto(base+'season/?player='+player)
        q('#averages161 table').wait_for()
        assert role in q('#averages161 h3').inner_text()
        team,season=q('#period').input_value().split('@')
        apps=[g for g in book['games'] if g['team']==team and g['season']==season and g['status'] in ['선발','교체','출전']]
        assert apps
        cells=q('#averages161 [data-field='+key+'] td')
        for i,n in enumerate([5,10,len(apps)]):
            stats=[g['stats'][key] for g in apps[:n] if g['stats'].get(key) is not None]
            cell=cells.nth(i)
            assert int(cell.get_attribute('data-games'))==len(stats),(key,i,cell.inner_text(),stats)
            if stats:
                assert abs(float(cell.inner_text().splitlines()[0])-sum(stats)/len(stats))<.0051
            else:assert cell.inner_text()=='—'
    fit('#averages161','season')
    p.goto(base+'analysis/?player='+player+'&game='+apps[0]['id'])
    q('details.averages161 summary').click()
    assert q('details.averages161 tr[data-field=tackles]').count()==1
    fit('details.averages161','analysis')
    p.goto(base+'compare/?left=son-heung-min&right=lee-kang-in&third=kim-min-jae&fourth=hwang-hee-chan&mode=recent10')
    q('#stats .averages161 table').wait_for()
    for tr in q('#stats .averages161 tbody tr').all():
        ns=tr.locator('td').evaluate_all('cells=>cells.map(c=>+c.dataset.games)')
        assert len(ns)==4 and min(ns)>0 and len(set(ns))==1,ns
    q('[data-rate="1"]').click()
    p.wait_for_function("document.querySelector('#stats .averages161 h2')?.textContent.includes('90분당')")
    fit('#stats .averages161','compare')
    p.evaluate("""()=>{localStorage.setItem('cc.spoiler.v1','{"on":true}');document.dispatchEvent(new CustomEvent('cc-spoiler'))}""")
    assert q('.averages161').count()==0
    p.goto(base+'season/?player=kim-min-jae')
    q('#reveal').wait_for()
    assert q('#averages161').count()==0
    p.route('**/records/players/*/games135.json',lambda r:r.abort())
    q('#reveal').click()
    q('#averages161 table').wait_for()
    assert q('#averages161 tr[data-field=tackles] td').all_inner_texts()==['—']*3
    assert q('#averages161 tr[data-field=minutes] td').first.inner_text()!='—'
    assert not errors,errors
    p.close()
    print('Season, match and comparable averages passed on desktop, mobile, private mode and missing archive')


if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
        check(b)
        b.close()
