"""Project the verified 30-day club window onto player schedules and subscriptions."""
from copy import deepcopy
from datetime import datetime, timedelta
from pathlib import Path
import json
import re

import contracts159
from korean126 import TEAMS
from matchday import read, TARGET
from player_results import save, PRIMARY, ATLAS
from update_leagues import KST, MAP, compact, retired_fixture, retired_cup
from overseas166 import SLUGS as OVERSEAS_CLUBS

COVERAGE = Path('players/coverage.json')
IDS = Path('_editorial/korean_ids.json')
COMPETITIONS = {
    '38':'오스트리아 분데스리가','40':'벨기에 프로리그','42':'챔피언스리그','46':'덴마크 수페르리가',
    '48':'EFL 챔피언십','54':'분데스리가','61':'프리메이라리가','64':'스코틀랜드 프리미어십',
    '69':'스위스 슈퍼리그','71':'튀르키예 쉬페르리그','73':'유로파리그','87':'라리가',
    '130':'MLS','132':'잉글랜드 FA컵','137':'스코틀랜드 FA컵','138':'스페인 국왕컵',
    '146':'독일 2부','151':'튀르키예 컵','187':'포르투갈 리그컵','208':'독일 3부',
    '489':'친선경기','9084':'프리미어리그 2'
}
OPPONENTS = {
    '9985':'스탕다르 리에주','4685':'카슴파샤','4681':'에위프스포르','1567':'산타 클라라',
    '7844':'비토리아 기마랑이스','1389162':'노팅엄 포리스트 U21','1796112':'번리 U21',
    '8296':'로트바이스 에센','9912':'아르미니아 빌레펠트','8284':'던디 FC','9938':'던디 유나이티드',
    '8467':'세인트 존스턴','8649':'로스 카운티','9780':'알베르카','10251':'히버니언',
    '9927':'마더웰','9800':'세인트 미렌','9777':'세르베트','8593':'아약스','7842':'에스토릴'
}


def verified(meta, now):
    """Never generate provider links from dates, aliases or a player's name."""
    blocked = set(meta.get('statuses159', {}))
    rows = {}
    for key, game in {**meta.get('extra', {}), **meta.get('clubGames', {})}.items():
        if not key.isdigit() or key in blocked or len(game) < 8 or game[5]:
            continue
        t, home, away, code, url, _, names, label = game[:8]
        if (not re.fullmatch(r'\d{4}-\d\d-\d\dT\d\d:\d\d', t or '')
            or not re.fullmatch(r'x[1-9]\d*', code) or retired_cup(code) or retired_cup(label)
            or not re.fullmatch(r'/matches/[A-Za-z0-9/-]+#'+key, url or '')
            or not home.isdigit() or not away.isdigit() or home == away or len(names) != 2
            or not all(isinstance(n,str) and n.strip() for n in [*names,label])):
            continue
        moment = datetime.fromisoformat(t).replace(tzinfo=KST)
        if now <= moment <= now + timedelta(days=30):
            rows[key] = game
    return rows


def schedule(player, state, rows, blocked, names, now, feed):
    tid = state.get('clubId')
    if not tid or state['status'] != 'active':
        return []
    until = state.get('until', '9999-12-31')
    since = state.get('since', '')
    relevant = {k:g for k,g in rows.items() if k not in blocked and tid in g[1:3] and since <= g[0][:10] <= until}
    matched = {}
    keep = []
    for f in player.get('fixtures', []):
        if retired_fixture(f) or any(f.get(x) for x in ('cancelled','postponed','abandoned','matchDateTbd','matchTimeTbd')):
            continue
        key = str(f.get('key') or '')
        at = datetime.fromisoformat(f['kickoff']).astimezone(KST)
        stamp = at.isoformat()[:16]
        if (key in blocked or not since <= stamp[:10] <= until or at < now - timedelta(hours=6)
                or feed.get(key,{}).get('state') == 'post'):
            continue
        if key and key in rows and key not in relevant:
            continue
        if key in relevant:
            g = relevant[key]
            if f.get('homeId') and [str(f['homeId']),str(f.get('awayId'))] != g[1:3]:
                raise ValueError('Fixture pair changed '+key)
            matched[key] = f
        elif not key:
            # Legacy editorial cards have no provider key. Require the same
            # club, exact KST kickoff and side, with a unique candidate.
            hits = [k for k,g in relevant.items() if g[0] == stamp and
                    f.get('venue') in ('중립', '홈' if g[1] == tid else '원정')]
            if len(hits) == 1:
                matched.setdefault(hits[0], f)
            else:
                keep.append(f)
        else:
            keep.append(f)
    for key,g in relevant.items():
        t, home, away, code, url, _, teams, league = g[:8]
        other = int(home == tid)
        opponent = g[1+other]
        match = dict(matched.get(key) or {})
        changed = bool(match) and match['kickoff'][:16] != t
        if not match or changed:
            match.update(lineup=None, broadcast=None, source='https://www.fotmob.com'+url,
                         checked=now.date().isoformat())
        match.setdefault('venue', '홈' if home == tid else '원정')
        match.setdefault('competition', COMPETITIONS.get(code[1:], league))
        match.setdefault('opponent', names.get(opponent) or TEAMS.get(teams[other], teams[other]))
        match.update(key=int(key), homeId=home, awayId=away, kickoff=t+':00+09:00')
        keep.append(match)
    return sorted(keep, key=lambda f:f['kickoff'])


