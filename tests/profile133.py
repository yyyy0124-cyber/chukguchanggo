"""Exercise profile fallbacks, obsolete responses, and reconnect without network access."""
import asyncio
import json
import os
import shutil
from urllib.parse import urlsplit

from playwright.async_api import async_playwright
from verify55 import path_for, root


async def check(browser, width, key, atlas):
    base = '/players/atlas/' if atlas else '/players/'
    feed = base + ('pool.json' if atlas else 'overseas.json')
    data = json.loads(path_for(feed).read_text('utf8'))
    p = next(row for row in data['players'] if row['id']==key)
    figures = ([p['stats'][0],p['profile']['starts'],*p['stats'][1:3]] if atlas else
               [p['starts']+p['subs'],p['goals'],p['assists'],p['goals']+p['assists']])
    expected = ['–' if n is None else str(n) for n in figures]
    source_date = p['checked']
    latest = p['form']['games'][0]['date']
    p['checked'] = '2001-01-01'
    if atlas:
        p['stats'][0] = 999
    else:
        p['starts'] = 999
    errors = []
    page = await browser.new_page(viewport={'width':width,'height':820},service_workers='block',
                                  timezone_id='Asia/Seoul',reduced_motion='reduce')
    page.set_default_timeout(9000)
    page.on('pageerror',lambda e:errors.append(str(e)[:180]))
    mode = 'blocked'

    async def serve(route):
        u = urlsplit(route.request.url)
        if u.netloc!='cc.test':
            return await route.abort()
        if u.path==feed and mode!='fresh':
            if mode=='blocked':
                return await route.abort()
            return await route.fulfill(json=data)
        path = path_for(u.path)
        if path.is_dir():
            path = path/'index.html'
        if not path.is_relative_to(root) or not path.is_file():
            return await route.fulfill(status=404,body='')
        await route.fulfill(path=path)

    await page.route('**/*',serve)
    parent = '#career36' if atlas else '#results'
    panel = page.locator(parent)
    metrics = panel.locator('.metrics36 b' if atlas else '.metrics strong')
    notice = page.locator('.refresh133' if atlas else '#notice')
    try:
        for mode in ('blocked','stale','fresh'):
            await page.goto('https://cc.test'+base+key+'/', wait_until='domcontentloaded')
            if mode=='fresh':
                await panel.locator('.links112' if atlas else '.pf-season').first.wait_for()
                await page.wait_for_load_state('load')
                await notice.wait_for(state='hidden')
            else:
                await notice.wait_for()
            assert await metrics.all_text_contents()==expected,(mode,key,width,await metrics.all_text_contents())
            assert await panel.get_attribute('data-checked')==source_date
            assert await panel.get_attribute('data-latest')==latest
            if not atlas:
                assert await panel.locator('tr[data-row]').first.get_attribute('data-row')==latest
                await panel.locator('button[data-metric="minutes"]').click()
                assert await panel.locator('#form').get_attribute('data-metric')=='minutes'
            assert await page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(mode,key,width)
            if mode=='blocked':
                mode='fresh'
                await page.evaluate("window.dispatchEvent(new Event('online'))")
                await notice.wait_for(state='hidden')
                assert await metrics.all_text_contents()==expected
        assert not errors,errors
    finally:
        await page.close()


async def run():
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
        for width in (390,1366):
            await asyncio.gather(check(browser,width,'hwang-hee-chan',False),check(browser,width,'1232390',True))
        await browser.close()
    print('Profile snapshots, stale responses, reconnect and live totals passed for both player catalogues.')


if __name__=='__main__':
    asyncio.run(run())
