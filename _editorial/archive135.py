"""Retain Korean players' club matches after they leave the five-match report.

The season ledger supplies verified fixture and team IDs, including former clubs.
The match centre contributes detailed stats; reviewed reports can correct them.
Never infer a missing appearance from a season total or a fixture list.
"""
import re
from datetime import date, datetime
from pathlib import Path
from urllib.parse import urlsplit

from matchday import clubids
from cups172 import reviewed as cup_sheets
from update_leagues import retired_cup
from records99 import TODAY, compact, final, read, write
from reports127 import ACTIVE, LABEL, competition, game_id, numbers, url, verified, history_href
from roundups132 import LEAGUES, NATIONAL, TEAM_NAMES
from season106 import CALENDAR, period

OUT = Path('records/archive135.json')
ROLES = (*ACTIVE, '벤치 미출전', '명단 제외')
LEAGUE = {**LEAGUES, 'Copa del Rey':'코파 델 레이', '잉글랜드 2부':'EFL 챔피언십',
          '오스트리아 1부':'오스트리아 분데스리가', '포르투갈 1부':'포르투갈 프리메이라리가',
          '스위스 1부':'스위스 슈퍼리그', '스코틀랜드 1부':'스코틀랜드 프리미어십',
          '챔피언스리그':'UEFA 챔피언스리그', '유로파리그':'UEFA 유로파리그',
          '콘퍼런스리그':'UEFA 콘퍼런스리그', '독일컵':'DFB 포칼',
          '벨기에 1부':'벨기에 프로리그', '튀르키예 1부':'튀르키예 쉬페르리그',
          '덴마크 1부':'덴마크 수페르리가', '세르비아 1부':'세르비아 수페르리가'}
