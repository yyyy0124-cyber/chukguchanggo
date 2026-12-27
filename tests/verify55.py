"""Check the public entry pages from a complete checkout before publication."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit, unquote
import sys, json, subprocess

root=Path(__file__).resolve().parents[1]
pages=['/','/news/','/players/korean/','/live/','/tools/','/my/','/404.html']
def path_for(url):
    return (root/unquote(url).lstrip('/')).resolve()

class Links(HTMLParser):
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='link' and a.get('rel')!='stylesheet':return
        if tag not in ('a','script','link'):return
        link=a.get('src' if tag=='script' else 'href','').strip()
        if not link or link.startswith(('#','mailto:','tel:')):return
        target=urlsplit(urljoin('https://chukguchanggo.com'+self.page,link))
        if target.netloc!='chukguchanggo.com':return
        path=path_for(target.path)
        if not path.is_relative_to(root):raise ValueError(link)
        if path.is_dir():path=path/'index.html'
        if not path.is_file() and not (not path.suffix and path.with_suffix('.html').is_file()):
            self.broken.add((self.page,target.path))

def check_links():
    html=Links()
    html.broken=set()
    for url in pages:
        html.page=url
        path=path_for(url)
        html.feed((path/'index.html' if path.is_dir() else path).read_text(encoding='utf8'))
        html.close()
        html.reset()
    return sorted(html.broken)

def check_data():
    def read(key):return json.loads((root/(key+'.json')).read_text(encoding='utf8'))
    roster=read('players/overseas')['players']+[p for p in read('players/atlas/pool')['players'] if p.get('kr')]
    assert len(roster)>=32 and len({p['id'] for p in roster})==len(roster)
    assert all(p['name'] and p['checked'] for p in roster)
    calendar=read('teams/data41/season47/calendar')
    assert all(calendar[k]['games'] and calendar[k]['day'] for k in '47 87 54 55 53 9080 9116 42 73 130 223'.split())
    data=read('pulse/lineups')
    games=[g for k,g in data.items() if k.isdigit()]
    assert data['_meta']['form'] and games and all(g['state'] in ('pre','in','post') and g['t'] and isinstance(g['score'],list) for g in games)
    articles=read('news/feed34')
    assert articles and all(row[2] and row[3] for row in articles)
    assert any(a['kind']=='brief' and a['url'] for a in read('discovery-index') if a.get('kind')=='brief')
    print(len(roster),'players,',len(calendar),'competitions,',len(games),'games')

if __name__=='__main__':
    subprocess.run(['node','--check','features94.js'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/collect94.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/content94.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/expansion104.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/record_book99.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/season_data106.py'],cwd=root,check=True)
    subprocess.run([sys.executable,"-B","tests/frame69.py"],cwd=root,check=True)
    check_data()
    errors=check_links()
    if errors:sys.exit('Missing links: '+str(errors))
    for file in 'pulse/match-picks pulse/today144 pulse/day pulse/live pulse/centre pulse/alerts93 pulse/notify93 pulse/focus93 season47 players/atlas/atlas teams/club tools/studio/tools match/view players/atlas/profile front-stories pulse/fan51 home59 edition26 player-photos/desk data55 quality-preview home-runtime-0 home-proposal homepage insights/desk news/feed34 players/fixtures players/overseas pulse/health56 pulse/lineups site-frame my-home recent news/match28 sw'.split():
        subprocess.run(['node','--check',file+'.js'],cwd=root,check=True)
    subprocess.run(['node','--test',*sorted(root.glob('tests/*.test.cjs'))],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','_editorial/matchday_test.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','_editorial/collector134_test.py'],cwd=root,check=True)
    subprocess.run(['node','_editorial/profile133.cjs','--check'],cwd=root,check=True)
    subprocess.run(['node','_editorial/consistency133.cjs'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','scripts/home101.py','--check'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','_editorial/coverage101_test.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','_editorial/player_results_test.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','_editorial/reports127_test.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','_editorial/details157_test.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','_editorial/archive135_test.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','_editorial/club_calendar_test.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','_editorial/mls158_test.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/audit56.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/mobile55.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/usage57.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/tools123.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/insights95.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/first100.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/roundups132.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/type132.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/stability132.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/speed59.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/recovery60.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/personal61.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/personal153.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/search62.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/finder105.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/season106.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/broadcast107.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/broadcast126.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/broadcast152.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/reports127.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/alerts128.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/alerts152.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/atlas75.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/channel78.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/touch63.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/routes64.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/menu65.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/return66.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/fresh67.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/spoiler.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/mobile68.py'],cwd=root,check=True)
    subprocess.run([sys.executable,"-B","tests/layout69.py"],cwd=root,check=True)
    subprocess.run([sys.executable,"-B","tests/clubs71.py"],cwd=root,check=True)
    subprocess.run([sys.executable,"-B","tests/design91.py"],cwd=root,check=True)
    subprocess.run([sys.executable,"-B","tests/centre92.py"],cwd=root,check=True)
    subprocess.run([sys.executable,"-B","tests/overnight151.py"],cwd=root,check=True)
    subprocess.run([sys.executable,"-B","tests/navigation152.py"],cwd=root,check=True)
    subprocess.run([sys.executable,"-B","tests/home153.py"],cwd=root,check=True)
    subprocess.run([sys.executable,"-B","tests/mobile101.py"],cwd=root,check=True)
    subprocess.run([sys.executable,"-B","tests/focus93.py"],cwd=root,check=True)
    subprocess.run([sys.executable,"-B","tests/tracking97.py"],cwd=root,check=True)
    subprocess.run([sys.executable,"-B","tests/insights102.py"],cwd=root,check=True)
    subprocess.run([sys.executable,"-B","tests/content131.py"],cwd=root,check=True)
    subprocess.run([sys.executable,"-B","tests/centres103.py"],cwd=root,check=True)
    subprocess.run([sys.executable,"-B","tests/return108.py"],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/fold129.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/search130.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/home129.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/archive155.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/profile133.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/fixtures133.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/alarms133.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/delivery134.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/delivery146.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/agenda145.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/match_picks145.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/history135.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/ledger156.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/watch136.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/search137.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/menu138.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/record138.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/video138.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/korea138.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/compare139.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/club139.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/video140.py'],cwd=root,check=True)
    subprocess.run([sys.executable,'-B','tests/content140.py'],cwd=root,check=True)
