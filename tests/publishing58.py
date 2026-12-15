"""Inspect public page metadata in an isolated browser without calling ad services."""
import os,shutil
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from verify55 import root,path_for

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    page=browser.new_page(viewport={'width':375,'height':850},service_workers='block')
    page.set_default_timeout(6000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    altered=False
    def route(r):
        u=urlsplit(r.request.url)
        if u.netloc!='cc.test':return r.abort()
        f=path_for(u.path)
        if f.is_dir():f=f/'index.html'
        if not f.is_file() or not f.is_relative_to(root):return r.fulfill(status=404,body='')
        if altered:
            if u.path=='/live/':return r.fulfill(status=503,body='')
            if u.path=='/ads.txt':return r.fulfill(body='google.com, pub-0, DIRECT, f08c47fec0942fa0')
            if u.path=='/mag/gwangju-seoul-e-2026/':
                broken=f.read_text().replace('og:description','removed').replace('ca-pub-','ca-test-')
                return r.fulfill(content_type='text/html; charset=utf-8',body=broken)
        return r.fulfill(path=f)
    page.route('**/*',route)
    panel=page.locator('#publishing58')
    page.goto('https://cc.test/ops/#publishing58')
    page.wait_for_selector('#ads43 .row58')
    assert panel.locator('.ok').count()==11,panel.inner_text()
    assert not panel.locator('.warn').count(),panel.inner_text()
    for w in [320,375,768,1366]:
        page.set_viewport_size({'width':w,'height':850})
        panel.evaluate("el=>el.scrollIntoView()")
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
        if os.getenv('CC_UI_PREVIEW') and w in (375,1366):
            page.screenshot(path=os.path.join(os.environ['CC_UI_PREVIEW'],'publishing'+str(w)+'.png'))
    altered=True
    page.click('#reload')
    page.wait_for_selector('#ads43 .warn')
    assert '조회 실패' in panel.inner_text() and '확인 필요' in panel.inner_text()
    assert panel.locator('.row58 a[href="/mag/gwangju-seoul-e-2026/"]').count()==2,panel.inner_text()
    assert '확인 필요' in page.locator('#ads43 .row58').first.inner_text()
    assert panel.locator('.row58 a[href="/live/"]').count()>=1
    altered=False
    page.click('#reload')
    page.wait_for_selector('#ads43 .warn',state='detached')
    assert panel.locator('.ok').count()==11 and not errors,errors
    browser.close()
    print('Publishing checks passed at four widths, including failure diagnostics and recovery')
