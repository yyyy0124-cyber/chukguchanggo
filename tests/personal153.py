"""Check personal settings, saved views and cross-tab updates without external requests."""
import os,re,shutil
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect,sync_playwright
from verify55 import path_for,root

base='https://cc.test'
shots=os.getenv('PERSONAL153_SHOTS')
errors=[]

def serve(r):
    u=urlsplit(r.request.url)
    if u.netloc!='cc.test':return r.abort()
    f=path_for(u.path)
    if f.is_dir():f=f/'index.html'
    if f.is_file() and f.is_relative_to(root):return r.fulfill(path=f)
    return r.fulfill(status=404,body='')

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    ctx=browser.new_context(viewport={'width':390,'height':844},timezone_id='Asia/Seoul',service_workers='block',reduced_motion='reduce')
    ctx.route('**/*',serve)
    ctx.set_default_timeout(9800)
    ctx.on('page',lambda p:p.on('pageerror',lambda e:errors.append(str(e.stack)[:320])))
    my=ctx.new_page()
    q=my.locator
    my.goto(base+'/my/')
    settings=q('#my-home')
    settings.locator('summary').click()
    assert settings.locator('input[type=checkbox]').count()==2
    assert '이적 소식' not in settings.inner_text()
    for w in [320,390,430,768,1440]:
        my.set_viewport_size({'width':w,'height':880})
        my.evaluate('document.fonts.ready')
        assert my.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),w
        assert settings.evaluate("""el=>[...el.querySelectorAll('label')].every(label=>{
            const box=label.querySelector('input'),text=label.querySelector('span')
            return box.offsetWidth<=24 && text.offsetHeight<=26 &&
                text.scrollWidth<=text.offsetWidth+1 && label.offsetHeight>=44
        })"""),w
        assert settings.locator('.my-bar').evaluate("el=>[...el.children].every(b=>Math.abs(b.offsetWidth-el.firstElementChild.offsetWidth)<=1 && b.scrollWidth<=b.clientWidth+1)"),w
        if shots:
            my.wait_for_timeout(300)
            settings.screenshot(path=Path(shots)/f'settings-{w}.png')
    my.set_viewport_size({'width':390,'height':844})
    settings.locator('summary').click()
    for action,attr in [('choose','data-id="son-heung-min"'),('teams','data-team-id="arsenal"'),('leagues','data-competition="47"')]:
        settings.locator('[data-action='+action+']').click()
        option=settings.locator('['+attr+']')
        option.click()
        expect(option).to_have_attribute('aria-pressed','true')
        expect(option).to_be_focused()
        settings.locator('[data-action=close]').click()
    expect(q('#stage49 .picks51 a')).to_have_count(3)
    expect(q('#plan .cal-links a[href^="/?favorites=1"]:visible')).to_have_count(0)
    settings.locator('[data-action=history]').click()
    expect(settings.locator('.my-list')).to_contain_text('아직 본 콘텐츠가 없어요')
    settings.locator('[data-action=close]').click()
    settings.locator('summary').click()
    settings.locator('button',has_text='스포일러 방지 설정').click()
    q('#sp-dialog').wait_for()
    my.keyboard.press('Escape')
    home=ctx.new_page()
    home.goto(base+'/')
    expect(home.locator('#my-home')).to_be_hidden()
    expect(home.locator('#reports91')).to_be_visible()
    expect(home.locator('#sg-videos-sec')).to_be_visible()
    priority=settings.locator('[data-action=personal41]')
    priority.click()
    expect(priority).to_have_attribute('aria-pressed','false')
    for box in settings.locator('input[type=checkbox]').all():box.uncheck()
    for target in ('#reports91','#sg-videos-sec'):expect(home.locator(target)).to_be_hidden()
    home.reload()
    expect(home.locator('#sg-home')).to_have_class(re.compile(r'(?=.*hide99-videos)(?=.*hide99-reports).*'))
    assert home.locator('#my-home').is_hidden()
    settings.locator('button',has_text='기본 구성으로').click()
    expect(priority).to_have_attribute('aria-pressed','true')
    assert home.evaluate("localStorage.getItem('cc.personal41')==='on'")
    for target in ('#reports91','#sg-videos-sec'):expect(home.locator(target)).to_be_visible()
    assert not errors,errors
    print('My schedule, live preference sync, history, spoiler controls and layout passed')
    browser.close()
