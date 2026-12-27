"""Offline comparison of MLS league totals on the ranking and both profile panels."""
import json
import os
import shutil
from urllib.parse import urlsplit
from playwright.sync_api import expect, sync_playwright
from verify55 import path_for, root


def check(browser):
    ids = ('1109166', '253836')
    book = json.loads(path_for('/records/season135.json').read_bytes())['players']
    pool = json.loads(path_for('/players/atlas/pool.json').read_bytes())['players']
    p = browser.new_page(service_workers='block', reduced_motion='reduce',
                         viewport={'width': 390, 'height': 850})
    p.set_default_timeout(9500)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))

    def serve(route):
        u = urlsplit(route.request.url)
        if u.netloc != 'cc.test':
            return route.abort()
        path = path_for(u.path)
        if path.is_dir():
            path = path/'index.html'
        if path.is_relative_to(root) and path.is_file():
            return route.fulfill(path=path)
        return route.abort()

    def widths():
        for width in (320, 390, 1366):
            p.set_viewport_size({'width': width, 'height': 850})
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), (p.url, width)

    p.route('**/*', serve)
    q = p.locator
    p.goto('https://cc.test/players/korean/?order=apps')
    q('#order').select_option('apps')
    expected = {}
    for key in ids:
        raw = next(a for a in pool if a['id'] == key)
        scope = book[key]['scope163']
        line = scope.get('league')
        valid = (line and scope['period'] == str(raw['profile']['team'])+'@'+raw['season']
                 and line.get('day', scope['day']) == raw['checked'])
        apps, goals, assists = line['numbers'] if valid else [None]*3
        expected[key] = ['–' if n is None else str(n) for n in
                         (apps, line.get('starts') if valid else None, goals, assists)]
        row = q('a.rank-row[href="/players/atlas/'+key+'/"]')
        expect(row.locator('.selected28 b')).to_have_text('—' if apps is None else str(apps))
    widths()
    for key in ids:
        p.goto('https://cc.test/players/atlas/'+key+'/', wait_until='networkidle')
        expect(q('.metrics36 b')).to_have_text(expected[key])
        expect(q('#career36')).to_contain_text('MLS 정규리그')
        expect(q('a[href="/players/season/?player='+key+'"]')).to_have_count(1)
        widths()
    p.goto('https://cc.test/players/son-heung-min/', wait_until='networkidle')
    expect(q('a[href="/players/season/?player=son-heung-min"]')).to_have_count(1)
    widths()
    assert not errors, errors
    p.close()
    print('League ranking, two MLS profiles and single competition links passed at 320/390/1366 px')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
        check(b)
        b.close()
