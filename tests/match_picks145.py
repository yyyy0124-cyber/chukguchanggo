"""Run the homepage, calendar, live board and detail with two simultaneous local games."""
import os
import shutil
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright, expect
from verify55 import path_for, root

base = 'https://cc.test'
day, kick = '2030-04-03', '2030-04-03T19:00'
game, other, alias = '980145001', '980145002', 'p9b09db95c42742d2d6'
names = ['클럽 브뤼헤', '스포르팅 샤를루아']
kr = [[0,'1232253','이한범',names[0],'lee-han-beom','명단 대기']]
match = dict(t=kick,a='8342',b='9986',c='x40',league='벨기에 프로리그',names=names,
             source='FotMob',u='/matches/first-vs-second/example#'+game,events=[],stats=[],
             kr=kr,out=[],score=[],state='pre',clock='',checked='2030-04-03T09:05:00Z',complete=False)
second = dict(match, a='aston-villa',b='leeds',c='eng.1',league='프리미어리그',
              names=['애스턴 빌라','리즈'],kr=[],u='/matches/third-vs-fourth/sample#'+other)
feed = {'_meta':{'form':{},'extra':{}},game:match,other:second}
calendar = dict(day=day,leagues={'47':'프리미어리그'},players={'lee-han-beom':'8342'},
                teams={'8342':[names[0],'club-brugge'],'10252':['애스턴 빌라','aston-villa'],'8463':['리즈','leeds']},
                events={alias:[kick,'8342','','벨기에 프로리그','',' vs '.join(names),'/match/?player=lee-han-beom&date='+day],
                        other:[kick,'10252','8463','47','','애스턴 빌라 vs 리즈','/match/?fixture='+other]})
capture = os.getenv('PICKS_CAPTURE')


def route(request):
    u = urlsplit(request.request.url)
    if u.path.endswith('/pulse/lineups.json'):
        return request.fulfill(json=feed,headers={'Access-Control-Allow-Origin':'*'})
    if u.netloc!='cc.test':
        return request.abort()
    if u.path in ['/teams/data41/subscriptions/'+name+'.json' for name in ('index','home')]:
        return request.fulfill(json=calendar)
    f = path_for(u.path)
    if f.is_dir():
        f = f/'index.html'
    if f.is_file() and f.is_relative_to(root):
        return request.fulfill(path=f)
    return request.fulfill(status=404,body='')


