(async()=>{
 const root=document.querySelector('#atlas34'),input=root.querySelector('input'),buttons=[...root.querySelectorAll('button')],list=root.querySelector('#list34'),status=root.querySelector('[role=status]')
 const esc=x=>String(x??'–').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[- .]/g,'')
 const resume=window.ccReturn66?.list
 let tab=Number.isInteger(resume?.tab)&&buttons[resume.tab]?resume.tab:0
 if(typeof resume?.term==='string')input.value=resume.term
 window.ccReturn66?.bind(()=>({term:input.value.slice(0,120),tab,open:[...list.querySelectorAll('details[open]')].map(el=>el.id)}))
 // Keep the static Korean player links available while either data source is slow.
 const initial=[...list.querySelectorAll('a[href]')].map(a=>({
  name:a.textContent.trim(),href:a.getAttribute('href'),own:!a.pathname.startsWith('/players/atlas/')
 }))
 const retry=document.createElement('button')
 retry.type='button';retry.className='retry68';retry.hidden=true;retry.textContent='다시 시도'
 status.after(retry)
 let k,d,rows=[],busy=false,initialLoad=true,changed=false
 const load=async path=>{
  if(window.ccPlayers44)return ccPlayers44(path)
  const r=await fetch('/players/'+path+'.json',{cache:'no-cache',signal:AbortSignal.timeout(7000)})
  if(!r.ok)throw Error('players')
  return (await r.json()).players
 }
 const club=p=>p.clubKo||window.ccClubs30?.[p.slug]?.name||p.club
 const summary=p=>'<span><b>'+esc(p.name)+'</b><small>'+esc(club(p))+'</small></span><span class="r34">'+(p.stats[0]!=null?esc(p.stats[0])+'경기　'+(p.profile?.pos==='GK'?esc(p.profile.shut)+' 무실점':esc(p.stats[1])+'골　'+esc(p.stats[2])+'도움'):'기록 보기')+'</span>'
 function draw(){
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===tab))
  const q=clean(input.value)
  list.setAttribute('aria-busy',String(busy))
  const names=tab===2||k&&d?[]:initial.filter(a=>(a.own?!k:!d)&&clean(a.name).includes(q))
  const filtered=rows.filter(p=>(tab===0||p.kr===(tab===1))&&clean([p.name,p.alias,p.id==='737066'?'홀란드':'',p.club,club(p),p.league].join(' ')).includes(q))
  const total=filtered.length+names.length
  status.textContent=total+'명'+(busy?' · 기록을 불러오는 중…':!d||!k?' · 일부 선수 기록을 불러오지 못했어요.':'')
  list.innerHTML=filtered.map(p=>{
   if(p.kr&&!p.own)return '<a id="'+esc(p.id)+'" href="/players/atlas/'+esc(p.id)+'/">'+summary(p)+'</a>'
   if(p.own)return '<a href="/players/'+encodeURIComponent(p.id)+'/">'+summary(p)+'</a>'
   const recent=p.recent.map(([day,opp,s,min,g,a])=>'<li><small>'+esc(day.slice(5).replace('-','.'))+'</small><span>'+esc(window.ccKo44?.(opp)||opp)+'　'+s.map(esc).join('–')+'</span><b>'+esc(min)+'분'+(g?' '+esc(g)+'골':'')+(a?' '+esc(a)+'도움':'')+'</b></li>').join('')
   return '<details id="'+esc(p.id)+'"><summary>'+summary(p)+'</summary><div><a href="/players/compare/?left='+esc(p.id)+'&amp;right=son-heung-min">선수 비교 →</a><small class="sg-pc-en">'+esc(p.alias)+'</small><p>'+esc(p.season)+' '+esc(window.ccKo44?.(p.league)||p.league)+(p.stats[3]!=null?' · '+esc(p.stats[3])+'분':'시즌 기록 확인 중')+'</p>'+(recent?'<b>최근 출전 · 소속팀 점수 먼저</b><ul>'+recent+'</ul>':'')+(p.slug?'<a href="/teams/'+esc(p.slug)+'/">'+esc(club(p))+' →</a>　':'')+'<a href="https://www.fotmob.com/players/'+esc(p.id)+'" target="_blank" rel="noopener noreferrer">FotMob ↗</a> · '+esc(p.checked)+'</div></details>'
  }).join('')+names.map(a=>'<a href="'+esc(a.href)+'">'+esc(a.name)+'</a>').join('')
  if(!total&&!busy&&k&&d)list.innerHTML='<p>검색 결과가 없습니다.</p>'
 }
 function jump(){
  const id=location.hash.slice(1)
  if(!/^\d+$/.test(id))return
  tab=0;input.value='';draw()
  const el=document.getElementById(id)
  if(el?.tagName==='A'){location.replace(el.href);return}if(el){el.open=true;requestAnimationFrame(()=>el.scrollIntoView({block:'start'}))}
 }
 function refreshRows(){
  const open=new Set([...list.querySelectorAll('details[open]')].map(el=>el.id))
  if(initialLoad&&Array.isArray(resume?.open))for(const id of resume.open)open.add(id)
  rows=[...(k||[]).map(p=>({...p,kr:true,own:true,stats:[Number.isFinite(p.starts+p.subs)?p.starts+p.subs:null,p.goals,p.assists,p.minutes]})),...(d||[])]
  draw()
  for(const row of list.querySelectorAll('details'))if(open.has(row.id))row.open=true
 }
 async function refresh(){
  if(busy||k&&d)return
  busy=true;retry.hidden=true;refreshRows()
  await Promise.all(['overseas','atlas/pool'].map(async path=>{
   const primary=path==='overseas'
   if(primary?k:d)return
   try{
    const data=await load(path)
    if(!Array.isArray(data)||!data.length)return
    if(primary)k=data
    else d=data
    if(!k||!d)refreshRows()
   }catch{}
  }))
  busy=false;retry.hidden=!!(k&&d)
  refreshRows()
  if(!resume&&!changed&&d&&initialLoad)jump()
  if(initialLoad&&(!resume||k&&d))window.ccReturn66?.ready()
  if(k&&d)initialLoad=false
 }
 input.oninput=()=>{changed=true;draw()}
 buttons.forEach((b,i)=>b.onclick=()=>{changed=true;tab=i;draw()})
 retry.onclick=refresh
 addEventListener('hashchange',jump)
 addEventListener('online',refresh)
 refresh()
})()
