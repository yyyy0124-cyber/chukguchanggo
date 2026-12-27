"""Local replay of a late fixture player, a link change and a broadcaster correction."""
import os
import shutil
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright
from verify55 import path_for, root


def verify(browser):
    t, checked = '2031-01-01T00:10', '2030-12-31T23:55'
    pair, who = 'FC 포르투 vs CD 나시오날', 'hwang-in-beom'
    source = 'https://www.spotvnow.co.kr/football/schedule'
    stream = 'https://www.spotvnow.co.kr/live/fixture163'
    game = [t, '9773', '10214', 'cup', '', pair, '/match/?game=123']
    data = dict(players={who: '9773'}, teams={}, leagues={}, events={'123': game})
    fixture = dict(kickoff=t+':00+09:00', opponent='CD 나시오날', venue='홈', competition='컵',
                   key=123, source=source, checked=checked,
                   broadcast=dict(type='guide', name='SPOTV NOW', url=source))
    player = dict(id=who, name='황인범', club='FC 포르투', goals=0, assists=0, apps=0, fixtures=[fixture])
    listing = [t, 'official', 'spotv', source, checked, pair, 'paid']
    rules = dict(matches={'123': listing})
    errors = []
    p = browser.new_page(service_workers='block', timezone_id='America/Los_Angeles',
                         reduced_motion='reduce', viewport={'width': 390, 'height': 870})
    p.on('pageerror', lambda exc: errors.append(str(exc)))
    p.set_default_timeout(8500)
    p.clock.install(time=checked+':00+09:00')

    def serve(route):
        url = urlsplit(route.request.url)
        if url.netloc != 'cc.test':
            return route.abort()
        if url.path.endswith('/subscriptions/index.json'):
            return route.fulfill(json=data)
        if url.path == '/players/overseas.json':
            return route.fulfill(json={'players': [player]})
        if url.path == '/watch/listings.json':
            return route.fulfill(json=rules)
        f = path_for(url.path)
        if f.is_dir():
            f = f/'index.html'
        if f.is_relative_to(root) and f.is_file():
            return route.fulfill(path=f)
        return route.abort()

    def layout(selector):
        for width in (320, 390, 1440):
            p.set_viewport_size({'width': width, 'height': 870})
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), (selector, width)
            assert p.locator(selector).evaluate('el=>el.scrollWidth<=el.clientWidth+1'), (selector, width)

    p.route('**/*', serve)
    q = p.locator
    p.goto('https://cc.test/watch/?view=week')
    q('[data-watch-for]').click()
    expect(q('.fee136')).to_have_text('유료')
    expect(q('#tv-direct')).to_be_hidden()
    rules['streams'] = {'123': [t, pair, 'spotv', stream]}
    for suffix, message in [('', '시청 링크 공개'), ('b', '시청 링크 변경')]:
        rules['streams']['123'][3] = stream+suffix
        q('[data-watch-for]').focus()
        p.clock.fast_forward(61000)
        expect(q('.tvChanges126 a')).to_contain_text(message)
        expect(q('.tv-game .tv-go')).to_have_attribute('href', stream+suffix)
        expect(q('[data-watch-for]')).to_be_focused()
        layout('.tvChanges126')
        q('.tvChanges126 button').click()
    p.goto('https://cc.test/players/schedule/?player='+who)
    expect(q('.fx-tv a').first).to_have_attribute('href', stream+'b')
    expect(q('.fx-tv')).to_contain_text('유료')
    expect(q('.tvChanges126 a')).to_have_count(0)
    layout('.fx-tv')
    rules['matches']['123'] = [t, 'unlisted', 'spotv', source, checked, pair]
    p.reload()
    expect(q('.fx-tv')).to_contain_text('SPOTV NOW 미편성')
    expect(q('.fx-tv')).not_to_contain_text('예상 중계')
    expect(q('.fx-tv a[href*="fixture163"]')).to_have_count(0)
    expect(q('.tvChanges126 a')).to_contain_text('미편성')
    assert not errors, errors
    p.close()
    print('Late link, replacement, fees and unlisted player schedule passed at 320/390/1440 px')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
        verify(b)
        b.close()
