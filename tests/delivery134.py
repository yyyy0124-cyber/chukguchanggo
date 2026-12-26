"""Check per-match browser timings using the real card renderer and a local feed."""
import os
import shutil

from playwright.sync_api import sync_playwright
from verify55 import path_for


PAGE = """<!doctype html><meta charset="utf-8">
<style>.tile38 { display:block; min-height:90px }</style>
<main></main>
<script>
const rows={}, board=document.querySelector('main')
window.ccLineups={records:()=>rows,ready:Promise.resolve()}
function draw(key,events,hide=false) {
  const now=Date.now(), goal=events.some(e=>e[1]==='득점')
  rows[key]={
    names:['홈 '+key,'원정 '+key],state:'in',source:'FotMob',u:'/matches/fixture#'+key,
    a:key,b:'200',c:'x138',league:'국왕컵',clock:'17′',out:[],kr:[],stats:[],
    t:new Date(now+9*3600000-17*60000).toISOString().slice(0,16),
    checked:new Date(now).toISOString(),score:[goal?1:0,0],
    events:goal?[[17,0,0,'득점','선수 A','선수 B']]:[],complete:true,observations:events
  }
  const card=ccDay.card([key,ccDay.record(key)])
  card.style.display=hide?'none':'block'
  board.replaceChildren(card)
}
function measurements() {
  return new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>
    done(performance.getEntriesByName('cc-match-update','measure').map(item=>item.detail))))))
}
</script>
<script src="/pulse/day.js"></script>"""


def check(browser):
    page=browser.new_page(viewport={'width':390,'height':800},service_workers='block')
    errors=[]
    page.on('pageerror',lambda error:errors.append(str(error)))

    def serve(route):
        if route.request.url=='https://cc.test/':
            return route.fulfill(content_type='text/html',body=PAGE)
        if route.request.url=='https://cc.test/pulse/day.js':
            return route.fulfill(path=path_for('/pulse/day.js'))
        return route.abort()

    page.route('**/*',serve)
    page.goto('https://cc.test/')
    old=page.evaluate("() => [[new Date(Date.now()-60000).toISOString(),'진행 확인','15′','',1]]")
    page.evaluate("log=>draw('101',log)",old)
    score=page.locator('main .tile38 .teams38 strong')
    assert score.is_visible() and score.inner_text()=='0 – 0'
    assert page.evaluate('measurements()')==[]

    at=page.evaluate('new Date().toISOString()')
    log=old+[[at,'득점','17′','선수 A',1],[at,'도움','17′','선수 B',1]]
    page.evaluate("log=>draw('101',log)",log)
    assert score.is_visible() and score.inner_text()=='1 – 0'
    entries=page.evaluate('measurements()')
    for key,hide in [('101',False),('102',True)]:
        page.evaluate("([k,log,hide])=>draw(k,log,hide)",[key,log,hide])
        assert page.evaluate('measurements()')==entries
    page.evaluate("log=>draw('102',log)",log)
    all_entries=page.evaluate('measurements()')
    # Performance entries sort by startTime; both matches use the same source instant.
    assert len(entries)==2 and [e for e in all_entries if e['id']=='101']==entries,all_entries
    assert len(all_entries)==4 and {(e['id'],e['kind']) for e in all_entries}=={
        (key,kind) for key in ('101','102') for kind in ('득점','도움')},all_entries
    millis=page.evaluate('at=>Date.parse(at)',at)
    for entry in all_entries:
        assert entry['collected']==at and entry['delayMs']==entry['painted']-millis>=0,entry
    assert not errors,errors
    page.close()


if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
        check(browser)
        browser.close()
    print('Visible goal and assist measurements passed for two matches, including stale and repeated samples.')
