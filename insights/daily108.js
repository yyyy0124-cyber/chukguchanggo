;(()=>{
 'use strict'
 const day=86400000
 const date=n=>new Date(n+32400000).toISOString().slice(0,10)
 const roles={'선발':'선발','교체':'교체','교체 출전':'교체','출전':'출전','벤치':'벤치','벤치 미출전':'벤치','명단 제외':'명단 제외'}
 const clubs={Moreirense:'모레이렌스','Union St.Gilloise':'위니옹 생질루아',Rizespor:'리제스포르','CD 나시오날':'나시오날'}
 const positive=v=>Number.isInteger(v)&&v>0
 function summary(ledger,people,matches,now){
  const from=date(now-6*day),to=date(now),byId=new Map()
  function add(id,key,t,opponent,role,min,goals,assists,rating){
   const person=people[key],d=t?.slice(0,10)
   if(!person||!roles[role]||!opponent||!d||d<from||d>to||!/^\d+$/.test(id)||!(Date.parse(t+'+09:00')<=now))return
   const played=['선발','교체','출전'].includes(roles[role])
   const row={id,key,d,t,name:person.name,club:person.club,opponent,role:roles[role],played}
   if(played)Object.assign(row,{min,goals,assists,rating})
   byId.set(id+'/'+key,row)
  }
  for(const [key,p] of Object.entries(ledger)){
   for(const [id,g] of Object.entries(p.games||{})){
    if(g[2]!==p.team)continue
    add(id,key,g[0],g[4],g[9],...g.slice(10,14))
   }
  }
  for(const [id,g] of Object.entries(matches||{})){
   if(!/^\d+$/.test(id)||g?.source!=='FotMob'||!g.u?.endsWith('#'+id)||g.state!=='post'||!g.complete||g.fastSource||
    g.score?.length!==2||!g.score.every(v=>Number.isInteger(v)&&v>=0)||g.names?.length!==2||/친선|friendl/i.test(g.league))continue
   for(const [side,pid,,club,slug,status] of g.kr||[]){
    const key=String(slug).replace(/^atlas\//,'')
    if(![0,1].includes(side)||ledger[key]?.id!==String(pid)||!people[key]||club==='대한민국')continue
    const line=g.stats?.find(r=>r[0]===side&&String(r[1])===String(pid))
    if(!line&&(!['벤치','명단 제외'].includes(roles[status])||byId.has(id+'/'+key)))continue
    add(id,key,g.t,g.names[1-side],status,line?.[4],line?.[8],line?.[9],line?.[3])
   }
  }
  const value=r=>(r.played?1000:0)+(r.goals||0)*100+(r.assists||0)*50+(r.rating||0)
  return [...byId.values()].sort((a,b)=>b.d.localeCompare(a.d)||value(b)-value(a)||a.name.localeCompare(b.name,'ko'))
 }
 if(typeof module!=='undefined'&&module.exports){module.exports={summary};return}
 const box=document.getElementById('daily108')
 if(!box)return
 const el=(tag,text,cls)=>{
  const n=document.createElement(tag)
  n.textContent=text
  if(cls)n.className=cls
  return n
 }
 const link=(text,path)=>{
  const a=el('a',text)
  a.href=path;return a
 }
 let rows,selected='',error=false,shown=false,busy=false,today
 const hidden=()=>{try{return !!JSON.parse(localStorage.getItem('cc.spoiler.v1'))?.on}catch{return false}}
 function draw(){
  const header=el('div','','top108')
  header.append(el('h2','해외파 하루 결산'),link('시즌 기록 ›','/players/season/'))
  box.replaceChildren(header)
  if(hidden()&&!shown){
   const b=el('button','오늘 기록 보기')
   b.onclick=()=>{shown=true;draw()}
   box.append(el('p','경기 결과를 숨기고 있어요.'),b);return
  }
  if(rows){
   const select=el('select','')
   select.setAttribute('aria-label','해외파 결산 날짜')
   const now=Date.now()
   for(let i=0;i<7;i++){
    const d=date(now-i*day)
    select.add(new Option((i===0?'오늘 · ':i===1?'어제 · ':'')+d.slice(5).replace('-','.'),d))
   }
   select.value=selected||today
   select.onchange=()=>{selected=select.value;draw();box.querySelector('select').focus({preventScroll:true})}
   const all=rows.filter(r=>r.d===select.value),apps=all.filter(r=>r.played)
   const line=el('div','','headline108')
   line.append(select,el('strong',all.length?apps.length+'명 출전 · '+apps.filter(r=>r.role==='선발').length+'명 선발':'종료 기록 없음'))
   box.append(line)
   if(!all.length)box.append(el('p','이날은 종료가 확인된 소속팀 경기가 없어요.'))
   else{
    const list=el('div','','list108')
    for(const r of all){
     const a=link('','/players/season/?player='+encodeURIComponent(r.key)+'&month='+r.d.slice(0,7))
     const text=[r.role,Number.isInteger(r.min)?r.min+'분':'',positive(r.goals)?r.goals+'골':'',positive(r.assists)?r.assists+'도움':''].filter(Boolean)
     const name=el('strong',r.name)
     name.append(el('small',(clubs[r.club]||r.club)+' · '+(clubs[r.opponent]||window.ccKo44?.(r.opponent)||r.opponent)+'전'))
     const stats=el('span',text.join(' · '))
     if(Number.isFinite(r.rating)&&r.rating>0)stats.append(el('small','평점 '+r.rating.toFixed(1)))
     a.append(name,stats)
     list.append(a)
    }
    box.append(list,el('p','한국시간 킥오프 기준 · 풋몹에서 확인된 기록만 집계합니다.'))
   }
  }
  if(error){
   const retry=el('button','다시 확인')
   retry.onclick=load
   box.append(el('p',rows?'일부 자료를 갱신하지 못해 확인된 기록만 표시해요.':'결산을 불러오지 못했어요.'),retry)
  }
 }
 async function load(){
  if(busy)return
  busy=true
  try{
   const read=async path=>{
    const r=await fetch(path,{cache:'no-cache',signal:AbortSignal.timeout(10000)})
    if(!r.ok||r.headers.get('X-CC-Saved')==='1')throw Error()
    return r.json()
   }
   const [ledger,people,line]=await Promise.all([read('/teams/data41/season47/ledger106.json'),read('/records/analysis102/players.json'),read('/pulse/lineups.json').catch(()=>null)])
   const now=Date.now()
   rows=summary(ledger,people,line,now)
   if(today!==date(now)){selected=rows[0]?.d||date(now);today=date(now)}
   error=!line
  }catch{error=true}
  finally{busy=false;draw()}
 }
 function privacy(){shown=false;draw()}
 document.addEventListener('cc-spoiler',privacy)
 addEventListener('storage',e=>{if(!e.key||e.key==='cc.spoiler.v1')privacy()})
 addEventListener('pageshow',e=>{if(e.persisted){privacy();load()}})
 addEventListener('online',load)
 setInterval(()=>{if(!document.hidden&&!box.contains(document.activeElement))load()},300000)
 load()
})()
