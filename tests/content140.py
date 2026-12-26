"""Read articles and reciprocal match links in the live templates without external requests."""
from pathlib import Path
import os,shutil,json,re,html
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from verify55 import root,path_for

def load(file):return json.loads((root/file).read_text('utf8'))
def serve(r):
    u=urlsplit(r.request.url)
    if u.netloc!='cc.test':return r.abort()
    f=path_for(u.path)
    if f.is_dir():f=f/'index.html'
    if f.is_file() and f.is_relative_to(root):return r.fulfill(path=f)
    return r.fulfill(status=404,body='')

def check(browser):
    articles=load('records/roundups/articles140.json')
    assert len(articles)==len({a['url'] for a in articles})
    for row in articles:
        doc=(path_for(row['url'])/'index.html').read_text('utf8')
        data=json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>',doc)[1])
        item=data['mainEntity']
        assert item['@type']=='Article' and item['headline']==row['title']
        assert item['mainEntityOfPage']==data['url'] and data['url'].endswith(row['url'])
        assert item['temporalCoverage'].endswith('/'+row['end'])
        assert item['articleBody'] and html.escape(row['title']) in doc and '집계 중' not in doc
    p=browser.new_page(viewport={'width':390,'height':844},service_workers='block',reduced_motion='reduce')
    errors=[]
    p.set_default_timeout(9500)
    p.on('pageerror',lambda e:errors.append(str(e)[:210]))
    p.route('**/*',serve)
    p.clock.set_fixed_time('2026-12-26T18:00+09:00')
    q=p.locator
    base='https://cc.test'
    for w in (320,390,1366):
        p.set_viewport_size({'width':w,'height':844})
        p.goto(base+'/news/')
        q('#roundups140 small').first.wait_for()
        assert q('#roundups140 a').count()==3
        p.evaluate("""()=>{localStorage.setItem('cc.spoiler.v1','{"on":true}');document.dispatchEvent(new Event('cc-spoiler'))}""")
        assert q('#roundups140 a').count()==1
        p.evaluate("""()=>{localStorage.removeItem('cc.spoiler.v1');document.dispatchEvent(new Event('cc-spoiler'))}""")
        q('#roundups140 a').nth(1).click()
        q('article.column140').wait_for()
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        if os.getenv('CAPTURE139'):p.screenshot(path=Path(os.environ['CAPTURE139'])/f'roundup-{w}.png')
        p.goto(base+'/news/')
        for term,link in [('아스널 리버풀 비교','/teams/compare/?left=arsenal&right=liverpool'),
             ('홀란 음바페 비교','/players/compare/?left=737066&right=701154'),
             ('손흥민 이강인 김민재 황희찬 비교','/players/compare/?left=son-heung-min&right=lee-kang-in&third=kim-min-jae&fourth=hwang-hee-chan')]:
            q('#gsearch').fill(term)
            p.wait_for_function("window.ccFinder70&&document.getElementById('gs-out').getAttribute('aria-busy')==='false'")
            first=q('.discovery-result a').first
            assert first.get_attribute('href')==link,(term,first.inner_text(),first.get_attribute('href'))
        q('#gsearch').press('Escape')
    data=load('records/rematches140.json')
    for mid,(kickoff,previous,ref,pair) in data['current'].items():
        assert previous<kickoff and (path_for(ref)/'index.html').exists()
        assert any(x==[previous,mid,kickoff] for x in data['older'].values())
    example=next(((mid,row) for mid,row in data['current'].items() if row[2].startswith('/news/')),None)
    if example:
        mid,(stamp,prev,path,pair)=example
        p.clock.set_fixed_time(prev+':00+09:00')
        p.set_viewport_size({'width':390,'height':844})
        p.goto(base+path)
        q('a[href="/match/?fixture='+mid+'"]').first.wait_for(state='attached')
        p.goto(base+'/match/?fixture='+mid)
        q('.rivals140 a[href="'+path+'"]').wait_for()
        assert q('.rivals140 a[href^="/teams/compare/"]').count()==1
        assert q('.hero33 small').first.inner_text().count('한국시간')<=1
        assert q('#cc-head .logo img').first.evaluate('el=>getComputedStyle(el).clipPath!=="none"')
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        if os.getenv('CAPTURE139'):p.screenshot(path=Path(os.environ['CAPTURE139'])/'rematch.png')
    assert not errors,errors
    print('Articles',len(articles),'return fixtures',len(data['current']),'comparison search and spoiler mask passed')
    p.close()

if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
        check(b)
        b.close()
