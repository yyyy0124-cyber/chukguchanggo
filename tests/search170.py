"""Date searches use the selected club fixture, including date-only kickoffs."""
import json
import os
import shutil
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

from menu138 import serve
from verify55 import root


def check(browser):
    book = json.loads((root / 'teams/data41/subscriptions/index.json').read_bytes())
    profiles = json.loads((root / 'teams/data41/overseas166.json').read_bytes())
    players = json.loads((root / 'records/finder105.json').read_bytes())['players']
    errors = []
    fixtures = None
    page = browser.new_page(service_workers='block', timezone_id='UTC', reduced_motion='reduce')
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(7000)

    def route(request):
        if fixtures and urlsplit(request.request.url).path == '/teams/data41/subscriptions/index.json':
            return request.fulfill(json=fixtures)
        return serve(request)

    page.route('**/*', route)
    page.clock.set_fixed_time('2026-12-27T15:00:00+09:00')
    search = page.locator('#gsearch')
    results = page.locator('#gs-out')
    top = results.locator('.discovery-result a').first

    def query(term):
        search.fill(term)
        page.wait_for_function("window.ccFinder70 && document.querySelector('#gs-out').getAttribute('aria-busy')==='false'")
        top.wait_for()
        return top.inner_text()

    page.goto('https://cc.test/news/', wait_until='domcontentloaded')
    query('브렌트퍼드 U21 일정')
    expect(top).to_have_attribute('href', '/records/schedule/brentford-u21/')
    cases = []
    for club in profiles.values():
        tid = club['id']
        for mid in book['clubFixtures']:
            when, home, away, _, status, title = book['events'][mid][:6]
            if tid not in (home, away):
                continue
            day = when[:10]
            names = [book['teams'][tid][0]]
            for pid, team in book['players'].items():
                if team != tid or pid not in players:
                    continue
                if book.get('playerSince', {}).get(pid, '') <= day <= book.get('playerUntil', {}).get(pid, '9999'):
                    names.append(players[pid][0])
            for name in names:
                cases.append((f'{name} {day} 경기', mid, title, when, status))
    hits = page.evaluate('terms=>terms.map(term=>window.ccFinder70.search(term,[])[0])', [c[0] for c in cases])
    for (term, mid, title, when, status), hit in zip(cases, hits):
        assert hit and hit['url'] == '/match/?fixture=' + mid, (term, hit)
        assert hit['title'] == title and when[:10] in hit['category'], (term, hit)
        if status:
            assert '00:00' not in hit['category'] and '등록 경기 없음' not in hit['category'], (term, hit)
        else:
            assert when[11:] in hit['category'], (term, hit)

    # Keep the original user queries reproducible after the season rolls over.
    fixtures = {**book, 'clubFixtures': ['1000019281', '5887746', '5887758'], 'aliases': {}, 'events': {
        '1000019281': ['2027-02-06T04:00', '100', '2054260', '프리미어리그 2', '',
                       '첼시 U21 vs 브렌트퍼드 U21', '/match/?fixture=1000019281'],
        '5887746': ['2027-01-25', '101', '158085', '프리메이라리가', 'pending',
                    '모레이렌스 vs 아로카', '/players/schedule/'],
        '5887758': ['2027-02-01', '158085', '102', '프리메이라리가', 'tbd',
                    '아로카 vs FC 포르투', '/match/?fixture=5887758'],
    }}
    page.reload(wait_until='domcontentloaded')
    for width in (320, 1366):
        page.set_viewport_size({'width': width, 'height': 860})
        for phrase, mid, expected in [
            ('브렌트퍼드 U21 2월 6일 경기', '1000019281', '04:00'),
            ('브렌트퍼드U21 2027.02.06 일정', '1000019281', '04:00'),
            ('아로카 1월 25일 몇시', '5887746', '시간 미정'),
            ('아로카 2월 1일 시간 미정', '5887758', '시간 미정'),
        ]:
            text = query(phrase)
            expect(top).to_have_attribute('href', '/match/?fixture=' + mid)
            assert expected in text and '등록 경기 없음' not in text and '00:00' not in text, text
            assert results.evaluate('e=>e.scrollWidth <= e.clientWidth+1')
    for term in ('브렌트퍼드 2월 6일 경기', '아로카 2월 1일 새벽 경기', '아로카 1월 26일 경기'):
        assert not page.evaluate("s=>window.ccFinder70.search(s,[]).some(r=>r.mid)", term), term
    assert not errors, errors
    print(f"Verified {len(cases)} dated searches and club fixture routing on mobile and desktop.")
    page.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
        check(browser)
        browser.close()
