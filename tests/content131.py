"""Navigation from a profile, news and match back to the same fixture."""
import os
import shutil
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from verify55 import path_for, root

errors=[]
origin='https://cc.test'
def serve(route):
    u=urlsplit(route.request.url)
    if u.netloc!='cc.test':return route.abort()
    # Use stable examples after these titles rotate off the channel.
    if u.path=='/news/youtube.json':
        return route.fulfill(json={
            'channel':'UCrnWcWwlBUSvYra46zPqK_w',
            'videos':[{'id':'qIl81aLjKF0','title':'이강인, 골만 잘 넣은 게 아니다'}],
            'shorts':[{'id':'w9iC4xkQZuI','title':'이강인의 전후반 두 도움'},
                      {'id':'FH-ERCHjXGw','title':'샬케 황희찬의 홈 첫 골'},
                      {'id':'l7blpe9XsHU','title':'전반엔 빌라, 후반엔 첼시'}]})

    f=path_for(u.path)
    if f.is_dir():f=f/'index.html'
    if f.is_file() and f.is_relative_to(root):return route.fulfill(path=f)
    return route.fulfill(status=404,body='')

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    p=b.new_page(viewport={'width':320,'height':840},timezone_id='Asia/Seoul',service_workers='block')
    p.on('pageerror',lambda e:errors.append(str(e)[:160]))
    p.route('**/*',serve)
    p.set_default_timeout(10000)
    def hide(value):
        p.evaluate("""on=>{
           localStorage.setItem('cc.spoiler.v1',JSON.stringify({on}))
           document.dispatchEvent(new CustomEvent('cc-spoiler',{detail:on}))
        }""",value)

    for width in [360,1366]:
        p.set_viewport_size({'width':width,'height':842})
        for dest in ['/players/lee-kang-in/','/news/2026-12-21-preview-5795569/','/match/?game=5881267','/records/matches/1000025096/']:
            print(dest,width,flush=True)
            p.goto(origin+dest)
            slot=p.locator('[data-video-match],[data-video-player],[data-video-article]').first
            slot.wait_for(state='attached')
            slot.evaluate('x=>x.scrollIntoView({block:"center"})')
            slot.locator('a.play103').first.wait_for()
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),dest
            hrefs=slot.locator('a').evaluate_all('as=>as.map(a=>a.href)')
            assert len(set(hrefs))==len(hrefs)
            if dest.startswith('/news/'):
                assert slot.locator('a[href="/news/2026-12-22-review-5795569/"]').count()==1
                assert p.locator('a[href*="l7blpe9XsHU"]').count()==1
                assert p.locator('.related104 a[href="/records/matches/5795569/"]').count()==1
            if dest.startswith('/players/'):
                assert any('shorts/' in a for a in hrefs) and any('watch?v=' in a for a in hrefs)
            if dest.startswith('/match/'):
                assert any('FH-ERCHjXGw' in a for a in hrefs)
            if dest.startswith('/records/'):
                assert any('w9iC4xkQZuI' in a for a in hrefs)
                hide(True)
                assert slot.locator('.play103:visible').count()==0
                hide(False)
                slot.locator('a[href^="/videos/?match="]').click()
                p.wait_for_selector('.movie103')
                assert p.locator('.tags103 a[href="/records/matches/1000025096/"]').count()==1
                p.locator('.menu103 a[href^="/videos/long/"]').click()
                p.wait_for_selector('.movie103')
                assert 'match=1000025096' in p.url
                assert not p.locator('.movie103 a.play103[href*="/shorts/"]').count()
    assert not errors,errors
    b.close()
    print('Video, profile, follow-up and fixture navigation passed.')
