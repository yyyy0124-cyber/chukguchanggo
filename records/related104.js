// Link older articles using stable club IDs first. No scores in recommendations.
async function attach(){
 const path=location.pathname,main=document.querySelector('main')
 if(!main)return
 const article=main.querySelector('article'),club=main.dataset.team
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
  const rows=await fetch('/discovery-index.json',{cache:'no-cache'}).then(r=>r.json()).catch(()=>[])
  const story=rows.find(r=>r.url===path)
  id=story?.matchId
  for(const k of story?.teamIds||[])if(data.teams[k])teams.add(k)
  const text=article.innerText.replace(/\s/g,'')
  for(const [k,label] of Object.entries(data.players))if(text.includes(label))add('/records/appearances/'+k+'/',label+' 최근 경기')
  const title=(story?.title||article.querySelector('h1')?.innerText||'').replace(/\s/g,'')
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
 const pair=[...teams].sort().join('--')
 if(data.duels.includes(pair))add('/records/duels/'+pair+'/',[...teams].map(k=>data.teams[k]).join(' vs ')+' 상대 전적')
 for(const k of teams)add('/records/schedule/'+k+'/',data.teams[k]+' 경기 일정')
 if(!seen.size&&article)add('/records/','최신 해외파 기록과 구단 일정')
 if(!seen.size)return
 if(article)article.after(box)
 else if(club)main.querySelector('h1')?.closest('section,header')?.after(box)
 else if(main.id==='detail33')main.after(box)
 else main.append(box)
 if(!box.isConnected)main.append(box)
}
attach().catch(()=>{})
