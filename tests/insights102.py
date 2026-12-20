"""Verify analysis links, retry, masking and small screens with local assets only."""
import os
import shutil
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from verify55 import path_for, root

failed = set()
errors = []


def serve(route):
    u = urlsplit(route.request.url)
    if u.netloc != 'cc.test':
        return route.abort()
    if u.path in ['/records/analysis102/players.json', '/records/analysis102/clubs.json'] and u.path not in failed:
        failed.add(u.path)
        return route.fulfill(status=503, body='')
    f = path_for(u.path)
    if f.is_dir():
        f = f/'index.html'
    if f.is_file() and f.is_relative_to(root):
        return route.fulfill(path=f)
    return route.fulfill(status=404, body='')


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    p = browser.new_page(viewport=dict(width=320, height=850), timezone_id='Asia/Seoul', service_workers='block')
    p.on('pageerror', lambda e: errors.append(str(e)[:200]))
    p.set_default_timeout(8000)
    p.route('**/*', serve)

    def check(selector):
        p.wait_for_selector(selector)
        for width in [320, 390, 768, 1280]:
            p.set_viewport_size(dict(width=width, height=850))
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), width
        p.set_viewport_size(dict(width=320, height=850))
        for on in ['true', 'false']:
            p.evaluate("""on=>{
              localStorage.setItem('cc.spoiler.v1',JSON.stringify({on}))
              document.dispatchEvent(new CustomEvent('cc-spoiler',{detail:on}))
            }""", on == 'true')
            assert p.locator(selector).first.is_visible() == (on == 'false')

    p.goto('https://cc.test/players/lee-kang-in/')
    p.locator('a.report102').click()
    p.locator('#players102 button', has_text='다시 불러오기').click()
    assert p.locator('#players102 select').input_value() == 'lee-kang-in'
    p.locator('#players102 button', has_text='평점').click()
    check('#players102 .plot102')
    p.locator('#players102 button', has_text='시즌 전체').click()
    p.wait_for_selector('#players102 a[href="/records/players/lee-kang-in/"]')
    p.locator('#players102 select').select_option('son-heung-min')
    assert 'analysis=son-heung-min' in p.url
    assert not p.locator('#players102 a[href="/records/players/lee-kang-in/"]').count()
    p.goto('https://cc.test/teams/man-utd/?tab=analysis')
    p.locator('#club71-analysis button', has_text='다시 불러오기').click()
    check('#club71-analysis .tile102')
    p.locator('#club71-analysis button', has_text='부상').click()
    p.wait_for_selector('#club71-absent:visible')
    p.go_back()
    p.wait_for_selector('#club71-analysis:visible')
    assert len(failed) == 2 and not errors, errors
    browser.close()
    print('Player switch, club deep link, retry, result masking and widths passed')
