"""Offline home scenarios. No dependency on a real match being in progress."""
import os
import shutil
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from verify55 import path_for,root

key='980129001'
slug='oh-hyeon-gyu'
base='https://cc.test'
kick='2030-04-03T19:00'
player=[0,'1044299','오현규','베식타시',slug,'선발']
match=dict(t=kick,a='6582',b='8699',c='x1007',source='FotMob',league='컵대회',
           names=['베식타시','상대 구단'],u='/matches/first-vs-second/example#'+key,
           events=[],stats=[],kr=[player],out=[],score=[],state='pre',clock='',
           checked='2030-04-03T09:05:00Z',complete=False)
side=['4-3-3',[[str(n),'선수 '+str(n)] for n in range(1,12)]]
match['partialXI']=[side,None]
feed={'_meta':{'form':{},'extra':{}},key:match}
reports={slug:[key]}
errors=[]
capture=os.environ.get('HOME_CAPTURE')

def route(r):
    u=urlsplit(r.request.url)
    if u.path.endswith('/pulse/lineups.json'):return r.fulfill(json=feed)
    if u.netloc!='cc.test':return r.abort()
    if u.path=='/records/report-links127.json':return r.fulfill(json=reports)
    f=path_for(u.path)
    if f.is_dir():f=f/'index.html'
    if f.is_file() and f.is_relative_to(root):return r.fulfill(path=f)
    return r.fulfill(status=404,body='')

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    p=b.new_page(viewport={'width':390,'height':860},timezone_id='UTC',service_workers='block',reduced_motion='reduce')
    p.route('**/*',route)
    p.set_default_timeout(8500)
    p.on('pageerror',lambda e:errors.append(e.stack[:200]))
    p.add_init_script('''window.kick129=Date.parse("2030-04-03T19:00+09:00")
       window.minutes129=-55
       Date.now=()=>kick129+minutes129*60000''')
    q=p.locator
    def tick(minutes):
        p.evaluate("m=>{minutes129=m;document.dispatchEvent(new Event('cc-live-tick'))}",minutes)
    def load(minutes):
        if p.url.startswith(base):p.evaluate("sessionStorage.clear()")
        p.goto(base+'/')
        tick(minutes)
        p.evaluate('async()=>{await ccLineups.ready}')
    def phase(v):
        q('#kr121[data-phase='+v+'] .krMain').first.wait_for()
    def size(label):
        for w in (320,390,1440):
            p.set_viewport_size(dict(width=w,height=860))
            p.evaluate('document.fonts.ready')
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(label,w)
            assert q('#kr121 .krCard').first.evaluate('x=>x.scrollWidth<=x.clientWidth+1'),(label,w)
            if capture:q('#kr121').screenshot(path=Path(capture)/(label+str(w)+'.png'))
    load(-55)
    phase('soon')
    assert '선발 확정' in q('#kr121').inner_text()
    size('soon')
    assert '한 팀 선발 확인' in q('#ticker91 .state144').inner_text()
    q('#ticker91 [data-view=list]').click()
    q('.krMain').first.click()
    assert '국내 중계' in q('.krSheet').inner_text()
    q('.xi129 summary').click()
    assert '한 팀' in q('.xi129 summary').inner_text() and '선수 11' in q('.xi129 p').inner_text()
    q('.krSheet button').click()
    feed[key]=dict(match,state='in',score=[2,1],clock='23′',checked='2030-04-03T10:23:00Z')
    tick(23)
    p.evaluate('async()=>await ccLineups.refresh()')
    phase('live')
    assert '2 : 1' in q('.krCard').first.inner_text()
    assert '선발' in q('.krCard').first.inner_text()
    size('live')
    assert q('#ticker91 .listBoard144 [data-phase=in] .teams38 strong').text_content()=='2 : 1'
    q('#ticker91 [data-view=grid]').click()
    assert q('#ticker91 .gridBoard144 .live38').count()==1
    tick(29)
    phase('waiting')
    assert '2 : 1' not in q('.krCard').first.inner_text()
    assert not q('#ticker91 .live38').count()
    assert '갱신 대기' in q('#ticker91 .state144').inner_text()
    tick(114)
    feed[key]=dict(match,state='post',score=[3,1],stats=[[0,'1044299','Player',8.2,87,73,3,20,1,0,0.3,6,8,9]],
                   checked='2030-04-03T11:53:00Z',complete=True)
    p.evaluate('async()=>await ccLineups.refresh()')
    phase('result')
    q('.krCard a[href*="/players/analysis/"]').first.wait_for()
    dest=q('.krCard a.score129').first.get_attribute('href')
    assert slug in dest and key in dest
    assert '평점 8.2' in q('.krCard').first.inner_text()
    size('result')
    assert q('#ticker91 .gridBoard144 [data-phase=post] .teams38 strong').text_content()=='3 : 1'
    p.evaluate('''()=>{localStorage.setItem('cc.spoiler.v1', JSON.stringify({on:true}))
        document.dispatchEvent(new Event('cc-spoiler'))}''')
    q('.krFirst em:has-text("결과 가림")').first.wait_for()
    q('.krMain').first.click()
    for sel in ['.krCard','.krSheet']:
        assert not any(s in q(sel).first.inner_text() for s in ('3 : 1','8.2','87분'))
    q('.krSheet button').click()
    p.evaluate("localStorage.removeItem('cc.spoiler.v1')")
    feed[key]=dict(match,t='2030-04-05T19:00')
    load(-55)
    q('#sg-home.quiet129').wait_for()
    assert p.evaluate('''()=>['sg-newslinks-sec','sg-videos-sec'].every(id=>
        document.getElementById(id).offsetTop<document.getElementById('match-centre').offsetTop)''')
    # Even outside the three-day match preview, an empty slate keeps all content reachable.
    tick(-6*1440)
    p.wait_for_function("document.querySelector('#sg-home').classList.contains('quiet129') && !!document.querySelector('#ticker91 .empty91')")
    tick(2*1440-60)
    phase('soon')
    assert not q('#sg-home.quiet129').count()
    assert q('#moreHome42').count()==1 and q('#sg-newslinks-sec').count()==1
    assert not errors,errors
    b.close()
    print('Home kickoff, score expiry, result, analysis link, privacy and quiet-day order passed')
