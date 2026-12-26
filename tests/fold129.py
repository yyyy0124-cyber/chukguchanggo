"""Offline checks for the home news, guides and mixed video previews."""
import os
import shutil
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from verify55 import path_for, root


def serve(route):
    url = urlsplit(route.request.url)
    if url.netloc != 'cc.test':
        return route.abort()
    path = path_for(url.path)
    if path.is_dir():
        path = path / 'index.html'
    if path.is_file() and path.is_relative_to(root):
        return route.fulfill(path=path)
    return route.fulfill(status=404, body='')


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    p = browser.new_page(viewport=dict(width=390, height=840), timezone_id='Asia/Seoul',
                         service_workers='block', reduced_motion='reduce')
    p.set_default_timeout(8500)
    p.route('**/*', serve)
    errors = []
    p.on('pageerror', lambda e: errors.append((e.stack or str(e))[:550]))
    p.clock.set_fixed_time('2026-12-26T14:35:00+09:00')
    p.goto('https://cc.test/')
    q = p.locator
    news = q('#sg-newslinks-sec .fold129')
    guides = q('#analysis21 .fold129')
    video = q('#sg-videos-sec .fold129')
    stories = q('#hr-news-list .hr-news:visible')
    saved = q('#hr-news-list .nr-save:visible')
    cards = q('#sg-videos-grid .video78:visible')
    guides.wait_for()
    video.wait_for()
    p.wait_for_load_state('networkidle')
    # Use the same renderer as a feed refresh, independent of daily archive availability.
    p.evaluate("""()=>window.renderHomeNewsLive(
        ['김민재','이강인','손흥민','황희찬','백승호','오현규'].map((name,i)=>({
            t:name+' 리그 경기 선발 출전',l:'https://www.yna.co.kr/view/AKR2026122600010'+i,
            src:'연합뉴스',d:Date.now()-i*60000,category:'korean'
        })))""")
    news.wait_for()
    for width in (320, 375, 390, 1440, 390):
        p.set_viewport_size(dict(width=width, height=840))
        mobile = width <= 760
        news.wait_for(state='visible' if mobile else 'hidden')
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert q('#sg-home button.fold129:visible').count() == (3 if mobile else 0)
        assert q('#analysis21 .read21').is_visible() != mobile
        assert stories.count() == saved.count() == (2 if mobile else 4)
        assert cards.count() == (2 if mobile else 4)
        if mobile:
            filters = q('#sg-newslinks-sec .hr-filters button')
            assert filters.evaluate_all('bs=>bs.every(b=>b.offsetWidth>=44&&b.offsetHeight>=44&&b.scrollWidth<=b.clientWidth+1)')
            assert filters.evaluate_all('bs=>new Set(bs.map(b=>b.offsetTop)).size') == (2 if width == 320 else 1)
            assert cards.evaluate_all('aa=>aa.map(a=>a.dataset.kind)') == ['videos', 'shorts']
            assert q('#sg-home .fold129').evaluate_all(
                'bs=>bs.every(b=>b.offsetHeight>=44&&document.getElementById(b.getAttribute("aria-controls")))')
    news.click()
    assert stories.count() == saved.count() == 4
    saved.last.click()
    assert saved.last.get_attribute('aria-pressed') == 'true'
    news.click()
    assert stories.count() == saved.count() == 2
    news.click()
    assert saved.last.get_attribute('aria-pressed') == 'true'
    q('[data-news-filter=korean]').click()
    assert stories.count() == saved.count() == 2
    news.click()
    assert stories.count() == saved.count() > 2
    guides.press('Enter')
    assert q('#analysis21 .read21 a:focus').count() == 1
    guides.click()
    assert not q('#analysis21 .read21').is_visible()
    video.click()
    assert cards.count() == 4
    for kind in ('videos', 'shorts'):
        q('#video-tabs78 [data-tab='+kind+']').click()
        assert video.is_hidden() and cards.count() >= 2
        assert cards.evaluate_all('(aa,k)=>aa.every(a=>a.dataset.kind===k)', kind)
    q('#video-tabs78 [data-tab=both]').click()
    assert video.is_visible() and cards.count() == 2
    assert q('#sg-videos-sec .sg-more').get_attribute('href')=='/videos/'
    assert q('#analysis21 .head21 a').get_attribute('href')=='/mag/'
    assert q('#leisure153').is_visible()
    p.evaluate("""()=>document.querySelector('#hr-news-list').replaceChildren()""")
    assert news.is_hidden()
    assert not errors, errors
    browser.close()
    print('Mobile news, bookmark pairing, guides, mixed videos and desktop expansion passed')
