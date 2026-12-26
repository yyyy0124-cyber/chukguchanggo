"""Two tabs share legacy reminders. A suspended fixture must stay quiet."""
import os, shutil
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from verify55 import path_for, root

html = """<!doctype html><meta charset=utf-8><body>
<script>window.ccDay={snapshot:()=>new Map()}</script>
<script src="/pulse/broadcast.js"></script>
<script src="/pulse/remind.js"></script>
<script src="/pulse/alerts93.js"></script>
<script src="/pulse/notify93.js"></script>"""
t = '2026-12-29T05:45'
title = 'FC 포르투 vs CD 나시오날'
home, away = 'pf170e796cbcf50e6ce', 'pdc2cc3f967b3e8cdf6'
calendar = dict(players={'home':'9773','away':'10214'},teams={'9773':['FC 포르투','porto'],'10214':['CD 나시오날','nacional']},
                events={home:[t,'9773','','liga','',title,'/match/?player=home&date=2026-12-29'],
                        away:[t,'10214','','liga','',title,'/match/?player=away&date=2026-12-29'],
                        '3456':[t,'1','2','c','postponed','A vs B','/match/?game=3456']})

def route(r):
    u=urlsplit(r.request.url)
    if u.netloc!='cc.test':return r.abort()
    if u.path=='/':return r.fulfill(content_type='text/html',body=html)
    if u.path.endswith('/subscriptions/index.json'):return r.fulfill(json=calendar)
    f=path_for(u.path)
    if f.is_relative_to(root) and f.is_file():return r.fulfill(path=f)
    return r.abort()

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    ctx=b.new_context(service_workers='block',timezone_id='Asia/Seoul')
    ctx.route('**/*',route)
    errors=[]
    tabs=[ctx.new_page(),ctx.new_page()]
    for page in tabs:
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.clock.set_fixed_time('2026-12-29T05:35:00+09:00')
        page.goto('https://cc.test/')
        page.evaluate('data=>ccKickoff.apply(data)',calendar)
        # The displayed link expires after 20s. Count every insertion, including
        # duplicate links that already disappeared on a busy browser runner.
        page.evaluate("""()=>{
          window.kickNotices=[]
          new MutationObserver(batch=>{
            for(const record of batch)for(const node of record.addedNodes){
              if(node.matches?.('[data-kick-notice]'))kickNotices.push(node.dataset.kickNotice)
            }
          }).observe(document.body,{childList:true})
        }""")
    p=tabs[0]
    p.evaluate("""([t,title,a,b])=>{
      const kick=ccKickoff.kst(t),entry={title,kick,lead:30,os:false}
      ccKickoff.write({[a]:entry,[b]:entry,5887722:entry,3456:{...entry,title:'A vs B'}})
    }""",[t,title,home,away])
    for page in tabs:
        page.evaluate('()=>ccKickoff.tick()')
    p.wait_for_function("()=>ccKickoff.read()['3456']?.suspended",timeout=5000)
    for page in tabs:
        page.evaluate("()=>navigator.locks.request('cc-kickoff',()=>{})")
    notices=[x for page in tabs for x in page.evaluate('kickNotices')]
    assert notices==[home],notices
    assert p.evaluate('Object.keys(ccKickoff.read())')==['3456',home]
    p.evaluate("""([t,title])=>{
      localStorage.setItem('cc.events93',JSON.stringify({games:{5887722:{t,names:title.split(' vs ')},3456:{t,names:['A','B']}},
      prefs:{lead:30,quiet:false,kinds:['start']}}))
      document.dispatchEvent(new Event('cc-day'))
    }""",[t,title])
    p.wait_for_function("()=>ccNotify93.settings().games['3456'].seen?.includes('start')",timeout=5000)
    assert not p.locator('.tray93 a').count()
    assert p.evaluate("([id,title,t])=>ccKickoff.toggle(id,title,ccKickoff.kst(t),'/match/?game=5887722',30)",[away,title,t])
    assert tabs[1].evaluate("Object.keys(ccKickoff.read())")==['3456']
    assert not errors,errors
    b.close()
    print('Two tabs, calendar and live reminders, suspended fixture and alias removal passed')
