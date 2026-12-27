"""Korean overnight results, MLS opening fixtures and scoped player statistics."""
import json, os, re, shutil
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from menu138 import serve
from verify55 import root


def fixtures():
    def read(path):
        return json.loads((root/path).read_bytes())

    book=read('teams/data41/subscriptions/index.json')
    records=read('records/finder105.json')
    # Pin only the calendar entries and the player samples that roll forward.
    son,kim,paik='son-heung-min','kim-min-jae','paik-seung-ho'
    book['players'].update({son:'867280',kim:'9823',paik:'8658'})
    for key in ('playerSince','playerUntil'):
        for slug in (son,kim,paik):
            book[key].pop(slug,None)
    midnight='2026-12-27T00:00'
    book['events']={
        'pf2eba7e70c2f89c3da':[midnight,'8658','','EFL 챔피언십','','블랙번 로버스 vs 버밍엄 시티','/match/?player=paik-seung-ho&date=2026-12-27'],
        'p8c0eeb89269bdf53e5':['2027-02-07T08:00','867280','','프리시즌','','LAFC vs 샬럿 FC','/match/?player=son-heung-min&date=2027-02-07'],
        '6707911':['2027-02-20T10:00','960720','722265','130','','인터 마이애미 vs 신시내티','/match/?fixture=6707911'],
        '6709051':['2027-02-22T09:00','867280','1701119','130','','LAFC vs 샌디에이고','/match/?fixture=6709051'],
    }
    for mid,stamp in [('160001','2026-12-26T17:59'),('160002','2026-12-26T18:00'),
                      ('160003','2026-12-27T05:59'),('160004','2026-12-27T06:00')]:
        book['events'][mid]=[stamp,'9823','8697','54','','바이에른 뮌헨 vs 베르더 브레멘','/match/?fixture='+mid]
    records['competitions']['130']=['2027','2027-02-20T10:00']
    # The archive must still resolve the player/date route after the live feed rotates.
    records['matches']={'5837018':[midnight,'Blackburn vs 버밍엄 시티','Championship',['birmingham-city'],[paik]]}
    records['finalTeams']={'5837018':['8655','8658',[[1,paik]]]}
    records['finals']={'5837018':[0,2]}
    records['appearances'][paik]=[['5837018',midnight,'블랙번 로버스','EFL 챔피언십','교체',33,6.9,0,0,'8655']]
    records['profiles'][son].update(season=['2026',45,11,19,'2026-12-27'],years=[['2026',45,11,19]],
                                    league=['2026','MLS',31,7,15,2550,29,'2026-12-26'])
    records['appearances'][kim]=[['5881262','2026-12-19T04:30','베르더 브레멘','분데스리가','선발',90,8.5,0,0,'8697']]
    records['stats'][kim]={'5881262':[3 if field=='tackles' else None for field in records['statFields']]}
    return {'/teams/data41/subscriptions/index.json':book,'/records/finder105.json':records,'/pulse/lineups.json':{}}


def check(browser):
    mocks=fixtures()
    p=browser.new_page(timezone_id='UTC',service_workers='block',reduced_motion='reduce')
    # Still December 26 in the browser. The date query must use Korean time.
    p.clock.set_fixed_time('2026-12-27T08:30:00+09:00')
    p.set_default_timeout(8500)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)[:210]))
    def route(r):
        u=urlsplit(r.request.url)
        if u.netloc=='cc.test' and u.path in mocks:return r.fulfill(json=mocks[u.path])
        return serve(r)
    p.route('**/*',route)
    search=p.locator('#gsearch')
    panel=p.locator('#gs-out')
    links=panel.locator('.discovery-result a')
    def query(text):
        search.fill(text)
        p.wait_for_function("window.ccFinder70&&document.querySelector('#gs-out').getAttribute('aria-busy')==='false'")
        links.first.wait_for()
        assert panel.evaluate('e=>e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().right<=innerWidth+1'),text
        return links.first.inner_text()

    def spoiler(on):
        p.evaluate("""on=>{localStorage.setItem('cc.spoiler.v1',JSON.stringify({on}));
                      document.dispatchEvent(new Event('cc-spoiler'))}""",on)

    p.goto('https://cc.test/news/')
    score=re.compile(r'0\s*[–:-]\s*2\b')
    result=panel.locator('a[href="/match/?day=5837018"]')
    for width in (1366,390,320):
        p.set_viewport_size(dict(width=width,height=844))
        query('지난밤 해외파')
        urls=links.evaluate_all('links=>links.map(a=>a.getAttribute("href"))')
        assert [u for u in urls if 'fixture=16000' in u]==['/match/?fixture=160002','/match/?fixture=160003'],urls
        assert result.count()==1 and '백승호' in result.inner_text() and '종료' in result.inner_text() and score.search(result.inner_text()),links.all_inner_texts()
        spoiler(True)
        assert '경기 결과 숨김' in result.inner_text() and not score.search(result.inner_text()),result.inner_text()
        spoiler(False)
        assert score.search(result.inner_text()),result.inner_text()
        league=query('MLS 2027')
        assert links.first.get_attribute('href')=='/competitions/130/' and 'MLS' in league and '2027-02-20' in league,league
        opener=query('손흥민 개막전')
        assert '샌디에이고' in opener and '2027-02-22' in opener and '프리시즌' not in opener,opener
        assert links.first.get_attribute('href')=='/match/?fixture=6709051',opener
        goals=query('손흥민 2026 골')
        assert 'MLS 정규리그 7골' in goals and '공식전 합계 11골' in goals,goals
        tackles=query('김민재 태클')
        assert '태클' in tackles and '3회' in tackles,tackles
    assert not errors,errors
    p.close()
    print('Search 160 passed at three widths, including KST boundaries, archived scores and spoiler protection')


if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
        check(browser)
        browser.close()
