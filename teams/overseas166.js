// Team fixtures are independent of player minutes. Merge only the same club and event.
;(()=>{
 'use strict'
 const kst=ms=>new Date(ms+32400000).toISOString().slice(0,10)
 function schedule(data,calendar,now){
  const today=kst(now),clock=new Date(now+32400000).toISOString().slice(0,16),team=data.id
  const finished=new Set(data.recent.map(g=>g.id))
  const canonical=id=>calendar?.aliases?.[id]||id
  const rows=new Map(data.upcoming.map(g=>[canonical(g.id),g]))
  for(const id of finished)rows.delete(canonical(id))
  for(const [key,row] of Object.entries(calendar?.events||{})){
   const [t,a,b,code,flag,title,link]=row
   if(![a,b].includes(team)||finished.has(key)||finished.has(canonical(key))||calendar.aliases?.[key]&&calendar.events[calendar.aliases[key]])continue
   const names=title.split(' vs '),old=rows.get(key)
   if(names.length!==2||old&&b&&(old.other!==(team===a?b:a)||old.away!==(team===b)))continue
   const side=b?Number(team===b):names.indexOf(calendar.teams?.[team]?.[0])
   if(side<0)continue
   const state=flag||(t.length===10?'tbd':'')
   const href=/^\/match\/\?(?:(?:day|game|fixture)=\d+|player=[\da-z-]+&date=\d{4}-\d\d-\d\d)$/.test(link)?link:''
   const via=Object.entries(calendar.players||{}).find(([,id])=>id===team)?.[0]
   const held=via&&/^[a-z0-9-]+$/.test(via)?'/players/schedule/?view=changes&player='+via+'&date='+t.slice(0,10):''
   const detail=calendar.clubFixtures?.includes(key)&&/^\d+$/.test(key)?'/match/?fixture='+key:''
   rows.set(key,{id:key,t:state?t.slice(0,10):t,state,link:detail||(state?held:href),away:!!side,
    name:names[1-side],competition:old?.competition||calendar.leagues?.[code]||code})
  }
  return [...rows.values()].filter(g=>g.t.slice(0,10)>=today&&(g.state||g.t>clock))
   .sort((a,b)=>a.t.localeCompare(b.t)).slice(0,5)
 }
 function members(data,people,seasons,calendar,now=Date.now()){
  const day=kst(now)
  const eligible=p=>(calendar?.playerSince?.[p.id]||p.registration?.since||'')<=day&&
    (calendar?.playerUntil?.[p.id]||p.registration?.until||'9999-12-31')>=day
  return (people?.players||[]).filter(p=>String(p.team)===data.id&&/^\d+$/.test(p.id)&&
    eligible(p)&&
    !['out_of_contract','pending'].includes(p.registration?.status)&&(!p.registration?.clubId||String(p.registration.clubId)===data.id)&&
    (!Object.hasOwn(calendar?.players||{},p.id)||calendar.players[p.id]===data.id)).map(p=>{
     const season=seasons?.players?.[p.id]?.scope163
     return {id:p.id,name:p.name,numbers:season?.period===data.id+'@'+data.season?season.all?.numbers:null}
    })
 }
 if(typeof module==='object'&&module.exports){module.exports={schedule,members};return}
 window.ccOverseas166={schedule}
 const root=document.getElementById('club166')
 if(!root)return
 const slug=root.dataset.team,club=window.ccClubs30?.[slug],box=document.getElementById('overview166')
 const star=window.ccFollowing?.star(slug)
 if(star){document.getElementById('follow166').append(star);window.ccFollowing.update()}
 const badge=root.querySelector('.badge166')
 const mark=club&&window.ccMark?.match(club.name)
 if(mark)badge.innerHTML=mark
 const h=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const date=t=>t.slice(5,10).replace('-','.')+' ('+'일월화수목금토'[new Date(t.slice(0,10)+'T00:00:00Z').getUTCDay()]+')'
 const diff=n=>n>0?'+'+n:n
 const result=([a,b])=>a===b?'무':a>b?'승':'패'
 const hidden=()=>{try{return !!JSON.parse(localStorage.getItem('cc.spoiler.v1'))?.on}catch{return false}}
 let reveal=false,last='',reading=false,updated=0,cache={}
 function player(p,photos){
  const src=photos?.[p.id]?.name===p.name&&photos[p.id].photo
  const [x,y,side]=src?.focus||[]
  const focus=[x,y,side].every(v=>Number.isFinite(v)&&v>=0&&v<=100)&&side>=5?
   ` style="position:absolute;left:50%;top:50%;height:${10100/side}%;width:auto;max-width:none;max-height:none;transform:translate(-${x}%,-${y}%)"`:''
  const image=src?.credit&&src?.source&&src?.license&&/^[a-z0-9-]+\.(webp|jpg|png)$/.test(src.small||src.file)?
   `<span class="head166"><img alt=""${focus} src="/player-photos/${src.small||src.file}"></span>`:`<span class="initial166" aria-hidden="true">${h(p.name[0])}</span>`
  const stats=p.numbers?.some(Number.isInteger)?p.numbers.map((x,i)=>`<span>${['출전','골','도움'][i]} <b>${Number.isInteger(x)?x:'–'}</b></span>`).join(''):'시즌 기록 미집계'
  return `<div class="player166"><a href="/players/atlas/${p.id}/">${image}<strong>${h(p.name)} <span>›</span></strong></a>
   <a class="stats166" aria-label="${h(p.name)} 공식전 시즌 기록" href="/players/season/?player=${p.id}">${stats}</a>
   <div><a href="/records/players/${p.id}/">경기별 기록 ›</a><a href="/players/schedule/?player=${p.id}">일정·중계 ›</a></div></div>`
 }
 function game(g,done,archive){
  const at=done?g.t.slice(0,10):g.t
  const flags={pending:'잠정 일정',tbd:'시간 미정',cancelled:'경기 취소',postponed:'경기 연기',live:'진행 중'}
  const item=archive?.[g.id]
  const path=done?(item?.[0]===g.t?'/records/matches/'+g.id+'/':g.history?'/match/?day='+g.id:''):g.link
  const link=path||'https://www.fotmob.com/match/'+g.id
  const badge=done?`<b class="score166">${g.score[0]} – ${g.score[1]}</b><span class="res166" data-result="${result(g.score)}">${result(g.score)}</span>`:
   `<b class="hour166">${h(flags[g.state]||g.t.slice(11))}</b>`
  return `<a class="fixture166" href="${h(link)}"${path?'':' target="_blank" rel="noopener noreferrer"'}><time datetime="${h(at)}">${date(g.t)}</time>
   <span><strong>${h(g.name)}</strong><small>${g.away?'원정':'홈'} · ${h(g.competition)}</small></span>${badge}<i aria-hidden="true">${path?'›':'↗'}</i>${path?'':'<span class="sr166">풋몹에서 보기</span>'}</a>`
 }
 function rank(data){
  const [pos,,,games,w,d,l,,pts]=data.line
  const rows=data.nearby.map(([rank,id,name,count,gd,points])=>`<tr${id===data.id?' class="us166"':''}><td>${rank}</td><th scope="row">${h(name)}</th><td>${count}</td><td>${diff(gd)}</td><td>${points}</td></tr>`).join('')
  return `<div class="points166"><strong>${pos}위</strong><b>승점 ${pts}</b><span>${games}경기 · ${w}승 ${d}무 ${l}패</span></div>
   <table aria-label="${h(club.name)}과 순위가 가까운 구단"><thead><tr><th>순위</th><th>구단</th><th>경기</th><th>득실</th><th>승점</th></tr></thead><tbody>${rows}</tbody></table>`
 }
 function paint(){
  const {data,people,seasons,calendar,archive,photos}=cache
  if(!data||!club||data.id!==club.team166)return
  const players=members(data,people,seasons,calendar),games=schedule(data,calendar,Date.now())
  const protect=!reveal&&hidden()
  const next=`<a href="/records/schedule/${slug}/">일정·결과 더보기 ›</a>`
  const roster=players.map(p=>player(p,photos)).join('')
  const season=h(data.season.replace('/20','/'))
  const safe=`<button type="button" id="show166">순위와 결과 보기</button>`
  const html=`<div class="col166"><section class="box166 people166"><div class="cap166"><h2>한국 선수</h2><small>${season} 공식전</small></div>
   ${roster||'<p>현재 확인된 한국 선수 정보가 없습니다.</p>'}${players.some(p=>photos?.[p.id]?.photo)?'<a class="photo166" href="/player-photos/">사진 출처</a>':''}</section>
   <section class="box166 rank166" id="standings"><div class="cap166"><h2>리그 순위</h2><a href="/competitions/${h(data.league)}/?team=${h(slug)}#standings">전체 순위 ›</a></div>${protect?safe:rank(data)}</section></div>
   <div class="col166"><section class="box166 agenda166"><div class="cap166"><h2>경기 일정 <small>한국시간</small></h2>${next}</div>
   ${games.map(g=>game(g,false)).join('')||'<p>새로 확정된 일정이 없습니다.</p>'}
   <a class="subscribe166" href="/tools/club-calendar/?league=${h(data.league)}&amp;a=${h(data.id)}">${h(club.name)} 일정 구독 ›</a></section>
   <section class="box166 results166" id="recent"><div class="cap166"><h2>최근 경기</h2><small>${h(club.name)} 점수 먼저</small></div>
   ${protect?'<p>경기 결과 숨김 적용 중</p>':data.recent.map(g=>game(g,true,archive)).join('')||'<p>시즌 첫 경기를 기다리고 있어요.</p>'}</section>
   </div><small class="stamp166">순위·결과 기준 ${h(data.day.replaceAll('-','.'))}</small>`
  if(html!==last){
   const focused=box.contains(document.activeElement)?document.activeElement.getAttribute('href'):null
   box.innerHTML=html;last=html
   if(focused)[...box.querySelectorAll('a')].find(a=>a.getAttribute('href')===focused)?.focus({preventScroll:true})
  }
  box.setAttribute('aria-busy','false')
 }
 box.addEventListener('click',e=>{
  if(e.target.id==='show166'){
   reveal=true;paint()
   const table=box.querySelector('table')
   if(table){table.tabIndex=-1;table.focus({preventScroll:true})}
  }
 })
 async function refresh(){
  if(reading||document.hidden||Date.now()-updated<60000)return
  reading=true
  try{
   const files={data:'/teams/data41/overseas166.json',people:'/players/coverage.json',seasons:'/records/season135.json',photos:'/player-photos/catalog.json',archive:'/records/archive.json'}
   await Promise.all([window.ccDates165.load().then(d=>{if(d)cache.calendar=d}),...Object.entries(files).map(async ([key,file])=>{
    if(key==='photos'&&cache.photos)return
    try{
     const r=await fetch(file,{cache:'no-cache',signal:AbortSignal.timeout(7500)})
     if(!r.ok)return
     const x=await r.json()
     if(key==='data'){
      if(x[slug]?.id===club.team166&&x[slug].day>=(cache.data?.day||''))cache.data=x[slug]
     }else cache[key]=x
    }catch{}
   })])
   paint()
   if(!last)throw Error('No club snapshot')
   updated=Date.now()
  }catch{
   if(!last&&!box.querySelector('[role=status]'))box.insertAdjacentHTML('beforeend','<p role="status">구단 기록을 불러오지 못했어요. <button type="button" id="retry166">다시 시도</button></p>')
   box.setAttribute('aria-busy','false')
  }finally{reading=false}
 }
 box.addEventListener('click',e=>{if(e.target.id==='retry166')refresh()})
 const reset=()=>{reveal=false;paint()}
 document.addEventListener('cc-spoiler',reset)
 window.addEventListener('storage',e=>{if(!e.key||e.key==='cc.spoiler.v1')reset()})
 document.addEventListener('visibilitychange',refresh)
 window.addEventListener('pageshow',refresh)
 setInterval(refresh,60000)
 refresh()
})()
