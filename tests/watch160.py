"""Offline replay of last night's Korean-player scores and shareable TV filters."""
import os, shutil
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import sync_playwright
from verify55 import path_for, root


def verify(browser):
    p=browser.new_page(viewport={'width':390,'height':860},timezone_id='America/Los_Angeles',
                       service_workers='block',reduced_motion='reduce')
    p.set_default_timeout(8000)
    p.clock.set_fixed_time('2031-01-01T11:30:00+09:00')
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)[:160]))
    games=dict(day='2031-01-01',leagues={},players={},teams={},events={})
    listings,players,feed={},{},{'_meta':{'form':{},'extra':{}}}
    # Player-only subscription rows know one club and a translated opponent.
    def fixture(key,t,a,b,club,opponent,localized,league,code,side,slug,name,score):
        tid=(a,b)[side]
        games['players'][slug]=tid
        games['teams'][tid]=[club,'']
        pair=' vs '.join([localized,club] if side else [club,localized])
        url=f'/match/?player={slug}&date={t[:10]}'
        games['events']['p'+key]=[t,tid,'',league,'',pair,url]
        listings['p'+key]=[t,'official','spotv','https://www.spotvnow.co.kr/football/schedule','2030-12-30T15:00',pair,'paid']
        form=dict(date=t[:10],opponent=localized,competition=league,key=key)
        players[slug]=dict(id=slug,name=name,club=club,league=league,fixtures=[],form=dict(games=[form]))
        feed[key]=dict(t=t,a=a,b=b,c=code,league=league,u='/matches/fixture/test#'+key,source='FotMob',
                       names=[opponent,club] if side else [club,opponent],kr=[[side,key,name,club,slug,'선발']],
                       out=[],stats=[],events=[],score=score,state='post',clock='',complete=True,checked='2031-01-01T09:00+09:00')

    fixture('5837018','2031-01-01T00:00','8655','8658','버밍엄 시티','Blackburn','블랙번 로버스','EFL 챔피언십','x48',1,'paik-seung-ho','백승호',[0,2])
    fixture('5794012','2031-01-01T00:00','9925','9927','셀틱','Motherwell','마더웰','스코틀랜드 프리미어십','x64',0,'yang-hyun-jun','양현준',[1,1])
    fixture('5811851','2030-12-31T18:00','1773','10001','베스테를로','OH Leuven','OH 뢰번','벨기에 프로리그','x40',1,'yang-min-hyeok','양민혁',[0,0])
    fixture('5794016','2031-01-01T05:59','8597','8548','레인저스','Kilmarnock','킬마녹','스코틀랜드 프리미어십','x64',1,'kim-min-su','김민수',[1,4])
    for key,t in [('9810001','2030-12-31T17:59'),('9810002','2031-01-01T06:00'),('9810003','2031-01-01T17:00')]:
        games['events'][key]=[t,'11','12','league','','A vs B','/match/?game='+key]

    def serve(r):
        u=urlsplit(r.request.url)
        if u.path.endswith('/pulse/lineups.json'):return r.fulfill(json=feed)
        if u.netloc!='cc.test':return r.abort()
        if u.path in ('/teams/data41/subscriptions/index.json','/teams/data41/subscriptions/home.json'):return r.fulfill(json=games)
        if u.path=='/players/overseas.json':return r.fulfill(json=dict(players=list(players.values())))
        if u.path=='/watch/listings.json':return r.fulfill(json=dict(matches=listings))
        f=path_for(u.path)
        if f.is_dir():f=f/'index.html'
        if f.is_file() and f.is_relative_to(root):return r.fulfill(path=f)
        return r.abort()

    p.route('**/*',serve)
    q=p.locator
    url='https://cc.test/watch/'
    p.goto(url+'?kr=1')
    q('.tv-game').first.wait_for()
    q('[data-time=lastnight]').click()
    assert 'view=lastnight' in p.url
    assert '12.31 18:00 ~ 01.01 06:00' in q('#tv-when').inner_text()
    assert q('.tv-game').count()==4
    q('.tv-game[data-phase=post]').first.wait_for()
    for key,r in feed.items():
        if key=='_meta':continue
        row=q('#tv-event-p'+key)
        assert row.get_attribute('data-match-id')==key,row.inner_text()
        assert row.locator('.tv-phase').inner_text()=='종료'
        assert row.locator('.tv-score').inner_text()==' – '.join(map(str,r['score']))
        assert row.locator('.tv-teams').get_attribute('href')=='/match/?day='+key
    q('#tv-event-p5837018 [aria-label$=" 공유"]').click()
    assert q('.broadcast-share input').input_value()=='https://chukguchanggo.com/match/?day=5837018'
    q('.broadcast-share').get_by_role('button',name='닫기').click()
    for width in (320,390,1366):
        p.set_viewport_size(dict(width=width,height=860))
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),width
    p.evaluate("localStorage.setItem('cc.favoritePlayers.v1',JSON.stringify(['paik-seung-ho']))")
    q('#tv-provider').select_option('spotv')
    q('#tv-status').select_option('paid')
    q('#tv-player').select_option('paik-seung-ho')
    q('#tv-mine').click()
    assert parse_qs(urlsplit(p.url).query)==dict(kr=['1'],mine=['1'],view=['lastnight'],platform=['spotv'],status=['paid'],player=['paik-seung-ho'])
    p.reload()
    q('#tv-event-p5837018[data-phase=post]').wait_for()
    assert q('.tv-game').count()==1 and q('[data-time=lastnight]').get_attribute('aria-pressed')=='true'
    assert q('#tv-player').input_value()=='paik-seung-ho' and q('#tv-provider').input_value()=='spotv'
    assert q('#tv-status').input_value()=='paid' and q('#tv-mine').get_attribute('aria-pressed')=='true'
    assert q('.tv-nav a[href^="/live/"]').get_attribute('href')=='/live/?night=last&mine=1&kr=1'
    q('#tv-picker').fill('2030-12-31')
    assert 'date=2030-12-31' in p.url and 'view=' not in p.url
    q('[data-time=lastnight]').click()
    assert 'view=lastnight' in p.url and 'date=' not in p.url
    p.evaluate("localStorage.setItem('cc.spoiler.v1',JSON.stringify({on:true,mine:true}))")
    p.goto(url+'?view=week#tv-event-5837018')
    q('.tv-past[open] #tv-event-p5837018.linked136 .tv-score[aria-hidden=true]').wait_for(state='attached')
    assert not q('#tv-event-p5794012 .tv-score[aria-hidden=true]').count()
    assert not errors,errors
    p.close()
    print('Last night KST boundaries, four translated fixture names, detail/share links, saved filters and spoiler protection passed')


if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
        verify(browser)
        browser.close()
