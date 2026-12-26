"""Check mobile story image selection and simulated ad layout without external services."""
import os,shutil
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from verify55 import root,path_for

def check(browser):
    page=browser.new_page(service_workers='block',reduced_motion='reduce')
    page.set_default_timeout(8000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    def route(r):
        u=urlsplit(r.request.url)
        if u.netloc!='cc.test':return r.abort()
        path=path_for(u.path)
        if path.is_dir():path=path/'index.html'
        if path.is_relative_to(root) and path.is_file():return r.fulfill(path=path)
        return r.fulfill(status=404,body='')
    page.route('**/*',route)
    page.set_viewport_size({'width':375,'height':812})
    page.goto('https://cc.test/')
    page.wait_for_selector('#lead42 .feature img')
    for i in range(2):
        if i:page.click('#slide42 [aria-label="다음 기사"]')
        selector='#lead42 .press a[aria-hidden="false"] .match24-art'
        page.wait_for_function('''q=>{
            const img=document.querySelector(q+' img')
            return img?.complete&&img.naturalWidth>0
        }''',arg=selector)
        frame=page.locator(selector)
        original=frame.get_attribute('data-src')
        preview='/assets/home101/hero'+original
        expected=preview if path_for(preview).is_file() else original
        assert frame.locator('img').get_attribute('src')==expected,expected
        if i==0:
            assert not page.locator('#lead42 .press-list a[aria-hidden="true"] img[src]').count()
    print('Mobile story previews and deferred slide loading passed',flush=True)
    page.goto('https://cc.test/news/2026-12-16/')
    # Use a local mock queue. No tracking, real ad provider or network request.
    src=(root/'news/match28.js').read_text(encoding='utf8')
    script=src[src.rindex(';(()=>{',0,src.index('function placement(doc)')):].replace("const slot=''","const slot='1234567890'")
    page.evaluate("""()=>{
      window.IntersectionObserver=class {
       constructor(cb){this.cb=cb}
       observe(el){
        window.reach132=(visible=true)=>this.cb([{isIntersecting:visible,boundingClientRect:el.getBoundingClientRect()}])
       }
       disconnect(){}
      }
      window.mock132=()=>{
       window.scrollTo(0,0)
       window.adsbygoogle=[]
       const a=document.querySelector('main>article')
       a.innerHTML='<h1>기사</h1>'+[420,90,380,110].map((n,i)=>'<h2>제목'+i+'</h2><p>'+'가'.repeat(n)+'</p>').join('')
      }
    }""")
    slot=page.locator('.articleAd43')
    def setup():
        page.evaluate('mock132()')
        page.add_script_tag(content=script)
        assert slot.count()==1
        assert page.evaluate('adsbygoogle.length')==0
    for width in [390,1440]:
        page.set_viewport_size({'width':width,'height':844})
        page.evaluate('document.fonts.ready')
        for height in [100,250,280,0,-1]:
            setup()
            slot.evaluate('e=>e.scrollIntoView({block:"center",behavior:"instant"})')
            before=page.locator('.articleAd43 + h2').evaluate('e=>e.offsetTop')
            page.evaluate("""h=>{
                if(h<0)window.adsbygoogle={push(){throw Error('blocked')}}
                reach132()
                if(h>=0){
                    if(adsbygoogle.length!==1)throw Error('missing request')
                    const unit=document.querySelector('.articleAd43 ins')
                    unit.style.height=h+'px'
                    unit.dataset.adStatus=h?'filled':'unfilled'
                }
            }""",height)
            page.evaluate('()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))')
            shift=page.evaluate("() => [...document.querySelectorAll('main>article>h2')].find(x=>x.textContent==='제목2').offsetTop")-before
            print(width,height,'next heading shift',shift,flush=True)
            assert abs(shift)<1
            if height>0:
                assert slot.is_visible()
                assert slot.evaluate('x=>x.clientHeight>=x.scrollHeight')
            else:
                assert slot.is_hidden()
                assert slot.get_attribute('aria-hidden')=='true'
                page.evaluate('''()=>{
                    document.querySelector('main>article>h1').style.minHeight='100vh'
                    window.scrollTo({top:0,behavior:'instant'})
                    reach132(false)
                }''')
                assert slot.count()==0
        setup()
        page.evaluate("""()=>{document.querySelector('main>article>h1').style.minHeight='100vh';window.scrollTo({top:0,behavior:'instant'})}""")
        assert slot.evaluate('x=>x.getBoundingClientRect().top>innerHeight')
        page.evaluate("""()=>{reach132();document.querySelector('.articleAd43 ins').dataset.adStatus='unfilled'}""")
        slot.wait_for(state='detached')
    assert not errors,errors
    page.close()

if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.environ.get('BROWSER_BIN') or shutil.which('google-chrome'))
        check(b)
        b.close()
