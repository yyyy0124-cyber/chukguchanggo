"""Club search, saved clubs, deep links and player records without external requests."""
import json,os,shutil
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from verify55 import path_for,root

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    p=b.new_page(viewport={'width':390,'height':812},timezone_id='Asia/Seoul',service_workers='block')
    p.set_default_timeout(7000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    def route(r):
        u=urlsplit(r.request.url)
        if u.netloc!='cc.test':return r.abort()
        f=path_for(u.path)
        if f.is_dir():f=f/'index.html'
        if u.path=='/teams/data41/esp.1.json':
            d=json.loads(f.read_text('utf8'))
            d['atletico']['roster']=[['attackers',7,'이강인','','940976',[3,2,7.21,2,0],'']]
            return r.fulfill(json=d)
        if u.path=='/teams/data41/eng.1.json':
            d=json.loads(f.read_text('utf8'))
            for i,player in enumerate(d['man-utd']['roster']):
                player[4:]=[str(100000000+i),[i,1,6.5,0,0],'']
            return r.fulfill(json=d)
        if f.is_file() and f.is_relative_to(root):return r.fulfill(path=f)
        return r.fulfill(status=404,body='')
    p.route('**/*',route)
    url='https://cc.test/teams/'
    p.goto(url)
    p.wait_for_selector('.extraGrid71 summary')
    teams=json.loads((root/'teams/data41/subscriptions/index.json').read_bytes())['teams']
    assert int(p.inner_text('#matches').split('개')[0])==len(teams)
    # A standings refresh can change the order embedded in the static directory.
    def verify_rank_order():
        ranks=p.locator('[data-group] .cards').evaluate_all('''groups=>groups.map(group=>
            [...group.querySelectorAll('a[data-terms]')].map(a=>
                window.ccClubs30[a.pathname.split('/')[2]]?.rank?.[0] || 9999))''')
        assert ranks and all(group==sorted(group) for group in ranks),ranks
    verify_rank_order()
    p.select_option('.sort71','name')
    p.select_option('.sort71','rank')
    verify_rank_order()
    p.fill('#club-search','맨유')
    assert p.locator('a[data-terms][href="/teams/arsenal/"]').is_hidden()
    p.fill('#club-search','ㅁㅇ')
    assert p.locator('a[data-terms][href="/teams/arsenal/"]').is_hidden()
    p.click('[data-follow-club=man-utd]')
    p.click('.filters71 button')
    p.click('[data-filter=saved]')
    assert p.locator('.directory a[data-terms]:visible').count()==1
    p.click('[data-filter=extra]')
    p.fill('#club-search','밀월')
    p.click('.extraGrid71 summary')
    p.wait_for_selector('.extraGrid71 .story71')
    p.goto(url+'man-utd/?tab=rank')
    p.wait_for_selector('.leader71')
    assert p.locator('.leader71 strong').first.inner_text()!='0골'
    p.click('[data-metric="2"]')
    assert p.locator('.leader71>span').all_inner_texts().count('1위')>1
    p.click('[data-view71=squad]')
    p.click('[data-role=keepers]')
    assert p.locator('.players71').count()==1
    p.go_back()
    p.wait_for_selector('.leader71')
    p.evaluate("document.documentElement.dataset.theme='dark'")
    for w in (320,1366):
        p.set_viewport_size({'width':w,'height':812})
        for key in 'games xi absent moves news home'.split():
            p.click('[data-view71='+key+']')
            p.wait_for_selector('#club71-'+key+':visible')
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(key,w)
    p.locator('.compareLink71').first.click()
    p.wait_for_selector('#compare48[open]')
    p.wait_for_function("document.querySelector('#compare48').textContent.includes('득점 합계')")
    # Reproduce the order when the local photo catalogue arrives before the league file.
    p.add_init_script("""{
      const request=window.fetch
      window.fetch=async (...args)=>{
        if(String(args[0]).endsWith('/teams/data41/esp.1.json')){
          if(!window.ccClubPhotos)await new Promise(done=>document.addEventListener('cc-home-photos',done,{once:true}))
          window.ccClubs30.atletico.players=['lee-kang-in']
          await new Promise(done=>setTimeout(done,100))
        }
        return request(...args)
      }
    }""")
    p.goto(url+'atletico/?tab=squad')
    p.wait_for_selector('.players71 a[href="/players/lee-kang-in/"] img')
    p.click('[data-view71=rank]')
    p.wait_for_selector('.leader71 [data-player="lee-kang-in"] img')
    assert not errors,errors
    print('Club directory, saved filter, fixtures, ranks, comparison and navigation passed.')
    b.close()
