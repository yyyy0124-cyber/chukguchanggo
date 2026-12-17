"""Player directory, profile identity, attribution and cross-club comparison."""
import json, os, shutil, sys
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from verify55 import root, path_for
sys.path.insert(0,str(root/'_editorial'))
from players75 import parse, LEAGUES

def read(path):
    return json.loads((root/path).read_text('utf8'))

clubs=[c for code in LEAGUES for c in read('teams/data41/'+code+'.json').values()]
ids={str(row[4]) for c in clubs for row in c['roster'] if row[0]!='coach' and str(row[4]).isdigit()}
ids.update(str(p['id']) for p in read('players/atlas/pool.json')['players'])
ids.update(str(p['id']) for p in read('teams/data41/season47/careers.json').values())
for i in range(16):
    for pid,p in read('teams/data41/players75/'+str(i)+'.json').items():
        assert pid==p['id'] and int(pid)%16==i
        assert all(len(r)==5 and all(v is None or isinstance(v,int) and v>=0 for v in r[2:]) for r in p['rows'])
sample=dict(id=11,primaryTeam=dict(teamId=9),careerHistory={'careerItems':{'senior':{'seasonEntries':[
    dict(team='Seoul',seasonName='2026',appearances='1',goals='0',assists=None)]}}})
assert parse('11','9',sample)['rows'][0][2:]==[1,0,None]
assert parse('11','9',dict(sample,careerHistory={'careerItems':{'senior':{'seasonEntries':None}}})) is None
for pid,tid in [('12','9'),('11','8')]:
    try:parse(pid,tid,sample)
    except ValueError:pass
    else:raise AssertionError('Mismatched player or squad')

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    ctx=browser.new_context(timezone_id='Asia/Seoul',service_workers='block')
    def route(req):
        u=urlsplit(req.request.url)
        if u.netloc!='cc.test':return req.abort()
        f=path_for(u.path)
        if f.is_dir():f=f/'index.html'
        if f.is_file() and f.is_relative_to(root):return req.fulfill(path=f)
        return req.fulfill(status=404,body='')
    ctx.route('**/*',route)
    p=ctx.new_page()
    p.set_default_timeout(12000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)[:120]))
    base='https://cc.test/players/atlas/'
    def visit(suffix=''):
        p.goto(base+suffix)
        p.wait_for_selector('#list34[aria-busy=false]',state='attached')
    def fits():
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),p.url
    p.set_viewport_size(dict(width=360,height=820))
    visit()
    assert p.inner_text('#directory75 [role=status]')==f'{len(ids):,}명'
    assert p.locator('.row75').count()==24
    p.click('#more75')
    assert p.locator('.row75').count()==48
    p.locator('.filters34 button').nth(2).click()
    p.select_option('#role75','FW')
    p.select_option('#sort75','goals')
    assert all('공격수' in line for line in p.locator('.row75').all_text_contents())
    fits()
    p.click('#reset75')
    for term,pid in [('ㅅㅎㅁ','212867'),('맨시티 홀란드','737066'),('FC서울 클리말라','796751'),('Klimala','796751')]:
        p.fill('#atlas34 input',term)
        assert p.locator('.row75').first.get_attribute('data-player-id')==pid,term
    p.click('[data-pick="796751"]')
    p.fill('#atlas34 input','홀란드')
    p.click('[data-pick="737066"]')
    p.click('#pair75 a')
    p.wait_for_selector('.compare75')
    fits()
    assert '엘링 홀란' in p.inner_text('#profile75') and '클리말라' in p.inner_text('#profile75')
    p.wait_for_selector('#profile75 select')
    assert p.locator('#profile75 select option').count()
    p.locator('#profile75 select').select_option(index=0)
    p.locator('.compare75 a').first.click()
    p.wait_for_selector('#career75 table')
    assert '이적 이력' in p.inner_text('#career75') and '클리말라' in p.inner_text('#profile75')
    fits()
    p.set_viewport_size(dict(width=1366,height=900))
    visit('#737066')
    assert '엘링 홀란' in p.inner_text('#profile75')
    fits()
    visit('?player=999999999')
    assert '다시 선택' in p.inner_text('#profile75')
    assert not errors,errors
    print(len(ids),'distinct players, identity, filters, history, compare, responsive layout passed')
    browser.close()
