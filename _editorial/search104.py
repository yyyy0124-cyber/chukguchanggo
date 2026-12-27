"""Static search destinations built from the same identities as subscriptions."""
from collections import defaultdict
from datetime import datetime, timezone, timedelta
import re
from pathlib import Path
from korean126 import localize
from records132 import duel_section
from records99 import read, write, compact, h, page, card, final, TODAY, CLUBS, seasons
from reports127 import numbers

# Keep sparse player details keyed by the archive's canonical IDs. Positional
# fields only belong to this array; the existing appearance tuples stay stable.
STAT_FIELDS = ('tackles','interceptions','completed','passes','passPct','touches','clearances',
               'recoveries','defensiveActions','shots','onTarget','chances','boxTouches','xg')

def season_label(year):
    return re.sub(r'^(\d{4})/\d{2}(\d{2})$',r'\1/\2',year or '')

def regular_totals(player,report):
    # Unlike the career rows these counts exclude cup games. Never multiply
    # rounded per-game averages or infer season totals from a partial ledger.
    regular=report.get('regular')
    if not player or not regular or not report.get('league') or not report.get('season'):return
    if (player['id']!=report['id'] or player['checked']!=report['checked']
        or season_label(player['season'])!=report['season']
        or player['checked']<(player.get('registration') or {}).get('since','')):return
    if player.get('kr'):
        # The supplemental MLS provider counts playoff appearances.
        if report['league']=='MLS':return
        apps,goals,assists,minutes=player['stats']
        starts=player['profile'].get('starts')
    else:
        starts=player['starts']
        apps=starts+player['subs']
        goals,assists,minutes=(player.get(k) for k in ('goals','assists','minutes'))
    if type(apps)!=int or apps!=regular['n'] or not 0<apps<100:return
    def count(key,n):
        return n if key in regular and type(n)==int and n>=0 else None
    return [report['season'],report['league'],apps,count('goals',goals),count('assists',assists),
            count('minutes',minutes),starts if type(starts)==int and 0<=starts<=apps else None,player['checked']]

def pair(a,b):
    return '--'.join(sorted([a,b]))

def result(x):
    return isinstance(x,list) and len(x)==2 and all(type(n)==int and 0<=n<100 for n in x)

def history(output,a,b,day,home,score):
    if not result(score) or day>TODAY or not re.fullmatch(r'\d{4}-\d\d-\d\d',day):return
    # Source scores are always in home/away order.
    output[pair(a,b)][day]=[a if home else b,*score]

def search_profile(report,career,player=None):
    recent=[[g['id'],g['date'],g['opponent'],g['stats'].get('rating')]
            for g in report['games']]
    years=[[season_label(year),*totals[:3]] for year,_,totals in seasons(career['rows'])]
    season=next(([*row,career['day']] for row in years if row[0]==report['season']),None)
    return dict(season=season,recent=recent,years=years,league=regular_totals(player,report))

def appearance_details(games):
    details,scores={},{}
    for g in games:
        if g.get('state','post')!='post' or g.get('complete') is False or g.get('fastSource'):continue
        if g.get('date','')>TODAY:continue
        key=g['id']
        score=re.fullmatch(r'(\d{1,2})[–-](\d{1,2})',g.get('score',''))
        if score:
            # These scores are from the player's team's perspective, including
            # away games. Keep unknown venues distinct from away matches.
            home=g.get('home')
            scores[key]=[int(score[1]),int(score[2]),home if type(home)==bool else None]
        stats=numbers(dict(g['stats'],status=g['status']),[])
        if any(field in stats for field in STAT_FIELDS):
            details[key]=[stats.get(field) for field in STAT_FIELDS]
    return details,scores

def confirmed_scores(matches,current,teams=None):
    """A search result can outlive the short rolling line-up feed."""
    scores={}
    for mid,match in matches.items():
        if not mid.isdigit():continue
        row=current.get(mid)
        if row is None:
            path=Path('pulse/history')/(mid+'.json')
            if not path.is_file():continue
            row=read(path)
        if (not final(row) or not result(row['score']) or row['t']!=match[0]
            or not row.get('u','').endswith('#'+mid)):continue
        if match[1] not in (' vs '.join(row['names']),' vs '.join(localize(dict(row))['names'])):continue
        scores[mid]=row['score']
        if teams is not None and row.get('a') and row.get('b'):
            teams[mid]=[row['a'],row['b'],[[p[0],p[4]] for p in row.get('kr',[]) if len(p)>4]]
    return scores

