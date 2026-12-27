"""Refresh the seven-league feed. Run from the root. Writes pulse/ and optionally (--players) players/atlas/pool.json.
Reconcile every completed league fixture against its season table first.
Only the coordinated season47 batch can change seasons and club membership.
"""
import json,re,sys,subprocess,datetime as dt,concurrent.futures as cf,os,time
from collections import Counter
from pathlib import Path
import season161 as seasons
from overseas166 import SLUGS as OVERSEAS_CLUBS
UTC=dt.timezone.utc
KST=dt.timezone(dt.timedelta(hours=9))
TODAY=dt.datetime.now(KST).date().isoformat()
ROOT=Path('pulse')
ROOT.mkdir(exist_ok=True)
CODES={'eng.1':47,'esp.1':87,'ger.1':54,'ita.1':55,'fra.1':53,'kor.1':9080,'kor.2':9116}
# The 2027 Sprint Season is distinct from both 2026 and the 2027/28 season.
MLS_SEASON=seasons.SPRINT
MLS_CONFERENCES={
 'Eastern':set('773958 161195 1323940 6397 6001 6602 722265 960720 915807 6580 546238 267810 191716 6514 56453'.split()),
 'Western':set('1218886 8314 6399 8259 6637 867280 207242 307690 6606 1701119 6603 130394 6604 1427963 307691'.split())
}
MAP={"9825":"arsenal","8669":"coventry","8667":"hull-city","10260":"man-utd","8668":"everton","9826":"crystal-palace","9902":"ipswich","8472":"sunderland","10203":"nottingham-forest","8463":"leeds","9937":"brentford","8586":"tottenham","10204":"brighton","10252":"aston-villa","8456":"man-city","8678":"bournemouth","10261":"newcastle","8650":"liverpool","9879":"fulham","8455":"chelsea","9866":"alaves","8305":"getafe","8302":"sevilla","8370":"rayo-vallecano","8696":"racing-santander","10205":"villarreal","8558":"espanyol","8581":"levante","9783":"deportivo","10268":"elche","9906":"atletico","9864":"malaga","8603":"real-betis","8560":"real-sociedad","8315":"athletic-club","10267":"valencia","9910":"celta-vigo","8633":"real-madrid","8634":"barcelona","8371":"osasuna","9823":"bayern-munich","10269":"stuttgart","8722":"koln","8226":"hoffenheim","8232":"elversberg","8178":"leverkusen","9905":"mainz-05","8460":"paderborn","178475":"leipzig","9788":"gladbach","8149":"union-berlin","9810":"frankfurt","9789":"dortmund","9790":"hamburg","8358":"freiburg","8697":"werder-bremen","8406":"augsburg","10189":"schalke-04","8636":"inter","6504":"monza","8600":"udinese","10171":"como","10233":"genoa","9875":"napoli","10167":"parma","8529":"cagliari","9891":"frosinone","9885":"juventus","7881":"venezia","9888":"lecce","8524":"atalanta","7943":"sassuolo","9804":"torino","8564":"ac-milan","9857":"bologna","8543":"lazio","8686":"roma","8535":"fiorentina","8592":"marseille","9848":"strasbourg","8588":"lens","8583":"auxerre","8682":"le-mans","8521":"brest","9831":"nice","8689":"lorient","9941":"toulouse","9748":"lyon","10242":"troyes","6379":"paris-fc","8121":"angers","8639":"lille","9746":"le-havre","9829":"monaco","9851":"rennes","9847":"psg","133895":"incheon","92630":"fc-seoul","133896":"ulsan","164734":"gangwon","133901":"gimcheon","109373":"pohang","46038":"jeonbuk","429441":"bucheon","133898":"jeju","245905":"gwangju","133900":"daejeon","429440":"anyang","187953":"gimhae","821875":"ansan","88517":"suwon-samsung","616212":"seoul-eland","833651":"cheongju","187951":"suwon-fc","133897":"daegu","739800":"hwaseong","1897657":"yongin","187960":"cheonan","133899":"gyeongnam","109377":"jeonnam","429442":"asan","739803":"paju","6092":"busan","6614":"seongnam","833649":"gimpo"}
def retired_cup(value):
 # Only pass competition identifiers or labels here, never club or player IDs.
 return ''.join(str(value).casefold().split()) in {'134','x134','fra.coupe','fra.cup','coupedefrance','프랑스컵','쿠프드프랑스'}

def retired_fixture(match):
 return any(retired_cup(match.get(k)) for k in ('leagueId','parentLeagueId','leagueName','competitionId','competition'))

