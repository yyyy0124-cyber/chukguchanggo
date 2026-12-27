"""Simulate match feeds independently of the live calendar and system clock."""
import json,os,shutil
from collections import Counter
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from verify55 import root,path_for

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    ctx=browser.new_context(viewport={'width':375,'height':812},timezone_id='Asia/Seoul',service_workers='block')
    ctx.set_default_timeout(8000)
    requests=Counter()
    errors=[]
    offline=set()
    def route(r):
        u=urlsplit(r.request.url)
        if u.netloc!='cc.test':return r.abort()
        requests[u.path]+=1
        if u.path in offline:return r.abort()
        f=path_for(u.path)
        if u.path in ('/teams/data41/subscriptions/home.json','/teams/data41/subscriptions/index.json'):
            # The two synthetic players below are registered for the 2030 match.
            # Real contract end dates should not decide a simulated kickoff.
            calendar=json.loads(f.read_bytes())
            for player,team in [('hwang-hee-chan','10189'),('jens-castrop','9788')]:
                calendar['players'][player]=team
                calendar.setdefault('playerSince',{})[player]='2029-07-01'
                calendar.setdefault('playerUntil',{})[player]='2030-06-30'
            return r.fulfill(json=calendar)
        if f.is_dir():f=f/'index.html'
        if f.is_file() and f.is_relative_to(root):return r.fulfill(path=f)
        return r.fulfill(status=404,body='')
    ctx.route('**/*',route)
    def monitor(page):
        page.on('pageerror',lambda e:errors.append(str(e)[:160]))
    ctx.on('page',monitor)
    base='https://cc.test'
    p=ctx.new_page()
    key='980006701'
    t='2030-04-03T19:00'
    match='/match/?game='+key+'&cup=223'
    url='/matches/first-vs-second/fixture#'+key
    row=dict(t=t,a='6582',b='8699',c='223',source='FotMob',league='J1리그',
             names=['감바 오사카','가시와 레이솔'],u=url,events=[],stats=[],kr=[],out=[],
             score=[],state='pre',clock='',checked='2030-04-03T09:57:00Z',complete=False)
    rival=dict(row,**{'u':'/matches/first-vs-second/fixture#980006702'})
    cup={'223':dict(teams={'6582':['감바 오사카',None],'8699':['가시와 레이솔',None]},
                    games=[[t,row['a'],row['b'],'','16',url]])}
    feed={'_meta':{'form':{},'extra':{}},key:row,'980006702':rival}
    p.route('**/pulse/cups.json*',lambda r:r.fulfill(json=cup))
    polls=[]
    def serve_feed(r):
        u=urlsplit(r.request.url)
        if u.netloc=='raw.githubusercontent.com':polls.append(u.query)
        r.fulfill(json=feed)
    p.route('**/pulse/lineups.json*',serve_feed)
    p.add_init_script("""window.kick=Date.parse('2030-04-03T19:00:00+09:00')
        window.minutes=5
        Date.now=()=>kick+minutes*60000""")
    def visit(path):
        p.goto(base+path)
        p.evaluate('async()=>{await ccLineups.ready;if(ccLive)await ccCups48()}')
    def advance(n):
        p.evaluate("n=>{minutes=n;document.dispatchEvent(new Event('cc-live-tick'))}",n)
    def refresh():
        p.evaluate('async()=>{await ccLineups.refresh()}')
    def clear():
        p.evaluate("sessionStorage.removeItem('cc.day40')")
    visit('/live/')
    p.locator('.switch39 button').nth(1).click()
    tiles=p.locator('#games39 .tile38')
    tiles.first.wait_for()
    assert tiles.count()==1 and '시작 확인 중' in tiles.inner_text()
    assert '04.03 18:57 확인 (한국시간)' in tiles.inner_text()
    advance(-1)
    assert '예정' in tiles.inner_text()
    advance(0)
    assert '예정' not in tiles.inner_text()
    advance(121)
    assert '결과 확인 중' in tiles.inner_text()
    advance(5)
    del feed['980006702']
    feed[key]=dict(row,state='in',score=[1,0],clock="5′",checked='2030-04-03T10:04:00Z')
    refresh()
    assert 'LIVE' in tiles.inner_text() and '19:04' in tiles.inner_text()
    # A new sample observed in the foreground should produce one delivery measurement.
    p.evaluate("""()=>{window.measured=[];window.ccInsights95.track=n=>measured.push(n)}""")
    advance(6.5)
    feed[key]=dict(feed[key],clock='6′',checked='2030-04-03T10:05:00Z',collectedAt='2030-04-03T10:05:15Z')
    refresh()
    tiles.first.scroll_into_view_if_needed()
    p.wait_for_function("measured.includes('cc96_delay_90')")
    refresh()
    assert p.evaluate("measured.filter(n=>n==='cc96_delay_90').length")==1
    previous=polls[-1]
    polls.clear()
    # From 06:30, suppress a premature tick at +9s and change buckets at +10s.
    advance(6+39/60)
    p.evaluate("()=>ccLineups.tick()")
    assert not polls,polls
    advance(6+40/60)
    p.evaluate("()=>ccLineups.tick()")
    assert len(polls)==1 and polls[0]!=previous and '&q=4' in polls[0],polls
    advance(6+42/60)
    p.evaluate("()=>ccLineups.tick()")
    assert len(polls)==1,polls
    p.evaluate("""()=>{
        const row={state:'in',clock:'6′',t:'2030-04-03T19:00',checked:new Date(Date.now()).toISOString(),score:[1,0]}
        const fast={state:'in',time:'7′',stamp:Date.now(),score:'1 – 0'}
        if(!ccDay.preferFast({state:'in',clock:'6′'},fast)||
            !ccDay.preferFast({...row,clockDelayed:true},fast)||ccDay.preferFast(row,{...fast,stalled:true})||
            ccDay.preferFast(row,{...fast,state:'post',score:'0 – 0'})||
            ccDay.preferFast({...row,observations:[[row.checked,'득점 취소']]},{...fast,score:'2 – 0'})||
            ccDay.preferFast(row,{...fast,score:'0 – 0'}))throw Error('unsafe scoreboard selection')
    }""")
    del feed[key]['collectedAt']
    advance(19)
    assert '갱신 대기' in tiles.inner_text() and 'LIVE' not in tiles.inner_text()
    feed[key]=dict(feed[key],checked='2030-04-03T19:18+09:00')
    p.evaluate("window.dispatchEvent(new Event('online'))")
    p.wait_for_function("document.querySelector('#games39 .tile38')?.innerText.includes('19:18')")
    assert 'LIVE' in tiles.inner_text() and '19:18' in tiles.inner_text()
    advance(130)
    final=dict(row,state='post',score=[2,1],checked='2030-04-03T21:08+09:00')
    # Hold the previous live response while a reconnect and two manual
    # refreshes overlap. The second load must observe the new final score.
    p.evaluate("""async()=>{
        await ccLineups.refresh()
        const real=window.fetch
        let resume
        const gate=new Promise(resolve=>{resume=resolve})
        window.resumeFeed=resume
        window.feedLoads=0
        window.fetch=async (url,options)=>{
            if(!String(url).includes('raw.githubusercontent.com/') ||
               !String(url).includes('/pulse/lineups.json')) return real(url,options)
            const first=++window.feedLoads===1
            const response=await real(url,options)
            if(first){window.heldFeed=true;await gate}
            return response
        }
        window.restoreFetch=()=>{window.fetch=real}
        window.dispatchEvent(new Event('online'))
    }""")
    p.wait_for_function('window.heldFeed===true')
    feed[key]=final
    p.evaluate("""async()=>{
        const requests=[ccLineups.refresh(),ccLineups.refresh()]
        resumeFeed()
        await Promise.all(requests)
        restoreFetch()
    }""")
    assert p.evaluate('window.feedLoads')==2
    assert '종료' in tiles.inner_text() and '2 – 1' in tiles.inner_text()
    feed[key]=dict(row,checked='2030-04-03T21:09+09:00')
    refresh()
    assert '종료' in tiles.inner_text() and '2 – 1' in tiles.inner_text()
    print('Kickoff, Korea time, live expiry, duplicate matches and final score protection passed')
    clear()
    feed[key]=dict(row,score=[1])
    feed['980006703']=dict(row,t='2030-04-04T02:00',u=url.replace(key,'980006703'))
    visit('/live/')
    tiles.first.wait_for()
    assert '실시간 기록 미확인' in tiles.inner_text() and tiles.get_attribute('href')==match
    assert p.evaluate("ccDay.shortlist().next.length") == 1
    tiles.click()
    p.wait_for_selector('#state44[data-kind=wait]')
    assert '예정' not in p.inner_text('#state44')
    clear()
    feed[key]=dict(row,state='in',score=[0,0],clock="4′",checked='2030-04-03T10:04:00Z')
    visit('/')
    card=p.locator('#ticker91 .match144[data-match-id="'+key+'"]')
    card.wait_for()
    assert 'LIVE' in card.inner_text() and '19:04' in card.locator('.state144').get_attribute('title')
    assert not p.locator('#top38,#board38,#now34,#matchrail42').count()
    advance(19)
    assert '갱신 대기' in card.inner_text()
    p.evaluate("""()=>{
      const fixtures=['hwang-hee-chan','jens-castrop'].map((id,i)=>({
        id,name:i?'옌스 카스트로프':'황희찬',club:i?'묀헨글라트바흐':'샬케 04',
        fixtures:[{kickoff:'2030-04-08T03:30:00+09:00',venue:i?'원정':'홈',
        opponent:i?'샬케 04':'묀헨글라트바흐',competition:'분데스리가'}]}))
      window.ccFavorites={chosen:ps=>ps.filter(x=>fixtures.some(v=>v.id===x.id))}
      document.dispatchEvent(new CustomEvent('cc-home-players',{detail:fixtures}))
    }""")
    assert not p.locator('#ticker91 .next153').count()
    p.locator('#ticker91 [data-filter=saved]').click()
    pair=p.locator('#ticker91 .next153').filter(has_text='샬케')
    assert pair.count()==1 and '황희찬' in pair.inner_text() and '카스트로프' in pair.inner_text()
    assert '04.08 03:30' in pair.inner_text()
    assert pair.get_attribute('href')=='/match/?player=hwang-hee-chan&date=2030-04-08'
    p.locator('#ticker91 [data-filter=all]').click()
    assert not p.locator('#ticker91 .next153').count()
    clear()
    visit(match)
    p.wait_for_selector('#state44[data-kind=in]')
    assert '04.03 19:04 확인 (한국시간)' in p.inner_text('#report38')
    advance(19)
    assert p.inner_text('#state44')=='갱신 대기'
    assert p.evaluate("ccLineups.stamp('bad')==='확인 시각 미상' && ccLineups.stamp(kick+3600000)==='확인 시각 미상'")
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert not errors,errors
    print('Missing and invalid data, live list, home cards and detail status passed')
    clear()
    away=['4-4-2',[[str(i),'Player '+str(i)] for i in range(1,12)]]
    player=[1,'940976','이강인','아틀레티코','lee-kang-in','선발']
    feed[key]=dict(row,state='in',score=[0,1],clock='5′',partialXI=[None,away],
                   kr=[player],checked='2030-04-03T10:05:00Z',at='2030-04-03T09:40:00Z')
    visit('/match/?day='+key)
    p.wait_for_selector('.link37')
    assert '11명' in p.inner_text('.link37') and '22명' not in p.inner_text('.link37')
    assert p.locator('.pin36').count()==11 and p.locator('.switch36 button').get_attribute('data-side')=='1'
    p.locator('.units76 button').nth(1).click()
    assert p.locator('.pin36:not(.dim76)').count()==4
    assert '이강인 선발' in p.inner_text('#report38') and '선발 명단 확인 중' in p.inner_text('.squad33')
    advance(10)
    feed[key]=dict(feed[key],clock='3′',score=[0,0],checked='2030-04-03T10:10:00Z')
    refresh()
    assert '재확인' in p.inner_text('#state44')
    assert p.evaluate('key=>ccLineups.records()[key].score',key)==[0,1]
    feed[key]=dict(feed[key],clock='11′',score=[0,1],checked='2030-04-03T10:11:00Z',l=[away,away])
    del feed[key]['partialXI']
    advance(11)
    refresh()
    assert '22명' in p.inner_text('.link37') and 'LIVE' in p.inner_text('#state44')
    assert not errors,errors
    print('Partial XI, clock regression protection and complete squad recovery passed')

    # A corrections-only update should keep the comparison and timeline filters.
    stats=[[0,'0','First',6.2,11,70,0,12,0,0,None,1,7,10],
           [0,'0','Second',6.7,11,90,0,16,0,0,None,1,9,10],
           [1,'940976','Player 2',7.3,11,80,1,9,1,0,None,2,8,10]]
    feed[key].update(stats=stats,complete=True,events=[[3,0,1,'득점','Player 2','']])
    refresh()
    events=p.locator('[data-slot=events]')
    events.evaluate('e=>e.open=true')
    events.locator('.bar38 button').nth(1).click()
    events.locator('select').first.select_option('1')
    assert events.locator('.score76').inner_text()=='0 – 1'
    ratings=p.locator('[data-slot=ratings]')
    ratings.locator('summary').click()
    picks=ratings.locator('.pick76 select')
    picks.first.select_option(index=1)
    picks.last.select_option(index=1)
    ratings.locator('.filters76 select').select_option('7')
    stats[0][3]=7.9
    refresh()
    assert '7.9' in ratings.locator('.split76').inner_text()
    assert ratings.locator('.filters76 select').input_value()=='7'
    assert events.locator('select').first.input_value()=='1'
    assert events.locator('[aria-pressed=true]').inner_text()=='득점'
    assert p.locator('[data-slot=individual] option').evaluate_all('a=>new Set(a.map(o=>o.value)).size')==3
    feed[key]['score']=[1,1]
    refresh()
    assert not p.locator('.scorer38,.score76').count() and '대조' in events.inner_text()
    advance(130)
    feed[key].update(state='post',checked='2030-04-03T12:10:00Z',score=[2,1],events=[
        [45,3,1,'득점','Player 2',''],[90,4,0,'자책골','First',''],[110,0,0,'PK 득점','Second','']])
    refresh()
    analysis=p.locator('[data-slot=analysis]')
    analysis.locator('summary').click()
    assert '전반 종료 0–1' in analysis.inner_text() and '역전승' in analysis.inner_text()
    assert '연장 득점' in analysis.inner_text() and '90+4′' in p.inner_text('.recap38')
    shootout_review=p.evaluate("""()=>{
        const host=document.createElement('section')
        ccMatch76.analysis({state:'post',events:[],complete:true,score:[0,0],names:['홈팀','원정팀'],
            decision:{shootout:true,pens:[4,5]}},host)
        return host.textContent
    }""")
    assert '원정팀 승부차기 승리 · 4–5' in shootout_review and '승부차기 전 0–0' in shootout_review
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert not errors,errors
    print('Timeline, partial formation, ratings corrections and extra time passed')

    # Use the same match, plus a simultaneous fixture with a player calendar key.
    extra='980006705'
    pro=dict(row,a='474525',b='9906',c='x138',names=['아로사','아틀레티코'],kr=[player],
             u=url.replace(key,extra),state='in',score=[0,1],clock='5′',checked='2030-04-03T10:05:00Z')
    feed[extra]=pro
    feed[key]=dict(row,state='in',score=[1,0],clock='5′',checked=pro['checked'])
    tv=dict(players={'lee-kang-in':'9906'},teams={'9906':['아틀레티코','atletico']},leagues={'223':'J1리그'},events={
        key:[t,'6582','8699','223','','감바 오사카 vs 가시와 레이솔',match],
        'pabc':[t,'9906','','국왕컵','','아로사 vs 아틀레티코','/match/?player=lee-kang-in&date=2030-04-03'],
        'pother':[t,'9906','','국왕컵','','다른 구단 vs 아틀레티코','/match/?player=lee-kang-in&date=2030-04-03'],
        'punknown':[t,'9906','','국왕컵','','아로사 vs 아틀레티코','/match/?player=other&date=2030-04-03']})
    p.route('**/teams/data41/subscriptions/index.json*',lambda r:r.fulfill(json=tv))
    clear()
    visit('/watch/')
    game=p.locator('[data-event="'+key+'"]')
    game.wait_for()
    assert 'LIVE 5′' in game.inner_text() and '1 – 0' in game.inner_text()
    assert '0 – 1' in p.inner_text('[data-event=pabc]')
    for event in ['pother','punknown']:
        assert '시작 확인 중' in p.inner_text('[data-event='+event+']')
    advance(20)
    assert '갱신 대기' in game.inner_text() and '19:05' in game.inner_text()
    advance(20)
    feed[key]=dict(feed[key],clockDelayed=True,checked='2030-04-03T10:20:00Z')
    refresh()
    assert '재확인 중' in game.inner_text() and 'LIVE' not in game.inner_text()
    def fast(clock):
        p.evaluate("""([k,time])=>{
            ccLive.active.set(k,{state:'in',time,score:'2 – 0',stamp:Date.now(),names:['감바','가시와'],league:'J1리그'})
            document.dispatchEvent(new Event('cc-live-tick'))
        }""",[key,clock])
    fast('4′')
    assert '1 – 0' in game.inner_text() and '재확인 중' in game.inner_text()
    fast('20′')
    assert '2 – 0' in game.inner_text() and 'LIVE 20′' in game.inner_text()
    advance(130)
    feed[key]=final
    refresh()
    fast('90′')
    assert '종료' in game.inner_text() and '2 – 1' in game.inner_text()
    assert '결과 확인 중' in p.inner_text('[data-event=pother]')
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    p.evaluate("localStorage.setItem('cc.spoiler.v1',JSON.stringify({on:true,hours:0}))")
    visit('/watch/')
    game.locator('.tv-score.sp-mask').wait_for(state='attached')
    assert not game.locator('.tv-score').is_visible()
    p.evaluate("localStorage.removeItem('cc.spoiler.v1')")
    print('Broadcast results, player calendar identity, late clocks, finality and spoiler protection passed')

    domestic={'138':dict(teams={'474525':['아로사',None],'9906':['아틀레티코',None]},
        games=[[t,'474525','9906','',extra,'16',pro['u']]],season='2030',checked=pro['checked'])}
    p.route('**/teams/data41/domestic.json*',lambda r:r.fulfill(json=domestic))
    clear()
    visit('/live/?cup=138&match='+extra)
    hero=p.locator('.cupMain')
    hero.wait_for()
    assert 'LIVE 5′' in hero.inner_text() and '0 – 1' in hero.inner_text()
    advance(130)
    feed[extra]=dict(pro,state='post',score=[0,3],checked=final['checked'])
    refresh()
    assert '종료' in hero.inner_text() and '0 – 3' in hero.inner_text()
    # The cup book sometimes finishes first. Keep the same final score on all surfaces.
    domestic['138']['games'][0][3]='0-3'
    feed[extra]=pro
    for path,selector in [('/players/today/','#games39 .tile38'),('/match/?day='+extra,'.hero33'),('/watch/','[data-event=pabc]'),('/','#ticker91 .match144')]:
        clear()
        visit(path)
        target=p.locator(selector).filter(has_text='아로사').first
        if path=='/':
            target.locator('.teams38 strong').filter(has_text='0 : 3').wait_for()
        else:
            target.get_by_text('0 – 3',exact=True).wait_for()
        assert '종료' in target.inner_text(),path
    assert not errors,errors
    print('Cup detail and cross-page results stay in sync regardless of feed order')
    upcoming='980006706'
    domestic['138']['games'].append(['2030-04-04T03:00','9906','474525','',upcoming,'16',url.replace(key,upcoming)])
    clear()
    visit('/')
    p.locator('#ticker91 [data-period=tomorrow]').click()
    tile=p.locator('#ticker91 .match144[href*="match='+upcoming+'"]')
    tile.wait_for()
    assert tile.get_attribute('data-kick')=='2030-04-04T03:00'
    assert tile.get_attribute('data-phase')=='pre' and '03:00' in tile.inner_text()
    assert '스페인 국왕컵' in tile.inner_text() and '종료' not in tile.inner_text()
    tile.click()
    hero.wait_for()
    assert '03:00 한국시간 · 예정' in hero.inner_text()
    advance(480)
    p.evaluate("document.dispatchEvent(new Event('cc-day'))")
    assert '시작 확인 중' in hero.inner_text() and '예정' not in hero.inner_text()
    domestic['138']['games'][1][3]='1-1'
    domestic['138']['decisions']={upcoming:dict(shootout=True,pens=[4,5])}
    tv['events'][upcoming]=['2030-04-04T03:00','9906','474525','138','','아틀레티코 vs 아로사','/live/?cup=138&match='+upcoming]
    tv['teams']['474525']=['아로사','']
    visit('/watch/?date=2030-04-04')
    shootout=p.locator('[data-event="'+upcoming+'"]')
    shootout.locator('.tv-pens').wait_for()
    assert '1 – 1' in shootout.inner_text() and '4 – 5' in shootout.inner_text()
    assert '승부차기' in shootout.inner_text()
    assert not errors,errors
    print('Upcoming domestic cup appears on home, opens the correct detail and expires at kickoff')
    browser.close()
