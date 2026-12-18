"""Test user-facing detail layouts at touch widths, in both themes and offline."""
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from verify55 import root,path_for
import os,shutil
import xml.etree.ElementTree as ET
latest=urlsplit(ET.parse(root/'news/feed.xml').findtext('channel/item/link')).path
routes=[latest,'/news/2026-12-14/','/mag/xg/','/players/son-heung-min/','/players/atlas/1232390/',
        '/players/compare/','/teams/man-utd/','/tools/club-calendar/','/tools/boot-size/','/watch/','/status/','/404.html']
def serve(r):
    u=urlsplit(r.request.url)
    if u.netloc!='cc.test':return r.abort()
    f=path_for(u.path)
    if f.is_dir():f=f/'index.html'
    if f.is_file() and f.is_relative_to(root):return r.fulfill(path=f)
    return r.fulfill(status=404,body='')
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    c=b.new_context(is_mobile=True,has_touch=True,viewport={'width':375,'height':812},timezone_id='Asia/Seoul',service_workers='block')
    c.route('**/*',serve)
    c.set_default_timeout(8000)
    p=c.new_page()
    errors=[]
    p.on('pageerror',lambda e:errors.append((p.url,str(e)[:160])))
    for path in routes:
        p.goto('https://cc.test'+path)
        p.wait_for_selector('#main-navigation button.more42')
        for w,h,t,s,bt,mode in [(375,812,44,0,34,'dark'),(667,320,0,36,21,'light'),(844,390,0,47,21,'dark'),(1280,800,0,0,0,'light')]:
            p.set_viewport_size(dict(width=w,height=h))
            p.evaluate("""([t,s,b,mode])=>{
               const root=document.documentElement
               root.dataset.theme=mode
               for(const [k,v] of Object.entries({top:t,left:s,right:s,bottom:b}))
                 root.style.setProperty('--safe68-'+k,v+'px')
               window.dispatchEvent(new Event('resize'))
            }""",[t,s,bt,mode])
            try:
                p.wait_for_function("""([w,t,s,b])=>{
                    const d=document.documentElement,nav=document.querySelector('#main-navigation .cc-scroll')
                    const links=[...document.querySelectorAll('#main-navigation a[data-nav],#sg-bottomnav a[data-nav]')].filter(a=>a.offsetWidth)
                    const controls=[...links,...document.querySelectorAll('.more42,#gsearch,#cc-head .logo')]
                    return d.scrollWidth<=w+1 && nav.scrollWidth<=nav.clientWidth+1 &&
                      links.length===5 && new Set(links.map(a=>a.href)).size===5 &&
                      links.map(a=>a.dataset.nav).join()==='home,matches,players,teams,news' &&
                      controls.every(a=>{
                         const r=a.getBoundingClientRect()
                         return r.width>0&&r.left>=s-1&&r.right<=w-s+1&&r.top>=t-1&&r.bottom<=innerHeight-b+1
                      })
                }""",arg=[w,t,s,bt],timeout=2500)
            except Exception:
                print(path,w,p.evaluate("""[innerWidth,document.documentElement.scrollWidth,...[...document.querySelectorAll('#gsearch,.more42,.logo,#sg-bottomnav a,#main-navigation a')].filter(a=>a.offsetWidth).map(a=>[a.innerText,a.offsetHeight,a.getBoundingClientRect().toJSON()])]"""))
                raise
        p.set_viewport_size(dict(width=375,height=812))
        p.tap('.more42')
        p.wait_for_selector('#directory65[open]')
        assert p.locator('#directory65 a').count()==21,path
        p.keyboard.press('Escape')
        p.tap('#settings-toggle')
        p.tap('[data-theme-choice=dark]')
        assert p.locator('html').get_attribute('data-theme')=='dark',path
        if path=='/players/compare/':
            label=p.locator('.trendBars46 button[aria-pressed=true] small').first
            label.wait_for()
            assert label.evaluate("""el=>{
                const l=c=>c.match(/[0-9.]+/g).slice(0,3).reduce((sum,n,i)=>{
                    const x=Number(n)/255
                    return sum+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4)
                },0)
                const bg=l(getComputedStyle(el.closest('button')).backgroundColor),fg=l(getComputedStyle(el).color)
                return (Math.max(bg,fg)+.05)/(Math.min(bg,fg)+.05)>=4.5
            }"""),'Selected match label has low contrast'
        p.fill('#gsearch','맨유')
        p.wait_for_selector('#gs-out a[href="/teams/man-utd/"]')
        p.keyboard.press('Escape')
        assert not errors,errors
        print(path,'passed',flush=True)
    b.close()
