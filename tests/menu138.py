"""Shortcuts share the main menu's focus behavior and never cover the last row."""
import os, shutil
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from verify55 import root,path_for

def serve(route):
    u=urlsplit(route.request.url)
    if u.netloc!='cc.test':return route.abort()
    f=path_for(u.path)
    if f.is_dir():f=f/'index.html'
    if f.is_file() and f.is_relative_to(root):return route.fulfill(path=f)
    return route.fulfill(status=404,body='')

def check(browser):
    p=browser.new_page(viewport=dict(width=390,height=844),has_touch=True,service_workers='block',reduced_motion='reduce')
    p.set_default_timeout(8000)
    p.route('**/*',serve)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)[:230]))
    q=p.locator
    p.goto('https://cc.test/')
    q('#details42').wait_for(state='attached')
    quick=q('#sg-bottomnav .quick138')
    box=q('#directory65')
    for w,h in [(320,650),(390,844),(667,320)]:
        p.set_viewport_size(dict(width=w,height=h))
        assert q('#sg-bottomnav').evaluate("""nav=>nav.scrollWidth<=innerWidth&&
            [...nav.children].every(b=>{const r=b.getBoundingClientRect()
             return r.width>=44&&r.height>=44&&b.scrollWidth<=b.clientWidth+1&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})""")
        quick.tap()
        box.wait_for()
        assert box.get_attribute('aria-label')=='바로가기'
        assert box.evaluate("""el=>el.scrollWidth<=el.clientWidth+1&&[...el.querySelectorAll('a')].every(a=>a.offsetHeight>=44&&a.scrollWidth<=a.clientWidth+1)""")
        for url in ('/records/','/videos/','/players/compare/','/watch/','/my/','/records/roundups/'):
            assert box.locator('a[href="'+url+'"]').count()==1
        if os.getenv('CAPTURE138'):p.screenshot(path=Path(os.environ['CAPTURE138'])/f'quick-{w}.png')
        p.keyboard.press('Escape')
        box.wait_for(state='hidden')
        assert quick.evaluate('b=>b===document.activeElement')
    p.set_viewport_size(dict(width=390,height=844))
    q('.more42').tap()
    assert box.get_attribute('aria-label')=='전체 메뉴' and box.locator('a').count()==24
    p.keyboard.press('Escape')
    q('#moreHome42 button').nth(1).click()
    q('[data-news-filter=korean]').click()
    quick.tap()
    box.locator('a[href="#details42"]').tap()
    q('#details42[open]').wait_for()
    assert p.evaluate("document.activeElement.matches('#details42 summary')")
    link=q('#details42 a[href="/players/minutes/"]').first
    link.scroll_into_view_if_needed()
    y=link.bounding_box()['y']
    link.click()
    p.wait_for_url('**/players/minutes/')
    p.go_back()
    q('#details42[open]').wait_for()
    p.wait_for_function("""y=>Math.abs(document.querySelector('#details42 a[href="/players/minutes/"]').getBoundingClientRect().y-y)<10""",arg=y)
    assert q('#sg-home').get_attribute('data-room')=='magazine'
    assert q('[data-news-filter=korean]').get_attribute('aria-pressed')=='true'
    quick.tap()
    box.locator('a[href="/records/"]').tap()
    p.wait_for_url('**/records/')
    quick.tap()
    assert box.locator('[aria-current=page]').inner_text()=='기록실'
    assert not box.locator('a[href="#details42"]').count()
    p.keyboard.press('Escape')
    p.set_viewport_size(dict(width=1366,height=900))
    assert quick.is_hidden() and not errors,errors
    p.close()
    print('Quick links, keyboard dismissal, home filters, scroll, and desktop layout passed')

if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
        check(b)
        b.close()
