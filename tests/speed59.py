"""Verify the first screen budget, deferred UI, shared requests and local diagnostics."""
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
    p.goto(base+'/')
    p.wait_for_selector('#focus24 .person42')
    p.wait_for_selector('#lead42 .feature img')
    assert p.locator('#lead42').count()==1
    assert p.locator('#speed59-run').count()==0
    assert p.evaluate("sessionStorage.getItem('cc.homeSpeed59')") is None
    assert not errors,errors
    lazy=['/transfer/market33.js','/edition26.js']
    retired=['/magazine-rotation.js','/home-imagery.js']
    assert not any(requests[x] for x in retired)
    assert not any(requests[x] for x in lazy+['/community.css','/board-categories.js','/community-security-config.js'])
    assert sum(n for path,n in requests.items() if path.endswith('.js'))<=17
    assert requests['/transfer-news.js']==0
    assert not requests['/assets/PretendardVariable.woff2']
    assert not requests['/assets/Changgo-96.woff2']
    assert requests['/assets/Changgo-home101.woff2']==1
    assert (root/'assets/Changgo-home101.woff2').stat().st_size<110000
    assert requests['/assets/Changgo-extra132.woff2']<=1
    assert (root/'assets/Changgo-extra132.woff2').stat().st_size<36000
    assert (root/'assets/Changgo-96.woff2').stat().st_size<560000
    assert sum(n for path,n in requests.items() if path.endswith('.css'))<=8
    # Live names and late status messages must not fetch the entire common font.
    p.evaluate('''async()=>{
        for (const selector of ['#lead42 .press strong', '#storyStatus42', '#kr121 h2']) {
            const el = document.querySelector(selector)
            if (!el || getComputedStyle(el).fontFamily.includes('ChanggoCommon')) throw Error(selector)
        }
        const team=document.createElement('span')
        team.className='krMatch'
        team.textContent='퀸즈 파크 레인저스 · 웨스트 브로미치'
        document.getElementById('kr121').append(team)
        team.getBoundingClientRect()
        await document.fonts.ready
        team.remove()
        const probe=document.createElement('div')
        probe.className='info144'
        probe.innerHTML='<span class="goal144">오렐린 셰이들레르 골</span><span class="state144">갱신 대기</span><span class="place144">크레이븐 코티지</span><b>오늘 밤 뉴캐슬</b><span>코번트리 빌딩 소사이어티 아레나</span>'
        const warning=document.getElementById('match-warning55')
        const old=[warning.hidden,warning.textContent]
        warning.hidden=false
        warning.textContent='경기 정보 갱신이 늦어지고 있어요.'
        document.querySelector('#ticker91').append(probe)
        probe.getBoundingClientRect()
        await document.fonts.ready
        warning.hidden=old[0]
        warning.textContent=old[1]
        probe.remove()
    }''')
    assert not requests['/assets/Changgo-96.woff2']
    for i in [2,1]:
        p.click('#slide42 [aria-label="다음 기사"]' if i==2 else '#slide42 [aria-label="이전 기사"]')
        p.wait_for_function('i=>document.querySelectorAll("#lead42 .press a")[i-1].getAttribute("aria-hidden")==="false"',arg=i)
    p.click('.short153 [data-panel=calendar]')
    p.wait_for_selector('#hub47 select')
    p.evaluate('()=>ccFan51.calendar().then(()=>true)')
    assert requests['/teams/data41/season47/calendar.json']==1
    p.click('#games42 button:first-child')
    p.wait_for_selector('#league-choices img[src]')
    p.click('#match-centre .close153')
    assert p.locator('#match-centre').is_hidden()
    assert p.locator('#analysis21 a[href="/mag/"]').is_visible()
    assert p.locator('#leisure153 .links123 a').count()==4
    assert not any(requests[x] for x in retired)
    for name in ['intl','domestic','national','transfer','home','intl']:
        p.click('.more42')
        p.click('#directory65 a[href$="#'+name+'"]')
        p.wait_for_selector('[data-view="'+name+'"]:not([hidden])',state='attached')
        if name!='home':
            p.wait_for_selector('[data-view="'+name+'"] .hub26',state='attached')
    assert p.locator('#market33').count()==1
    for x in lazy+['/discovery-index.json','/players/overseas.json','/pulse/cups.json']:
        assert requests[x]==1,(x,requests[x])
    assert not errors,errors
    offline.add('/transfer/market33.js')
    with p.expect_event('requestfailed',predicate=lambda r:urlsplit(r.url).path=='/transfer/market33.js'):
        p.goto(base+'/?cold=1#transfer')
    p.wait_for_function("document.querySelector('[data-view=transfer]').hidden===false")
    p.wait_for_function("document.querySelector('script[src*=\"market33.js\"]')===null")
    offline.clear()
    p.evaluate("window.dispatchEvent(new Event('online'))")
    p.wait_for_selector('#market33',state='attached')
    assert p.locator('#market33').count()==1
    print('Initial budget, carousel, on-demand sections, shared calendar, deep link and recovery passed')
    browser.close()
