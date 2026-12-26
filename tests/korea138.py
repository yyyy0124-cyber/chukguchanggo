"""Check the mobile ranking, news, favorites and return to a filtered list."""
import os
import shutil
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright
from verify55 import path_for, root


def route(request):
    url = urlsplit(request.request.url)
    if url.netloc != 'cc.test':
        return request.abort()
    path = path_for(url.path)
    if path.is_dir():
        path /= 'index.html'
    if path.is_file() and path.is_relative_to(root):
        return request.fulfill(path=path)
    return request.fulfill(status=404, body='')


url = 'https://cc.test/players/korean/'
players = '#results .rank-row'
news = '#results .story'
ranks_button = 'button[aria-controls="players138"]'
news_button = 'button[aria-controls="news138"]'


def check(page, width):
    page.set_viewport_size({'width': width, 'height': 844})
    page.goto(url)
    page.wait_for_selector('#order:enabled')
    page.evaluate('document.fonts.ready')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    for rows, limit in ((players, 6), (news, 4)):
        total = page.locator(rows).count()
        assert total > limit
        assert page.locator(rows + ':visible').count() == (total if width >= 1024 else limit)
    height = page.evaluate('document.documentElement.scrollHeight')
    print(width, 'px, height', height, flush=True)
    if width >= 1024:
        assert page.locator('.more138:visible, .back138:visible').count() == 0
        assert page.locator('.extra112').evaluate('el=>el.open')
        return

    # Neither shortcut should add a history entry before opening a player.
    page.click('.rank-count a')
    assert 60 < page.locator('#updates112').bounding_box()['y'] < 250
    page.click('.back138')
    assert 60 < page.locator('#rank138').bounding_box()['y'] < 250
    assert page.url == url
    for button, rows, limit in ((ranks_button, players, 6), (news_button, news, 4)):
        toggle = page.locator(button)
        assert toggle.bounding_box()['height'] >= 44
        toggle.press('Enter')
        assert toggle.get_attribute('aria-expanded') == 'true'
        assert page.locator(rows + ':visible').count() == page.locator(rows).count()
        assert page.locator(rows).nth(limit).evaluate('a=>a===document.activeElement')
        toggle.click()
        assert toggle.get_attribute('aria-expanded') == 'false'
        assert page.locator(rows + ':visible').count() == limit
        assert 60 < toggle.bounding_box()['y'] < 740

    page.select_option('#order', 'rating')
    page.select_option('#position', 'MF')
    page.click('.extra112 > summary')
    page.wait_for_selector('#trend43 select')
    page.click(ranks_button)
    page.click(news_button)
    link = page.locator(players).last
    link.evaluate("a=>a.scrollIntoView({block:'center',behavior:'instant'})")
    href, top, source = link.evaluate('a=>a.href'), link.bounding_box()['y'], page.url
    link.press('Enter')
    page.wait_for_url(href)
    page.go_back()
    page.wait_for_url(source)
    page.wait_for_selector('#order:enabled')
    assert page.input_value('#order') == 'rating' and page.input_value('#position') == 'MF'
    assert page.locator('.extra112').evaluate('el=>el.open')
    assert page.locator('.more138[aria-expanded=true]').count() == 2
    page.wait_for_function("""([href,top])=>{
        const a = document.activeElement
        return a.href===href && Math.abs(a.getBoundingClientRect().top-top)<5
    }""", arg=[href, top])
    page.select_option('#position', 'all')
    assert page.locator(players + ':visible').count() == 6
    assert page.locator(news + ':visible').count() == 4


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    page = browser.new_page(timezone_id='Asia/Seoul', service_workers='block')
    page.set_default_timeout(8000)
    page.route('**/*', route)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    for width in (1366, 320, 390):
        check(page, width)

    page.evaluate("""localStorage.setItem('cc.favoritePlayers.v1',JSON.stringify(['son-heung-min']))""")
    page.goto(url)
    page.wait_for_selector('#order:enabled')
    first = page.locator(players).first
    assert first.get_attribute('href') == '/players/son-heung-min/'
    assert page.locator(players + ':visible').count() == 7
    page.click('[data-saved-only]')
    assert page.locator(players + ':visible').count() == 1
    assert not page.locator(ranks_button).count()
    page.select_option('#position', 'DF')
    page.click('[data-clear-rank]')
    assert first.is_visible()
    assert not errors, errors
    print('Ranking and news toggles, shortcuts, back navigation, favorites and empty filter passed')
    browser.close()
