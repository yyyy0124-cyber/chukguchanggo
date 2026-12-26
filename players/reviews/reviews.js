(() => {
'use strict'
function reviewTools(){
 const h=x=>String(x??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
 const url=x=>typeof x==='string'&&/^https:\/\/[a-z0-9.-]+\/[^\s"<>]*$/i.test(x)
 const date=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\d$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x
 const pretty=d=>`${Number(d.slice(5,7))}월 ${Number(d.slice(8))}일 (${'일월화수목금토'[new Date(d).getUTCDay()]})`
 const num=x=>Number.isInteger(x)&&x>=0
 const on=g=>['선발','교체','출전'].includes(g.status)
 const pts=g=>on(g)?(g.goals??0)+(g.assists??0):0
 const rate=g=>on(g)&&Number.isFinite(g.rating)&&g.rating>0&&g.rating<=10?g.rating:null
 const total=(games,k)=>games.every(g=>!on(g)||num(g[k]))?games.reduce((n,g)=>n+(on(g)?g[k]:0),0):null
 const amount=(g,a)=>[g>0?g+'골':'',a>0?a+'도움':''].filter(Boolean).join(' ')
 function collect(ps){
  if(!Array.isArray(ps))throw Error('players')
  const players=[],entries=[],ids=new Set()
  for(const p of ps){
   if(!p||typeof p.id!=='string'||!/^(?:[a-z]+(?:-[a-z]+)*|[0-9]+)$/.test(p.id)||!p.name||!p.club||ids.has(p.id)||!url(p.form?.source)||!Array.isArray(p.form.games))continue
   const games=p.form.games.slice(0,5),l=p.latest,first=games[0]
   if(!first||l&&(l.date!==first.date||l.opponent!==first.opponent||l.score!==first.score))continue
   if(!games.every((g,i)=>g&&date(g.date)&&(!i||g.date<games[i-1].date)&&g.opponent&&g.competition&&/^\d{1,2}\s*[-–:]\s*\d{1,2}$/.test(g.score)&&[g.minutes,g.goals,g.assists].every(x=>x==null||num(x))&&(on(g)||['벤치','명단 제외','미출전'].includes(g.status))))continue
   ids.add(p.id);players.push(p)
   games.forEach((g,i)=>{
    const latest=i===0?l:null,r=latest?.review
    const report=r&&r.date===g.date&&r.opponent===g.opponent&&url(r.source)&&typeof r.summary==='string'&&r.summary.trim()?r:null
    const score=g.score.split(/\s*[-–:]\s*/)
    entries.push({p,g,score,latest,report,prior:games.slice(i+1)})
   })
  }
  if(!entries.length)throw Error('games')
  const days=[...new Set(entries.map(x=>x.g.date))].sort().reverse()
  return {players:players.sort((a,b)=>a.name.localeCompare(b.name,'ko')),entries,days,omitted:ps.length-players.length}
 }
 function analysis({g,prior}){
  if(!prior.length)return ''
  const span=[g,...prior],apps=span.filter(on),starts=span.filter(x=>x.status==='선발').length
  const goals=total(span,'goals'),assists=total(span,'assists')
  const streak=fn=>{let n=0;for(const x of span){if(!fn(x))break;n++}return n}
  const scored=streak(x=>on(x)&&x.goals>0),points=streak(x=>pts(x)>0),started=streak(x=>x.status==='선발'),out=streak(x=>!on(x))
  const facts=[]
  if(scored>=2)facts.push(scored+'경기 연속 골')
  else if(points>=2)facts.push(points+'경기 연속 공격포인트')
  else if(started>=2)facts.push(started+'경기 연속 선발')
  else if(out>=2)facts.push(out+'경기 연속 미출전')
  else if(on(g)&&!on(prior[0])&&prior.some(on))facts.push((prior.findIndex(on)+1)+'경기 만에 출전')
  else if(g.status==='선발'&&prior[0].status!=='선발'&&prior[0].status!=='출전')facts.push('직전 경기 '+(on(prior[0])?prior[0].status+' 출전':'미출전')+' 후 선발')
  else facts.push(span.length+'경기 중 '+apps.length+'경기 출전'+(starts?' ('+starts+'선발)':''))
  if(goals!==null&&assists!==null&&goals+assists)facts.push(span.length+'경기 합계 '+amount(goals,assists))
  const before=prior.filter(on)
  const mins=total(before,'minutes')
  if(on(g)&&num(g.minutes)&&before.length>=2&&mins!==null){
   const avg=Math.round(mins/before.length)
   facts.push('이전 '+before.length+'회 출전 평균 '+avg+'분 → 이번 '+g.minutes+'분')
  }else if(!on(g)&&before.length){
   const last=before[0]
   facts.push('앞선 출전은 '+last.date.slice(5).replace('-','.')+' '+last.opponent+'전'+(num(last.minutes)?' '+last.minutes+'분':''))
  }
  return facts.join(' · ')
 }
 function group(rows){
  const map=new Map()
  for(const row of rows){
   const {p,g,score}=row
   const teams=[[p.club,score[0]],[g.opponent,score[1]]].sort((a,b)=>a[0].localeCompare(b[0],'ko'))
   const key=JSON.stringify([g.date,g.competition,teams])
   if(!map.has(key))map.set(key,[])
   map.get(key).push(row)
  }
  const weight=({g})=>pts(g)*100+(on(g)?20:0)+(rate(g)||0)
  return [...map.values()].map(xs=>xs.sort((a,b)=>weight(b)-weight(a))).sort(([a],[b])=>b.g.date.localeCompare(a.g.date)||weight(b)-weight(a))
 }
 function player(row,multi,single){
  const {p,g,latest,report}=row
  const profile='/players/'+(/^\d+$/.test(p.id)?'atlas/':'')+p.id+'/#form'
  const source=new Map()
  function add(u,label){if(url(u)&&!source.has(u))source.set(u,label)}
  add(latest?.source||g.source,'경기 기록')
  add(report?.source,'요약 출처')
  add(p.form.source,'풋몹')
  const links=[...source].map(([u,label])=>`<a href="${h(u)}" rel="noopener noreferrer" target="_blank">${label} ↗</a>`).join('')
  const role=on(g)?g.status+(num(g.minutes)?' '+g.minutes+'분':''):g.status==='벤치'?'벤치 · 미출전':g.status
  const insight=analysis(row)
  return `<section class="player" data-player="${p.id}">
  <div class="identity"><h3><a href="${profile}">${h(p.name)}</a>${multi?`<small>${h(p.club)}</small>`:''}</h3>
  ${rate(g)!==null?`<span class="rating">풋몹 <b>${rate(g).toFixed(1)}</b></span>`:on(g)?'<small>평점 없음</small>':''}</div>
  <div class="role">${role}${pts(g)?`<strong>${amount(g.goals,g.assists)}</strong>`:''}</div>
  ${report?`<p>${h(report.summary)}</p>`:''}
  ${insight?`<div class="form"><b>출전 흐름</b> ${h(insight)}</div>`:''}
  <div class="bottom"><div>${latest?'<a href="/match/?player='+encodeURIComponent(p.id)+'&amp;date='+encodeURIComponent(g.date)+'">경기 상세 →</a>':''}<a href="/players/analysis/?player=${encodeURIComponent(p.id)}&amp;game=${g.date}">개인 분석 →</a>${links}</div><a href="${single?profile:'?player='+p.id}">${single?'선수 기록':'최근 경기 분석'} →</a></div></section>`
 }
 function card(xs,single){
  const [{p,g,score}]=xs
  return `<article><div class="meta"><span>${h(g.competition)}</span><a href="?date=${g.date}">${pretty(g.date)} →</a></div>
  <h2><span>${h(p.club)}</span><b>${score.join(' – ')}</b><span>${h(g.opponent)}</span></h2>
  ${xs.map(x=>player(x,xs.length>1,single)).join('')}</article>`
 }
 function render(data,opts={},saved=new Set()){
  const {entries,players,days}=data
  const person=players.find(p=>p.id===opts.player)
  const savedDate=!opts.date&&opts.filter==='saved'&&saved.size?days.find(d=>entries.some(x=>x.g.date===d&&saved.has(x.p.id))):null
  const day=days.includes(opts.date)?opts.date:savedDate||days[0]
  const filter=['played','points','saved'].includes(opts.filter)?opts.filter:'all'
  const base=entries.filter(({g,p})=>person?p.id===person.id:g.date===day)
  const rows=base.filter(({p,g})=>filter==='played'?on(g):filter==='points'?pts(g)>0:filter==='saved'?saved.has(p.id):true)
  const matches=group(rows),games=rows.map(x=>x.g),apps=games.filter(on)
  const stats=[['경기',matches.length],['출전',apps.length+(person?'회':'명')],['득점',total(games,'goals')??'—'],['도움',total(games,'assists')??'—']]
  const line=person?`${h(person.name)} · 최근 ${base.length}경기`:pretty(day)+' 경기 리뷰'
  const invalid=opts.player&&!person||!person&&opts.date&&!days.includes(opts.date)
  const title=invalid?'<p class="alert">요청한 기록이 최근 5경기 범위에 없어 가장 최근 날짜를 표시합니다.</p>':''
  const shown=filter==='all'?'전체':filter==='points'?'공격포인트':filter==='played'?'출전 선수':'관심 선수'
  const intro=`<div class="summary"><div class="kicker"><span>${person?h(person.club):day.slice(0,4)+'년 · 한국시간'}</span><span>${shown}</span></div><h2>${line}</h2>
  <dl>${stats.map(([label,n])=>`<div><dt>${label}</dt><dd>${n}</dd></div>`).join('')}</dl></div>`
  const empty=`<div class="empty">${filter==='saved'&&!saved.size?'아직 관심 선수가 없어요. <a href="/players/korean/?edit=1">관심 선수 고르기 →</a>':'조건에 맞는 기록이 없어요.'} <a href="${person?'?player='+person.id:'?date='+day}">전체 보기 →</a></div>`
  const heading=matches.length?intro+`<div class="cards">${matches.map(xs=>card(xs,!!person)).join('')}</div>`:empty
  return {html:title+heading,count:matches.length,day,person,filter,rows}
 }
 return {collect,analysis,group,render,pretty,h}
}
function startReviews(){
 const tools=reviewTools(),$=id=>document.getElementById(id)
 const controls=$('controls'),day=$('date'),player=$('player'),board=$('board')
 const filters=controls.querySelectorAll('button[data-filter]')
 let data,previous,stamp=0,busy=false
 function state(){
  const q=new URLSearchParams(location.search)
  return {date:q.get('date'),player:q.get('player'),filter:q.get('filter')}
 }
 function paint(){
  if(!data)return
  const saved=new Set((window.ccFavorites?.chosen(data.players)||[]).map(p=>p.id))
  const view=tools.render(data,state(),saved)
  day.value=view.person?'':view.day
  player.value=view.person?.id||''
  for(const b of filters)b.setAttribute('aria-pressed',String(view.filter===b.dataset.filter))
  board.innerHTML=view.html
  $('count').textContent=`${view.person?.name||tools.pretty(view.day)} · 경기 ${view.count}건`
  $('omitted').textContent=data.omitted?data.omitted+'명은 기록을 확인 중이라 집계에서 제외했어요.':''
  controls.hidden=false
 }
 function change(next){
  const q=new URLSearchParams()
  if(next.player)q.set('player',next.player)
  else if(next.date)q.set('date',next.date)
  if(next.filter&&next.filter!=='all')q.set('filter',next.filter)
  const path=location.pathname+(q.size?'?'+q:'')
  if(path!==location.pathname+location.search)history.pushState(null,'',path)
  paint()
  if(typeof window.gtag==='function')window.gtag('event','match_review_filter',{player_id:next.player||'all',match_date:next.date||'latest',review_filter:next.filter||'all'})
 }
 player.onchange=()=>change({player:player.value})
 day.onchange=()=>change({date:day.value})
 for(const b of filters)b.onclick=()=>{
  const current=state()
  change({player:player.value,date:player.value?null:(current.date||current.filter==='saved'?day.value:null),filter:b.dataset.filter})
 }
 window.addEventListener('popstate',paint)
 document.addEventListener('cc-favorites',paint)
 async function refresh(){
  if(busy||data&&document.hidden||Date.now()-stamp<60000)return
  busy=true
  try{
   const res=await fetch('/players/overseas.json',{cache:'no-cache'})
   if(!res.ok)throw Error()
   const players=(await res.json()).players
   const raw=JSON.stringify({players:players.concat(await window.ccExtraPlayers40())})
   if(raw!==previous){
    data=tools.collect(JSON.parse(raw).players)
    day.replaceChildren(new Option('날짜별 보기',''),...data.days.map(d=>new Option(d.slice(0,4)+' · '+tools.pretty(d),d)))
    player.replaceChildren(new Option('선수별 보기',''),...data.players.map(p=>new Option(p.name,p.id)))
    paint()
    previous=raw
   }
   $('error').hidden=true;stamp=Date.now()
  }catch{$('error').hidden=false;stamp=0}
  finally{busy=false}
 }
 $('retry').onclick=refresh
 document.addEventListener('visibilitychange',refresh)
 setInterval(refresh,60000)
 refresh()
}
startReviews()
})()
