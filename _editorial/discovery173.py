"""Keep generated public routes findable without rebuilding unrelated sitemap entries."""
import argparse
from datetime import datetime, timedelta, timezone
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import xml.etree.ElementTree as ET

BASE='https://chukguchanggo.com'
START='2026-12-27'
SITEMAP=Path('sitemap.xml')
INDEX=Path('discovery-index.json')
TODAY=datetime.now(timezone(timedelta(hours=9))).date().isoformat()

def read(name):
    return json.loads(Path(name).read_bytes())

class Head(HTMLParser):
    def __init__(self):
        super().__init__()
        self.fields={}
    def handle_starttag(self,tag,attrs):
        data=dict(attrs)
        if tag=='meta':
            key=data.get('property',data.get('name'))
            if key:self.fields[key]=data.get('content','')
        if tag=='link' and data.get('rel')=='canonical':
            self.fields['canonical']=data.get('href')

def validate(url):
    src=Path(url.strip('/'))/'index.html'
    head=Head()
    head.feed(src.read_text('utf8').partition('</head>')[0])
    meta=head.fields
    if (any(meta.get(k)!=BASE+url for k in ('canonical','og:url'))
        or 'noindex' in meta.get('robots','').lower() or
        any(not meta.get(k) for k in ('description','og:image','og:description','og:title','twitter:card'))):
        raise ValueError('Missing search or sharing information: '+url)
    img=meta['og:image']
    if img.startswith(BASE+'/') and not Path(img[len(BASE)+1:]).is_file():
        raise ValueError('Missing card for '+url)

def video_route(key):
    # Pages excludes folders starting with an underscore. A prefixed ID has
    # twelve characters, so it can never collide with another YouTube ID.
    return '/videos/'+('v' if key.startswith('_') else '')+key+'/'


def video_routes():
    data=read('news/youtube.json')
    ids={row['id'] for shelf in (data,data.get('archive140') or {}) for k in ('videos','shorts')
         for row in shelf.get(k,[])}
    if not ids or any(not re.fullmatch('[A-Za-z0-9_-]{11}',key) for key in ids):
        raise ValueError('Invalid video catalog')
    return {video_route(key) for key in ids}

def atlas_routes():
    ids={str(p['id']) for p in read('players/atlas/pool.json')['players']}
    if not ids or not all(k.isdecimal() for k in ids):raise ValueError('Invalid atlas')
    return {'/players/atlas/'+key+'/' for key in ids}

def update(check=False,video_only=False):
    routes=video_routes()
    changed={'/videos/','/videos/long/','/videos/shorts/'}
    if not video_only:
        atlas=atlas_routes()
        routes.update(atlas)
        index=read(INDEX)
        profiles={r['url'] for r in index if r.get('kind')=='player'}
        if not atlas<=profiles or any('/atlas/#' in path for path in profiles):
            raise ValueError('Check atlas destinations in discovery-index.json')
        magazines={r['url'] for r in index if r.get('kind')=='mag'}
        if magazines!={'/'+f.parent.as_posix()+'/' for f in Path('mag').glob('*/index.html')}:
            raise ValueError('Check magazine destinations')
        routes.update(magazines)
        changed.update(magazines|{'/mag/','/players/atlas/'})
    for url in routes:validate(url)
    xml=SITEMAP.read_text('utf8')
    locations=[e.text for e in ET.fromstring(xml).findall('{*}url/{*}loc')]
    if len(set(locations))!=len(locations):raise ValueError('Duplicate sitemap entry')
    pending=sorted(BASE+route for route in routes if BASE+route not in locations)
    for url in sorted(changed):
        pattern=r'(<loc>'+re.escape(BASE+url)+r'</loc>\s*<lastmod>)(\d{4}-\d\d-\d\d)(</lastmod>)'
        xml=re.sub(pattern,lambda m:m[1]+max(m[2],START)+m[3],xml)
    if pending:
        additions=''.join(f'<url><loc>{url}</loc><lastmod>{TODAY}</lastmod></url>\n' for url in pending)
        if xml.count('</urlset>')!=1:raise ValueError('Malformed sitemap')
        xml=xml.replace('</urlset>',additions+'</urlset>')
    if SITEMAP.read_text('utf8')!=xml:
        if check:raise ValueError('Sitemap needs an update: '+str(pending[:4]))
        SITEMAP.write_bytes(xml.encode('utf8'))
    print('Verified canonical routes:',len(routes),'new:',len(pending))

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--check',action='store_true')
    parser.add_argument('--videos',action='store_true')
    args=parser.parse_args()
    update(args.check,args.videos)
