"""Test shared search against local pages, including recovery and keyboard use."""
import os,shutil,json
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
    box=p.locator('#gsearch')
    out=p.locator('#gs-out')
    links=out.locator('.discovery-result a')
    def query(q):
        box.fill(q)
        links.first.wait_for()
        return links.evaluate_all('aa=>aa.map(a=>a.getAttribute("href"))')
    assert requests['/finder70.js']==0
    assert requests['/teams/data41/kor.1.json']==0
    def settled():
        p.wait_for_function("window.ccFinder70 && document.querySelector('#gs-out').getAttribute('aria-busy')==='false'")
    def check_stories(urls):
        published={row[3] for row in json.loads((root/'news/wire.json').read_text())['rows']}
        assert any(x.startswith(('/mag/','/news/')) for x in urls)
        assert all(x.startswith(('/mag/','/news/')) or (x.startswith('https://') and x in published) for x in urls)
    box.fill('밀월')
    settled()
    size=p.evaluate('ccFinder70.counts()')
    print('Searchable clubs and individual players:',size,flush=True)
    # The list of cup entrants changes each round. Placeholder winners are
    # visible in fixtures but are not searchable club identities.
    calendar=json.loads((root/'teams/data41/subscriptions/index.json').read_bytes())
    clubs={tid for tid,(name,slug) in calendar['teams'].items()
           if tid.isdigit() and name and not name.endswith(('승자','패자'))}
    assert '53' in calendar['leagues'] and '134' not in calendar['leagues']
    assert size['clubs']==len(clubs) and size['players']>3000
    for term,url in [
        ('ㅅㅎㅁ','/players/son-heung-min/'),('ㅇㄱㅇ','/players/lee-kang-in/'),
        ('ㅁㅇ','/teams/man-utd/'),('아스널','/teams/arsenal/'),
        ('맨시티','/teams/man-city/'),('Heung-Min Son','/players/son-heung-min/'),
        ('손 흥민 중계','/players/schedule/?player=son-heung-min')]:
        assert query(term)[0]==url,term
    check_stories(query('이강인 기사'))
    assert all(x.startswith('/tools/') for x in query('계산기'))
    tool=out.locator('[data-search-save]').first
    tool.click()
    assert tool.get_attribute('aria-pressed')=='true'
    tool.click()
    assert tool.get_attribute('aria-pressed')=='false'
    query('이강인')
    out.locator('[data-scope=story]').click()
    check_stories(links.evaluate_all('aa=>aa.map(a=>a.getAttribute("href"))'))
    query('EPL')
    out.locator('[data-scope=club]').click()
    assert links.count()==8
    while out.locator('.more62').count():
        before=links.count()
        out.locator('.more62').click()
        assert links.count()>before
        assert links.nth(before).evaluate('a=>a===document.activeElement')
    urls=links.evaluate_all('aa=>aa.map(a=>a.pathname)')
    assert len(set(urls))==len(urls)>8 and all(u.startswith('/teams/') for u in urls)
    assert '/teams/man-utd/' in urls and '/teams/arsenal/' in urls
    assert requests['/discovery-index.json']==1
    print('Initials, aliases, schedules, articles, tool saving and pagination passed')
    for w in [320,375,390,600,768,1366]:
        p.set_viewport_size({'width':w,'height':820})
        p.evaluate("w=>document.documentElement.dataset.theme=w===375||w===768?'dark':'light'",w)
        query('일정')
        if w<=960:
            assert box.evaluate('''el=>{
                const r=el.getBoundingClientRect()
                return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===el
            }'''), w
        rect=out.bounding_box()
        assert rect['x']>=0 and rect['x']+rect['width']<=w,(w,rect)
        assert out.evaluate('el=>el.scrollWidth<=el.clientWidth')
        assert out.locator('.filters62 button').evaluate_all('bb=>bb.every(b=>b.offsetHeight>=44)')
    box.fill('없는검색어XYZ')
    assert out.get_by_role('status').is_visible()
    query('이강인')
    box.press('ArrowDown')
    assert links.first.evaluate('a=>a===document.activeElement')
    p.keyboard.press('Escape')
    assert out.is_hidden() and box.evaluate('b=>b===document.activeElement')
    p.evaluate("""localStorage.setItem('cc.recent.v1',JSON.stringify({enabled:false,items:[]}))""")
    p.goto(base+'/my/')
    offline.add('/discovery-index.json')
    box.fill('맨유')
    out.locator('.retry62').wait_for()
    offline.clear()
    out.locator('.retry62').click()
    links.first.wait_for()
    assert links.first.get_attribute('href')=='/teams/man-utd/'
    p.evaluate("document.addEventListener('click',e=>e.preventDefault(),{once:true})")
    box.press('Enter')
    assert p.evaluate("localStorage.getItem('cc.searchRecent.v1')") is None
    settled()
    assert not errors,errors
    squad='/teams/fc-seoul/?tab=squad&member=796751'
    extra='/teams/?club=10004'
    for w,path in [(375,'/'),(1366,'/my/')]:
        p.set_viewport_size({'width':w,'height':820})
        p.goto(base+path)
        box.fill('밀월')
        settled()
        for name in ['밀월','Millwall','밀 월']:
            assert query(name)[0]==extra,name
        for name in ['클리말라','FC서울 클리말라','FC 서울클리말라','FC Seoul Klimala','ㅋㄹㅁㄹ','Patryk Klimala']:
            urls=query(name)
            assert urls[0]==squad and len(urls)==len(set(urls)),(name,urls)
            assert 'FC서울' in links.first.inner_text()
            assert out.evaluate('el=>el.scrollWidth<=el.clientWidth+1')
        assert query('맨시티 홀란드')[0]=='/players/atlas/#737066'
        assert query('FC서울')[0]=='/teams/fc-seoul/'
        query('클리말라')
        box.press('Enter')
        p.wait_for_url(base+squad)
        p.wait_for_selector('#club71-squad .roster71 .person71')
        assert p.locator('.roster71 .person71').count()==1
        assert '클리말라' in p.inner_text('.roster71 .person71')
        box.fill('밀월')
        settled()
        links.first.click()
        p.wait_for_url(base+extra)
        p.wait_for_selector('.extraGrid71 details[open] .story71')
        assert '밀월' in p.inner_text('.extraGrid71 details[open] summary')
        box.fill('밀월')
        settled()
        out.locator('[data-scope=match]').click()
        links.first.click()
        p.wait_for_selector('.cupMain')
        assert '밀월' in p.inner_text('.cupMain')
        print(w,'Club, squad and fixture destinations passed',flush=True)
    path='/teams/data41/kor.1.json'
    offline.add(path)
    p.goto(base+'/my/')
    box.fill('클리말라')
    out.locator('.retry62').wait_for()
    assert query('맨유')[0]=='/teams/man-utd/'
    box.fill('클리말라')
    offline.clear()
    out.locator('.retry62').click()
    p.wait_for_selector('#gs-out a[href="'+squad+'"]')
    assert not errors,errors
    print('Responsive results, keyboard, disabled history and failed index recovery passed')
    browser.close()
