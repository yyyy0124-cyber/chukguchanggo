"""Mobile record tabs, paging, deep links, history and the complete desktop view."""
from pathlib import Path
import os,shutil
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from verify55 import root,path_for

def route(r):
    u=urlsplit(r.request.url)
    if u.netloc!='cc.test':return r.abort()
    f=path_for(u.path)
    if f.is_dir():f=f/'index.html'
    if f.is_file() and f.is_relative_to(root):return r.fulfill(path=f)
    return r.fulfill(status=404,body='')

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    p=b.new_page(viewport={'width':390,'height':844},timezone_id='Asia/Seoul',service_workers='block',reduced_motion='reduce')
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)[:250]))
    p.set_default_timeout(6500)
    p.route('**/*',route)
    base='https://cc.test/records/'
    q=p.locator
    p.goto(base,wait_until='networkidle')
    tabs=q('#book99 [role=tab]')
    panels=q('#book99 section')
    visible=q('#book99 section:visible')
    cards=q('#book99 section:visible .entry99:visible')
    term=q('#book99 section:visible input')
    more=q('#book99 section:visible .more138')

    def layout(w,tag):
        p.set_viewport_size({'width':w,'height':844})
        if w>760:
            tabs.first.wait_for(state='hidden')
        else:
            tabs.first.wait_for()
            assert visible.count()==1
            assert tabs.evaluate_all('all=>all.every(b=>b.offsetHeight>=44)')
            assert term.evaluate('e=>e.offsetHeight>=44')
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(w,tag)
        assert panels.evaluate_all('all=>all.every(e=>e.scrollWidth<=e.clientWidth+1)'),(w,tag)
        if os.getenv('BOOK138_CAPTURE'):
            p.screenshot(path=Path(os.environ['BOOK138_CAPTURE'])/(tag+str(w)+'.png'))
        print(w,tag,p.evaluate('document.documentElement.scrollHeight'),flush=True)

    layout(390,'record-players')
    layout(320,'record-players')
    assert tabs.count()==3 and cards.count()==8
    assert visible.get_attribute('id')=='players'
    assert p.evaluate('document.documentElement.scrollHeight<2000')
    term.fill('황 희 찬')
    assert cards.count()==1 and '황희찬' in cards.first.inner_text()
    term.fill('없는 축구 선수')
    assert not cards.count() and visible.locator('.empty138').is_visible() and more.is_hidden()
    tabs.first.focus()
    tabs.first.press('ArrowRight')
    assert p.url.endswith('#matches') and tabs.nth(1).get_attribute('aria-selected')=='true'
    assert term.input_value()=='' and cards.count()==6
    layout(390,'record-games')
    def round_trip(panel,keyword,total):
        term.fill(keyword)
        more.click()
        assert cards.count()==total and keyword in cards.last.inner_text()
        mark=cards.last
        mark.evaluate("a=>a.scrollIntoView({block:'center',behavior:'instant'})")
        before=mark.bounding_box()['y']
        url=mark.get_attribute('href')
        mark.click()
        p.wait_for_url('**'+url)
        p.go_back()
        q('#'+panel).wait_for()
        p.wait_for_function("n=>document.querySelectorAll('#book99 section:not([hidden]) .entry99:not([hidden])').length===n",arg=total)
        assert term.input_value()==keyword
        assert cards.last.get_attribute('href')==url
        p.wait_for_function('(y)=>Math.abs([...document.querySelectorAll("#book99 section:not([hidden]) .entry99:not([hidden])")].at(-1).getBoundingClientRect().top-y)<4',arg=before)

    round_trip('matches','J1리그',12)
    tabs.last.click()
    assert p.url.endswith('#clubs104') and cards.count()==8
    term.fill('아 스 널')
    assert cards.count()==1 and cards.first.get_attribute('href')=='/records/schedule/arsenal/'
    round_trip('clubs104','프리미어리그',16)
    tabs.nth(1).click()
    assert visible.bounding_box()['y']>=tabs.first.bounding_box()['y']+44
    assert term.input_value()=='J1리그' and cards.count()==12
    p.goto(base+'#clubs104')
    q('#clubs104').wait_for()
    assert visible.get_attribute('id')=='clubs104'
    p.reload()
    tabs.first.wait_for()
    assert term.input_value()=='' and cards.count()==8
    layout(320,'record-clubs')
    for fragment in ('matches','players','clubs104'):
        p.goto(base+'#'+fragment)
        q('#'+fragment).wait_for()
        assert visible.get_attribute('id')==fragment
    layout(1366,'record-desktop')
    assert visible.count()==3 and not q('#book99 section a[hidden]').count()
    assert cards.count()==q('#book99 section .entry99').count()
    assert not errors,errors
    b.close()
    print('Mobile record tabs, paging, filters, navigation and restored position passed')
