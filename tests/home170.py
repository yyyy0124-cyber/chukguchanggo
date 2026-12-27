"""Check actual mobile viewports and the desktop carousel without network access."""
import os
import shutil
from playwright.sync_api import sync_playwright
from menu138 import serve


def check(browser, mobile):
    page = browser.new_page(service_workers='block', reduced_motion='reduce', timezone_id='Asia/Seoul',
                            is_mobile=mobile, has_touch=mobile, viewport={'width': 390 if mobile else 1366, 'height': 844})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route('**/*', serve)
    page.set_default_timeout(8000)
    page.goto('https://cc.test/')
    page.locator('#lead42 .press[data-cover=ready]').wait_for()
    page.evaluate('document.fonts.ready')
    sizes = ([(320, 568), (360, 800), (375, 667), (390, 844), (412, 915), (430, 932), (480, 940)]
             if mobile else [(820, 865), (1024, 865), (1366, 865), (1920, 1080), (2560, 1440)])
    for w, h in sizes:
        page.set_viewport_size({'width': w, 'height': h})
        result = page.evaluate("""()=> {
          const rect = selector=>document.querySelector(selector).getBoundingClientRect()
          const cover=rect('#lead42 .press'), button=rect('#lead42 a[aria-hidden=false] .go21')
          const card=document.querySelector('#kr121 .krCard')
          return {height:cover.height, cta:button.height, overflow:document.documentElement.scrollWidth-innerWidth,
            clear:!card||card.getBoundingClientRect().bottom<=cover.top+1,
            visible:button.bottom<=cover.bottom && button.top>=cover.top,
            below:rect('#focus24').top>=cover.bottom-1}
        }""")
        assert result['overflow'] <= 1 and result['clear'] and result['visible'] and result['below'], (w, result)
        if mobile:
            expected = max(286, min(420, w, h * .45))
            assert abs(result['height'] - expected) <= 1 and result['cta'] >= 44, (w, result)
    page.set_viewport_size({'width': 390 if mobile else 1366, 'height': 844})
    current = page.locator('#lead42 .press a[aria-hidden=false]')
    for _ in range(3):
        current.wait_for()
        assert current.evaluate("""a=>{
          const name=a.querySelector('strong,b'), button=a.querySelector('.go21')
          return name.getBoundingClientRect().bottom<=button.getBoundingClientRect().top+1 &&
            name.scrollWidth<=name.clientWidth+1 && name.scrollHeight<=name.clientHeight+2
        }"""), current.inner_text()
        after = page.locator('#slide42 button').last
        if not after.count():
            break
        previous = current.get_attribute('href')
        after.click()
        page.wait_for_function("""prev=>document.querySelector('#lead42 .press a[aria-hidden=false]')?.getAttribute('href')!==prev""",
                               arg=previous)
    assert not errors, errors
    page.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('BROWSER_BIN') or shutil.which('google-chrome'))
        check(browser, True)
        check(browser, False)
        browser.close()
        print('Verified 7 portrait and 5 desktop/tablet sizes plus carousel controls.')