def compact(obj):return json.dumps(obj,ensure_ascii=False,separators=(',',':'))
def page(url,key,*,deadline=None):
 cache=Path(os.getenv('CC_FIXTURES','__not_cached__'))/key
 def unpack(data):
  return json.loads(re.search(r'id="__NEXT_DATA__"[^>]*>(.*?)</script>',data,re.S)[1])['props']['pageProps']
 if cache.is_file():return unpack(cache.read_text())
 for prefix in ('','/en-GB'):
  # Match reads share one monotonic deadline across all fallback URLs.
  # Other importers (including the full seven-league refresh) keep their limit.
  timeout='22'
  if deadline is not None:
   remaining=deadline-time.monotonic()
   if remaining<0.2:raise TimeoutError('Match read deadline')
   timeout=f'{min(4,remaining):.3f}'
  try:
   data=subprocess.check_output(['curl','--compressed','--max-time',timeout,'-fsSL','https://www.fotmob.com'+prefix+url]).decode()
   value=unpack(data)
   if key.startswith('m') and key[1:].isdigit() and str(value['general']['matchId'])!=key[1:]:raise ValueError('Different fixture')
   if key.startswith('p') and key[1:].isdigit() and str(value['data']['id'])!=key[1:]:raise ValueError('Different player')
   return value
  except (ValueError,KeyError,TypeError,subprocess.SubprocessError):
   if prefix:raise
def stamp(s):
 return dt.datetime.fromisoformat(s.replace('Z','+00:00')).astimezone(KST).isoformat(timespec='minutes')[:16]
def visuals(c,y):
 rows=[];score=[0,0]
 for ev in (((c.get('matchFacts') or {}).get('events') or {}).get('events') or []):
  if ev.get('type')!='Goal':continue
  side=0 if ev['isHome'] else 1
  score[side]+=1
  rows.append([str(ev['timeStr']).replace(' ',''),side,(ev.get('player') or {}).get('name') or '득점','자책골' if ev.get('ownGoal') else 'PK' if ev.get('goalDescription')=='Penalty' else ''])
 v={'goals':rows} if score==y else {}
 lineup=c.get('lineup') or {}
 xy=[]
 for side in ['homeTeam','awayTeam']:
  squad=(lineup.get(side) or {}).get('starters') or []
  if len(squad)!=11 or not all(p.get('verticalLayout') for p in squad):break
  xy.append([[round(100*p['verticalLayout'][k],1) for k in ('x','y')] for p in squad])
 if len(xy)==2:v['xy']=xy
 return v
def report(k,g):
 try:
  d=page(g[6],'m'+k)
  if str(d['general']['matchId'])!=k:return {}
  c=d['content'];out=visuals(c,g[3])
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
def installed_calendar():
 path=seasons.ROOT/'calendar.json'
 return json.loads(path.read_bytes()) if path.is_file() else {}

def league(code,data=None,names=None):
 key=str(CODES[code])
 d=data or page('/leagues/'+key+'/overview','l'+key)
 season=seasons.validate_header(key,d)
 rows=seasons.validate_source(key,d)
 if names is None:
  current=installed_calendar()[key]
  if current['season']!=season:raise ValueError('waiting for calendar rollover')
  names=current['teams']
 slug=lambda tid:MAP.get(tid,'club-'+tid)
 ids=[str(x['id']) for x in rows]
 teams=[slug(tid) for tid in ids]
 if set(names)!=set(ids) or len(teams)!=len(set(teams)):raise ValueError('inconsistent team directory')
 members={slug(tid):[tid,names[tid]] for tid in ids}
 games={}
 for m in d['fixtures']['allMatches']:
  st=m['status'];k=str(m['id'])
  if any(st.get(flag) for flag in ('cancelled','postponed','matchDateTbd','matchTimeTbd')) or not st.get('utcTime'):continue
  if not re.fullmatch('[0-9]+',k) or not re.fullmatch(r'/matches/[a-zA-Z0-9/-]+#'+k,m['pageUrl']):raise ValueError('invalid game url '+k)
  score=[]
  if st.get('finished'):
   score=list(map(int,st['scoreStr'].split(' - ')))
   if len(score)!=2:raise ValueError('invalid score')
  a,b=[slug(str(m[x]['id'])) for x in ['home','away']]
  if a==b or a not in teams or b not in teams:raise ValueError('unknown team')
  games[k]=[stamp(st['utcTime']),a,b,score,code,str(m.get('round') or 'regular'),m['pageUrl']]
 order=sorted(games,key=lambda k:games[k][0]);table={};keep=set()
 for rank,(i,v) in enumerate(zip(teams,rows),1):
  done=[k for k in order if i in games[k][1:3] and games[k][3]]
  nexts=[k for k in order if i in games[k][1:3] and not games[k][3]][:3]
  played=[k for k in done if games[k][5].isdigit() or games[k][5]=='regular']
  diffs=[(games[k][3][0]-games[k][3][1])*(1 if games[k][1]==i else -1) for k in played]
  if len(played)!=v['played'] or sum(diffs)!=v['goalConDiff'] or sum(x>0 for x in diffs)!=v['wins'] or diffs.count(0)!=v['draws']:raise ValueError('results and standings differ: '+i)
  f,t=map(int,(v.get('scoresStr') or ('0-0' if not played else '')).split('-'))
  form=''.join('승' if x>0 else '패' if x<0 else '무' for x in diffs[-5:])
  table[i]=[rank,v['played'],v['pts'],v['goalConDiff'],form,v['wins'],v['draws'],v['losses'],f,t]
  keep.update(nexts+played[-5:]+done[-5:])
 return code,{'day':TODAY,'season':season,'members':members,'table':table,'games':{k:games[k] for k in order if k in keep}}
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
    if dict(prev,day=TODAY)==v and not prev.get('retry'):v=prev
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

