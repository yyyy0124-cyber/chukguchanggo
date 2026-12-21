"""Read-only audit against a full Pages checkout. No external or ad requests."""
from collections import Counter,defaultdict
from datetime import datetime,timedelta,timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit,unquote,urljoin
from xml.etree import ElementTree as ET
import json,re,sys

ROOT=Path(__file__).resolve().parents[1]
BASE='https://chukguchanggo.com'
PUB='pub-2139001800218485'
CLIENT='ca-'+PUB
SCRIPT='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+CLIENT
KST=timezone(timedelta(hours=9))

class Head(HTMLParser):
    def __init__(self,html):
        super().__init__()
        self.tags=defaultdict(list)
        self.structured=[]
        self.canon=[]
        self.ads=[]
        self.catalog=[]
        self.links=set()
        self.article=self.in_article=self.sources=0
        self.h1=self.slots=0
        self.title=''
        self.head=self.in_title=self.ld=False
        self.feed(html)
        self.close()
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag in ('head','html'):self.head=True
        if tag=='body':self.head=False
        if tag=='h1':self.h1+=1
        if tag=='article':
            self.article+=1
            self.in_article+=1
        if tag=='a':
            href=a.get('href') or ''
            if 'catalog-row' in a.get('class','').split():self.catalog.append(href)
            if href:self.links.add(href)
            target=urlsplit(href)
            if self.in_article and target.scheme=='https' and target.hostname and target.hostname!='chukguchanggo.com':
                self.sources+=1
        if tag=='title' and self.head:self.in_title=True
        if tag=='link' and 'canonical' in a.get('rel','').split() and self.head:self.canon.append(a.get('href',''))
        if tag=='meta' and self.head:self.tags[(a.get('name') or a.get('property') or '').lower()].append(a.get('content','').strip())
        if tag=='ins' and 'adsbygoogle' in a.get('class','').split():self.slots+=1
        if tag=='script':
            self.ld=a.get('type')=='application/ld+json'
            if 'adsbygoogle.js' in a.get('src',''):self.ads.append((self.head,a))
    def handle_endtag(self,tag):
        if tag=='article':self.in_article=max(0,self.in_article-1)
        if tag=='head':self.head=False
        if tag=='title':self.in_title=False
        if tag=='script':self.ld=False
    def handle_data(self,data):
        if self.in_title:self.title+=data
        if self.ld:
            try:
                doc=json.loads(data)
                self.structured.extend(doc if isinstance(doc,list) else doc.get('@graph',[doc]))
            except (ValueError,TypeError,AttributeError):self.structured.append(None)
    def tag(self,k):return next(iter(self.tags.get(k,[])),'')
    def blocked(self):
        return any(re.search(r'\b(noindex|none)\b',v,re.I) for k in ('robots','googlebot') for v in self.tags[k])

def local(url):
    u=urlsplit(url)
    if u.scheme!='https' or u.netloc!='chukguchanggo.com':return None
    f=(ROOT/unquote(u.path).lstrip('/')).resolve()
    if not f.is_relative_to(ROOT):return None
    if f.is_dir():return f/'index.html'
    if not f.suffix and not f.exists():return f.with_suffix('.html')
    return f

