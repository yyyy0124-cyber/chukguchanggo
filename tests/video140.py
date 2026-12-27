"""Offline channel refresh, archive overflow, exact gallery and return links."""
import json,os,shutil,sys
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from verify55 import root,path_for

sys.path.insert(0,str(root/'_editorial'))
import youtube78 as yt

def collection():
    live=json.loads(yt.TARGET.read_text('utf8'))
    channel=yt.CHANNEL
    entry=f"""<feed><entry><channelId>{channel}</channelId><videoId>abcde123456</videoId>
    <published>2026-12-14T13:00:00Z</published><title>이강인 슈팅</title>
    <group><description>발렌시아전 전반에 나온 장면입니다.</description></group>
    <link href="https://www.youtube.com/shorts/abcde123456"/></entry></feed>"""
    sources={'rss':yt.rss(entry)}
    updated=yt.classify(yt.combine(live,sources),sources)
    target=updated['links140']['abcde123456']
    assert target['game']['id']=='5868161' and target['published']=='2026-12-14T22:00'
    assert '전반에 나온 장면' not in str(updated)
    # The current tabs are bounded for the home page. Overflow is still searchable.
    fresh=[dict(id='z'+str(i).zfill(10),title='다른 유튜브 영상 '+str(i)) for i in range(yt.LIMIT)]
    next_feed=yt.classify(yt.combine(updated,{'shorts':fresh}),{})
    assert next_feed['shorts']==fresh and next_feed['videos']==live['videos']
    assert 'abcde123456' in {x['id'] for x in next_feed['archive140']['shorts']}
    assert next_feed['links140']['abcde123456']==target
    assert yt.combine(next_feed,{})==next_feed
    repeated=next_feed['shorts'][0]
    mixed=yt.combine(next_feed,{'videos':[repeated,*next_feed['videos']],'shorts':[repeated]})
    assert repeated not in mixed['videos'] and repeated==mixed['shorts'][0]
    assert mixed['archive140']==next_feed['archive140']
    assert yt.combine(next_feed,{'rss':{'videos':[repeated]}})==next_feed
    assert sum(len(rows) for shelf in (next_feed,next_feed['archive140']) for rows in (shelf.get('shorts',[]),shelf.get('videos',[])))==len(next_feed['links140'])
    print('YouTube hints, fixed shelf limits, rolling archive and linking passed')

def serve(route):
    u=urlsplit(route.request.url)
    if u.netloc!='cc.test':return route.abort()
    f=path_for(u.path)
    if f.is_dir():f=f/'index.html'
    if f.is_file() and f.is_relative_to(root):return route.fulfill(path=f)
    return route.fulfill(status=404,body='')

def check(browser):
    base='https://cc.test'
    p=browser.new_page(viewport=dict(width=390,height=844),service_workers='block',reduced_motion='reduce')
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)[:200]))
    p.route('**/*',serve)
    p.set_default_timeout(9000)
    q=p.locator
    for w in (320,390,1366):
        p.set_viewport_size(dict(width=w,height=844))
        p.goto(base+'/videos/shorts/?match=5904830')
        card=q('.movie103').first
        card.wait_for()
        assert card.locator('a.play103').get_attribute('href').endswith('-_AsUhlpxQU')
        assert card.locator('a[href="/records/matches/5904830/"]').count()==1
        link=card.locator('a[href="/players/analysis/?player=oh-hyeon-gyu&game=5904830"]')
        link.wait_for()
        assert '오현규 경기 분석' in link.inner_text() and '[object Object]' not in card.inner_text()
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        if os.getenv('VIDEO140_SCREEN'):
            p.screenshot(path=Path(os.environ['VIDEO140_SCREEN'])/f'game-video-{w}.png',animations='disabled')
    link.click()
    p.wait_for_function("document.querySelector('#game127')?.value==='5904830'")
    p.goto(base+'/videos/?match=5795572')
    q('.movie103').first.wait_for()
    assert q('a[href="/records/matches/5795572/"]').count()==2
    p.goto(base+'/videos/shorts/?match=5795560')
    q('.movie103').first.locator('a[href="/match/?fixture=5795560"]').click()
    slot=q('[data-video-match="5795560"]')
    slot.scroll_into_view_if_needed()
    slot.locator('a[href*="NUpNGNz_grU"]').first.wait_for()
    assert slot.locator('.scope131').first.inner_text()=='이 경기 영상'
    assert not errors,errors
    p.close()
    print('Player match log, archived game, calendar and contextual clips passed at 320, 390 and 1366 px')

if __name__=='__main__':
    collection()
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
        check(b)
        b.close()
