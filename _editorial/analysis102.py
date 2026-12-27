"""Compact snapshots for the three analysis views. All timestamps are KST."""
from collections import defaultdict
from pathlib import Path
import json
import re
from records99 import read, write, compact, recent, final, seasons, TODAY, CLUBS

DATA = Path('teams/data41')
OUT = Path('records/analysis102')
LEAGUES = dict(zip('eng.1 esp.1 ger.1 ita.1 fra.1 kor.1 kor.2 usa.1'.split(),
                   '47 87 54 55 53 9080 9116 130'.split()))


def coach_log(old, team):
    coach = next((p[2] for p in team['roster'] if p[0] == 'coach' and p[2]), None)
    log = list(old)
    if coach and (not log or (team['day'] >= log[-1][0] and coach != log[-1][1])):
        log.append([team['day'], coach])
    return log


def players(squads, current, feed):
    names = {**CLUBS, **read('teams/cup-names.json')}
    core = read('players/overseas.json')['players']
    extra = [p for p in read('players/atlas/pool.json')['players'] if p.get('kr')]
    ids = {k: str(v[2]) for k, v in read('_editorial/korean_ids.json').items()}
    ids.update({str(p['id']): str(p['profile']['team']) for p in extra})
    careers = read(DATA/'season47/careers.json')
    past = read(DATA/'season47/form99.json')
    result = {}
    for p in core + extra:
        key = str(p['id'])
        team = ids.get(key)
        pid = careers.get(key, {}).get('id')
        if not pid or not team:
            continue
        hist = past.get(key, {})
        old = hist.get('games', []) if hist.get('id') == pid and hist.get('team') == team else []
        games = recent(p, old)
        # Match provider IDs across the translated five-game list and the archive.
        sources = {g['date']: g.get('source', '') for g in old}
        for g in games:
            g['opponent'] = names.get(g['opponent'], g['opponent'])
            mid = sources.get(g['date'], '').rsplit('/', 1)[-1]
            event = feed['events'].get(mid)
            if event and event[0][:10] == g['date'] and team in event[1:3] and not event[4]:
                other = event[2] if event[1] == team else event[1]
                if other in feed['teams']:
                    g['opponent'] = feed['teams'][other][0]
                g['competition'] = feed['leagues'].get(event[3], g['competition'])
        profile = p.get('profile') or {}
        starts = p.get('starts', profile.get('starts'))
        apps = starts + p['subs'] if type(starts) == type(p.get('subs')) == int else None
        stats = p.get('stats') or [apps, p.get('goals'), p.get('assists'), p.get('minutes')]
        item = dict(name=p['name'], club=p.get('clubKo') or p['club'], league=p['league'],
                    season=p['season'], day=p['checked'], games=games, stats=stats, starts=starts,
                    pos=p.get('pos') or profile.get('pos'))
        item['years'] = list(seasons(careers[key]['rows']))[:2]
        item['careerDay'] = careers[key]['day']
        slug, squad = squads.get(team, ('', {}))
        group = squad.get('roster', [])
        own = next((r for r in group if str(r[4]) == str(pid)), None)
        if own:
            item.update(slug=slug, squadDay=squad['day'],
                        peers=[[r[2], *r[5][:3], r is own] for r in group if r[0] == own[0]])
            if own[3]:
                item['out'] = [squad['day'], own[6] or '부상']
        for r in current.values():
            if r.get('state') == 'pre' and r['t'][:10] >= TODAY:
                for side, i, _, reason, *_ in r.get('out', []):
                    if str(i) == str(pid) and str([r['a'], r['b']][side]) in (team, slug):
                        item['out'] = [r['checked'][:10], reason]
        result[key] = item
    write(OUT/'players.json', compact(result)+'\n')


