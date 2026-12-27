"""Static and in-browser checks for athlete profile pages. No remote connections."""
from hashlib import sha256
import json
import os
import re
import shutil
import sys
from playwright.sync_api import sync_playwright
from menu138 import serve
from verify55 import root

sys.path.insert(0,str(root/'_editorial'))
import atlas173 as atlas

atlas.build(check=True)
roster=atlas.read(atlas.ROOT/'pool.json')['players']
players=[p for p in roster if not p['kr']]
directory=(atlas.ROOT/'index.html').read_text('utf8')
previews=set()
for p in roster:
    pid=p['id']
    target=atlas.ROOT/pid/'index.html'
    raw=target.read_text('utf8')
    canonical=atlas.BASE+atlas.path(pid)
    assert raw.count('rel="canonical" href="'+canonical+'"')==1,pid
    assert f'href="{atlas.path(pid)}"' in directory,pid
    card=(target.parent/'share.png').read_bytes()
    assert card.startswith(b'\x89PNG') and int.from_bytes(card[16:20],'big')==1200 and int.from_bytes(card[20:24],'big')==630
    previews.add(sha256(card).digest())
    if p['kr']:
        assert 'id="career36"' in raw and 'id="world173"' not in raw,pid
        continue
    assert raw.count('<h1>')==1 and '<h1>'+atlas.h(p['name'])+'</h1>' in raw
    page,trail=json.loads(raw.split('type="application/ld+json">')[1].split('</script>')[0])
    assert page['url']==trail['itemListElement'][-1]['item']==canonical
    assert page['mainEntity']['name']==p['name'] and page['mainEntity']['alternateName']==p['alias']
    assert page['image']==canonical+'share.png' and page['image'] in raw
    for href in re.findall(r'href="(/(?:teams|records/matches|players/atlas)/[^"?]+/)',raw):
        assert (root/href.strip('/')/'index.html').is_file(),(pid,href)
    if p.get('slug'):assert f'/teams/{p["slug"]}/?tab=squad&amp;member={pid}' in raw
    for day,opponent,score,minutes,goals,assists,mid in p['recent']:
        assert f'datetime="{day}"' in raw and str(mid) in raw,(pid,mid)
    for href in re.findall(r'href="/players/atlas/\?compare=([^"]+)"',raw):
        a,b=href.split(',')
        assert a==pid and b!=pid and (atlas.ROOT/b/'index.html').is_file()
assert len(previews)==len(roster)
# A reversed score, mismatched archived kickoff or stale feed cannot yield a local match.
match=['2026-10-03T17:00','home','away',[],'eng.1','5','/matches/home-vs-away/h#99']
feed=dict(state='post',complete=True,t=match[0],a='home',b='away',score=[1,2],c='eng.1',u=match[-1],source='FotMob')
def link(row):
    return atlas.match_path(99,{'slug':'away'},'2026-10-03',[2,1],{'99':match},{},{'99':row})
assert link(feed)=='/match/?game=99'
for change in [dict(b='other'),dict(score=[2,1]),dict(t='2026-10-03T18:00'),dict(u='/matches/a/b#100'),dict(complete=False)]:
    assert not link(dict(feed,**change))
print(len(players),'global profiles,',len(roster),'routes, unique name cards and fixture checks passed')

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('chromium'))
    page=browser.new_page(timezone_id='Asia/Seoul',service_workers='block',reduced_motion='reduce')
    page.set_default_timeout(9500)
    page.route('**/*',serve)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    q=page.locator
    base='https://cc.test/players/atlas/'
    page.goto(base)
    q('#list34[aria-busy=false]').wait_for()
    q('#atlas34 input').fill('맨시티 홀란드')
    card=q('.row75[data-player-id="737066"] a').first
    assert card.get_attribute('href')==atlas.path('737066')
    card.click()
    q('#world173').wait_for()
    assert q('h1').inner_text()=='엘링 홀란'
    assert q('.actions173 a').first.get_attribute('href').endswith('pick=737066')
    q('.peers173 a[href*="compare="]').first.click()
    q('.compare75').first.wait_for()
    assert '엘링 홀란' in q('.compare75').first.inner_text()
    for width in (320,390,1366):
        page.set_viewport_size(dict(width=width,height=844))
        for pid in ('737066','30893','30981'):
            p=next(p for p in players if p['id']==pid)
            page.goto(base+pid+'/')
            q('#world173').wait_for()
            page.evaluate('document.fonts.ready')
            assert q('h1').inner_text()==p['name']
            apps,goals,assists,minutes=p['stats']
            expected=[apps,p['profile'].get('starts'),minutes,goals,assists]
            assert q('.season173 dd').all_text_contents()==[
                f'{n:,}'+('분' if i==2 else '') if n is not None else '–' for i,n in enumerate(expected)]
            assert q('.recent173 li').count()==len(p['recent'])
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(pid,width)
            assert page.evaluate("[...document.querySelectorAll('#world173 a')].every(a=>a.getBoundingClientRect().height>=44)"),(pid,width)
    assert not errors,errors
    browser.close()
    print('Atlas search, direct links, comparison and mobile/desktop layout passed')
