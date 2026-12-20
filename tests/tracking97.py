"""Exercise a single match URL through the announcement, live and final phases."""
from datetime import datetime, timedelta, timezone
import json, os, shutil
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from verify55 import path_for,root

book=json.loads((root/'pulse/state.js').read_text(encoding='utf8').split('window.ccSeason34=',1)[1].strip().rstrip(';'))
code,league=next((c,d) for c,d in book.items() if any(not g[3] and g[4]==c and str(g[5]).isdigit() for g in d['games'].values()))
key,game=next((k,g) for k,g in league['games'].items() if not g[3] and g[4]==code and str(g[5]).isdigit())
t,a,b,_,_,_,path=game
time=datetime.fromisoformat(t).replace(tzinfo=timezone(timedelta(hours=9)))
def iso(minutes):return (time+timedelta(minutes=minutes)).isoformat()
def clock(minutes):return int((time+timedelta(minutes=minutes)).timestamp()*1000)
pid='623698'
slug='hwang-in-beom'
who=[0,pid,'황인범','포르투',slug,'벤치']
row=dict(t=t,a=a,b=b,names=['홈','원정'],c=code,league='리그',u=path,source='FotMob',checked=iso(-15),
         kr=[who],stats=[],events=[],out=[],state='pre',score=[],clock='',complete=True)
extra='980000097'
future=iso(7*1440)[:16]
pair=[future,'9773','1','x186','/matches/porto-vs-away/test#'+extra,[],['Porto','원정'],'포르투갈컵']
meta=dict(form={pid:dict(slug=slug,name='황인범',club='포르투',rows={})},extra={extra:pair},
          registrations={pid:dict(team='9773',loan=False)})
data={'_meta':meta,key:row}
def serve(route):
    u=urlsplit(route.request.url)
    if u.path.endswith('/pulse/lineups.json'):return route.fulfill(json=data)
    if u.netloc!='cc.test':return route.abort()
    f=path_for(u.path)
    if f.is_dir():f=f/'index.html'
    if f.is_file() and f.is_relative_to(root):return route.fulfill(path=f)
    return route.fulfill(status=404,body='')

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    p=browser.new_page(viewport=dict(width=375,height=850),timezone_id='Asia/Seoul',service_workers='block')
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)[:150]))
    p.set_default_timeout(10000)
    p.route('**/*',serve)
    p.add_init_script('window.now97='+str(clock(-15))+';Date.now=()=>window.now97')
    def advance(minutes):
        row['checked']=iso(minutes)
        p.evaluate('async t=>{window.now97=t;await ccLineups.refresh()}',clock(minutes))
    p.goto('https://cc.test/players/today/')
    p.locator('.calendar97 summary').click()
    p.locator('.calendar97 select').select_option(slug)
    p.locator('.games97 a[href="/match/?day='+extra+'"]').click()
    p.wait_for_selector('#stage97[data-phase=pre]')
    assert '황인범' in p.inner_text('#stage97')
    p.goto('https://cc.test/match/?game='+key)
    p.wait_for_selector('#stage97[data-phase=pre] .players97')
    assert '벤치' in p.inner_text('#stage97')
    row.update(state='in',clock='25′',score=[1,0],shots=[[0,90,20,12],[1,78,17,20]],events=[[12,0,0,'득점','선수','']])
    advance(25)
    p.wait_for_selector('#stage97[data-phase=in] .rank97')
    assert '교체 대기' in p.inner_text('#report38')
    assert p.locator('.chart97 [role=img]').count()==6
    assert p.locator('#stage97').count()==1
    row['events'] += [[15,0,0,'교체','투입 A','교체 A'],[17,0,1,'교체','투입 B','교체 B']]
    advance(26)
    p.locator('#stage97 .a102 summary').click()
    p.locator('#stage97 .a102 select').select_option('1')
    assert '10~16분' in p.inner_text('#stage97 .a102')
    row['clock']='28′'
    row['shots'].append([1,82,23,26])
    advance(28)
    p.wait_for_selector('#stage97 .a102 details[open] .row102:has-text("0회 → 2회")')
    assert p.locator('#stage97 .a102 select').input_value()=='1'
    assert '0회 → 2회' in p.inner_text('#stage97 .a102')
    who[5]='교체 출전'
    row.update(state='post',clock='',stats=[[0,pid,'Hwang',7.3,32,None,None,None,0,1]],highlight97='AQIZOXaqyMU')
    advance(120)
    p.wait_for_selector('#stage97[data-phase=post] .players97')
    assert '32분' in p.inner_text('#stage97') and '1도움' in p.inner_text('#stage97')
    assert not p.locator('.rank97').count()
    assert p.locator('#stage97 a[href="https://www.youtube.com/watch?v=AQIZOXaqyMU"]').count()==1
    for width in [320,390,768,1280]:
        p.set_viewport_size(dict(width=width,height=890))
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    assert not errors,errors
    browser.close()
    print('Recovered fixture, player filter, bench, live projection, shots, final and official video passed')