def player(row,calendar=None):
 key=row['id']
 if not re.fullmatch(r'\d+',key):raise ValueError('player id')
 d=page('/players/'+key,'p'+key)['data']
 if str(d['id'])!=key:raise ValueError('player mismatch')
 tm=d['primaryTeam'];league=d.get('mainLeague') or {}
 if row.get('kr') and tm['teamId']!=row['profile']['team']:raise ValueError('Review transfer and league before changing registry')
 season=str(league.get('season',''))
 key=str(league.get('leagueId'))
 current=(installed_calendar() if calendar is None else calendar).get(key)
 allowed=seasons.player_season(season,row.get('season'),str(tm['teamId']),current,TODAY)
 stats={x['title']:x['value'] for x in league.get('stats',[])} if allowed else {}
 if not stats and row['season']:raise ValueError('missing player season')
 last=[]
 for m in d.get('recentMatches',[]):
  if retired_fixture(m):continue
  if not m.get('playedInMatch') or m['teamId']!=tm['teamId']:continue
  score=[m['homeScore'],m['awayScore']]
  last.append([stamp(m['matchDate']['utcTime'])[:10],m['opponentTeamName'],score if m['isHomeTeam'] else score[::-1],m['minutesPlayed'],m['goals'],m['assists'],m['id']])
 values=[stats.get(k) for k in ['Matches','Goals','Assists','Minutes played']]
 if any(v is not None and (not isinstance(v,int) or v<0) for v in values):raise ValueError('invalid stats')
 if tm['teamName']==row['club'] and row['season']==league.get('season') and (values[0] or 0)<(row['stats'][0] or 0):raise ValueError('older player totals')
 info={x['title']:x['value'] for x in d['playerInformation']}
 loc=d['positionDescription']['primaryPosition']['label'].lower()
 pos='GK' if 'keeper' in loc else 'DF' if 'back' in loc or 'defend' in loc else 'MF' if 'midfield' in loc else 'FW' if loc in ['striker','forward','right winger','left winger'] else '–'
 profile=dict(team=tm['teamId'],pos=pos,height=info.get('Height',{}).get('numberValue'),no=info.get('Shirt',{}).get('numberValue'),foot=info.get('Preferred foot',{}).get('key'),starts=stats.get('Started'),shut=stats.get('Clean sheets'),conceded=stats.get('Goals conceded'))
 nxt=d.get('nextMatch') or {};st=nxt.get('status') or {}
 registration=row.get('registration') or {}
 if (registration.get('status','active')=='active' and not retired_fixture(nxt) and st.get('utcTime')
     and stamp(st['utcTime'])[:10]<=registration.get('until','9999-12-31')
     and not any(st.get(k) for k in ['started','finished','postponed','cancelled','matchDateTbd','matchTimeTbd']) and tm['teamId'] in (nxt['homeId'],nxt['awayId'])):
  profile['next']=[stamp(st['utcTime']),nxt['homeName'],nxt['awayName'],nxt['matchId']]
 profile['ratings']={str(m['id']):(m.get('ratingProps') or {}).get('rating') for m in d.get('recentMatches',[]) if m['id'] in {v[-1] for v in sorted(last,reverse=True)[:5]}}
 if row.get('kr'):row=dict(row,form=recent_form(d,tm['teamId']))
 return dict(row,clubKo=row.get("clubKo") if tm["teamName"]==row["club"] else None,profile=profile,alias=d['name'],club=tm['teamName'],slug=MAP.get(str(tm['teamId'])) or OVERSEAS_CLUBS.get(str(tm['teamId'])),league=league.get('leagueName') if stats else '',season=league.get('season') if stats else '',stats=values,recent=sorted(last,reverse=True)[:5],checked=TODAY)
