"""Go from the Korean search box to the right league, team and kickoff window."""
import json
import os
import shutil
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright
from menu138 import serve
from verify55 import root


def check(browser):
    date = '2026-12-27'
    book = json.loads((root / 'teams/data41/subscriptions/index.json').read_bytes())
    book.update(events={}, aliases={}, clubFixtures=[])
    for mid, clock in [('700002', '04:00'), ('700001', '01:30'), ('700003', '06:00')]:
        book['events'][mid] = ['2026-12-28T' + clock, '9825', '10260', '47', '',
                               '아스널 vs 맨유', '/match/?fixture=' + mid]
    data = {'/teams/data41/subscriptions/index.json': book,
            '/records/analysis102/clubs.json': {
                '9825': dict(slug='arsenal', league='프리미어리그', rankDay=date, rank=[1, 16, 37]),
                '10260': dict(slug='man-utd', league='프리미어리그', rankDay=date, rank=[20, 16, 11])}}

    def route(r):
        u = urlsplit(r.request.url)
        if u.netloc == 'cc.test' and u.path in data:
            return r.fulfill(json=data[u.path])
        return serve(r)

    page = browser.new_page(service_workers='block', reduced_motion='reduce', timezone_id='America/New_York')
    page.clock.set_fixed_time(date + 'T14:00:00+09:00')
    page.route('**/*', route)
    page.set_default_timeout(8000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    field = page.locator('#gsearch')
    panel = page.locator('#gs-out')
    links = panel.locator('.discovery-result a')
    top = links.first

    def query(text, path):
        field.fill(text)
        page.wait_for_function("window.ccFinder70 && document.querySelector('#gs-out').getAttribute('aria-busy')==='false'")
        expect(top).to_have_attribute('href', path)
        assert panel.evaluate('e=>e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().right<=innerWidth+1'), text
        return top.inner_text()

    def spoiler(on):
        page.evaluate("""on=>{
          localStorage.setItem('cc.spoiler.v1', JSON.stringify({on}))
          document.dispatchEvent(new Event('cc-spoiler'))
        }""", on)

    for width in (320, 390, 1366):
        page.set_viewport_size(dict(width=width, height=844))
        page.goto('https://cc.test/news/')
        assert '01:30' in query('내일 새벽 축구', '/match/?fixture=700001')
        expect(links).to_have_count(2)
        expect(links.last).to_have_attribute('href', '/match/?fixture=700002')
        assert '04:00' in links.last.inner_text() and '06:00' not in panel.inner_text()
        assert '등록된 경기' in query('모레 새벽 축구', '/watch/?date=2026-12-29')
        for name, code in [('프리메이라리가', 61), ('프리미어리그 2', 9084), ('프리메라리가', 87)]:
            query(name + ' 순위', f'/competitions/{code}/#standings')
            expect(links).to_have_count(1)
        assert '승점 37' in query('아스널 순위', '/competitions/47/?team=arsenal#standings')
        spoiler(True)
        assert '승점' not in top.inner_text() and '결과 숨김' in top.inner_text()
        spoiler(False)
        assert '승점 11' in query('맨유 순위', '/competitions/47/?team=man-utd#standings')
        field.press('Enter')
        page.locator('#standings [data-team="10260"][aria-pressed=true]').wait_for()
        page.goto('https://cc.test/news/')
        query('브렌트퍼드 U21 순위', '/competitions/9084/?team=brentford-u21#standings')
        top.click()
        page.locator('#standings [data-team="2054260"][aria-current=true]').wait_for()
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    assert not errors, errors
    page.close()
    print('Verified timed searches, standings, spoiler mode and selected teams at three widths.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.environ.get('BROWSER_BIN') or shutil.which('google-chrome'))
        check(b)
        b.close()
