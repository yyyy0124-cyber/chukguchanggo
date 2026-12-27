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
    # Older posts use club slugs, newer cup reports can contain numeric IDs.
    # The browser matches these identifiers against the same player & club catalogue.
    korean=read('_editorial/korean_ids.json')
    player_ids={str(v[0]):slug for slug,v in korean.items() if slug in players}
    player_ids.update({slug[6:]:slug for slug in players if slug.startswith('atlas/')})
    def club(k):
        return entities['teams'].get(str(k),str(k))
    entities['squads']={slug:club(v[2]) for slug,v in korean.items()
                        if slug in players and len(v)>2 and club(v[2]) in clubs}
    entities['squads'].update({'atlas/'+str(p['id']):p['slug'] for p in read('players/atlas/pool.json')['players']
                               if p.get('slug') in clubs})
    articles=[]
    # The oldest reports predate fixture IDs. Bind only verified matches.
    legacy={'/news/2026-12-17/':('1000025096','2026-12-17T05:00',['atletico'])}
    for s in read('discovery-index.json'):
        url=s.get('url','')
        if s.get('kind') not in ('brief','mag') or not url.startswith(('/news/','/mag/')):
            continue
        match,kickoff,teams=legacy.get(url,(str(s.get('matchId') or ''),s.get('kickoff',''),s.get('teamIds',[])))
        tags=list(dict.fromkeys(club(k) for k in teams if club(k) in clubs))
        text=' '.join(s.get(k) or '' for k in ('title','desc','short'))
        people=[slug for slug,label in players.items() if label and label in text]
        people.extend(player_ids[str(k)] for k in s.get('playerIds',[]) if str(k) in player_ids)
        articles.append([url,s['title'],tags,s.get('date',''),match,list(dict.fromkeys(people)),kickoff,s.get('type','')])
    entities['articles']=sorted(articles,key=lambda r:r[3],reverse=True)
    write('records/links103.json',compact(entities)+'\n')

    history=Path('records/seasons103.json')
    saved=read(history) if history.exists() else {}
    season=read('teams/data41/season47/calendar.json')
    tables=js('pulse/state.js','window.ccSeason34=')
    from lineups import season_clubs
    clubs=season_clubs(clubs,tables)
    for league,code in zip('eng.1 esp.1 ger.1 ita.1 fra.1 kor.1 kor.2'.split(),'47 87 54 55 53 9080 9116'.split()):
        d=season.get(code)
        state=tables.get(league)
        if not d or not state or not d['games'] or not all(g[3] for g in d['games']):
            continue
        if state.get('season',d['season'])!=d['season']:continue
        if state.get('members') and {str(v[0]) for v in state['members'].values()}!=set(d['teams']):continue
        rows=sorted(state['table'].items(),key=lambda item:item[1][0])
        if len(rows)!=len(d['teams']) or sum(row[1] for _,row in rows)!=len(d['games'])*2:
            continue
        result=[[clubs[slug]['name'],*row[:4]] for slug,row in rows if slug in clubs]
        if len(rows)==len(result):
            saved.setdefault(code,{})[d['season']]=result
    write(history,compact(saved)+'\n')


if __name__=='__main__':
    build()