def check(browser):
    ctx = browser.new_context(viewport={'width':390,'height':900},timezone_id='Asia/Seoul',
                              service_workers='block',reduced_motion='reduce',locale='ko-KR')
    ctx.route('**/*',route)
    ctx.set_default_timeout(9000)
    errors = []

    def open_page(path):
        p = ctx.new_page()
        p.on('pageerror',lambda e:errors.append(e.stack or str(e)))
        p.clock.set_fixed_time(day+'T18:05:00+09:00')
        p.goto(base+path)
        return p

    def sizes(element,label):
        p = element.page
        for w in (320,1440,390):
            p.set_viewport_size(dict(width=w,height=900))
            p.evaluate('document.fonts.ready')
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(label,w)
            assert element.evaluate('x=>x.scrollWidth<=x.clientWidth+2'),(label,w)
            if capture:
                element.screenshot(path=Path(capture)/(label+str(w)+'.png'))
        assert not errors,errors

    home = open_page('/')
    q = home.locator
    star = q('[data-save="'+game+'"]')
    other_star = q('[data-save="'+other+'"]')
    expect(star).to_have_attribute('aria-pressed','false')
    home.wait_for_function('id=>ccMatchPicks.ids(id,ccDay.snapshot().get(id)).length===2',arg=game)
    star.click()
    expect(star).to_have_attribute('aria-pressed','true')
    expect(other_star).to_have_attribute('aria-pressed','false')
    assert home.evaluate("localStorage.getItem('cc.events93')") is None
    sizes(q('#ticker91 .fixture144').filter(has=star),'grid')
    q('#ticker91 [data-view=list]').click()
    sizes(q('#ticker91 .fixture144').filter(has=star),'list')
    bell = q('[data-match-alert="'+game+'"]')
    bell.click()
    dialog = q('dialog.notify93[open]')
    expect(dialog).to_contain_text('선발 명단 발표')
    expect(dialog).to_contain_text('득점')
    dialog.get_by_role('button',name='알림 저장',exact=True).click()
    expect(bell).to_have_attribute('aria-pressed','true')
    assert home.evaluate("Object.keys(JSON.parse(localStorage.getItem('cc.events93')).games)")==[game]
    print('Home saved and alert enabled separately',flush=True)
    live = open_page('/live/?date='+day)
    live.locator('#mine39').click()
    box = live.locator('#games39 .game39').filter(has_text=names[0])
    expect(box.locator('[data-match-pick]')).to_have_attribute('aria-pressed','true')
    expect(box.locator('.alarm93')).to_have_attribute('aria-pressed','true')
    expect(live.locator('#games39 .game39')).to_have_count(1)
    sizes(box,'live')
    print('Live filter and alert verified',flush=True)
    detail = open_page('/match/?day='+game)
    hero = detail.locator('.hero33')
    saved = hero.locator('[data-match-pick]')
    expect(saved).to_have_attribute('aria-pressed','true')
    expect(hero.locator('[data-match-alert]')).to_have_attribute('aria-pressed','true')
    sizes(hero,'detail')
    saved.click()
    expect(star).to_have_attribute('aria-pressed','false')
    expect(box).to_have_count(0)
    expect(bell).to_have_attribute('aria-pressed','true')
    hero.locator('[data-match-alert]').click()
    detail.get_by_role('button',name='알림 해제',exact=True).click()
    expect(bell).to_have_count(0)
    print('Match detail synced across tabs',flush=True)
    board = open_page('/watch/?date='+day)
    tv_star = board.locator('#tv-results [data-match-pick="'+alias+'"]')
    tv_star.click()
    expect(star).to_have_attribute('aria-pressed','true')
    expect(box).to_have_count(1)
    plan = open_page('/my/')
    pick = plan.locator('#plan [data-match-pick="'+alias+'"]')
    expect(pick).to_have_attribute('aria-pressed','true')
    pick.click()
    expect(star).to_have_attribute('aria-pressed','false')
    expect(tv_star).to_have_attribute('aria-pressed','false')
    # Old home builds persisted only the provider id, before the player calendar loaded.
    home.evaluate("id=>localStorage.setItem('cc.homeMatches.v1',JSON.stringify([[id,true]]))",game)
    home.reload()
    expect(star).to_have_attribute('aria-pressed','true')
    expect(tv_star).to_have_attribute('aria-pressed','true')
    expect(pick).to_have_attribute('aria-pressed','true')
    # A pending scorer gets the team name. Correcting it must not create a second goal.
    home.evaluate('''id=>{
        const data=ccLineups.records(),r=data[id]
        Object.assign(r,{state:'in',t:'2030-04-03T18:00',clock:'5′',score:[1,0],
            checked:new Date(Date.now()).toISOString(),complete:true,events:[[5,0,0,'득점','<TBD>','']]})
        document.dispatchEvent(new Event('cc-day'))
    }''',game)
    q('#ticker91 [data-view=grid]').click()
    goal = q('#ticker91 .goal144').first
    expect(goal).to_contain_text('클럽 브뤼헤 득점')
    home.evaluate('''id=>{
        const r=ccLineups.records()[id]
        r.events=[[5,0,0,'득점','이한범','']]
        document.dispatchEvent(new Event('cc-day'))
    }''',game)
    expect(goal).to_contain_text('이한범 골')
    assert not errors,errors
    ctx.close()
    print('Same kickoff, five screens, independent alerts and cross-tab removal passed')


if __name__=='__main__':
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
        check(b)
        b.close()