def competition_seasons(calendar,feed):
    result={}
    for code,data in calendar.items():
        if code not in feed['leagues'] or not data.get('season'):continue
        kicks=[]
        for when,home,away,_,mid,*_ in data['games']:
            event=feed['events'].get(str(mid))
            if (len(when)==16 and event and event[:5]==[when,str(home),str(away),code,'']):
                kicks.append(when)
        result[code]=[season_label(data['season']),min(kicks,default=None)]
    return result

def appearance_rows(games):
    # Use the analysis archive's canonical IDs, including a date-only ID
    # if no match number is available. Missing minutes and ratings stay null.
    for g in games:
        stats=g['stats']
        yield [g['id'],(g.get('kickoff') or g['date'])[:16],
               g['opponent'],g['competition'],g['status'],
               stats.get('minutes'),stats.get('rating'),
               stats.get('goals'),stats.get('assists'),g.get('opponentId')]

def month_totals(games):
    # Keep a transfer or a season break in the same month as separate links.
    groups=defaultdict(list)
    for g in games:
        groups[g['date'][:7],g['team']+'@'+g['season'],g['club']].append(g)
    for (month,period,club),rows in sorted(groups.items(),reverse=True):
        played=[r['stats'] for r in rows if r['status'] in ('선발','교체','출전')]
        def total(field):
            if all(type(s.get(field))==int for s in played):
                return sum(s[field] for s in played)
        ratings=[s['rating'] for s in played if s.get('rating')]
        yield [month,period,club,len(played),total('minutes'),total('goals'),total('assists'),
               round(sum(ratings)/len(ratings),2) if ratings else None]

def meeting_summary(rows,first,mid=None):
    # Scores follow the home / away order. Win counts follow the sorted pair.
    games=sorted(rows.items(),reverse=True)[:10]
    day,(club,x,y)=games[0]
    wins=sum(a!=b and (a>b)==(home==first) for _,(home,a,b) in games)
    draws=sum(a==b for _,(_,a,b) in games)
    return [day,club,x,y,wins,draws,len(games)-wins-draws,mid]

