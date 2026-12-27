(()=>{"use strict";
const registrationLabel=p=>['out_of_contract','pending'].includes(p.registration?.status)?p.registration.label||'소속팀 확인 중':''
function formView(p,h){
 const form=p.form
 const validURL=u=>typeof u==='string'&&/^https:\/\/[a-z0-9.-]+\//i.test(u)
 const empty='<p id="form" class="note">최근 경기 기록을 확인하고 있어요.</p>'
 if(!Array.isArray(form?.games)||!form.games.length||!validURL(form.source))return empty
 const games=form.games.slice(0,5)
 const first=games[0],latest=p.latest
 if(latest&&(!first||first.date!==latest.date||first.opponent!==latest.opponent||first.score!==latest.score))return empty
 const played=g=>['선발','교체','출전'].includes(g.status)
 const num=n=>n==null||Number.isInteger(n)&&n>=0
 if(!games.every((g,i)=>g&&/^\d{4}-\d{2}-\d{2}$/.test(g.date)&&(!i||games[i-1].date>g.date)&&g.competition&&g.opponent&&typeof g.score==='string'&&[g.minutes,g.goals,g.assists].every(num)&&(played(g)||['벤치','명단 제외','미출전'].includes(g.status))))return empty
 const point=g=>played(g)&&Number.isFinite(g.rating)&&g.rating>0&&g.rating<=10?g.rating:null
 const rated=games.map(point).filter(r=>r!==null)
 const apps=games.filter(played)
 const sum=k=>apps.every(g=>g[k]!=null)?apps.reduce((total,g)=>total+g[k],0):null
 const avg=rated.length?(Math.round(rated.reduce((v,x)=>v+Math.round(x*10),0)*10/rated.length)/100).toFixed(2):'—'
 const date=g=>g.date.slice(5).replace('-','.')
 const role=g=>played(g)?g.status+(g.minutes==null?'':' '+g.minutes+'분'):g.status
 const stats=g=>!played(g)?'—':g.goals==null||g.assists==null?'미확인':g.goals+'골 '+g.assists+'도움'
 const rate=g=>point(g)!=null?point(g).toFixed(1):played(g)?'평점 없음':'미출전'
 const link=(url,txt)=>`<a href="${h(url)}" target="_blank" rel="noopener noreferrer">${txt} ↗</a>`
 const chronological=games.slice().reverse()
 const floor=Math.max(0,Math.min(4,Math.floor((Math.min(10,...rated)-0.2)/2)*2))
 const x=i=>(i+.5)*100/games.length
 const y=r=>(10-r)*100/(10-floor)
 const grid=[]
 for(let r=10;r>=floor;r-=2)grid.push(`<i style="top:${y(r)}%"><span>${r}</span></i>`)
 const lines=chronological.map((g,i)=>{
  const prev=i?point(chronological[i-1]):null
  return prev==null||point(g)==null?'':`<line x1="${x(i-1)}" y1="${y(prev)}" x2="${x(i)}" y2="${y(point(g))}" vector-effect="non-scaling-stroke"/>`
 }).join('')
 const detail=g=>[date(g)+' '+h(g.opponent)+'전',role(g),played(g)?(point(g)==null?'평점 없음':rate(g)+'점'):''].filter(Boolean).join(' · ')
 const ceiling=Math.max(90,Math.ceil(Math.max(...apps.map(g=>g.minutes||0))/30)*30)
 const timeGrid=Array.from({length:4},(_,i)=>`<i style="top:${100*i/3}%"><span>${ceiling-i*ceiling/3}</span></i>`).join('')
 const marks=chronological.map((g,i)=>{
  const r=point(g),pos=r==null?50:y(r)
  const minutes=played(g)&&g.minutes!=null?`<span class="pf-bar" style="height:${g.minutes*100/ceiling}%"><b>${g.minutes}분</b></span>`:`<span class="fm-gap pf-missing"><b>${played(g)?'미확인':'미출전'}</b></span>`
  return `<button type="button" data-game="${g.date}" aria-pressed="${g===first}" aria-label="${detail(g)}"><span class="pf-point ${r==null?'fm-gap':'fm-dot'}" style="top:${pos}%"><b>${r==null?(played(g)?'없음':'미출전'):r.toFixed(1)}</b></span>${minutes}<time datetime="${g.date}">${date(g)}</time></button>`
 }).join('')
 const chart=`<div class="fm-chart" role="group" aria-label="날짜별 경기 기록"><div class="pf-time-grid" aria-hidden="true">${timeGrid}</div><div class="pf-rate-grid" aria-hidden="true">${grid.join('')}<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines}</svg></div>${marks}</div>`
 const rows=games.map(g=>`<tr data-row="${g.date}"${g===first?' class="fm-current"':''}><th scope="row"><small>${date(g)} · ${h(g.competition)}</small><a href="/match/?player=${encodeURIComponent(p.id)}&date=${g.date}">${h(g.opponent)} →</a></th><td>${h(g.score)}</td><td>${role(g)}<small>${stats(g)}</small></td><td>${point(g)==null?(played(g)?'없음':'—'):rate(g)}</td></tr>`).join('')
 const contributions=[sum('goals')==null?'':sum('goals')+'골',sum('assists')==null?'':sum('assists')+'도움'].filter(Boolean)
 const metric=rated.length?'rating':'minutes'
 return `<section class="fm" id="form" aria-labelledby="fm-title" data-metric="${metric}">
 <div class="pf-heading"><h2 id="fm-title">최근 ${games.length}경기</h2><span>소속팀 공식전 · 한국시간</span></div>
 <div class="box fm-box"><div class="pf-graph">
 <div class="pf-switch" role="group" aria-label="그래프 기준"><button type="button" data-metric="rating" aria-pressed="${metric==='rating'}">풋몹 평점</button><button type="button" data-metric="minutes" aria-pressed="${metric==='minutes'}">출전 시간</button></div>
 <div class="fm-head"><strong class="pf-rating">${rated.length?'평균 <b>'+avg+'</b>점':'평점 없음'}</strong><strong class="pf-minutes">총 <b>${sum('minutes')??'—'}</b>분</strong><span>${[apps.length+'경기 출전',...contributions].join(' · ')}</span></div>
 ${chart}<p class="fm-selection" role="status">${detail(first)}</p></div>
 <div class="pf-table"><table aria-label="경기별 출전과 평점, 소속팀 점수 먼저"><thead><tr><th>날짜 · 상대</th><th>결과</th><th>출전 · 공격</th><th>평점</th></tr></thead><tbody>${rows}</tbody></table>
 <p class="fm-foot">소속팀 점수 먼저${rated.length?' · 평점 평균은 '+rated.length+'경기 기준':''}　${link(form.source,'풋몹 기록')}</p></div></div></section>`
}
function ranking(players,sort,pos,season,h,go,feed,view){
 const ratings=new Map(players.map(p=>{
  if(p.extra)return [p,{count:p.avg.length,avg:p.avg.length?Math.round(100*p.avg.reduce((x,v)=>x+v,0)/p.avg.length)/100:null}]
  const form=p.form,first=form?.games?.[0],last=p.latest
  const ready=first&&last&&last.date===first.date&&last.score===first.score&&last.opponent===first.opponent&&/^https:\/\//.test(form.source)
  const rated=ready?form.games.slice(0,5).filter(g=>['선발','교체','출전'].includes(g.status)&&Number.isFinite(g.rating)&&g.rating>0&&g.rating<=10):[]
  return [p,{count:rated.length,avg:rated.length?Math.round(rated.reduce((a,g)=>a+Math.round(g.rating*10),0)*10/rated.length)/100:null}]
 }))
 const metrics={ga:['공격포인트',x=>x.goals==null||x.assists==null?null:x.goals+x.assists],apps:['출전',x=>x.extra?x.apps:x.starts+x.subs],goals:['골',x=>x.goals],assists:['도움',x=>x.assists],starts:['선발',x=>x.starts],minutes:['출전 시간',x=>x.minutes??null],rating:['최근 평점',x=>ratings.get(x).avg]}
 const list=players.filter(x=>(pos==='all'||x.pos===pos)&&(!season||season==='all'||x.season===season))
 const [label,value]=metrics[sort]||['이름',()=>0]
 const byName=(a,b)=>a.name.localeCompare(b.name,'ko')
 list.sort((a,b)=>(value(b)??-1)-(value(a)??-1)||byName(a,b))
 if(!list.length)return '<div class="box rank-empty">조건에 맞는 선수가 없어요. <button type="button" data-clear-rank>전체 보기</button></div>'
 const saved=new Set(view.ccFavorites?.chosen(players).map(p=>p.id)||[])
 let rank=0
 const rows=list.map((x,i)=>{
  const v=value(x),rating=ratings.get(x)
  if(i===0||v!==value(list[i-1]))rank=i+1
  const tied=i+1!==rank||(list[i+1]&&value(list[i+1])===v)
  const number=sort==='name'||v==null?'':`<span class="place${rank<=3?' podium':''}" aria-label="${tied?'공동 ':''}${rank}위">${rank}</span>`
  const main=sort==='name'?'ga':sort
  const cell=key=>{
    const [name,calc]=metrics[key],n=calc(x)
    const val=n==null?'—':key==='rating'?n.toFixed(2):key==='minutes'?n.toLocaleString('ko-KR')+'분':n
    return `<span${main===key?' class="selected28"':''}>${name}<b>${val}</b></span>`
  }
  const fields=[main,...['ga','apps','goals','assists'].filter(k=>k!==main)].slice(0,4)
  return {saved:saved.has(x.id),html:`<a href="${go(x)}" class="rank-row">${number}<span class="identity"><i aria-hidden="true">${h(x.pos)}</i><strong>${h(x.name)}</strong><small>${h(registrationLabel(x)||x.club)} · ${h(x.season)}</small></span>
  <span class="stats28">${fields.map(cell).join('')}</span>
  <span class="meta28">${sort==='rating'?'평점 '+rating.count+'경기':x.minutes==null?'출전 시간 미확인':x.minutes.toLocaleString('ko-KR')+'분'} · ${sort==='rating'?'정규리그 '+(x.goals??'–')+'골 '+(x.assists??'–')+'도움':rating.count?'최근 평점 '+rating.avg.toFixed(2):'최근 평점 없음'}<b>상세 ↗</b></span></a>`}
 })
 const pinned=rows.filter(r=>r.saved)
 const group=items=>'<div class="cards28">'+items.map(r=>r.html).join('')+'</div>'
 const sections=pinned.length&&pinned.length<rows.length?'<div class="pin28">★ 관심 선수</div>'+group(pinned)+'<div class="pin28">다른 선수</div>'+group(rows.filter(r=>!r.saved)):group(rows)
 const news=list.flatMap(x=>x.news.map(n=>({...n,name:x.name}))).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,20)
 return `<div class="rank-count" role="status">${label}${sort==='name'?'순':' 순위'} · ${list.length}명${news.length?'<a href="#updates112">최근 소식 ↓</a>':''}</div>${sections}
 <p class="note">최근 평점은 최대 5경기의 풋몹 평점 평균입니다. 기록 미확인 항목은 순위에서 제외합니다. 출전 시간·골·도움은 정규리그 기준입니다.</p>
 ${news.length?'<h2 id="updates112">최근 소식</h2><div class="box">'+feed(news,true)+'</div>':''}`
}
function render(players,id,sort='ga',pos='all',season='all',view=window){
 const h=v=>String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
 const href=v=>/^https:\/\/[a-z0-9.-]+\//i.test(v)?h(v):'#'
 const fmt=d=>h(d).replace(/-/g,'.')
 const apps=p=>p.starts+p.subs, points=p=>p.goals==null||p.assists==null?null:p.goals+p.assists
 const go=p=>p.extra?'/players/atlas/'+p.id+'/':'/players/'+h(p.id)+'/'
 const p=players.find(x=>x.id===id)
 const names={FW:'공격수',MF:'미드필더',DF:'수비수',GK:'골키퍼'}
 const feed=(a,hub=false)=>a.map(({name,date,url,source,title})=>`<a class="story" href="${href(url)}" target="_blank" rel="noopener noreferrer"><small>${hub?'<b>'+h(name)+'</b> · ':''}${fmt(date)}　${h(source)}</small><strong>${h(view.ccNewsTitle?.(title)??title)} <i>↗</i></strong></a>`).join('')
 if(!p)return ranking(players,sort,pos,season,h,go,feed,view)
 const clubId=Object.entries({"lafc":"LAFC","atletico":"아틀레티코 마드리드","bayern-munich":"바이에른 뮌헨","schalke-04":"샬케 04","porto":"FC 포르투","westerlo":"베스테를로","besiktas":"베식타시","mainz-05":"마인츠 05","stoke-city":"스토크 시티","club-brugge":"클럽 브뤼헤","swansea-city":"스완지 시티","rangers":"레인저스","celtic":"셀틱","birmingham-city":"버밍엄 시티","midtjylland":"미트윌란","gladbach":"묀헨글라트바흐","grasshopper":"그라스호퍼","red-star-belgrade":"츠르베나 즈베즈다","augsburg":"아우크스부르크","nacional":"CD 나시오날"}).find(([,name])=>name===p.club)?.[0]
 const g=p.latest
 const rank=1+players.filter(x=>points(x)>points(p)).length
 const tied=players.some(x=>x.id!==id&&points(x)===points(p))
 const share=apps(p)?p.starts/apps(p)*100:0
 const per90=p.minutes>0?(90*points(p)/p.minutes).toFixed(2):'—'
 const recent=p.form?.games||[]
 const ready=recent.length&&recent[0].date===p.latest?.date
 const played=recent.filter(v=>['선발','교체','출전'].includes(v.status))
 const minutes=played.every(v=>Number.isInteger(v.minutes))?played.reduce((s,g)=>s+g.minutes,0)+'분':'—'
 const recentLine=ready?`<div class="record33" title="선발 비율과 90분당 골·도움은 정규리그 기준입니다."><div>최근 ${recent.length}경기 출전<b>${played.length}경기 · ${minutes}</b></div><div>리그 선발 비율<b>${apps(p)?Math.round(share)+'%':'—'}</b></div><div>90분당 골·도움<b>${per90}</b></div></div>`:''
 const team=clubId?`<a href="/teams/${clubId}/">${h(p.club)} ↗</a>`:h(p.club)
 const status=registrationLabel(p)
 return `<section class="hero" aria-label="선수 프로필과 시즌 기록">
 <span class="pf-position" aria-hidden="true">${h(p.pos)}</span>
 <div class="pf-info"><small>${h(p.league)} · ${h(p.season)}</small><h1>${h(p.name)} <em>${names[p.pos]}</em></h1><p>${status?h(status):team}</p></div>
 <div class="pf-season">
 <div class="metrics">${[['출전',apps(p)],['골',p.goals],['도움',p.assists],['공격포인트',points(p)]].map(([label,value])=>`<div>${label}<strong>${value}</strong></div>`).join('')}</div>
 <div class="pf-track" aria-hidden="true"><i${apps(p)?"":" data-empty"} style="width:${share}%"></i></div>
 <div class="pf-split"><span>선발 ${p.starts}경기</span><span>교체 ${p.subs}경기</span><b>정규리그${p.minutes==null?'':' '+p.minutes.toLocaleString('ko-KR')+'분'}</b></div></div>
 </section>
 <a class="pf-rank" href="/players/korean/?order=ga">공격포인트 <b>${tied?'공동 ':''}${rank}위</b> →</a>
 <div class="line"><small>기록 기준 ${fmt(p.checked)}</small><details><summary>집계 기준과 출처</summary><p>소속팀 정규리그만 합산해요. 컵대회·플레이오프·대표팀 경기는 제외하고, 득점과 도움을 더해 공격포인트를 계산해요. ${p.id==='son-heung-min'?'도움은 MLS 공식 집계를 따릅니다.':''}</p>${p.sources.map(([label,url])=>`<a href="${href(url)}" target="_blank" rel="noopener noreferrer">${h(label)} ↗</a>`).join(' ')}</details></div>
 <nav class="fm-jumps" aria-label="선수 기록 바로가기">${status?'':'<a href="#fx-slot">다음 경기</a>'}${g?'<a href="#last-game">직전 경기</a>':''}<a href="#form">최근 기록</a><a href="/players/season/?player=${h(p.id)}">대회별 기록</a><a href="#news">소식</a><a href="/players/compare/?left=${h(p.id)}">선수 비교 ↗</a></nav>
 ${recentLine}
 <div class="pf-games">
 <div id="fx-slot">${status?`<p class="fx-note">직전 소속팀 · ${team}</p>`:`<a class="fx-entry" href="/players/schedule/?player=${h(p.id)}">${h(p.name)} 경기 일정·중계 →</a>`}</div>
 ${g?`<div id="last-game"><div class="pf-heading"><h2>직전 경기</h2><a href="/players/analysis/?player=${h(p.id)}&amp;game=${h(g.date)}">경기 분석 →</a></div>
 <div class="box game" data-kick="${h(g.date)}" data-roster="${h(p.id)}"><small>${fmt(g.date)} · ${h(g.competition||p.league)}</small><div class="pf-score"><strong>${h(p.club)}</strong><b>${h(g.score)}</b><strong>${h(g.opponent)}</strong></div>${view.ccMatchReview?.(g).html||'<span>'+h(g.status)+'</span>'}</div></div>`:''}
 </div>
 ${formView(p,h)}
 <div class="pf-heading" id="news"><h2>${h(p.name)} 소식</h2><a href="/players/schedule/?view=results">전체 결과·평점 →</a></div><div class="box pf-news">${feed(p.news)}</div>`

}

// The static profile and the live profile share the same statistics and markup.
function rankPlayer(a){
 const [apps,goals,assists,minutes]=a.stats
 return {extra:true,form:a.form,id:a.id,name:a.name,registration:a.registration,club:a.clubKo||a.club,season:a.season.replace('2026/2027','2026/27')||'기록 대기',pos:a.profile.pos,starts:a.profile.starts,apps,goals,assists,minutes,news:a.news||[],checked:a.checked,avg:Object.values(a.profile.ratings).map(Number).filter(x=>x>0&&x<=10)}
}
if(typeof module==='object'&&module.exports){module.exports={render,rankPlayer};return}
(function start10(){
 const root=document.getElementById('results'),id=root.dataset.id,sort=document.getElementById('order'),filter=document.getElementById('position'),season=document.getElementById('season')
 if(id){
  const sheet=document.createElement('link'),script=document.createElement('script')
  sheet.rel='stylesheet';sheet.href='/transfer/market33.css?v=69r16'
  script.src='/transfer/market33.js?v=69r16'
  document.head.append(sheet,script)
 }
 let data,at=0,previous=''
 let recordDay=root.dataset.checked,matchDay=root.dataset.latest
 const notice=document.getElementById('notice')
 const fallback=notice.textContent
 root.addEventListener('click',e=>{
   const toggle=e.target.closest('button[data-metric]')
   if(toggle){
     const section=toggle.closest('.fm')
     section.dataset.metric=toggle.dataset.metric
     section.querySelectorAll('button[data-metric]').forEach(b=>b.setAttribute('aria-pressed',String(b===toggle)))
     return
   }
   const btn=e.target.closest('button[data-game]')
   if(!btn)return
   const card=btn.closest('.fm')
   const row=Array.from(card.querySelectorAll('tr[data-row]')).find(tr=>tr.dataset.row===btn.dataset.game)
   if(!row)return
   card.querySelectorAll('button[data-game]').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)))
   card.querySelectorAll('tr[data-row]').forEach(tr=>tr.classList.toggle('fm-current',tr===row))
   card.querySelector('.fm-selection').textContent=btn.getAttribute('aria-label')
   if(typeof window.gtag==='function')window.gtag('event','player_form_select',{player_id:id,match_date:btn.dataset.game})
 })
 const controls=[sort,filter,season]
 if(sort)window.ccReturn66?.bind(()=>({}))
 const chosen=()=>window.ccFavorites?.chosen(data.players)||[]
 function paint(){
   if(!data)return
   const q=new URLSearchParams(location.search)
   const saved=sort&&q.get('saved')==='1'
   const favorites=saved?chosen():[]
   if(saved&&!favorites.length){
     q.delete('saved')
     history.replaceState(null,'',location.pathname+(q.size?'?'+q:'')+location.hash)
   }
   root.innerHTML=render(favorites.length?favorites:data.players,id,sort?.value,filter?.value,season?.value)
   if(favorites.length){
     const count=root.querySelector('.rank-count')
     if(count)count.prepend('관심 선수 · ')
     const heading=root.querySelector('h2')
     if(heading)heading.textContent='관심 선수 소식'
   }
   if(sort)document.dispatchEvent(new Event('cc-scope'))
 }
 function read(){
 const q=new URLSearchParams(location.search)
 for(const el of controls)el.value=Array.from(el.options).some(o=>o.value===q.get(el.id))?q.get(el.id):el.options[0].value
 }
 function change(){
 const q=new URLSearchParams(location.search)
 for(const el of controls)if(el.selectedIndex>0)q.set(el.id,el.value);else q.delete(el.id)
 history.replaceState(null,'',location.pathname+(q.size?'?'+q:'')+location.hash)
 paint()
 if(typeof window.gtag==='function')window.gtag('event','player_rank_filter',{metric:sort.value,position:filter.value,season:season.value})
 }
 if(sort){
 document.addEventListener('cc-favorites',paint)
 document.addEventListener('click',e=>{
   if(!e.target.closest('[data-saved-only]')||!data)return
   const q=new URLSearchParams(location.search)
   if(q.get('saved')==='1')q.delete('saved')
   else q.set('saved','1')
   q.delete('edit')
   history.replaceState(null,'',location.pathname+(q.size?'?'+q:''))
   const panel=document.querySelector('.cc-fav details')
   if(panel)panel.open=false
   paint()
 })
 controls.forEach(el=>el.addEventListener('change',change))
 root.addEventListener('click',e=>{
 if(e.target.closest('[data-clear-rank]')){history.replaceState(null,'',location.pathname);controls.forEach(el=>el.selectedIndex=0);change();sort.focus()}
 const a=e.target.closest('a.rank-row')
 if(a&&typeof window.gtag==='function')window.gtag('event','player_rank_click',{metric:sort.value,player_id:a.pathname.split('/')[2]})
 })
 window.addEventListener('popstate',()=>{read();paint()})
 }
 // The dynamically rendered fixture panel changes the offset of lower sections.
 let alignHash=!sort&&['#form','#last-game','#news','#fx-slot'].includes(location.hash)&&performance.getEntriesByType('navigation')[0]?.type!=='back_forward'
 if(alignHash){
   const cancel=()=>{alignHash=false}
   for(const type of ['pointerdown','wheel','keydown','touchstart'])window.addEventListener(type,cancel,{once:true,passive:true})
 }
 async function refresh(){
 if(Date.now()-at<60000||document.hidden)return
 at=Date.now()
 try{
 const other=window.ccExtraPlayers40?window.ccExtraPlayers40(true):new Promise(resolve=>document.addEventListener('DOMContentLoaded',()=>resolve(window.ccExtraPlayers40?.(true)||[]),{once:true}))
 const stored=window.ccData55?await ccData55.roster():null
 const r=stored?null:await fetch('/players/overseas.json',{cache:'no-cache'})
 if(!stored&&!r.ok)throw Error()
 let value=stored?.raw||await r.text();const json=JSON.parse(value),ps=json.players
 if(!Array.isArray(ps)||!ps.length||new Set(ps.map(p=>p.id)).size!==ps.length||!ps.every(p=>/^[a-z-]+$/.test(p.id)&&Array.isArray(p.news)&&p.news.length&&[p.starts,p.subs,p.goals,p.assists,p.minutes??0].every(n=>Number.isInteger(n)&&n>=0))||(id!=='korean'&&!ps.some(p=>p.id===id)))throw Error()
 const current=id!=='korean'&&ps.find(p=>p.id===id)
 if(current&&recordDay){
  // A cached response can predate the HTML bundled with the last update.
  if(!current.checked||current.checked<recordDay||matchDay&&(current.latest?.date||'')<matchDay||
     stored?.cached&&current.checked===recordDay&&(current.latest?.date||'')<=matchDay)throw Error('older roster')
 }
 let expanded=ps.slice()
 try{
  const pool=await window.ccLeague163.load(await other)
  for(const a of pool.filter(a=>a.kr&&/^\d+$/.test(a.id))){
   expanded.push(rankPlayer(a))
  }
  value+=JSON.stringify(pool)
 }catch{}
 if(sort)document.querySelector('main>.hero small').textContent='한국 해외파　 /　 '+expanded.length+'명'
 if(value!==previous){
 if(sort){
 const seasons=[...new Set(expanded.map(p=>p.season).filter(s=>s!=='기록 대기'))].sort().reverse()
 season.replaceChildren(new Option('전체 시즌','all'),...seasons.map(x=>new Option(x,x)));read()
 document.getElementById('date').textContent=ps.map(x=>x.checked).sort().pop().replace(/-/g,'.')
 controls.forEach(el=>el.disabled=false)
 }
 data={players:expanded};paint()
 if(current){recordDay=current.checked;matchDay=current.latest?.date||''}
 previous=value;document.dispatchEvent(new CustomEvent("cc-players",{detail:sort?expanded:ps}))
 if(sort)window.ccReturn66?.ready()
 if(alignHash){
   const target=document.getElementById(location.hash.slice(1))
   requestAnimationFrame(()=>{
     if(alignHash&&target&&location.hash==='#'+target.id)target.scrollIntoView({block:'start'})
     alignHash=false
   })
 }
 }
 notice.hidden=!stored?.cached
 if(stored?.cached)notice.textContent='선수 기록 갱신 지연 · '+ccData55.clock(stored.at)+' 저장본'
 }catch(e){at=0;notice.textContent=fallback;notice.hidden=false}
 }
 refresh()
 document.addEventListener('visibilitychange',refresh)
 window.addEventListener('online',refresh)
 setInterval(refresh,60000)
})();})();
