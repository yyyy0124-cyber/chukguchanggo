"""Offline walkthrough of a cross-club match, including stale and corrected identities."""
import os,shutil
from datetime import datetime,timedelta
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from menu138 import serve

key='980000164'
t='2026-12-29T05:45'
start=datetime.fromisoformat(t+':00+09:00')
def at(minute):return start+timedelta(minutes=minute)
def clock(minute):return int(at(minute).timestamp()*1000)
path='/matches/fc-porto-vs-nacional/test#'+key
home=[0,'623698','황인범','FC 포르투','hwang-in-beom','명단 대기']
away=[1,'927102','송민규','CD 나시오날','song-min-kyu','명단 대기']
row=dict(t=t,a='9773',b='10214',names=[home[3],away[3]],c='x61',league='프리메이라리가',u=path,source='FotMob',
         checked=at(-90).isoformat(),kr=[home,away],stats=[],events=[],out=[],state='pre',score=[],clock='',complete=True)
meta=dict(extra={key:[t,'9773','10214','x61',path,[],['FC Porto','Nacional'],'Liga Portugal']},form={},registrations={})
lineups={'_meta':meta,key:row}
summary=dict(version=1,players={})
books={}
for side,pid,name,club,slug,_ in [home,away]:
    team=[row['a'],row['b']][side]
    meta['registrations'][pid]=dict(team=team,status='active')
    meta['form'][pid]=dict(slug=slug,name=name,club=club,rows={})
    games=[dict(id=str(8800000+i),team=team,date='2026-12-'+str(28-i),status='선발' if i<side+2 else '벤치 미출전',
                stats=dict(minutes=90,goals=side,assists=1-side)) for i in range(6)]
    # Neither the target nor another club can enter the pre-match comparison.
    games.insert(0,dict(games[0],id=key,date=t[:10],season='2026/2027'))
    games.insert(1,dict(games[0],id='777888',date='2026-12-28',team='10'))
    summary['players'][slug]=dict(pid=pid,dates={g['id']:g['date'] for g in games},
                                  scope163=dict(period=team+'@2026/2027',day='2026-12-28',all=dict(numbers=[10+side,side,2])))
    books['/records/players/'+slug+'/games135.json']=dict(version=1,id=slug,games=games)