def collect(squads, current, feed):
    from lineups import season_clubs
    from overseas166 import SLUGS, OUT as overseas_path
    overseas = read(overseas_path) if overseas_path.is_file() else {}
    path = OUT/'clubs.json'
    prior = read(path) if path.exists() else {}
    clubs = json.JSONDecoder().raw_decode(Path('teams/roster30.js').read_text(encoding='utf8').split('window.ccClubs30=', 1)[1])[0]
    ids = {slug: tid for tid, (slug, _) in squads.items()}
    calendar = read(DATA/'season47/calendar.json')
    leagues = json.JSONDecoder().raw_decode(Path('pulse/state.js').read_text(encoding='utf8').split('window.ccSeason34=', 1)[1])[0]
    clubs = season_clubs(clubs, leagues)
    games = read('match/games.json')
    details = {}
    for f in sorted(Path('match').glob('*.*.json')):
        details.update(read(f))
    lineups = defaultdict(dict)
    meetings = {}
    def add(mid, t, sides, line, pair):
        if not line or len(line) != 2:
            return
        for i, (shape, xi) in enumerate(line):
            tid = ids.get(sides[i], sides[i])
            if (tid in squads or tid in SLUGS) and len(xi) == 11:
                lineups[tid][mid] = [t, pair[1-i], shape, [x[1] for x in xi]]
    for mid, d in details.items():
        if mid not in games:
            continue
        t, a, b, score = games[mid][:4]
        if len(score) == 2 and t[:10] <= TODAY and a in clubs and b in clubs:
            add(mid, t, [a, b], d.get('l'), [clubs[a]['name'], clubs[b]['name']])
        if d.get('h'):
            meetings[mid] = [[x, y] if home else [y, x] for date, home, x, y in d['h'] if date < t[:10]]
    history = {f.stem: read(f) for f in sorted(Path('pulse/history').glob('*.json'))}
    for mid, r in {**history, **current}.items():
        if not mid.isdigit():
            continue
        if final(r):
            add(mid, r['t'], [r['a'], r['b']], r.get('l'), r['names'])
        if r.get('h2h'):
            meetings[mid] = r['h2h']
    scheduled = defaultdict(list)
    for mid, (t, a, b, code, state, title, url, *_) in feed['events'].items():
        if state or t[:10] < TODAY or not url.startswith('/match/?') or len(t) != 16:
            continue
        for side, tid in enumerate((a, b)):
            if tid in squads or tid in SLUGS:
                h = meetings.get(mid, [])
                scheduled[tid].append([t, feed['leagues'].get(code, code), title, url,
                                       [[y, x] for x, y in h] if side else h])
    result = {}
    # These competitions have team results, but no full squad or coach feed.
    for tid, slug in SLUGS.items():
        c = clubs.get(slug, {})
        if c.get('team166') != tid or tid in squads:
            continue
        d = overseas.get(slug, {})
        if d.get('id') != tid:
            d = {}
        splits = [[], []]
        for game in d.get('leagueGames', []):
            splits[int(game['away'])].append([game['t'], *game['score']])
        lines = sorted(lineups[tid].values(), reverse=True)[:8]
        data = dict(slug=slug, day=d.get('day'), league=c['league'], season=d.get('season'),
                    updated=d.get('day'), splits=splits, schedule=sorted(scheduled[tid]),
                    shapes=[row[:3] for row in lines], xi=lines[0][3] if lines else [], coaches=[])
        if d:
            data.update(rank=[d['line'][i] for i in (0, 3, 8)], rankDay=d['day'],
                        points={row[1]: row[5] for row in d['nearby']})
        result[tid] = data
    for tid, (slug, squad) in squads.items():
        c = clubs.get(slug, {})
        code = LEAGUES.get(c.get('code'))
        league = calendar.get(code, {})
        splits = [[], []]
        for t, a, b, score, mid, *_ in league.get('games', []):
            if tid not in (str(a), str(b)) or str(mid) in league.get('interruptions', {}):
                continue
            if not re.fullmatch(r'\d+-\d+', score or '') or t[:10] > TODAY:
                continue
            side = int(str(b) == tid)
            goals = list(map(int, score.split('-')))
            splits[side].append([t, goals[side], goals[1-side]])
        lines = sorted(lineups[tid].values(), reverse=True)[:8]
        data = dict(slug=slug, day=squad['day'], league=c.get('league'), season=league.get('season'),
                    updated=league.get('day'), splits=splits, schedule=sorted(scheduled[tid]),
                    shapes=[row[:3] for row in lines], xi=lines[0][3] if lines else [],
                    coaches=coach_log(prior.get(tid, {}).get('coaches', []), squad))
        standings = leagues.get(c.get('code'), {})
        table = standings.get('table', {})
        if code in ('47', '87', '54', '55', '53') and len(table) == len(league.get('teams', {})) and slug in table:
            points = {ids[k]: row[2] for k, row in table.items() if k in ids}
            data.update(rank=table[slug][:3], points=points, rankDay=standings['day'])
            for event in data['schedule']:
                match_id = event[3].split('=')[-1]
                if match_id in feed['events']:
                    _, a, b, comp = feed['events'][match_id][:4]
                    if comp == code:
                        event.append(b if a == tid else a)
        result[tid] = data
    write(path, compact(result)+'\n')


def build():
    squads = {}
    for f in sorted(DATA.glob('*.json')):
        if f.name != 'domestic.json':
            for slug, d in read(f).items():
                if d.get('id') and d.get('roster'):
                    squads[str(d['id'])] = (slug, d)
    current = read('pulse/lineups.json')
    feed = read(DATA/'subscriptions/index.json')
    players(squads, current, feed)
    collect(squads, current, feed)


if __name__ == '__main__':
    build()
