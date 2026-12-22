"""Check the home layout, date changes and scores with local fixture data."""
from datetime import date, timedelta
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from verify55 import path_for, root
import json
import os
import shutil


def serve(route):
    u = urlsplit(route.request.url)
    if u.netloc != 'cc.test':
        return route.abort()
    f = path_for(u.path)
    if f.is_dir():
        f = f / 'index.html'
    if f.is_file() and f.is_relative_to(root):
        return route.fulfill(path=f)
    return route.fulfill(status=404, body='')


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    page = browser.new_page(timezone_id='Asia/Seoul', service_workers='block', reduced_motion='reduce')
    page.route('**/*', serve)
    page.set_default_timeout(8500)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    data = json.loads((root / 'pulse/lineups.json').read_text(encoding='utf8'))
    latest = max(v['t'][:10] for k,v in data.items() if k.isdigit() and v['state']=='post' and v['score'])
    page.clock.set_fixed_time(latest + 'T23:59:00+09:00')
    page.goto('https://cc.test/')
    page.wait_for_selector('#ticker91 [data-phase=post] .teams38 strong')
    page.wait_for_selector('#focus24 .person42')
    page.wait_for_selector('#reports91 .stories91 img')
    assert page.locator('#reports91 .stories91 a').count() == 4
    assert page.locator('#focus24 .person42').count() == 4
    assert page.locator('#ticker91 .tile38[data-phase=post]').first.locator('strong span').count() == 2
    for w in [320, 390, 768, 940, 1024, 1440]:
        page.set_viewport_size(dict(width=w, height=860))
        page.evaluate('document.fonts.ready')
        assert page.evaluate("""()=>{
          const rect=s=>document.querySelector(s).getBoundingClientRect()
          const hero=rect('#lead42 .press'),focus=rect('#focus24'),day=rect('#ticker91')
          return document.documentElement.scrollWidth<=innerWidth && rect('#slide42').left>=rect('.press .go21').right && hero.bottom<=day.top && day.bottom<=focus.top &&
            Math.abs(hero.width-document.body.getBoundingClientRect().width)<2 && day.bottom<=rect('#reports91').top &&
            (innerWidth>940 ? rect('#reports91').right<focus.left : rect('#reports91').bottom<=focus.top) &&
            [...document.querySelectorAll('#ticker91 .side38')].every(s=>s.scrollWidth<=s.clientWidth+1)
        }"""), w
    assert page.locator('#slide42 .play117').get_attribute('aria-label')=='자동 전환 재생'
    first=page.locator('#ticker91 .tickets91 a[data-select]').first
    if first.count():
        expected=first.get_attribute('href')
        first.click()
        assert page.locator('#ticker91 .pitch117').get_attribute('href')==expected
    lane = page.locator('#ticker91 .lane91')
    if lane.count():lane.hover()
    if lane.count() and lane.locator('.tickets91').evaluate('e=>e.scrollWidth>e.clientWidth+1'):
        lane.locator('.page91').last.click()
        page.wait_for_function("document.querySelector('.tickets91').scrollLeft>0")
    for offset,step in [(1,1),(2,1),(1,-1),(0,-1),(-1,-1),(-2,-1),(-1,1),(0,1)]:
        page.click(f'.date91 button[data-by="{step}"]')
        expected = (date.fromisoformat(latest)+timedelta(days=offset)).isoformat()
        assert page.locator('#ticker91 time').get_attribute('datetime') == expected
        kicks = page.locator('#ticker91 .tile38').evaluate_all('aa=>aa.map(a=>a.dataset.kick)')
        assert all(k.startswith(expected) for k in kicks) and bool(kicks) != page.locator('.empty91').is_visible()
    for i in [1,2,0]:
        button = page.locator('#focus24 button').nth(i)
        button.click()
        assert button.get_attribute('aria-pressed') == 'true'
        assert page.locator('#focus24 .person42').count() > 0
    page.evaluate("""localStorage.setItem('cc.spoiler.v1',JSON.stringify({on:true}))""")
    page.reload()
    page.wait_for_selector('#ticker91 [data-phase=post] .teams38 strong.sp-mask',state='attached')
    assert not page.locator('#ticker91 [data-phase=post] .teams38 strong:visible').count()
    assert not page.locator('#ticker91 .panel117:has(.sp-game) :is(.note117,.stats117):visible').count()
    assert not errors, errors
    browser.close()
print('Home layout, KST date controls, score masking, player tabs and reports passed')