def audit():
    bad=defaultdict(list)
    review=defaultdict(list)
    def check(ok,what,path):
        if not ok:bad[what].append(path)
    listing=ET.parse(ROOT/'sitemap.xml').getroot()
    ns='{http://www.sitemaps.org/schemas/sitemap/0.9}'
    urls=[x.findtext(ns+'loc','') for x in listing.findall(ns+'url')]
    check(urls and len(set(urls))==len(urls),'sitemap count','sitemap.xml')
    for p in ('/','/privacy.html','/contact.html','/player-photos/'):
        check(BASE+p in urls,'missing public page',p)
    for x in listing.findall(ns+'url'):
        if x.find(ns+'lastmod') is None:continue
        try:day=datetime.fromisoformat(x.findtext(ns+'lastmod')).date()
        except ValueError:day=None
        check(day and day<=datetime.now(KST).date(),'lastmod',x.findtext(ns+'loc'))
    robots=(ROOT/'robots.txt').read_text()
    check('Sitemap: '+BASE+'/sitemap.xml' in robots,'sitemap declaration','robots.txt')
    check(not re.search(r'(?im)^\s*Disallow:\s*/\s*(?:#.*)?$',robots),'site-wide exclusion','robots.txt')
    slot=re.search(r'''^\s*const slot=['"]([^'"]*)['"]''',(ROOT/'news/match28.js').read_text(),re.M)
    check(slot and re.fullmatch(r'(?:\d{10})?',slot[1]),'invalid manual slot','news/match28.js')
    ids=[re.sub(r'\s','',s.split('#')[0]).lower() for s in (ROOT/'ads.txt').read_text().splitlines()]
    check(ids.count('google.com,'+PUB+',direct,f08c47fec0942fa0')==1,'seller','ads.txt')
    feed=ET.parse(ROOT/'news/feed.xml').findall('channel/item')
    links=[i.findtext('link','') for i in feed]
    check(links and len(links)==len(set(links)),'empty or duplicate RSS','news/feed.xml')
    for link in links:check(link in urls,'RSS outside sitemap',link)
    pages=set()
    graph={}
    known=set(urls)
    titles=defaultdict(list)
    desc=defaultdict(list)
    ads=[]
    images=Counter()
    for url in urls:
        path=url.removeprefix(BASE)
        f=local(url)
        if not f or not f.is_file() or f.suffix!='.html' or urlsplit(url).query or urlsplit(url).fragment:
            bad['missing or invalid page'].append(path);continue
        pages.add(f)
        html=f.read_text()
        h=Head(html)
        graph[url]={urljoin(url,x).split('#')[0].split('?')[0] for x in h.links}
        if path=='/competitions/':
            missing={v for v in known if v.startswith(url) and v!=url and v not in graph[url]}
            for dest in sorted(missing):check(False,'missing competition link',dest)
        if path=='/mag/':
            expected={urlsplit(u).path for u in urls if urlsplit(u).path.startswith('/mag/') and urlsplit(u).path!='/mag/'}
            check(Counter(h.catalog)==Counter(expected),'magazine missing or repeated link',path)
            total=re.search(r'<p [^>]*id="catalog-status"[^>]*>(\d+)편</p>',html)
            check(total and int(total[1])==len(h.catalog),'magazine count',path)
        if path=='/news/':
            check('href="#columns-title"' in html and 'id="columns-title"' in html and 'id="briefs"' in html,'editorial shortcut',path)
        titles[h.title.strip()].append(path)
        desc[h.tag('description')].append(path)
        check(h.title.strip(),'missing title',path)
        check(h.tag('description') and len(h.tags['description'])==1,'description',path)
        check(h.canon==[url],'canonical',path)
        check(not h.blocked(),'noindex in sitemap',path)
        check(h.tags['og:url']==[url],'og:url',path)
        for k in ('og:title','og:description','og:image'):
            check(h.tag(k),k,path)
        img=h.tag('og:image')
        if img:
            images[img]+=1
            target=local(img)
            if target:check(target.is_file(),'missing image',path)
            elif not img.startswith('https://'):bad['invalid image URL'].append(path)
        if h.h1!=1:review['h1='+str(h.h1)].append(path)
        check(all(isinstance(d,dict) for d in h.structured),'invalid structured data',path)
        docs=[d for d in h.structured if isinstance(d,dict)]
        check(any(url in [d.get('url'),d.get('mainEntityOfPage'),d.get('@id')] for d in docs),'schema url',path)
        if path=='/':
            for k in ['google-site-verification','naver-site-verification']:check(h.tag(k),k,path)
            check(any(d.get('@type')=='WebSite' and d.get('name')=='축구창고' and d.get('url')==url for d in docs),'site name',path)
        if url in links:
            check(any(d.get('@type')=='NewsArticle' and d.get('headline') and d.get('datePublished') and d.get('mainEntityOfPage')==url and d.get('image') for d in docs),'RSS article schema',path)
            check(any(d.get('@type')=='BreadcrumbList' for d in docs),'RSS article breadcrumb',path)
        if h.ads:
            ads.append(path)
            if path!='/':
                check(h.article and h.sources,'article or external source missing',path)
            check(len(h.ads)==1 and all(head and 'async' in a and a.get('src')==SCRIPT and a.get('crossorigin')=='anonymous' for head,a in h.ads),'publisher tag',path)
            for key in ('/privacy.html','/contact.html'):
                check(key in html,'missing '+key,path)
        if h.slots:review['inline ad'].append(path)
        if path in ('/','/mag/gwangju-seoul-e-2026/','/mag/palace-united-2026/') or url in links:check(h.ads,'publisher missing',path)
        if path.startswith(('/privacy.html','/contact.html','/player-photos/','/live/','/players/compare/','/players/today/','/my/','/tools/my-records/')):check(not h.ads and not h.slots,'ad in utility page',path)
    # Follow actual HTML anchors, excluding canonical, Open Graph and JSON-LD URLs.
    reached=set()
    pending=[BASE+'/']
    while pending:
        url=pending.pop()
        if url in reached:continue
        reached.add(url)
        pending.extend(graph.get(url,set()) & known - reached)
    for url in sorted(known-reached):review['no HTML link path from home'].append(url)
    count=0
    for f in ROOT.rglob('*.html'):
        if f in pages or any(s.startswith(('_','.')) or s=='node_modules' for s in f.relative_to(ROOT).parts):continue
        h=Head(f.read_text())
        path=f.relative_to(ROOT).as_posix()
        if h.blocked():
            count+=1
            if h.ads or h.slots:bad['ad code on noindex'].append(path)
        elif h.canon and local(h.canon[0])==f:review['indexable outside sitemap'].append(path)
        else:review['other unpublished path'].append(path)
    for group,what in [(titles,'duplicate title'),(desc,'duplicate description')]:
        for v in group.values():
            if len(v)>1:review[what].extend(v)
    print('Coverage:',len(pages),'sitemap pages,',len(links),'RSS entries,',count,'noindex,',len(ads),'publisher tags')
    print('Ad groups:',Counter(p.split('/')[1] for p in ads))
    print('Common previews:',images.most_common(5))
    for kind,group in [('Review',review),('Problem',bad)]:
        for k,v in group.items():print(kind,k,len(v),', '.join(v[:14]))
    return not bad

if __name__=='__main__':
    sys.exit(0 if audit() else 1)
