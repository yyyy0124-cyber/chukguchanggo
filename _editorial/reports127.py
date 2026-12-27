"""Per-player reports for the latest five completed fixtures, generated with the record book."""
from datetime import date
from decimal import Decimal, ROUND_HALF_UP
import math
from pathlib import Path
import re
from urllib.parse import urlsplit

from korean126 import LEAGUES, TEAMS
from matchday import clubids
from records99 import CLUBS, TODAY, compact, final, read, write

OUT = Path('records/reports127.json')
ACTIVE = ('선발', '교체', '출전')
LABEL = {'교체 출전':'교체', '벤치':'벤치 미출전', '교체 미출전':'벤치 미출전'}
TOURNAMENTS = {
    **LEAGUES, '146':'독일 2부', '54':'분데스리가', '61':'포르투갈 프리메이라리가',
    '71':'튀르키예 쉬페르리그', '208':'독일 3부', '9084':'프리미어리그 2',
    'Championship':'EFL 챔피언십', 'Premiership':'스코틀랜드 프리미어십',
    'Conference League':'UEFA 콘퍼런스리그', 'Champions League':'UEFA 챔피언스리그',
    'Europa League':'UEFA 유로파리그', 'LaLiga':'라리가', 'Superligaen':'덴마크 수페르리가',
    'Major League Soccer':'MLS', 'Super League':'스위스 슈퍼리그', 'Super Liga':'세르비아 수페르리가'
}
METRICS = ('minutes', 'goals', 'assists', 'rating', 'shots', 'onTarget', 'xg',
           'passPct', 'completed', 'passes', 'touches', 'boxTouches', 'chances',
           'defensiveActions','tackles','interceptions','clearances','recoveries')


def competition(label, team):
    if str(label) in ('54','Bundesliga') and team=='10011':return '오스트리아 분데스리가'
    return TOURNAMENTS.get(str(label),str(label or ''))


def url(value):
    if not isinstance(value,str) or not re.fullmatch(r'https://[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/[^\s\\]+',value):return None
    return value


def game_id(g):
    key=str(g.get('key',''))
    if re.fullmatch(r'\d{1,15}', key):return key
    link=url(g.get('source'))
    if link:
        match=re.fullmatch(r'https://(?:www\.)?fotmob\.com/(?:match/|matches/[^#]+#)(\d{1,15})',link)
        if match:return match[1]


def mean(data):
    return float((sum(Decimal(str(v)) for v in data)/len(data)).quantize(Decimal('0.01'),rounding=ROUND_HALF_UP))


def value(n, limit=999):
    return type(n) in (int,float) and math.isfinite(n) and 0<=n<=limit


def season(p):
    """Regular-season counts are not reconstructible from the rolling match archive."""
    if not p.get('season') or not p.get('league'):return
    if p.get('kr'):
        # The supplemental MLS feed may include the playoffs.
        if p['league'] in ('Major League Soccer','MLS'):return
        count,goals,assists,minutes=p['stats']
    else:
        if not all(type(p.get(k)) is int for k in ('starts','subs')):return
        count=p['starts']+p['subs']
        goals,assists,minutes=(p.get(k) for k in ('goals','assists','minutes'))
    if type(count)!=int or not 0<count<100:return
    out={'n':count}
    for k,v in [('minutes',minutes),('goals',goals),('assists',assists)]:
        if type(v)==int and 0<=v<=count*(160 if k=='minutes' else 40):
            out[k]=float((Decimal(v)/count).quantize(Decimal('0.01'),rounding=ROUND_HALF_UP))
    return out if len(out)>1 else None


def numbers(g, row):
    """Preserve provider nulls. Never manufacture zeroes for a non-appearance."""
    if g['status'] not in ACTIVE:return {}
    out={}
    for k,i,limit in [('minutes',4,160),('goals',8,40),('assists',9,40),('rating',3,10),
                      ('shots',6,90),('passPct',5,100),('touches',7,999),('xg',10,40),
                      ('boxTouches',11,999),('completed',12,999),('passes',13,999),
                      ('onTarget',14,90),('chances',15,90),('defensiveActions',16,160),
                      ('tackles',17,90),('interceptions',18,90),('clearances',19,90),('recoveries',20,160)]:
        v=row[i] if len(row)>i and row[i] is not None else g.get(k)
        if not value(v,limit) or (k not in ('xg','rating') and int(v)!=v) or (k=='rating' and v==0):continue
        out[k]=v
    if out.get('completed',0)>out.get('passes',999):
        for key in ('completed','passes','passPct'):out.pop(key,None)
    if out.get('onTarget',0)>out.get('shots',90):out.pop('onTarget',None)
    if out.get('boxTouches',0)>out.get('touches',999):out.pop('boxTouches',None)
    return out


def previous(rows):
    sample=[r['stats'] for r in rows if r['status'] in ACTIVE][:5]
    result={}
    for field in METRICS:
        values=[s[field] for s in sample if field in s]
        if values:result[field]={'n':len(values),'avg':mean(values)}
    return result


