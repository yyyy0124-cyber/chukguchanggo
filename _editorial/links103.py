"""Refresh entity links and keep the final published table from each season."""
from pathlib import Path
import json
from records99 import compact, read, write


def build():
    def js(path,key):
        return json.JSONDecoder().raw_decode(Path(path).read_text(encoding='utf8').split(key,1)[1])[0]

    clubs=js('teams/roster30.js','window.ccClubs30=')
    players={p['id']:p['name'] for p in read('players/overseas.json')['players']}
    players.update({'atlas/'+str(p['id']):p['name'] for p in read('players/atlas/pool.json')['players']})
    entities=dict(players=players,clubs={slug:[c['name'],c.get('short') or c['name']] for slug,c in clubs.items()})
    entities['teams']={tid:slug for tid,(_,slug) in read('teams/data41/subscriptions/index.json')['teams'].items() if slug in clubs}
    articles=[]
    for s in read('discovery-index.json'):
        if s.get('kind')!='brief' or not s.get('url','').startswith('/news/'):
            continue
        articles.append([s['url'],s['title'],s.get('teamIds',[]),s.get('date','')])
    entities['articles']=sorted(articles,key=lambda r:r[3],reverse=True)[:120]
    write('records/links103.json',compact(entities)+'\n')

    history=Path('records/seasons103.json')
    saved=read(history) if history.exists() else {}
    season=read('teams/data41/season47/calendar.json')
    tables=js('pulse/state.js','window.ccSeason34=')
    for league,code in zip('eng.1 esp.1 ger.1 ita.1 fra.1 kor.1 kor.2'.split(),'47 87 54 55 53 9080 9116'.split()):
        d=season.get(code)
        state=tables.get(league)
        if not d or not state or not d['games'] or not all(g[3] for g in d['games']):
            continue
        rows=sorted(state['table'].items(),key=lambda item:item[1][0])
        if len(rows)!=len(d['teams']) or sum(row[1] for _,row in rows)!=len(d['games'])*2:
            continue
        result=[[clubs[slug]['name'],*row[:4]] for slug,row in rows if slug in clubs]
        if len(rows)==len(result):
            saved.setdefault(code,{})[d['season']]=result
    write(history,compact(saved)+'\n')


if __name__=='__main__':
    build()
