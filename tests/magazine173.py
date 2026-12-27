"""Exercise the magazine in both themes and verify that social cards match their articles."""
import json
import os
import re
import shutil
import sys
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from menu138 import serve
from verify55 import root,path_for

sys.path.insert(0,str(root/'_editorial'))
from magazine173 import ART,BASE,UPDATED,card,image

for slug in ART:
    raw=(root/'mag'/slug/'index.html').read_text('utf8')
    docs=[json.loads(v) for v in re.findall('<script type="application/ld[+]json">(.*?)</script>',raw,re.S)]
    article,=[o for d in docs for o in (d if isinstance(d,list) else [d]) if o.get('@type')=='Article']
    assert article['dateModified']==UPDATED and article['image']==BASE+card(slug)
    assert f'src="{image(slug)}"' in raw and f'property="og:image" content="{article["image"]}"' in raw
    assert f'name="twitter:image" content="{article["image"]}"' in raw
    for url in re.findall('href="(/[^"]+)"',raw.split('<main>')[1].split('</main>')[0]):
        target=path_for(urlsplit(url).path)
        assert (target/'index.html' if target.is_dir() else target).is_file(),(slug,url)

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    p=b.new_page(service_workers='block',timezone_id='Asia/Seoul',reduced_motion='reduce')
    p.route('**/*',serve)
    p.set_default_timeout(7000)
    errors=[]
    p.on('pageerror',lambda exc:errors.append(str(exc)))
    q=p.locator
    base='https://cc.test'
    def fit():
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),p.url
    for width in [320,390,768,1366]:
        p.set_viewport_size(dict(width=width,height=860))
        p.goto(base+'/mag/')
        if width in (320,768):
            p.evaluate("document.documentElement.dataset.theme='dark'")
        fit()
        assert q('.catalog-row:visible').count()==len(ART)
        assert q('.catalog-row img.thumb173').count()==len(ART)
        q('.filters [data-category="경기 해설"]').click()
        assert q('.catalog-row:visible').count()==2
        q('#catalog-search').fill('팰리스')
        assert q('.catalog-row:visible').count()==1
        q('#catalog-search').fill('해설없는키워드')
        q('#reset-filters').click()
        q('#catalog-search').fill('xG')
        q('.catalog-row[href="/mag/xg/"]').click()
        q('figure.photo173 img').wait_for()
        fit()
        if width==320:
            for slug in ART:
                p.goto(base+'/mag/'+slug+'/')
                fit()
                assert q('main img[src="'+image(slug)+'"]').first.evaluate('i=>i.complete&&i.naturalWidth>=900'),slug
                cover=q('meta[property="og:image"]').get_attribute('content')
                size=p.evaluate("""async src=>{const im=new Image();im.src=src;await im.decode();return [im.width,im.height]}""",cover.replace(BASE,base))
                assert size==[1200,630],(slug,size)
    p.set_viewport_size(dict(width=1366,height=860))
    p.goto(base+'/')
    q('#gsearch').fill('롱폼')
    p.wait_for_function("""()=>[...document.querySelectorAll('#gs-out a')].some(a=>/^\\/videos\\/[\\w-]{11,12}\\/$/.test(a.pathname))""")
    assert not errors,errors[:3]
    b.close()
print('Magazine, social cards, filters and video destinations OK')
