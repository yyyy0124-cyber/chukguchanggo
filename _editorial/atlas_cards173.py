"""One-time social previews for the atlas. Names only, so transfers do not stale a card."""
from html import escape
import os
from pathlib import Path
import shutil
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

TEMPLATE='''<!doctype html><html lang="ko"><meta charset="utf-8"><style>
@font-face{font-family:Player;src:url('/assets/PretendardVariable.woff2') format('woff2');font-weight:100 950}
*{box-sizing:border-box}
body{width:1200px;height:630px;margin:0;background:radial-gradient(circle at 98% 0,#0a7561,transparent 69%),linear-gradient(120deg,#051c1a,#003e36);color:#fff;font-family:Player,sans-serif;overflow:hidden}
body:before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(119deg,transparent 0 90px,#ffffff04 90px 180px)}
main{position:relative;display:flex;flex-direction:column;align-items:start;justify-content:center;gap:10px;padding:80px;height:100%}
svg{width:655px;position:absolute;right:-185px;top:-18px;transform:rotate(-16deg)}
strong{font-weight:900;letter-spacing:-.05em;font-size:100px}
small{font-size:38px;color:#c7e6d8;font-weight:520}
header{position:absolute;left:80px;top:65px;color:#ffe37c;font-size:29px;font-weight:720}
footer{position:absolute;bottom:62px;left:80px;right:80px;display:flex;align-items:center;justify-content:space-between;font-size:25px;font-weight:550}
b{font-size:36px;font-weight:900;letter-spacing:-.04em}
em{font-style:normal;color:#ffcc39}
</style><body>
<svg viewBox="0 0 500 500" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="1.5">
<circle cx="250" cy="250" r="224"/><circle cx="250" cy="250" r="197"/>
<circle cx="250" cy="250" r="151" fill="#061e1d" stroke="#72cbab" stroke-width="2"/>
<path d="M250 0V500 M0 250H500"/>
<circle cx="250" cy="250" r="46"/><circle cx="250" cy="250" r="5" fill="#ffcf42" stroke="none"/>
<path d="M165 82V165H335V82M165 418V335H335V418"/>
<path d="M165 164L266 205 185 260 90 192" stroke="#ffd34d" stroke-width="3" stroke-dasharray="6 7"/>
<g fill="#ffd34d" stroke="#053a32" stroke-width="2"><circle cx="165" cy="164" r="10"/><circle cx="266" cy="205" r="10"/><circle cx="185" cy="260" r="10"/><circle cx="90" cy="192" r="10"/></g>
<g fill="#bde3d9" stroke="none"><circle cx="284" cy="310" r="9"/><circle cx="196" cy="315" r="9"/><circle cx="131" cy="232" r="9"/><circle cx="283" cy="143" r="9"/></g>
</svg>
<main><header>선수 도감</header><strong>__NAME__</strong><small>__ALIAS__</small>
<footer><b>축구<em>창고</em></b><span>chukguchanggo.com</span></footer></main>
</body></html>'''

def render(players):
    font=Path('assets/PretendardVariable.woff2').resolve()
    def route(r):
        req=urlsplit(r.request.url)
        if req.netloc!='cc.test':return r.abort()
        if req.path=='/assets/PretendardVariable.woff2':return r.fulfill(path=font)
        if req.path=='/':return r.fulfill(status=200,content_type='text/html',body=doc)
        return r.abort()
    with sync_playwright() as runtime:
        browser=runtime.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('chromium'))
        page=browser.new_page(viewport=dict(width=1200,height=630),service_workers='block')
        page.route('**/*',route)
        for p in players:
            doc=TEMPLATE.replace('__NAME__',escape(p['name'])).replace('__ALIAS__',escape(p['alias']))
            page.goto('https://cc.test/')
            page.evaluate("""async()=>{
                await document.fonts.ready
                if(!document.fonts.check('900 100px Player'))throw Error('Missing Korean font')
                for(const el of document.querySelectorAll('main>strong,main>small')){
                    let size=parseFloat(getComputedStyle(el).fontSize)
                    while(el.offsetWidth>719&&size>40)el.style.fontSize=(--size)+'px'
                    if(el.offsetWidth>719)throw Error('Name too long')
                }
            }""")
            page.screenshot(path=Path('players/atlas')/p['id']/'share.png')
        browser.close()
