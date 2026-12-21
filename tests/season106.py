"""Local browser checks for the overseas player data centre."""
from pathlib import Path
from urllib.parse import urlsplit
import os,shutil,json
from playwright.sync_api import sync_playwright
from verify55 import root,path_for

def check(browser):
    errors=[]
    offline=set()
    base='https://cc.test/players/season/'
    dest='/teams/data41/season47/ledger106.json'
    ledger=json.loads(path_for(dest).read_bytes())
    outdir=os.environ.get('SEASON_CAPTURE')
    if outdir:Path(outdir).mkdir(parents=True,exist_ok=True)
    def serve(route):
        u=urlsplit(route.request.url)
        if u.netloc!='cc.test' or u.path in offline:return route.abort()
        f=path_for(u.path)
        if f.is_dir():f=f/'index.html'
        if f.is_file() and f.is_relative_to(root):return route.fulfill(path=f)
        return route.fulfill(status=404,body='')
    page=browser.new_page(viewport={'width':390,'height':860},service_workers='block',timezone_id='Asia/Seoul')
    page.set_default_timeout(7000)
    page.route('**/*',serve)
    page.on('pageerror',lambda error:errors.append(str(error)[:150]))
    def capture(name):
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(name,page.url)
        assert page.eval_on_selector_all('#center section','els=>els.every(e=>e.scrollWidth<=e.clientWidth+1)'),name
        if outdir:page.screenshot(path=str(Path(outdir)/(name+'.png')))
    q=page.locator
    def tab(view):q('#center nav a[href="?view='+view+'"]').click()
    page.goto(base)
    q('#year').wait_for()
    assert q('.rank tbody tr').count()==len(ledger)
    capture('ranking')
    q('#sort').select_option('goal')
    q('#year').select_option(index=1)
    assert q('.rank tbody tr').count()
    q('#year').select_option('')
    q('.person[href*="lee-kang-in"]').first.click()
    q('.log').wait_for()
    assert '이강인' in q('#center h2').inner_text()
    capture('player')
    q('#center h3').first.evaluate("el=>el.scrollIntoView({block:'start',behavior:'instant'})")
    page.wait_for_timeout(300)
    capture('monthly')
    q('#center summary').click()
    assert q('.rivals tbody tr').count()>0
    assert sum(int(n) for n in q('.rivals tbody td:nth-child(2)').all_text_contents())==q('.log .played').count()
    q('#center summary').click()
    q('#oid').select_option(index=1)
    assert q('.log li').count()>0
    assert len(set(q('.log b').all_text_contents()))==1
    q('#role').select_option(index=1)
    q('#player').select_option('hwang-in-beom')
    assert q('#oid').input_value()=='' and q('#role').input_value()==''
    assert q('#player').input_value()=='hwang-in-beom'
    q('#month').select_option(index=1)
    month=q('#month').input_value()
    assert all(d.startswith(month) for d in q('.log a small').all_text_contents())
    q('#period').select_option(index=1)
    page.go_back()
    assert q('#sort').input_value()=='goal'
    tab('form')
    capture('form')
    q('#direction').select_option('down')
    assert all(float(v)<0 for v in q('#center tbody td.key').all_text_contents())
    tab('xi')
    q('#range').select_option('month')
    assert q('.field a,.field span').count()==11
    assert len(set(q('.field a').evaluate_all('a=>a.map(x=>x.href)')))==q('.field a').count()
    q('.field').evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})")
    page.wait_for_timeout(300)
    capture('monthly-xi')
    q('#when').select_option(index=1)
    q('#range').select_option('')
    for width in (320,1280):
        page.set_viewport_size({'width':width,'height':940})
        page.evaluate('v=>document.documentElement.dataset.theme=v','dark' if width==320 else 'light')
        for view in ('rank','player','form','xi'):
            tab(view)
            capture(view+str(width))
    page.evaluate("localStorage.setItem('cc.spoiler.v1',JSON.stringify({on:true}));document.dispatchEvent(new CustomEvent('cc-spoiler'))")
    q('#reveal').wait_for()
    page.goto(base+'?player=lee-kang-in')
    q('#reveal').wait_for()
    assert not q('#center .log').count()
    q('#reveal').click()
    q('.log').wait_for()
    page.evaluate("localStorage.removeItem('cc.spoiler.v1')")
    offline.add(dest)
    page.reload()
    q('#retry').wait_for()
    offline.clear()
    q('#retry').click()
    q('.log').wait_for()
    assert not errors,errors
    page.close()
    print('Season rankings, logs, filters, navigation, XI, responsive layout, spoilers and recovery passed')

if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
        check(browser)
        browser.close()
