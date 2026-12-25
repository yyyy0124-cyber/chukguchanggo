"""Local-only feature checks for tool shortcuts, search and PNG export."""
import os,shutil
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from verify55 import path_for,root

base='https://cc.test'
out=os.getenv('CC_SHOTS')
errors=[]
def route(r):
    u=urlsplit(r.request.url)
    if u.netloc!='cc.test':return r.abort()
    f=path_for(u.path)
    if f.is_dir():f=f/'index.html'
    if f.is_file() and f.is_relative_to(root):return r.fulfill(path=f)
    return r.fulfill(status=404,body='')

def shot(name,sel):
    if out:p.locator(sel).screenshot(path=Path(out)/(name+'.png'))

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    p=b.new_page(viewport={'width':390,'height':844},timezone_id='Asia/Seoul',service_workers='block')
    p.route('**/*',route)
    p.set_default_timeout(6000)
    p.on('pageerror',lambda e:errors.append(e.stack[:180]))
    p.add_init_script("""Object.defineProperty(navigator,'canShare',{value:data=>!!data.files});
      Object.defineProperty(navigator,'share',{value:async data=>{window.shared=data.files[0].type}})""")
    p.goto(base+'/')
    p.wait_for_selector('#tools123')
    assert p.locator('#tools123 .links123 a').count()==4
    shot('home390','#tools123')
    p.wait_for_function('()=>window.ccSearchIndex?.length')
    for term,slug in [('시차 계산기','kickoff'),('신발 사이즈','boot-size'),('라인업 만들기','best11'),('이적료 계산기','fee-convert')]:
        hits=p.evaluate('q=>ccStories.search(q,window.ccSearchIndex).map(x=>x.id)',term)
        assert slug in hits,(term,hits)
    for w in [320,1440]:
        p.set_viewport_size(dict(width=w,height=900))
        shot('home'+str(w),'#tools123')
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    p.set_viewport_size(dict(width=390,height=844))
    p.goto(base+'/tools/')
    shot('tools390','#tools123')
    for term,slug in [('영국 시차','kickoff'),('미국 발길이','boot-size'),('라인업 만들기','best11'),('원화 유로','fee-convert')]:
        p.fill('#catalog-search',term)
        assert p.locator('#tools123').is_hidden()
        assert p.locator('.catalog-row[href="/tools/'+slug+'/"]').first.is_visible(),term
    print('Search OK',flush=True)
    for slug in ['kickoff','boot-size','fee-convert','best11','formation','winrate']:
        p.goto(base+'/tools/'+slug+'/')
        if slug=='best11':p.locator('#example').click()
        elif p.locator('#sample').count():p.locator('#sample').click()
        if slug!='best11':p.locator('main form button[type=submit]').first.click()
        p.locator('[data-image]').click()
        img=p.locator('.share-images img').first
        img.wait_for()
        shot(slug,'.result-share')
        assert img.evaluate('i=>[i.naturalWidth,i.naturalHeight]')==[1080,1350]
        assert p.locator('.share-images a[download]').count()>=1
        p.locator('.card-actions button').first.click()
        assert p.evaluate('window.shared')=='image/png'
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        print(slug,'OK',flush=True)
    p.goto(base+'/tools/fee-convert/')
    p.goto(base+'/')
    assert p.locator('#tools123 .links123 a').first.get_attribute('href')=='/tools/fee-convert/'
    shot('frequent','#tools123')
    p.evaluate("localStorage.setItem('cc.recent.v1',JSON.stringify({enabled:false,items:[]}))")
    p.goto(base+'/tools/')
    assert p.locator('#tools123 h2').inner_text()=='추천 축구 도구'
    assert not errors,errors
    b.close()