def recent_form(d,team,limit=5):
 games=[]
 for m in d.get('recentMatches',[]):
  if retired_fixture(m):continue
  if m['teamId']!=team or 'friendl' in m['leagueName'].lower():continue
  if not str(m['id']).isdigit() or any(type(m.get(k))!=int for k in ('homeScore','awayScore','minutesPlayed')):continue
  scores=[m['homeScore'],m['awayScore']]
  if not m['isHomeTeam']:scores.reverse()
  role=('교체' if m.get('subbedIn') else '선발') if m.get('playedInMatch') else ('벤치' if m.get('onBench') else '미출전')
  rate=(m.get('ratingProps') or {}).get('rating')
  games.append(dict(date=stamp(m['matchDate']['utcTime'])[:10],opponent=m['opponentTeamName'],competition=m['leagueName'],score='–'.join(map(str,scores)),status=role,minutes=m['minutesPlayed'],goals=m.get('goals'),assists=m.get('assists'),rating=float(rate) if rate and re.fullmatch(r'[0-9]+(?:[.][0-9]+)?',str(rate)) else None,source='https://www.fotmob.com/match/'+str(m['id'])))
 return dict(source='https://www.fotmob.com/players/'+str(d['id']),games=sorted(games,key=lambda g:g['date'],reverse=True)[:limit])

def players():
 path=Path('players/atlas/pool.json')
 data=json.loads(path.read_text());rows=data['players'];n=0
 calendar=installed_calendar()
 with cf.ThreadPoolExecutor(max_workers=3) as pool:
  jobs=[pool.submit(player,r,calendar) for r in rows]
  for i,f in enumerate(jobs):
   try:
    new=f.result()
    if new['checked']<rows[i].get('checked',data['checked']):raise ValueError('older date')
    rows[i]=new;n+=1
   except Exception as e:print('Player unchanged',rows[i]['id'],str(e)[:100],file=sys.stderr)
 if n:
  path.write_text(compact(data))
 print('Players updated',n,'of',len(rows))