def game_rows(profile, archived, pid, team):
    """Merge only the same provider's same-club history. Keep profile corrections."""
    current=(profile.get('form') or {}).get('games',[])
    prior=archived.get('games',[]) if str(archived.get('id'))==pid and str(archived.get('team'))==team else []
    rows={g['date']:dict(g) for g in prior}
    for g in current:
        old=rows.get(g['date'])
        record=dict(g)
        if old and not game_id(g) and all(g.get(k)==old.get(k) for k in ('score','status','minutes','goals','assists')):
            # Both rows already belong to the same player and team. Keep the ID
            # when the curated Korean opponent name replaced a provider label.
            if game_id(old):
                record['key']=game_id(old)
                record.setdefault('source',old.get('source'))
        rows[g['date']]=record
    return [rows[d] for d in sorted(rows,reverse=True) if d<=TODAY]


def verified(record, key, player, pid, team, g):
    """The archived lineup may be older than the corrected profile."""
    if not record or not final(record) or record.get('source')!='FotMob':return
    if not isinstance(record.get('u'),str) or not record['u'].endswith('#'+key) or record['t'][:10]!=g['date']:return
    if not all(isinstance(record.get(k),list) for k in ('kr','stats')):return
    if any(not isinstance(w,list) or len(w)<6 or not isinstance(w[4],str) for w in record['kr']):return
    if any(not isinstance(s,list) or len(s)<2 for s in record['stats']):return
    who=[w for w in record.get('kr',[]) if str(w[1])==pid and w[4].removeprefix('atlas/')==player]
    if len(who)!=1:return
    side=who[0][0]
    teams=clubids([record[k] for k in ('t','a','b','c')])
    if side not in (0,1) or teams[side]!=team:return
    if g.get('opponentId') and g['opponentId']!=teams[1-side]:return
    if g.get('home') is not None and g['home']!=(side==0):return
    if g.get('kickoff') and g['kickoff'][:16]!=record['t']:return
    if LABEL.get(who[0][5],who[0][5])!=LABEL.get(g['status'],g['status']):return
    score=record['score'][::-1] if side else record['score']
    if score!=list(map(int,re.findall(r'\d+',g['score']))):return
    stats=[s for s in record.get('stats',[]) if s[0]==side and str(s[1])==pid]
    if len(stats)>1:return
    row=stats[0] if stats else []
    for i,k in [(4,'minutes'),(8,'goals'),(9,'assists')]:
        if len(row)>i and row[i] is not None and g.get(k) is not None and row[i]!=g[k]:return
    return row


def history_href(record,key):
    """Call after verifying the player and result. Match ccDay.lookup's archive contract."""
    if not re.fullmatch(r'[1-9]\d{0,14}',key) or not record['u'].startswith('/matches/'):return
    if not all(isinstance(record.get(k),list) for k in ('events','out','stats','kr')):return
    if not all(isinstance(n,str) and n.strip() for n in record['names']) or max(record['score'])>=100:return
    if not all(isinstance(e,list) and len(e)>3 and isinstance(e[3],str) for e in record['events']):return
    if record.get('l') is not None:
        sides=record['l']
        if not isinstance(sides,list) or len(sides)!=2:return
        for side in sides:
            if not isinstance(side,list) or len(side)<2 or not isinstance(side[0],str) or len(side[0])>15:return
            if not isinstance(side[1],list) or len(side[1])!=11:return
            if any(not isinstance(p,list) or len(p)<2 or not re.fullmatch(r'\d{0,3}',str(p[0]))
                   or not isinstance(p[1],str) or not p[1].strip() or len(p[1])>90 for p in side[1]):return
    return '/match/?day='+key


def articles(player):
    seen=set()
    for item in player.get('news',[]):
        link=url(item.get('url'))
        if not link or link in seen or not item.get('title') or not item.get('source'):continue
        if not re.fullmatch(r'\d{4}-\d\d-\d\d',item.get('date','')) or item['date']>TODAY:continue
        seen.add(link)
        yield {key:item[key] for key in ('date','title','source','url')}


def linked(item, game, review):
    if item['url'] in (game.get('source'),review.get('source')):return True
    if game['id'].isdigit() and urlsplit(item['url']).hostname=='chukguchanggo.com' and (
            '-'+game['id']+'/') in item['url']:return True
    opponent=game['opponent'].replace(' ','')
    days=(date.fromisoformat(item['date'])-date.fromisoformat(game['date'])).days
    return len(opponent)>=2 and opponent in item['title'].replace(' ','') and 0<=days<=2


def next_games(key, player, team):
    for fixture in sorted(player.get('fixtures',[]),key=lambda x:x.get('kickoff','')):
        t=fixture.get('kickoff','')
        if t[:10]<TODAY or not re.fullmatch(r'\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d)?\+09:00',t):continue
        opp=fixture.get('opponent')
        if not opp:continue
        yield dict(kickoff=t,opponent=TEAMS.get(opp,opp),competition=competition(fixture.get('competition'),team),
                   venue=fixture.get('venue',''),href='/match/?player='+key+'&date='+t[:10])


