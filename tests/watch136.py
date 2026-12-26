"""Offline transitions from unresolved listings to TVING, official clips and withdrawal."""
import os, shutil
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from verify55 import path_for, root


def verify(browser):
    p=browser.new_page(viewport={'width':390,'height':870},service_workers='block',timezone_id='Asia/Seoul')
    p.set_default_timeout(8500)
    p.clock.set_fixed_time('2026-12-26T16:30:00+09:00')
    key,t,pair='pwatch136','2026-12-27T00:00','FC 포르투 vs CD 나시오날'
    games=dict(day='2026-12-26',leagues={},players={'hwang-in-beom':'9773'},teams={'9773':['FC 포르투','porto']},
               events={key:[t,'9773','','프리메이라리가','',pair,'/match/?player=hwang-in-beom&date=2026-12-27']})
    listings=dict(matches={},reviews={key:dict(t=t,title=pair,window=24,status='partial',checked='2026-12-26T11:00',
                             providers=['spotv','tvn'],missing=['coupang','tving'])})
    def serve(r):
        u=urlsplit(r.request.url)
        if u.netloc!='cc.test':return r.abort()
        if u.path in ('/teams/data41/subscriptions/index.json','/teams/data41/subscriptions/home.json'):return r.fulfill(json=games)
        if u.path=='/watch/listings.json':return r.fulfill(json=listings)
        f=path_for(u.path)
        if f.is_dir():f=f/'index.html'
        if f.is_file() and f.is_relative_to(root):return r.fulfill(path=f)
        return r.abort()
    p.route('**/*',serve)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)[:160]))
    q=p.locator
    url='https://cc.test/watch/?view=week'
    def check_size(name):
        for width in (320,390,1366):
            p.set_viewport_size(dict(width=width,height=870))
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),name
            assert q('.tv-game').evaluate('r=>r.scrollWidth<=r.clientWidth+1')
            if os.getenv('WATCH136_SCREEN'):
                q('.tv-game').screenshot(path=Path(os.environ['WATCH136_SCREEN'])/('watch136-'+name+str(width)+'.png'))
    p.goto(url+'&status=pending')
    q('.tv-tag').wait_for()
    assert '확인 중' in q('.tv-game').inner_text()
    assert not q('.plan136,.review126').count()
    assert all(text not in q('#tv').text_content() for text in ('시간 전부터','재확인','확인 대기','일부 확인','편성 자료를 다시'))
    q('[data-watch-for]').click()
    check_size('pending')
    listings.clear()
    channel='https://www.tving.com/live/C52205'
    listings['matches']={key:[t,'official','tving','https://www.tving.com/sports','2026-12-26T13:00',pair]}
    listings['streams']={key:[t,pair,'tving',channel]}
    p.goto(url+'&status=feeUnknown')
    assert '티빙' in q('.tvChanges126 a').inner_text()
    assert q('.tvChanges126 a').get_attribute('href').endswith('#tv-event-'+key)
    q('.tvChanges126 button').click()
    assert not q('.tvChanges126 a').count()
    assert '요금 미확인' in q('.fee136').inner_text()
    assert q('.tv-game .tv-go').get_attribute('href')==channel
    assert '실시간 채널' in q('.tv-game .tv-go').inner_text()
    check_size('channel')
    q('#tv-status').select_option('direct')
    assert not q('.tv-game').count()
    source='https://www.youtube.com/@CoupangPlaySports/videos'
    stream='https://www.coupangplay.com/play/fixture136'
    listings['matches'][key]=[t,'official','coupang',source,'2026-12-26T14:00',pair,'paid']
    listings['bulletins']={key:[t,pair,'coupang','abc123xy_89']}
    listings['streams'][key]=[t,pair,'coupang',stream]
    p.goto(url+'&status=direct')
    assert '유료' in q('.tvChanges126 a').inner_text()
    assert q('.tv-proof').get_attribute('href')=='https://www.youtube.com/watch?v=abc123xy_89'
    assert '공식 공지' in q('.tv-proof').inner_text()
    assert q('.tv-game .tv-go').get_attribute('href')==stream
    assert '공식 중계 열기' in q('.tv-game .tv-go').inner_text()
    check_size('direct')
    p.reload()
    q('.tv-game').wait_for()
    assert not q('.tvChanges126 a').count()
    listings['matches'][key]=[t,'withdrawn','coupang',source,'2026-12-26T15:00',pair]
    p.goto(url+'&status=withdrawn&platform=coupang')
    assert '편성 취소' in q('.tvChanges126 a').inner_text()
    q('.tv-game').wait_for()
    assert not q('.tv-game .tv-go').count()
    assert not q('.fee136,.plan136').count()
    q('.tvChanges126 a').click()
    q('.tv-game.linked136').wait_for()
    assert q('.tv-game.linked136').get_attribute('id')=='tv-event-'+key
    assert not q('.tvChanges126 a').count()
    check_size('withdrawn')
    assert not errors,errors
    p.close()
    print('Korean player reviews, TVING channel, Coupang source and match link, fees, alerts and withdrawal passed at 320/390/1366 px')


if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
        verify(browser)
        browser.close()
