"""Exercise an in-play match, its overseas calendar alias and verified stream offline."""
import os
from pathlib import Path
import shutil
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright
from delivery146 import sample, game, start, origin, cors
from verify55 import path_for, root


def check(browser):
    event = 'pwatch152'
    match = sample(0)
    t = match['t']
    pair = ' vs '.join(match['names'])
    calendar = dict(day=t[:10], leagues={}, players={'lee-han-beom': match['a']},
                    teams={match['a']: [match['names'][0], 'club-brugge']},
                    events={event: [t, match['a'], '', match['league'], '', pair,
                                    '/match/?player=lee-han-beom&date='+t[:10]]})
    source = 'https://www.spotvnow.co.kr/football/schedule'
    stream = 'https://www.spotvnow.co.kr/live/fixture152'
    row = [t, 'official', 'spotv', source, '2030-04-03T18:50', pair, 'paid']
    rules = dict(matches={event: row}, streams={event: [t, pair, 'spotv', stream]})
    feed = {'_meta': {'form': {}, 'extra': {}}, game: match}
    errors = []
    ctx = browser.new_context(viewport={'width': 390, 'height': 870}, timezone_id='Asia/Seoul',
                              locale='ko-KR', reduced_motion='reduce', service_workers='block')

    def serve(route):
        u = urlsplit(route.request.url)
        if u.path.endswith('/pulse/lineups.json'):
            return route.fulfill(json=feed, headers=cors)
        if u.netloc != 'cc.test':
            return route.abort()
        if u.path == '/teams/data41/subscriptions/index.json':
            return route.fulfill(json=calendar)
        if u.path == '/watch/listings.json':
            return route.fulfill(json=rules)
        file = path_for(u.path)
        if file.is_dir():
            file = file / 'index.html'
        if file.is_relative_to(root) and file.is_file():
            return route.fulfill(path=file)
        return route.fulfill(status=404, body='')

    ctx.route('**/*', serve)
    p = ctx.new_page()
    p.on('pageerror', lambda exc: errors.append(str(exc)[:160]))
    p.clock.set_fixed_time(start)
    p.set_default_timeout(8500)
    q = p.locator

    def screen(name, selector):
        target = q(selector)
        for w in (320, 390, 768, 1440):
            p.set_viewport_size(dict(width=w, height=870))
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), (name, w)
            assert target.evaluate('e=>e.scrollWidth<=e.clientWidth+1'), (name, w)
            assert target.locator('[data-target="fixture"]').bounding_box()['height'] >= 44
            if os.getenv('WATCH152_SCREEN'):
                folder = Path(os.environ['WATCH152_SCREEN'])
                folder.mkdir(exist_ok=True, parents=True)
                target.screenshot(path=folder/f'{name}-{w}.png')

    # A current score on initial page load is not evidence of a final whistle.
    p.goto(origin+'/match/?day='+game)
    expect(q('#state44')).to_have_attribute('data-kind', 'in')
    panel = q('#broadcast-panel')
    expect(panel).to_contain_text('SPOTV NOW')
    expect(panel).to_contain_text('유료')
    expect(q('#broadcast-panel .broadcast-go')).to_have_attribute('href', stream)
    expect(q('#broadcast-panel .broadcast-refs a').last).to_have_attribute('href', '/watch/?date='+t[:10]+'#tv-event-'+event)
    q('.sp-strip').wait_for()
    expect(q('.sp-watch')).to_have_count(0)
    expect(q('#detail33')).not_to_contain_text('국내 편성은 확인되지 않았어요')
    screen('detail', '#broadcast-panel')
    p.evaluate("document.querySelector('#state44').dataset.kind='post'")
    expect(panel).to_have_count(0)
    expect(q('.sp-watch summary')).to_have_text('다시보기 찾기')
    expect(q('.sp-watch')).not_to_contain_text('중계 확정')
    p.goto(origin+'/watch/?date='+t[:10])
    expect(q('.tv-game .tv-brand')).to_have_text('SPOTV NOW')
    expect(q('#tv-direct')).to_be_visible()
    q('#tv-direct').click()
    expect(q('.tv-game .tv-go')).to_have_attribute('href', stream)
    expect(q('.tv-game .fee136')).to_have_text('유료')
    screen('guide', '.tv-game')
    q('#tv-direct').click()
    # An empty refresh can remove a stream but must not turn it into a withdrawal.
    rules.clear()
    p.evaluate("window.dispatchEvent(new Event('online'))")
    expect(q('.tv-tag')).to_have_text('기존 편성')
    expect(q('#tv-count')).to_have_text('1경기 · 기존 편성 1')
    expect(q('.tv-game .tv-brand')).to_have_text('SPOTV NOW')
    expect(q('.tv-go[data-target="fixture"]')).to_have_count(0)
    expect(q('.tv-game .fee136')).to_have_text('요금 미확인')
    expect(q('#tv-direct')).to_be_hidden()
    rules['matches'] = {event: [t, 'withdrawn', 'spotv', source, '2030-04-03T19:05', pair]}
    p.evaluate("window.dispatchEvent(new Event('online'))")
    expect(q('.tv-tag')).to_have_text('중계 편성 취소')
    expect(q('.tv-game .tv-go')).to_have_count(0)
    assert not errors, errors
    ctx.close()
    print('In-play provider, viewing link, fees and withdrawal passed at 320, 390, 768 and 1440 px')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
        check(b)
        b.close()
