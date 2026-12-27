"""Check both directions of the match, story and video links without YouTube requests."""
import json,os,shutil
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from menu138 import serve
from verify55 import root

base='https://cc.test'
pair='VRwJH7BlCk0'
lee='8jnh6-3Xe7M'
first='5837029'
second='5794016'
valencia='5868161'
preview='/news/2026-12-26-preview-5837029/'
review='/news/2026-12-27-review-5837029/'
story='/news/2026-12-14/'
record=lambda mid:'/records/matches/'+mid+'/'

def check(b):
    feed=json.loads((root/'news/youtube.json').read_text('utf8'))
    # A general video appears first and must not take the Valencia clip's report.
    source=feed['shorts']+feed.get('archive140',{}).get('shorts',[])
    feed['shorts']=[v for v in source if v['id'] in [pair,lee]]
    feed['videos']=[dict(id='film1234567',title='이강인과 엄지성의 전술 이야기')]
    feed.pop('archive140',None)
    p=b.new_page(timezone_id='Asia/Seoul',service_workers='block',reduced_motion='reduce')
    p.clock.set_fixed_time('2026-12-27T14:00:00+09:00')
    p.set_default_timeout(8500)
    p.route('**/*',lambda r:r.fulfill(json=feed) if urlsplit(r.request.url).path=='/news/youtube.json' else serve(r))
    # Hold a single finished row for player-date links after the live window rotates.
    finished=dict(t='2026-12-27T00:00',a='8602',b='10003',c='x48',state='post',complete=True,
        u='/matches/wolverhampton-wanderers-vs-swansea-city/2v1xt1#5837029',source='FotMob',
        names=['울버햄프턴','스완지 시티'],league='Championship',score=[2,2],checked='2026-12-27T10:52+09:00',
        kr=[[1,'1107283','엄지성','스완지 시티','eom-ji-sung','선발']],events=[],stats=[],out=[],clock='')
    p.route('**/pulse/lineups.json*',lambda r:r.fulfill(json={'_meta':{'form':{}},first:finished}))
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    q=p.locator
    def fits():
        assert p.evaluate("""()=>document.documentElement.scrollWidth<=innerWidth+1&&
          [...document.querySelectorAll('.movie103 a')].every(x=>!x.offsetWidth||x.scrollWidth<=x.clientWidth+1)"""),p.url
    def clip(vid):
        return q('.movie103').filter(has=q('.play103[href$="'+vid+'"]'))
    def video(vid):
        slot=q('[data-video-article],[data-video-match]').first
        slot.wait_for(state='attached')
        slot.evaluate('e=>e.scrollIntoView({block:"center"})')
        slot.locator('.play103').first.wait_for()
        assert slot.locator('.play103').first.get_attribute('href').endswith(vid),p.url
        assert slot.locator('.scope131').first.inner_text()=='이 경기 영상'
        assert slot.locator('.play103[href$="'+vid+'"]').count()==1
        fits()
    for width in (320,390,1366):
        p.set_viewport_size(dict(width=width,height=860))
        p.goto(base+'/videos/')
        v=clip(lee)
        v.wait_for()
        assert v.locator('a[href^="/news/"]').first.get_attribute('href')==story
        assert q('a[href="'+story+'"]').count()==1
        card=clip(pair)
        assert card.locator('a[href^="/records/matches/"]').evaluate_all("aa=>aa.map(a=>a.pathname)")==[record(first),record(second)]
        for mid in [first,second]:
            assert card.locator('a[href$="game='+mid+'"]').count()==1
            assert card.locator('a[href^="/news/"][href$="-'+mid+'/"]').count()==1
        assert not card.locator('a[href^="/records/duels/"]').count()
        fits()
        if out:=os.getenv('CONTENT165_SCREEN'):
            card.screenshot(path=Path(out)/('two-games-'+str(width)+'.png'))
            v.screenshot(path=Path(out)/('valencia-'+str(width)+'.png'))
        v.locator('summary').press('Enter')
        assert v.locator('a[href="/players/lee-kang-in/"]').is_visible()
        fits()
        v.locator('a[href="'+story+'"]').click()
        video(lee)
        assert q('[data-video-article] .card103 a').first.get_attribute('href').endswith(lee)
        q('.related104 a[href="'+record(valencia)+'"]').click()
        video(lee)
        assert q('main a[href="'+story+'"],[data-video-match] a[href="'+story+'"]').count()==1
        if width==320:continue
        p.goto(base+'/match/?player=eom-ji-sung&date=2026-12-27')
        video(pair)
        assert q('[data-video-match="'+first+'"]').count()==1
        for mid in [first,second]:
            p.goto(base+record(mid))
            video(pair)
            q('[data-video-match] a[href^="/videos/?match="]').click()
            q('.play103').first.wait_for()
            assert q('.play103').first.get_attribute('href').endswith(pair)
        p.goto(base+preview)
        video(pair)
        assert q('[data-video-article] a[href="'+review+'"]').count()==1
        q('main article a[href^="/match/"]').first.click()
        video(pair)
        jump=q('main a[href="'+review+'"],[data-video-match] a[href="'+review+'"]')
        assert jump.count()==1
        jump.click()
        video(pair)
        assert q('main a[href="'+preview+'"]').count()==1
        p.evaluate("localStorage.setItem('cc.spoiler.v1',JSON.stringify({on:true}));document.dispatchEvent(new Event('cc-spoiler'))")
        assert not q('[data-video-article] .play103:visible').count()
        p.evaluate("localStorage.removeItem('cc.spoiler.v1')")
    assert not errors,errors
    p.close()
    print('Exact video and report links, two fixtures, review path and spoilers passed at 320, 390 and 1366 px.')

if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
        check(b)
        b.close()