NAMES = {**TEAM_NAMES, 'Union St.Gilloise':'위니옹 생질루아즈', '위니옹 SG':'위니옹 생질루아즈',
         'RAAL La Louvière':'라 루비에르', 'Silkeborg':'실케보르', 'Lincoln Red Imps FC':'링컨 레드 임프스',
         'Nordsjælland':'노르셸란', 'St.Truiden':'신트트라위던', 'Viborg':'비보르', 'Hartberg':'하르트베르크',
         'Falkirk':'폴커크', 'Alverca':'알베르카', 'Kocaelispor':'코자엘리스포르', 'Fatih Karagümrük':'파티흐 카라귐뤼크',
         'Dundee FC':'던디 FC', 'Beitar Jerusalem':'베이타르 예루살렘', 'FK Liepāja':'리에파야',
         'Toluca':'톨루카', 'FC Utrecht':'위트레흐트', 'Başakşehir':'바샥셰히르', 'Eyüpspor':'에위프스포르',
         'Gaziantep FK':'가지안테프', 'Göztepe':'괴즈테페', 'Cercle Brugge':'세르클러 브뤼허',
         'Zulte Waregem':'쥘터 바레험', 'Lyngby':'륑뷔', 'Luzern':'루체른', 'FC Zürich':'취리히',
         'Novi Pazar':'노비 파자르', 'Querétaro FC':'케레타로', 'Chivas':'치바스', 'Cruz Azul':'크루스 아술',
         'LD Alajuelense':'알라후엘렌세', 'Real España':'레알 에스파냐', 'PSG':'파리 생제르맹',
         'Estoril':'에스토릴', 'Marítimo':'마리티무', 'FC Twente':'트벤테', 'Royal Antwerp':'로열 앤트워프',
         'Lommel':'로멀', 'Erzurumspor FK':'에르주룸스포르', 'Çorum FK':'초룸', 'FK Kauno Žalgiris':'카우노 잘기리스',
         'Hradec Králové':'흐라데츠크랄로베', 'Antalyaspor':'안탈리아스포르', 'FCV Dender EH':'덴더르',
         'Malmö FF':'말뫼', 'Sigma Olomouc':'시그마 올로모우츠', 'OH Leuven':'OH 뢰번',
         'Brann':'브란', 'Dundee United':'던디 유나이티드', 'Livingston':'리빙스턴', 'Egnatia':'에그나티아',
         'Sundby BK':'순뷔', 'Rijeka':'리예카', 'Bohemian FC':'보헤미안', 'Sion':'시옹', 'Thun':'툰',
         'St. Gallen':'장크트갈렌', 'Aarau':'아라우', 'Winterthur':'빈터투어', 'Servette':'세르베트',
         'Radnički Niš':'라드니치키 니시', 'Čukarički':'추카리치키', 'Larne':'란', 'Partizan Beograd':'파르티잔',
         'Železničar Pančevo':'젤레즈니차르 판체보', 'Estrela da Amadora':'에스트렐라 아마도라',
         'Tondela':'톤델라', 'Santa Clara':'산타클라라', 'Austria Lustenau':'아우스트리아 루스테나우',
         'NAC Breda':'NAC 브레다', 'Telstar':'텔스타', 'Go Ahead Eagles':'고 어헤드 이글스',
         'Heracles':'헤라클레스', 'Sparta Rotterdam':'스파르타 로테르담', 'SC Heerenveen':'헤이렌베인',
         'SK Beveren':'베베런', 'Patro Eisden':'파트로 아이스던', 'KSC Lokeren':'로케런', 'Kortrijk':'코르트레이크',
         'St. Johnstone':'세인트 존스턴', 'Jablonec':'야블로네츠', 'Real Sociedad B':'레알 소시에다드 B',
         'Dunfermline Athletic':'던펌린 애슬레틱', 'Randers FC':'라네르스', 'AC Horsens':'호르센스',
         'Standard Liège':'스탕다르 리에주', 'FC Grenchen':'그렌헨', 'Young Boys':'영 보이스',
         'Regensdorf':'레겐스도르프', 'FC Stade Lausanne-Ouchy':'스타드 로잔 우시',
         'Mladost Lučani':'믈라도스트 루차니', 'FK Zemun':'제문', 'FK Spartak Subotica':'스파르타크 수보티차',
         'FK IMT Beograd':'IMT 베오그라드', 'Napredak':'나프레다크', 'FK Radnički 1923':'라드니치키 1923',
         'Sanjoanense':'상주아넨스', 'AVS Futebol SAD':'AVS', 'Kayserispor':'카이세리스포르',
         'Boluspor':'볼루스포르', 'TSV Havelse':'하벨제', 'Fortuna Köln':'포르투나 쾰른',
         'Ingolstadt':'잉골슈타트', 'Meppen':'메펜', 'Jahn Regensburg':'얀 레겐스부르크',
         'FC Tulsa':'털사', 'Los Angeles FC II':'LAFC 2', 'Leeds United U21':'리즈 유나이티드 U21',
         'Oxford Utd':'옥스퍼드 유나이티드'}


# Different reports use shortened club names. Keep the same labels as the
# calendar while grouping by the provider ID, never by translated names.
SHORT = {'미네소타 유나이티드':'미네소타','밴쿠버 화이트캡스':'밴쿠버','FC 댈러스':'댈러스',
         '레알 솔트레이크':'리얼 솔트레이크','휴스턴 다이너모':'휴스턴','PSV 에인트호번':'PSV',
         '마인츠':'마인츠 05','RB 라이프치히':'라이프치히','바이어 레버쿠젠':'레버쿠젠',
         '웨스트햄 유나이티드':'웨스트햄','에스트렐라 아마도라':'이스트렐라 아마도라','산타 클라라':'산타클라라',
         '세르클러 브뤼허':'세르클 브뤼헤','퀸스 파크 레인저스':'퀸즈 파크 레인저스',
         '웨스트 브로미치':'웨스트브로미치','볼턴':'볼턴 원더러스','세인트 존스톤':'세인트 존스턴',
         '취리히':'FC 취리히','나시오날':'CD 나시오날'}


