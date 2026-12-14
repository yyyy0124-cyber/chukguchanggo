(() => {
'use strict'
function comparisonTools(){
 const h=v=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
 const path=p=>'/players/'+p.id+'/'
 const valid=n=>Number.isInteger(n)&&n>=0
 const slug=id=>typeof id==='string'&&/^[a-z-]+$/.test(id)
 function roster(players){
   if(!Array.isArray(players)||players.length<2||new Set(players.map(p=>p.id)).size!==players.length||
     !players.every(p=>slug(p.id)&&p.name&&p.club&&p.season&&[p.starts,p.subs,p.goals,p.assists].every(valid)))throw Error('roster')
   return players
 }
 const href=(a,b)=>'/players/compare/?left='+a.id+'&right='+b.id
 function pair(ps,query){
   const get=id=>ps.find(p=>p.id===id)
   const left=get(query.get('left'))||get('son-heung-min')||ps[0]
   let right=get(query.get('right'))
   if(!right||left===right)right=[get('lee-kang-in'),get('son-heung-min'),...ps].find(p=>p&&p!==left)
   return [left,right]
 }
 function form(p){
   const games=p.form?.games
   if(!Array.isArray(games)||!games.length||games.length>5||!games.every((g,i)=>g&&/^\d{4}-\d{2}-\d{2}$/.test(g.date)&&g.opponent&&(!i||games[i-1].date>g.date)))return null
   const last=p.latest
   if(last&&(games[0].date!==last.date||games[0].opponent!==last.opponent||games[0].score!==last.score))return null
   const played=g=>['선발','교체','출전'].includes(g.status)
   const apps=games.filter(played)
   const sum=k=>apps.every(g=>valid(g[k]))?apps.reduce((s,g)=>s+g[k],0):null
   const ratings=apps.filter(g=>Number.isFinite(g.rating)&&g.rating>0&&g.rating<=10)
   const avg=ratings.length?Math.round(ratings.reduce((s,g)=>s+Math.round(g.rating*10),0)*10/ratings.length)/100:null
   return {games,played,rated:g=>ratings.includes(g),n:ratings.length,avg,apps:apps.length,minutes:sum('minutes'),goals:sum('goals'),assists:sum('assists')}
 }
 function season(p){
   const apps=p.starts+p.subs,points=p.goals+p.assists,minutes=valid(p.minutes)?p.minutes:null
   return {apps,starts:p.starts,subs:p.subs,minutes,goals:p.goals,assists:p.assists,points,
    perGame:apps?Math.round(points*100/apps)/100:null,per90:minutes?Math.round(points*9000/minutes)/100:null}
 }
 function render(a,b){
   const side=[a,b],forms=side.map(form),stats=side.map(season)
   const date=d=>h(d).replace(/-/g,'.')
   const profile=(p,idx)=>`<div class="bio"><span>${h(p.club)} · ${{FW:'공격수',MF:'미드필더',DF:'수비수',GK:'골키퍼'}[p.pos]||h(p.pos)}</span><small>${h(p.season)} ${h(p.league)}</small><a href="${path(p)}">${h(p.name)} 상세 →</a></div>`
   const legend=()=>`<div class="legend"><b>${h(a.name)}</b><b>${h(b.name)}</b></div>`
   function row(arr,key,name,unit='',decimal=false){
     const values=arr.map(s=>s?.[key]??null),available=values.every(Number.isFinite),max=Math.max(...values)
     const cell=i=>{
       const v=values[i],width=available&&max>0?Math.round(v/max*1000)/10:0
       const value=v==null?'—':(decimal?v.toFixed(2):v.toLocaleString('ko-KR'))+unit
       return `<td><strong>${value}</strong>${key==='avg'?`<small>${arr[i]?.n??0}경기 반영</small>`:''}${available?`<div class="rail" aria-hidden="true"><i style="width:${width}%"></i></div>`:''}</td>`
     }
     return `<tr${key==='points'||key==='avg'?' class="emphasis"':''}>${cell(0)}<th scope="row">${name}</th>${cell(1)}</tr>`
   }
   function table(title,body){
     return `<table aria-label="${title}"><thead><tr><th scope="col">${h(a.name)}</th><th scope="col">항목</th><th scope="col">${h(b.name)}</th></tr></thead><tbody>${body}</tbody></table>`
   }
   const league=table('시즌 정규리그 기록',[
    ['apps','출전','경기'],['starts','선발','경기'],['subs','교체 출전','경기'],['minutes','출전 시간','분'],['goals','골'],['assists','도움'],['points','공격포인트'],['perGame','경기당 공격P','',true],['per90','90분당 공격P','',true]
   ].map(args=>row(stats,...args)).join(''))
   const recent=table('최근 공식전 기록',[['apps','출전','경기'],['minutes','출전 시간','분'],['goals','골'],['assists','도움'],['avg','풋몹 평점','',true]].map(args=>row(forms,...args)).join(''))
   const game=(f,g)=>{
     if(!g)return '<div class="result">—</div>'
     const status=h(g.status)+(f.played(g)&&valid(g.minutes)?' '+g.minutes+'분':'')
     const contributions=f.played(g)?[valid(g.goals)&&g.goals?g.goals+'골':'',valid(g.assists)&&g.assists?g.assists+'도움':''].filter(Boolean).join(' '):''
     const score=f.rated(g)?`<b>${g.rating.toFixed(1)}</b>`:`<small>${f.played(g)?'평점 없음':'미출전'}</small>`
     return `<div class="result"><small>${date(g.date.slice(5))} · ${h(g.competition)}</small><strong>${h(g.opponent)} <span>${h(g.score)}</span></strong><div>${status}${contributions?' · '+contributions:''} ${score}</div></div>`
   }
   const history=Array.from({length:Math.max(...forms.map(f=>f?.games.length||0))},(_,i)=>`<div class="match">${forms.map(f=>game(f,f?.games[i])).join('')}</div>`).join('')
   const links=side.map(p=>`<a href="${path(p)}#form">${h(p.name)} 평점 추이 →</a>`).join('')
   const seasonNote=a.season!==b.season?'두 선수의 시즌 기간이 달라요. 경기당 수치도 함께 확인하세요.':'리그와 팀에 따라 치른 경기 수가 달라요.'
   return {bio:side.map(profile).join(''),content:`<section id="season"><h2>시즌 정규리그</h2>
   <p class="hint">${seasonNote}</p><div class="panel">${league}</div>
   <p class="hint">공격P는 골과 도움의 합이에요. 90분당 수치는 공격포인트를 출전 시간으로 나눈 뒤 90을 곱해 계산해요. 막대 길이는 각 항목의 큰 값에 맞췄어요. 미확인 값은 —로 표시해요.</p>
   <p class="stamp">${side.map(p=>h(p.name)+' '+date(p.checked)).join('　·　')} 기준</p></section>
   <section id="recent"><h2>최근 5경기</h2><p class="hint">각 소속팀의 최근 공식전 기준으로 컵대회도 포함해요. 평점은 풋몹이 점수를 제공한 경기만 평균을 냈어요.</p>
   ${forms.some(f=>!f||f.games.length<5)?'<p class="hint">일부 경기 기록을 확인하고 있어요.</p>':''}
   <div class="panel">${recent}</div>
   <h3>경기별 출전과 평점</h3><p class="hint">각 선수의 최신 경기부터, 소속팀 점수를 먼저 표시해요.</p>
   <div class="panel">${legend()}${history}<nav class="links" aria-label="선수별 상세 기록">${links}</nav></div></section>`}
 }
 return {roster,pair,href,render,season,form,h}
}
function startComparison(){
 const tools=comparisonTools(),el=id=>document.getElementById(id)
 const left=el('left'),right=el('right'),copy=el('copy'),swap=el('swap'),message=el('message'),manual=el('manual'),problem=el('error')
 let players=[],pair=[],last='',pending=false,checked=0
 const track=action=>{if(typeof window.gtag==='function')window.gtag('event','player_compare_'+action,{player_left:pair[0].id,player_right:pair[1].id})}
 function choices(){
   if(!players.length)return
   const saved=window.ccFavorites?.chosen(players)||[]
   const all=players.slice().sort((a,b)=>Number(saved.includes(b))-Number(saved.includes(a))||a.name.localeCompare(b.name,'ko'))
   ;[left,right].forEach((select,i)=>{
     select.replaceChildren(...all.map(p=>{
       const option=new Option((saved.includes(p)?'★ ':'')+p.name,p.id)
       option.disabled=p===pair[1-i]
       return option
     }))
     select.value=pair[i].id
   })
 }
 function paint(action){
   if(!players.length)return
   const q=new URLSearchParams(location.search)
   pair=tools.pair(players,q)
   const [a,b]=pair
   if((q.has('left')&&q.get('left')!==a.id)||(q.has('right')&&q.get('right')!==b.id)){
     history.replaceState(null,'',tools.href(a,b)+location.hash)
   }
   const html=tools.render(a,b)
   choices()
   el('bios').innerHTML=html.bio
   el('stats').innerHTML=html.content
   document.title=a.name+' vs '+b.name+' 기록 비교 | 축구창고'
   message.textContent=action?a.name+' · '+b.name+' 비교 중':''
   manual.hidden=true
   if(action)track(action)
 }
 function change(a,b,action){
   if(!a||!b||a===b)return
   history.pushState(null,'',tools.href(a,b))
   paint(action)
 }
 left.onchange=()=>change(players.find(p=>p.id===left.value),pair[1],'select')
 right.onchange=()=>change(pair[0],players.find(p=>p.id===right.value),'select')
 swap.onclick=()=>change(pair[1],pair[0],'swap')
 copy.onclick=async()=>{
   const url=new URL(tools.href(...pair),location.origin).href
   try{
     await navigator.clipboard.writeText(url)
     if(!url.endsWith(tools.href(...pair)))return
     message.textContent='비교 링크를 복사했어요.'
     manual.hidden=true
     track('copy')
   }catch{
     if(!url.endsWith(tools.href(...pair)))return
     manual.value=url
     manual.hidden=false
     manual.focus()
     manual.select()
     message.textContent='아래 주소를 길게 눌러 복사하세요.'
   }
 }
 window.addEventListener('popstate',()=>paint())
 document.addEventListener('cc-favorites',choices)
 async function load(force=false){
   if(pending||(!force&&Date.now()-checked<900000))return
   pending=true
   try{
     const response=await fetch('/players/overseas.json',{cache:'no-cache',signal:AbortSignal.timeout(12000)})
     if(!response.ok)throw Error()
     const raw=await response.text()
     if(raw!==last){
       players=tools.roster(JSON.parse(raw).players)
       paint()
       last=raw
     }
     for(const node of [left,right,swap,copy])node.disabled=false
     problem.hidden=true
     el('comparison').hidden=false
     if(!checked&&['#recent','#season'].includes(location.hash))document.getElementById(location.hash.slice(1))?.scrollIntoView()
     checked=Date.now()
   }catch{
     problem.hidden=false
     if(!last&&location.search)el('comparison').hidden=true
   }finally{pending=false}
 }
 if(location.search)el('comparison').hidden=true
 el('retry').onclick=()=>load(true)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)load()})
 window.addEventListener('pageshow',e=>{if(e.persisted){paint();load()}})
 setInterval(()=>{if(!document.hidden)load()},900000)
 load()
}
startComparison()
})()
