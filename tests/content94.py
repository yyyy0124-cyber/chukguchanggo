"""Exercise real page entry points offline with a fixed KST fixture clock."""
import json
import os
import shutil
from datetime import datetime, timezone, timedelta
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from verify55 import root, path_for

base = 'https://cc.test'
output = os.getenv('SHOTS94')
feed = json.loads((root/'pulse/lineups.json').read_text('utf8'))
games = [(k,g) for k,g in feed.items() if k.isdigit() and g.get('names') and g['state'] in ('pre','post')]
latest = max((g['t'] for k,g in games if g['state']=='post'), default=None)
upcoming = sorted([(g['t'],k) for k,g in games if g['state']=='pre' and (not latest or g['t']>latest)])
wire = json.loads((root/'news/wire.json').read_text('utf8'))
snapshot = datetime.fromtimestamp(wire['at']/1000,timezone(timedelta(hours=9)))
clock = datetime.fromisoformat((latest or upcoming[0][0])+':00+09:00')
if latest and clock <= snapshot < clock+timedelta(days=2):
    clock = snapshot
elif not latest:
    clock -= timedelta(minutes=30)
errors = []


def serve(route):
    u = urlsplit(route.request.url)
    if u.netloc != 'cc.test':
        return route.abort()
    f = path_for(u.path)
    if f.is_dir():
        f = f/'index.html'
    if f.is_file() and f.is_relative_to(root):
        return route.fulfill(path=f)
    return route.fulfill(status=404,body='')


def check(selector, name):
    loc = p.locator(selector)
    loc.wait_for()
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), (name,w)
    if output and w in (390,1280):
        loc.screenshot(path=str(Path(output)/f'{name}-{w}.png'), animations='disabled')
    print(name,w,loc.inner_text()[:70].replace('\n',' '),flush=True)


def visit(path):
    p.goto(base+path, wait_until='domcontentloaded',timeout=30000)
    if w==320:
        p.evaluate("document.documentElement.dataset.theme='dark'")


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    for w in (390,1280,320):
        ctx = browser.new_context(viewport={'width':w,'height':930}, timezone_id='Asia/Seoul',service_workers='block',reduced_motion='reduce')
        ctx.route('**/*',serve)
        p = ctx.new_page()
        p.set_default_timeout(9000)
        p.on('pageerror',lambda e:errors.append(str(e.stack)[:360]))
        p.clock.set_fixed_time(clock.isoformat())
        visit('/news/')
        p.click('#feed34 [data-type=transfer]')
        p.wait_for_selector('#recent-items[aria-busy=false]',state='attached')
        p.select_option('#stage94','이적설')
        if p.locator('#recent-items li').count():
            assert all(t=='이적설' for t in p.locator('#recent-items .nr-row small b').all_text_contents())
        if p.locator('#nr-older').is_visible():
            p.click('#nr-older')
            assert p.get_attribute('#nr-older','aria-pressed')=='true'
            p.click('#nr-older')
        p.select_option('#stage94','확정 보도')
        check('#deal94','transfers')
        if output and w in (390,1280) and p.locator('#recent-items li').count():
            p.set_viewport_size({'width':w,'height':2700})
            p.locator('#feed34').screenshot(path=str(Path(output)/f'news-{w}.png'),animations='disabled')
            p.set_viewport_size({'width':w,'height':930})
        if p.locator('#recent-items .nr-group').count():
            group=p.locator('#recent-items .nr-group').first
            group.locator('summary').click()
            assert group.locator('a.nr-story').first.is_visible()
            group.locator('summary').click()
        check('#match94','preview')
        if latest and p.locator('#match94 button').count()>1:
            p.get_by_role('button',name='리뷰',exact=True).click()
            check('#match94','review')
            assert '리뷰' in p.inner_text('.notes94')
        href=p.locator('.notes94').get_attribute('href')
        for label,domain in [('쇼츠','youtube.com/shorts/'),('롱폼','youtube.com/watch?v='),('블로그','blog.naver.com/48975_/')]:
            p.locator('#media94').get_by_role('button',name=label,exact=True).click()
            assert domain in p.locator('#media94 a').first.get_attribute('href')
        check('#media94','channel')
        visit(href)
        check('#report94','report')
        visit('/players/lee-kang-in/')
        p.select_option('#chart94 select','son-heung-min')
        p.locator('#chart94').get_by_role('button',name='득점',exact=True).click()
        assert p.locator('.legend94 span').count()==2
        assert 'right=son-heung-min' in p.locator('#chart94 .go94').get_attribute('href')
        p.click('#chart94 summary')
        check('#chart94','career')
        check('#media94','player')
        visit('/players/kim-min-jae/')
        check('#media94','kim')
        visit('/players/hwang-in-beom/')
        check('#chart94','hwang')
        visit('/players/atlas/1232390/')
        check('#chart94','atlas')
        visit('/teams/man-utd/')
        p.select_option('#duels94 select','arsenal')
        check('#duels94','duels')
        assert 'right=arsenal' in p.get_attribute('#duels94 a.go94','href')
        assert not errors,errors
        ctx.close()
    browser.close()