def opponent_name(text):
    name=NAMES.get(text,text)
    return SHORT.get(name,name)


def numeric(mid):
    return bool(re.fullmatch('[1-9][0-9]{0,14}', str(mid)))


def evidence(link, mid):
    if not url(link):
        return None
    origin = urlsplit(link)
    if not origin.hostname or origin.username or origin.password:
        return None
    if origin.hostname in ('fotmob.com', 'www.fotmob.com'):
        ref = game_id({'source':link})
        if ref and ref != mid:
            return None
    return link


def cleaned(g):
    """Reject unconfirmed matches and broken identities before merging anything."""
    if retired_cup(g.get('competition')):return
    stamp, mid = g.get('date'), g.get('id')
    if not isinstance(stamp,str) or not (numeric(mid) or mid == stamp) or not numeric(g.get('team')):
        return
    if not re.fullmatch(r'20\d\d-\d\d-\d\d',stamp) or stamp > TODAY:
        return
    try:
        date.fromisoformat(stamp)
    except ValueError:
        return
    source = evidence(g.get('source'), mid)
    score = re.fullmatch(r'(\d{1,2})[–-](\d{1,2})',str(g.get('score')))
    if not source or not score or not all(g.get(k) for k in ('opponent','club','competition','season')):
        return
    if g.get('state','post')!='post' or g.get('complete') is False or g.get('fastSource'):
        return
    if g.get('national') or NATIONAL.search(g['competition']) or g['club'] in ('대한민국','South Korea','Korea Republic'):
        return
    if g.get('opponentId') and (not numeric(g['opponentId']) or g['opponentId']==g['team']):
        return
    label = LABEL.get(g.get('status'),g.get('status'))
    if label not in ROLES:
        return
    facts = dict(g.get('stats',g),status=label)
    if label not in ACTIVE and any(facts.get(k) for k in ('minutes','goals','assists')):
        return
    stats = numbers(facts,[])
    if stats.get('goals',0)+stats.get('assists',0)>int(score[1]):
        return
    kickoff = g.get('kickoff')
    if kickoff and not (kickoff.startswith(stamp+'T') and kickoff.endswith('+09:00')):
        return
    if kickoff:
        try:
            datetime.fromisoformat(kickoff)
        except ValueError:
            return
    comp = competition(g['competition'],g['team'])
    out = dict(id=str(mid),date=stamp,kickoff=kickoff,season=g['season'],club=g['club'],
               team=g['team'],opponentId=g.get('opponentId'),home=g.get('home'),
               opponent=opponent_name(g['opponent']),competition=LEAGUE.get(comp,comp),
               score='–'.join(score.groups()),status=label,stats=stats,source=source,
               statsSource=(evidence(g.get('statsSource'),mid) or source) if stats else None,
               articles=[a for a in g.get('articles',[]) if url(a.get('url'))])
    for field in ('summary','previous'):
        if g.get(field):
            out[field]=g[field]
    return out


def same_day(a,b):
    # Editorial reports without a feed ID can only join a uniquely identified
    # fixture. A matching date alone does not establish that identity.
    if not all(a[k]==b[k] for k in ('date','team','score')):return False
    for field in ('home','kickoff'):
        if a.get(field) is not None and b.get(field) is not None and a[field]!=b[field]:return False
    if a.get('opponentId') and b.get('opponentId'):
        return a['opponentId']==b['opponentId']
    return a['opponent']==b['opponent']


