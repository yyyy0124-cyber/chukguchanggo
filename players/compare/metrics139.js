// Pure calculations shared by the comparison table and the saved card.
;(()=>{
'use strict'
const slots=['left','right','third','fourth']
const positions={FW:'공격수',MF:'미드필더',DF:'수비수',GK:'골키퍼'}
const known=n=>Number.isInteger(n)&&n>=0
const validDate=d=>/^\d{4}-\d\d-\d\d$/.test(d)
const played=g=>['선발','교체','출전'].includes(g.status)
const rated=g=>played(g)&&Number.isFinite(g.rating)&&g.rating>0&&g.rating<=10
const per90=(value,minutes)=>Number.isFinite(value)&&minutes>0?value*90/minutes:null
const fmt=(n,decimal=false)=>Number.isFinite(n)?n.toLocaleString('ko-KR',{minimumFractionDigits:decimal?2:0,maximumFractionDigits:2}):'—'
const ko=text=>globalThis.ccKo44?.(text)||text
const playerPath=p=>p.international?'/players/atlas/#'+p.id:'/players/'+(p.extra?'atlas/':'')+p.id+'/'
const leagueNames={'2. Bundesliga':'독일 2부','Liga Portugal':'프리메이라리가','Süper Lig':'튀르키예 쉬페르리그','3. Liga':'독일 3부','Major League Soccer':'MLS','Premier League 2':'프리미어리그 2',Bundesliga:'분데스리가'}
const competitions={...leagueNames,'Premier League':'프리미어리그',LaLiga:'라리가','Champions League':'챔피언스리그','Serie A':'세리에 A','Ligue 1':'리그 1','Europa League':'유로파리그','DFB Pokal':'DFB 포칼','Conference League':'콘퍼런스리그',MLS:'MLS','EFL Cup':'리그컵','Copa del Rey':'국왕컵','Saudi Pro League':'사우디 프로리그',Supercoppa:'수페르코파','FIFA Intercontinental Cup':'FIFA 인터콘티넨털컵','Super Cup':'슈퍼컵','AFC Champions League Elite':'AFC 챔피언스리그 엘리트','Coppa Italia':'코파 이탈리아'}
function internationalGames(p,history){
 if(p.kr||!history?.games?.length||!Array.isArray(history.games)||history.games.length>10)return
 const anchor=[p.profile?.team,p.recent,p.recent.map(row=>p.profile?.ratings?.[row[6]]??null)]
 if(JSON.stringify(history.anchor)!==JSON.stringify(anchor))return
 if(!history.games.every((r,i)=>Array.isArray(r)&&r.length===12&&validDate(r[0])&&(!i||r[0]<history.games[i-1][0])&&known(r[1])&&r[2]&&known(r[6])))return
 return history.games.map(([date,id,opponent,competition,score,status,minutes,goals,assists,rating,yellow,red])=>({
  date,id,opponent,competition:competitions[competition]||competition,score,status,minutes,goals,assists,rating,yellow,red
 }))
}
function roster(core,pool,international={}){
 if(!Array.isArray(core)||core.length<2||!core.every(p=>/^[a-z-]+$/.test(p.id)&&p.name&&p.club&&p.season&&[p.starts,p.subs,p.goals,p.assists].every(known)))throw Error('roster')
 const players=core.map(p=>({...p,apps:p.starts+p.subs}))
 for(const p of pool||[]){
  if(!/^\d+$/.test(p.id)||!p.name||!Array.isArray(p.stats)||!Array.isArray(p.recent))continue
  const [apps,goals,assists,minutes]=p.stats,starts=p.profile?.starts
  const supplement=internationalGames(p,international[p.id])
  const registered=supplement||p.form?.games
  const games=registered?.length?registered:p.recent.map(([date,opponent,score,minutes,goals,assists,key])=>({
   date,opponent,score:score?.join('–'),minutes,goals,assists,rating:Number(p.profile?.ratings?.[key])||null,competition:'공식전',status:'출전'
  }))
  players.push({id:p.id,name:p.name,extra:true,international:!p.kr,registration:p.registration,club:p.clubKo||ko(p.club),league:competitions[p.league]||p.league||'',season:p.season||'시즌 미확인',checked:p.checked,pos:p.profile?.pos,
   apps,starts:known(starts)&&known(apps)&&apps>=starts?starts:null,subs:known(starts)&&known(apps)&&apps>=starts?apps-starts:null,minutes,goals,assists,form:{games},appearancesOnly:!registered?.length})
 }
 if(new Set(players.map(p=>p.id)).size!==players.length)throw Error('duplicate')
 return players
}
function selection(players,q){
 const get=id=>players.find(p=>p.id===id)
 const first=get(q.get('left'))||get('son-heung-min')||players[0]
 const second=[get(q.get('right')),get('lee-kang-in'),get('son-heung-min'),...players].find(p=>p&&p!==first)
 const side=[first,second]
 for(const k of slots.slice(2)){
  const p=get(q.get(k))
  if(p&&!side.includes(p))side.push(p)
 }
 return side
}
function parse(q){
 const mode=q.get('mode')
 const scope=q.get('scope')
 return {...(['all','cup'].includes(scope)?{scope}:{}),count:mode==='recent10'?10:mode==='recent'?5:0,rate:mode==='90'||q.get('rate')==='90'}
}
function href(side,{count,rate,scope}){
 const q=new URLSearchParams(side.map((p,i)=>[slots[i],p.id]))
 if(!count&&['all','cup'].includes(scope))q.set('scope',scope)
 if(count)q.set('mode',count===10?'recent10':'recent')
 if(rate)q.set(count?'rate':'mode','90')
 return '/players/compare/?'+q
}
function historyFor(p,record){
 const byDay=new Map()
 const games=p.form?.games
 if(Array.isArray(games)&&(!p.latest||games[0]?.date===p.latest.date&&games[0]?.opponent===p.latest.opponent&&games[0]?.score===p.latest.score)){
  for(const g of games)if(validDate(g?.date)&&g.opponent)byDay.set(g.date,{...g,competition:typeof g.competition==='string'?g.competition:'공식전'})
 }
 // Only use the same player's archive. A mismatching final score is not
 // evidence that two rows on the same day describe the same fixture.
 if(record?.id===p.id&&Array.isArray(record.games)){
  for(const g of record.games){
   if(!validDate(g?.date)||!g.opponent||!g.stats)continue
   const old=byDay.get(g.date)
   if(old&&old.score!==g.score)continue
   byDay.set(g.date,{...g,...g.stats})
  }
 }
 return [...byDay.values()].sort((a,b)=>b.date.localeCompare(a.date))
}
function tally(p,history,count,scopedGames){
 const games=count?history.slice(0,count):scopedGames||history.filter(g=>g.club===p.club&&g.season?.replace(/\/20/,'/')===p.season?.replace(/\/20/,'/')&&p.league&&g.competition?.endsWith(p.league))
 const apps=games.filter(played)
 const sum=k=>games.length&&apps.every(g=>known(g[k]))?apps.reduce((n,g)=>n+g[k],0):null
 const starters=games.length&&apps.every(g=>['선발','교체'].includes(g.status))?apps.filter(g=>g.status==='선발').length:null
 const recent={apps:games.length?apps.length:null,starts:starters,subs:known(starters)?apps.length-starters:null,minutes:sum('minutes'),goals:sum('goals'),assists:sum('assists')}
 const raw=count?recent:p
 const values={games}
 for(const k of ['apps','starts','subs','minutes','goals','assists'])values[k]=known(raw[k])?raw[k]:null
 const {goals,assists,minutes,starts}=values
 values.points=known(goals)&&known(assists)?goals+assists:null
 values.perGame=values.apps&&values.points!=null?values.points/values.apps:null
 values.per90=per90(values.points,minutes)
 values.startRate=values.apps&&known(starts)?starts*100/values.apps:null
 values.avgMinutes=values.apps&&known(minutes)?minutes/values.apps:null
 const ratings=apps.filter(rated)
 values.rated=ratings.length
 values.rating=ratings.length?ratings.reduce((n,g)=>n+Math.round(g.rating*10),0)/(10*ratings.length):null
 const full=apps.filter(g=>g.minutes>=90&&/^\d+[–-]\d+$/.test(g.score))
 values.full=full.length
 values.clean=full.length?full.filter(g=>/[–-]0$/.test(g.score)).length:null
 values.against=full.length?full.reduce((n,g)=>n+Number(g.score.split(/[–-]/)[1]),0):null
 return values
}
function mainRows(count,rate){
 const rows=[['apps','출전'],['starts','선발'],['subs','교체 출전'],['minutes','출전 시간'],['goals','골'],['assists','도움'],['points','공격P']]
 if(count)rows.push(['rating','평균 평점'])
 if(!rate)rows.push(['perGame','경기당 공격P'],['per90','90분당 공격P'])
 return rows
}
function cell(s,k,rate){
 if(rate&&['goals','assists','points'].includes(k))return fmt(per90(s[k],s.minutes),true)
 const unit={minutes:'분',avgMinutes:'분',startRate:'%'}[k]||''
 return fmt(s[k],['per90','perGame','rating'].includes(k))+(Number.isFinite(s[k])?unit:'')
}
function positionRows(p,s,rate){
 let rows=[]
 const add=(label,value,n)=>{if(value!=null)rows.push([label,value,n])}
 const base=(label,k)=>add(label,cell(s,k,false))
 const attack=(label,k)=>add(label+(rate?' / 90분':''),cell(s,k,rate))
 const measured=(label,k)=>{
  const games=s.games.filter(g=>played(g)&&Number.isFinite(g[k])&&g[k]>=0&&(!rate||g.minutes>0))
  if(!games.length)return
  const value=games.reduce((n,g)=>n+g[k],0)
  add(label+(rate?' / 90분':''),fmt(rate?per90(value,games.reduce((n,g)=>n+g.minutes,0)):value),games.length)
 }
 if(p.pos==='DF'||p.pos==='GK'){
  base('선발 비율','startRate')
  base('경기당 출전','avgMinutes')
  if(p.pos==='DF'){
   measured('태클','tackles')
   measured('가로채기','interceptions')
   measured('걷어내기','clearances')
   measured('볼 회수','recoveries')
  }
  if(s.full){
   add('팀 무실점',s.clean+'회',s.full)
   add('팀 실점',s.against+'골',s.full)
  }
 }else if(p.pos==='MF'){
  attack('도움','assists')
  attack('공격P','points')
  measured('기회 창출','chances')
  measured('볼 터치','touches')
  measured('볼 회수','recoveries')
 }else{
  attack('골','goals')
  attack('공격P','points')
  measured('슈팅','shots')
  measured('유효 슈팅','onTarget')
  measured('기대 득점','xg')
 }
 if(['MF','DF'].includes(p.pos)){
  const passes=s.games.filter(g=>played(g)&&g.passes>0&&known(g.completed)&&g.completed<=g.passes)
  if(passes.length)add('패스 성공률',fmt(passes.reduce((n,g)=>n+g.completed,0)*100/passes.reduce((n,g)=>n+g.passes,0))+'%',passes.length)
 }
 if(!['DF','GK'].includes(p.pos))base('선발 비율','startRate')
 if(s.games.length&&s.games.every(g=>known(g.yellow)&&known(g.red))){
  const yellow=s.games.reduce((n,g)=>n+g.yellow,0)
  const red=s.games.reduce((n,g)=>n+g.red,0)
  if(yellow||red)add('경고 · 퇴장',yellow+' · '+red,s.games.length)
 }
 return rows
}
const api={slots,positions,known,played,rated,per90,fmt,ko,playerPath,roster,selection,parse,href,historyFor,tally,mainRows,cell,positionRows}
if(typeof module!=='undefined'&&module.exports)module.exports=api
else window.ccCompare139=api
})()
