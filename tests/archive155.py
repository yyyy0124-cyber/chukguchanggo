"""Check actual article destinations and offline match recovery, independently of the live feed."""
from html import unescape
import json, os, re, shutil
from urllib.parse import parse_qs, urlsplit
from playwright.sync_api import sync_playwright
from verify55 import root, path_for

def read(name):
    return json.loads((root/name).read_bytes())

history={f.stem:read(f) for f in (root/'pulse/history').glob('[0-9]*.json')}
for key,r in history.items():
    assert r['state']=='post' and r['source']=='FotMob' and r['u'].endswith('#'+key),key
    assert len(r['score'])==2 and all(type(n)==int and 0<=n<100 for n in r['score']),key
    assert all(isinstance(r[field],list) for field in ('stats','events','out','kr')),key
    if r.get('l'):
        assert len(r['l'])==2 and all(len(side[1])==11 for side in r['l']),key

games=read('match/games.json')
feed=read('pulse/lineups.json')
book=read('records/archive.json')
articles=links=0
for story in read('discovery-index.json'):
    if story.get('kind')!='brief':continue
    articles+=1
    html=(path_for(story['url'])/'index.html').read_text(encoding='utf8')
    ids=set()
    for url in re.findall(r'href="(/match/\?[^"]+)"',html):
        query=parse_qs(urlsplit(unescape(url)).query)
        field=next((name for name in ('day','game') if name in query),None)
        if not field:continue
        key=query[field][0]
        assert key.isdigit(),url
        ids.add(key)
        links+=1
        r=feed.get(key) or history.get(key)
        g=games.get(key) if field=='game' else None
        calendar=feed['_meta'].get('clubGames',{}).get(key)
        page=root/'records/matches'/key/'index.html'
        assert r or g or calendar or (key in book and page.is_file()),(story['url'],url)
        if key in history and history[key].get('complete') and not history[key].get('fastSource'):
            assert key in book and book[key][0]==history[key]['t'],url
        if key in book:assert page.is_file(),url
        if str(story.get('matchId'))==key:
            kickoff=r['t'] if r else (g or calendar or book[key])[0]
            assert kickoff==story['kickoff'],(url,kickoff)
        if story.get('score') and (str(story.get('matchId'))==key or not story.get('matchId') and story.get('type')!='weekly'):
            score=r['score'] if r else g[3] if g else []
            if score:assert list(map(int,re.findall(r'\d+',story['score'])))==score,(url,score)
    if story.get('matchId'):assert str(story['matchId']) in ids,story['url']
print(articles,'reports,',links,'match links,',len(history),'saved games checked',flush=True)

key='5887712'
saved=history[key]
requests=[]
errors=[]
def serve(route):
    u=urlsplit(route.request.url)
    if u.path.endswith('/pulse/history/'+key+'.json'):
        requests.append(u.netloc)
        if u.netloc=='cc.test':
            if mode=='wrong':return route.fulfill(json=dict(saved,u='/matches/other#123'))
            if mode=='broken':return route.fulfill(json=dict(saved,l=[None,None]))
            if mode=='missing':return route.fulfill(status=404,body='')
        elif u.netloc=='raw.githubusercontent.com' and mode=='wrong':
            return route.fulfill(json=saved)
    if u.netloc!='cc.test':return route.abort()
    if u.path=='/pulse/lineups.json':return route.fulfill(json={'_meta':{'form':{},'extra':{}}})
    f=path_for(u.path)
    if f.is_dir():f=f/'index.html'
    if f.is_relative_to(root) and f.is_file():return route.fulfill(path=f)
    return route.fulfill(status=404,body='')

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN') or shutil.which('google-chrome'))
    for mode in ('local','wrong','broken','missing'):
        requests.clear()
        p=b.new_page(timezone_id='Asia/Seoul',service_workers='block')
        p.route('**/*',serve)
        p.set_default_timeout(8000)
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.clock.set_fixed_time('2026-12-27T09:45:00+09:00')
        param='game' if mode=='wrong' else 'day'
        p.goto('https://cc.test/match/?'+param+'='+key)
        if mode in ('local','wrong'):
            p.locator('#lineup37 .board36').wait_for()
            p.locator('#report38').wait_for()
            p.evaluate('async()=>await ccLineups.refresh()')
            assert '3 – 4' in p.locator('.duo33').inner_text()
            assert '66′' in p.locator('#report38').inner_text()
            row=p.evaluate('id=>ccLineups.records()[id]',key)
            for field in ('l','stats','events'):assert row[field]==saved[field],field
        else:
            p.locator('a[href="/records/matches/'+key+'/"]').first.wait_for()
            assert p.get_by_text('다시 시도',exact=True).count()==1
            assert not p.locator('.hero33').count()
        assert requests==(['cc.test'] if mode=='local' else ['cc.test','raw.githubusercontent.com']),(mode,requests)
        p.close()
    b.close()
assert not errors,errors
print('Local archive, backup, incorrect fixture, broken XI, refresh and record links passed')