def combine(old,new):
    """Corrections supersede figures. An empty field is not a correction."""
    if old['team']!=new['team'] or (old.get('opponentId') and new.get('opponentId')
            and old['opponentId']!=new['opponentId']):
        raise ValueError('Mismatched club or opponent for '+new['id'])
    result = {**old,**{k:v for k,v in new.items() if v is not None}}
    if old['date']!=new['date']:
        result['kickoff']=new.get('kickoff')
    if new['status']=='출전' and old['status'] in ACTIVE:
        result['status']=old['status']
    if old['status'] in ACTIVE and new['status'] in ACTIVE:
        old_stats=old['stats'].copy()
        if old['score']!=new['score']:
            for k in ('goals','assists'):
                old_stats.pop(k,None)
        result['stats']=numbers({**old_stats,**new['stats'],'status':new['status']},[])
        if old.get('statsSource') and old_stats.keys()-new['stats'].keys():
            # A club article covering minutes and goals is not the source of
            # archived shot, pass or expected-goal figures.
            result['statsSource']=old['statsSource']
        if result['stats'].get('goals',0)+result['stats'].get('assists',0)>int(new['score'].split('–')[0]):
            result['stats']=new['stats']
    if new['status'] not in ACTIVE:
        result.update(stats={},statsSource=None)
    changed = any(old[k]!=result[k] for k in ('date','score','status')) or any(
        old['stats'].get(k)!=result['stats'].get(k) for k in ('minutes','goals','assists'))
    if changed:
        for k in ('summary','previous'):
            if not new.get(k):
                result.pop(k,None)
    if not changed:
        # A generic ledger URL should never erase a club statement or a
        # fixture-specific analysis after a player leaves the recent panel.
        generic='https://www.fotmob.com/match/'+new['id']
        for key in ('source','statsSource'):
            if not old.get(key) or not new.get(key):
                continue
            club_source=not urlsplit(old[key]).hostname.endswith('fotmob.com')
            if new[key]==generic or (club_source and urlsplit(new[key]).hostname.endswith('fotmob.com')):
                result[key]=old[key]
    articles={a['url']:a for a in old['articles']+new['articles']}
    result['articles']=sorted(articles.values(),key=lambda a:a['date'],reverse=True)
    aliases=set(old.get('aliases',[])+new.get('aliases',[]))
    if old['id']!=new['id']:
        aliases.add(old['id'])
    if aliases:
        result['aliases']=sorted(aliases-{result['id']})
    return result


def insert(rows, candidate):
    if not candidate:
        return
    key=candidate['id']
    if key not in rows:
        matches=[k for k,g in rows.items() if (not numeric(k) or not numeric(key)) and same_day(g,candidate)]
        if len(matches)==1:
            previous=matches[0]
            if numeric(previous):
                candidate={**candidate,'aliases':[key],'id':previous}
                key=previous
            else:
                rows[key]=rows.pop(previous)
    rows[key]=combine(rows[key],candidate) if key in rows else candidate


def from_ledger(mid,row,clubs):
    t,season,team,other,opponent,league,home,goals,against,role,mins,scored,assists,rating=row
    if not numeric(mid) or type(home)!=bool:
        return
    return cleaned(dict(id=mid,date=t[:10],kickoff=t+':00+09:00',season=season,
                        club=clubs.get(team),team=team,opponentId=other,opponent=opponent,
                        competition=league,home=home,score=f'{goals}–{against}',status=role,
                        minutes=mins,goals=scored,assists=assists,rating=rating,
                        source='https://www.fotmob.com/match/'+mid))


def from_feed(mid,r,person,clubs):
    if not numeric(mid) or not final(r) or r.get('source')!='FotMob':
        return
    path=r.get('u','')
    if not path.startswith('/matches/') or not path.endswith('#'+mid):
        return
    who=[w for w in r.get('kr',[]) if str(w[1])==person['pid'] and w[4].removeprefix('atlas/')==person['id']]
    if len(who)!=1 or who[0][0] not in (0,1):
        return
    side,_,_,_,_,role,*_=who[0]
    teams=clubids([r[k] for k in ('t','a','b','c')])
    team=teams[side]
    if team not in clubs:
        return
    stats=[s for s in r.get('stats',[]) if s[0]==side and str(s[1])==person['pid']]
    if len(stats)>1:
        return
    score=r['score'][::-1] if side else r['score']
    t=r['t']
    role=LABEL.get(role,role)
    annual=person['annual'] if team==person['team'] else team in CALENDAR
    return cleaned(dict(id=mid,date=t[:10],kickoff=t+':00+09:00',season=period(t,annual,team),
                        club=clubs[team],team=team,opponentId=teams[1-side],opponent=r['names'][1-side],
                        competition=r['league'],home=side==0,score='–'.join(map(str,score)),status=role,
                        stats=numbers({'status':role},stats[0] if stats else []),
                        source='https://www.fotmob.com'+path))