CUP_NAMES={"8633":"레알 마드리드","8634":"바르셀로나","9847":"PSG","10171":"코모","8603":"레알 베티스","9789":"도르트문트","8650":"리버풀","9768":"스포르팅","9825":"아스널","10252":"애스턴 빌라","8456":"맨시티","8637":"갈라타사라이","8636":"인테르","9773":"FC 포르투","8342":"클럽 브뤼헤","10205":"비야레알","8695":"페네르바흐체","9823":"바이에른 뮌헨","9906":"아틀레티코 마드리드","10260":"맨유","9728":"샤흐타르","9977":"LASK","10269":"슈투트가르트","8478":"비킹","9875":"나폴리","178475":"RB 라이프치히","8639":"릴","8402":"보되글림트","8686":"로마","8588":"랑스","8640":"PSV","7787":"슬라비아 프라하","8563":"AEK 아테네","10235":"페예노르트","951893":"사바흐","6019":"슬로반 브라티슬라바","9885":"유벤투스","8178":"레버쿠젠","9772":"벤피카","8678":"본머스","8222":"페렌츠바로시","8464":"NEC 네이메헌","7978":"위니옹 SG","10229":"AZ 알크마르","8638":"올림피아코스","8226":"호펜하임","10188":"베식타시","10013":"잘츠부르크","9826":"크리스털 팰리스","8564":"AC 밀란","8635":"안데를레흐트","6033":"빅토리아 플젠","9851":"렌","9748":"리옹","9925":"셀틱","8560":"레알 소시에다드","8632":"레프스키 소피아","8472":"선덜랜드","10156":"디나모 자그레브","8592":"마르세유","212820":"토렌스","4622":"첼레","8044":"오모니아","7753":"OFI 크레타","1957":"야기엘로니아","2182":"레흐 포즈난","10247":"스파르타 프라하","9910":"셀타 비고","10014":"슈투름 그라츠","8476":"릴레스트룀","9754":"하포엘 베르셰바","866109":"아라라트 아르메니아","915807":"내슈빌","960720":"인터 마이애미","6580":"뉴잉글랜드","6397":"시카고 파이어","1323940":"샬럿","191716":"필라델피아","6001":"콜럼버스","267810":"올랜도 시티","722265":"신시내티","6514":"뉴욕 레드불스","546238":"뉴욕 시티","56453":"토론토","773958":"애틀랜타","6602":"DC 유나이티드","161195":"CF 몽레알","307691":"밴쿠버","6399":"댈러스","1427963":"세인트루이스 시티","6603":"산호세","8259":"휴스턴","867280":"LAFC","307690":"포틀랜드","130394":"시애틀 사운더스","6606":"리얼 솔트레이크","207242":"미네소타","6637":"LA 갤럭시","8314":"콜로라도","1701119":"샌디에이고","1218886":"오스틴","6604":"스포팅 캔자스시티","4399":"FC 도쿄","8699":"가시와 레이솔","194011":"마치다 젤비아","6224":"산프레체 히로시마","4688":"비셀 고베","6581":"요코하마 F. 마리노스","6304":"가와사키 프론탈레","164739":"파지아노 오카야마","4397":"가시마 앤틀러스","6244":"우라와 레즈","8006":"나고야 그램퍼스","8542":"교토 상가","9756":"제프 유나이티드 지바","4426":"시미즈 에스펄스","162195":"미토 홀리호크","6582":"감바 오사카","4692":"세레소 오사카","6223":"도쿄 베르디","194016":"V바렌 나가사키","8270":"아비스파 후쿠오카"}
def validate_mls(data):
 # Require the reviewed clubs and the entire intra-conference schedule before
 # replacing either public feed. FotMob omits round numbers for this season.
 info=data['details']
 if seasons.validate_header('130',data)!=MLS_SEASON:
  if '/' not in info['selectedSeason']:raise ValueError('older MLS season')
  seasons.validate_source('130',data)
  groups=seasons.divisions('130',data)
  if len(groups)!=2 or not all(any(word in g['leagueName'] for g in groups) for word in ('Eastern','Western')):
   raise ValueError('incomplete MLS conferences')
  return
 if str(info['id'])!='130' or str(info['selectedSeason'])!=MLS_SEASON or str(info['latestSeason'])!=MLS_SEASON:
  raise ValueError('review MLS season')
 groups=data['table'][0]['data']['tables'][:2]
 divisions={}
 for g in groups:
  ids=[str(r['id']) for r in g['table']['all']]
  name=next((k for k,members in MLS_CONFERENCES.items() if set(ids)==members),None)
  if not name or len(ids)!=15 or name not in g['leagueName']:raise ValueError('review MLS conference')
  divisions.update(dict.fromkeys(ids,name))
 if len(divisions)!=30:raise ValueError('incomplete MLS table')
 seen=set();pairs=set();hosts=Counter();results={k:[] for k in divisions}
 for game in data['fixtures']['allMatches']:
  mid=str(game['id']);a,b=[str(game[k]['id']) for k in ('home','away')]
  if not mid.isdigit() or mid in seen or not re.fullmatch(r'/matches/[-a-zA-Z0-9/]+#'+mid,game['pageUrl']):
   raise ValueError('invalid MLS fixture ID')
  seen.add(mid)
  if a==b or a not in divisions or b not in divisions:raise ValueError('unknown MLS participant')
  st=game['status']
  if st.get('utcTime'):
   kickoff=dt.datetime.fromisoformat(st['utcTime'].replace('Z','+00:00'))
   if kickoff.tzinfo is None or not '2027-02'<=stamp(st['utcTime'])[:7]<='2027-06':
    raise ValueError('wrong MLS fixture season')
  elif not any(st.get(k) for k in ('cancelled','postponed','matchDateTbd')):
   raise ValueError('missing MLS kickoff')
  if st.get('finished') and not re.fullmatch(r'\d+ - \d+',st.get('scoreStr') or ''):
   raise ValueError('invalid MLS result')
  # Knockout fixtures, when published, must not count towards league totals.
  if game.get('round') and not str(game['round']).isdigit() and game['round']!='regular':continue
  pair=tuple(sorted((a,b)))
  if divisions[a]!=divisions[b] or pair in pairs:raise ValueError('invalid MLS pairing')
  pairs.add(pair);hosts[a]+=1
  if st.get('finished'):
   x,y=map(int,st['scoreStr'].split(' - '))
   results[a].append(x-y);results[b].append(y-x)
 if len(pairs)!=210 or any(hosts[k]!=7 for k in divisions):raise ValueError('incomplete MLS schedule')
 for g in groups:
  for row in g['table']['all']:
   margins=results[str(row['id'])]
   expected=(len(margins),sum(v>0 for v in margins),margins.count(0),sum(v<0 for v in margins),sum(margins))
   if tuple(row[field] for field in ('played','wins','draws','losses','goalConDiff'))!=expected:
    raise ValueError('MLS results and standings differ')
   if not row.get('deduction') and row['pts']!=row['wins']*3+row['draws']:
    raise ValueError('invalid MLS points')

