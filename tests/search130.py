"""Exercise Korean search intent against synthetic scores, schedules and listings in a local browser."""
import os, shutil
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from verify55 import root,path_for

BASE='https://cc.test'
BOOK='/teams/data41/subscriptions/index.json'
RECORDS='/records/finder105.json'
GUIDE='/watch/listings.json'
LEE='lee-kang-in'
SON='son-heung-min'
KIM='kim-min-jae'
HWANG='hwang-hee-chan'
DUEL='/match/?game=130007#h2h'
CHANNEL='/watch/?date=2026-12-27&player='+LEE
RATING='/players/analysis/?player=kim-min-jae&game=130001'
GOALS='/records/players/hwang-hee-chan/#goals'

def fixtures():
    teams={'867280':['LAFC','lafc'],'9906':['아틀레티코 마드리드','atletico'],
           '9823':['바이에른 뮌헨','bayern-munich'],'10189':['샬케 04','schalke-04'],
           '8586':['토트넘 홋스퍼','tottenham'],'9825':['아스널','arsenal']}
    ids={SON:'867280',LEE:'9906',KIM:'9823',HWANG:'10189'}
    book=dict(teams=teams,players=ids,events={},leagues={},history={})
    def event(key,player,t,pair,flag=''):
        book['events'][key]=[t,book['players'][player],'','친선경기',flag,pair,'/match/?fixture='+key]
    event('130001',KIM,'2026-12-26T23:59','뮌헨 vs 베를린')
    event('130002',HWANG,'2026-12-27T00:00','샬케 vs 함부르크')
    event('130003',SON,'2026-12-27T02:30','LAFC vs 취소된 경기','cancelled')
    event('130004',LEE,'2026-12-27T05:59','아틀레티코 마드리드 vs 라요 바예카노')
    event('130005',SON,'2026-12-27T06:00','LAFC vs 시애틀')
    event('130006',SON,'2026-12-28T03:00','LAFC vs 포틀랜드')
    lee=book['events']['130004']
    tv={'competitions':[],'matches':{'130004':[lee[0],'official','spotv',
        'https://www.spotvnow.co.kr/football/schedule','2026-12-26T21:00',lee[5],'paid']}}
    last=dict(date='2026-12-26',opponent='베를린',status='선발',minutes=90)
    names={SON:'손흥민',LEE:'이강인',KIM:'김민재',HWANG:'황희찬'}
    players={k:[v,teams[ids[k]][0],last.copy(),{}] for k,v in names.items()}
    data=dict(players=players,clubs={slug:[name,None] for name,slug in teams.values()},duels={},matches={})
    data['meetings']={'arsenal--tottenham':['2026-12-12','tottenham',4,3,1,0,2,'130007']}
    players[KIM][2]['rating']=8.7
    data['profiles']={
        KIM:{'recent':[['130001','2026-12-26','베를린',8.7],['129993','2026-12-21','프랑크푸르트',None],
                       ['129992','2026-12-20','브레멘',6.1]]},
        HWANG:{'season':['2026/27',24,13,2,'2026-12-26']}}
    return {BOOK:book,GUIDE:tv,RECORDS:data}

