'''Season and head-to-head tables for the static record book.'''
from collections import defaultdict
from records99 import CLUBS,h


def per_game(totals):
    played,goals,assists=totals
    if not played or any(type(v)!=int or v<0 for v in totals):return None
    return f'{(goals+assists)/played:.2f}'


def career_section(career,series):
    rows=defaultdict(list)
    for year,club,*stats in career['rows']:
        rows[year].append((CLUBS.get(club,club),stats))
    body='<section class="stats132"><h2>시즌별 기록</h2>'
    body+=f'<p>{h(career["day"])} 기준 · 공식 대회 합산</p>'
    def anchor(year):return 'season-'+h(year.replace('/','-'))
    if len(series)>3:
        body+='<div class="years132" aria-label="시즌 바로가기">'+''.join(
            f'<a href="#{anchor(year)}">{h(year)}</a>' for year,_,_ in series)+'</div>'
    body+='<table aria-label="시즌별 출전과 공격포인트"><thead><tr>'
    for label in ['시즌 · 구단','출전','골','도움','경기당<br>공격P']:
        body+=f'<th scope="col">{label}</th>'
    body+='</tr></thead>'
    def cells(stats):
        return ''.join(f'<td>{h(n)}</td>' for n in [*stats,per_game(stats)])
    for year,clubs,stats in series:
        split=len(rows[year])>1
        label='구단 합계' if split else clubs
        body+=f'<tbody id="{anchor(year)}"><tr><th scope="row">{h(year)}<small>{h(label)}</small></th>{cells(stats)}</tr>'
        if split:
            for club,values in rows[year]:
                body+=f'<tr class="split132"><th scope="row">{h(club)}</th>{cells(values)}</tr>'
        body+='</tbody>'
    body+='</table><p>경기당 공격포인트는 골과 도움을 더해 출전 경기 수로 나눈 값입니다. 출전이 없거나 기록이 빠진 경우에는 –로 표시합니다.</p>'
    return body+'</section>'


def duel_section(games,first,name):
    # Source scores are always ordered home first. Orient every row to one club.
    home_games=[]
    away_games=[]
    for _,(home,x,y) in games:
        if home==first:home_games.append((x,y))
        else:away_games.append((y,x))
    body=f'<section data-results class="stats132"><h2>{h(name)} 기준 맞대결 성적</h2>'
    body+='<table aria-label="홈과 원정 성적"><thead><tr>'
    for label in ('구분','승','무','패','득점','실점'):
        body+=f'<th scope="col">{label}</th>'
    body+='</tr></thead><tbody>'
    for label,group in [('전체',home_games+away_games),('홈',home_games),('원정',away_games)]:
        if not group:continue
        wins=sum(x>y for x,y in group)
        draws=sum(x==y for x,y in group)
        scored=sum(x for x,_ in group)
        conceded=sum(y for _,y in group)
        body+=f'<tr><th scope="row">{label}</th><td>{wins}</td><td>{draws}</td><td>{len(group)-wins-draws}</td><td>{scored}</td><td>{conceded}</td></tr>'
    return body+'</tbody></table></section>'
