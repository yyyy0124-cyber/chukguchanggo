"""Refresh the seven-league feed. Run from the root. Writes pulse/ and optionally (--players) players/atlas/pool.json.
Reconcile every completed league fixture against its season table first.
Stay on the configured season until promoted teams have been reviewed.
"""
import json,re,sys,subprocess,datetime as dt,concurrent.futures as cf,os
from pathlib import Path
UTC=dt.timezone.utc
KST=dt.timezone(dt.timedelta(hours=9))
TODAY=dt.datetime.now(KST).date().isoformat()
ROOT=Path('pulse')
ROOT.mkdir(exist_ok=True)
CODES={'eng.1':47,'esp.1':87,'ger.1':54,'ita.1':55,'fra.1':53,'kor.1':9080,'kor.2':9116}
MAP={"9825":"arsenal","8669":"coventry","8667":"hull-city","10260":"man-utd","8668":"everton","9826":"crystal-palace","9902":"ipswich","8472":"sunderland","10203":"nottingham-forest","8463":"leeds","9937":"brentford","8586":"tottenham","10204":"brighton","10252":"aston-villa","8456":"man-city","8678":"bournemouth","10261":"newcastle","8650":"liverpool","9879":"fulham","8455":"chelsea","9866":"alaves","8305":"getafe","8302":"sevilla","8370":"rayo-vallecano","8696":"racing-santander","10205":"villarreal","8558":"espanyol","8581":"levante","9783":"deportivo","10268":"elche","9906":"atletico","9864":"malaga","8603":"real-betis","8560":"real-sociedad","8315":"athletic-club","10267":"valencia","9910":"celta-vigo","8633":"real-madrid","8634":"barcelona","8371":"osasuna","9823":"bayern-munich","10269":"stuttgart","8722":"koln","8226":"hoffenheim","8232":"elversberg","8178":"leverkusen","9905":"mainz-05","8460":"paderborn","178475":"leipzig","9788":"gladbach","8149":"union-berlin","9810":"frankfurt","9789":"dortmund","9790":"hamburg","8358":"freiburg","8697":"werder-bremen","8406":"augsburg","10189":"schalke-04","8636":"inter","6504":"monza","8600":"udinese","10171":"como","10233":"genoa","9875":"napoli","10167":"parma","8529":"cagliari","9891":"frosinone","9885":"juventus","7881":"venezia","9888":"lecce","8524":"atalanta","7943":"sassuolo","9804":"torino","8564":"ac-milan","9857":"bologna","8543":"lazio","8686":"roma","8535":"fiorentina","8592":"marseille","9848":"strasbourg","8588":"lens","8583":"auxerre","8682":"le-mans","8521":"brest","9831":"nice","8689":"lorient","9941":"toulouse","9748":"lyon","10242":"troyes","6379":"paris-fc","8121":"angers","8639":"lille","9746":"le-havre","9829":"monaco","9851":"rennes","9847":"psg","133895":"incheon","92630":"fc-seoul","133896":"ulsan","164734":"gangwon","133901":"gimcheon","109373":"pohang","46038":"jeonbuk","429441":"bucheon","133898":"jeju","245905":"gwangju","133900":"daejeon","429440":"anyang","187953":"gimhae","821875":"ansan","88517":"suwon-samsung","616212":"seoul-eland","833651":"cheongju","187951":"suwon-fc","133897":"daegu","739800":"hwaseong","1897657":"yongin","187960":"cheonan","133899":"gyeongnam","109377":"jeonnam","429442":"asan","739803":"paju","6092":"busan","6614":"seongnam","833649":"gimpo"}
def compact(obj):return json.dumps(obj,ensure_ascii=False,separators=(',',':'))
def page(url,key):
 cache=Path(os.getenv('CC_FIXTURES','__not_cached__'))/key
 if cache.is_file():data=cache.read_text()
 else:
  data=subprocess.check_output(['curl','--compressed','--max-time','28','--retry','1','-fsSL','https://www.fotmob.com'+url]).decode()
 return json.loads(re.search(r'id="__NEXT_DATA__"[^>]*>(.*?)</script>',data,re.S)[1])['props']['pageProps']
def stamp(s):
 return dt.datetime.fromisoformat(s.replace('Z','+00:00')).astimezone(KST).isoformat(timespec='minutes')[:16]