def check(browser):
    mock=fixtures()
    errors=[]
    capture=os.getenv('SEARCH130_CAPTURE')
    p=browser.new_page(viewport={'width':390,'height':860},service_workers='block',timezone_id='UTC')
    p.set_default_timeout(10000)
    # Korean Sunday starts during Saturday UTC.
    p.clock.set_fixed_time('2026-12-27T01:15:00+09:00')
    def serve(r):
        u=urlsplit(r.request.url)
        if u.netloc!='cc.test':return r.abort()
        if u.path in mock:return r.fulfill(json=mock[u.path])
        f=path_for(u.path)
        if f.is_dir():f=f/'index.html'
        if f.is_file() and f.is_relative_to(root):return r.fulfill(path=f)
        return r.fulfill(status=404,body='')
    p.route('**/*',serve)
    p.on('pageerror',lambda e:errors.append(str(e)[:180]))
    box,panel=p.locator('#gsearch'),p.locator('#gs-out')
    links=panel.locator('.discovery-result a')
    def query(term,url=None):
        box.fill(term)
        p.wait_for_function("window.ccFinder70&&document.querySelector('#gs-out').getAttribute('aria-busy')==='false'")
        links.first.wait_for()
        answer=links.first.inner_text()
        if url:assert links.first.get_attribute('href')==url,(term,answer,links.first.get_attribute('href'))
        assert panel.evaluate('el=>el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().left>=0&&el.getBoundingClientRect().right<=innerWidth'),term
        return answer
    def spoiler(enabled):
        p.evaluate("""on=>{
          localStorage.setItem('cc.spoiler.v1',JSON.stringify({on}))
          document.dispatchEvent(new Event('cc-spoiler'))
        }""",enabled)
    p.goto(BASE+'/news/')
    for width in (320,390,1440):
        p.set_viewport_size({'width':width,'height':850})
        p.evaluate("v=>document.documentElement.dataset.theme=v",'dark' if width==320 else 'light')
        answer=query('손흥민 다음 경기','/match/?fixture=130005')
        assert '06:00' in answer and '시애틀' in answer,answer
        answer=query('이강인 중계',CHANNEL)
        assert 'SPOTV' in answer and '중계 확정' in answer,answer
        answer=query('김민재 최근 평점',RATING)
        assert '8.7' in answer and '7.4' in answer,answer
        assert '13골' in query('황희찬 이번 시즌 골',GOALS)
        answer=query('토트넘 아스널 상대전적',DUEL)
        assert '4–3' in answer and '2승 0무 1패' in answer,answer
        query('오늘 새벽 해외파','/match/?fixture=130002')
        hits=links.evaluate_all("a=>a.map(e=>e.getAttribute('href')).filter(x=>x.startsWith('/match/'))")
        assert hits==['/match/?fixture=130002','/match/?fixture=130004'],hits
    query('내일 새벽 해외파','/match/?fixture=130006')
    answer=query('12월 28일 손흥민 경기')
    assert '포틀랜드' in answer and '시애틀' not in answer,answer
    assert '1승 0무 2패' in query('아스날 vs 토트넘 H2H',DUEL)
    spoiler(True)
    for term,value in [('아스날 vs 토트넘 H2H','4–3'),('김민재 최근 평점','8.7'),('황희찬 이번 시즌 골','13골')]:
        assert '결과 숨김' in query(term) and value not in panel.inner_text(),term
    spoiler(False)
    assert '13골' in links.first.inner_text()
    query('이강인 중계',CHANNEL)
    box.press('Enter')
    p.wait_for_url(BASE+CHANNEL)
    p.locator('.tv-game').first.wait_for()
    assert p.locator('#tv-picker').input_value()=='2026-12-27'
    assert p.locator('#tv-player').input_value()==LEE
    assert 'SPOTV' in p.locator('.tv-game').first.inner_text()
    # An empty time window must not silently borrow the next day.
    mock[BOOK]['events']={'130006':mock[BOOK]['events']['130006']}
    mock[RECORDS]['profiles']={}
    mock[RECORDS]['players'][KIM][2].pop('rating',None)
    p.goto(BASE+'/news/')
    query('오늘 새벽 해외파','/watch/?date=2026-12-27')
    answer=query('김민재 최근 평점')
    assert '8.7' not in answer and '평점 0' not in answer,answer
    answer=query('황희찬 이번 시즌 골')
    assert '13골' not in answer and '0골' not in answer,answer
    assert 'SPOTV' not in query('이강인 중계','/players/schedule/?player=lee-kang-in')
    if capture:
        mock.clear()
        from datetime import datetime,timezone
        p.clock.set_fixed_time(datetime.now(timezone.utc))
        Path(capture).mkdir(parents=True,exist_ok=True)
        p.goto(BASE+'/news/')
        for width in (390,1440):
            p.set_viewport_size({'width':width,'height':860})
            for term,tag in [('손흥민 다음 경기','next'),('이강인 중계','watch'),('김민재 최근 평점','rating'),
                             ('황희찬 이번 시즌 골','goals'),('토트넘 아스널 상대전적','duel'),('오늘 새벽 해외파','early')]:
                print(width,term,query(term).replace('\n',' · '),flush=True)
                p.screenshot(path=Path(capture)/(tag+str(width)+'.png'),animations='disabled')
    assert not errors,errors
    p.close()
    print('Next match, broadcast, ratings, season goals, head-to-head, Korean dawn and spoiler protection passed')

if __name__=='__main__':
    with sync_playwright() as pw:
        br=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
        check(br)
        br.close()
