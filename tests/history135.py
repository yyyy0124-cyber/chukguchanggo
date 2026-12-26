"""Verify retained match URLs, cross-season navigation and the Korean season view offline."""
from html import unescape
from pathlib import Path
from urllib.parse import parse_qs, urlsplit
import json, os, re, shutil, sys
from playwright.sync_api import sync_playwright
from verify55 import path_for, root

sys.path.insert(0,str(root/'_editorial'))
from routes135 import check, for_player
from records99 import read
from reports127 import ACTIVE

history=read('records/archive135.json')
check(history,history)
players={p['id']:p for p in history['players']}
assert len(players)==len(history['players'])
all_links=set()
matches=read('records/archive.json')
for key,p in players.items():
    view=read('records/players/'+key+'/games135.json')
    assert view==for_player(p,matches),key
    for g in view['games']:
        assert (key,g['id']) not in all_links
        all_links.add((key,g['id']))
        if g['status'] not in ACTIVE:assert not g.get('stats')
        assert all(not value or 1<=value['n']<=5 for value in g.get('previous',{}).values())
try:check(history,dict(players=history['players'][1:]))
except ValueError:pass
else:raise AssertionError('an entire player history could be removed')
for path in (root/'records/roundups').glob('*/*/index.html'):
    page=path.read_text(encoding='utf8')
    for href in re.findall(r'href="(/players/analysis/\?[^"]+)"',page):
        q=parse_qs(urlsplit(unescape(href)).query)
        assert (q['player'][0],q['game'][0]) in all_links,(path,href)
nov=(root/'records/roundups/month/2026-11/index.html').read_text(encoding='utf8')
links=set(re.findall(r'/players/analysis/\?player=([\da-z-]+)&amp;game=([\d-]+)',nov))
assert len(links)>=98 and '원문 ↗' not in nov
print('Checked',len(all_links),'unique player/match pairs,',len(links),'November links',flush=True)

base='https://cc.test'
offline=set()
failures=[]
def route(r):
    url=urlsplit(r.request.url)
    if url.netloc!='cc.test' or url.path in offline:return r.abort()
    if url.path=='/records/season135.json':
        data=read('records/season135.json')
        data['coaches']['9906']=[['2026-09-05','이전 감독'],['2026-11-04','후임 감독']]
        return r.fulfill(json=data)
    f=path_for(url.path)
    if f.is_dir():f=f/'index.html'
    if f.is_file() and f.is_relative_to(root):return r.fulfill(path=f)
    return r.fulfill(status=404,body='')

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    p=b.new_page(viewport={'width':390,'height':850},service_workers='block',timezone_id='Asia/Seoul',reduced_motion='reduce')
    p.set_default_timeout(9000)
    p.route('**/*',route)
    p.on('pageerror',lambda e:failures.append(str(e)))
    q=p.locator
    def capture(name,selector):
        for w in (320,390,1366):
            p.set_viewport_size({'width':w,'height':880})
            el=q(selector)
            el.wait_for()
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(name,w)
            assert el.evaluate('e=>e.scrollWidth<=e.clientWidth+1'),(name,w)
            if os.getenv('HISTORY_CAPTURE'):
                el.screenshot(path=Path(os.environ['HISTORY_CAPTURE'])/(name+str(w)+'.png'))
    def ready(game):
        q('#report127[aria-busy=false]').wait_for()
        q('.cover127').wait_for()
        assert q('#game127').input_value()==game,p.url
    def report(id,game):
        p.goto(base+'/players/analysis/?player='+id+'&game='+game)
        ready(game)
    p.goto(base+'/records/roundups/month/2026-11/')
    target=q('.list132 a[href*="player=lee-kang-in&game=6106266"]').first
    target.locator('xpath=ancestor::details/summary').click()
    target.click()
    ready('6106266')
    assert '바이에른 뮌헨' in q('.score127').inner_text()
    assert '31분' in q('.totals127').inner_text()
    assert q('#game127 option').count()>=len(players['lee-kang-in']['games'])
    capture('report','.cover127')
    q('#game127').select_option('5205834')
    ready('5205834')
    assert '파리 생제르맹' in q('.score127').inner_text()
    assert '아틀레티코' not in q('.score127').inner_text()
    assert not q('[data-mode=regular]').count()
    q('.season135').click()
    q('.log').wait_for()
    assert q('#period').input_value()=='9847@2025/2026'
    p.go_back()
    ready('5205834')
    p.goto(base+'/players/season/?player=lee-kang-in&period=9906%402026%2F2027')
    q('.compare135').wait_for()
    assert '후임 감독' in q('.coach135').inner_text()
    assert '이전 5경기' in q('.compare135').inner_text()
    q('#coach135').fill('2026-11-15')
    p.wait_for_url('**coach=2026-11-15')
    assert '이전 5경기' in q('.compare135').inner_text()
    capture('coach','.coach135')
    q('.rivals').locator('xpath=../summary').click()
    capture('opponent','.rivals')
    q('.log a[href*="game=6106266"]').click()
    ready('6106266')
    p.evaluate("localStorage.setItem('cc.spoiler.v1',JSON.stringify({on:true}))")
    report('lee-kang-in','6106266')
    assert q('.shield127').count() and not q('.compare127,.totals127').count()
    p.evaluate("localStorage.removeItem('cc.spoiler.v1')")
    report('kim-ye-geon','2026-12-02')
    # A published report links directly to its own archived player, not today's latest.
    meta=read('records/links103.json')
    post=next(r[0] for r in meta['articles'] if str(r[4])=='5868173' and r[0].startswith('/news/'))
    p.goto(base+post)
    q('.related104 a[href*="player=lee-kang-in&game=5868173"]').first.click()
    ready('5868173')
    # The archive can still resolve an exact shared URL if the last-five panel is down.
    offline.add('/records/reports127.json')
    report('lee-kang-in','6106266')
    offline.clear()
    offline.add('/records/players/lee-kang-in/games135.json')
    p.goto(base+'/players/analysis/?player=lee-kang-in&game=6106266')
    q('.message127 button').wait_for()
    assert not q('.cover127').count()
    offline.clear()
    q('.message127 button').click()
    ready('6106266')
    assert not failures,failures
    b.close()
    print('Season changes, article links, coach dates, spoilers, retries and mobile/desktop widths passed')