def build(current,archive,careers):
    changed=set()
    now=datetime.now(timezone(timedelta(hours=9))).isoformat(timespec='minutes')[:16]
    catalog=read('records/links103.json')
    teams=catalog['teams']
    names={k:v[0] for k,v in catalog['clubs'].items()}
    feed=read('teams/data41/subscriptions/index.json')
    players=read('records/analysis102/players.json')
    clubs=read('records/analysis102/clubs.json')
    playerclubs=defaultdict(list)
    routes={}
    reports={p['id']:p for p in read('records/reports127.json')['players']}
    roster={p['id']:p for p in read('players/overseas.json')['players']}
    roster.update({p['id']:p for p in read('players/atlas/pool.json')['players'] if p.get('kr')})
    answers={'players':{},'clubs':{},'duels':{},'matches':{},'profiles':{},'meetings':{}}
    history_players=read('records/archive135.json')['players']
    scoped=read('records/season135.json')['players']
    answers['months']={p['id']:list(month_totals(p['games'])) for p in history_players}
    answers['appearances']={p['id']:list(appearance_rows(p['games'])) for p in history_players}
    answers['appearanceSeasons']={p['id']:{g['id']:season_label(g['season']) for g in p['games']} for p in history_players}
    answers.update(statFields=STAT_FIELDS,stats={},appearanceScores={})
    for p in history_players:
        answers['stats'][p['id']],answers['appearanceScores'][p['id']]=appearance_details(p['games'])
    # Scope a club query to the player's club on the match date, including previous loans.
    answers['clubHistory']={p['id']:{g['id']:g['club'] for g in p['games'] if g.get('club')} for p in history_players}

    # Only index published periods linked from the current roundup directory.
    directory=Path('records/roundups/index.html')
    periods=re.findall(r'href="/records/roundups/(week|month)/([0-9-]+)/"',directory.read_text('utf8')) if directory.exists() else []
    answers['roundups']={kind:sorted({date for k,date in periods if k==kind},reverse=True) for kind in ('week','month')}
    def emit(path,title,desc,body,indexable=True):
        if page(path,title,desc,body,indexable=indexable):changed.add(path)
    def schedule(s):return '/records/schedule/'+s+'/'
    def duel(k):return '/records/duels/'+k+'/'
    def log(k):return '/records/appearances/'+k+'/'
    def head(tag,title,note):
        return f'<header><small>{h(tag)}</small><h1>{h(title)}</h1><p>{h(note)}</p></header>'
    finder='<label class="find104">기록 찾기<input type="search" placeholder="상대 팀이나 대회 이름" autocomplete="off"></label><p role="status" hidden>검색한 기록이 없습니다.</p>'
    for key,p in players.items():
        if not p['games']:continue
        name=p['name']
        g=p['games'][0]
        form={}
        for count in (5,10):
            games=p['games'][:count]
            played=[v for v in games if v['status'] in ('선발','교체','출전')]
            totals=[sum(v[k] for v in played) if all(type(v.get(k))==int for v in played) else None
                    for k in ('minutes','goals','assists')]
            rated=[v['rating'] for v in played if type(v.get('rating')) in (int,float) and 0<v['rating']<=10]
            form[count]=[len(games),len(played),*totals,round(sum(rated)/len(rated),2) if rated else None,len(rated)]
        answers['players'][key]=[name,p['club'],{k:g.get(k) for k in
            ('date','opponent','status','minutes','goals','assists','rating')},form]
        team=teams.get(str(feed['players'].get(key)))
        if team:playerclubs[team].append(key)
        rows=careers[key]['rows']
        if key in reports:
            profile=search_profile(reports[key],careers[key],roster.get(key))
            data=scoped.get(key,{}).get('scope163')
            if data:
                year=season_label(data['period'].split('@')[1])
                league,cup=data['league'],data['cup']
                profile['season']=[year,*data['all']['numbers'],data['day']]
                profile['currentClub']=p['club']
                profile['league']=[year,league['name'],*league['numbers'],league.get('minutes'),league.get('starts'),league.get('day',data['day'])]
                profile['cup']=[year,*cup['numbers'],cup.get('minutes'),cup.get('starts')]
            answers['profiles'][key]=profile
        routes[key]=[name,p['club'],[[year,CLUBS.get(c,c),n,g] for year,c,n,g,*_ in rows]]
        title=name+' 경기별 출전 기록'
        body=head(p['club'],title,'시즌과 상대 팀을 고르면 출전 시간과 평점을 볼 수 있습니다.')
        body+=card('/records/players/'+key+'/',name+' 시즌 기록','시즌별 출전 수와 공격포인트')
        if team:body+=card(schedule(team),names[team]+' 일정','구단 경기 일정과 상대 전적')
        body+='<div data-results><section><h2>최근 공식전</h2>'+finder
        for g in p['games']:
            label=g['date']+' · '+g['opponent']
            note=' · '.join(str(v) for v in [g.get('competition'),g.get('score'),g.get('status')] if v)
            stats=' · '.join(str(g[k])+unit for k,unit in [('minutes','분'),('goals','골'),('assists','도움'),('rating','점')] if g.get(k) is not None)
            body+=f'<div class="row104"><b>{h(label)}</b><small>{h(note)}</small><span>{h(stats)}</span></div>'
        body+='</section></div>'
        emit(log(key),title+' · 상대별 골과 도움',f'{p["club"]} {name}의 최근 공식전 기록입니다. 상대 팀과 대회별로 선발 여부, 출전 시간, 득점과 도움, 풋몹 평점을 확인하세요.',body)
    write('records/routes104.json',compact(routes)+'\n')

    stored='records/duels104.json'
    past=defaultdict(dict,read(stored) if Path(stored).exists() else {})
    wanted=set(past)
    # Season imports use the same numeric IDs and KST dates as the live calendar.
    # Only include pairs for which both club identities are still registered.
    historic=set()
    if Path('records/history139.json').exists():
        for seasons139 in read('records/history139.json').values():
            for season in seasons139:
                for stamp,x,y,score,mid in season['games']:
                    a,b=teams.get(str(x)),teams.get(str(y))
                    if not a or not b or a==b or not re.fullmatch(r'\d{1,2}-\d{1,2}',score):continue
                    history(past,a,b,stamp[:10],True,list(map(int,score.split('-'))))
                    historic.add(pair(a,b))
    wanted.update(historic)
    source={}
    match_teams={}
    details={}
    for mid,(t,a,b,score,league,*_) in read('match/games.json').items():
        if a not in names or b not in names or a==b:continue
        match_teams[mid]=[a,b]
        if league not in source:source[league]=read('match/'+league+'.json')
        prior=source[league].get(mid,{}).get('h',[])
        if prior and str(mid).isdigit():
            key=pair(a,b)
            if key not in details or t>details[key][0]:details[key]=(t,mid)
        for d,home,x,y in prior:
            if d<t[:10]:history(past,a,b,d,home,[x,y])
        if mid in archive:wanted.add(pair(a,b))
    dates=defaultdict(list)
    future=defaultdict(list)
    fixtures={}
    league_results={}
    calendar=read('teams/data41/season47/calendar.json')
    answers['competitions']=competition_seasons({**read('teams/data41/domestic.json'),**calendar},feed)
    for code,season in calendar.items():
        for t,x,y,score,mid in season['games']:
            mid=str(mid)
            if mid in season.get('interruptions',{}) or mid in map(str,season.get('tentative',[])):continue
            points=list(map(int,score.split('-'))) if re.fullmatch(r'\d+-\d+',score or '') else []
            live=current.get(mid)
            if live:
                points=live['score'] if final(live) and live['t']==t else []
            fixtures[mid]=(t,str(x),str(y),code,points)
    for mid,(t,x,y,code,flag,*_) in feed['events'].items():
        if flag:fixtures.pop(mid,None)
        elif mid not in fixtures and code not in calendar:
            fixtures[mid]=(t,x,y,code,[])
    # Cups and overseas fixtures may not have entries in the league calendar.
    for mid,r in current.items():
        if mid not in archive or not final(r):continue
        if mid in feed['events'] and feed['events'][mid][4]:continue
        a,b=[teams.get(str(r[side]),r[side]) for side in ('a','b')]
        known=[s for s in (a,b) if s in names]
        if known:match_teams[mid]=known
        if mid in fixtures and fixtures[mid][-1]:continue
        fixtures.pop(mid,None)
        key=pair(a,b) if len(known)==2 else ''
        if key:
            history(past,a,b,r['t'][:10],True,r['score'])
            wanted.add(key)
        for s in known:dates[s].append((r['t'],mid,key,archive[mid][1],r['league'],r['score']))
    for mid,(t,x,y,code,points) in fixtures.items():
        a,b=teams.get(x),teams.get(y)
        if not (a or b) or x==y:continue
        if not mid.isdigit() and not feed['events'][mid][6].startswith('/match/?'):continue
        key=pair(a,b) if a and b else ''
        label=feed['events'][mid][5] if mid in feed['events'] else ' vs '.join(calendar[code]['teams'][i] for i in (x,y))
        if t<=now and not result(points):continue
        if t>now and points:continue
        if key:
            if points:
                history(past,a,b,t[:10],True,points)
                if mid.isdigit() and code in calendar and t>league_results.get(key,('',))[0]:
                    league_results[key]=(t,mid)
            else:future[key].append((t,mid,names[a]+' vs '+names[b]))
        for s in (a,b):
            if s:dates[s].append((t,mid,key,label,feed['leagues'].get(code,code),points))
    # Club results also cover fixtures without Korean appearances or a match report.
    from overseas166 import SLUGS, OUT as overseas_path
    club_links={}
    club_ids=set(feed.get('clubFixtures',()))
    held=defaultdict(list)
    flags={'pending':'잠정 일정 · 시간 미정','tbd':'시간 미정','postponed':'경기 연기','cancelled':'경기 취소'}
    for mid in sorted(club_ids):
        if not mid.isdigit() or mid not in feed['events']:continue
        t,x,y,code,flag,label=feed['events'][mid][:6]
        club_links[mid]='/match/?fixture='+mid
        if flag in flags and t[:10]>=now[:10]:
            for tid in (x,y):
                if tid in teams:held[teams[tid]].append((t[:10],mid,label,feed['leagues'].get(code,code),flags[flag]))
    for s,d in (read(overseas_path) if overseas_path.is_file() else {}).items():
        if s not in names or SLUGS.get(d['id'])!=s:continue
        seen={g[1] for g in dates[s]}
        for g in d['recent']+d['upcoming']:
            mid=g['id']
            if mid in seen or not mid.isdigit() or g['state'] not in ('final',''):continue
            played=g['state']=='final'
            if not played and (mid in feed['events'] or g['t']<=now):continue
            score=g['score'] or []
            pair_names=[names[s],g['name']]
            if g['away']:pair_names.reverse();score=score[::-1]
            dates[s].append((g['t'],mid,'',' vs '.join(pair_names),g['competition'],score))
            club_links[mid]='/match/?day='+mid if g.get('history') else 'https://www.fotmob.com/match/'+mid
            seen.add(mid)
    for s,games in dates.items():
        games.sort()
        for t,mid,k,*_ in games:
            if t>now and len(past.get(k,{}))>=2:
                wanted.add(k)
                break
    # Give established matchups a stable page, even between fixture windows.
    wanted.update(k for k in details if len(past.get(k,{}))>=5)
    all_pairs={k:past[k] for k in sorted(wanted) if len(past[k])>=2 and all(s in names for s in k.split('--'))}
    write(stored,compact(all_pairs)+'\n')
    # Reuse existing match detail pages for pairs without a standalone archive.
    for k in sorted(set(all_pairs)|set(details)):
        if past.get(k):
            answers['meetings'][k]=meeting_summary(past[k],k.split('--')[0],None if k in all_pairs else details[k][1])
    # A single verified result need not have its own duel page. Point at the
    # actual completed fixture, not a future leg or an empty H2H panel.
    answers['recentPairs']={k:meeting_summary(past[k],k.split('--')[0],mid)
                            for k,(t,mid) in sorted(league_results.items())
                            if k not in answers['meetings'] and past.get(k) and max(past[k])==t[:10]}
    def fixture(mid):
        if mid in archive:return '/records/matches/'+mid+'/'
        if mid in club_links:return club_links[mid]
        if not mid.isdigit() or (mid in feed['events'] and feed['events'][mid][3] not in calendar):return h(feed['events'][mid][6])
        return '/match/?fixture='+mid
    # Follow a prior report or match record to the return fixture. Use the
    # exact two club IDs and both kickoff stamps, never a name or date alone.
    stories={}
    for item in read('discovery-index.json'):
        mid=str(item.get('matchId',''))
        if item.get('kind')!='brief' or item.get('type') in ('preview','weekly'):continue
        if mid in fixtures and fixtures[mid][0]==item.get('kickoff') and re.fullmatch(r'/news/[\da-z-]+/',item.get('url','')):
            stories[mid]=item['url']
    older={}
    returns={}
    for mid,(t,x,y,code,points) in fixtures.items():
        if not mid.isdigit() or not result(points) or t>now or code not in calendar:continue
        if x not in teams or y not in teams:continue
        k=pair(teams[x],teams[y])
        back=next(((kick,other) for kick,other,_ in sorted(future[k]) if other.isdigit() and other in fixtures and fixtures[other][3] in calendar),None)
        if not back:continue
        kick,other=back
        has_page=mid in archive and archive[mid][0]==t
        if not has_page and mid not in stories:continue
        older[mid]=[t,other,kick]
        rank=(mid in stories,t)
        if other not in returns or rank>returns[other][0]:
            link=stories.get(mid) or '/records/matches/'+mid+'/'
            returns[other]=(rank,[kick,t,link,k])
    write('records/rematches140.json',compact({'older':older,'current':{k:v[1] for k,v in returns.items()}})+'\n')
    rivals=defaultdict(list)
    for k,matches in all_pairs.items():
        a,b=k.split('--')
        title=names[a]+' vs '+names[b]+' 상대 전적'
        games=sorted(matches.items(),reverse=True)[:10]
        answers['duels'][k]=games[0]
        body=head('맞대결 기록',title,'확인된 최근 '+str(len(games))+'경기 · 승부차기 제외')
        for t,mid,label in sorted(future[k])[:1]:body+=card(fixture(mid),label,t.replace('T',' ')+' 한국시간 · 경기 일정')
        body+=card('/teams/compare/?left='+a+'&amp;right='+b,'두 구단 성적 비교','이번 시즌 홈·원정 기록과 지난 맞대결')
        body+=duel_section(games,a,names[a])
        lines=''
        for d,(home,x,y) in games:
            away=b if home==a else a
            lines+=f'<div class="row104"><small>{h(d)} · 홈팀 먼저</small><b>{h(names[home])}　{x} – {y}　{h(names[away])}</b></div>'
        body+=f'<section data-results><h2>경기별 결과</h2>{lines}</section>'
        for s in (a,b):
            rivals[s].append((games[0][0],k,title))
            body+=card(schedule(s),names[s]+' 경기 일정','다음 상대와 최근 결과')
        desc=f'{games[-1][0]}부터 {games[0][0]}까지 확인된 {names[a]} vs {names[b]} 맞대결 {len(games)}경기입니다. {names[a]} 기준 홈·원정 승무패와 득실점, 경기별 결과를 정리했습니다.'
        emit(duel(k),title+f' · 최근 {len(games)}경기',desc,body,indexable=len(games)>=3)
    directory='<section><h2>구단별 경기 일정</h2><div class="players99">'
    for s in sorted(names,key=lambda k:names[k]):
        games=dates[s]
        name=names[s]
        last=next((g for g in reversed(games) if result(g[-1])),None)
        answers['clubs'][s]=[name,[last[0],last[3],last[-1]] if last else None]
        info=next(v for v in clubs.values() if v['slug']==s)
        upcoming=sum(not g[-1] for g in games)
        played_count=len(games)-upcoming
        label='경기 일정과 결과' if (upcoming or held[s]) and played_count else '최근 경기 결과' if played_count else '경기 일정'
        limit=upcoming if s in SLUGS.values() else 8
        title=f'{name} {label}'
        facts=[]
        if upcoming:facts.append('다음 경기 킥오프 시각' if upcoming==1 else f'앞으로 열릴 {min(upcoming,limit)}경기의 킥오프 시각')
        if played_count:facts.append(f'최근 {min(played_count,8)}경기 결과')
        if rivals[s]:facts.append(f'상대 {len(rivals[s])}팀과의 맞대결 전적')
        desc=f'{info["league"]} {name} {label}입니다. '
        if facts:desc+='한국시간 기준으로 '+', '.join(facts)+('을' if rivals[s] or not played_count else '를')+' 정리했습니다.'
        else:desc+='아직 확정된 일정이 없습니다. 구단 정보에서 선수단과 팀 기록을 확인하세요.'
        body=head(info['league']+(' · '+str(info['season']) if info['season'] else ''),title,'한국시간 기준 · 경기 시간은 대회 사정에 따라 바뀔 수 있습니다.')
        body+=card('/teams/'+s+'/',name+' 구단 정보','선수단과 팀 기록')
        for key in playerclubs[s]:body+=card(log(key),players[key]['name']+' 경기 기록','출전 시간과 평점')
        if not upcoming and not held[s]:body+='<section><h2>경기 일정</h2><p>현재 확정된 다음 경기가 없습니다.</p></section>'
        if not any(g[-1] for g in games):body+='<section data-results><h2>최근 경기 결과</h2><p>확인된 경기 결과가 없습니다.</p></section>'
        for played,heading in [(False,'예정 경기'),(True,'최근 경기 결과')]:
            if played and held[s]:
                body+='<section><h2>미정·변경 일정</h2>'
                for day,mid,label,comp,status in sorted(held[s]):
                    body+=card(fixture(mid),label,' · '.join([comp,day,status]))
                body+='</section>'
            selected=[g for g in games if bool(g[-1])==played]
            if not selected:continue
            body+=('<section data-results>' if played else '<section>')+'<h2>'+heading+'</h2>'
            for t,mid,k,label,comp,points in (selected[::-1][:8] if played else selected[:limit]):
                body+=card(fixture(mid),label,' · '.join(v for v in [comp,t.replace('T',' '),' – '.join(map(str,points))] if v))
            body+='</section>'
        if rivals[s]:
            cards=[card(duel(k),label,day+' · 최근 '+str(min(len(all_pairs[k]),10))+'경기') for day,k,label in sorted(rivals[s],reverse=True)]
            body+='<section id="duels"><h2>상대 전적</h2>'+''.join(cards[:5])
            if len(cards)>5:
                body+=f'<details><summary>다른 상대 {len(cards)-5}팀 보기</summary>'+''.join(cards[5:])+'</details>'
            body+='</section>'
        emit(schedule(s),title+' · '+info['league'],desc,body,indexable=len(games)>=3)
        directory+=card(schedule(s),name,info['league'])
    if not fixtures:raise ValueError('No calendar data')
    # Use the same finalized rows and identities as the linked record pages.
    for mid,(t,title,league,people) in sorted(archive.items(),key=lambda x:x[1][0],reverse=True):
        answers['matches'][mid]=[t,title,league,match_teams.get(mid,[]),people]
        if len(answers['matches'])>=350:break
    answers['finalTeams']={}
    answers['finals']=confirmed_scores(answers['matches'],current,answers['finalTeams'])
    write('records/finder105.json',compact(answers)+'\n')
    write('records/lookup104.json',compact({'duels':list(all_pairs),'teams':names,'players':{k:v[0] for k,v in routes.items()},'matches':match_teams})+'\n')
    return changed,directory+'</div></section>'
