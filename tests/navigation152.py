"""Back/forward entries, large match lists and compact mobile controls, entirely offline."""
import os
import shutil
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from verify55 import path_for, root

base = 'https://cc.test/'
day = '2032-01-01'
games = {'_meta': {'form': {}, 'extra': {}}}
for n, start in enumerate(['00:00']*8 + ['02:15', '02:30', '02:45', '05:00', '21:30', '21:00']):
    mid = str(990152000+n)
    status = 'post' if n < 8 else 'pre'
    team = ['셀틱', '토트넘', '아스널', '이프스위치', '본머스', '맨유', '풀럼', '리즈', 'OH 뢰번',
            '헐시티', '킬마녹', '뉴캐슬', '에버턴', '블랙번 로버스'][n]
    names = [team, '레인저스' if n == 10 else '첼시']
    player = [1, '1684578', '김민수', names[1], 'kim-min-su', '선발']
    games[mid] = dict(t=(day if n<13 else '2031-12-31')+'T'+start,
                      a=str(7200+2*n), b=str(7201+2*n), c='x64', names=names,
                      league='스코틀랜드 프리미어십', state=status, score=[1,0] if n < 8 else [],
                      source='FotMob', u='/matches/home/test#'+mid, complete=True, clock='',
                      checked='2031-12-31T23:59+09:00', stats=[], events=[], out=[],
                      kr=[player] if n in [0,2,3,5,8,10] else [])


def serve(r):
    url = urlsplit(r.request.url)
    if url.path.endswith('/pulse/lineups.json'):
        return r.fulfill(json=games)
    if url.netloc != 'cc.test':
        return r.abort()
    if url.path == '/match/':
        return r.fulfill(content_type='text/html', body='<main>Match</main>')
    file = path_for(url.path)
    if file.is_dir():
        file = file/'index.html'
    if file.is_file() and file.is_relative_to(root):
        return r.fulfill(path=file)
    return r.fulfill(status=404, body='')


def check(browser, width):
    p = browser.new_page(timezone_id='Asia/Seoul', viewport={'width':width,'height':850},
                         reduced_motion='reduce', service_workers='block')
    p.route('**/*', serve)
    p.set_default_timeout(9500)
    # Leave the browser's actual back/forward navigation timing available.
    p.add_init_script("Date.now=()=>Date.parse('2031-12-31T23:59:00+09:00')")
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.goto(base)
    board = p.locator('#ticker91')
    q = board.locator

    def press(selector):
        q(selector).click()
        assert q(selector).get_attribute('aria-pressed') == 'true'

    def back(n, keyboard=False):
        selector = '#ticker91 [data-match-id="'+str(990152000+n)+'"]'
        card = p.locator(selector)
        p.evaluate('document.fonts.ready')
        card.evaluate("a=>a.scrollIntoView({block:'center',behavior:'instant'})")
        p.wait_for_timeout(200)
        top = card.bounding_box()['y']
        if keyboard:
            card.focus()
            card.press('Enter')
        else:
            card.click()
        p.wait_for_url('**/match/?**')
        p.go_back()
        p.wait_for_url(base)
        card.wait_for()
        p.wait_for_function("""([selector,top])=>{
          const a=document.querySelector(selector)
          return a?.offsetWidth>0&&Math.abs(a.getBoundingClientRect().top-top)<6
        }""",arg=[selector,top])
        p.wait_for_timeout(240)
        assert abs(card.bounding_box()['y']-top)<6
        if keyboard:
            assert card.evaluate("a=>document.activeElement===a")

    q('[data-match-id="990152013"]').wait_for()
    press('[data-period=tomorrow]')
    assert q('a.all117').is_visible() and q('a.all117').get_attribute('href')=='/live/?date='+day
    assert q('.count111').inner_text()=='13'
    assert q('[data-view=list]').get_attribute('aria-pressed')=='true'
    first=q('button[data-slot]').first
    assert first.get_attribute('aria-expanded')=='false'
    compact=board.bounding_box()['height']
    assert q('.match144:visible').count()==5
    first.click()
    assert q('.match144:visible').count()==13 and board.bounding_box()['height']>compact+500
    back(3, keyboard=True)
    assert first.get_attribute('aria-expanded')=='true'
    first.click()
    press('[data-filter=kr]')
    assert q('.count111').inner_text()=='6 / 13경기'
    assert q('.match144:visible').count()==6
    assert board.evaluate('''el=>[...el.querySelectorAll(".day91 a,.day91 button,.tools144 button")]
         .every(b=>b.offsetWidth>0 && b.scrollWidth<=b.clientWidth+1 &&
            b.getBoundingClientRect().right<=innerWidth+1)''')
    press('[data-view=grid]')
    back(8)
    assert board.get_attribute('data-date')==day and q('[data-filter=kr]').get_attribute('aria-pressed')=='true'
    assert q('.gridBoard144 .match144').count()==6
    press('[data-filter=all]')
    assert first.get_attribute('aria-expanded')=='false'
    press('[data-period=night]')
    press('[data-priority=kr]')
    press('[data-view=list]')
    back(10)
    assert q('[data-period=night]').get_attribute('aria-pressed')=='true'
    assert q('[data-priority=kr]').get_attribute('aria-pressed')=='true'
    assert q('a.all117').get_attribute('href')=='/live/?night=1&kr=1'
    p.goto(base+'?fresh=1')
    q('[data-match-id="990152013"]').wait_for()
    assert q('[data-period=today]').get_attribute('aria-pressed')=='true'
    assert q('[data-filter=all]').get_attribute('aria-pressed')=='true'
    assert q('[data-view=list]').get_attribute('aria-pressed')=='true'
    assert not errors, errors
    p.close()
    print('Match navigation passed',width)


with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'),
                               args=['--disable-features=BackForwardCache'])
    for size in [320,390,1440]:
        check(browser,size)
    browser.close()