def report(k,g):
 try:
  d=page(g[6],'m'+k)
  if str(d['general']['matchId'])!=k:return {}
  c=d['content'];out={}
  lineup=c.get('lineup') or {}
  if lineup.get('lineupType')=='standard':
   squads=[]
   for side,slug in zip(('homeTeam','awayTeam'),g[1:3]):
    team=lineup[side]
    if MAP.get(str(team['id']))!=slug:break
    starters=[[str(x.get('shirtNumber') or ''),x['name']] for x in team.get('starters',[])]
    if len(starters)==11:squads.append([team.get('formation',''),starters])
   if len(squads)==2:out['l']=squads
  labels={'BallPossesion':'점유율','expected_goals':'기대 득점','total_shots':'슈팅','ShotsOnTarget':'유효 슈팅','big_chance':'결정적 기회','corners':'코너킥','yellow_cards':'경고'}
  stats={}
  for row in (((c.get('stats') or {}).get('Periods') or {}).get('All') or {}).get('stats',[]):
   for v in row.get('stats',[]):
    pair=v.get('stats') or []
    if v.get('key') in labels and len(pair)==2 and all(re.fullmatch(r'\d+(?:\.\d+)?',str(i)) for i in pair):stats[labels[v['key']]]=pair
  if stats:out['s']=stats
  stadium=((c.get('matchFacts') or {}).get('infoBox') or {}).get('Stadium') or {}
  if stadium.get('name'):out['venue']=stadium['name']
  return out
 except Exception as e:
  print('Detail unavailable',k,str(e)[:100],file=sys.stderr);return {}
def league(code):
 n=CODES[code];d=page('/leagues/'+str(n)+'/overview','l'+str(n))
 season='2026' if code.startswith('kor') else '2026/2027'
 if str(d['details']['selectedSeason'])!=season:raise ValueError('review season')
 board=d['table'][0]['data']
 blocks=board['tables'][1:] if board.get('composite') else [board]
 rows=[v for t in blocks for v in t['table']['all']]
 teams=[MAP[str(x['id'])] for x in rows]
 if len(teams)!=len(set(teams)) or len(teams)!=dict(zip(CODES,[20,20,18,20,18,12,17]))[code]:raise ValueError('incomplete table')
 games={}
 for m in d['fixtures']['allMatches']:
  st=m['status'];k=str(m['id'])
  if st.get('cancelled') or st.get('postponed') or not st.get('utcTime'):continue
  if not re.fullmatch('[0-9]+',k) or not re.fullmatch(r'/matches/[a-zA-Z0-9/-]+#'+k,m['pageUrl']):raise ValueError('invalid game url '+k)
  score=[]
  if st.get('finished'):
   score=list(map(int,st['scoreStr'].split(' - ')))
   if len(score)!=2:raise ValueError('invalid score')
  a,b=[MAP[str(m[x]['id'])] for x in ['home','away']]
  if a==b or a not in teams or b not in teams:raise ValueError('unknown team')
  games[k]=[stamp(st['utcTime']),a,b,score,code,str(m['round']),m['pageUrl']]
 order=sorted(games,key=lambda k:games[k][0]);table={};keep=set()
 for rank,(i,v) in enumerate(zip(teams,rows),1):
  done=[k for k in order if i in games[k][1:3] and games[k][3]]
  nexts=[k for k in order if i in games[k][1:3] and not games[k][3]][:3]
  played=[k for k in done if games[k][5].isdigit()]
  diffs=[(games[k][3][0]-games[k][3][1])*(1 if games[k][1]==i else -1) for k in played]
  if len(played)!=v['played'] or sum(diffs)!=v['goalConDiff'] or sum(x>0 for x in diffs)!=v['wins'] or diffs.count(0)!=v['draws']:raise ValueError('results and standings differ: '+i)
  f,t=map(int,v['scoresStr'].split('-'))
  form=''.join('승' if x>0 else '패' if x<0 else '무' for x in diffs[-5:])
  table[i]=[rank,v['played'],v['pts'],v['goalConDiff'],form,v['wins'],v['draws'],v['losses'],f,t]
  keep.update(nexts+played[-5:]+done[-5:])
 return code,{'day':TODAY,'table':table,'games':{k:games[k] for k in order if k in keep}}
