"""Generate the display files from confirmed history. Do not fetch from the browser's recent feed."""
import re
from collections import defaultdict
from pathlib import Path

from records99 import compact, read, write
from reports127 import ACTIVE, previous


def game_keys(game):
    return {game['id'], *game.get('aliases', [])}


def season_row(g):
    stats=g.get('stats') or {}
    played=g['status'] in ACTIVE
    role='벤치' if g['status']=='벤치 미출전' else g['status']
    goals=list(map(int,re.split('[–-]',g['score'])))
    # An unknown opponent ID cannot join all the other unnumbered opponents.
    opponent=g.get('opponentId') or 'name:'+g['opponent']
    time=g.get('kickoff') or g['date']
    return [time[:16],g['season'],g['team'],opponent,g['opponent'],g['competition'],g.get('home'),
            *goals,role,*[stats.get(k) if played else 0 for k in ('minutes','goals','assists')],
            stats.get('rating') if played else None]


def for_player(person, matches):
    games=sorted(person['games'],key=lambda g:(g['date'],g['id']),reverse=True)
    items=[]
    for i,g in enumerate(games):
        # Compare against earlier appearances only, even after a transfer.
        row=dict(g)
        prior=[r for r in games[i+1:] if r['date']<g['date'] and r['season']==g['season'] and r['team']==g['team']]
        if g['status'] in ACTIVE:row['previous']=previous(prior)
        if matches.get(g['id'],[''])[0][:10]==g['date']:
            row['href']='/records/matches/'+g['id']+'/'
        else:
            row.pop('href',None)
        items.append(row)
    return dict(version=1,id=person['id'],name=person['name'],club=person['club'],games=items)


def build(history):
    matches=read('records/archive.json')
    ledger=read('teams/data41/season47/ledger106.json')
    teams=read('records/analysis102/clubs.json')
    meta=read('records/links103.json')
    article_ids={(str(r[4]),r[6][:10]) for r in meta['articles'] if r[4] and r[6]}
    articles=defaultdict(list)
    # Compact, verified player fixtures for connecting headlines to the right match.
    news=[]
    dates=sorted({g['date'] for p in history['players'] for g in p['games']},reverse=True)
    recent=set(dates[:25])
    calendar={}
    ids=set()
    for p in history['players']:
        pid=p['id']
        if not re.fullmatch(r'[a-z0-9-]+',pid) or pid in calendar:raise ValueError('Invalid player key')
        view=for_player(p,matches)
        if len({g['id'] for g in view['games']})!=len(view['games']):raise ValueError('Duplicate fixture '+pid)
        write(Path('records/players')/pid/'games135.json',compact(view)+'\n')
        known=ledger.get(pid,{})
        if known and str(known['id'])!=str(p['pid']):raise ValueError('Profile mismatch '+pid)
        # Keep the season supplement small. Retain the original match ledger as
        # the fallback when this file is absent or from an earlier deployment.
        linked={}
        extra={}
        clubs={}
        for g in view['games']:
            mid=g['id']
            if not re.fullmatch(r'\d{1,15}|\d{4}-\d\d-\d\d',mid):raise ValueError('Invalid match ID')
            if g['status'] in ACTIVE:
                ids.update((pid,alias) for alias in game_keys(g))
            if (g['date'] in recent and mid.isdigit() and g.get('kickoff') and g.get('club')
                    and g.get('opponent') and g.get('score')):
                news.append([pid,mid,g['kickoff'][:16],g['club'],g['opponent'],g['score'],
                             meta['teams'].get(str(g.get('team'))),bool(g.get('href')),
                             g['stats'].get('goals'),g['stats'].get('assists')])
            if (mid,g['date']) in article_ids:
                articles[mid].append([pid,g['date']])
            if g.get('club'):clubs[g['team']]=g['club']
            linked[mid]=g['date']
            source=known.get('games',{}).get(mid)
            row=season_row(g)
            if not source or row[1:3]!=source[1:3] or row[7:]!=source[7:]:
                extra[mid]=row
        calendar[pid]=dict(pid=p['pid'],dates=linked,extra=extra,clubs=clubs)
    meta['analysis135']=dict(articles)
    meta['news157']=news
    write('records/links103.json',compact(meta)+'\n')
    coaches={tid:c['coaches'] for tid,c in teams.items() if len(c.get('coaches',[]))>=2}
    write('records/season135.json',compact(dict(version=1,players=calendar,coaches=coaches))+'\n')
    return ids


def check(before,after):
    """A rolling five-match feed must never erase a previous season or a durable link."""
    def pairs(data):
        result=set()
        for p in data['players']:
            for g in p['games']:
                result.update((p['id'],mid) for mid in game_keys(g))
        return result
    if not after['players'] or not pairs(before)<=pairs(after):
        raise ValueError('Incomplete player match history')
    for p in after['players']:
        published=read(Path('records/players')/p['id']/'games135.json')
        if published['id']!=p['id'] or pairs({'players':[published]})!=pairs({'players':[p]}):
            raise ValueError('Analysis links missing for '+p['id'])
