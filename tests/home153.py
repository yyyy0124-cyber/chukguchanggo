"""Navigation, ordering and de-duplication on the compact home page."""
import os
import shutil
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright
from verify55 import path_for, root


def local(route):
    url = urlsplit(route.request.url)
    if url.netloc != 'cc.test':
        return route.abort()
    f = path_for(url.path)
    if f.is_dir():
        f = f / 'index.html'
    if f.is_file() and f.is_relative_to(root):
        return route.fulfill(path=f)
    return route.fulfill(status=404, body='')


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('BROWSER_BIN') or shutil.which('google-chrome'))
    page = browser.new_page(timezone_id='Asia/Seoul', reduced_motion='reduce', service_workers='block')
    page.route('**/*', local)
    page.set_default_timeout(9500)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    q = page.locator
    page.goto('https://cc.test/')
    q('#focus24 .person42').first.wait_for()
    q('#ticker91 .day91').wait_for()
    assert q('#match-centre').is_hidden()
    assert not q('#matchrail42,#board38,#details42,#moreHome42,#fx-home,#purpose-start,#sg-transfer-sec').count()
    assert q('#my-home').is_hidden()
    assert q('#analysis21 .head21 a').get_attribute('href') == '/mag/'
    assert q('#end117 #channels153 a').count() == 3
    assert q('#end117 #install34 summary').count() == 1
    assert q('#end117 :is(a[href="/privacy.html"],a[href="/terms.html"],a[href="/player-photos/"])').count() == 3
    assert q('#sg-videos-sec nav').count() == 0
    for w in [320, 390, 768, 1024, 1440]:
        page.set_viewport_size({'width':w,'height':860})
        page.evaluate('document.fonts.ready')
        assert page.evaluate("""()=> {
          const rect=s=>document.querySelector(s).getBoundingClientRect()
          // The full-width strip overlaps the cover by its bottom padding on mobile.
          const reading=document.querySelector('#lead42[data-reading]')
          const middle=reading?['#reports91','#ticker91','.short153']:['#ticker91','.short153','#reports91']
          const sections=['#kr121 .krCard','#lead42 .press',...middle,'#sg-newslinks-sec','#sg-videos-sec','#leisure153','#end117']
          const boxes=sections.map(rect)
          return document.documentElement.scrollWidth<=innerWidth+1 &&
            boxes.every((r,i)=>r.width>0 && (!i || r.top>=boxes[i-1].bottom-1)) &&
            rect('#focus24').bottom<=rect('#sg-newslinks-sec').top+1 &&
            [...document.querySelectorAll('.short153 a,#leisure153 a,#channels153 a')].every(a=>
               a.clientHeight>=44 && a.scrollWidth<=a.clientWidth+1) &&
            (innerWidth>940 ? Math.abs(rect('#play100').top-rect('#tools123').top)<1 :
                rect('#play100').top>=rect('#tools123').bottom)
        }"""), w
    page.set_viewport_size({'width':390,'height':844})
    # Repeated visits to a game must not clone its link in the tool shelf.
    page.evaluate("""()=>{
      localStorage.setItem('cc.recent.v1',JSON.stringify({enabled:true,items:[
       {path:'/tools/predict/',title:'승부 예측',visits:3,time:Date.now()}]}))
      document.dispatchEvent(new Event('cc-history'))
    }""")
    assert q('#leisure153 a').evaluate_all('aa=>new Set(aa.map(a=>a.pathname)).size===aa.length')
    for kind, path in [('videos','/videos/long/'),('shorts','/videos/shorts/'),('both','/videos/')]:
        q('#video-tabs78 [data-tab='+kind+']').click()
        assert q('#sg-videos-sec .sg-more').get_attribute('href') == path
    q('.short153 [data-panel=calendar]').click()
    q('#hub47 select').first.wait_for()
    q('#games42 button').nth(1).click()
    assert q('#match-centre').get_attribute('data-mode') == 'table'
    assert q('.short153 [data-panel=table]').get_attribute('aria-expanded') == 'true'
    assert q('.short153 [data-panel=calendar]').get_attribute('aria-expanded') == 'false'
    page.keyboard.press('Escape')
    assert q('#match-centre').is_hidden()
    assert page.evaluate("document.activeElement.matches('.short153 [data-panel=calendar]')")
    page.goto('https://cc.test/?view=calendar#matches')
    q('#hub47 select').first.wait_for()
    assert q('#match-centre').is_visible()
    assert not errors, errors
    browser.close()
print('Compact home layout, unique destinations, footer, filters and league controls passed')
