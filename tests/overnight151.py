"""Offline KST night regression covering the date boundary and both board layouts."""
import os
from pathlib import Path
import shutil
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from verify55 import path_for, root

capture = os.getenv('CAPTURE151')
data = {'_meta': {'form': {}, 'extra': {}}}
day = '2031-12-31'
after = '2032-01-01'


def add(number, when, names, league, player=None, state='pre'):
    mid = str(990151000 + number)
    data[mid] = dict(
        t=when, names=names, league=league, kr=[player] if player else [],
        source='FotMob', u='/matches/fixture/round#' + mid, state=state,
        score=[] if state == 'pre' else [1, 0], clock='29′' if state == 'in' else '',
        checked=day+'T23:59:00+09:00', events=[], stats=[], out=[], complete=True,
        c='x40', a=str(7001+number*2), b=str(7002+number*2))


add(0, day+'T17:59', ['코번트리', '첼시'], '프리미어리그', state='post')
add(1, day+'T18:00', ['클럽 브뤼헤', '스포르팅 샤를루아'], '벨기에 프로리그', state='post')
add(2, day+'T23:30', ['셀틱', '마더웰'], '스코틀랜드 프리미어십',
    [0, '940938', '양현준', '셀틱', 'yang-hyun-jun', '선발'], 'in')
add(3, after+'T00:00', ['토트넘', '본머스'], '프리미어리그')
add(4, after+'T00:00', ['풀럼', '브라이턴'], '프리미어리그')
add(5, after+'T02:15', ['OH 뢰번', '베스테를로'], '벨기에 프로리그',
    [1, '1609329', '양민혁', '베스테를로', 'yang-min-hyeok', '명단 대기'])
add(6, after+'T05:59', ['뉴캐슬', '맨체스터시티'], '프리미어리그')
add(7, after+'T06:00', ['아스널', '리버풀'], '프리미어리그')
add(8, after+'T18:00', ['레인저스', '킬마녹'], '스코틀랜드 프리미어십')


def serve(route):
    u = urlsplit(route.request.url)
    if u.path.endswith('/pulse/lineups.json'):
        return route.fulfill(json=data)
    if u.netloc != 'cc.test':
        return route.abort()
    f = path_for(u.path)
    if f.is_dir():
        f = f / 'index.html'
    if f.is_file() and f.is_relative_to(root):
        return route.fulfill(path=f)
    return route.fulfill(status=404, body='')


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    page = browser.new_page(timezone_id='America/Los_Angeles', reduced_motion='reduce', service_workers='block')
    page.set_default_timeout(9000)
    page.route('**/*', serve)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.clock.set_fixed_time(day+'T23:59:00+09:00')
    page.goto('https://cc.test/')
    root_node = page.locator('#ticker91')
    q = root_node.locator

    def ids():
        return q('a.match144').evaluate_all("rows=>rows.map(a=>Number(a.dataset.matchId.slice(-1)))")

    def choose(tab):
        q('[data-period='+tab+']').click()
        assert q('[data-period='+tab+']').get_attribute('aria-pressed') == 'true'

    def change(stamp):
        page.clock.set_fixed_time(stamp + ':00+09:00')
        page.evaluate("document.dispatchEvent(new Event('cc-day'))")
        page.wait_for_timeout(150)

    def sizes(mode):
        for width in (320, 360, 390, 430, 480, 520, 576, 640, 768, 980, 1040, 1280, 1440):
            page.set_viewport_size({'width': width, 'height': 940})
            page.evaluate('document.fonts.ready')
            page.wait_for_timeout(65)
            if capture and width in (320,390,1440):
                root_node.scroll_into_view_if_needed()
                page.evaluate("() => {const el=document.querySelector('#ticker91');window.scrollBy(0,el.getBoundingClientRect().top-83)}")
                page.screenshot(path=Path(capture)/(mode+str(width)+'.png'))
            issues = root_node.evaluate("""(el)=>{
              const controls=Array.from(el.querySelectorAll('.day91 button,.day91 a,.tools144 button'))
                .filter(e=>e.offsetHeight)
              const boxes=controls.map(e=>e.getBoundingClientRect())
              const problems=[]
              if (document.documentElement.scrollWidth>innerWidth+1) problems.push('viewport')
              for (const [i,b] of boxes.entries()){
                if(b.right>innerWidth||b.left<0||controls[i].scrollWidth>controls[i].clientWidth+1)
                  problems.push(controls[i].textContent+' overflow')
                for(let j=0;j<i;j++){
                  const a=boxes[j]
                  if (Math.min(a.right,b.right)-Math.max(a.left,b.left)>1 &&
                      Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)
                      problems.push([controls[i].textContent,controls[j].textContent])
                }
              }
              return problems
            }""")
            assert not issues, (mode, width, issues)

    q('[data-match-id="990151002"]').wait_for()
    assert ids()==[0,1,2], ids()
    sizes('today')
    choose('tomorrow')
    assert ids()==[3,4,5,6,7,8], ids()
    assert q('.day91 a.all117').get_attribute('href') == '/live/?date='+after
    choose('night')
    assert ids()==[2,3,4,5,6,1], ids()
    assert q('.day91 a.all117').get_attribute('href') == '/live/?night=1'
    assert q('.slot151').count()==5 and '2경기 동시' in root_node.inner_text()
    assert '2시간 16분 후' in root_node.inner_text()
    sizes('night')
    q('[data-filter=saved]').click()
    assert q('.day91 a.all117').get_attribute('href')=='/live/?night=1&mine=1'
    q('[data-filter=all]').click()
    q('[data-priority=kr]').click()
    assert ids()==[2,5,3,4,6,1], ids()
    assert q('.day91 a.all117').get_attribute('href') == '/live/?night=1&kr=1'
    q('[data-view=grid]').click()
    sizes('cards')
    assert q('.batch151').count()==5
    q('[data-filter=kr]').click()
    assert ids()==[2,5]
    change(after+'T00:01')
    assert ids()==[2,5] and '2시간 14분 후' in root_node.inner_text()
    assert q('[data-view=grid]').get_attribute('aria-pressed')=='true'
    choose('today')
    assert ids()==[2,3,4,5,6,7,8], ids()
    assert '전날' in root_node.text_content()
    choose('night')
    assert set(ids())=={1,2,3,4,5,6}, ids()
    change(after+'T06:00')
    assert ids()==[8], ids()
    assert root_node.get_attribute('data-date')==after
    assert not errors, errors
    browser.close()
    print('KST day/night/tomorrow, simultaneous kickoffs, countdown, live carryover and Korea priority passed')
