"""KST home layout, live priority and player selection across clock changes."""
import os, shutil
from playwright.sync_api import sync_playwright
from menu138 import serve

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    p=b.new_page(timezone_id='UTC',service_workers='block',reduced_motion='reduce')
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route('**/*',serve)
    p.set_default_timeout(10000)
    q=p.locator
    p.clock.set_fixed_time('2030-04-04T09:00:00+09:00')
    p.goto('https://cc.test/')
    q('#kr121[aria-busy=false]').wait_for()
    q('#focus24 .person42').first.wait_for()
    q('#reports91 .stories91 a').first.wait_for()
    p.evaluate("""()=>{
      const players=['oh-hyeon-gyu','lee-kang-in','kim-min-jae','son-heung-min','hwang-in-beom','eom-ji-sung']
      const names=['오현규','이강인','김민재','손흥민','황인범','엄지성']
      const roster=players.map((id,i)=>({id,name:names[i],club:'Motherwell',goals:7-i,assists:2,
        form:{games:[{date:'2030-04-04',minutes:90-i,rating:9-i/10,status:'선발',opponent:'Kilmarnock'}]}}))
      document.dispatchEvent(new CustomEvent('cc-roster42',{detail:roster}))
      window.sample162={t:'2030-04-04T02:00',state:'post',c:'x1007',a:'6582',b:'8699',names:['베식타시','상대 구단'],
        league:'컵대회',score:[2,0],kr:[[0,'1044299',names[0],'베식타시',players[0],'선발']],stats:[]}
      ccDay.snapshot=()=>new Map([['984162',sample162]])
      document.dispatchEvent(new Event('cc-live-tick'))
    }""")
    q('#kr121[data-morning] .krCard[data-kr-player="oh-hyeon-gyu"]').wait_for()
    def names():
        return q('#focus24 .name42 strong').all_inner_texts()
    assert names()==['이강인','김민재','손흥민','황인범'],names()
    assert '킬마녹전' in q('#focus24').inner_text()
    for i in [1,2]:
        q('#focus24 .switch42 button').nth(i).click()
        assert names()[0]=='오현규' and len(names())==5
    assert '마더웰' in q('#focus24').inner_text()
    q('#focus24 .switch42 button').first.click()
    p.evaluate("scrollTo(0,0)")
    def tick(t,reading):
        p.clock.set_fixed_time('2030-04-04T'+t+':00+09:00')
        p.evaluate("document.dispatchEvent(new Event('cc-live-tick'))")
        q('#lead42'+('[data-reading]' if reading else ':not([data-reading])')).wait_for()
        for w in [320,390,940,1024,1366]:
            p.set_viewport_size(dict(width=w,height=860))
            assert p.evaluate("""reading=>{
              const rect=s=>document.querySelector(s).getBoundingClientRect()
              const match=rect('.match153'),f=rect('#focus24'),r=rect('#reports91')
              return document.documentElement.scrollWidth<=innerWidth+1 &&
                (reading?Math.max(f.bottom,r.bottom)<=match.top:match.bottom<=Math.min(f.top,r.top)) &&
                (innerWidth>940?Math.abs(f.top-r.top)<2:reading?f.bottom<=r.top:r.bottom<=f.top)
            }""",reading),(t,w)
    tick('11:59',False)
    tick('12:00',True)
    assert names()[0]=='오현규'
    p.evaluate("Object.assign(sample162,{t:'2030-04-04T14:00',state:'pre',score:[]})")
    tick('12:30',False)
    q('#kr121[data-phase=soon]').wait_for()
    # A later fixture must not suppress the player's most recent appearance.
    assert names()[0]=='오현규'
    p.evaluate("ccDay.snapshot=()=>new Map()")
    tick('17:59',True)
    p.evaluate("""()=>{
      const later={...sample162,t:'2030-04-05T03:00'}
      const past={...sample162,t:'2030-04-04T15:00',state:'post',score:[1,0],
        kr:[[0,'123456','김민재','뮌헨','kim-min-jae','선발']]}
      ccDay.snapshot=()=>new Map([['984162',later],['984163',past]])
    }""")
    tick('18:00',False)
    assert q('#kr121 h2').inner_text()=='오늘 밤 해외파'
    assert q('#kr121 .krFirst strong').all_inner_texts()[:2]==['오현규','김민재']
    assert names()[0]=='오현규'
    assert '김민재' not in names()
    p.evaluate("""()=>{
      const old=document.querySelector('.krCard[data-kr-player="kim-min-jae"]')
      old.dataset.resultDay='2030-04-03'
      document.dispatchEvent(new Event('cc-home-strip'))
    }""")
    assert '김민재' in names()
    assert not errors,errors
    b.close()
    print('KST morning, noon, evening and imminent fixtures passed on 5 screen widths.')