def fingerprint(g):
    return [g['score'],g['status'],*[g['stats'].get(k) for k in ('minutes','goals','assists','rating')]]


def enrich(player,ledger,prior,feed,roundup,registered=None,form=None):
    """Use current registration only for newly reviewed player reports."""
    slug=player['id']
    pid,team=registered or (ledger['id'],ledger['team'])
    if pid!=ledger['id'] or (prior and prior['pid']!=pid):
        raise ValueError('Changed player ID '+slug)
    if prior and (ledger['day']<prior['ledgerDay'] or player['checked']<prior['checked']):
        raise ValueError('Refusing stale season or profile '+slug)
    annual=ledger['annual'] if team==ledger['team'] else team in CALENDAR
    season=ledger['season'] if team==ledger['team'] else period(player['checked'],annual,team)
    person={k:player[k] for k in ('id','name','club','league','checked')}
    person.update(pid=pid,team=team,annual=annual,season=season,ledgerDay=ledger['day'])
    clubs={**ledger['clubs'],team:player['club']}
    saved={g['id']:g for g in (prior or {}).get('games',[])}
    rows={}
    for mid,r in ledger['games'].items():
        insert(rows,from_ledger(mid,r,clubs))
    for mid,r in feed.items():
        if not numeric(mid):
            continue
        detail=from_feed(mid,r,person,clubs)
        if detail and mid in rows:
            # Do not replace a corrected result with an older match snapshot.
            base=rows[mid]
            if any(base[k]!=detail[k] for k in ('team','opponentId','home','kickoff','score','status')):
                continue
            if any(base['stats'].get(k) not in (None,detail['stats'][k])
                   for k in ('minutes','goals','assists') if k in detail['stats']):
                continue
        insert(rows,detail)
    # The longer form feed can cross the edge of both rolling windows.
    if form and str(form['id'])==pid and str(form['team'])==team:
        for r in form['games']:
            mid=game_id(r)
            if mid and mid not in rows and mid not in saved:
                insert(rows,cleaned(dict(r,id=mid,team=team,club=player['club'],season=period(r['date'],annual,team))))
    # Monthly rollups include source links that have left the current report.
    # Their historical appearance counts must not override corrected results.
    for r in roundup:
        if r['player']!=slug:
            continue
        mid=r['match']
        base=rows.get(mid)
        if base:
            if base['date']!=r['date'] or base['score']!=r['score'] or base['status']!=r['status']:
                continue
            for field in ('opponent','competition','source'):
                if field=='source' and not evidence(r.get('source'),mid):
                    continue
                if field=='opponent' and re.search('[가-힣]',base[field]) and not re.search('[가-힣]',r[field]):
                    continue
                if field=='opponent':
                    base[field]=opponent_name(r[field])
                elif field=='competition':
                    base[field]=LEAGUE.get(r[field],r[field])
                else:
                    base[field]=r[field]
        elif r['club']==player['club'] and mid not in saved:
            insert(rows,cleaned(dict(r,id=mid,team=team,season=period(r['date'],annual,team))))
    reviewed=set()
    for r in player['games']:
        # A recent-games card may outlive a transfer. Match IDs survive it.
        base=rows.get(r['id']) or saved.get(r['id'])
        if base and base['team']!=team:
            item=cleaned(dict(r,club=base['club'],team=base['team'],season=base['season']))
        else:
            item=cleaned(dict(r,club=player['club'],team=team,season=period(r['date'],annual,team)))
        if not item:
            continue
        insert(rows,item)
        mid=item['id']
        reviewed.add(mid)
        if mid in rows and base and fingerprint(base)!=fingerprint(rows[mid]):
            # A corrected report may leave the latest five before the provider
            # updates its ledger. Do not restore that exact superseded version.
            rows[mid]['superseded']=fingerprint(base)
    for mid,item in rows.items():
        existing=saved.get(mid)
        if existing and existing.get('superseded'):
            if mid not in reviewed and existing['superseded']==fingerprint(item):
                continue
            existing.pop('superseded')
        insert(saved,item)
    # An official sheet also covers matches with no provider ID. If a numeric
    # ID arrives later, keep the date URL as an alias for the same fixture.
    for sheet,row in cup_sheets(pid,clubs,ledger['day']):
        day=sheet.time[:10]
        matches=[g for g in saved.values() if g['date']==day and g['team']==sheet.team]
        if len(matches)>1 or sheet.mid in saved and saved[sheet.mid] not in matches:
            raise ValueError('Ambiguous cup date '+day)
        base=matches[0] if matches else None
        if base and (base['score']!='–'.join(map(str,sheet.score)) or
                     (base.get('opponentId') or base['opponent']) not in (sheet.opponent_id,sheet.opponent) or
                     base.get('home') not in (None,sheet.home) or base['season']!=row[1] or
                     (base.get('kickoff') and base['kickoff'][:16]!=sheet.time) or
                     (numeric(sheet.mid) and numeric(base['id']) and sheet.mid!=base['id'])):
            raise ValueError('Conflicting cup match '+sheet.mid)
        item=cleaned(dict(id=sheet.mid,date=day,kickoff=sheet.time+':00+09:00',season=row[1],
                          team=sheet.team,club=clubs[sheet.team],opponentId=sheet.opponent_id,
                          opponent=sheet.opponent,competition=sheet.cup,home=sheet.home,
                          score='–'.join(map(str,sheet.score)),status=row[9],minutes=row[10],
                          goals=row[11],assists=row[12],source=sheet.source,summary=sheet.summary))
        if base and not numeric(sheet.mid) and numeric(base['id']) and item:
            item.update(id=base['id'],aliases=[sheet.mid])
        insert(saved,item)
    for mid,g in saved.items():
        g['href']='/records/matches/'+mid+'/' if numeric(mid) and (Path('records/matches')/mid/'index.html').is_file() else None
        if not g['href'] and mid in feed and verified(feed[mid],mid,slug,pid,g['team'],{**g,**g['stats']}) is not None:
            g['href']=history_href(feed[mid],mid)
    person['games']=sorted(saved.values(),key=lambda g:(g['date'],g['id']),reverse=True)
    return person


def build():
    old=read(OUT) if OUT.exists() else {'version':1,'players':[]}
    if old['version']!=1:
        raise ValueError('Unknown archive version')
    players={p['id']:p for p in old['players']}
    ledger=read('teams/data41/season47/ledger106.json')
    current=read('pulse/lineups.json')
    feed={path.stem:read(path) for path in Path('pulse/history').glob('[0-9]*.json')}
    feed.update(current)
    appearances=read('records/roundups/appearances.json')
    forms=read('teams/data41/season47/form99.json')
    registered={k:(str(pid),str(team)) for k,(pid,_,team) in read('_editorial/korean_ids.json').items()}
    registered.update({p['id']:(p['id'],str(p['profile']['team'])) for p in read('players/atlas/pool.json')['players'] if p.get('kr')})
    for p in read('records/reports127.json')['players']:
        key=p['id']
        players[key]=enrich(p,ledger[key],players.get(key),feed,appearances.get(key,[]),registered[key],forms.get(key))
    result={'version':1,'players':list(players.values())}
    write(OUT,compact(result)+'\n')
    return result


if __name__=='__main__':
    archive=build()
    print('Players:',len(archive['players']),'fixtures:',sum(len(p['games']) for p in archive['players']))
