"""Exercise the two personal schedule views and the broadcast filter together."""
import os
import shutil
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright
from verify55 import path_for, root


def check(browser):
    day = '2026-12-29'
    t = day+'T05:45'
    pair = 'FC 포르투 vs CD 나시오날'
    home, away = 'pf170e796cbcf50e6ce', 'pdc2cc3f967b3e8cdf6'
    league = '5795363'
    data = dict(leagues={'47': '프리미어리그'}, history=[],
                players={'hwang-in-beom': '9773', 'song-min-kyu': '10214'},
                teams={'9773': ['FC 포르투', 'porto'], '10214': ['CD 나시오날', 'nacional'],
                       '9825': ['아스널', 'arsenal'], '8669': ['코번트리', 'coventry']},
                events={
                    away: [t, '10214', '', '프리메이라리가', '', pair, '/match/?player=song-min-kyu&date='+day],
                    home: [t, '9773', '', '프리메이라리가', '', pair, '/match/?player=hwang-in-beom&date='+day],
                    league: [t, '9825', '8669', '47', '', '아스널 vs 코번트리', '/match/?fixture='+league]
                })
    season = {'47': dict(games=[[t, 9825, 8669, '', int(league)]], teams={'9825': '아스널', '8669': '코번트리'})}
    files = {'/teams/data41/subscriptions/index.json': data, '/teams/data41/season47/calendar.json': season,
             '/watch/listings.json': {}, '/pulse/cups.json': {}, '/players/coverage.json': {'players': []},
             '/players/overseas.json': {'players': [dict(id='hwang-in-beom', name='황인범', club='FC 포르투'),
                                                      dict(id='song-min-kyu', name='송민규', club='CD 나시오날')]}}

    def serve(route):
        u = urlsplit(route.request.url)
        if u.netloc != 'cc.test':
            return route.abort()
        if u.path in files:
            return route.fulfill(json=files[u.path])
        f = path_for(u.path)
        if f.is_dir():
            f = f/'index.html'
        return route.fulfill(path=f) if f.is_file() and f.is_relative_to(root) else route.abort()

    errors = []
    ctx = browser.new_context(viewport=dict(width=390, height=860), service_workers='block', timezone_id='Asia/Seoul')
    ctx.route('**/*', serve)
    ctx.set_default_timeout(8000)
    ctx.add_init_script("Date.now=()=>Date.parse('2026-12-28T19:00:00+09:00')")
    schedule, board = ctx.new_page(), ctx.new_page()
    for page in (schedule, board):
        page.on('pageerror', lambda e: errors.append(str(e)[:180]))
    my, tv = schedule.locator, board.locator
    schedule.goto('https://cc.test/my/?date='+day)
    board.goto('https://cc.test/watch/?date='+day)
    calendar, agenda = my('#plan .cal-match'), my('#stage49 .event51')
    duel = tv('#tv-event-'+home)
    star = duel.locator('[data-match-pick]')
    mine = tv('#tv-mine')
    expect(tv('.tv-game')).to_have_count(2)
    expect(star).to_have_attribute('aria-pressed', 'false')
    expect(my('#stage49 h2')).to_contain_text('첫 관심 경기')
    expect(calendar).to_have_count(0)
    star.click()
    expect(star).to_be_focused()
    expect(star).to_have_attribute('aria-pressed', 'true')
    mine.click()
    expect(tv('.tv-game')).to_have_count(1)
    for row in (calendar, agenda):
        expect(row).to_have_count(1)
        expect(row).to_contain_text(pair)
    expect(calendar.locator('[data-match-pick]')).to_have_attribute('aria-pressed', 'true')
    for width in (320, 390, 1366):
        for page, row in ((schedule, calendar), (board, duel)):
            page.set_viewport_size(dict(width=width, height=860))
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), (page.url, width)
            assert row.evaluate('r=>r.scrollWidth<=r.clientWidth+1'), (page.url, width)
            assert row.locator('[data-match-pick]').evaluate(
                'b=>!b.closest("a") && b.offsetWidth>=36 && b.offsetHeight>=36'), (page.url, width)
            if os.getenv('AGENDA145_SCREEN'):
                row.screenshot(path=Path(os.environ['AGENDA145_SCREEN'])/f'{urlsplit(page.url).path.strip("/")}-{width}.png')
    calendar.locator('[data-match-pick]').click()
    expect(calendar).to_have_count(0)
    expect(agenda).to_have_count(0)
    expect(tv('.tv-game')).to_have_count(0)
    tv('.tv-empty button').first.click()
    expect(star).to_have_attribute('aria-pressed', 'false')
    assert board.evaluate('Object.keys(ccKickoff.read()).length') == 0

    board.evaluate("localStorage.setItem('cc.favoriteLeagues.v1',JSON.stringify(['47']))")
    board.reload()
    mine.click()
    league_star = tv('#tv-event-'+league+' [data-match-pick]')
    expect(league_star).to_have_attribute('aria-pressed', 'true')
    expect(agenda).to_contain_text('아스널')
    expect(calendar).to_contain_text('아스널')
    league_star.click()
    expect(mine).to_be_focused()
    for row in (calendar, agenda, tv('.tv-game')):
        expect(row).to_have_count(0)
    board.reload()
    expect(tv('.tv-empty')).to_be_visible()
    mine.click()
    league_star.click()
    expect(agenda).to_have_count(1)
    data['events'][league][0] = day+'T06:15'
    schedule.reload()
    expect(calendar).to_contain_text('06:15')
    expect(agenda).to_contain_text('06:15')
    expect(agenda).to_have_count(1)
    assert schedule.evaluate("JSON.parse(localStorage.getItem('cc.favoriteLeagues.v1'))") == ['47']
    assert not errors, errors
    ctx.close()
    print('Standalone match, aliases, cross-tab filters, exclusions and rescheduled kickoffs passed at 320/390/1366px')


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
        check(browser)
        browser.close()
