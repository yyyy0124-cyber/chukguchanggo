"""Offline, deterministic tests for the overseas player report."""
import json,os,shutil
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from verify55 import root,path_for

base='https://cc.test/players/analysis/'
data_url='/records/reports127.json'
first={'id':'6844223','date':'2026-12-25','opponent':'상대팀','competition':'컵대회','score':'5–0','status':'선발',
       'stats':{'minutes':75,'goals':1,'assists':0,'chances':3,'shots':4,'onTarget':2,'passPct':80,'xg':0.75},
       'source':'https://www.fotmob.com/match/6844223','href':'/match/?day=6844223',
       'previous':{'minutes':{'n':5,'avg':46},'passPct':{'n':3,'avg':85},'goals':{'n':4,'avg':0.5}},
       'summary':'전반 막판에 골을 넣었다.','articles':[{'title':'선발 75분','date':'2026-12-26','source':'기사','url':'https://www.yna.co.kr/'}]}
player={'name':'오현규','id':'oh-hyeon-gyu','club':'베식타시','season':'2026/27','league':'쉬페르리그','checked':'2026-12-25',
        'games':[first,dict(first,id='2026-12-18',date='2026-12-18',opponent='원정팀',summary='',href=None,stats={'minutes':22})],
        'regular':{'n':13,'minutes':27.38,'goals':0.38,'assists':0},'next':[
           {'opponent':'지나간 일정','kickoff':'2026-12-20T11:30:00+09:00'},
           {'opponent':'다음 상대','kickoff':'2026-12-27T23:15:00+09:00','competition':'리그','venue':'홈','href':'/match/?player=oh-hyeon-gyu&date=2026-12-27'}]}
secondary={'name':'황의조','id':'433677','club':'알라니아스포르','games':[dict(first,id='6844215',summary='',status='명단 제외',stats={},href=None,
            articles=[{'date':'2026-12-24','url':'javascript:alert(1)','title':'제외할 링크'}])]}
fixture={'version':1,'players':[player,secondary]}

def check(browser):
    p=browser.new_page(viewport={'width':390,'height':860},service_workers='block',timezone_id='Asia/Seoul')
    p.set_default_timeout(8000)
    p.clock.set_fixed_time('2026-12-26T14:30:00+09:00')
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)[:120]))
    state={'mock':True}
    def route(r):
        u=urlsplit(r.request.url)
        if u.netloc!='cc.test':return r.abort()
        if u.path==data_url and state.get('fail'):return r.abort()
        if u.path==data_url and state['mock']:return r.fulfill(json=fixture)
        f=path_for(u.path)
        if f.is_dir():f=f/'index.html'
        if f.is_file() and f.is_relative_to(root):return r.fulfill(path=f)
        return r.abort()
    p.route('**/*',route)
    q=p.locator
    def page(query=''):
        p.goto(base+query)
        q('#report127[aria-busy=false]').wait_for()
    def widths(tag):
        for w in [320,390,1440]:
            p.set_viewport_size({'width':w,'height':900})
            p.wait_for_timeout(150)
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(tag,w)
            assert q('#analysis127').evaluate('el=>el.scrollWidth<=el.clientWidth+1'),(tag,w)
            if os.getenv('REPORT_CAPTURE'):
                p.screenshot(path=Path(os.getenv('REPORT_CAPTURE'))/(tag+str(w)+'.png'),full_page=True,
                             style='#sg-bottomnav{visibility:hidden!important}')
    page('?player=oh-hyeon-gyu&game=2026-12-25')
    assert q('#game127').input_value()=='6844223'
    table=q('.compare127 table')
    assert '유효 슈팅' in q('.details127').inner_text() and '평점' not in q('.compare127').inner_text()
    assert '−5%p' in table.inner_text() and '5경기' in table.inner_text()
    assert '다음 상대' in q('.next127').inner_text() and '지나간 일정' not in q('.next127').inner_text()
    assert q('.press127 a').first.get_attribute('target')=='_blank'
    widths('compare')
    q('[data-mode=regular]').click()
    assert '27.38분' in table.inner_text()
    q('#game127').select_option('2026-12-18')
    assert 'game=2026-12-18' in p.url
    p.go_back()
    assert q('#game127').input_value()=='6844223'
    q('#player127').select_option('433677')
    assert q('.empty127').count() and not q('table').count()
    assert not q('a[href^="javascript:"]').count()
    assert q('.identity127 h2 a').get_attribute('href')=='/players/atlas/433677/'
    page('?player=433677&game=6844223')
    assert not q('.cover127').count()
    p.evaluate("localStorage.setItem('cc.spoiler.v1',JSON.stringify({on:true}))")
    page('?player=oh-hyeon-gyu')
    assert not q('.totals127,.press127,.summary127').count()
    assert '5–0' not in q('#analysis127').inner_text()
    q('.shield127 button').click()
    assert q('.totals127').count()
    q('#game127').select_option('2026-12-18')
    assert q('.shield127').count()
    p.evaluate("localStorage.removeItem('cc.spoiler.v1')")
    state.update(mock=False,fail=True)
    page()
    state['fail']=False
    q('.message127 button').click()
    q('.cover127').wait_for()
    assert q('#player127 option').count()>1
    widths('latest')
    if os.getenv('REPORT_CAPTURE'):
        page('?player=hwang-hee-chan')
        widths('real')
        source=json.loads(path_for(data_url).read_bytes())
        latest=next(x['games'][0] for x in source['players'] if x['id']=='hwang-hee-chan')
        for label,key in [('유효 슈팅','onTarget'),('기회 창출','chances')]:
            if key in latest['stats']:assert q('.compare127 [data-stat='+key+']').locator('td,dd').first.inner_text()==str(latest['stats'][key])
        assert not q('a[href^="javascript:"]').count()
        assert q('.source127 a[target=_blank]').count()
        page('?player=433677')
        widths('absent')
    assert not errors,errors
    p.close()
    print('Player analysis, per-stat sample sizes, navigation, missing records, spoiler safety and recovery passed')

if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
        check(b)
        b.close()
