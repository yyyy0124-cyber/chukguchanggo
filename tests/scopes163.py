"""Season filters share verified totals and fixture identities across public surfaces."""
import json,os,shutil,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from menu138 import serve
from verify55 import root
sys.path.insert(0,str(root/'_editorial'))
from scopes163 import cup_totals,kind,summarize
def read(file):return json.loads((root/file).read_bytes())
people=read('records/season135.json')['players']
answers=read('records/finder105.json')['profiles']
ledger=read('teams/data41/season47/ledger106.json')
assert kind('오스트리아 1부')=='league' and kind('League Cup')=='cup'
assert kind('MLS컵 플레이오프')=='playoff' and kind('대회 미확인')=='other'
assert summarize([])['numbers']==[None]*3
review=dict(pid='3',team='10',season='2026',seasonTotal=[7,2,2],competitions=[['MLS',5,0,2],['Cup',2,2,None]])
identity=dict(id='3',team='10',season='2026')
assert cup_totals(review,identity,[7,2,2])==[2,2,None]
assert cup_totals(review,dict(identity,team='20'),[7,2,2]) is None
assert cup_totals(review,identity,[8,2,2]) is None
for key,person in people.items():
    scope=person['scope163']
    assert scope['period']==ledger[key]['team']+'@'+ledger[key]['season']
    profile=answers[key]
    assert scope['league']['numbers']==profile['league'][2:5]
    assert scope['cup']['numbers']==profile['cup'][1:4]
    assert scope['all']['numbers']==profile['season'][1:4]
    assert not set(person['classes163']).difference(person['dates'])
    if key=='son-heung-min' and scope['period']=='867280@2026':
        assert scope['league']['numbers']==[31,7,15]
        assert scope['all']['numbers']==[45,11,19]
        assert scope['cup']['numbers'][:2]==[11,2]
        assert list(person['classes163'].values()).count('playoff')==3

def check(browser):
    base='https://cc.test'
    p=browser.new_page(timezone_id='Asia/Seoul',service_workers='block',reduced_motion='reduce')
    p.route('**/*',serve)
    p.set_default_timeout(9000)
    q=p.locator
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    pid='son-heung-min'
    totals=people[pid]['scope163']
    def fit():
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),p.url
    def strings(scope):
        return [str(x) if x!=None else '–' for x in totals[scope]['numbers']]
    for width in (320,390,1366):
        p.set_viewport_size(dict(width=width,height=850))
        p.goto(base+'/players/season/?player='+pid)
        for scope in ('league','cup','all'):
            q('#scope').select_option(scope)
            assert q('.totals b').all_text_contents()==strings(scope),scope
            assert q('.log .played').count()==sum(1 for k,v in people[pid]['classes163'].items()
                    if (scope=='all' or scope==v) and ledger[pid]['games'].get(k,people[pid]['extra'].get(k))[9] in ('선발','교체','출전'))
            if scope!='all':assert '플레이오프' not in q('.log').inner_text()
            fit()
        q('#scope').select_option('cup')
        q('#center nav a').first.click()
        row=q('tr').filter(has=q('.person[href*="son-heung-min"]'))
        assert row.locator('td').all_text_contents()[2:5]==strings('cup')
        row.locator('.person').click()
        assert q('#scope').input_value()=='cup'
        p.goto(base+'/players/compare/?left='+pid+'&right=lee-kang-in&scope=cup')
        for scope in ('cup','league','all'):
            q('#scope163').select_option(scope)
            q('#season h2').wait_for()
            rows=q('#season tbody tr td:first-of-type strong').all_text_contents()
            assert [rows[i] for i in (0,4,5)]==strings(scope),(scope,rows)
            fit()
        q('[data-count="5"]').click()
        assert q('#scope163').is_hidden()
    p.goto(base+'/news/')
    for text,scope,label in [('손흥민 컵대회 골','cup','컵대회'),('손흥민 정규리그 도움','league','정규리그'),('손흥민 공식전 골','all','공식전')]:
        q('#gsearch').fill(text)
        r=q('#gs-out .discovery-result a[href*="scope='+scope+'"]').first
        r.wait_for()
        assert label in r.inner_text(),(text,r.inner_text())
    assert not errors,errors
    p.close()
if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
        check(b)
        b.close()
        print('Club, competition, season, ranking, comparison and search verified.')
