"""A single player fixture as its date is held, confirmed, moved and cancelled."""
import json,os,shutil
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from menu138 import serve
from verify55 import root

base='https://cc.test'
player='lee-kang-in'
mid='980000165'
day='2027-01-17'
old=day+'T23:00'
path='/players/schedule/?player='+player
guide='/teams/data41/subscriptions/'
club='아틀레티코 마드리드'
opponent='레알 소시에다드'
game=[day,'9906','8560','87','pending',club+' vs '+opponent,'/match/?game='+mid,1,'20261227T024705Z']
data=dict(players={player:'9906'},leagues={'87':'라리가'},teams={'9906':[club,'atletico'],'8560':[opponent,'real-sociedad']},
          events={mid:game},history=[[mid,old,'',day,'pending','2026-12-27T11:47+09:00']])
roster=json.loads((root/'players/overseas.json').read_text('utf8'))
person=next(p for p in roster['players'] if p['id']==player)
person.update(club=club,registration=dict(status='active'),fixtures=[dict(key=int(mid),opponent=opponent,venue='홈',competition='라리가',
              source='https://example.org/',homeId='9906',awayId='8560',kickoff=old+':00+09:00')])
roster['players']=[person]
def route(r):
    u=urlsplit(r.request.url)
    if u.netloc=='cc.test':
        if u.path in (guide+'index.json',guide+'players165.json'):return r.fulfill(json=data)
        if u.path=='/players/overseas.json':return r.fulfill(json=roster)
        if u.path=='/match/games.json':
            return r.fulfill(json={mid:[old,'atletico','real-sociedad',[],'esp.1','20','/matches/atletico-madrid-vs-real-sociedad/test#'+mid]})
    return serve(r)
def check(browser):
    p=browser.new_page(timezone_id='Asia/Seoul',service_workers='block',reduced_motion='reduce')
    p.clock.set_fixed_time('2026-12-27T14:00:00+09:00')
    p.set_default_timeout(9000)
    p.route('**/*',route)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    q=p.locator
    p.goto(base+path)
    board=q('#fixture-catalogue')
    card=board.locator('.fx-wait165')
    card.wait_for()
    assert board.locator('article').count()==1
    assert not card.locator('.fx-left,[data-ics],.fx-tv').count()
    assert '23:00' not in board.inner_text() and '시간 미정' in card.inner_text()
    q('[data-fx-view=changes]').press('Enter')
    q('[data-day="'+day+'"]').click()
    assert 'view=changes' in p.url and 'date='+day in p.url
    card.locator('summary').press('Enter')
    assert '23:00' in card.inner_text()
    for w in [320,390,768,1366]:
        p.set_viewport_size(dict(width=w,height=830))
        assert p.evaluate("""()=>document.documentElement.scrollWidth<=innerWidth+1&&
         [...document.querySelectorAll('.fx-wait165,.fx-controls button,.fx-history165')].every(e=>e.scrollWidth<=e.clientWidth+1)"""),w
    card.locator('a.game33').click()
    q('.hero33[data-held165]').wait_for()
    assert not q('.hero33 [data-match-alert],#alarm34:visible').count()
    assert '23:00' not in q('.hero33').inner_text()
    assert q('.hero33 [data-match-pick]').is_visible()
    def revise(t,state):
        data['history'].append([mid,game[0],game[4],t,state,'2026-12-27T14:00+09:00'])
        game[0],game[4],game[7]=t,state,game[7]+1
    revise('2027-01-18T05:00','')
    p.goto(base+path+'&date='+day)
    q('.fx-history165').wait_for()
    assert '일정이 변경된 경기' in board.inner_text()
    assert board.locator('article').count()==1 and '05:00' in board.inner_text() and '23:00' not in board.inner_text()
    with p.expect_download() as download:
        q('[data-ics]').click()
    ics=download.value.path().read_text('utf8')
    assert 'UID:match-'+mid+'@' in ics and 'SEQUENCE:2' in ics and 'DTSTART:20270117T200000Z' in ics
    for state,label in [('postponed','경기 연기'),('cancelled','경기 취소')]:
        revise('2027-01-18T05:00',state)
        p.goto(base+path+'&view=changes')
        card.wait_for()
        assert label in card.inner_text() and '05:00' not in card.inner_text()
        assert not q('[data-ics]').count()
    assert not errors,errors
    p.close()
if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
        try:check(b)
        finally:b.close()
    print('Player fixtures, changed dates, alerts, keyboard, history and one-time ICS passed.')