calls=[]
def route(r):
    u=urlsplit(r.request.url)
    if u.path=='/pulse/lineups.json':return r.fulfill(json=lineups)
    if u.netloc=='cc.test':
        if u.path=='/records/season135.json':
            calls.append(u.path)
            return r.fulfill(json=summary)
        if u.path in books:
            calls.append(u.path)
            return r.fulfill(json=books[u.path])
    return serve(r)

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    p=b.new_page(viewport=dict(width=390,height=860),timezone_id='Asia/Seoul',reduced_motion='reduce',service_workers='block')
    p.route('**/*',route)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_default_timeout(10000)
    p.add_init_script('window.test164='+str(clock(-90))+';Date.now=()=>window.test164')
    def advance(minute):
        row['checked']=at(minute).isoformat()
        p.evaluate('async now=>{window.test164=now;await ccLineups.refresh()}',clock(minute))
    def fits():
        for w in (320,390,768,1366):
            p.set_viewport_size(dict(width=w,height=860))
            assert p.evaluate("""()=>{
               const box=document.getElementById('duel164')
               return document.documentElement.scrollWidth<=innerWidth+1&&box.scrollWidth<=box.clientWidth+1&&
                [...box.querySelectorAll('.side164,.line164')].every(n=>n.scrollWidth<=n.clientWidth+1)
            }"""),w
    q=p.locator
    p.goto('https://cc.test/match/?day='+key)
    q('#duel164 .totals164').nth(3).wait_for()
    q('#duel164 img').nth(1).wait_for()
    assert q('#duel164 .bio164 strong').all_text_contents()==['황인범','송민규']
    assert q('#duel164 .role164').all_text_contents()==['명단 대기','명단 대기']
    assert q('#duel164 .totals164 b').all_text_contents()==['2경기 출전','3경기 출전','10경기 출전','11경기 출전']
    assert q('#duel164 .totals164 small').all_text_contents()==['0골 · 2도움','3골 · 0도움','0골 · 2도움','1골 · 2도움']
    assert q('#duel164 .compare164').get_attribute('href')=='/players/compare/?left=hwang-in-beom&right=song-min-kyu&scope=all'
    assert len(set(q('#duel164 .side164').evaluate_all("xs=>xs.map(n=>n.style.getPropertyValue('--base164'))")))==2
    fits()
    # Never merge two names from the same side, an invalid provider ID or a withdrawn fixture.
    assert p.evaluate("""key=>{
      const match=ccDay.snapshot().get(key),[a,b]=match.kr,meta=ccLineups.records()._meta
      const ok=(kr,r={})=>!!ccDuel164.plan(key,{...match,kr,...r},ccDay)
      const valid=ok([])&&!ok([a,[0,...b.slice(1)]])&&!ok([b,a],{a:match.b,b:match.a})&&
       !ok([a,[1,a[1],...b.slice(2)]])&&!ok([a,[1,'999',...b.slice(2)]])&&
       !ok([a,[1,'999',b[2],b[3],'atlas/888',b[5]]])&&
       !ok([a,b],{t:'2026-12-28T05:45'})&&!ok([a,b],{state:'cancelled'})
      meta.statuses159={[key]:'postponed'}
      const removed=!ok([a,b])
      delete meta.statuses159
      return valid&&removed
    }""",key)
    home[5]='선발'
    away[5]='명단 제외'
    row['out']=[[1,away[1],'Song','부상','','']]
    advance(-30)
    q('#duel164 .role164:has-text("명단 제외")').wait_for()
    assert q('#duel164 .role164').all_text_contents()==['선발','명단 제외 · 부상']
    row.update(state='in',score=[0,0],clock='24′',out=[],
               stats=[[0,home[1],'Hwang',7.1,24,85,1,18,0,0],[0,away[1],'Wrong side',9.9,24,84,2,10,2,0]])
    away[5]='벤치'
    advance(24)
    q('#duel164 .role164:has-text("교체 대기")').wait_for()
    assert '7.1' in q('#duel164').inner_text() and '9.9' not in q('#duel164').inner_text()
    q('#duel164 .compare164').focus()
    away[5]='교체 출전'
    row.update(clock='73′',score=[1,1],stats=[[0,home[1],'Hwang',7.8,73,85,1,52,0,1],[1,away[1],'Song',7.9,17,91,2,10,1,0]])
    advance(73)
    q('#duel164 .role164:has-text("교체 출전")').wait_for()
    assert p.evaluate("document.activeElement.matches('#duel164 .compare164')")
    assert '17분' in q('#duel164').inner_text() and '7.9' in q('#duel164').inner_text()
    p.wait_for_selector('#duel164 .totals164')
    before=len(calls)
    row['clock']='74′'
    row['stats'][1][4]=18
    advance(74)
    q('#duel164 .number164:has-text("18분")').wait_for()
    q('#duel164 .totals164').first.wait_for()
    assert len(calls)==before,calls
    fits()
    p.evaluate("""localStorage.setItem('cc.spoiler.v1',JSON.stringify({on:true}))""")
    p.reload()
    q('#detail33.sp-detail .sp-show').wait_for()
    assert not q('#duel164').is_visible()
    row.update(state='post',clock='',stats=[[0,home[1],'Hwang',8.0,90,86,1,63,0,1],[1,away[1],'Song',8.2,34,91,3,29,1,0]])
    advance(120)
    q('#stage97[data-phase=post] #duel164 .number164:has-text("8.2")').wait_for(state='attached')
    q('#detail33.sp-detail .sp-show').wait_for()
    assert not q('#duel164').is_visible()
    q('#detail33 .sp-show').click()
    q('#duel164').wait_for()
    assert '90분' in q('#duel164').inner_text() and '34분' in q('#duel164').inner_text()
    assert q('#duel164').count()==1 and not q('#report38 .person38:visible').count()
    # An older fixture must not inherit current-club totals from another season.
    for book in books.values():book['games'][0]['season']='2025/2026'
    p.reload()
    q('#duel164 .totals164').first.wait_for()
    assert q('#duel164 .totals164').count()==2
    assert '시즌 공식전' not in q('#duel164').inner_text()
    # Both player schedules must open the same fixture before there is a lineup row.
    # Keep a past result so the feed still passes its empty-snapshot guard.
    lineups['980000163']=dict(lineups.pop(key),t='2026-11-09T05:45',u=path.replace(key,'980000163'))
    p.evaluate("sessionStorage.removeItem('cc.day40')")
    players=[]
    for person,other,venue in [(home,away,'홈'),(away,home,'원정')]:
        fixture=dict(key=int(key),kickoff=start.isoformat(),homeId=row['a'],awayId=row['b'],
                     opponent=other[3],venue=venue,competition=row['league'])
        players.append(dict(id=person[4],name=person[2],club=person[3],fixtures=[fixture]))
    p.route('**/players/overseas.json*',lambda r:r.fulfill(json=dict(players=players)))
    for person in players:
        p.goto('https://cc.test/match/?player='+person['id']+'&date='+t[:10])
        q('#duel164').wait_for()
        assert q('.hero33').get_attribute('data-match-id')==key
        roles=q('#duel164 .role164').all_text_contents()
        assert roles==['명단 대기','명단 대기'],roles
    players[-1]['fixtures'][0]['homeId']='12345'
    p.reload()
    q('.hero33').wait_for()
    assert q('.hero33').get_attribute('data-match-id')!=key and not q('#duel164').count()
    assert not errors,errors
    b.close()
    print('Korean matchup preview, lineups, corrected subs, live stats, final and spoilers passed.')
