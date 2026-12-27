"""Validate a generated batch before staging. A rejected batch leaves main intact."""
import json, subprocess, sys
from datetime import datetime, timezone, timedelta
from pathlib import Path

def require(ok,reason):
    if not ok:raise ValueError(reason)

def matches(old,new,now):
    games={k:r for k,r in new.items() if k.isdigit()}
    require(games and new.get('_meta',{}).get('discovered'),'Empty match feed')
    seen=set()
    for mid,r in games.items():
        stamp=datetime.fromisoformat(r['t']+':00+09:00')
        key=(stamp,r['a'],r['b'])
        require(r['a'] and r['b'] and r['a']!=r['b'] and key not in seen,'Bad fixture or duplicate')
        seen.add(key)
        if r['state']=='post' and r.get('complete'):
            pts=r['score']
            require(isinstance(pts,list) and len(pts)==2 and all(type(n)==int and 0<=n<100 for n in pts),'Invalid final score')
    for mid,r in old.items():
        if not mid.isdigit():continue
        stamp=datetime.fromisoformat(r['t']+':00+09:00')
        if now-timedelta(hours=4)<stamp<now+timedelta(minutes=15) and r['state']=='in':
            require(mid in games,'Active fixture disappeared')
        cur=games.get(mid)
        if cur and r.get('complete') and r['state']=='post' and r['t']==cur['t']:
            require(cur['state']=='post' and cur.get('complete'),'Confirmed result reverted')

def check(group,load):
    if group=='matches':
        matches(*load('pulse/lineups.json'),datetime.now(timezone.utc))
        for file in ('players/overseas.json','players/atlas/pool.json'):
            old,new=load(file)
            require(new['players'] and len(new['players'])>=.8*len(old['players']),'Player count fell sharply')
    elif group=='calendar':
        import season161 as seasons
        old,new=load('teams/data41/season47/calendar.json')
        require(new and old.keys()<=new.keys(),'Missing competition')
        seasons.moves(old,new)
        require(new['9080']['season']==new['9116']['season'],'K League calendars out of sync')
        for code,league in new.items():
            prior=old.get(code,{})
            seasons.validate_change(code,prior,league)
            if prior and prior['season']!=league['season']:
                from update_leagues import CODES
                name=seasons.archive_name(code,prior['season'])
                saved=json.loads((seasons.ARCHIVE/(name+'.json')).read_bytes())
                directory=json.loads((seasons.ARCHIVE/'index.json').read_bytes())
                require(saved['calendar']==prior and directory.get(name)==[g[4] for g in prior['games']],'Missing previous season')
                board=json.loads((seasons.ROOT/'leaders.json').read_bytes())[code]
                key=next((k for k,v in CODES.items() if str(v)==code),None)
                table=seasons.state()[key] if key else json.loads(seasons.CUPS.read_bytes())[code]
                require(table['season']==board['season']==league['season'],'Standings and schedule out of sync')
                teams={r[0] for r in table['members'].values()} if key else set(table['teams'])
                require(teams==set(league['teams']),'Incorrect promoted teams')
    elif group=='news':
        old,new=load('news/wire.json')
        require(new['at']>=old['at'] and new['rows'] and new['sources'],'Stale or empty news')
        for key,source in new['sources'].items():
            previous=old.get('sources',{}).get(key,{})
            require((source.get('lastOK') or 0)>=(previous.get('lastOK') or 0),'Older news source: '+key)
    elif group=='records':
        from routes135 import check as check_history
        check_history(*load('records/archive135.json'))
        old,new=load('records/archive.json')
        require(new and old.keys()<=new.keys(),'Lost match records')
        index=json.loads(Path('records/lookup104.json').read_text(encoding='utf8'))
        answers=json.loads(Path('records/finder105.json').read_text(encoding='utf8'))
        for section,source in [('players','players'),('clubs','teams'),('duels','duels')]:
            require(set(answers[section])==set(index[source]),'Incomplete search index')
        require(answers['matches'] and set(answers['matches'])<=new.keys(),'Missing archive links')
        for group,key in [('schedule','teams'),('appearances','players'),('duels','duels')]:
            require(index[key] and all((Path('records')/group/k/'index.html').is_file() for k in index[key]),'Incomplete record pages')
    else:raise ValueError('Unknown batch')

def load(file):
    old=subprocess.check_output(['git','-c','safe.directory='+Path.cwd().as_posix(),'show','HEAD:'+file])
    return json.loads(old),json.loads(Path(file).read_bytes())

if __name__=='__main__':check(sys.argv[1],load)