def report(p, pid, team, archived, current, coverage, by_path=None):
    player=str(p['id'])
    extra=coverage.get(player,p)
    clips=list(articles(extra))
    games=[]
    for g in game_rows(p,archived,pid,team):
        status=LABEL.get(g['status'],g['status'])
        if status not in (*ACTIVE,'벤치 미출전','명단 제외'):continue
        key=game_id(g)
        if not key and by_path and url(g.get('source')):
            source=urlsplit(g['source'])
            if source.hostname=='www.fotmob.com':
                path=source.path.removeprefix('/en-GB')
                key=by_path.get((path,g['date']))
        record=current.get(key)
        path=Path('pulse/history')/(key+'.json') if key else None
        if not record and path and path.is_file():record=read(path)
        row=verified(record,key,player,pid,team,g)
        kickoff=href=None
        if row is not None:
            kickoff=record['t']+':00+09:00'
            if key in current:
                kind='day' if record['c'].startswith('x') else 'game'
                cup='&cup='+record['c'] if record['c'].isdigit() else ''
                href='/match/?'+kind+'='+key+cup
            elif (Path('records/matches')/key/'index.html').exists():href='/records/matches/'+key+'/'
            else:href=history_href(record,key)
        if not href and any(x.get('date')==g['date'] for x in (p.get('form') or {}).get('games',[])):
            href='/match/?player='+player+'&date='+g['date']
        opp=TEAMS.get(g['opponent'],CLUBS.get(g['opponent'],g['opponent']))
        game=dict(id=key or g['date'],date=g['date'],kickoff=kickoff,opponent=opp,competition=competition(g['competition'],team),
                  score=g['score'],status=status,stats=numbers(g,row or []),source=url(g.get('source')),href=href)
        game['statsSource']=None
        if game['stats']:
            game['statsSource']=(url('https://www.fotmob.com'+record['u']) if row else game['source'])
        latest=p.get('latest') or {}
        review=latest.get('review') or {}
        if all(latest.get(k)==g.get(k) for k in ('date','opponent','score')) and all(
                review.get(k)==g.get(k) for k in ('date','opponent')) and url(review.get('source')):
            if review.get('summary'):
                game['summary']=review['summary']
                game['source']=review['source']
        else:review={}
        game['articles']=[a for a in clips if linked(a,game,review)][:3]
        games.append(game)
    for i,g in enumerate(games[:5]):g['previous']=previous(games[i+1:])
    covered={a['url'] for g in games[:5] for a in g['articles']}
    news=[a for a in clips if a['url'] not in covered and not urlsplit(a['url']).hostname.endswith('fotmob.com')][:3]
    return dict(id=player,name=p['name'],club=p.get('clubKo') or p['club'],league=competition(p.get('league'),team),
                season=re.sub(r'^(\d{4})/\d{2}(\d{2})$',r'\1/\2',p.get('season') or ''),checked=p['checked'],games=games[:5],
                regular=season(p),next=list(next_games(player,extra,team)),coverage=news)


def build(current):
    ids=read('_editorial/korean_ids.json')
    archived=read('teams/data41/season47/form99.json')
    coverage={p['id']:p for p in read('players/coverage.json')['players']}
    # Historical editorial rows can have a provider matchup URL without the fixture hash.
    by_path={}
    for file in Path('pulse/history').glob('*.json'):
        if not file.stem.isdigit():continue
        r=read(file)
        if not r.get('kr') or not final(r):continue
        key=(r['u'].partition('#')[0],r['t'][:10])
        by_path[key]=None if key in by_path else file.stem
    players=[]
    for p in read('players/overseas.json')['players']+[x for x in read('players/atlas/pool.json')['players'] if x['kr']]:
        key=p['id']
        if key in coverage:
            pid,team=key,str(p['profile']['team'])
            if str(coverage[key]['team'])!=team:raise ValueError('선수 소속 대조 필요 '+key)
        else:
            pid,club,team=ids[key]
            if p['club']!=club:raise ValueError('선수 소속 대조 필요 '+key)
        players.append(report(p,pid,team,archived.get(key,{}),current,coverage,by_path))
    if len({p['id'] for p in players})!=32:raise ValueError('해외파 리포트 대상 확인 필요')
    write(OUT,compact(dict(version=1,history135=True,players=players))+'\n')
    # Match pages can check whether a player's exact fixture is still in scope
    # without fetching the articles and full statistics for the entire roster.
    links={p['id']:[g['id'] for g in p['games'] if g['id'].isdigit()] for p in players}
    write(OUT.with_name('report-links127.json'),compact(links)+'\n')
    return players


if __name__=='__main__':build(read('pulse/lineups.json'))
