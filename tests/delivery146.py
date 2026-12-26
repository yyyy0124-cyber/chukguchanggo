"""Replay a goal, correction, old batch and outage on the actual public pages."""
from datetime import datetime, timedelta, timezone
import os
import shutil
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright
from verify55 import path_for, root


origin = 'https://cc.test'
slots = 'https://raw.githubusercontent.com/yyyy0124-cyber/chukguchanggo/live-scores-147/pulse/live146/'
start = datetime(2030, 4, 3, 10, 6, 45, tzinfo=timezone.utc)
game = '980146001'
home = '클럽 브뤼헤'
cors = {'Access-Control-Allow-Origin': '*'}


def instant(offset):
    return start + timedelta(seconds=offset)


def slot(offset):
    return slots + f'{int(instant(offset).timestamp()) // 10 % 72:02d}.json'


def sample(offset, goal=False):
    when = instant(offset - 2)
    return dict(t='2030-04-03T19:00', a='8342', b='9986', c='x40',
                league='벨기에 프로리그', names=[home, '스포르팅 샤를루아'],
                source='FotMob', u='/matches/test-vs-away/fixture#' + game,
                kr=[[0, '1232253', '이한범', home, 'lee-han-beom', '선발']],
                events=[[6, 0, 0, '득점', '이한범', '']] if goal else [],
                stats=[], out=[], state='in', score=[int(goal), 0], clock=f'{when.minute}′',
                checked=when.isoformat(), collectedAt=when.isoformat(), complete=True)


def batch(offset, goal=False):
    return {'_meta': {'live146': 1, 'publishedAt': instant(offset - 1).isoformat()},
            game: sample(offset, goal)}


def check(browser, width, path, selector):
    ctx = browser.new_context(viewport={'width': width, 'height': 900}, timezone_id='Asia/Seoul',
                              is_mobile=width < 600, has_touch=width < 600,
                              locale='ko-KR', reduced_motion='reduce', service_workers='block')
    page = ctx.new_page()
    page.set_default_timeout(7000)
    errors, requests = [], []
    page.on('pageerror', lambda e: errors.append(e.stack or str(e)))
    frozen = {'_meta': {'form': {}, 'extra': {}}, game: sample(0)}
    feeds = {slot(10): batch(10, True), slot(20): batch(20), slot(30): batch(10, True)}

    def serve(route):
        url = route.request.url
        u = urlsplit(url)
        if url.startswith(slots):
            requests.append(url)
            if url in feeds:
                return route.fulfill(json=feeds[url], headers=cors)
            return route.fulfill(status=404, body='', headers=cors)
        if u.path.endswith('/pulse/lineups.json'):
            return route.fulfill(json=frozen, headers=cors)
        if u.netloc != 'cc.test':
            return route.abort()
        f = path_for(u.path)
        if f.is_dir():
            f = f / 'index.html'
        if f.is_relative_to(root) and f.is_file():
            return route.fulfill(path=f)
        return route.fulfill(status=404, body='')

    ctx.route('**/*', serve)
    page.clock.install(time=instant(-60))
    page.clock.pause_at(start)
    page.goto(origin + path)
    page.evaluate('ccLineups.ready')
    score = page.locator(selector)
    sep = ' : ' if path == '/' else ' – '
    expect(score).to_be_visible()
    expect(score).to_have_text('0' + sep + '0')
    assert slot(0) in requests, (width, path, requests)

    # Exercise the real interval. The legacy file never changes. The old goal
    # delivered after the correction is still within the valid 90-second window.
    page.evaluate("""key => document.addEventListener('cc-day', () => {
        document.documentElement.dataset.sample146 = ccLineups.records()[key].collectedAt
    })""", game)
    for offset in (10, 20, 30, 40):
        page.evaluate('delete document.documentElement.dataset.sample146')
        with page.expect_response(slot(offset)) as response:
            page.clock.fast_forward(10000)
        assert response.value.status == (404 if offset == 40 else 200)
        expect(page.locator('html')).to_have_attribute(
            'data-sample146', sample(min(offset, 20))['collectedAt'])
        expect(score).to_be_visible()
        expect(score).to_have_text(('1' if offset == 10 else '0') + sep + '0')
        if path == '/':
            goal = page.locator('#ticker91 .goal144')
            if offset == 10:
                expect(goal).to_contain_text('이한범 골')
            else:
                expect(goal).to_have_count(0)
        assert not errors, errors
    ctx.close()
    print(f'Passed {width}px {path}', flush=True)


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
        for w in (1440, 390):
            check(browser, w, '/', f'#ticker91 [data-match-id="{game}"] .center144 strong')
            check(browser, w, '/live/?date=2030-04-03', f'#games39 a[href*="{game}"] .teams38 strong')
            check(browser, w, '/match/?day=' + game, '.hero33 .duo33 > b')
        browser.close()
