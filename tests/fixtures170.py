"""Club events outside the monthly player feed, including a date without kickoff."""
import json
import os
import shutil
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright, expect
from menu138 import serve
from verify55 import root


def check(browser):
    player, team, match = '1341538', '2054260', '999910019281'
    away = '브렌트퍼드 U21'
    game = ['2027-02-06T04:00', '773652', team, '프리미어리그 2', '',
            '첼시 U21 vs ' + away, '/match/?fixture=' + match, 0, '20261227T020000Z']
    path = '/match/?fixture=' + match
    calendar = dict(players={player: team}, teams={team: [away, 'brentford-u21']},
                    clubFixtures=[match], events={match: game}, aliases={}, history=[], leagues={})
    players = json.loads((root / 'players/coverage.json').read_bytes())
    players['players'] = [dict(id=player, name='김지수', team=int(team), club=away,
                               fixtures=[], news=[], form={'games': []})]

    def respond(route):
        url = urlsplit(route.request.url).path
        if url in ('/teams/data41/subscriptions/index.json', '/teams/data41/subscriptions/players165.json'):
            return route.fulfill(json=calendar)
        if url == '/players/coverage.json':
            return route.fulfill(json=players)
        return serve(route)

    errors = []
    page = browser.new_page(service_workers='block', timezone_id='UTC', reduced_motion='reduce')
    page.route('**/*', respond)
    page.clock.set_fixed_time('2026-12-27T15:00:00+09:00')
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(6500)
    q = page.locator
    hero = q('.hero33')
    star = hero.locator('[data-match-pick]')
    bell = hero.locator('[data-match-alert]')
    for state, width in [('', 1366), ('pending', 320)]:
        page.set_viewport_size({'width': width, 'height': 844})
        game[4] = state
        if state:
            game[0] = game[0][:10]
        day = game[0][:10]
        url = '/players/schedule/?player=' + player + '&date=' + day + ('&view=changes' if state else '')
        page.goto('https://cc.test' + url)
        link = q('a[href="' + path + '"]').first
        link.wait_for()
        link.click()
        page.wait_for_url('**' + path)
        expect(hero).to_have_attribute('data-match-id', match)
        expect(hero).to_have_attribute('data-pair', game[5])
        expect(hero.locator('a[href="/teams/brentford-u21/"]')).to_be_visible()
        expect(q('a[href="/records/schedule/brentford-u21/"]')).to_be_visible()
        expect(star).to_have_attribute('data-match-pick', match)
        if not state:
            expect(hero).to_contain_text('04:00 한국시간')
            star.click()
            expect(star).to_have_attribute('aria-pressed', 'true')
            expect(bell).to_have_attribute('data-match-alert', match)
            bell.click()
            expect(q('dialog[open]')).to_be_visible()
            page.keyboard.press('Escape')
        else:
            expect(star).to_have_attribute('aria-pressed', 'true')
            expect(hero).to_contain_text('시간 미정')
            expect(hero).not_to_contain_text('00:00')
            expect(bell).to_have_count(0)
            expect(q('#alarm34:visible')).to_have_count(0)
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    # A link saved before kickoff still resolves after it drops out of clubFixtures.
    clubs = json.loads((root / 'teams/data41/overseas166.json').read_bytes())
    finished = next(((slug, g) for slug, info in clubs.items() for g in info['recent']
                     if g.get('history') and (root / 'pulse/history' / (g['id'] + '.json')).exists()), None)
    if finished:
        slug, g = finished
        page.clock.set_fixed_time(g['t'][:10] + 'T23:59:59+09:00')
        page.goto('https://cc.test/match/?fixture=' + g['id'])
        expect(hero).to_have_attribute('data-phase', 'post')
        expect(hero.locator('a[href="/teams/' + slug + '/"]')).to_be_visible()
        expect(bell).to_have_count(0)
    assert not errors, errors
    page.close()
    print('Verified player schedule, club links, star persistence and suspended alerts.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
        check(browser)
        browser.close()
