"""Offline season transitions across the league table, fixtures and player links."""
import json, os, shutil, sys
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from menu138 import serve
from verify55 import root

sys.path.insert(0,str(root/'_editorial'))
import lineups, matchday


def fixtures():
    state=lineups.season_state()
    book=json.loads((root/'teams/data41/season47/calendar.json').read_bytes())
    leaders=json.loads((root/'teams/data41/season47/leaders.json').read_bytes())
    def division(code,season,home,away,mid,stamp):
        table={};members={}
        for rank,(slug,name) in enumerate((home,away),1):
            tid=lineups.league_team_id(slug)
            assert tid
            members[slug]=[tid,name]
            table[slug]=[rank,0,0,0,'',0,0,0,0,0]
        games={mid:[stamp,home[0],away[0],[],code,'1','/matches/team-vs-team/path#'+mid]}
        day='2027-01-12'
        state[code]=dict(day=day,season=season,table=table,members=members,games=games)
        league=str(lineups.CODES[code])
        ids=[int(x[0]) for x in members.values()]
        book[league]=dict(day=day,season=season,teams=dict(members.values()),games=[[stamp,*ids,'',int(mid)]])
        leaders[league]=dict(day=day,season=season,boards=[[],[],[],[],[]])
    division('kor.1','2027',('suwon-samsung','수원 삼성'),('gangwon','강원FC'),'9900161','2027-02-28T15:00')
    division('kor.2','2027',('fc-seoul','FC서울'),('daegu','대구FC'),'9900162','2027-02-28T16:00')
    division('eng.1','2027/2028',('club-999160','새 구단'),('arsenal','아스널'),'9900163','2027-08-15T00:00')
    state['eng.1']['games']['9900163'][5]='regular'
    clubs=lineups.season_clubs({'fc-seoul':dict(name='FC서울',code='kor.1')},state)
    assert clubs['fc-seoul']['league']=='K리그2' and clubs['suwon-samsung']['code']=='kor.1'
    assert clubs['club-999160']['name']=='새 구단'
    assert matchday.clubids(['','club-999160','arsenal','eng.1'])==['999160',lineups.TEAM_IDS['arsenal']]
    assert not lineups.league_team_id('club-'+lineups.TEAM_IDS['arsenal'])
    assert not lineups.league_team_id('club-999160-extra')
    return state,book,leaders


def check(browser):
    state,calendar,leaders=fixtures()
    base='/teams/data41/season47/'
    archive=base+'archive/'
    index=json.loads((root/'teams/data41/season47/archive/index.json').read_bytes())
    assert 5070991 in index['130-2026']
    index['47-2026-2027']=[9981161]
    old=dict(season='2026/2027',teams={'1':'홈 구단','2':'원정 구단'},
             games=[['2026-10-31T22:00',1,2,'2-1',9981161]])
    mocks={base+'calendar.json':calendar,base+'leaders.json':leaders,archive+'index.json':index,
           archive+'47-2026-2027.json':dict(calendar=old)}
    teams=json.loads((root/'teams/data41/subscriptions/index.json').read_bytes())
    teams['teams']['999160']=['새 구단','']
    teams['events']['9900163']=['2027-08-15T00:00','999160','9825','47','','새 구단 vs 아스널','/match/?fixture=9900163']
    mocks['/teams/data41/subscriptions/index.json']=teams
    def route(r):
        u=urlsplit(r.request.url)
        if u.netloc=='cc.test':
            if u.path=='/pulse/state.js':
                return r.fulfill(content_type='text/javascript',body='window.ccSeason34='+json.dumps(state)+';')
            if u.path in mocks:return r.fulfill(json=mocks[u.path])
        return serve(r)
    p=browser.new_page(viewport=dict(width=1366,height=864),timezone_id='Asia/Seoul',
                       service_workers='block',reduced_motion='reduce')
    p.set_default_timeout(8000)
    p.clock.set_fixed_time('2027-01-12T10:00:00+09:00')
    p.route('**/*',route)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)[:190]))
    q=p.locator
    def visit(path):
        p.goto('https://cc.test'+path)
    visit('/')
    assert p.evaluate("ccClubs30['fc-seoul'].code==='kor.2' && ccClubs30['suwon-samsung'].code==='kor.1'")
    assert p.evaluate("ccPulse.games['9900163'][1]==='club-999160' && ccClubs30['club-999160'].name==='새 구단'")
    assert p.evaluate("ccLeagueData.leagues.filter(l=>l.id.startsWith('kor.')).every(l=>!l.results.length&&l.next.length===1)")
    assert p.evaluate("""() => {
      const league=ccLeagueData.leagues.find(l=>l.id==='eng.1')
      const mount=document.createElement('div')
      ccStandings28(mount,league)
      return !!mount.querySelector('a[href="/teams/?club=999160"]') &&
        [...mount.querySelectorAll('.rank28')].every(n=>n.textContent==='–')
    }""")
    p.evaluate("ccSeason47('leaders')")
    q('#hub47 a[href="/competitions/47/"]').wait_for(state='attached')
    assert '2027/2028' in q('#hub47').text_content()
    visit('/teams/suwon-samsung/')
    assert 'K리그1' in q('.club-source30').inner_text()
    assert 'K리그2' not in q('.intro').inner_text()
    assert 'undefined' not in q('.season33').inner_text()
    visit('/teams/?league=kor.1')
    q('[data-group="kor.1"] a[href="/teams/suwon-samsung/"]').wait_for()
    assert not q('[data-group="kor.1"] a[href="/teams/fc-seoul/"]').count()
    visit('/teams/?league=eng.1')
    q('.extraGrid71 summary').filter(has_text='새 구단').wait_for()
    p.set_viewport_size(dict(width=320,height=750))
    visit('/stats/?league=9080')
    q('a.credit52[href="/competitions/9080/"]').wait_for()
    visit('/match/?game=9900163')
    q('.duo33 a[href="/teams/?club=999160"]').wait_for()
    assert '새 구단' in q('.hero33').inner_text()
    assert '플레이오프' not in q('.hero33').inner_text()
    assert not q('.rivals140').count()
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    q('.duo33 a[href="/teams/?club=999160"]').click()
    q('.extraGrid71 details[open] a[href="/match/?fixture=9900163"]').wait_for()
    for param in ['fixture=9981161','game=9981161','fixture=5070991','game=5070991&cup=130']:
        visit('/match/?'+param)
        hero=q('.hero33')
        assert hero.get_attribute('data-phase')=='post',param
        assert ('2026/2027' if '9981161' in param else 'MLS · 2026') in hero.inner_text(),param
        assert ('2 – 1' if '9981161' in param else '1 – 1') in hero.inner_text(),param
    assert not errors,errors
    p.close()
    print('Promoted clubs, division swaps, preseason standings, leaderboards and historical match links passed')


if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
        check(browser)
        browser.close()
