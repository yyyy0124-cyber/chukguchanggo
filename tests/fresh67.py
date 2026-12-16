"""Simulate match feeds independently of the live calendar and system clock."""
import os,shutil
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
    p.route('**/pulse/lineups.json*',lambda r:r.fulfill(json=feed))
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
    card=p.locator('#top38 .tile38').first
    card.wait_for()
    assert 'LIVE' in card.inner_text() and '19:04' in card.inner_text()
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
    pair=p.locator('#top38 .tile38').filter(has_text='샬케')
    assert pair.count()==1 and '황희찬' in pair.inner_text() and '카스트로프' in pair.inner_text()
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
    browser.close()
