"""Compare club venues, verified results, spoiler controls and downloaded graphics locally."""
import os,shutil,struct
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from verify55 import root,path_for

def check(browser):
    p=browser.new_page(viewport=dict(width=390,height=844),service_workers='block',timezone_id='UTC')
    p.clock.set_fixed_time('2026-12-26T15:00:00+09:00')
    p.set_default_timeout(8000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)[:340]))
    offline=set()
    def route(r):
        u=urlsplit(r.request.url)
        if u.netloc!='cc.test' or u.path in offline:return r.abort()
        f=path_for(u.path)
        if f.is_dir():f=f/'index.html'
        if f.is_file() and f.is_relative_to(root):return r.fulfill(path=f)
        return r.fulfill(status=404,body='')
    p.route('**/*',route)
    q=p.locator
    base='https://cc.test/teams/'
    dest=os.getenv('CLUB139_CAPTURE')
    def shot(name):
        if dest:p.screenshot(path=Path(dest)/(name+'.png'),animations='disabled')
    def fits():
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),p.url
        assert p.evaluate("""()=>[...document.querySelectorAll('#compare139 button,#compare139 select')].filter(b=>b.offsetHeight)
                .every(b=>b.offsetWidth>=44&&b.offsetHeight>=44)""")
    def resize(width):
        p.set_viewport_size({'width':width,'height':844})
        p.evaluate('document.fonts.ready')
    p.goto(base)
    q('#compare48').wait_for()
    for w in (320,390,1366):
        resize(w)
        a=q('.intro .venue139')
        assert a.is_visible()
        shot('clubs-'+str(w))
        assert a.evaluate('a=>{const r=a.getBoundingClientRect();return a.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}'),w
    q('.intro .venue139').click()
    p.wait_for_url(base+'compare/')
    q('#results139 .score139').wait_for()
    assert q('#left').input_value()=='arsenal' and q('#right').input_value()=='liverpool'
    assert q('#left option').count()==q('#right option').count()>=125
    assert q('#left').evaluate("s=>!s.selectedOptions[0].disabled&&s.querySelector('option[value=liverpool]').disabled")
    assert q('#results139 a[href^="https://www.fotmob.com/match/"]').count()
    for w in (320,390,760,1024,1366):
        resize(w)
        shot('compare-'+str(w))
        fits()
    q('button[data-mode=split]').click()
    assert 'mode=split' in p.url
    assert '홈' in q('.team139.left').inner_text() and '원정' in q('.team139.right').inner_text()
    assert set(q('.recent139').first.locator('a.fixture139 span').all_inner_texts())=={'홈'}
    assert set(q('.recent139').last.locator('a.fixture139 span').all_inner_texts())=={'원정'}
    p.reload()
    q('#results139 .score139').wait_for()
    assert q('[data-mode=split]').get_attribute('aria-pressed')=='true'
    with p.expect_download() as event:q('#png').click()
    png=event.value
    assert png.suggested_filename.endswith('.png')
    data=Path(png.path()).read_bytes()
    assert data[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>II',data[16:24])==(1080,1350)
    if dest:png.save_as(Path(dest)/'club-image.png')
    p.evaluate("""()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>window.shared139=text}})""")
    q('#copy').click()
    assert p.evaluate('window.shared139')==p.url
    p.evaluate('''()=>{
      Object.defineProperty(navigator,'share',{configurable:true,value:async data=>{
        window.sharePayload={url:data.url,type:data.files?.[0]?.type}
      }})
      Object.defineProperty(navigator,'canShare',{configurable:true,value:s=>s.files[0]?.type==='image/png'})
    }''')
    if q('#share').is_hidden():q('#swap').click();q('#swap').click()
    q('#share').click()
    p.wait_for_function("window.sharePayload?.type==='image/png'")
    assert p.evaluate('window.sharePayload.url')==p.url
    for selector in ('.next139','.recent139 .fixture139'):
        link=q(selector).first
        if link.count() and link.get_attribute('href').startswith('/match/?fixture='):
            link.click()
            q('.hero33').first.wait_for()
            p.go_back()
            q('#results139 .score139').wait_for()
            assert q('[data-mode=split]').get_attribute('aria-pressed')=='true'
    q('#swap').click()
    assert q('#left').input_value()=='liverpool' and q('#right').input_value()=='arsenal'
    assert q('.team139.left').get_attribute('href')=='/teams/liverpool/'
    p.evaluate("""()=>{localStorage.setItem('cc.spoiler.v1','{"on":true}');document.dispatchEvent(new Event('cc-spoiler'))}""")
    assert not q('#report139').text_content()
    assert q('#blind139').is_visible() and q('#png').is_hidden() and not q('#results139 .team139').count()
    q('#reveal').click()
    assert q('#png').is_visible()
    assert p.evaluate("JSON.parse(localStorage.getItem('cc.spoiler.v1')).on")
    p.evaluate("localStorage.removeItem('cc.spoiler.v1')")
    q('#left').select_option('westerlo')
    q('#right').select_option('club-brugge')
    q('#results139 .team139').first.wait_for()
    resize(320)
    p.evaluate("document.documentElement.dataset.theme='dark'")
    fits()
    shot('compare-supplement')
    assert '해외파' in q('#results139').inner_text()
    q('#left').select_option('arsenal')
    q('#right').select_option('real-madrid')
    q('#results139 .team139').first.wait_for()
    fits()
    q('[data-mode=away]').click()
    q('[data-mode=home]').click()
    assert set(q('.recent139 a.fixture139 span').all_inner_texts())=={'홈'}
    offline.add('/teams/data41/season47/calendar.json')
    p.goto(base+'compare/?left=arsenal&right=arsenal')
    q('#retry').wait_for()
    offline.clear()
    q('#retry').click()
    q('#results139 .score139').wait_for()
    assert q('#left').input_value()!=q('#right').input_value()
    p.goto(base+'?left=arsenal&right=chelsea#compare48')
    link=q('#compare48 a.venue139')
    link.wait_for()
    assert link.get_attribute('href')=='/teams/compare/?left=arsenal&right=chelsea'
    assert not errors,errors
    print('Club standings, venue filters, graphic, privacy, retry, sharing and mobile/desktop views passed')
    p.close()

if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
        check(b)
        b.close()
