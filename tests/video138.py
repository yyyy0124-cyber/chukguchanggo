"""Mobile video library: local-only pagination, links, filtering and history restoration."""
import os, shutil
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from verify55 import path_for, root

base='https://cc.test'
feed=None
def route(r):
    u=urlsplit(r.request.url)
    if u.netloc!='cc.test':return r.abort()
    if feed and u.path=='/news/youtube.json':return r.fulfill(json=feed)
    f=path_for(u.path)
    if f.is_dir():f=f/'index.html'
    if f.is_file() and f.is_relative_to(root):return r.fulfill(path=f)
    return r.fulfill(status=404,body='')

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    p=b.new_page(viewport={'width':390,'height':844},timezone_id='Asia/Seoul',service_workers='block',reduced_motion='reduce')
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)[:180]))
    p.route('**/*',route)
    p.set_default_timeout(8000)
    q=p.locator
    def visit(path=''):
        p.goto(base+'/videos/'+path)
        q('.movie103').first.wait_for()
        p.evaluate('document.fonts.ready')
    def fit():
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    def snap(name):
        dest=os.getenv('VIDEO138_SCREEN')
        if dest:p.screenshot(path=Path(dest)/('video-'+name+'.png'))
    def tab(name):
        q('.menu103').get_by_text(name,exact=True).click()
        q('.movie103').first.wait_for()
    movies=q('.movie103')
    search=q('.filters103 input')
    topic=q('.filters103 select')
    more=q('.more138')
    for width,count in ((320,4),(390,4),(1366,12)):
        p.set_viewport_size({'width':width,'height':844})
        visit()
        height=p.evaluate('document.documentElement.scrollHeight')
        print(width,movies.count(),height,flush=True)
        assert movies.count()==count and height<4000
        fit()
        snap(str(width))
        q('.head138 button').first.click()
        assert p.evaluate('document.activeElement.textContent.startsWith("쇼츠")')
        more.last.click()
        assert movies.count()==count+max(4,count//2)
        assert p.evaluate('document.activeElement.matches(".play103")')
        fit()
        q('.pages138 button').get_by_text('검색으로 ↑',exact=True).last.click()
        assert search.evaluate('e=>document.activeElement===e')
        q('.pages138 button').get_by_text('접기',exact=True).last.click()
        assert movies.count()==count
        assert p.evaluate('document.activeElement.textContent.startsWith("쇼츠")')
        snap(str(width)+'-shorts')
    p.set_viewport_size({'width':390,'height':844})
    p.wait_for_function('document.querySelectorAll(".movie103").length===4')
    visit('series/')
    assert all(grid.locator('.movie103').count()==1 for grid in q('.videos103').all())
    fit()
    # Stable catalog for search, append, back navigation, end of list and spoiler mode.
    def rows(prefix,n):
        return [{'id':prefix+str(i).zfill(10),'title':'이강인 경기 '+prefix+str(i)} for i in range(n)]
    feed={'channel':'UCrnWcWwlBUSvYra46zPqK_w','videos':rows('L',6),'shorts':rows('S',11)+[{'id':'M1234567890','title':'맨유 경기'}]}
    visit('shorts/')
    topic.select_option(label='맨유 이야기')
    q('.menu103').get_by_text('롱폼',exact=True).click()
    topic.wait_for()
    assert topic.input_value()=='맨유 이야기' and not movies.count()
    tab('쇼츠')
    assert movies.count()==1 and topic.input_value()=='맨유 이야기'
    visit('shorts/?entity=lee-kang-in')
    assert movies.count()==4 and '11편' in q('.head138').inner_text()
    search.fill('경기')
    topic.select_option(label='그라운드 안팎')
    tab('롱폼')
    assert search.input_value()=='경기' and topic.input_value()=='그라운드 안팎'
    assert 'entity=lee-kang-in' in p.url and '6편' in q('.head138').inner_text()
    tab('쇼츠')
    more.click()
    assert movies.count()==8
    a=movies.nth(6).locator('.tags103 a').last
    a.evaluate('e=>e.scrollIntoView({block:"center"})')
    before=a.bounding_box()['y']
    a.click()
    p.wait_for_url('**/videos/series/**')
    movies.first.wait_for()
    p.go_back()
    movies.nth(7).wait_for()
    p.wait_for_function('y=>Math.abs(document.querySelectorAll(".movie103")[6].querySelector(".tags103 a:last-child").getBoundingClientRect().top-y)<4',arg=before)
    assert movies.count()==8 and search.input_value()=='경기' and topic.input_value()=='그라운드 안팎'
    more.click()
    assert movies.count()==11 and not more.count()
    assert len(set(q('.play103').evaluate_all('list=>list.map(a=>a.href)')))==11
    search.fill('없는 키워드')
    assert not movies.count() and '0편' in q('.library103 .note103').first.inner_text()
    search.fill('')
    assert movies.count()==4
    p.evaluate("""() => {
        localStorage.setItem('cc.spoiler.v1',JSON.stringify({on:true}))
        document.dispatchEvent(new CustomEvent('cc-spoiler',{detail:true}))
    }""")
    assert not q('.movie103:visible').count()
    assert not errors,errors
    print('Video library pagination, topic, search, links and scroll restoration passed.')
    b.close()
