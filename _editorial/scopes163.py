"""One current-club season snapshot for the record centre, finder and comparison."""
import re
from pathlib import Path
from records99 import read

LEAGUES=set('스페인 2부|덴마크 1부|스코틀랜드 1부|프리미어리그|벨기에 1부|에레디비시|독일 2부|포르투갈 프리메이라리가|독일 3부|K리그1|분데스리가|세르비아 1부|K리그2|튀르키예 1부|MLS Next Pro|스위스 1부|라리가|벨기에 프로리그|잉글랜드 2부|오스트리아 1부|리그 1|MLS|포르투갈 1부|스코틀랜드 프리미어십|프리미어리그 2|EFL 챔피언십|스위스 슈퍼리그|프리메이라리가|튀르키예 쉬페르리그|오스트리아 분데스리가|덴마크 수페르리가|세르비아 수페르리가'.split('|'))
CUPS=re.compile(r'컵|트로피|챔피언스리그|유로파리그|콘퍼런스리그|Copa del Rey|Conference League|Champions League|Europa League|\bCup\b|Kup Srbije|Taça de Portugal',re.I)
ACTIVE={'선발','교체','출전'}

def kind(label):
    if label in LEAGUES:return 'league'
    if '플레이오프' in label:return 'playoff'
    if CUPS.search(label):return 'cup'
    return 'other'

def known(n):
    return type(n)==int and n>=0

def total(rows,col):
    if rows and all(known(r[col]) for r in rows):return sum(r[col] for r in rows)

def summarize(rows,preferred=None,source='games'):
    played=[r for r in rows if r[9] in ACTIVE]
    raw=[len(played),total(played,11),total(played,12)] if played else ([0,0,0] if rows else [None]*3)
    # Never attach minutes or a start count from a smaller sample to a season total.
    data=dict(numbers=raw,source='games')
    if preferred and known(preferred[0]) and preferred[0]>=len(played):
        data.update(numbers=preferred,source=source)
    if played and data['numbers'][0]==len(played):
        data['minutes']=total(played,10)
        if all(g[9]!='출전' for g in played):data['starts']=sum(g[9]=='선발' for g in played)
    return data

def cup_totals(review,row,official):
    if not official or review.get('seasonTotal')!=official:return
    if any(str(review.get(k))!=str(row[k]) for k in ('team','season')) or str(review.get('pid'))!=str(row['id']):return
    comps=review.get('competitions') or []
    if not all(isinstance(c,list) and len(c)==4 for c in comps) or total(comps,1)!=official[0]:return
    cups=[c for c in comps if kind(c[0])=='cup']
    if cups:return [total(cups,i) for i in (1,2,3)]

def enrich(supplement,ledger):
    from search104 import regular_totals,season_label
    roster={str(p['id']):p for p in read('players/overseas.json')['players']+
            [p for p in read('players/atlas/pool.json')['players'] if p.get('kr')]}
    reports={r['id']:r for r in read('records/reports127.json')['players']}
    book=Path('_editorial/reconcile163.json')
    reviews=read(book)['players'] if book.is_file() else {}
    playoffs=set(supplement.get('playoffs163',[]))
    kinds=supplement['kinds163']={}
    for k,row in ledger.items():
        saved=supplement['players'].get(k)
        if not saved or str(saved['pid'])!=str(row['id']):continue
        active=row['team']+'@'+row['season']
        official=row['totals'].get(active)
        merged=dict(row['games'])
        for mid,r in saved['extra'].items():
            if saved['dates'].get(mid)==r[0][:10] and (mid not in merged or merged[mid][0][:10]==r[0][:10]):
                merged[mid]=r
        for r in merged.values():kinds[r[5]]=kind(r[5])
        games={mid:r for mid,r in merged.items() if r[2]+'@'+r[1]==active}
        scopes=dict(period=active,day=row['day'],all=summarize(list(games.values()),official,'season'))
        for scope in ('cup','league'):
            rows=[r for mid,r in games.items() if mid not in playoffs and kinds[r[5]]==scope]
            if scope=='cup':
                scopes[scope]=summarize(rows,cup_totals(reviews.get(k,{}),row,official),'competition')
            else:
                report=reports.get(k,{})
                regular=regular_totals(roster.get(k),report)
                if regular and regular[0]==season_label(row['season']):
                    scopes[scope]=dict(numbers=regular[2:5],minutes=regular[5],starts=regular[6],
                                       name=regular[1],day=regular[7],source='league')
                else:
                    scopes[scope]=summarize(rows)
                    scopes[scope]['name']=report.get('league') or '리그'
                    # MLS archive rows may omit the substitute flag. A source
                    # including playoff starts cannot stand in for the league.
                    if report.get('league')=='MLS':scopes[scope].pop('starts',None)
        if scopes['league']['name']=='MLS':
            scopes['all'].pop('starts',None)
            scopes['cup'].pop('starts',None)
        if not roster.get(k,{}).get('season') and not official and not any(r[9] in ACTIVE for r in games.values()):
            for scope in ('league','cup','all'):scopes[scope]['numbers']=[None,None,None]
        # Use fixture IDs for comparisons. Labels alone can differ across feeds.
        saved['classes163']={mid:'playoff' if mid in playoffs else kinds[r[5]] for mid,r in games.items() if saved['dates'].get(mid)==r[0][:10]}
        saved['scope163']=scopes
