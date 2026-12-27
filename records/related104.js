// Link older articles using stable club IDs first. No scores in recommendations.

async function recent108(box,people,teams,after){
 const r=await fetch('/records/finder105.json',{cache:'no-cache',signal:AbortSignal.timeout(8000)})
 if(!r.ok||r.headers.get('X-CC-Saved')==='1')return
 const index=await r.json()
 const list=document.createElement('div')
 list.className='latest108'
 const records=[],today=new Date(Date.now()+32400000).toISOString().slice(0,10)
 const dates=new Set()
 for(const k of people){
  const [name,club,g]=index.players?.[k]||[]
  if(!g?.date||!g.opponent||!name)continue
  const text=[g.status,Number.isInteger(g.minutes)&&g.minutes>0?g.minutes+'분':'',g.goals>0?g.goals+'골':'',g.assists>0?g.assists+'도움':'',g.rating>0?'평점 '+g.rating:''].filter(Boolean)
  records.push([g.date,name+' · '+(window.ccKo44?.(g.opponent)||g.opponent)+'전',text.join(' · '),'/players/season/?player='+encodeURIComponent(k)+'&month='+g.date.slice(0,7)])
 }
 for(const k of teams){
  const [,entry]=index.clubs?.[k]||[]
  if(!entry)continue
  const [time,pair,score]=entry
  if(!Array.isArray(score)||score.length!==2||!score.every(n=>Number.isInteger(n)&&n>=0)||!pair||dates.has(pair+time))continue
  dates.add(pair+time)
  records.push([time.slice(0,10),pair,score.join(' – '),'/records/schedule/'+encodeURIComponent(k)+'/'])
 }
 const entries=records.filter(([date])=>/^\d{4}-\d\d-\d\d$/.test(date)&&date<=today&&(!after||date>after)).slice(0,4)
 if(!entries.length)return
 function draw(){
  list.replaceChildren()
  try{if(JSON.parse(localStorage.getItem('cc.spoiler.v1'))?.on)return}catch{return}
  for(const [date,label,detail,path] of entries){
   const a=document.createElement('a'),span=document.createElement('span'),b=document.createElement('b')
   a.href=path
   span.textContent=date.slice(5).replace('-','.')+'　'+label
   b.textContent=detail+' ›'
   a.append(span,b);list.append(a)
  }
 }
 draw()
 box.firstChild.after(list)
 document.addEventListener('cc-spoiler',draw)
 addEventListener('pageshow',draw)
 addEventListener('storage',e=>{if(!e.key||e.key==='cc.spoiler.v1')draw()})
}
async function attach(){
 const path=location.pathname,main=document.querySelector('main')
 if(!main)return
 const article=/^\/(news|mag)\//.test(path)&&(main.querySelector('article')||(path.startsWith('/mag/')?main:null))
 const club=main.dataset.team
 const data=await fetch('/records/lookup104.json',{cache:'no-cache'}).then(r=>r.json())
 const box=document.createElement('aside'),heading=document.createElement('strong')
 box.className='related104'
 heading.textContent=article?'지금 보는 경기 기록':'관련 기록'
 box.append(heading)
 const seen=new Set()
 function add(url,label){
  if(seen.has(url)||path===url)return
  const a=document.createElement('a')
  a.href=url;a.textContent=label+' ›';box.append(a);seen.add(url)
 }
 let articleDay='',metaTime=''
 const mentioned=[]
 const query=new URLSearchParams(location.search)
 let id=path.match(/^\/records\/matches\/(\d+)/)?.[1]||query.get('game')||query.get('fixture')||query.get('day')
 const player=path.match(/^\/players\/(?:atlas\/)?([^/]+)\/$/)?.[1]
 const teams=new Set()
 if(path.startsWith('/records/matches/')){
  for(const a of main.querySelectorAll('a[href^="/records/players/"]')){
   const k=a.pathname.split('/')[3]
   if(data.players[k])add('/records/appearances/'+k+'/',data.players[k]+' 최근 경기')
  }
  if(!data.matches[id]&&!seen.size)add('/records/#matches','다른 경기 기록')
 }
 if(club)teams.add(club)
 if(data.players[player])add('/records/appearances/'+player+'/',data.players[player]+' 경기별 출전 기록')
 if(article){
  const meta=await fetch('/records/links103.json',{cache:'no-cache'}).then(r=>r.json()).catch(()=>({}))
  const [,headline,slugs=[],day='',fixture,tracked=[],kickoff]=meta.articles?.find(r=>r[0]===path)||[]
  id=fixture;metaTime=kickoff
  articleDay=day.slice(0,10)
  if(/^\d+$/.test(id)&&kickoff){
   for(const [key,played,time] of meta.analysis135?.[id]||[]){
    if(!data.players[key]||played!==kickoff.slice(0,10)||time!==kickoff)continue
    add('/players/analysis/?'+new URLSearchParams({player:key,game:id}),data.players[key]+' 이 경기 분석')
    if(!mentioned.includes(key))mentioned.push(key)
   }
  }
  for(const k of slugs)if(data.teams[k])teams.add(k)
  const text=article.innerText.replace(/\s/g,'')
  for(const [k,label] of Object.entries(data.players)){
   if(!tracked.includes(k)&&!tracked.includes('atlas/'+k)&&!text.includes(label))continue
   if(!mentioned.includes(k))mentioned.push(k)
   add('/records/appearances/'+k+'/',label+' 최근 경기')
  }
  const title=(headline||article.querySelector('h1')?.innerText||'').replace(/\s/g,'')
  const short={'man-utd':'맨유','crystal-palace':'팰리스','arsenal':'아스널','man-city':'맨시티'}
  for(const [k,n] of Object.entries({...data.teams,...short}))if(teams.size<2&&n.length>=2&&title.includes(n.replace(/\s/g,'')))teams.add(k)
  const aliases={...data.teams}
  for(const [k,n] of Object.entries(aliases).sort((a,b)=>b[1].length-a[1].length)){
   if(teams.size>=2)break
   const name=n.replace(/\s/g,'')
   if(name.length>=3&&text.includes(name))teams.add(k)
  }
  for(const [k,n] of Object.entries({'man-utd':'맨유','crystal-palace':'팰리스','arsenal':'아스널','man-city':'맨시티'})){
   if(teams.size<2&&data.teams[k]&&text.includes(n))teams.add(k)
  }
 }
 for(const k of data.matches[id]||[])if(data.teams[k])teams.add(k)
 if(article&&id&&/^\d+$/.test(id)){
  const archive=await fetch('/records/archive.json',{cache:'no-cache'}).then(r=>r.json()).catch(()=>({}))
  if(archive[id]?.[0]&&archive[id][0]===metaTime){
   const [kick,pair]=archive[id]
   heading.textContent=kick.slice(5,10).replace('-','.')+' · '+pair.split(' vs ').map(t=>window.ccKo44?.(t)||t).join(' vs ')
   add('/records/matches/'+id+'/','이 경기 상세 기록')
  }
 }
 const pair=[...teams].sort().join('--')
 if(data.duels.includes(pair))add('/records/duels/'+pair+'/',[...teams].map(k=>data.teams[k]).join(' vs ')+' 상대 전적')
 for(const k of teams)add('/records/schedule/'+k+'/',data.teams[k]+' 경기 일정')
 if(article&&mentioned.length)add('/records/roundups/','해외파 주간·월간 결산')
 if(!seen.size&&article)add('/records/','최신 해외파 기록과 구단 일정')
 if(!seen.size)return
 if(article){
  if(article===main)main.append(box)
  else article.after(box)
  if(mentioned.length||teams.size)recent108(box,mentioned,teams,articleDay).catch(()=>{})
 }
 else if(club)main.querySelector('h1')?.closest('section,header')?.after(box)
 else if(main.id==='detail33')main.after(box)
 else main.append(box)
 if(!box.isConnected)main.append(box)
}
attach().catch(()=>{})
