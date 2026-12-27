"""Check real club subscriptions and downloaded event identities, entirely offline."""
import json
import os
import re
import shutil
from datetime import datetime, timezone
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

from menu138 import serve
from verify55 import root


def check(browser):
    folder = root / 'teams/data41'
    profiles = json.loads((folder / 'overseas166.json').read_bytes())
    book = json.loads((folder / 'subscriptions/index.json').read_bytes())
    now = max(profile['day'] for profile in profiles.values()) + 'T00:00'
    errors = []
    offline = False
    base = 'https://cc.test/tools/club-calendar/'
    page = browser.new_page(service_workers='block', reduced_motion='reduce', timezone_id='UTC')

    def route(request):
        if offline and urlsplit(request.request.url).path == '/teams/data41/overseas166.json':
            return request.fulfill(status=503, body='')
        return serve(request)

    page.route('**/*', route)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.clock.set_fixed_time(now + ':00+09:00')
    page.set_default_timeout(6500)
    q = page.locator
    league = page.get_by_role('combobox', name='대회', exact=True)
    team = page.get_by_role('combobox', name='응원팀', exact=True)
    details = q('.cal-subscribe')
    checks = q('.result50 input[type=checkbox]')

    def visit(query):
        page.goto(base + query, wait_until='domcontentloaded')
        league.wait_for()

    def subscription(code, tid):
        expect(league).to_have_value(code)
        expect(team).to_have_value(tid)
        url = '://chukguchanggo.com/teams/data41/subscriptions/' + tid + '.ics'
        expect(details).to_have_count(1)
        expect(details.locator('input')).to_have_value('https' + url)
        expect(details.locator('a[href^="webcal:"]')).to_have_attribute('href', 'webcal' + url)

    def blocked():
        expect(team).to_have_value('')
        expect(q('#stage49')).to_contain_text('구단을 확인할 수 없어요')
        expect(q('.cal-subscribe,.result50 .primary49,.result50 a')).to_have_count(0)
        expect(checks).to_have_count(0)

    visit('')
    subscription('47', '9825')
    expect(league.locator('option')).to_have_count(17)
    confirmed = held = 0
    for slug, profile in profiles.items():
        tid, code = profile['id'], profile['league']
        name = book['teams'][tid][0]
        visit('?league=' + code + '&a=' + tid)
        subscription(code, tid)
        expect(details).to_contain_text(name)
        events = {mid: row for mid, row in book['events'].items()
                  if tid in row[1:3] and mid not in book['aliases'] and row[0][:10] >= now[:10]}
        timed = {mid for mid, row in events.items() if not row[4] and len(row[0]) == 16 and row[0] > now}
        pending = {mid for mid, row in events.items() if row[4] or len(row[0]) == 10}
        expect(checks).to_have_count(len(timed))
        expect(q('.held165 .match50')).to_have_count(len(pending))
        expect(q('.held165 input')).to_have_count(0)
        confirmed += len(timed)
        held += len(pending)
        for width in (320, 1366):
            page.set_viewport_size({'width': width, 'height': 840})
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), (slug, width)
            assert details.evaluate('e => e.scrollWidth <= e.clientWidth + 1'), (slug, width)
        if not timed:
            continue
        page.get_by_role('button', name='전체', exact=True).click()
        page.get_by_label('저장할 파일의 알림 시간').select_option('30')
        with page.expect_download() as download:
            q('.result50 .primary49').click()
        assert download.value.suggested_filename == name + '-일정.ics'
        exported = download.value.path().read_bytes().decode().replace('\r\n ', '')
        files = (folder / 'subscriptions' / (tid + '.ics')).read_bytes().decode().replace('\r\n ', '')
        ids = re.findall(r'UID:match-([a-z0-9]+)@', exported)
        assert set(ids) == timed and len(ids) == len(timed), slug
        for mid in timed:
            when, _, _, comp, _, title, _, seq, _ = events[mid]
            uid = 'UID:match-' + mid + '@chukguchanggo.com'
            game = exported.split(uid)[1].split('END:VEVENT')[0]
            stamp = datetime.fromisoformat(when + '+09:00').astimezone(timezone.utc).strftime('%Y%m%dT%H%M%SZ')
            assert uid in files and 'DTSTART:' + stamp in game and 'SEQUENCE:' + str(seq) in game
            assert 'TRIGGER:-PT30M' in game and 'SUMMARY:' + title in game
            assert 'DESCRIPTION:' + book['leagues'].get(comp, comp) + ' · 축구창고' in game
            venue = '홈' if title.split(' vs ')[0] == name else '원정'
            expect(q('.match50').filter(has_text=title).filter(has_text=when.replace('T', ' '))).to_contain_text(venue)
    for query in ('?a=158085', '?team=158085'):
        visit(query)
        subscription('61', '158085')
    for query in ('?league=61&a=9825', '?league=47&a=2054260', '?league=47&a=', '?a=nope',
                  '?league=61&a=158085&a=9825', '?league=61&league=47&a=158085', '?league=9999'):
        visit(query)
        blocked()
    league.select_option('146')
    blocked()
    team.select_option('8295')
    subscription('146', '8295')
    team.select_option('8262')
    subscription('146', '8262')
    offline = True
    visit('?league=61&a=158085')
    blocked()
    visit('?league=47&a=9937')
    subscription('47', '9937')
    page.goto('https://cc.test/tools/form-compare/?league=47&a=9825&b=8650')
    expect(page.get_by_label('첫 번째 팀')).to_have_value('9825')
    expect(page.get_by_label('두 번째 팀')).to_have_value('8650')
    expect(details).to_have_count(0)
    assert not errors, errors
    page.close()
    print(f'Checked {len(profiles)} clubs, {confirmed} confirmed and {held} held entries, invalid URLs and comparison.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
        check(browser)
        browser.close()
