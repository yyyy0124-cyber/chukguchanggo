"""Test the calendar across midnight and New Year without outside requests."""
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from verify55 import path_for, root
import json
import os
import shutil


times = ('2031-12-31T17:59','2031-12-31T18:00','2032-01-01T05:59','2032-01-01T06:00')


def serve(route):
    u = urlsplit(route.request.url)
    if u.netloc != 'cc.test':
        return route.abort()
    f = path_for(u.path)
    if u.path == '/teams/data41/subscriptions/index.json':
        events = {str(9900100+i): [t,'a','b','47','','홈 vs 원정','/match/?fixture='+str(9900100+i)]
                  for i,t in enumerate(times)}
        return route.fulfill(json=dict(events=events, leagues={'47':'리그'}, players={}, teams={}))
    if u.path == '/watch/listings.json':
        return route.fulfill(json={'matches':{}})
    if u.path == '/teams/data41/season47/calendar.json':
        cal = json.loads(f.read_text(encoding='utf8'))
        for book in cal.values():
            book['games'] = []
        for i, kick in enumerate(times):
            book = cal['47' if i < 2 else '54']
            book['games'].append([kick, *list(book['teams'])[:2], '1-0' if i < 2 else '', str(9900100+i)])
        return route.fulfill(json=cal)
    if f.is_dir():
        f = f / 'index.html'
    if f.is_file() and f.is_relative_to(root):
        return route.fulfill(path=f)
    return route.fulfill(status=404, body='')


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    page = browser.new_page(timezone_id='Asia/Seoul', service_workers='block', reduced_motion='reduce')
    page.route('**/*', serve)
    page.set_default_timeout(8500)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.clock.set_fixed_time('2032-01-01T01:30:00+09:00')
    page.goto('https://cc.test/live/?night=1')
    page.wait_for_selector('#games39 .tile38')
    games = page.locator('#games39 .tile38')
    picker = page.locator('.bar92 input')
    assert picker.input_value() == '2031-12-31'
    assert sorted(games.evaluate_all('els=>els.map(a=>a.search)')) == ['?fixture=9900101','?fixture=9900102']
    assert page.locator('.switch39 button').all_text_contents() == ['진행 중 0','전체 2','예정 1','종료 1']
    header = page.locator('#games39 h2 button').first
    header.click()
    assert header.get_attribute('aria-expanded') == 'false'
    page.evaluate("document.dispatchEvent(new Event('cc-day'))")
    assert page.locator('#games39 .tile38:visible').count() == 1
    header.click()
    page.locator('.switch39 button').last.click()
    assert games.count() == 1 and '9900101' in games.first.get_attribute('href')
    page.locator('[aria-label="다음 날 경기"]').click()
    assert picker.input_value() == '2032-01-01' and 'date=2032-01-01' in page.url and 'night=' not in page.url
    page.locator('.tools39 button').first.click()
    page.reload()
    page.wait_for_selector('#games39 .tile38')
    assert games.count() == 2 and 'kr=1' in page.url
    assert page.locator('.tools39 button').first.get_attribute('aria-pressed') == 'true'
    for width in [320,360,390,768,1440]:
        page.set_viewport_size(dict(width=width,height=844))
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), width
        assert page.evaluate("[...document.querySelectorAll('.dates92 button,.tools39 button')].every(b=>!b.offsetWidth||b.offsetHeight>=44&&b.offsetWidth>=44)"), width
    page.goto('https://cc.test/')
    page.locator('#ticker91 button[data-by="1"]').click()
    assert page.locator('#ticker91 .day91 a').get_attribute('href') == '/live/?date=2032-01-02'
    # At 06:00 all three pages roll forward. The just-ended block is still reachable.
    q = page.locator
    page.clock.set_fixed_time('2032-01-01T06:00:00+09:00')
    q('#ticker91 [data-period=night]').click()
    assert '01.01 18:00' in q('#ticker91 .hours151').inner_text()
    page.goto('https://cc.test/live/?night=1&kr=1')
    picker.wait_for()
    assert picker.input_value()=='2032-01-01'
    q('.night-switch154').click()
    page.wait_for_selector('#games39 .tile38')
    assert picker.input_value()=='2031-12-31' and games.count()==2
    guide = q('.livebar111 a[href^="/watch/"]')
    q('#mine39').click()
    assert 'mine=1' in guide.get_attribute('href')
    q('#mine39').click()
    guide.click()
    page.wait_for_selector('#tv-count:text("2경기")')
    # Older kickoffs can be folded below the most recent match.
    ids = q('.tv-game').evaluate_all('es=>es.map(e=>e.dataset.event)')
    assert sorted(ids)==['9900101','9900102'], ids
    assert q('[data-time=lastnight]').get_attribute('aria-pressed')=='true'
    assert '12.31 18:00' in q('#tv-when').inner_text()
    for width in (320,390,768,1440):
        page.set_viewport_size(dict(width=width,height=840))
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), width
        assert q('.tv-tabs button').evaluate_all('es=>es.every(e=>e.scrollWidth<=e.clientWidth+1&&e.clientHeight>=44)'), width
    q('[data-time=night]').click()
    assert '01.01 18:00' in q('#tv-when').inner_text() and q('.tv-game').count()==0
    q('[data-time=lastnight]').click()
    q('.tv-nav a[href^="/live/"]').click()
    page.wait_for_selector('#games39 .tile38')
    assert games.count()==2 and 'night=last' in page.url and 'kr=1' in page.url
    q('[aria-label="다음 날 경기"]').click()
    assert guide.get_attribute('href')=='/watch/?date=2032-01-01&kr=1'
    guide.click()
    q('.tv-game').first.wait_for()
    assert q('.tv-nav a[href^="/live/"]').get_attribute('href')=='/live/?date=2032-01-01&kr=1'
    assert not errors, errors
    browser.close()
    print('Night boundaries, date links, folding, filters and calendar controls passed')
