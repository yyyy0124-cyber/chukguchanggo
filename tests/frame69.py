"""Audit local targets and the shared shell on every published site document."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin,unquote,urlsplit
from collections import Counter
from xml.etree import ElementTree
import re
ROOT=Path(__file__).resolve().parents[1]
BASE='https://chukguchanggo.com/'
SHARED=('site-frame.css','site-frame.js','front-stories.js','detail-frame.css')
class Document(HTMLParser):
    def __init__(self,path):
        super().__init__()
        self.path=path
        self.ids=Counter()
        self.refs=[]
        self.scripts=[]
        self.styles=[]
        self.views=[]
        self.channels=[]
        self.html=path.read_text(encoding='utf8')
        self.feed(self.html)
        self.close()
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='a' and 'channel' in a.get('class','').split():
            self.channels.append(unquote(a.get('href','')))
        if a.get('id'):self.ids[a['id']]+=1
        if tag=='meta' and a.get('name')=='viewport':self.views.append(a.get('content',''))
        if tag=='script' and a.get('src'):self.scripts.append(a['src'])
        if tag=='link' and a.get('rel')=='stylesheet':self.styles.append(a.get('href',''))
        if tag in ('script','img','source','audio','video','iframe'):self.refs.append((tag,a.get('src')))
        if tag in ('link','a'):self.refs.append((tag,a.get('href')))
        if tag in ('img','source') and a.get('srcset') and 'data:' not in a['srcset']:
            self.refs.extend(('image',x.strip().split()[0]) for x in a['srcset'].split(',') if x.strip())
        if tag=='meta' and a.get('property',a.get('name')) in ('og:image','twitter:image'):
            self.refs.append(('preview',a.get('content')))
        if tag=='video' and a.get('poster'):self.refs.append(('poster',a['poster']))

def target(url):
    p=(ROOT/unquote(urlsplit(url).path).lstrip('/')).resolve()
    if not p.is_relative_to(ROOT):return None
    if p.is_dir():return p/'index.html'
    if not p.suffix and not p.exists():return p.with_suffix('.html')
    return p

def audit():
    sites={target(u.text) for u in ElementTree.parse(ROOT/'sitemap.xml').iterfind('.//{*}loc')}
    pages={p for p in ROOT.rglob('*.html') if not any(part.startswith(('_','.')) or part=='node_modules' for part in p.relative_to(ROOT).parts)}
    assert sites and sites<=pages, sites-pages
    home=(ROOT/'index.html').read_text()
    rev=re.search(r'/site-frame\.css\?v=([\w-]+)"',home)[1]
    issues=[]
    count=0
    checked=Counter()
    for f in sorted(pages):
        name=f.relative_to(ROOT).as_posix()
        doc=Document(f)
        def check(ok,what):
            if not ok:issues.append((name,what))
        for tag,ref in doc.refs:
            if not ref or ref.startswith(('mailto:','tel:','data:','javascript:','blob:')):continue
            url=urljoin(BASE+name.removesuffix('index.html'),ref)
            if urlsplit(url).hostname not in ('chukguchanggo.com','www.chukguchanggo.com'):continue
            path=target(url)
            checked[tag]+=1
            check(path and path.is_file() and path.stat().st_size,tag+' '+ref)
        for id,n in doc.ids.items():check(n==1,'repeated id '+id)
        if name=='brand/channels.html' and f not in sites:continue
        count+=1
        check(len(doc.views)==1 and 'viewport-fit=cover' in doc.views[0],'viewport')
        # The public profile uses the channel list as its navigation, even without JS.
        profile=name=='links.html'
        if profile:
            for key in ('channels','share-links','story-desk','player-panel','profile-share'):
                check(doc.ids[key]==1,key)
            expected_channels={'/','https://www.youtube.com/@축구창고','https://www.instagram.com/chukguchanggo/',
                               'https://clip.naver.com/@chukguchanggo','https://blog.naver.com/48975_'}
            check(Counter(doc.channels)==Counter(expected_channels),'official channel links')
            for item,urls in (('/social-entry.css',doc.styles),('/social-entry.js',doc.scripts),('/social-share.js',doc.scripts)):
                check(sum(urlsplit(u).path==item for u in urls)==1,item)
            check((ROOT/'assets/links-stadium.svg').is_file(),'profile background')
        else:
            check(doc.ids['cc-fallback']+doc.ids['cc-head']==1,'header')
            if not doc.ids['cc-fallback']:
                for key in ('gsearch','gs-out','main-navigation','sg-bottomnav'):
                    check(doc.ids[key]==1,key)
        for item in SHARED:
            if profile and item in ('site-frame.css','site-frame.js'):
                check(not any(urlsplit(u).path=='/'+item for u in doc.styles+doc.scripts),'unexpected '+item)
                continue
            if item=='detail-frame.css' and '/detail-frame.css' not in doc.html:continue
            urls=doc.styles if item.endswith('.css') else doc.scripts
            expected='/'+item+'?v='+rev
            check([u for u in urls if u.split('?')[0]=='/'+item]==[expected],item)
            for tag,ref in doc.refs:
                if tag=='link' and ref and ref.split('?')[0]=='/'+item:check(ref==expected,'preload '+item)
        for url,n in Counter(s.split('?')[0] for s in doc.scripts if s.startswith('/')).items():
            check(n==1,'duplicate script '+url)
    print('Indexed:',len(sites),'shared:',count,'local references:',sum(checked.values()),dict(checked))
    if issues:
        for issue in issues[:40]:print(*issue)
        raise SystemExit(f'{len(issues)} site issues')
if __name__=='__main__':audit()
