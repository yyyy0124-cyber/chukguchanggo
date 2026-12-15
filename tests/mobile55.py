"""Render the actual pages locally. Simulate third-party outage, retry and recovery."""
import os, shutil
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from verify55 import pages,root,path_for

with sync_playwright() as playwright:
    browser=playwright.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    for url in pages:
        page=browser.new_page(viewport={'width':375,'height':820},timezone_id='Asia/Seoul',service_workers='block')
        page.set_default_timeout(8000)
        errors=[]
        offline=set()
        requests=[]
        page.on('pageerror',lambda error:errors.append(str(error)[:150]))
        def route(r):
            u=urlsplit(r.request.url)
            if u.netloc!='cc.test' or u.path in offline:return r.abort()
            requests.append(u.path)
            f=path_for(u.path)
            if f.is_dir():f=f/'index.html'
            if f.is_file() and f.is_relative_to(root):return r.fulfill(path=f)
            if u.path.endswith(('.js','.css','.json')):errors.append(u.path)
            return r.fulfill(status=404,body='')
        page.route('**/*',route)
        page.goto('https://cc.test'+url)
        if url=='/':
            page.wait_for_selector('#retry55:visible')
            assert requests.count('/discovery-index.json')==1
            assert page.locator('#rank-list li').count()>0
        if url in ('/status/','/404.html'):
            page.wait_for_selector('#main-navigation')
            page.wait_for_selector('#cc-head #gsearch')
            page.click('#settings-toggle')
            page.click('[data-theme-choice=dark]')
            assert page.locator('html').get_attribute('data-theme')=='dark'
            page.click('#settings-toggle')
            page.click('[data-theme-choice=light]')
        if url=='/status/':
            page.wait_for_selector('#checks[aria-busy=false]')
            assert page.locator('#checks [data-tone]').count()==5
            assert not page.locator('#checks [data-tone=fail]').count(),page.locator('#checks').inner_text()
            assert page.locator('#watch56').is_visible()
            assert requests.count('/teams/data41/season47/calendar.json')==1
            assert page.locator('#scheduled56').inner_text()
            offline.add('/pulse/lineups.json')
            page.click('#refresh')
            page.wait_for_selector('#checks [data-tone=fail]')
            assert '이전 확인 내역' in page.locator('#checks').inner_text()
            assert not page.locator('#watch56').is_visible()
            offline.clear()
            page.click('#refresh')
            page.wait_for_selector('#checks[aria-busy=false]')
            assert not page.locator('#checks [data-tone=fail]').count()
        if url=='/news/':
            page.wait_for_selector('#feed34 li')
            page.click('#feed34 [data-type=korean]')
            offline.update(['/news/feed34.json','/players/overseas.json'])
            page.click('#retry55')
            page.wait_for_function("document.getElementById('recent-state').innerText.includes('이전 자료')")
            assert page.locator('#feed34 [data-type=korean]').get_attribute('aria-pressed')=='true'
            assert page.locator('#feed34 li').count()>0
            offline.clear()
            page.click('#retry55')
            page.wait_for_selector('#feed34 ul[aria-busy=false]')
            assert '이전 자료' not in page.locator('#recent-state').inner_text()
        for w in [320,375,390,768,1366]:
            page.set_viewport_size({'width':w,'height':820})
            page.evaluate("w=>document.documentElement.dataset.theme=w===375||w===768?'dark':'light'",w)
            page.wait_for_timeout(110)
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(url,w,'overflow')
            if w<760:
                small=page.evaluate("""[...document.querySelectorAll('#feed34 .filters34 button,#sg-newslinks-sec .hr-filters button,#retry55,#refresh')].filter(e=>e.offsetHeight && e.getBoundingClientRect().height<44).map(e=>e.innerText)""")
                assert not small,(url,w,small)
        if url=='/':
            for menu in ['intl','domestic','national','transfer','matches','home']:
                page.locator('#main-navigation [data-nav="'+menu+'"]').first.click()
                page.wait_for_function('k=>location.hash==="#"+k',arg=menu)
                view='home' if menu=='matches' else menu
                page.wait_for_selector('[data-view="'+view+'"]:not([hidden])',state='attached')
        assert not errors,(url,errors)
        print(url,'passed')
        page.close()
    browser.close()
