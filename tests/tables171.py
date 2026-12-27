"""Verify that the league, club and search destinations agree on both screen sizes."""
import json
import os
import shutil
from playwright.sync_api import expect, sync_playwright
from menu138 import serve
from verify55 import root


def check(browser):
    data = json.loads((root / 'teams/data41/overseas166.json').read_bytes())
    codes = {d['league'] for d in data.values()}
    errors = []
    page = browser.new_page(service_workers='block', reduced_motion='reduce', timezone_id='Asia/Seoul')
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route('**/*', serve)
    page.set_default_timeout(7000)
    q = page.locator
    total = 0
    for code in sorted(codes):
        members = [d for d in data.values() if d['league'] == code]
        latest = max(members, key=lambda d: d['day'])
        table = latest['table']
        total += len(table)
        assert len(table) == latest['total'] == len({r[1] for r in table})
        assert [r[0] for r in table] == list(range(1, len(table) + 1))
        for d in members:
            row = d['table'][d['line'][0] - 1]
            assert row[:2] + row[3:] == d['line'][:2] + d['line'][3:]
            for place, club, name, games, gd, pts in d['nearby']:
                stored = d['table'][place - 1]
                assert stored[:4] + stored[7:9] == [place, club, name, games, gd, pts]
        slug = latest['links'][latest['id']]
        page.goto('https://cc.test/teams/' + slug + '/')
        href = '/competitions/' + code + '/?team=' + slug + '#standings'
        anchor = q('.rank166 a[href="' + href + '"]')
        anchor.click()
        expect(q('#standings tbody tr')).to_have_count(len(table))
        expect(q('#standings tr[aria-current]')).to_have_attribute('data-team', latest['id'])
        assert q('#standings tbody tr').evaluate_all(
            "rows=>rows.map(r=>[r.dataset.team,r.cells[1].textContent,Number(r.cells[9].textContent)])"
        ) == [[r[1], r[2], r[8]] for r in table]
        for w in [320, 390, 768, 1366]:
            page.set_viewport_size({'width': w, 'height': 840})
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), (code, w)
            assert q('#standings').evaluate('e=>e.scrollWidth <= e.clientWidth + 1')
            assert q('thead th:visible').count() == (5 if w < 560 else 10)
        page.evaluate("""()=>{localStorage.setItem('cc.spoiler.v1','{"on":true}')
            document.dispatchEvent(new Event('cc-spoiler'))}""")
        expect(q('#standings')).to_be_hidden()
        page.evaluate("localStorage.removeItem('cc.spoiler.v1')")
    for url, selected in [('/competitions/47/?team=man-utd#standings', '10260'),
                           ('/competitions/9084/?team=2054260#standings', '2054260')]:
        page.set_viewport_size({'width': 390, 'height': 844})
        page.goto('https://cc.test' + url)
        page.wait_for_function('id=>document.activeElement.dataset.team===id', arg=selected)
        expect(q('#standings [data-team="' + selected + '"]')).to_be_in_viewport()
    assert not errors, errors
    print('Verified', total, 'teams across', len(codes), 'leagues, spoiler mode and deep links.')
    page.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
        check(b)
        b.close()
