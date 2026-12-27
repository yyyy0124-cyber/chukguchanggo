"""Check player, schedule and editorial round trips on a mobile viewport."""
import json
import os,shutil
from collections import Counter
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from verify55 import root,path_for

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    ctx=browser.new_context(viewport={'width':375,'height':812},timezone_id='Asia/Seoul',service_workers='block')
    ctx.set_default_timeout(8000)
    requests=Counter()
    errors=[]
    offline=set()
    def route(r):
        u=urlsplit(r.request.url)
        if u.netloc!='cc.test':return r.abort()
        requests[u.path]+=1
        if u.path in offline:return r.abort()
        f=path_for(u.path)
        if f.is_dir():f=f/'index.html'
        if f.is_file() and f.is_relative_to(root):return r.fulfill(path=f)
        return r.fulfill(status=404,body='')
    ctx.route('**/*',route)
    def monitor(page):
        page.on('pageerror',lambda e:errors.append(str(e)[:160]))
    ctx.on('page',monitor)
    base='https://cc.test'
    p=ctx.new_page()
    pool=json.loads(path_for('/players/atlas/pool.json').read_text())['players']
    player=next(x for x in pool if x.get('kr') and x.get('form',{}).get('games'))
    key=str(player['id'])
    profile='/players/atlas/'+key+'/'
    schedule='/players/schedule/?player='+key
    match='/match/?player='+key+'&date='
    def link(path,scope='main'):
        return p.locator(scope+' a[href="'+path+'"]').first
    def detail():
        p.wait_for_selector('#detail33 .hero33')
        link(profile,'#detail33').wait_for()
        link(schedule,'#detail33').wait_for()
        assert '[object Object]' not in p.locator('#detail33').inner_text()
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    p.goto(base+profile)
    link(match+player['form']['games'][0]['date']).click()
    detail()
    p.goto(base+match+'1999-01-01')
    link(profile,'#detail33').wait_for()
    assert not p.locator('#detail33 .hero33').count()
    data={'players':[dict(id=key,team=player['profile']['team'],news=[],fixtures=[dict(
        key=88888888,kickoff='2099-01-04T21:30:00+09:00',venue='홈',opponent='시험 구단',
        competition='2부',source='https://www.fotmob.com/match/88888888',
        broadcast=dict(type='league',name='시험 채널'))])]}
    p.route('**/players/coverage.json*',lambda r:r.fulfill(json=data))
    p.goto(base+schedule)
    link(match+'2099-01-04').click()
    detail()
    panel=p.locator('#broadcast-panel')
    panel.wait_for()
    body=p.locator('#detail33').inner_text()
    assert '시험 구단' in body and '리그 중계사 · 시험 채널' in body,body
    assert body.count('시험 채널')==1 and '시험 채널' in panel.inner_text(),body
    assert '아직 확인되지 않았어요' in panel.inner_text() and '중계 확정' not in body
    assert not panel.locator('.broadcast-go').count()

    # A fixed result keeps the test independent of the rolling fixtures.
    games={'5868161':['2026-12-13T22:00','atletico','valencia',[2,2],'esp.1','16',
                      '/matches/atletico-madrid-vs-valencia/3d5lpp#5868161']}
    p.route('**/match/games.json*',lambda r:r.fulfill(json=games))
    story='/news/2026-12-14/'
    p.goto(base+story)
    link('/match/?game=5868161').click()
    link(story,'#detail33').wait_for()
    link('/teams/valencia/','#detail33').wait_for()
    assert p.evaluate("""async ()=>{
      const game={home:'아틀레티코',away:'발렌시아',t:'2026-12-13',score:'2–2',matchId:'5868161'}
      const related=async changes=>{
        const root=document.createElement('main')
        root.innerHTML='<article class="hero33"></article><aside hidden><a href="/news/2026-12-14/">임시 추천</a></aside>'
        await ccStories.matchStory(root,{...game,...changes})
        root.querySelector('aside').remove()
        const shown=root.querySelectorAll('.story64').length
        await ccStories.matchStory(root,{...game,...changes})
        if(root.querySelectorAll('.story64').length!==shown)throw Error('Duplicate article')
        return shown===1
      }
      if(!await related({}))return false
      for(const changes of [{home:game.away,away:game.home},{score:'2-1'},{t:'2026-12-10'},{t:'2026-12-15'}])
        if(await related(changes))return false
      const entry=ccSearchIndex.find(x=>x.url==='/news/2026-12-14/')
      ccSearchIndex.push({...entry,date:'2026-12-15',url:'/news/2026-12-15/'})
      return !await related({})
    }""")
    link(story,'#detail33').click()
    p.wait_for_url(base+story)
    offline.add('/discovery-index.json')
    p.goto(base+'/match/?game=5868161')
    link('/teams/valencia/','#detail33').wait_for()
    assert not p.locator('.story64').count()
    assert not errors,errors
    browser.close()
print('64: player and fixture details, article round trip and mismatched results passed')