def refresh():
 path=ROOT/'state.js';prefix='window.ccSeason34='
 old=json.loads(path.read_text()[len(prefix):].strip().rstrip(';')) if path.exists() else {}
 result=dict(old);pending={};errors=[]
 with cf.ThreadPoolExecutor(max_workers=4) as pool:
  jobs={pool.submit(league,c):c for c in CODES}
  for future,c in jobs.items():
   try:
    _,v=future.result();prev=old.get(c,{})
    if any(v['table'][i][1]<r[1] for i,r in prev.get('table',{}).items()):raise ValueError('refusing older standings')
    if prev.get('day',TODAY)>TODAY:raise ValueError('older date')
    if v['games']==prev.get('games') and v['table']==prev.get('table') and not prev.get('retry'):v=prev
    result[c]=v
   except Exception as e:
    print(c,str(e)[:160],file=sys.stderr);errors.append(c)
 if set(result)!=set(CODES):raise ValueError('missing league data')
 for c,v in result.items():
  if c in errors:continue
  prev=old.get(c,{})
  # Initial records and historical stats already ship under match/.
  if prev:
   for k,g in v['games'].items():
    if g[3] and (not prev['games'].get(k,[0,0,0,[]])[3] or k in prev.get('retry',[])):pending[k]=g
   v.pop('retry',None)
 with cf.ThreadPoolExecutor(max_workers=3) as pool:
  jobs={k:pool.submit(report,k,g) for k,g in pending.items()}
  for k,f in jobs.items():
   v=f.result()
   if v:
    dest=ROOT/'reports'/f'{k}.json';dest.parent.mkdir(exist_ok=True);dest.write_text(compact(v))
   if not v.get('s') or not v.get('l'):result[pending[k][4]].setdefault('retry',[]).append(k)
 path.write_text(prefix+compact({c:result[c] for c in CODES})+';\n')
 print('Leagues',len(result),'games',sum(len(d['games']) for d in result.values()),'unchanged due to errors',errors)

def player(row):
 key=row['id']
 if not re.fullmatch(r'\d+',key):raise ValueError('player id')
 d=page('/players/'+key,'p'+key)['data']
 if str(d['id'])!=key:raise ValueError('player mismatch')
 tm=d['primaryTeam'];league=d.get('mainLeague') or {}
 stats={x['title']:x['value'] for x in league.get('stats',[])} if league.get('season','').startswith('2026') else {}
 if not stats and row['season']:raise ValueError('missing player season')
 last=[]
 for m in d.get('recentMatches',[]):
  if not m.get('playedInMatch') or m['teamId']!=tm['teamId']:continue
  score=[m['homeScore'],m['awayScore']]
  last.append([stamp(m['matchDate']['utcTime'])[:10],m['opponentTeamName'],score if m['isHomeTeam'] else score[::-1],m['minutesPlayed'],m['goals'],m['assists'],m['id']])
 values=[stats.get(k) for k in ['Matches','Goals','Assists','Minutes played']]
 if any(v is not None and (not isinstance(v,int) or v<0) for v in values):raise ValueError('invalid stats')
 if tm['teamName']==row['club'] and row['season']==league.get('season') and (values[0] or 0)<(row['stats'][0] or 0):raise ValueError('older player totals')
 return dict(row,alias=d['name'],club=tm['teamName'],slug=MAP.get(str(tm['teamId'])),league=league.get('leagueName') if stats else '',season=league.get('season') if stats else '',stats=values,recent=sorted(last,reverse=True)[:5],checked=TODAY)
def players():
 path=Path('players/atlas/pool.json')
 data=json.loads(path.read_text());rows=data['players'];n=0
 with cf.ThreadPoolExecutor(max_workers=3) as pool:
  jobs=[pool.submit(player,r) for r in rows]
  for i,f in enumerate(jobs):
   try:
    new=f.result()
    if new['checked']<rows[i].get('checked',data['checked']):raise ValueError('older date')
    rows[i]=new;n+=1
   except Exception as e:print('Player unchanged',rows[i]['id'],str(e)[:100],file=sys.stderr)
 if n:
  path.write_text(compact(data))
 print('Players updated',n,'of',len(rows))

if __name__=='__main__':
 refresh()
 if '--players' in sys.argv:players()