def competition(n,data=None):
 d=data or page('/leagues/'+str(n)+'/overview','l'+str(n))
 season=seasons.validate_header(str(n),d)
 if n==130:validate_mls(d)
 else:seasons.validate_source(str(n),d)
 groups=[];names={}
 for g in seasons.divisions(str(n),d):
  rows=[]
  for team in g['table']['all']:
   k=str(team['id'])
   if k in names or not k.isdigit() or team['wins']+team['draws']+team['losses']!=team['played']:raise ValueError('invalid standings')
   names[k]=[CUP_NAMES.get(k,team['name']),MAP.get(k)]
   rows.append([k,team['played'],team['pts'],team['goalConDiff'],team['wins'],team['draws'],team['losses']])
  name=g['leagueName']
  if n==130:name=next(k for k in MLS_CONFERENCES if k in name)
  groups.append([name,rows])
 if n!=130 and len(names)!=seasons.SIZES[str(n)]:raise ValueError('missing clubs')
 games=[]
 for m in d['fixtures']['allMatches']:
  st=m['status']
  if st.get('cancelled') or st.get('postponed') or not st.get('utcTime'):continue
  if st.get('matchDateTbd') or st.get('matchTimeTbd'):continue
  a,b=[str(m[k]['id']) for k in ('home','away')]
  if a not in names or b not in names:continue
  if not re.fullmatch(r'/matches/[-a-zA-Z0-9/]+#\d+',m['pageUrl']):continue
  y=st.get('scoreStr') if st.get('finished') else ''
  if y and not re.fullmatch('[0-9]+ - [0-9]+',y):continue
  label=(m.get('round') or 'regular') if n==130 else m['round']
  games.append([stamp(st['utcTime']),a,b,y,str(label),m['pageUrl']])
 games.sort()
 if not games:raise ValueError('no fixtures')
 day=TODAY
 return dict(day=day,season=season,teams=names,groups=groups,games=[g for g in games if g[3]][-36:]+[g for g in games if not g[3]][:36])
def validate_transition(code,previous,nextdata):
 if previous['day']>TODAY:raise ValueError('newer local snapshot')
 if previous['season']!=nextdata['season']:
  if nextdata['season']!=seasons.successor(str(code),previous['season']):
   raise ValueError('unreviewed season transition')
  if code==130 and previous['season']=='2026' and set(previous['teams'])!=set(nextdata['teams']):raise ValueError('invalid sprint teams')
  return
 if set(previous['teams'])!=set(nextdata['teams']):raise ValueError('team change within season')
 counts=lambda d:{v[0]:v[1] for _,group in d['groups'] for v in group}
 current=counts(nextdata)
 if any(current.get(k,-1)<v for k,v in counts(previous).items()):raise ValueError('older data')

def cups():
 path=ROOT/'cups.json';old=json.loads(path.read_text()) if path.exists() else {}
 calendar=installed_calendar()
 with cf.ThreadPoolExecutor(max_workers=3) as pool:
  for n,f in {i:pool.submit(competition,i) for i in (42,73,130,223)}.items():
   try:
    nextdata=f.result();previous=old.get(str(n))
    if nextdata['season']!=calendar[str(n)]['season']:raise ValueError('waiting for calendar rollover')
    if previous:
     validate_transition(n,previous,nextdata)
     if dict(previous,day=TODAY)==nextdata:continue
    old[str(n)]=nextdata
   except Exception as e:print('Competition unchanged',n,str(e)[:120],file=sys.stderr)
 if len(old)!=4:raise ValueError('missing competition')
 path.write_text(compact(old))
 print('Additional competitions',len(old))

if __name__=='__main__':
 refresh()
 cups()
 if '--players' in sys.argv:players()
