"""One home tile per opposing pair, without hiding a future opponent's last result."""
import os,shutil
from playwright.sync_api import sync_playwright
from menu138 import serve

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    p=b.new_page(timezone_id='UTC',service_workers='block',reduced_motion='reduce')
    p.set_default_timeout(8000)
    p.route('**/*',serve)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.clock.set_fixed_time('2026-12-29T04:50:00+09:00')
    q=p.locator
    p.add_init_script("""document.addEventListener('cc-home-guide', () => {
      window.initialGuide164 = true
    }, {once:true})""")
    p.goto('https://cc.test/')
    q('#kr121[aria-busy=false]').wait_for()
    q('#focus24 .person42').first.wait_for()
    p.wait_for_function('window.initialGuide164 && window.ccBroadcast?.current && window.ccHomePhotos59')
    p.evaluate("""()=>{
      const t='2026-12-29T05:45',home='hwang-in-beom',away='song-min-kyu'
      const pair='FC 포르투 vs CD 나시오날'
      const a=[0,'623698','황인범','FC 포르투',home,'선발'],b=[1,'927102','송민규','CD 나시오날',away,'벤치']
      const extra=[0,'2345','이현주','다른 구단','1328820','명단 대기']
      const book={events:{5887722:[t,'9773','10214','61','',pair,'/match/?player='+home+'&date=2026-12-29']},
       players:{[home]:'9773',[away]:'10214'},teams:{9773:['FC 포르투','porto'],10214:['CD 나시오날','nacional']},
       aliases:{p164a:'5887722',p164b:'5887722'},leagues:{}}
      const detail={data:book,guide:ccBroadcast.compile(book,{matches:{},competitions:[]},[])}
      const r={t,a:'9773',b:'10214',names:pair.split(' vs '),c:'x61',league:'프리메이라리가',state:'pre',score:[],kr:[a,b],stats:[]}
      const other={...r,a:'11',b:'12',kr:[extra],names:['다른 구단','상대 구단']}
      ccDay.snapshot=()=>new Map([['5887722',r],['999998',other]])
      ccMatchPicks.calendar(book)
      ccDay.live=row=>row.state==='in'
      window.test164={a,b,r,book,detail}
      document.dispatchEvent(new CustomEvent('cc-home-guide',{detail}))
      document.dispatchEvent(new Event('cc-live-tick'))
      const roster=[a,b,extra].map(row=>({id:row[4],name:row[2],form:{games:[{date:'2026-12-28',status:'선발',minutes:90,rating:8,opponent:'테스트'}]}}))
      document.dispatchEvent(new CustomEvent('cc-roster42',{detail:roster}))
    }""")
    card=q('#kr121 .krDuel164')
    # The real calendar can already show this duel. Wait for the injected
    # simultaneous match to appear in the next render before counting cards.
    q('#kr121 .krCard').filter(has_text='다른 구단 · 상대 구단').wait_for()
    card.wait_for()
    assert q('#kr121 .krCard').count()==2
    assert card.locator('a').get_attribute('href')=='/match/?day=5887722'
    assert card.locator('img').count()==2
    assert '황인범' in q('#focus24').inner_text() and '송민규' in q('#focus24').inner_text()
    assert card.locator('.duelSide164').evaluate_all('els=>new Set(els.map(n=>n.style.getPropertyValue("--team164"))).size')==2
    for w in [320,390,768,1024,1366]:
        p.set_viewport_size(dict(width=w,height=850))
        assert card.evaluate("""el=>document.documentElement.scrollWidth<=innerWidth+1 &&
           el.scrollWidth<=el.clientWidth+1 && el.scrollHeight<=el.clientHeight+1 &&
           el.querySelector('a').getBoundingClientRect().height>=44"""),w
    p.evaluate("""()=>{
      ccMatchPicks.set(ccMatchPicks.ids('5887722',test164.r),true)
      document.dispatchEvent(new Event('cc-live-tick'))
    }""")
    q('.krDuel164.follow128').wait_for()
    assert p.evaluate("ccMatchPicks.has(['p164a'])&&ccMatchPicks.has(['p164b'])")
    card.locator('a').focus()
    p.clock.set_fixed_time('2026-12-29T06:10:00+09:00')
    p.evaluate("""()=>{
     Object.assign(test164.r,{state:'in',clock:'25′',score:[1,0]})
     document.dispatchEvent(new Event('cc-live-tick'))
    }""")
    q('#kr121 .krDuel164.playing').wait_for()
    assert '1 : 0' in card.inner_text() and card.locator('a').evaluate('el=>el===document.activeElement')
    p.evaluate("""()=>{
      window.ccSpoiler={protects:()=>true}
      document.dispatchEvent(new Event('cc-spoiler'))
    }""")
    card.get_by_text('결과 가림').wait_for()
    assert '1 : 0' not in card.aria_snapshot()
    p.evaluate("""()=>{
      window.ccSpoiler={protects:()=>false}
      Object.assign(test164.r,{state:'post',stats:[[0,'623698','황인범',7.9,90],[1,'927102','송민규',null,0]]})
      document.dispatchEvent(new Event('cc-live-tick'))
    }""")
    q('.krDuel164[data-phase=result]').wait_for()
    assert '평점 7.9' in card.text_content()
    # Two teammates must never face one another. Keep the unrelated simultaneous game.
    p.evaluate("""()=>{
     test164.book.players['song-min-kyu']='9773'
     test164.b[0]=0;test164.b[3]='FC 포르투'
     document.dispatchEvent(new Event('cc-live-tick'))
    }""")
    card.wait_for(state='detached')
    assert q('#kr121 .krCard[data-kr-player]').count()>=2
    assert not errors,errors
    b.close()
    print('Home duel identity, same-time fixture, photos, picks, spoilers and focus passed.')