def project(people, profiles, ids, feed, names, now):
    meta = feed['_meta']
    rows = verified(meta, now)
    blocked = set(meta.get('statuses159', {}))
    today = now.date().isoformat()
    for p in people:
        slug = p['id']
        pid, club, old_tid = ids.get(slug) or [slug, p['club'], str(p['team'])]
        profile = profiles.get(pid)
        if (club != p['club'] or slug not in ids and
                (not profile or str(profile['profile']['team']) != old_tid or profile['name'] != p['name'])):
            raise ValueError('Conflicting player profile '+slug)
        raw = meta.get('registrations',{}).get(pid)
        prior = p.get('registration', {})
        state = contracts159.resolve(pid, old_tid, raw, today, prior) if raw else prior
        if not state:
            raise ValueError('Missing registration '+pid)
        if state.get('until',today) < today:
            state = dict(status='pending', previousClubId=old_tid, label='소속팀 확인 중')
        tid = state.get('clubId')
        if tid and tid != old_tid:
            # Change the current registry only. Previous games keep their own
            # team IDs, dates, score lines and evidence in the archive.
            p['club'] = names.get(tid) or TEAMS.get(raw['name'],raw['name'])
            p['fixtures'] = []
            if slug in ids:
                ids[slug] = [pid,p['club'],tid]
            else:
                p['team'] = int(tid)
                profile.update(club=raw['name'], clubKo=p['club'], slug=MAP.get(tid) or OVERSEAS_CLUBS.get(tid))
                profile['profile'].update(team=int(tid), no=None)
        p['registration'] = state
        p['fixtures'] = schedule(p,state,rows,blocked,names,now,feed)
        if profile:
            profile['registration'] = state
            profile['profile'].pop('next', None)
            if p['fixtures']:
                first = p['fixtures'][0]
                if first.get('key'):
                    sides = [p['club'], first['opponent']]
                    if first.get('venue')=='원정':
                        sides.reverse()
                    profile['profile']['next'] = [first['kickoff'][:16], *sides, int(first['key'])]


def validate(people, profiles):
    for p in people:
        state=p['registration']
        if state['status'] != 'active':
            if (p['fixtures'] or state.get('clubId') or
                    profiles.get(p['id'],{}).get('profile',{}).get('next')):
                raise ValueError('Inactive registration still has fixtures '+p['id'])
            continue
        seen=set()
        for f in p['fixtures']:
            when=datetime.fromisoformat(f['kickoff'])
            key=str(f.get('key') or '')
            if (when.tzinfo is None or when.utcoffset()!=timedelta(hours=9)
                    or when in seen or key and key in seen
                    or f.get('homeId') and state['clubId'] not in (f['homeId'],f['awayId'])):
                raise ValueError('Conflicting fixture for '+p['id'])
            seen.add(when)
            if key:seen.add(key)


def run(now=None):
    now = now or datetime.now(KST)
    files = [PRIMARY, COVERAGE, ATLAS, IDS]
    before = [read(p) for p in files]
    primary, coverage, atlas, ids = deepcopy(before)
    feed = read(TARGET)
    people = primary['players'] + coverage['players']
    profiles = {p['id']:p for p in atlas['players'] if p.get('kr')}
    if set(profiles) != {p['id'] for p in coverage['players']} or set(ids) != {p['id'] for p in primary['players']}:
        raise ValueError('Incomplete player roster')
    names = {k:v[0] for k,v in read('teams/data41/subscriptions/index.json')['teams'].items()}
    names.update(OPPONENTS)
    for p in people:
        names[ids[p['id']][2] if p['id'] in ids else str(p['team'])] = p['club']
    project(people, profiles, ids, feed, names, now)
    validate(people, profiles)
    for path, doc, old in zip(files,[primary,coverage,atlas,ids],before):
        if doc == old:
            continue
        if path in (PRIMARY, ATLAS):
            save(path,doc,old)
        else:
            text = compact(doc) if path == COVERAGE else json.dumps(doc,ensure_ascii=False,indent=1)
            tmp = path.with_suffix('.tmp')
            tmp.write_text(text+'\n',encoding='utf8')
            tmp.replace(path)
    print('Player schedules',len(people),'active',sum(p['registration']['status']=='active' for p in people),
          'fixtures',sum(len(p['fixtures']) for p in people))


if __name__ == '__main__':
    run()
