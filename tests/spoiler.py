"""Browser regression: use two finished matches from the checkout and no external services."""
import json, os, shutil
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from verify55 import path_for, root

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    ctx=browser.new_context(timezone_id='Asia/Seoul',service_workers='block')
    ctx.set_default_timeout(9000)
    def route(r):
        u=urlsplit(r.request.url)
        if u.netloc!='cc.test':return r.abort()
        path=path_for(u.path)
        if path.is_dir():path=path/'index.html'
        if path.is_relative_to(root) and path.is_file():return r.fulfill(path=path)
        r.fulfill(status=404,body='')
    ctx.route('**/*',route)
    p=ctx.new_page()
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)[:120]))
    games=json.loads((root/'match/games.json').read_text())
    one,two=[k for k,g in games.items() if g[3]][:2]
    def match(k):
        p.goto('https://cc.test/match/?game='+k)
        p.wait_for_selector('.sp-watch summary')
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    p.set_viewport_size(dict(width=375,height=812))
    match(one)
    assert p.locator('.duo33>b').is_visible()
    p.click('.sp-strip button:last-child')
    p.check('#sp-dialog input[name=enabled]')
    p.click('#sp-dialog [value=save]')
    p.wait_for_selector('.duo33>b.sp-mask',state='attached')
    assert not p.locator('.duo33>b').is_visible()
    p.click('.sp-watch summary')
    assert p.locator('.sp-watch nav a:visible').count()>=3
    p.click('.sp-show')
    assert p.locator('.duo33>b').is_visible()
    p.set_viewport_size(dict(width=1366,height=900))
    match(two)
    assert not p.locator('.duo33>b').is_visible()
    match(one)
    assert p.locator('.duo33>b').is_visible()
    p.click('.sp-strip button:last-child')
    p.click('#sp-reset')
    assert not p.locator('.duo33>b').is_visible()
    p.evaluate("""()=>{const a=document.createElement('a');a.href='/news/';a.className='nr-story';a.id='spoiler-check';a.textContent='한국 2–1 역전승';document.body.prepend(a)}""")
    p.click('#spoiler-check.sp-headline')
    assert p.url.endswith('game='+one)
    assert not p.locator('#spoiler-check.sp-headline').count()
    assert not errors,errors
    print('Default, mobile shielding, match isolation, reset, platforms and headline reveal passed')
    browser.close()
