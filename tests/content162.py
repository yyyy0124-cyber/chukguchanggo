"""Channel and article paths should work without opening a third-party page."""
import json,os,shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
from menu138 import serve
from verify55 import root

base='https://cc.test'
film='AoV9X7GQ8r0'
short='MC3Gg_YI-qo'
shorts={short,'avUzejfYBsg','8ciwQrmdYrc'}
yt='https://www.youtube.com/watch?v='+film
library='/videos/shorts/?full='+film
def check(b):
    p=b.new_page(timezone_id='Asia/Seoul',service_workers='block',reduced_motion='reduce')
    p.route('**/*',serve)
    p.set_default_timeout(9500)
    q=p.locator
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    def fits():
        p.evaluate('document.fonts.ready')
        assert p.evaluate("""()=>document.documentElement.scrollWidth<=innerWidth+1&&
          [...document.querySelectorAll('a.pair162')].every(a=>!a.offsetWidth||
          a.offsetHeight>=44&&a.scrollWidth<=a.clientWidth+1&&!a.parentNode.closest('a'))"""),p.url
    def snap(el,name):
        dest=os.getenv('PROOFS162')
        if dest:el.screenshot(path=Path(dest)/(name+'-'+str(w)+'.png'))
    def visit(path):
        p.goto(base+path)
    meta=json.loads((root/'records/links103.json').read_bytes())
    data=json.loads((root/'news/youtube.json').read_bytes())
    front={x['id'] for x in data['videos'][:2]+data['shorts'][:2]}
    for w in [320,390,1366]:
        p.set_viewport_size(dict(width=w,height=885))
        if film in front and short in front:
            visit('/')
            q('#sg-videos-grid').scroll_into_view_if_needed()
            q('#sg-videos-grid .pair162').first.wait_for(state='attached')
            assert q('#sg-videos-grid .pair162[href="'+library+'"]').count()==1
            assert q('#sg-videos-grid .pair162[href="'+yt+'"]').count()>=1
            if w<=390:
                assert q('#sg-videos-grid .video78:visible').count()==2
                assert q('#sg-videos-grid .pair162:visible').count()<=2
            fits()
            snap(q('#sg-videos-sec'),'shelf')
        visit('/videos/long/?q=1919')
        # Search by a stable keyword even if the full title is edited.
        search=q('.filters103 input')
        search.fill('아스널')
        jump=q('a.pair162[href="'+library+'"]')
        jump.wait_for()
        fits()
        jump.click()
        q('.play103').first.wait_for()
        assert p.url==base+library
        ids=q('.play103').evaluate_all("aa=>aa.map(a=>a.href.split('/').pop())")
        assert set(ids)==shorts
        assert q('.library103 a[href="'+yt+'"]').count()==1
        assert q('.filters103 select option').all_text_contents()==['모든 주제','축구 역사']
        fits()
        snap(q('#body103'),'series')
        q('.menu103 a[href^="/videos/long/"]').click()
        q('.play103').first.wait_for()
        assert q('.play103').count()==1 and q('.play103').get_attribute('href')==yt
        visit('/videos/shorts/?q=토트넘')
        card=q('.movie103').filter(has=q('.play103[href$="'+short+'"]'))
        jump=card.locator('.pair162')
        jump.wait_for()
        assert jump.get_attribute('href')==yt and jump.get_attribute('target')=='_blank'
        fits()
        snap(card,'short')
        visit('/news/2026-12-27-review-5837029/')
        q('.related104 a[href*="player=eom-ji-sung&game=5837029"]').wait_for()
        slot=q('[data-video-article]')
        slot.scroll_into_view_if_needed()
        preview=slot.locator('a[href="/news/2026-12-26-preview-5837029/"]')
        preview.wait_for()
        assert '프리뷰' in preview.inner_text()
        assert q('.related104 a[href="/records/matches/5837029/"]').count()==1
        fits()
        snap(q('.related104'),'article')
    meta['analysis135']['5837029'][0][2]='2026-12-27T02:00'
    p.route('**/records/links103.json',lambda r:r.fulfill(json=meta))
    visit('/news/2026-12-27-review-5837029/')
    q('.related104').wait_for()
    assert not q('.related104 a[href*="game=5837029"]').count()
    assert not errors,errors
    p.close()
    print('Verified both video directions, archive filter and review links on 3 screen widths.')
if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
        check(browser)
        browser.close()
