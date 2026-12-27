// Match logs are ordered newest first. Select a window before checking
// individual fields, so a missing value cannot pull in an older match.
;(()=>{
 'use strict'
 const positions={FW:'공격수',MF:'미드필더',DF:'수비수',GK:'골키퍼'}
 const fields={
  FW:['goals','shots','onTarget','xg','boxTouches'],
  MF:['assists','chances','touches','passPct','recoveries'],
  DF:['tackles','interceptions','clearances','recoveries','passPct'],
  GK:['touches','passPct','clearances'],
  all:['goals','assists','touches','passPct']
 }
 const names={minutes:'출전 시간',rating:'평점',goals:'골',assists:'도움',shots:'슈팅',onTarget:'유효 슈팅',
  xg:'기대 득점',boxTouches:'박스 안 터치',chances:'기회 창출',touches:'볼 터치',passPct:'패스 성공률',
  tackles:'태클',interceptions:'가로채기',clearances:'걷어내기',recoveries:'볼 회수'}
 const played=g=>['선발','교체','교체 출전','출전'].includes(g.status)
 const known=v=>Number.isFinite(v)&&v>=0
 const totals=(rows,k)=>rows.reduce((n,g)=>n+g[k],0)
 const counts=k=>!['rating','minutes','passPct'].includes(k)
 function samples(games,key,rate){
  return games.filter(played).map(g=>g.stats||g).filter(stats=>{
   if(key==='passPct')return Number.isInteger(stats.passes)&&stats.passes>0&&Number.isInteger(stats.completed)&&stats.completed>=0&&stats.completed<=stats.passes
   if(key==='rating')return stats.rating>0&&stats.rating<=10&&known(stats.rating)
   return known(stats[key])&&(!rate||!counts(key)||known(stats.minutes)&&stats.minutes>0)
  })
 }
 function measure(rows,key,rate){
  const n=rows.length
  if(!n)return {n,value:null}
  // A one-pass cameo must not carry the same weight as a full game.
  if(key==='passPct')return {n,value:100*totals(rows,'completed')/totals(rows,'passes')}
  const sum=totals(rows,key)
  return {n,value:rate&&counts(key)?sum*90/totals(rows,'minutes'):sum/n}
 }
 function profile(games,pos,team,season,through){
  if(!team||!season)return null
  const rows=games.filter(g=>g.team===team&&g.season===season&&played(g)&&(!through||g.date<=through.date&&
   (g.date!==through.date||g.id===through.id||g.kickoff&&through.kickoff&&g.kickoff<through.kickoff)))
   .sort((a,b)=>(b.kickoff||b.date).localeCompare(a.kickoff||a.date))
  if(!rows.length)return null
  const windows=[rows.slice(0,5),rows.slice(0,10),rows]
  const keys=['minutes','rating',...(fields[pos]||fields.all)]
  return {size:windows.map(w=>w.length),rows:keys.map(key=>({key,cells:windows.map(w=>measure(samples(w,key),key))}))}
 }
 // If any source lists appearances only, every column uses appearances.
 // Do not compare a five-game fallback to another player's ten-game total.
 function align(side,histories,count){
  const only=side.some(p=>p.appearancesOnly)
  const scope=histories.map(games=>only?games.filter(played):games)
  const n=Math.min(count,...scope.map(games=>games.length))
  return {only,n,games:scope.map(games=>games.slice(0,n||count))}
 }
 function common(side,data,{rate,count}){
  const role=side.every(p=>p.pos===side[0].pos)?side[0].pos:null
  const keys=role&&fields[role]?fields[role]:['shots','onTarget','xg','chances','touches','passPct','tackles','interceptions']
  const rows=[]
  for(const key of keys){
   const sets=data.map(s=>samples(s.games,key,rate))
   const n=Math.min(...sets.map(g=>g.length))
   if(!n)continue
   // Use the same number of measured games in a recent comparison. A
   // season comparison covers the whole league season, with separate counts.
   rows.push({key,cells:sets.map(g=>measure(count?g.slice(0,n):g,key,rate))})
  }
  return rows
 }
 function node(tag,text){
  const item=document.createElement(tag)
  if(text!=null)item.textContent=text
  return item
 }
 function display(v,key){
  if(v==null)return '—'
  if(key==='passPct')return v.toFixed(1)+'%'
  if(key==='minutes')return v.toFixed(1)+'분'
  return v.toFixed(2)
 }
 function table(title,headers,rows,perPlayer=false){
  const grid=node('table')
  grid.setAttribute('aria-label',title)
  const head=grid.createTHead().insertRow(),body=grid.createTBody()
  for(const [label,sub] of [['항목'],...headers]){
   const th=node('th',label)
   th.scope='col'
   if(sub)th.append(node('small',sub))
   head.append(th)
  }
  for(const {key,cells} of rows){
   const tr=body.insertRow(),th=node('th',names[key])
   tr.dataset.field=key;th.scope='row';tr.append(th)
   const shared=perPlayer&&cells.every(c=>c.n===cells[0].n)
   if(shared)th.append(node('small',cells[0].n+'경기'))
   cells.forEach(({value,n},i)=>{
    const td=node('td',display(value,key))
    td.dataset.games=n
    if(n&&!shared&&(perPlayer||n!==headers[i][2]))td.append(node('small',n+'경기'))
    tr.append(td)
   })
  }
  return grid
 }
 function renderProfile(host,info,pos,through,scope='공식전'){
  const title=(positions[pos]?positions[pos]+' ':'')+'경기당 기록'
  host.classList.add('averages161')
  host.append(node(through?'summary':'h3',title+(through?' · 최근 5·10경기와 시즌 평균':'')))
  const headers=['최근 5경기','최근 10경기','시즌'].map((name,i)=>{
   const n=info.size[i]
   return [name,i===2||n<[5,10][i]?n+'경기':null,n]
  })
  host.append(table(title,headers,info.rows))
  const note=(through?'이 경기까지 ':'')+'같은 시즌에 이 팀에서 뛴 경기 중 '+scope+' 기준입니다. 항목별로 기록이 있는 경기만 평균에 넣고, 기록이 없으면 ‘—’로 표시합니다.'
  host.append(node('p',note))
 }
 function renderCommon(host,side,data,view){
  const rows=common(side,data,view)
  if(!rows.length)return
  const title=view.rate?'90분당 세부 기록':'경기당 세부 기록'
  const period=view.count?'각 항목은 기록이 있는 최근 경기 중 같은 수의 경기를 골라 비교합니다.':'선택한 대회에서 해당 기록이 있는 경기만 집계합니다.'
  const panel=node('section')
  panel.className='averages161'
  panel.append(node('h2',title),table(title,side.map(p=>[p.name]),rows,true),
   node('p',period+(rows.some(r=>r.key==='passPct')?' 패스 성공률은 총 성공 횟수를 총 시도 횟수로 나눈 값입니다.':'')))
  host.append(panel)
 }
 const api={profile,align,common,renderProfile,renderCommon}
 if(typeof module!=='undefined'&&module.exports)module.exports=api
 else window.ccAverages161=api
})()
