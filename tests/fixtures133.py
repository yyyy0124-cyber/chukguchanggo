"""Check the shared broadcast card for two Korean players on opposing teams."""
import os, shutil
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from verify55 import root, path_for


def check(browser):
    t = '2026-12-29T05:45'
    pair = 'FC 포르투 vs CD 나시오날'
    home, away = 'pf170e796cbcf50e6ce', 'pdc2cc3f967b3e8cdf6'
    games = dict(day='2026-12-28', leagues={}, players={'hwang-in-beom':'9773', 'song-min-kyu':'10214'},
                 teams={'9773':['FC 포르투','porto'], '10214':['CD 나시오날','nacional']},
                 events={
                    away:[t,'10214','','프리메이라리가','',pair,'/match/?player=song-min-kyu&date=2026-12-29'],
                    home:[t,'9773','','프리메이라리가','',pair,'/match/?player=hwang-in-beom&date=2026-12-29'],
                    '3456':[t,'1','2','프리메이라리가','','다른 홈 vs 다른 원정','/match/?game=3456']
                 })
    listings = dict(matches={})

    def route(r):
        u = urlsplit(r.request.url)
        if u.netloc != 'cc.test':
            return r.abort()
        if u.path in ['/teams/data41/subscriptions/index.json','/teams/data41/subscriptions/home.json']:
            return r.fulfill(json=games)
        if u.path == '/watch/listings.json':
            return r.fulfill(json=listings)
        if u.path == '/players/overseas.json':
            return r.fulfill(json=dict(players=[dict(id='hwang-in-beom',name='황인범'),dict(id='song-min-kyu',name='송민규')]))
        f = path_for(u.path)
        if f.is_dir():
            f = f/'index.html'
        if f.is_file() and f.is_relative_to(root):
            return r.fulfill(path=f)
        return r.abort()

    p = browser.new_page(viewport={'width':390,'height':860}, service_workers='block', timezone_id='Asia/Seoul')
    p.route('**/*', route)
    p.set_default_timeout(6500)
    p.clock.set_fixed_time('2026-12-28T19:00:00+09:00')
    p.add_init_script("localStorage.setItem('cc.favoritePlayers.v1', JSON.stringify(['song-min-kyu']))")
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)[:140]))
    p.goto('https://cc.test/watch/?date=2026-12-29')
    q = p.locator
    row = q('.tv-game').filter(has_text='나시오날')
    duel = row.locator('.tv-duel133')
    duel.wait_for()
    assert duel.inner_text() == '황인범 vs 송민규' and '한국 선수 맞대결' in row.inner_text()
    assert q('.tv-game').count() == 2 and q('#tv-count').inner_text().startswith('2경기')
    assert '송민규' in row.locator('.favorite107').inner_text()
    assert row.locator('[data-alert-for]').get_attribute('data-alert-for') == home
    for width in (320, 390, 1366):
        p.set_viewport_size(dict(width=width, height=860))
        assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+1'), width
        if os.getenv('WATCH_CAPTURE'):
            row.screenshot(path=Path(os.environ['WATCH_CAPTURE'])/f'fixture{width}.png')
    q('#tv-mine').click()
    assert q('.tv-game').count() == 1 and duel.is_visible()
    q('#tv-mine').click()
    urls = set()
    watch = row.locator('[data-watch-for]')
    for slug in games['players']:
        q('#tv-player').select_option(slug)
        assert q('.tv-game').count() == 1 and duel.is_visible()
        row.locator('button[aria-label$=" 공유"]').click()
        assert '황인범 vs 송민규' in q('.broadcast-share').inner_text()
        urls.add(q('.broadcast-share input').input_value())
        p.get_by_role('button', name='닫기', exact=True).click()
        if slug == 'hwang-in-beom':
            watch.click()
        assert watch.get_attribute('aria-pressed') == 'true'
    assert urls == {'https://chukguchanggo.com'+games['events'][home][6]}
    p.evaluate("""([home, away]) => {
        const saved=ccBroadcast.subscriptions()
        localStorage.setItem(ccBroadcast.watchKey, JSON.stringify({...saved,[away]:saved[home]}))
    }""", [home,away])
    listings['matches'][away] = [t,'official','spotv','https://www.spotvnow.co.kr/football/schedule','2026-12-28T18:10',pair,'paid']
    p.reload()
    q('.tvChanges126 a').wait_for()
    assert q('.tvChanges126 a').count() == 1 and '유료' in q('.tvChanges126 a').inner_text()
    assert p.evaluate('Object.keys(ccBroadcast.subscriptions())') == [home]
    p.reload()
    duel.wait_for()
    assert not q('.tvChanges126 a').count()
    watch.click()
    assert watch.get_attribute('aria-pressed') == 'false'
    assert not errors, errors
    p.close()
    print('Shared fixture, player filters, favorites, links and deduplicated TV notices passed at 320/390/1366px')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
        check(b)
        b.close()
