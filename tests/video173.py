"""Published video metadata, archive links, privacy gate and responsive navigation."""
from datetime import datetime
import json
import os
from pathlib import Path
import re
import shutil
import sys
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from menu138 import serve
from verify55 import root,path_for

sys.path.insert(0,str(root/'_editorial'))
import youtube78 as yt
import videos173 as watch


def data_checks():
    assert watch.video_route('_dxmuLNaSuQ')=='/videos/v_dxmuLNaSuQ/'
    incoming=dict(channel=yt.CHANNEL,videos=[{'id':'abcde123456','title':'샘플'}],shorts=[],links140={})
    meta=dict(channelId=yt.CHANNEL,videoId='abcde123456',publishDate='2024-12-29T22:10:05-08:00',lengthSeconds='71')
    for changes in [dict(channelId='other'),dict(videoId='wrong'),dict(publishDate='2024-12-29'),dict(publishDate='2999-01-01T00:00:00Z')]:
        yt.supplement(incoming,lambda vid:dict(meta,**changes))
        assert not incoming['links140']
    yt.supplement(incoming,lambda vid:meta)
    assert incoming['links140']['abcde123456']['published']=='2024-12-30T15:10'
    assert incoming['videos'][0]['duration']=='1:11'
    title='"A" & B <script> </script>'
    head=watch.head(dict(title=title,path='/videos/abcde123456/',id='abcde123456',label='롱폼',stamp='2024-12-30T15:10',duration='1:11'),title)
    assert title not in head and '&amp;' in head
    assert json.loads(re.search('ld\\+json">(.*?)</script>',head)[1])['name']==title
    feed=json.loads(yt.TARGET.read_bytes())
    pages=watch.items(feed,{})
    for vid,item in pages.items():
        path=path_for(item['path'])/'index.html'
        html=path.read_text('utf8')
        canonical=watch.SITE+item['path']
        assert f'rel="canonical" href="{canonical}"' in html and f'property="og:url" content="{canonical}"' in html
        data=json.loads(re.search('ld\\+json">(.*?)</script>',html)[1])
        assert data['url']==canonical and data['name']==item['title']
        if item['stamp']:
            assert data['@type']=='VideoObject' and data['embedUrl'].endswith('/'+vid)
            assert datetime.fromisoformat(data['uploadDate']).isoformat()[:16]==item['stamp']
        assert '<iframe' not in html
        listing=(root/'videos'/item['kind']/'index.html').read_text('utf8')
        assert 'href="'+item['path']+'"' in listing,vid
    print('Metadata and shelf links',len(pages))


def check(browser):
    base='https://cc.test/videos/'
    film='AoV9X7GQ8r0'
    short='8ciwQrmdYrc'
    games='VRwJH7BlCk0'
    errors=[]
    p=browser.new_page(timezone_id='Asia/Seoul',service_workers='block',reduced_motion='reduce')
    p.route('**/*',serve)
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_default_timeout(8500)
    q=p.locator
    def fit():
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),p.url
    for w in (320,390,1366):
        p.set_viewport_size(dict(width=w,height=850))
        p.goto(base+'long/?q=1919')
        detail=q('a.detail173[href="/videos/'+film+'/"]')
        detail.wait_for()
        assert q('#static173').is_hidden() and detail.locator('time').inner_text()=='2026.12.26'
        fit()
        detail.click()
        q('.actions173 button').wait_for()
        assert not q('iframe').count()
        assert q('.actions173 a').get_attribute('href').endswith('watch?v='+film)
        fit()
        q('.screen173 a').click()
        assert q('.screen173 iframe').get_attribute('src').startswith('https://www.youtube-nocookie.com/embed/'+film+'?')
        q('aside a[href="/videos/'+short+'/"]').click()
        assert q('aside a[href="/videos/'+film+'/"]').count()==1
        fit()
        p.goto(base+games+'/')
        assert q('aside a[href^="/records/matches/"]').count()==2
        assert q('aside a[href^="/news/"]').count()>=2
        fit()
    p.evaluate("localStorage.setItem('cc.spoiler.v1',JSON.stringify({on:true}))")
    p.reload()
    assert not q('.watch173 article').is_visible()
    q('.shield173 button').click()
    assert q('.screen173').is_visible()
    assert not errors,errors
    p.close()
    p=browser.new_page(java_script_enabled=False,service_workers='block')
    p.route('**/*',serve)
    p.goto(base+'long/')
    p.locator('#static173 a[href="/videos/'+film+'/"]').click()
    assert p.locator('.screen173 a').get_attribute('href').endswith('watch?v='+film)
    p.close()


if __name__=='__main__':
    data_checks()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
        check(browser)
        browser.close()
    print('Long videos, shorts, match reports, no-script, offline and spoiler checks passed')
