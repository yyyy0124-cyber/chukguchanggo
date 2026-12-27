"""The club calendar's one-time download must match the current subscription."""
from urllib.parse import urlsplit
import os
import shutil
from playwright.sync_api import sync_playwright, expect
from menu138 import serve


def check(browser):
    season={'87':dict(season='2026/2027',day='2026-12-27',
        teams={'9906':'아틀레티코 마드리드','8560':'레알 소시에다드','9783':'데포르티보'},
        games=[['2027-01-'+day+'T23:00',9906,8560 if day=='17' else 9783,'',int('777'+day)]
               for day in ('02','09','17','24','28')])}
    def event(day,clock='',flag='',seq=0):
        return ['2027-01-'+day+clock,'9906','8560' if day=='17' else '9783','87',flag,
                '아틀레티코 마드리드 vs 상대팀','/match/?fixture=777'+day,seq,'20261227T021000Z']
    events={'77702':event('02','T22:00','',1),'77709':event('09','T20:30'),
            '77717':event('17','','pending',1),'77724':event('24','','tbd',1),
            '77728':event('28','T23:00','postponed',1),'77729':event('29','T23:00','cancelled',2)}
    index=dict(events=events,aliases={},history=[],teams={},players={},leagues={'87':'라리가'})
    errors=[]
    unavailable=False
    def route(r):
        path=urlsplit(r.request.url).path
        if path=='/teams/data41/season47/calendar.json':return r.fulfill(json=season)
        if path=='/teams/data41/subscriptions/index.json':
            return r.fulfill(status=503,body='') if unavailable else r.fulfill(json=index)
        return serve(r)
    page=browser.new_page(service_workers='block',reduced_motion='reduce',timezone_id='Asia/Seoul')
    page.route('**/*',route)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.clock.set_fixed_time('2026-12-27T15:00:00+09:00')
    page.goto('https://cc.test/tools/club-calendar/?league=87&a=9906')
    q=page.locator
    held=q('.held165')
    checks=q('.result50 input[type=checkbox]')
    save=q('.result50 .primary49')
    expect(checks).to_have_count(2)
    expect(held.locator('input')).to_have_count(0)
    for text in ('잠정 일정','시간 미정','연기','취소'):
        expect(held).to_contain_text(text)
    expect(q('.result50')).not_to_contain_text('23:00')
    expect(q('.result50')).to_contain_text('22:00')
    for width in (320,390,1366):
        page.set_viewport_size({'width':width,'height':850})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),width
        assert held.evaluate('e=>e.scrollWidth<=e.clientWidth+1'),width
    def download():
        with page.expect_download(timeout=6000) as got:save.click()
        return got.value.path().read_bytes()
    page.get_by_label('저장할 파일의 알림 시간').select_option('30')
    ics=download()
    assert ics.count(b'BEGIN:VEVENT')==ics.count(b'BEGIN:VALARM')==2
    assert b'UID:match-77702@chukguchanggo.com' in ics and b'SEQUENCE:1' in ics
    assert b'DTSTART:20270102T130000Z' in ics and b'TRIGGER:-PT30M' in ics
    assert all(('match-'+k+'@').encode() not in ics for k in ('77717','77724','77728','77729'))
    events['77702']=event('03','T03:15','',2)
    events['77709']=event('09','T20:30','cancelled',1)
    events['77717']=event('17','T00:00','',2)
    ics=download()
    assert ics.count(b'BEGIN:VEVENT')==ics.count(b'BEGIN:VALARM')==1
    assert b'UID:match-77702@chukguchanggo.com' in ics and b'SEQUENCE:2' in ics
    assert b'DTSTART:20270102T181500Z' in ics and b'20270102T130000Z' not in ics
    expect(checks).to_have_count(2)
    expect(checks.last).not_to_be_checked()
    expect(held).not_to_contain_text('레알 소시에다드')
    unavailable=True
    save.click()
    expect(q('.result50')).to_contain_text('최신 일정을 확인하지 못했어요')
    assert not errors,errors
    page.close()
    print('Calendar hold, reschedule, confirmation, cancellation and one-time download passed.')


if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
        check(b)
        b.close()
